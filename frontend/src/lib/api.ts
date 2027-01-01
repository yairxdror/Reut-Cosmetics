export const API_BASE_URL =
  process.env.NEXT_PUBLIC_DEPLOY_TARGET === "firebase"
    ? ""
    : process.env.NEXT_PUBLIC_API_BASE_URL ||
      (process.env.NODE_ENV === "production" ? "" : "http://localhost:4001");

export interface HealthDeclarationPayload {
  fullName: string;
  idNumber: string;
  phone: string;
  answers: Record<string, "yes" | "no">;
  details: Record<string, string>;
  healthDeclarationConfirmed: boolean;
  agreementAccepted: boolean;
  privacyConsentAccepted: boolean;
}

export async function submitHealthDeclaration(
  // leaveEmpty: see components/Honeypot.tsx
  payload: HealthDeclarationPayload & { leaveEmpty: string }
): Promise<{ id: number; submittedAt: string }> {
  const res = await fetch(`${API_BASE_URL}/api/health-declarations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Failed to submit health declaration: ${res.status}`);
  }
  return res.json();
}

type ConsentField = "healthDeclarationConfirmed" | "agreementAccepted" | "privacyConsentAccepted";

// The consent flags are optional here because a stored record is only as
// complete as the form version that wrote it — the admin UI must be able to
// tell "not recorded" apart from an explicit false.
export interface HealthDeclarationSubmission
  extends Omit<HealthDeclarationPayload, ConsentField>,
    Partial<Pick<HealthDeclarationPayload, ConsentField>> {
  id: number;
  submittedAt: string;
}

export class UnauthorizedError extends Error {}

export interface HealthDeclarationsPage {
  items: HealthDeclarationSubmission[];
  total: number;
  hasMore: boolean;
}

export async function fetchHealthDeclarations(
  token: string,
  options: { search?: string; offset?: number; limit?: number } = {},
  signal?: AbortSignal
): Promise<HealthDeclarationsPage> {
  const params = new URLSearchParams();
  if (options.search) params.set("search", options.search);
  if (options.offset) params.set("offset", String(options.offset));
  if (options.limit) params.set("limit", String(options.limit));
  const query = params.toString();

  const res = await fetch(`${API_BASE_URL}/api/health-declarations${query ? `?${query}` : ""}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });
  if (res.status === 401 || res.status === 403) {
    throw new UnauthorizedError("Not authorized");
  }
  if (!res.ok) {
    throw new Error(`Failed to load health declarations: ${res.status}`);
  }
  return res.json();
}

export interface Review {
  id: number;
  name: string;
  rating: number;
  text: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CreatedReview extends Review {
  editToken: string;
}

export async function fetchReviews(): Promise<Review[]> {
  const res = await fetch(`${API_BASE_URL}/api/reviews`);
  if (!res.ok) {
    throw new Error(`Failed to load reviews: ${res.status}`);
  }
  return res.json();
}

export class RateLimitError extends Error {}
export class EditNotAllowedError extends Error {}

export async function submitReview(
  payload: { name: string; rating: number; text: string; leaveEmpty: string; publicationConsent: boolean }
): Promise<CreatedReview> {
  const res = await fetch(`${API_BASE_URL}/api/reviews`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (res.status === 429) {
    throw new RateLimitError("Too many reviews submitted");
  }
  if (!res.ok) {
    throw new Error(`Failed to submit review: ${res.status}`);
  }
  return res.json();
}

export async function updateReview(
  id: number,
  editToken: string,
  payload: { name: string; rating: number; text: string }
): Promise<Review> {
  const res = await fetch(`${API_BASE_URL}/api/reviews/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, editToken }),
  });
  if (res.status === 429) {
    throw new RateLimitError("Too many edit attempts");
  }
  if (res.status === 403 || res.status === 404) {
    throw new EditNotAllowedError("Edit not allowed");
  }
  if (!res.ok) {
    throw new Error(`Failed to update review: ${res.status}`);
  }
  return res.json();
}

// Thrown when the review is already gone (e.g. an admin double-clicked
// delete, or deleted it from another tab moments earlier) — the caller
// treats this as success rather than a real failure, since the end state
// the admin wanted (the review being gone) is already true.
export class AlreadyDeletedError extends Error {}

export async function deleteReview(token: string, id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/api/reviews/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401 || res.status === 403) {
    throw new UnauthorizedError("Not authorized");
  }
  if (res.status === 404) {
    throw new AlreadyDeletedError("Review already deleted");
  }
  if (!res.ok) {
    throw new Error(`Failed to delete review: ${res.status}`);
  }
}

export type LegalPage = "privacyPolicy" | "terms" | "accessibility";

export interface SiteContent {
  text: Record<string, { he: string; en: string }>;
  images: Record<string, string>;
  pageLastUpdated?: Partial<Record<LegalPage, string>>;
}

