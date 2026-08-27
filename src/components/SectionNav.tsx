"use client";

import { useEffect, useState } from "react";

export function SectionNav({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    items.forEach((it) => {
      const el = document.getElementById(it.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [items]);

  return (
    <nav className="no-scrollbar flex items-center gap-1 overflow-x-auto" aria-label="Secties">
      {items.map((it) => (
        <a
          key={it.id}
          href={`#${it.id}`}
          className={`sb-mono whitespace-nowrap px-2.5 py-2 text-[11px] uppercase tracking-[0.14em] transition-colors ${
            active === it.id ? "bg-yellow text-[var(--ink)]" : "text-[var(--dim)] hover:text-[var(--paper)]"
          }`}
        >
          {it.label}
        </a>
      ))}
    </nav>
  );
}
