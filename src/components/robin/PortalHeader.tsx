import { t, tr } from "@/lib/i18n";

// Prime demo header with portal switching and language writes removed.
export function PortalHeader() {
  const lang = "en";
  return (
    <header data-robin-header className="sticky top-0 z-30 bg-header text-header-foreground">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2 px-4 py-3">
        <div className="min-w-0">
          <div className="truncate font-display text-xl font-bold tracking-wider">
            {tr(lang, "ROBIN — JOB MANAGEMENT")}
          </div>
          <div className="text-xs italic">{t(lang, "tagline")}</div>
        </div>
      </div>
    </header>
  );
}