export async function fetchSiteContent(): Promise<SiteContent> {
  const res = await fetch(`${API_BASE_URL}/api/content`);
  if (!res.ok) {
    throw new Error(`Failed to load site content: ${res.status}`);
  }
  return res.json();
}

export async function updateContentText(
  token: string,
  key: string,
  payload: { he: string; en: string }
): Promise<{ key: string; he: string; en: string; page?: LegalPage; pageLastUpdated?: string }> {
  const res = await fetch(`${API_BASE_URL}/api/content/text/${key}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  if (res.status === 401 || res.status === 403) {
    throw new UnauthorizedError("Not authorized");
  }
  if (!res.ok) {
    throw new Error(`Failed to update content: ${res.status}`);
  }
  return res.json();
}

export async function uploadContentImage(
  token: string,
  key: string,
  file: File
): Promise<{ key: string; url: string }> {
  const formData = new FormData();
  formData.append("image", file);

  // No Content-Type header here — the browser sets the multipart boundary
  // itself. Setting it manually (like every JSON call above does) strips
  // that boundary and breaks the upload.
  const res = await fetch(`${API_BASE_URL}/api/content/images/${key}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (res.status === 401 || res.status === 403) {
    throw new UnauthorizedError("Not authorized");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error || `Failed to upload image: ${res.status}`);
  }
  return res.json();
}

export interface FaqItem {
  id: number;
  heQuestion: string;
  enQuestion: string;
  heAnswer: string;
  enAnswer: string;
}

export type FaqFields = Omit<FaqItem, "id">;

export async function fetchFaqs(): Promise<FaqItem[]> {
  const res = await fetch(`${API_BASE_URL}/api/faq`);
  if (!res.ok) {
    throw new Error(`Failed to load FAQ: ${res.status}`);
  }
  return res.json();
}

export async function createFaq(token: string, fields: FaqFields): Promise<FaqItem> {
  const res = await fetch(`${API_BASE_URL}/api/faq`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(fields),
  });
  if (res.status === 401 || res.status === 403) {
    throw new UnauthorizedError("Not authorized");
  }
  if (!res.ok) {
    throw new Error(`Failed to add question: ${res.status}`);
  }
  return res.json();
}

export async function updateFaq(token: string, id: number, fields: FaqFields): Promise<FaqItem> {
  const res = await fetch(`${API_BASE_URL}/api/faq/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(fields),
  });
  if (res.status === 401 || res.status === 403) {
    throw new UnauthorizedError("Not authorized");
  }
  if (!res.ok) {
    throw new Error(`Failed to update question: ${res.status}`);
  }
  return res.json();
}

export async function deleteFaq(token: string, id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/api/faq/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401 || res.status === 403) {
    throw new UnauthorizedError("Not authorized");
  }
  if (!res.ok) {
    throw new Error(`Failed to delete question: ${res.status}`);
  }
}

// A photo on the works page. The addresses are turned into full ones by
// workImageUrl.
export interface Work {
  id: number;
  service: string;
  image: string;
  smallImage: string;
}

// An uploaded photo has a full address on the live site and one on the server
// ("/uploads/...") in local development; the photos the site started with are
// its own files ("/works/...", see frontend/public).
export function workImageUrl(address: string): string {
  if (address.startsWith("/uploads/")) return `${API_BASE_URL}${address}`;
  if (address.startsWith("/")) return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${address}`;
  return address;
}

export async function fetchWorks(): Promise<Work[]> {
  const res = await fetch(`${API_BASE_URL}/api/works`);
  if (!res.ok) {
    throw new Error(`Failed to load works: ${res.status}`);
  }
  return res.json();
}

export async function createWork(token: string, service: string, file: File): Promise<Work> {
  const formData = new FormData();
  formData.append("service", service);
  formData.append("image", file);

  // No Content-Type header, as in uploadContentImage.
  const res = await fetch(`${API_BASE_URL}/api/works`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (res.status === 401 || res.status === 403) {
    throw new UnauthorizedError("Not authorized");
  }
  if (!res.ok) {
    throw new Error(`Failed to add work: ${res.status}`);
  }
  return res.json();
}

export async function deleteWork(token: string, id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/api/works/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401 || res.status === 403) {
    throw new UnauthorizedError("Not authorized");
  }
  // 404: already deleted, from another tab say.
  if (!res.ok && res.status !== 404) {
    throw new Error(`Failed to delete work: ${res.status}`);
  }
}

export class InvalidCredentialsError extends Error {}

export async function loginAdmin(email: string, password: string): Promise<{ token: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    // keeps the cookies the login sets, see lib/adminAuth.ts
    credentials: "include",
  });
  if (res.status === 401) {
    throw new InvalidCredentialsError("Invalid email or password");
  }
  if (!res.ok) {
    throw new Error(`Login failed: ${res.status}`);
  }
  return res.json();
}
