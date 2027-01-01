"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { clearAdminToken, getAdminToken } from "@/lib/adminAuth";
import { createWork, UnauthorizedError, type Work } from "@/lib/api";
import EditPopover from "@/components/EditPopover";
import { WORK_SERVICES } from "@/components/Works";

// What the server accepts (backend/src/middleware/receiveImage.js).
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 15 * 1024 * 1024;

interface ChosenPhoto {
  file: File;
  preview: string;
}

// The admin's form for adding photos to the works page, several at a time.
export default function WorksUpload({ onAdded, onClose }: { onAdded: (work: Work) => void; onClose: () => void }) {
  const { t } = useLanguage();
  const [service, setService] = useState("");
  const [photos, setPhotos] = useState<ChosenPhoto[]>([]);
  // The number of the photo on its way, and of how many; null when idle.
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState("");

  // Closing in the middle would leave the admin unsure what was uploaded.
  useEffect(() => {
    if (!progress) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [progress]);

  function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    const wrongType = files.some((file) => !ACCEPTED_TYPES.includes(file.type));
    const tooLarge = files.some((file) => file.size > MAX_SIZE_BYTES);
    setError(wrongType ? t("editImageInvalidType") : tooLarge ? t("editImageTooLarge") : "");
    photos.forEach((photo) => URL.revokeObjectURL(photo.preview));
    setPhotos(
      files
        .filter((file) => ACCEPTED_TYPES.includes(file.type) && file.size <= MAX_SIZE_BYTES)
        .map((file) => ({ file, preview: URL.createObjectURL(file) }))
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      // One at a time, last first: each goes to the top of the page, so they
      // end up in the order they were chosen.
      for (let left = photos; left.length > 0; left = left.slice(0, -1)) {
        setProgress({ current: photos.length - left.length + 1, total: photos.length });
        const token = getAdminToken();
        if (!token) throw new UnauthorizedError("Not logged in");
        const photo = left[left.length - 1];
        onAdded(await createWork(token, service, photo.file));
        URL.revokeObjectURL(photo.preview);
        setPhotos(left.slice(0, -1));
      }
      onClose();
    } catch (failure) {
      if (failure instanceof UnauthorizedError) clearAdminToken();
      setError(t(failure instanceof UnauthorizedError ? "editSessionExpired" : "worksUploadFailed"));
      setProgress(null);
    }
  }

  const isUploading = progress !== null;

  return (
    <EditPopover title={t("worksAddButton")} onClose={isUploading ? () => {} : onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label className="form-label" htmlFor="works-service">
            {t("worksServiceLabel")}
          </label>
          <select
            id="works-service"
            className="form-input"
            value={service}
            onChange={(event) => setService(event.target.value)}
            disabled={isUploading}
          >
            <option value="" disabled>
              {t("worksServicePlaceholder")}
            </option>
            {WORK_SERVICES.map((item) => (
              <option key={item.service} value={item.service}>
                {t(item.nameKey)}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="works-files">
            {t("worksFilesLabel")}
          </label>
          <input
            id="works-files"
            className="form-input"
            type="file"
            accept={ACCEPTED_TYPES.join(",")}
            multiple
            onChange={handleFiles}
            disabled={isUploading}
          />
          {photos.length > 0 && (
            <div className="works-upload-previews">
              {photos.map((photo) => (
                // eslint-disable-next-line @next/next/no-img-element -- transient local blob: URL, not an optimizable source
                <img key={photo.preview} src={photo.preview} alt="" />
              ))}
            </div>
          )}
          <p className="works-upload-note">{t("worksConsentNote")}</p>
        </div>
        <div className="form-submit-row">
          <button className="btn btn-black" type="submit" disabled={!service || photos.length === 0 || isUploading}>
            {progress ? `${t("worksUploading")} ${progress.current}/${progress.total}` : t("editSave")}
          </button>
          {error && (
            <span className="form-error" role="alert">
              {error}
            </span>
          )}
        </div>
      </form>
    </EditPopover>
  );
}
