import Faq from "@/components/Faq";
import type { FaqItem } from "@/lib/api";
import { pageMetadata } from "@/lib/pageMetadata";
import { publishedList } from "@/lib/publishedData";

export const metadata = pageMetadata("/faq", "he");

export default async function FaqPage() {
  return <Faq initialFaqs={await publishedList<FaqItem>("/api/faq")} />;
}
