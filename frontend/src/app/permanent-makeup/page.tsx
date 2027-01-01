import type { Metadata } from "next";
import PermanentMakeup from "@/components/PermanentMakeup";

export const metadata: Metadata = { title: "איפור קבוע · Permanent Makeup" };

export default function PermanentMakeupPage() {
  return <PermanentMakeup />;
}
