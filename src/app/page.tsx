import { ShieldCheck } from "lucide-react";
import Image from "next/image";
import { Suspense } from "react";
import { Catalog, CatalogFallback } from "@/components/catalog-view";
import { Separator } from "@/components/ui/separator";

export default function HomePage() {
  return (
    <div className="page-frame">
      <header className="flex items-center justify-between gap-4 pb-7 sm:gap-8 sm:pb-9">
        <div>
          <h1 className="font-display text-4xl leading-none font-semibold tracking-tight sm:text-6xl">
            Tool library
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            Format data, convert values, and debug text in your browser.
          </p>
        </div>
        <Image
          src="/icons/android-icon-192x192.png"
          alt=""
          width={112}
          height={112}
          unoptimized
          className="size-19 shrink-0 sm:size-28"
        />
      </header>
      <div className="relative mb-5 sm:mb-7">
        <Separator />
        <div aria-hidden="true" className="brand-stripe absolute inset-y-0 left-0 w-24" />
      </div>
      <Suspense fallback={<CatalogFallback />}>
        <Catalog />
      </Suspense>
      <footer className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
        <p>Tool inputs stay in your browser. Temporary Email uses Maildrop.</p>
      </footer>
    </div>
  );
}
