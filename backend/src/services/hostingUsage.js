// What the site uses on Google Cloud, next to what Google gives for free, and
// what that comes to in money. Read from Cloud Monitoring and Artifact
// Registry; nothing here writes anything.
//
// The cost is worked out from the usage and Google's list prices below, not
// read from an invoice: Google only hands over billed amounts through a
// billing export, which this project doesn't have. Services the site barely
// touches (secrets, builds, logs, deploy uploads) are far inside their own
// free quotas and aren't included.

const GIB = 2 ** 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const LAST_DAYS = 30;
const REQUEST_TIMEOUT_MS = 20_000;

// The Cloud Run service's size: how much one second of its work is billed as.
const SERVER_CPUS = 1;
const SERVER_MEMORY_GIB = 0.5;

// Google's free quotas and list prices in US dollars for me-west1 (Tel Aviv),
// from the Cloud Billing price list, December 2026. Quotas are per calendar
// day or month in Pacific time, as Google bills them.
const PRICING = {
  requests: { freePerMonth: 2_000_000, price: 0.0000004 },
  cpuSeconds: { freePerMonth: 180_000, price: 0.000024 },
  memoryGibSeconds: { freePerMonth: 360_000, price: 0.0000025 },
  hostingTransferGib: { freePerDay: 360 / 1024, price: 0.15 },
  hostingStorageGibMonths: { freePerDay: 10 / 31, price: 0.026 },
  firestoreReads: { freePerDay: 50_000, price: 0.00000034 },
  firestoreWrites: { freePerDay: 20_000, price: 0.00000102 },
  firestoreDeletes: { freePerDay: 20_000, price: 0.00000011 },
  firestoreStorageGibMonths: { freePerDay: 1 / 31, price: 0.17 },
  imageStorageGibMonths: { freePerMonth: 0.5, price: 0.1 },
};

// Amounts add up over a day; stored sizes are averaged over it.
const METRICS = {
  requests: { type: "run.googleapis.com/request_count", aligner: "ALIGN_SUM" },
  serverSeconds: { type: "run.googleapis.com/container/billable_instance_time", aligner: "ALIGN_SUM" },
  hostingTransfer: { type: "firebasehosting.googleapis.com/network/sent_bytes_count", aligner: "ALIGN_SUM" },
  hostingStorage: { type: "firebasehosting.googleapis.com/storage/total_bytes", aligner: "ALIGN_MEAN" },
  firestoreReads: { type: "firestore.googleapis.com/document/read_count", aligner: "ALIGN_SUM" },
  firestoreWrites: { type: "firestore.googleapis.com/document/write_count", aligner: "ALIGN_SUM" },
  firestoreDeletes: { type: "firestore.googleapis.com/document/delete_count", aligner: "ALIGN_SUM" },
  firestoreStorage: { type: "firestore.googleapis.com/storage/data_and_index_storage_bytes", aligner: "ALIGN_MEAN" },
};

const PACIFIC_DATE = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Los_Angeles",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const PACIFIC_HOUR = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles",
  hour: "numeric",
  hourCycle: "h23",
});

// The moment a Pacific "YYYY-MM-DD" begins: 08:00 UTC, or 07:00 in summer.
function pacificMidnight(date) {
  const winter = new Date(`${date}T08:00:00Z`);
  return Number(PACIFIC_HOUR.format(winter)) === 0 ? winter : new Date(winter.getTime() - 60 * 60 * 1000);
}

function shiftDate(date, days) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function daysInMonth(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
}

function monthBefore(month) {
  return shiftDate(`${month}-01`, -1).slice(0, 7);
}

async function getJson(url, accessToken) {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Google Cloud answered ${res.status} for ${new URL(url).pathname}`);
  return res.json();
}

// One metric's value for each Pacific day, as a Map of date -> number. Days
// without any activity are simply missing.
async function dailyValues({ type, aligner }, { projectId, accessToken, start, end }) {
  const query = new URLSearchParams({
    filter: `metric.type="${type}"`,
    "interval.startTime": start.toISOString(),
    // Monitoring counts the day-long steps back from this moment, so ending
    // at a midnight makes each step one Pacific day.
    "interval.endTime": end.toISOString(),
    "aggregation.alignmentPeriod": "86400s",
    "aggregation.perSeriesAligner": aligner,
    "aggregation.crossSeriesReducer": "REDUCE_SUM",
  });
  const body = await getJson(`https://monitoring.googleapis.com/v3/projects/${projectId}/timeSeries?${query}`, accessToken);
  const values = new Map();
  for (const { interval, value } of body.timeSeries?.[0]?.points ?? []) {
    // The middle of the step: the hour a clock change moves can't push it
    // into a neighbouring day.
    const date = PACIFIC_DATE.format(new Date(Date.parse(interval.endTime) - DAY_MS / 2));
    values.set(date, Number(value.doubleValue ?? value.int64Value ?? 0));
  }
  return values;
}

