"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useSitePath } from "@/components/SiteLink";
import { isAdminLoggedIn } from "@/lib/adminAuth";
import { isBrowserExcludedFromVisitCount, recordVisit } from "@/lib/visits";

// Runs `task` once the page has finished loading and the browser is idle, so
// the report never competes with the page's own first requests (the hero
// image above all). Returns a cancel function.
function whenPageSettled(task: () => void): () => void {
  let idleHandle = 0;
  let timer = 0;
  function schedule() {
    if (typeof window.requestIdleCallback === "function") {
      idleHandle = window.requestIdleCallback(task, { timeout: 3000 });
    } else {
      timer = window.setTimeout(task, 1000);
    }
  }
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
  return () => {
    window.removeEventListener("load", schedule);
    if (idleHandle) window.cancelIdleCallback(idleHandle);
    window.clearTimeout(timer);
  };
}

function isCounted(): boolean {
  return !isBrowserExcludedFromVisitCount() && !isAdminLoggedIn();
}

// A page view whose report is waiting for the page to settle.
interface PendingReport {
  path: string;
  cancel: () => void;
}

// Sends the waiting report right away. Used when the visitor moves to
// another page or leaves / switches away before the page settled: the view
// still happened, and a closed or hidden page may never get to send it.
// Checked again here in case the admin logged in meanwhile.
function sendNow(pending: RefObject<PendingReport | null>) {
  const report = pending.current;
  if (!report) return;
  pending.current = null;
  report.cancel();
  if (isCounted()) recordVisit(report.path);
}

// Reports each page the visitor opens, including ones reached through the
// site's own links, to the anonymous visit counter, once per page view.
export default function VisitTracker() {
  // the same page in English counts as that page
  const { path: pathname } = useSitePath();
  const pending = useRef<PendingReport | null>(null);

  useEffect(() => {
    // Already waiting for this page: React's development-only second run.
    if (pending.current?.path === pathname) return;
    sendNow(pending);
    if (!isCounted()) return;
    const cancel = whenPageSettled(() => {
      pending.current = null;
      if (isCounted()) recordVisit(pathname);
    });
    pending.current = { path: pathname, cancel };
  }, [pathname]);

  useEffect(() => {
    function onVisibilityChange() {
      if (document.visibilityState === "hidden") sendNow(pending);
    }
    function onPageHide() {
      sendNow(pending);
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, []);

  return null;
}
