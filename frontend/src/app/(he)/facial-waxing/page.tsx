import FacialWaxing from "@/components/FacialWaxing";
import { pageMetadata } from "@/lib/pageMetadata";

export const metadata = pageMetadata("/facial-waxing", "he");

export default function FacialWaxingPage() {
  return <FacialWaxing />;
}
