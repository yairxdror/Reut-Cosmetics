"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useAdmin } from "@/context/AdminContext";
import { includeThisBrowserInVisitCount, setVisitCountOptOut } from "@/lib/visits";
import type { TranslationKey } from "@/translations/he";

type Status = "saving" | "optedOut" | "counted" | "error";

const TEXT: Record<Exclude<Status, "saving">, { title: TranslationKey; body: TranslationKey; action: TranslationKey }> = {
  optedOut: { title: "visitsOptOutTitle", body: "visitsOptOutText", action: "visitsOptOutUndo" },
  counted: { title: "visitsOptInTitle", body: "visitsOptInText", action: "visitsOptInRedo" },
  error: { title: "visitsOptOutErrorTitle", body: "visitsOptOutErrorText", action: "visitsOptOutRetry" },
};

// The private /no-count page. Opening it once leaves this browser out of the
// visit counter for good, so the owners' own phones and computers aren't
// counted without logging in on them: the server remembers it in a cookie
// that every visit renews (backend/src/utils/browserCookie.js). This page's
// own view isn't counted either, since it isn't one of the counted pages. A
// button counts the browser again and back; a logged-in admin's browser is
// never counted anyway, so it gets none.
export default function VisitCountOptOut() {
  const { t } = useLanguage();
  const { isAdmin } = useAdmin();
  const [status, setStatus] = useState<Status>("saving");
  // What the last request asked for, for "try again".
  const [wanted, setWanted] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setVisitCountOptOut(true).then(
      (optedOut) => !cancelled && setStatus(optedOut ? "optedOut" : "counted"),
      () => !cancelled && setStatus("error"),
    );
    return () => {
      cancelled = true;
    };
  }, []);

  async function apply(optOut: boolean) {
    setWanted(optOut);
    setStatus("saving");
    try {
      const optedOut = await setVisitCountOptOut(optOut);
      // also drop the marker an old admin login left in this browser
      if (!optedOut) includeThisBrowserInVisitCount();
      setStatus(optedOut ? "optedOut" : "counted");
    } catch {
      setStatus("error");
    }
  }

  if (status === "saving") {
    return (
      <div className="form-success-banner visits-opt-out" role="status" aria-label={t("visitsOptOutSaving")}>
        <span className="spinner visits-opt-out-spinner" aria-hidden="true" />
      </div>
    );
  }

  const text = TEXT[status];
  const next = status === "error" ? wanted : status === "counted";

  return (
    <div className="form-success-banner visits-opt-out">
      <div role="status">
        <h1 className="text-gold">{t(text.title)}</h1>
        <p>{t(text.body)}</p>
      </div>
      {status === "optedOut" && <p>{t("visitsOptOutOtherDevices")}</p>}
      {!(isAdmin && status === "optedOut") && (
        <button type="button" className="btn btn-black" onClick={() => apply(next)}>
          {t(text.action)}
        </button>
      )}
    </div>
  );
}
