import PermanentMakeup from "@/components/PermanentMakeup";
import { pageMetadata } from "@/lib/pageMetadata";

export const metadata = pageMetadata("/permanent-makeup", "he");

export default function PermanentMakeupPage() {
  return <PermanentMakeup />;
}
