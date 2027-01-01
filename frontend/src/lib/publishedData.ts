import { SITE_URL } from "@/lib/site";

// A list as it is on the live site while the page is being built, so that it
// is part of the page from the start: search engines read it without running
// anything, and visitors don't wait for it. The page then loads the current
// one, so a later change by the admin still shows at once. Without it (no
// connection, or the live server is down) the page is built empty and only
// loads it; scripts/build-firebase.mjs says so.
export async function publishedList<Item>(apiPath: string): Promise<Item[]> {
  if (process.env.NODE_ENV !== "production") return [];
  try {
    const res = await fetch(`${SITE_URL}${apiPath}`, { cache: "force-cache", signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`status ${res.status}`);
    return await res.json();
  } catch (error) {
    console.warn(`Built without the published ${apiPath}:`, error);
    return [];
  }
}
