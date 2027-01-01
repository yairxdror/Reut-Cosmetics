// What the site uses on Google Cloud, next to what Google gives for free, and
// what that comes to in money. Read from Cloud Monitoring and the services
// themselves; nothing here writes anything.
//
// The cost is worked out from the usage and Google's list prices below, not
// read from an invoice: Google only hands over billed amounts through a
// billing export, which this project doesn't have. Secrets, builds and logs
// are far inside their own free quotas and aren't included in it.

const GIB = 2 ** 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const LAST_DAYS = 30;
const REQUEST_TIMEOUT_MS = 20_000;
// The database is backed up once a day; after this long a backup was missed.
const BACKUP_LATE_MS = 2 * DAY_MS;

// The Cloud Run service's size: how much one second of its work is billed as.
const SERVER_CPUS = 1;
const SERVER_MEMORY_GIB = 0.5;

// Google's free quotas and list prices in US dollars for me-west1 (Tel Aviv),
// from the Cloud Billing price list, January 2027. Quotas are per calendar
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
  // Nothing is free for these in me-west1.
  serverTrafficGib: { freePerMonth: 0, price: 0.14 },
  backupStorageGibMonths: { freePerMonth: 0, price: 0.034 },
  fileStorageGibMonths: { freePerMonth: 0, price: 0.021 },
  fileDownloadGib: { freePerMonth: 0, price: 0.12 },
};

// Free quotas of the services that are shown but not priced.
const FREE_BUILD_SECONDS_PER_MONTH = 2_500 * 60;
const FREE_LOG_BYTES_PER_MONTH = 50 * GIB;
const FREE_SECRET_VERSIONS = 6;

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
  rejectedRequests: { type: "run.googleapis.com/request_count", aligner: "ALIGN_SUM", filter: 'metric.labels.response_code_class="4xx"' },
  failedRequests: { type: "run.googleapis.com/request_count", aligner: "ALIGN_SUM", filter: 'metric.labels.response_code_class="5xx"' },
  memoryGibSeconds: { type: "run.googleapis.com/container/memory/allocation_time", aligner: "ALIGN_SUM" },
  serverTraffic: { type: "run.googleapis.com/container/network/sent_bytes_count", aligner: "ALIGN_SUM", filter: 'metric.labels.kind="internet"' },
  logs: { type: "logging.googleapis.com/billing/bytes_ingested", aligner: "ALIGN_SUM" },
  backupStorage: { type: "firestore.googleapis.com/storage/backups_storage_bytes", aligner: "ALIGN_MEAN" },
  fileStorage: { type: "storage.googleapis.com/storage/v2/total_bytes", aligner: "ALIGN_MEAN" },
  fileDownloads: { type: "storage.googleapis.com/network/sent_bytes_count", aligner: "ALIGN_SUM" },
};

