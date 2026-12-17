import Link from "next/link";
import { PageShell } from "@/components/ui";

export default function NotFound() {
  return (
    <PageShell eyebrow="404" title="Page not found" description="That page isn't part of PRISM Learn.">
      <p className="mt-4">
        <Link href="/" className="text-xs text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent">
          Back to the curriculum
        </Link>
      </p>
    </PageShell>
  );
}
