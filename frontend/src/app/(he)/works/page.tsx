import Works from "@/components/Works";
import type { Work } from "@/lib/api";
import { pageMetadata } from "@/lib/pageMetadata";
import { publishedList } from "@/lib/publishedData";

export const metadata = pageMetadata("/works", "he");

export default async function WorksPage() {
  return <Works initialWorks={await publishedList<Work>("/api/works")} />;
}