function sum(numbers) {
  return numbers.reduce((total, number) => total + number, 0);
}

function costAbove(free, used, price) {
  return Math.max(0, used - free) * price;
}

// One calendar month's cost, from the daily values that fall in it.
function monthCost(month, daily, imageBytes, today) {
  const monthDays = daysInMonth(month);
  const valuesOf = (metric) => [...daily[metric]].filter(([date]) => date.startsWith(month)).map(([, value]) => value);
  const perMonth = (used, { freePerMonth, price }) => costAbove(freePerMonth, used, price);
  const perDay = (values, { freePerDay, price }) => sum(values.map((used) => costAbove(freePerDay, used, price)));
  const storedPerDay = (metric) => valuesOf(metric).map((bytes) => bytes / GIB / monthDays);

  const serverSeconds = sum(valuesOf("serverSeconds"));
  // Google keeps no usable history of the server images' size, so today's
  // stands for the whole period.
  const elapsedShare = today.startsWith(month) ? Number(today.slice(8)) / monthDays : 1;

  return (
    perMonth(sum(valuesOf("requests")), PRICING.requests) +
    perMonth(serverSeconds * SERVER_CPUS, PRICING.cpuSeconds) +
    perMonth(serverSeconds * SERVER_MEMORY_GIB, PRICING.memoryGibSeconds) +
    perDay(valuesOf("hostingTransfer").map((bytes) => bytes / GIB), PRICING.hostingTransferGib) +
    perDay(storedPerDay("hostingStorage"), PRICING.hostingStorageGibMonths) +
    perDay(valuesOf("firestoreReads"), PRICING.firestoreReads) +
    perDay(valuesOf("firestoreWrites"), PRICING.firestoreWrites) +
    perDay(valuesOf("firestoreDeletes"), PRICING.firestoreDeletes) +
    perDay(storedPerDay("firestoreStorage"), PRICING.firestoreStorageGibMonths) +
    perMonth((imageBytes / GIB) * elapsedShare, PRICING.imageStorageGibMonths)
  );
}

// The usage of the last 30 days (today included) beside each free quota, and
// the cost of this month so far and of the month before.
export async function loadHostingUsage({ projectId, imageRepository, accessToken, now = new Date() }) {
  const today = PACIFIC_DATE.format(now);
  const currentMonth = today.slice(0, 7);
  const previousMonth = monthBefore(currentMonth);
  const firstOfLastDays = shiftDate(today, 1 - LAST_DAYS);
  const firstDay = [`${previousMonth}-01`, firstOfLastDays].sort()[0];
  const range = {
    projectId,
    accessToken,
    start: pacificMidnight(firstDay),
    end: pacificMidnight(shiftDate(today, 1)),
  };

  const names = Object.keys(METRICS);
  const [repository, ...series] = await Promise.all([
    getJson(`https://artifactregistry.googleapis.com/v1/projects/${projectId}/${imageRepository}`, accessToken),
    ...names.map((name) => dailyValues(METRICS[name], range)),
  ]);
  const daily = Object.fromEntries(names.map((name, index) => [name, series[index]]));
  const imageBytes = Number(repository.sizeBytes ?? 0);

  const lastDays = (metric) => [...daily[metric]].filter(([date]) => date >= firstOfLastDays).map(([, value]) => value);
  const total = (metric) => sum(lastDays(metric));
  const busiestDay = (metric) => Math.max(0, ...lastDays(metric));
  const latest = (metric) => [...daily[metric]].sort(([a], [b]) => a.localeCompare(b)).at(-1)?.[1] ?? 0;

  return {
    // `per` is what the free quota renews with; a stored size has none. A
    // daily quota comes with the busiest day, the one to compare it with.
    items: [
      { id: "requests", unit: "count", used: total("requests"), free: PRICING.requests.freePerMonth, per: "month" },
      { id: "serverTime", unit: "seconds", used: total("serverSeconds"), free: PRICING.cpuSeconds.freePerMonth / SERVER_CPUS, per: "month" },
      { id: "transfer", unit: "bytes", used: total("hostingTransfer"), busiestDay: busiestDay("hostingTransfer"), free: PRICING.hostingTransferGib.freePerDay * GIB, per: "day" },
      { id: "siteStorage", unit: "bytes", used: latest("hostingStorage"), free: 10 * GIB, per: null },
      { id: "databaseReads", unit: "count", used: total("firestoreReads"), busiestDay: busiestDay("firestoreReads"), free: PRICING.firestoreReads.freePerDay, per: "day" },
      { id: "serverStorage", unit: "bytes", used: imageBytes, free: PRICING.imageStorageGibMonths.freePerMonth * GIB, per: null },
    ],
    currency: "USD",
    costs: {
      current: { month: currentMonth, amount: monthCost(currentMonth, daily, imageBytes, today) },
      previous: { month: previousMonth, amount: monthCost(previousMonth, daily, imageBytes, today) },
    },
  };
}
