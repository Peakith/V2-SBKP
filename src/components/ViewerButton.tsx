"use client";

import { useState } from "react";
import { Modal } from "@/components/Modal";
import { CinematicFrame } from "@/components/ui";

/** A CTA button that opens a modal previewing an asset (cinematic frame + details). */
export function ViewerButton({
  label,
  solid,
  block,
  kicker,
  title,
  frameLabels,
  frameRatio = "16/9",
  children,
}: {
  label: string;
  solid?: boolean;
  block?: boolean;
  kicker?: string;
  title: string;
  frameLabels?: string[];
  frameRatio?: string;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`sb-btn ${solid ? "sb-btn--solid" : ""} ${block ? "sb-btn--block" : ""}`}
      >
        {label} <span aria-hidden>→</span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} kicker={kicker} title={title}>
        <CinematicFrame ratio={frameRatio} labels={frameLabels} className="mb-6" />
        {children}
      </Modal>
    </>
  );
}
