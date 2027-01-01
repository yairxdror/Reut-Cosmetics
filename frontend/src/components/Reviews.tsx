"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useAdmin } from "@/context/AdminContext";
import {
  deleteReview,
  fetchReviews,
  submitReview,
  updateReview,
  AlreadyDeletedError,
  EditNotAllowedError,
  RateLimitError,
  UnauthorizedError,
  type Review,
} from "@/lib/api";
import { clearAdminToken, getAdminToken } from "@/lib/adminAuth";
import { saveEditToken, getEditToken } from "@/lib/reviewEditTokens";
import { containsLink } from "@/lib/linkFilter";
import { containsProfanity } from "@/lib/profanityFilter";
import { useIsNear } from "@/lib/nearViewport";
import { PencilIcon, QuoteIcon, StarIcon } from "@/components/icons";
import Editable from "@/components/Editable";
import Honeypot from "@/components/Honeypot";
import TieredTitle from "@/components/TieredTitle";

const MIN_TEXT_LENGTH = 3;
const MAX_TEXT_LENGTH = 500;
const VISIBLE_REVIEW_ROWS_LIMIT = 6;
const EDIT_WINDOW_MS = 15 * 60 * 1000;

// Visitors see the section only once it has this many reviews: an empty or
// nearly empty one works against the business. The admin always sees it, and
// so does anyone who opens the home page with #reviews, the link the owner
// sends customers for writing the first ones.
const MIN_REVIEWS_TO_SHOW = 3;
const REVIEWS_HASH = "#reviews";

// Stays true for the rest of the visit, so moving on to another #link on the
// page doesn't take the section away.
let openedByLink = false;

function getOpenedByLink() {
  if (window.location.hash === REVIEWS_HASH) openedByLink = true;
  return openedByLink;
}

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function StarRating({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <div className="review-stars" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((star) => (
        <StarIcon key={star} size={size} className={star <= value ? "star-filled" : "star-empty"} />
      ))}
    </div>
  );
}

function StarRatingInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (rating: number) => void;
}) {
  const [hovered, setHovered] = useState(0);

  return (
    <div className="review-stars-input" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className="review-star-btn"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star}`}
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(star)}
        >
          <StarIcon size={26} className={star <= (hovered || value) ? "star-filled" : "star-empty"} />
        </button>
      ))}
    </div>
  );
}

export default function Reviews() {
  const { t, language } = useLanguage();
  const { isAdmin } = useAdmin();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "loaded" | "error">("loading");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [leaveEmpty, setLeaveEmpty] = useState("");
  const [publicationConsent, setPublicationConsent] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    rating?: string;
    text?: string;
    publicationConsent?: string;
    form?: string;
  }>({});
  const [status, setStatus] = useState<"idle" | "submitting">("idle");
  const [moderationError, setModerationError] = useState("");
  const [deletingIds, setDeletingIds] = useState<Set<number>>(new Set());
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const gridRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  // Fetched only as the visitor scrolls near the section, so a visit that
  // stays near the top never calls the server for them.
  const isNear = useIsNear(sectionRef);
  const isOpenedByLink = useSyncExternalStore(subscribeToHash, getOpenedByLink, () => false);
  const isShown = isAdmin || isOpenedByLink || reviews.length >= MIN_REVIEWS_TO_SHOW;

  // The browser looked for #reviews before the section was on the page.
  useEffect(() => {
    if (isOpenedByLink && window.location.hash === REVIEWS_HASH) sectionRef.current?.scrollIntoView();
  }, [isOpenedByLink]);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(interval);
  }, []);

  const editableReviewIds = useMemo(() => {
    const ids = new Set<number>();
    for (const review of reviews) {
      if (!getEditToken(review.id)) continue;
      if (now - new Date(review.createdAt).getTime() < EDIT_WINDOW_MS) {
        ids.add(review.id);
      }
    }
    return ids;
  }, [reviews, now]);

  useEffect(() => {
    if (!isNear) return;
    let cancelled = false;
    fetchReviews()
      .then((data) => {
        if (!cancelled) {
          setReviews(data);
          setLoadState("loaded");
        }
      })
      .catch(() => {
        if (!cancelled) setLoadState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [isNear]);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    function updateClipHeight() {
      if (!grid) return;
      if (reviews.length <= VISIBLE_REVIEW_ROWS_LIMIT) {
        grid.style.maxHeight = "";
        return;
      }
      const sixthCard = grid.children[VISIBLE_REVIEW_ROWS_LIMIT - 1] as HTMLElement | undefined;
      if (!sixthCard) return;
      const gridTop = grid.getBoundingClientRect().top;
      const cardBottom = sixthCard.getBoundingClientRect().bottom;
      grid.style.maxHeight = `${Math.ceil(cardBottom - gridTop) + 12}px`;
    }

    updateClipHeight();
    window.addEventListener("resize", updateClipHeight);
    return () => window.removeEventListener("resize", updateClipHeight);
  }, [reviews]);

  useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsModalOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    const scrollContainer = document.querySelector<HTMLElement>(".page-scroll");
    if (scrollContainer) scrollContainer.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (scrollContainer) scrollContainer.style.overflow = "";
    };
  }, [isModalOpen]);

  const isFormComplete =
    name.trim().length > 0 &&
    rating >= 1 &&
    text.trim().length >= MIN_TEXT_LENGTH &&
    (Boolean(editingReview) || publicationConsent);

  function resetForm() {
    setName("");
    setRating(0);
    setText("");
    setLeaveEmpty("");
    setPublicationConsent(false);
    setErrors({});
    setStatus("idle");
  }

  function openCreateModal() {
    resetForm();
    setEditingReview(null);
    setIsModalOpen(true);
  }

  function openEditModal(review: Review) {
    setName(review.name);
    setRating(review.rating);
    setText(review.text);
    setPublicationConsent(false);
    setErrors({});
    setStatus("idle");
    setEditingReview(review);
    setIsModalOpen(true);
  }

  async function handleAdminDelete(review: Review) {
    if (deletingIds.has(review.id)) return; // already in flight — ignore a rapid re-click
    if (!window.confirm(t("reviewDeleteConfirm"))) return;
    const token = getAdminToken();
    if (!token) {
      clearAdminToken();
      return;
    }

    setModerationError("");
    setDeletingIds((prev) => new Set(prev).add(review.id));
    try {
      await deleteReview(token, review.id);
      setReviews((prev) => prev.filter((item) => item.id !== review.id));
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        clearAdminToken();
        setModerationError(t("reviewDeleteError"));
      } else if (error instanceof AlreadyDeletedError) {
        // The end state the admin wanted — this review being gone — is
        // already true (e.g. deleted moments earlier from another tab or
        // a rapid double-click). Reflect that instead of showing a scary
        // "couldn't delete" error for something that isn't actually wrong.
        setReviews((prev) => prev.filter((item) => item.id !== review.id));
      } else {
        setModerationError(t("reviewDeleteError"));
      }
    } finally {
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(review.id);
        return next;
      });
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const nextErrors: typeof errors = {};
    const trimmedName = name.trim();
    const trimmedText = text.trim();

    if (!trimmedName) nextErrors.name = t("reviewNameRequired");
    else if (containsProfanity(trimmedName)) nextErrors.name = t("reviewProfanityError");
    else if (containsLink(trimmedName)) nextErrors.name = t("reviewLinkError");

    if (rating < 1) nextErrors.rating = t("reviewRatingRequired");

    if (!trimmedText) nextErrors.text = t("reviewTextRequired");
    else if (trimmedText.length < MIN_TEXT_LENGTH) nextErrors.text = t("reviewTextTooShort");
    else if (trimmedText.length > MAX_TEXT_LENGTH) nextErrors.text = t("reviewTextTooLong");
    else if (containsProfanity(trimmedText)) nextErrors.text = t("reviewProfanityError");
    else if (containsLink(trimmedText)) nextErrors.text = t("reviewLinkError");

    if (!editingReview && !publicationConsent) {
      nextErrors.publicationConsent = t("reviewConsentRequired");
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setStatus("submitting");
    try {
      if (editingReview) {
        const editToken = getEditToken(editingReview.id);
        if (!editToken) throw new EditNotAllowedError("Missing edit token");
        const updated = await updateReview(editingReview.id, editToken, {
          name: trimmedName,
          rating,
          text: trimmedText,
        });
        setReviews((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      } else {
        const created = await submitReview({
          name: trimmedName,
          rating,
          text: trimmedText,
          leaveEmpty,
          publicationConsent,
        });
        saveEditToken(created.id, created.editToken);
        const publicReview: Review = {
          id: created.id,
          name: created.name,
          rating: created.rating,
          text: created.text,
          createdAt: created.createdAt,
          updatedAt: created.updatedAt,
        };
        setReviews((prev) => [publicReview, ...prev]);
      }
      setIsModalOpen(false);
      setEditingReview(null);
      resetForm();
    } catch (err) {
      setStatus("idle");
      const message =
        err instanceof RateLimitError
          ? t("reviewRateLimited")
          : err instanceof EditNotAllowedError
            ? t("reviewEditExpired")
            : t("reviewGenericError");
      setErrors({ form: message });
    }
  }

  // Nothing to see, but still in its place on the page: scrolling near it is
  // what loads the reviews, and so finds out whether there are enough.
  if (!isShown) return <section className="reviews-section reviews-section-hidden" ref={sectionRef} />;

  return (
    <section className="reviews-section" id="reviews" ref={sectionRef}>
      <div className="reviews-header-row">
        <TieredTitle contentKey="reviewsTitle" className="reviews-title" />
        <button type="button" className="btn btn-black" onClick={openCreateModal}>
          <Editable contentKey="addReviewButton">{t("addReviewButton")}</Editable>
        </button>
      </div>

      {isAdmin && loadState === "loaded" && reviews.length < MIN_REVIEWS_TO_SHOW && (
        <p className="reviews-admin-note">
          {t("reviewsHiddenNote")}{" "}
          <bdi>{`${window.location.origin}${window.location.pathname}${REVIEWS_HASH}`}</bdi>
        </p>
      )}
      {loadState === "loading" && <p className="reviews-status">…</p>}
      {loadState === "error" && <p className="reviews-status">{t("reviewsLoadError")}</p>}
      {moderationError && <p className="form-error reviews-status">{moderationError}</p>}
      {loadState === "loaded" && reviews.length === 0 && <p className="reviews-status">{t("reviewsEmpty")}</p>}

      {loadState === "loaded" && reviews.length > 0 && (
        <div
          ref={gridRef}
          className={`reviews-grid ${reviews.length > VISIBLE_REVIEW_ROWS_LIMIT ? "reviews-grid-scroll" : ""}`}
        >
          {reviews.map((review) => (
            <div className="review-card" key={review.id}>
              <QuoteIcon size={26} className="review-quote-icon" />
              <StarRating value={review.rating} />
              <p className="review-text">{review.text}</p>
              <div className="review-meta">
                <span className="review-name">{review.name}</span>
                <span className="review-meta-right">
                  <span className="review-date">
                    {new Date(review.createdAt).toLocaleDateString(language === "he" ? "he-IL" : "en-US")}
                    {review.updatedAt && ` · ${t("reviewEditedLabel")}`}
                  </span>
                  {editableReviewIds.has(review.id) && (
                    <button
                      type="button"
                      className="review-edit-btn"
                      onClick={() => openEditModal(review)}
                      aria-label={t("reviewEditFormTitle")}
                    >
                      <PencilIcon size={14} />
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      className="review-edit-btn review-delete-btn"
                      onClick={() => handleAdminDelete(review)}
                      disabled={deletingIds.has(review.id)}
                      aria-label={t("reviewDeleteButton")}
                    >
                      ✕
                    </button>
                  )}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="review-modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div
            className="review-modal-panel"
            role="dialog"
            aria-modal="true"
            aria-label={editingReview ? t("reviewEditFormTitle") : t("reviewFormTitle")}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sidebar-header sidebar-header-centered">
              <h2 className="text-gold" style={{ margin: 0 }}>
                {editingReview ? t("reviewEditFormTitle") : t("reviewFormTitle")}
              </h2>
              <button className="btn-glass-thin" onClick={() => setIsModalOpen(false)} aria-label={t("ariaClose")}>
                ✕
              </button>
            </div>

            <p className="review-required-note">
              <span className="form-required">*</span> {t("requiredFieldsNote")}
            </p>

            <form onSubmit={handleSubmit} noValidate>
              <Honeypot value={leaveEmpty} onChange={setLeaveEmpty} />

              <div className="form-field">
                <label className="form-label" htmlFor="review-name">
                  {t("reviewNameLabel")} <span className="form-required">*</span>
                </label>
                <input
                  id="review-name"
                  className="form-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>

              <div className="form-field">
                <span className="form-label">
                  {t("reviewRatingLabel")} <span className="form-required">*</span>
                </span>
                <StarRatingInput label={t("reviewRatingLabel")} value={rating} onChange={setRating} />
                {errors.rating && <span className="form-error">{errors.rating}</span>}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="review-text">
                  {t("reviewTextLabel")} <span className="form-required">*</span>
                </label>
                <textarea
                  id="review-text"
                  className="form-textarea"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={t("reviewTextPlaceholder")}
                  maxLength={MAX_TEXT_LENGTH}
                  rows={4}
                />
                {errors.text && <span className="form-error">{errors.text}</span>}
              </div>

              {!editingReview && (
                <>
                  <div className="form-checkbox-row">
                    <input
                      type="checkbox"
                      aria-labelledby="review-consent-text"
                      checked={publicationConsent}
                      onChange={(event) => setPublicationConsent(event.target.checked)}
                    />
                    <span id="review-consent-text">
                      <Editable contentKey="reviewPublishConsentText">{t("reviewPublishConsentText")}</Editable>{" "}
                      <span className="form-required">*</span>
                    </span>
                  </div>
                  {errors.publicationConsent && (
                    <span className="form-error">{errors.publicationConsent}</span>
                  )}
                </>
              )}

              <div className="form-submit-row">
                <button className="btn btn-black" type="submit" disabled={!isFormComplete || status === "submitting"}>
                  {editingReview
                    ? status === "submitting"
                      ? t("reviewUpdating")
                      : <Editable contentKey="reviewUpdate">{t("reviewUpdate")}</Editable>
                    : status === "submitting"
                      ? t("reviewSubmitting")
                      : <Editable contentKey="reviewSubmit">{t("reviewSubmit")}</Editable>}
                </button>
                {errors.form && <span className="form-error">{errors.form}</span>}
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
