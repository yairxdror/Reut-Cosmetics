import type { Metadata } from "next";
import Faq from "@/components/Faq";

export const metadata: Metadata = { title: "שאלות ותשובות · FAQ" };

export default function FaqPage() {
  return <Faq />;
}
