import type { Metadata } from "next";
import HealthDeclarationForm from "@/components/HealthDeclarationForm";

export const metadata: Metadata = { title: "הצהרת בריאות · Health Declaration" };

export default function HealthDeclarationPage() {
  return (
    <section>
      <HealthDeclarationForm />
    </section>
  );
}
