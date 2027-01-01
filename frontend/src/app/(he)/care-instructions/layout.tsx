import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/pageMetadata";

// Only sets the title and description for search results: the page itself is a
// client component, which can't export metadata.
export const metadata = pageMetadata("/care-instructions", "he");

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
