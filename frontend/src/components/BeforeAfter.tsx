"use client";

import { Fragment, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { useLanguage } from "@/context/LanguageContext";
import Editable from "@/components/Editable";
import EditableImage from "@/components/EditableImage";
import SiteLink from "@/components/SiteLink";
import TieredTitle from "@/components/TieredTitle";
import { SlideArrowsIcon } from "@/components/icons";
import type { StaticImageData } from "next/image";
import type { EditableImageKey } from "@/lib/editableContent";
import beforePhoto from "@/assets/images/before-after-before-1.webp";
import afterPhoto from "@/assets/images/before-after-after-1.webp";
import beforePhoto2 from "@/assets/images/before-after-before-2.webp";
import afterPhoto2 from "@/assets/images/before-after-after-2.webp";
import beforePhoto3 from "@/assets/images/before-after-before-3.webp";
import afterPhoto3 from "@/assets/images/before-after-after-3.webp";
import beforePhoto4 from "@/assets/images/before-after-before-4.webp";
import afterPhoto4 from "@/assets/images/before-after-after-4.webp";
// Phone-size copies of every photo (720px and 1040px wide), so a phone
// downloads about a quarter to a half of the full 1448px file; the browser
// picks the smallest one that is still sharp on its screen.
import before1w720 from "@/assets/images/sizes/before-after-before-1-720.webp";
import before1w1040 from "@/assets/images/sizes/before-after-before-1-1040.webp";
import after1w720 from "@/assets/images/sizes/before-after-after-1-720.webp";
import after1w1040 from "@/assets/images/sizes/before-after-after-1-1040.webp";
import before2w720 from "@/assets/images/sizes/before-after-before-2-720.webp";
import before2w1040 from "@/assets/images/sizes/before-after-before-2-1040.webp";
import after2w720 from "@/assets/images/sizes/before-after-after-2-720.webp";
import after2w1040 from "@/assets/images/sizes/before-after-after-2-1040.webp";
import before3w720 from "@/assets/images/sizes/before-after-before-3-720.webp";
import before3w1040 from "@/assets/images/sizes/before-after-before-3-1040.webp";
import after3w720 from "@/assets/images/sizes/before-after-after-3-720.webp";
import after3w1040 from "@/assets/images/sizes/before-after-after-3-1040.webp";
import before4w720 from "@/assets/images/sizes/before-after-before-4-720.webp";
import before4w1040 from "@/assets/images/sizes/before-after-before-4-1040.webp";
import after4w720 from "@/assets/images/sizes/before-after-after-4-720.webp";
import after4w1040 from "@/assets/images/sizes/before-after-after-4-1040.webp";
// Small copies of the "after" photos for the round example buttons (about
// 5KB each instead of the full 185-335KB photo).
import thumb1 from "@/assets/images/sizes/before-after-thumb-1.webp";
import thumb2 from "@/assets/images/sizes/before-after-thumb-2.webp";
import thumb3 from "@/assets/images/sizes/before-after-thumb-3.webp";
import thumb4 from "@/assets/images/sizes/before-after-thumb-4.webp";

// The slider's displayed width: the screen minus 96px of margins, at most 560px.
const PHOTO_SIZES = "(max-width: 655px) calc(100vw - 96px), 560px";

const DEFAULT_POSITION = 50;
const MIN_POSITION = 5;
const MAX_POSITION = 95;
const STEP = 5;

const SETS: Array<{
  beforeKey: EditableImageKey;
  afterKey: EditableImageKey;
  beforeFallback: typeof beforePhoto;
  afterFallback: typeof afterPhoto;
  thumbnail: typeof afterPhoto;
  beforeVariants: StaticImageData[];
  afterVariants: StaticImageData[];
}> = [
  {
    beforeKey: "beforeAfterImageBefore",
    afterKey: "beforeAfterImageAfter",
    beforeFallback: beforePhoto,
    afterFallback: afterPhoto,
    thumbnail: thumb1,
    beforeVariants: [before1w720, before1w1040],
    afterVariants: [after1w720, after1w1040],
  },
  {
    beforeKey: "beforeAfterImageBefore2",
    afterKey: "beforeAfterImageAfter2",
    beforeFallback: beforePhoto2,
    afterFallback: afterPhoto2,
    thumbnail: thumb2,
    beforeVariants: [before2w720, before2w1040],
    afterVariants: [after2w720, after2w1040],
  },
  {
    beforeKey: "beforeAfterImageBefore3",
    afterKey: "beforeAfterImageAfter3",
    beforeFallback: beforePhoto3,
    afterFallback: afterPhoto3,
    thumbnail: thumb3,
    beforeVariants: [before3w720, before3w1040],
    afterVariants: [after3w720, after3w1040],
  },
  {
    beforeKey: "beforeAfterImageBefore4",
    afterKey: "beforeAfterImageAfter4",
    beforeFallback: beforePhoto4,
    afterFallback: afterPhoto4,
    thumbnail: thumb4,
    beforeVariants: [before4w720, before4w1040],
    afterVariants: [after4w720, after4w1040],
  },
];

export default function BeforeAfter() {
  const { t, getImageUrl } = useLanguage();
  const [position, setPosition] = useState(DEFAULT_POSITION);
  const [activeSet, setActiveSet] = useState(0);
  // The example the visitor picked. It shows as selected at once; the slider
  // switches to it once both its photos have loaded, with a spinner meanwhile.
  const [requestedSet, setRequestedSet] = useState(0);
  // Examples the visitor has asked for: their photos skip the page's image
  // queue (where hidden examples come last) and download right away.
  const [urgentSets, setUrgentSets] = useState<ReadonlySet<number>>(() => new Set());
  const requestedSetRef = useRef(0);
  // Examples with a photo that failed to load (e.g. the connection dropped).
  // Picking one again remounts its photos (attempts) so they retry.
  const failedSetsRef = useRef(new Set<number>());
  const [attempts, setAttempts] = useState<Readonly<Record<number, number>>>({});
  const loadedImagesRef = useRef(new Set<string>());
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  function updateFromClientX(clientX: number) {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const fraction = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(MAX_POSITION, Math.max(MIN_POSITION, fraction)));
  }

  // Attached to the handle track only (not the images) — capturing on
  // currentTarget means it keeps tracking the drag even once the pointer
  // moves off the (fairly narrow) track and over the photos.
  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    draggingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    updateFromClientX(event.clientX);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    updateFromClientX(event.clientX);
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    draggingRef.current = false;
    event.currentTarget.releasePointerCapture(event.pointerId);
  }

  // The handle's own physical left/right meaning doesn't depend on reading
  // direction (it's dragged by clientX either way), so arrow keys are kept
  // physical too rather than logical/RTL-flipped — least surprising for a
  // pointer-driven widget where "left" always means "toward the left edge".
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setPosition((prev) => Math.max(MIN_POSITION, prev - STEP));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setPosition((prev) => Math.min(MAX_POSITION, prev + STEP));
    }
  }

  function selectSet(index: number) {
    if (failedSetsRef.current.delete(index)) {
      setAttempts((prev) => ({ ...prev, [index]: (prev[index] ?? 0) + 1 }));
    }
    requestedSetRef.current = index;
    setRequestedSet(index);
    setUrgentSets((prev) => (prev.has(index) ? prev : new Set(prev).add(index)));
    showSetWhenReady(index);
  }

  function pairKey(index: number) {
    const set = SETS[index];
    return JSON.stringify([
      getImageUrl(set.beforeKey) ?? set.beforeFallback.src,
      getImageUrl(set.afterKey) ?? set.afterFallback.src,
    ]);
  }

  function showSetWhenReady(index: number) {
    const key = pairKey(index);
    if (
      requestedSetRef.current !== index ||
      !loadedImagesRef.current.has(`${key}:before`) ||
      !loadedImagesRef.current.has(`${key}:after`)
    ) return;

    setActiveSet(index);
    setPosition(DEFAULT_POSITION);
  }

  function handleImageLoad(index: number, key: string, side: "before" | "after") {
    loadedImagesRef.current.add(`${key}:${side}`);
    showSetWhenReady(index);
  }

  // A photo failed: if it belongs to the example the visitor is waiting for,
  // call off the switch instead of leaving the spinner up for good.
  function handleImageError(index: number) {
    failedSetsRef.current.add(index);
    if (requestedSetRef.current === index && index !== activeSet) {
      requestedSetRef.current = activeSet;
      setRequestedSet(activeSet);
    }
  }

  const isSwitching = requestedSet !== activeSet;

  return (
    <section className="before-after-section">
      <TieredTitle contentKey="beforeAfterTitle" className="before-after-title" />

      <div className="before-after-slider" ref={containerRef} aria-busy={isSwitching}>
        {/* Every pair stays mounted for instant switching; their photos load
            through the page's image queue as the visitor nears the slider,
            the pair on show first and the hidden pairs after it. A pair the
            visitor picks before that downloads at once (urgentSets). */}
        {SETS.map((_, index) => {
          const current = SETS[index];
          const key = pairKey(index);
          const visible = index === activeSet;

          return (
            <Fragment key={`${index}:${key}:${attempts[index] ?? 0}`}>
              <div
                className="before-after-layer before-after-layer-base"
                style={{ visibility: visible ? "visible" : "hidden" }}
                aria-hidden={!visible}
              >
                <EditableImage
                  imageKey={current.beforeKey}
                  fallbackSrc={current.beforeFallback}
                  fallbackVariants={current.beforeVariants}
                  alt={t("beforeAfterBeforeAlt")}
                  sizes={PHOTO_SIZES}
                  loading={urgentSets.has(index) ? "eager" : undefined}
                  fetchPriority={urgentSets.has(index) ? "high" : undefined}
                  className="before-after-image"
                  onLoad={() => handleImageLoad(index, key, "before")}
                  onError={() => handleImageError(index)}
                />
                <span className="before-after-badge before-after-badge-before">
                  <Editable contentKey="beforeAfterBeforeLabel">{t("beforeAfterBeforeLabel")}</Editable>
                </span>
              </div>

              <div
                className="before-after-layer before-after-layer-reveal"
                style={{
                  clipPath: `inset(0 ${100 - position}% 0 0)`,
                  visibility: visible ? "visible" : "hidden",
                }}
                aria-hidden={!visible}
              >
                <EditableImage
                  imageKey={current.afterKey}
                  fallbackSrc={current.afterFallback}
                  fallbackVariants={current.afterVariants}
                  alt={t("beforeAfterAfterAlt")}
                  sizes={PHOTO_SIZES}
                  loading={urgentSets.has(index) ? "eager" : undefined}
                  fetchPriority={urgentSets.has(index) ? "high" : undefined}
                  className="before-after-image"
                  onLoad={() => handleImageLoad(index, key, "after")}
                  onError={() => handleImageError(index)}
                />
                <span className="before-after-badge before-after-badge-after">
                  <Editable contentKey="beforeAfterAfterLabel">{t("beforeAfterAfterLabel")}</Editable>
                </span>
              </div>
            </Fragment>
          );
        })}

        <div
          className="before-after-handle-track"
          style={{ left: `${position}%` }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <div
            className="before-after-handle"
            role="slider"
            tabIndex={0}
            aria-label={t("beforeAfterHandleLabel")}
            aria-valuemin={MIN_POSITION}
            aria-valuemax={MAX_POSITION}
            aria-valuenow={Math.round(position)}
            onKeyDown={handleKeyDown}
          >
            <SlideArrowsIcon size={18} />
          </div>
        </div>

        {isSwitching && <span className="spinner before-after-loading" aria-hidden="true" />}
      </div>

      <div className="before-after-thumbnails">
        {SETS.map((set, index) => (
          <button
            key={set.afterKey}
            type="button"
            className={`before-after-thumbnail-btn${
              index === requestedSet ? " before-after-thumbnail-btn-active" : ""
            }`}
            onClick={() => selectSet(index)}
            aria-pressed={index === requestedSet}
            aria-label={`${t("beforeAfterExampleLabel")} ${index + 1}`}
          >
            <EditableImage
              imageKey={set.afterKey}
              fallbackSrc={set.thumbnail}
              alt={`${t("beforeAfterExampleLabel")} ${index + 1}: ${t("beforeAfterAfterAlt")}`}
              sizes="56px"
              className="before-after-thumbnail-image"
            />
          </button>
        ))}
      </div>

      <SiteLink className="btn btn-black before-after-more" href="/works">
        <Editable contentKey="worksMoreLink">{t("worksMoreLink")}</Editable>
      </SiteLink>
    </section>
  );
}
