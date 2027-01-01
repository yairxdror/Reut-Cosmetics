import type { Metadata } from "next";
import FacialWaxing from "@/components/FacialWaxing";

export const metadata: Metadata = { title: "שעווה בפנים · Facial Waxing" };

export default function FacialWaxingPage() {
  return <FacialWaxing />;
}
