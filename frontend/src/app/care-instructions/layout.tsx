import type { Metadata } from "next";
import type { ReactNode } from "react";

// Only sets the browser-tab title: the page itself is a client component,
// which can't export metadata.
export const metadata: Metadata = { title: "הוראות לטיפול · Treatment Instructions" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
