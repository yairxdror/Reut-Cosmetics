"use client";

import { useEffect, useState } from "react";
import { useLanguage, type TranslationKey } from "@/context/LanguageContext";
import { useAdmin } from "@/context/AdminContext";
import { clearAdminToken, getAdminToken } from "@/lib/adminAuth";
import { deleteWork, fetchWorks, UnauthorizedError, workImageUrl, type Work } from "@/lib/api";
import { WHATSAPP_URL } from "@/lib/contact";
import ClinicLine from "@/components/ClinicLine";
import Editable from "@/components/Editable";
import QueuedImage from "@/components/QueuedImage";
import TieredTitle from "@/components/TieredTitle";
import WorksUpload from "@/components/WorksUpload";
import WorksViewer from "@/components/WorksViewer";
import { CloseIcon, WhatsAppIcon } from "@/components/icons";

// The treatments a photo can belong to, by the names the server keeps
// (SERVICES in backend/src/routes/works.js), in the order of the filter.
export const WORK_SERVICES: { service: string; nameKey: TranslationKey }[] = [
  { service: "permanentMakeup", nameKey: "service1Title" },
  { service: "eyebrowDesign", nameKey: "ebPageTitle" },
  { service: "bridalMakeup", nameKey: "service2Title" },
  { service: "facialWaxing", nameKey: "service4Title" },
];

// How many photos are on the first screen, and so don't wait their turn.
const FIRST_PHOTOS = 3;

// The works page: photos of treatments done at the clinic, newest first. A
// logged-in admin adds and deletes them right here.
// initialWorks: the ones the page was built with, if any (lib/publishedData.ts).
export default function Works({ initialWorks }: { initialWorks: Work[] }) {
  const { t } = useLanguage();
  const { isAdmin } = useAdmin();
  const [works, setWorks] = useState<Work[]>(initialWorks);
  const [loadState, setLoadState] = useState<"loading" | "loaded" | "error">(
    initialWorks.length > 0 ? "loaded" : "loading"
  );
  const [chosenService, setChosenService] = useState<string | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  useEffect(() => {
    fetchWorks()
      .then((items) => {
        setWorks(items);
        setLoadState("loaded");
      })
      // the photos the page came with are still good to look at
      .catch(() => setLoadState((state) => (state === "loaded" ? state : "error")));
  }, []);

  const services = WORK_SERVICES.filter(({ service }) => works.some((work) => work.service === service));
  // Back to everything if the last photo of the chosen treatment is deleted.
  const service = services.some((item) => item.service === chosenService) ? chosenService : null;
  const shown = service ? works.filter((work) => work.service === service) : works;
  const openIndex = shown.findIndex((work) => work.id === openId);

  function serviceName(work: Work) {
    const known = WORK_SERVICES.find((item) => item.service === work.service);
    return known ? t(known.nameKey) : "";
  }

  async function handleDelete(work: Work) {
    if (!window.confirm(t("worksDeleteConfirm"))) return;
    const token = getAdminToken();
    try {
      if (!token) throw new UnauthorizedError("Not logged in");
      await deleteWork(token, work.id);
      setWorks((prev) => prev.filter((item) => item.id !== work.id));
    } catch (error) {
      if (error instanceof UnauthorizedError) clearAdminToken();
      window.alert(t(error instanceof UnauthorizedError ? "editSessionExpired" : "worksDeleteFailed"));
    }
  }

  const filters = [{ service: null, nameKey: "worksFilterAll" as TranslationKey }, ...services];

  return (
    <article className="works-page">
      <header className="works-head">
        <TieredTitle as="h1" contentKey="worksTitle" className="works-title" />
        <p className="works-lead">
          <Editable contentKey="worksLead">{t("worksLead")}</Editable>
        </p>
        {isAdmin && (
          <button type="button" className="btn btn-black works-add" onClick={() => setIsUploadOpen(true)}>
            {t("worksAddButton")}
          </button>
        )}
      </header>

      {services.length > 1 && (
        <div className="works-filter" role="group" aria-label={t("worksFilterLabel")}>
          {filters.map((item) => (
            <button
              key={item.service ?? "all"}
              type="button"
              className="works-filter-option"
              aria-pressed={item.service === service}
              onClick={() => setChosenService(item.service)}
            >
              {t(item.nameKey)}
            </button>
          ))}
        </div>
      )}

      {loadState === "loading" && <span className="spinner works-spinner" aria-hidden="true" />}
      {loadState === "error" && <p className="works-status">{t("worksLoadError")}</p>}
      {loadState === "loaded" && works.length === 0 && <p className="works-status">{t("worksEmpty")}</p>}

      <ul className="works-grid">
        {shown.map((work, index) => (
          <li className="works-item" key={work.id}>
            <button type="button" className="works-photo" onClick={() => setOpenId(work.id)}>
              <QueuedImage
                src={workImageUrl(work.smallImage)}
                alt={`${serviceName(work)}, ${t("worksPhoto")} ${index + 1}`}
                fill
                unoptimized
                sizes="(max-width: 700px) 50vw, 350px"
                className="works-image"
                loading={index < FIRST_PHOTOS ? "eager" : undefined}
              />
            </button>
            {isAdmin && (
              <button
                type="button"
                className="works-delete"
                onClick={() => handleDelete(work)}
                aria-label={t("worksDeleteButton")}
              >
                <CloseIcon size={16} />
              </button>
            )}
            <p className="works-service" aria-hidden="true">
              {serviceName(work)}
            </p>
          </li>
        ))}
      </ul>

      <div className="works-contact">
        <a className="btn-hero btn-hero-gold" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
          <WhatsAppIcon size={18} />
          {t("whatsappCta")}
        </a>
        <ClinicLine />
      </div>

      {openIndex !== -1 && (
        <WorksViewer
          works={shown}
          index={openIndex}
          serviceName={serviceName}
          onMove={(index) => setOpenId(shown[index].id)}
          onClose={() => setOpenId(null)}
        />
      )}
      {isUploadOpen && (
        <WorksUpload
          onAdded={(work) => setWorks((prev) => [work, ...prev])}
          onClose={() => setIsUploadOpen(false)}
        />
      )}
    </article>
  );
}
