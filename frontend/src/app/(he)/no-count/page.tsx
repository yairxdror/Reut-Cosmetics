import type { Metadata } from "next";
import VisitCountOptOut from "@/components/VisitCountOptOut";

// A private link for the owners' own phones and computers (see
// VisitCountOptOut): not linked from the site, not in the sitemap, and kept
// out of search results.
export const metadata: Metadata = {
  title: "מונה הכניסות · Visit Counter",
  robots: { index: false, follow: false },
};

export default function NoCountPage() {
  return (
    <section>
      <VisitCountOptOut />
    </section>
  );
}
