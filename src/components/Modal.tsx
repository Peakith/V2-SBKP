"use client";

import { useEffect } from "react";

export function Modal({
  open,
  onClose,
  kicker,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  kicker?: string;
  title: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-[rgba(5,5,4,0.72)] px-4 py-[clamp(16px,6vh,80px)] backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl animate-modalin border border-[var(--line-2)] bg-[var(--ink)]">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] px-6 py-6 sm:px-8">
          <div>
            {kicker && <div className="sb-label mb-2">{kicker}</div>}
            <h3 className="sb-display m-0 text-[clamp(22px,3vw,32px)]">{title}</h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Sluiten"
            className="flex h-10 w-10 shrink-0 items-center justify-center border border-[var(--line-2)] text-lg transition-colors hover:border-yellow hover:bg-yellow hover:text-[var(--ink)]"
          >
            ✕
          </button>
        </div>
        <div className="px-6 py-6 sm:px-8">{children}</div>
      </div>
    </div>
  );
}
