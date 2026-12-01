import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils.js";

export function Pagination({ page, totalPages, buildHref, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) {
      pages.push(i);
    } else if (pages[pages.length - 1] !== "...") {
      pages.push("...");
    }
  }

  const renderControl = (targetPage, label, disabled, key) => {
    const className = cn(
      "inline-flex h-9 min-w-[36px] items-center justify-center rounded-lg border px-2.5 text-sm font-medium transition-colors",
      targetPage === page
        ? "border-primary bg-primary text-primary-foreground"
        : "border-border bg-card text-foreground hover:bg-muted",
      disabled && "pointer-events-none opacity-40"
    );

    if (buildHref && !disabled) {
      return (
        <Link key={key} href={buildHref(targetPage)} className={className}>
          {label}
        </Link>
      );
    }
    return (
      <button
        key={key}
        type="button"
        disabled={disabled}
        onClick={() => onPageChange?.(targetPage)}
        className={className}
      >
        {label}
      </button>
    );
  };

  return (
    <nav className="flex items-center justify-center gap-1.5 pt-4" aria-label="Pagination">
      {renderControl(
        Math.max(1, page - 1),
        <ChevronLeft className="h-4 w-4" />,
        page <= 1,
        "prev"
      )}
      {pages.map((p, idx) =>
        p === "..." ? (
          <span key={`ellipsis-${idx}`} className="px-2 text-sm text-muted-foreground">
            ...
          </span>
        ) : (
          renderControl(p, p, false, `page-${p}`)
        )
      )}
      {renderControl(
        Math.min(totalPages, page + 1),
        <ChevronRight className="h-4 w-4" />,
        page >= totalPages,
        "next"
      )}
    </nav>
  );
}
