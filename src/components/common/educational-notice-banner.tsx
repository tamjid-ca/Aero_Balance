import { ShieldAlert } from "lucide-react";

export function EducationalNoticeBanner() {
  return (
    <aside
      aria-label="Educational simulator notice"
      className="border-b border-sky-200/80 bg-sky-50/90 px-4 py-2.5 text-sky-950 sm:px-6 lg:px-8"
    >
      <div className="mx-auto flex max-w-7xl items-start gap-2.5 text-xs sm:items-center sm:text-sm">
        <ShieldAlert
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-sky-700 sm:mt-0"
        />
        <p className="leading-relaxed">
          <strong className="font-semibold text-sky-950">
            Educational Simulator Only — Not for Flight Release:
          </strong>{" "}
          AeroBalance demonstrates weight-and-balance concepts and is not approved for
          operational dispatch or airworthiness decisions. Always verify official
          aircraft limits in the applicable POH/AFM.
        </p>
      </div>
    </aside>
  );
}
