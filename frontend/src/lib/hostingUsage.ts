import { API_BASE_URL, UnauthorizedError } from "@/lib/api";

// See backend/src/services/hostingUsage.js.
export interface HostingUsageItem {
  id: string;
  unit: "count" | "seconds" | "bytes";
  // Over the last 30 days, or what is stored right now.
  used: number;
  free: number;
  // What the free quota renews with; null for a stored size.
  per: "month" | "day" | null;
  // With a daily quota: the most used on a single day.
  busiestDay?: number;
}

export interface HostingMonthCost {
  // "2026-12"
  month: string;
  amount: number;
}

export interface HostingUsage {
  items: HostingUsageItem[];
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
