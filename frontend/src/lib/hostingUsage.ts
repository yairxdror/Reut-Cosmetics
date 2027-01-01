import { API_BASE_URL, UnauthorizedError } from "@/lib/api";

// See backend/src/services/hostingUsage.js.
export type HostingUnit = "count" | "seconds" | "milliseconds" | "bytes" | "gibSeconds" | "share";

export interface HostingUsageItem {
  id: string;
  unit: HostingUnit;
  // Over the last 30 days, or what is stored right now. Null when the server
  // couldn't read it.
  used: number | null;
  // Null where Google gives nothing for free.
  free: number | null;
  // What the free quota renews with; null for a stored size.
  per: "month" | "day" | null;
  // With a daily quota: the most used on a single day.
  busiestDay?: number;
}

export interface HostingPerformanceItem {
  id: string;
  unit: HostingUnit;
  // Null when nothing was measured.
  value: number | null;
}

export interface HostingHealthItem {
  id: string;
  // An ISO date. Null when it couldn't be read, or, if late, when there is none.
  at: string | null;
  late: boolean;
}

export interface HostingMonthCost {
  // "2026-12"
  month: string;
  amount: number;
}

export interface HostingUsage {
  // When the numbers were read, as an ISO date.
  updatedAt: string;
  health: HostingHealthItem[];
  groups: { id: string; items: HostingUsageItem[] }[];
  performance: HostingPerformanceItem[];
  currency: string;
  costs: { current: HostingMonthCost; previous: HostingMonthCost };
}

// The development server has no Google Cloud project to report on.
export class LiveOnlyError extends Error {}

export async function fetchHostingUsage(token: string, signal?: AbortSignal): Promise<HostingUsage> {
  const res = await fetch(`${API_BASE_URL}/api/hosting-usage`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });
  if (res.status === 401 || res.status === 403) {
    throw new UnauthorizedError("Not authorized");
  }
  if (res.status === 503) {
    const body = await res.json().catch(() => null);
    if (body?.code === "LIVE_ONLY") throw new LiveOnlyError("Only available on the live site");
  }
  if (!res.ok) {
    throw new Error(`Failed to load hosting usage: ${res.status}`);
  }
  return res.json();
}
