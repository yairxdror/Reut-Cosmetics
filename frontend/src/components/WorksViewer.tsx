"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { workImageUrl, type Work } from "@/lib/api";
import { ChevronIcon, CloseIcon } from "@/components/icons";

// How far a finger moves sideways, in pixels, to turn to another photo.
const SWIPE_DISTANCE = 45;

// One photo of the works page over the whole screen, whole rather than cropped,
// with the ones beside it a swipe, a key or a button away. A native dialog: it
// keeps the keyboard inside, closes on Escape and on the phone's back gesture,
// and returns the focus to the photo that opened it.
export default function WorksViewer({
  works,
  index,
  serviceName,
  onMove,
  onClose,
}: {
  works: Work[];
  index: number;
  serviceName: (work: Work) => string;
  onMove: (index: number) => void;
  onClose: () => void;
}) {
  const { t, language } = useLanguage();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [loadedId, setLoadedId] = useState<number | null>(null);
  const work = works[index];
  const hasPrevious = index > 0;
  const hasNext = index < works.length - 1;

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    const scrollContainer = document.querySelector<HTMLElement>(".page-scroll");
    if (scrollContainer) scrollContainer.style.overflow = "hidden";
    return () => {
      dialog?.close();
      if (scrollContainer) scrollContainer.style.overflow = "";
    };
  }, []);

  // The next photo is fetched while this one is looked at.
  const nextAddress = works[index + 1]?.image;
  useEffect(() => {
    if (nextAddress && loadedId === work.id) new window.Image().src = workImageUrl(nextAddress);
  }, [nextAddress, loadedId, work.id]);

  function goPrevious() {
    if (hasPrevious) onMove(index - 1);
  }

  function goNext() {
    if (hasNext) onMove(index + 1);
  }

  // Toward the left edge is forward in Hebrew and back in English.
  function goLeft() {
    if (language === "he") goNext();
    else goPrevious();
  }

  function goRight() {
    if (language === "he") goPrevious();
    else goNext();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowLeft") goLeft();
    else if (event.key === "ArrowRight") goRight();
  }

  function handleTouchStart(event: TouchEvent) {
    // Two fingers are zooming in, not turning the page.
    touchStart.current =
      event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
  }

  function handleTouchEnd(event: TouchEvent) {
    const start = touchStart.current;
    touchStart.current = null;
    // Zoomed in, a sideways drag looks around the photo.
    if (!start || (window.visualViewport?.scale ?? 1) > 1.01) return;
    const x = event.changedTouches[0].clientX - start.x;
    const y = event.changedTouches[0].clientY - start.y;
    if (Math.abs(x) < SWIPE_DISTANCE || Math.abs(x) < Math.abs(y)) return;
    // The photo follows the finger: dragged right, the one on its left comes in.
    if (x > 0) goLeft();
    else goRight();
  }

  const name = serviceName(work);

  return (
    <dialog
      ref={dialogRef}
      className="works-viewer"
      aria-label={t("worksTitle")}
      // Escape. React's development-only second run also closes it for a moment.
      onClose={() => {
        if (dialogRef.current && !dialogRef.current.open) onClose();
      }}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      // Anywhere beside the photo and the buttons closes it.
      onClick={(event) => {
        if (!(event.target as Element).closest("button, img")) onClose();
      }}
    >
      <button type="button" className="works-viewer-button works-viewer-close" onClick={onClose} aria-label={t("ariaClose")}>
        <CloseIcon size={22} />
      </button>
      <div className="works-viewer-stage">
        {loadedId !== work.id && <span className="spinner works-viewer-spinner" aria-hidden="true" />}
        {/* eslint-disable-next-line @next/next/no-img-element -- its size isn't known ahead, and the export can't resize it */}
        <img
          key={work.id}
          className="works-viewer-image"
          src={workImageUrl(work.image)}
          alt={`${name}, ${t("worksPhoto")} ${index + 1}`}
          onLoad={() => setLoadedId(work.id)}
          onError={() => setLoadedId(work.id)}
        />
      </div>
      <div className="works-viewer-bar">
        {works.length > 1 && (
          <button
            type="button"
            className="works-viewer-button works-viewer-previous"
            onClick={goPrevious}
            aria-disabled={!hasPrevious}
            aria-label={t("worksPrevious")}
          >
            <ChevronIcon size={24} />
          </button>
        )}
        <p className="works-viewer-caption" aria-live="polite">
          <span>{name}</span>
          {works.length > 1 && (
            <span className="works-viewer-count" dir="ltr">
              {index + 1} / {works.length}
            </span>
          )}
        </p>
        {works.length > 1 && (
          <button
            type="button"
            className="works-viewer-button works-viewer-next"
            onClick={goNext}
            aria-disabled={!hasNext}
            aria-label={t("worksNext")}
          >
            <ChevronIcon size={24} />
          </button>
        )}
      </div>
    </dialog>
  );
}