// One value for the whole of the last 30 days: "half the requests were faster
// than this", "the busiest moments used this much of the memory".
const PERFORMANCE = {
  typicalResponse: { type: "run.googleapis.com/request_latencies", reducer: "REDUCE_PERCENTILE_50" },
  slowResponse: { type: "run.googleapis.com/request_latencies", reducer: "REDUCE_PERCENTILE_95" },
  startup: { type: "run.googleapis.com/container/startup_latencies", reducer: "REDUCE_PERCENTILE_50" },
  peakMemory: { type: "run.googleapis.com/container/memory/utilizations", reducer: "REDUCE_PERCENTILE_99" },
  peakCpu: { type: "run.googleapis.com/container/cpu/utilizations", reducer: "REDUCE_PERCENTILE_99" },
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
async function dailyValues({ type, aligner, filter }, { projectId, accessToken, start, end }) {
  const query = new URLSearchParams({
    filter: [`metric.type="${type}"`, filter].filter(Boolean).join(" AND "),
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

// One percentile over the whole range, or null when nothing was measured.
async function percentile({ type, reducer }, { projectId, accessToken, start, end }) {
  const query = new URLSearchParams({
    filter: `metric.type="${type}"`,
    "interval.startTime": start.toISOString(),
    "interval.endTime": end.toISOString(),
    "aggregation.alignmentPeriod": `${(end - start) / 1000}s`,
    "aggregation.perSeriesAligner": "ALIGN_DELTA",
    "aggregation.crossSeriesReducer": reducer,
  });
  const body = await getJson(`https://monitoring.googleapis.com/v3/projects/${projectId}/timeSeries?${query}`, accessToken);
  return body.timeSeries?.[0]?.points?.[0]?.value?.doubleValue ?? null;
}

// How long the server's builds took since `start`, in seconds.
async function buildSeconds({ projectId, accessToken, region, start }) {
  const query = new URLSearchParams({ filter: `create_time>="${start.toISOString()}"`, pageSize: "1000" });
  const body = await getJson(`https://cloudbuild.googleapis.com/v1/projects/${projectId}/locations/${region}/builds?${query}`, accessToken);
  return sum(
    (body.builds ?? [])
      .filter(({ startTime, finishTime }) => startTime && finishTime)
      .map(({ startTime, finishTime }) => (Date.parse(finishTime) - Date.parse(startTime)) / 1000)
  );
}

// How many secrets the running server is given (their number, never a value).
async function secretsInUse({ projectId, accessToken, region, service }) {
  const body = await getJson(`https://run.googleapis.com/v2/projects/${projectId}/locations/${region}/services/${service}`, accessToken);
  const variables = (body.template?.containers ?? []).flatMap(({ env }) => env ?? []);
  return new Set(variables.map(({ valueSource }) => valueSource?.secretKeyRef?.secret).filter(Boolean)).size;
}

// When the newest finished backup of the database was taken. `at` is null when
// there is none, which is as bad as a late one.
async function lastBackup({ projectId, accessToken, region, now }) {
  const body = await getJson(`https://firestore.googleapis.com/v1/projects/${projectId}/locations/${region}/backups`, accessToken);
  const times = (body.backups ?? []).filter(({ state }) => state === "READY").map(({ snapshotTime }) => Date.parse(snapshotTime));
  if (times.length === 0) return { at: null, late: true };
  const newest = Math.max(...times);
  return { at: new Date(newest).toISOString(), late: now - newest > BACKUP_LATE_MS };
}

// When the newest version of the server was uploaded.
async function lastServerUpdate({ projectId, accessToken, imageRepository }) {
  const query = new URLSearchParams({ orderBy: "uploadTime desc", pageSize: "1" });
  const body = await getJson(`https://artifactregistry.googleapis.com/v1/projects/${projectId}/${imageRepository}/dockerImages?${query}`, accessToken);
  return { at: body.dockerImages?.[0]?.uploadTime ?? null, late: false };
}

// For numbers the rest doesn't depend on: null (shown as "not available")
// when this one can't be read, say because the server isn't allowed to.
async function optional(name, promise) {
  try {
    return await promise;
  } catch (error) {
    console.warn(`Hosting usage: ${name} is not available: ${error.message}`);
    return null;
  }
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
    perMonth((imageBytes / GIB) * elapsedShare, PRICING.imageStorageGibMonths) +
    perMonth(sum(valuesOf("serverTraffic")) / GIB, PRICING.serverTrafficGib) +
    perMonth(sum(storedPerDay("backupStorage")), PRICING.backupStorageGibMonths) +
    perMonth(sum(storedPerDay("fileStorage")), PRICING.fileStorageGibMonths) +
    perMonth(sum(valuesOf("fileDownloads")) / GIB, PRICING.fileDownloadGib)
  );
}

// The usage of the last 30 days (today included) beside each free quota, how
// the server performed, and the cost of this month so far and of the month
// before. `loadUploadedBytes` tells how much the site's uploaded files take.
export async function loadHostingUsage({
  projectId,
  region,
  service,
  imageRepository,
  accessToken,
  loadUploadedBytes,
  now = new Date(),
}) {
  const today = PACIFIC_DATE.format(now);
  const currentMonth = today.slice(0, 7);
  const previousMonth = monthBefore(currentMonth);
  const firstOfLastDays = shiftDate(today, 1 - LAST_DAYS);
  const firstDay = [`${previousMonth}-01`, firstOfLastDays].sort()[0];
  const end = pacificMidnight(shiftDate(today, 1));
  const range = { projectId, accessToken, start: pacificMidnight(firstDay), end };
  const lastDaysRange = { projectId, accessToken, start: pacificMidnight(firstOfLastDays), end };

  const loadAll = async (entries, load) =>
    Object.fromEntries(await Promise.all(Object.entries(entries).map(async ([name, entry]) => [name, await load(entry)])));
  const [repository, daily, performance, builds, secrets, uploadedBytes, backup, serverUpdate] = await Promise.all([
    getJson(`https://artifactregistry.googleapis.com/v1/projects/${projectId}/${imageRepository}`, accessToken),
    loadAll(METRICS, (metric) => dailyValues(metric, range)),
    loadAll(PERFORMANCE, (metric) => percentile(metric, lastDaysRange)),
    optional("builds", buildSeconds({ ...lastDaysRange, region })),
    optional("secrets", secretsInUse({ projectId, accessToken, region, service })),
    optional("uploaded files", loadUploadedBytes()),
    optional("last backup", lastBackup({ projectId, accessToken, region, now })),
    optional("last server update", lastServerUpdate({ projectId, accessToken, imageRepository })),
  ]);
  const imageBytes = Number(repository.sizeBytes ?? 0);

  const lastDays = (metric) => [...daily[metric]].filter(([date]) => date >= firstOfLastDays).map(([, value]) => value);
  const total = (metric) => sum(lastDays(metric));
  const busiestDay = (metric) => Math.max(0, ...lastDays(metric));
  const latest = (metric) => [...daily[metric]].sort(([a], [b]) => a.localeCompare(b)).at(-1)?.[1] ?? 0;

  return {
    updatedAt: now.toISOString(),
    // `late` asks for attention; `at` alone is null when it couldn't be read.
    health: [
      { id: "lastBackup", at: null, late: false, ...backup },
      { id: "serverUpdate", at: null, late: false, ...serverUpdate },
    ],
    // `free` is null where Google gives nothing for free, and `used` is null
    // for a number that couldn't be read. `per` is what the free quota renews
    // with; a stored size has none. A daily quota comes with the busiest day,
    // the one to compare it with.
    groups: [
      {
        id: "server",
        items: [
          { id: "requests", unit: "count", used: total("requests"), free: PRICING.requests.freePerMonth, per: "month" },
          { id: "serverTime", unit: "seconds", used: total("serverSeconds"), free: PRICING.cpuSeconds.freePerMonth / SERVER_CPUS, per: "month" },
          { id: "serverMemory", unit: "gibSeconds", used: total("memoryGibSeconds"), free: PRICING.memoryGibSeconds.freePerMonth, per: "month" },
          { id: "serverTraffic", unit: "bytes", used: total("serverTraffic"), free: null, per: null },
          { id: "serverStorage", unit: "bytes", used: imageBytes, free: PRICING.imageStorageGibMonths.freePerMonth * GIB, per: null },
          { id: "builds", unit: "seconds", used: builds, free: FREE_BUILD_SECONDS_PER_MONTH, per: "month" },
          { id: "logs", unit: "bytes", used: total("logs"), free: FREE_LOG_BYTES_PER_MONTH, per: "month" },
          { id: "secrets", unit: "count", used: secrets, free: FREE_SECRET_VERSIONS, per: null },
        ],
      },
      {
        id: "database",
        items: [
          { id: "databaseReads", unit: "count", used: total("firestoreReads"), busiestDay: busiestDay("firestoreReads"), free: PRICING.firestoreReads.freePerDay, per: "day" },
          { id: "databaseWrites", unit: "count", used: total("firestoreWrites"), busiestDay: busiestDay("firestoreWrites"), free: PRICING.firestoreWrites.freePerDay, per: "day" },
          { id: "databaseDeletes", unit: "count", used: total("firestoreDeletes"), busiestDay: busiestDay("firestoreDeletes"), free: PRICING.firestoreDeletes.freePerDay, per: "day" },
          { id: "databaseStorage", unit: "bytes", used: latest("firestoreStorage"), free: GIB, per: null },
          { id: "databaseBackups", unit: "bytes", used: latest("backupStorage"), free: null, per: null },
        ],
      },
      {
        id: "site",
        items: [
          { id: "transfer", unit: "bytes", used: total("hostingTransfer"), busiestDay: busiestDay("hostingTransfer"), free: PRICING.hostingTransferGib.freePerDay * GIB, per: "day" },
          { id: "siteStorage", unit: "bytes", used: latest("hostingStorage"), free: 10 * GIB, per: null },
          { id: "uploadedFiles", unit: "bytes", used: uploadedBytes, free: null, per: null },
          { id: "fileDownloads", unit: "bytes", used: total("fileDownloads"), free: null, per: null },
        ],
      },
    ],
    performance: [
      { id: "typicalResponse", unit: "milliseconds", value: performance.typicalResponse },
      { id: "slowResponse", unit: "milliseconds", value: performance.slowResponse },
      { id: "startup", unit: "milliseconds", value: performance.startup },
      { id: "peakMemory", unit: "share", value: performance.peakMemory },
      { id: "peakCpu", unit: "share", value: performance.peakCpu },
      { id: "failedRequests", unit: "count", value: total("failedRequests") },
      { id: "rejectedRequests", unit: "count", value: total("rejectedRequests") },
    ],
    currency: "USD",
    costs: {
      current: { month: currentMonth, amount: monthCost(currentMonth, daily, imageBytes, today) },
      previous: { month: previousMonth, amount: monthCost(previousMonth, daily, imageBytes, today) },
    },
  };
}
