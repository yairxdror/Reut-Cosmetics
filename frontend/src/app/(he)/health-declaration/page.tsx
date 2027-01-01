import HealthDeclarationForm from "@/components/HealthDeclarationForm";
import { pageMetadata } from "@/lib/pageMetadata";

export const metadata = pageMetadata("/health-declaration", "he");

export default function HealthDeclarationPage() {
  return (
    <section>
      <HealthDeclarationForm />
    </section>
  );
}
