"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/Modal";
import { Pill } from "@/components/ui";
import { APPROVAL } from "@/lib/status";
import { approveApproval, requestChanges, submitFeedback } from "./actions";
import type { Approval } from "@/lib/types";

/* ============================ Approval card ============================ */
export function ApprovalCard({ approval }: { approval: Approval }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [dialog, setDialog] = useState<null | "approve" | "changes">(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const decided = approval.status !== "pending";
  const meta = APPROVAL[approval.status];

  function run(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setError("");
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) { setError(res.error ?? "Er ging iets mis."); return; }
      setDialog(null);
      setNote("");
      router.refresh();
    });
  }

  return (
    <div className="relative flex flex-col gap-4 bg-[var(--ink)] p-6 sm:p-8">
      <span className="absolute inset-y-0 left-0 w-1 bg-yellow" />
      <div className="flex items-center gap-2.5">
        <span className="h-2.5 w-2.5 bg-yellow" />
        <span className="sb-mono text-xs font-bold uppercase tracking-[0.2em] text-yellow">
          Ter goedkeuring
        </span>
      </div>

      <div>
        <div className="sb-display text-[clamp(20px,2.6vw,28px)]">{approval.title}</div>
        {approval.description && (
          <p className="mt-2 max-w-prose text-[var(--dim)]">{approval.description}</p>
        )}
      </div>

      {decided ? (
        <div className="mt-1">
          <Pill label={meta.label} variant={meta.variant} />
          {approval.decision_note && (
            <p className="mt-3 text-sm text-[var(--dim)]">“{approval.decision_note}”</p>
          )}
        </div>
      ) : (
        <div className="mt-auto flex flex-wrap gap-3 pt-2">
          <button className="sb-btn sb-btn--solid" onClick={() => setDialog("approve")} disabled={pending}>
            ✓ Goedkeuren
          </button>
          <button className="sb-btn" onClick={() => setDialog("changes")} disabled={pending}>
            Wijziging vragen
          </button>
        </div>
      )}

      {/* Approve confirmation */}
      <Modal open={dialog === "approve"} onClose={() => setDialog(null)} kicker="Goedkeuring" title={`Goedkeuren: ${approval.title}`}>
        <p className="text-[var(--paper)]">
          Je keurt <strong>{approval.title}</strong> goed. Studio Brutaal gaat hiermee verder in de productie.
        </p>
        <p className="mt-3 text-sm text-[var(--faint)]">
          Dit is een projectmatige goedkeuring binnen de Project Hub en geen juridische ondertekening van een contract.
        </p>
        <label className="sb-label mt-5 block">Opmerking (optioneel)</label>
        <textarea className="sb-textarea mt-2" value={note} onChange={(e) => setNote(e.target.value)}
          placeholder="Bijv. akkoord, ga zo door." />
        {error && <p className="mt-3 text-sm text-yellow">{error}</p>}
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="sb-btn sb-btn--solid" disabled={pending}
            onClick={() => run(() => approveApproval({ approvalId: approval.id, projectId: approval.project_id, note }))}>
            {pending ? "Bezig…" : "Bevestig goedkeuring"}
          </button>
          <button className="sb-btn" onClick={() => setDialog(null)} disabled={pending}>Annuleren</button>
        </div>
      </Modal>

      {/* Request changes */}
      <Modal open={dialog === "changes"} onClose={() => setDialog(null)} kicker="Wijziging vragen" title={`Wijziging op ${approval.title}`}>
        <p className="text-[var(--dim)]">Laat weten wat er aangepast moet worden. Lars pakt het direct op.</p>
        <label className="sb-label mt-5 block">Toelichting</label>
        <textarea className="sb-textarea mt-2" value={note} onChange={(e) => setNote(e.target.value)}
          placeholder="Beschrijf de gewenste wijziging…" />
        {error && <p className="mt-3 text-sm text-yellow">{error}</p>}
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="sb-btn sb-btn--solid" disabled={pending || !note.trim()}
            onClick={() => run(() => requestChanges({ approvalId: approval.id, projectId: approval.project_id, note }))}>
            {pending ? "Bezig…" : "Verstuur wijzigingsverzoek"}
          </button>
          <button className="sb-btn" onClick={() => setDialog(null)} disabled={pending}>Annuleren</button>
        </div>
      </Modal>
    </div>
  );
}

/* ============================ Feedback form ============================ */
export function FeedbackForm({
  projectId,
  parentType,
  parentId,
  placeholder = "Typ hier jullie opmerkingen…",
}: {
  projectId: string;
  parentType?: "creative" | "document" | "deliverable";
  parentId?: string;
  placeholder?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [body, setBody] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  function submit() {
    setError("");
    startTransition(async () => {
      const res = await submitFeedback({ projectId, body, parentType, parentId });
      if (!res.ok) { setError(res.error ?? "Er ging iets mis."); return; }
      setBody("");
      setDone(true);
      router.refresh();
    });
  }

  return (
    <div>
      <textarea
        className="sb-textarea"
        value={body}
        onChange={(e) => { setBody(e.target.value); setDone(false); }}
        placeholder={placeholder}
      />
      <div className="mt-3.5">
        <button className="sb-btn sb-btn--solid" onClick={submit} disabled={pending || !body.trim()}>
          {pending ? "Versturen…" : "Verstuur feedback →"}
        </button>
      </div>
      {done && (
        <div className="mt-3.5 flex animate-fadein items-center gap-3 border border-yellow bg-[var(--yellow-w)] px-4 py-3.5">
          <span className="flex h-5 w-5 items-center justify-center bg-yellow text-xs text-[var(--ink)]">✓</span>
          <span className="sb-mono text-xs uppercase tracking-[0.1em]">
            Feedback ontvangen. Lars neemt binnen 24 uur contact op.
          </span>
        </div>
      )}
      {error && <p className="mt-3 text-sm text-yellow">{error}</p>}
    </div>
  );
}
