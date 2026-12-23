"use client";

import { FileUp } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert/Alert";
import { Button } from "@/components/ui/Button/Button";
import { CmykBar } from "@/components/ui/CmykBar/CmykBar";
import { Logo } from "@/components/ui/Logo/Logo";
import { type ArtworkOrder, type ArtworkSlot, fileProblem, loadArtworkOrder, sendArtwork } from "@/lib/artworkLink";
import styles from "./ArtworkUpload.module.css";

type State =
  | { status: "loading" }
  | { status: "ready"; order: ArtworkOrder }
  | { status: "error"; title: string; message: string };

const STATUS: Record<string, [string, string]> = {
  MISSING: ["waiting", "File needed"],
  IN_REVIEW: ["review", "Being checked"],
  APPROVED: ["done", "Approved"],
  WAIVED: ["done", "No file needed"],
  REVISION_REQUESTED: ["change", "Change needed"],
  REJECTED: ["change", "New file needed"],
};
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

export function ArtworkUpload({ token, contact }: { token: string; contact: { phone: string; phoneHref: string } }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const load = useCallback(async () => {
    try {
      setState({ status: "ready", order: await loadArtworkOrder(token) });
    } catch (e) {
      const error = e as Error & { detail?: string };
      setState({ status: "error", title: error.message, message: error.detail ?? "" });
    }
  }, [token]);
  useEffect(() => void load(), [load]);

  const slots = state.status === "ready" ? state.order.items.flatMap((i) => i.slots) : [];
  const todo = slots.filter((s) => s.canUpload && s.status !== "IN_REVIEW").length;
  return (
    <div className={styles.page} data-focus-page="">
      <CmykBar />
      <div className={`container ${styles.inner}`}>
        <Logo />
        {state.status === "loading" ? <p role="status">Loading your order…</p> : null}
        {state.status === "error" ? (
          <Alert tone="error" title={state.title} live>
            {state.message}
          </Alert>
        ) : null}
        {state.status === "ready" ? (
          <>
            <header className={styles.head}>
              <p className="t-overline">Order {state.order.orderNumber}</p>
              <h1 className="t-h2">Upload your artwork</h1>
              <p className="t-body-m">
                {todo
                  ? `${todo} ${todo === 1 ? "file is" : "files are"} still needed. We check every file before printing.`
                  : "We have everything we need for now. We’ll email you if a file needs a change."}
              </p>
              <p className="t-body-s">This private link works until {day(state.order.expiresAt)}.</p>
            </header>
            {!state.order.storageReady ? (
              <Alert tone="warning" title="Uploads aren’t available right now">
                Please try again later, or contact us.
              </Alert>
            ) : null}
            {state.order.items.map((item) => (
              <section key={item.id} className={styles.card} aria-labelledby={`item-${item.id}`}>
                <div>
                  <h2 id={`item-${item.id}`} className="t-h4">
                    {item.product}
                  </h2>
                  <p className="t-body-s">
                    Quantity {item.quantity.toLocaleString("en-IN")}
                    {item.spec ? ` · ${item.spec}` : ""}
                  </p>
                </div>
                {item.slots.map((slot) => (
                  <Slot
                    key={slot.key}
                    token={token}
                    itemId={item.id}
                    slot={slot}
                    enabled={state.order.storageReady}
                    onSent={load}
                  />
                ))}
              </section>
            ))}
          </>
        ) : null}
        <p className="t-body-s">
          Need help? Call <a href={contact.phoneHref}>{contact.phone}</a> or reply to our email.
        </p>
      </div>
    </div>
  );
}

function Slot({
  token,
  itemId,
  slot,
  enabled,
  onSent,
}: {
  token: string;
  itemId: string;
  slot: ArtworkSlot;
  enabled: boolean;
  onSent: () => Promise<void>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [round, setRound] = useState(0);
  const [tone, text] = STATUS[slot.status] ?? ["waiting", "File needed"];
  const id = `file-${itemId}-${slot.key}`;
  const busy = progress !== null;

  const submit = async () => {
    if (!file) return;
    setError(null);
    setSent(false);
    setProgress(0);
    try {
      await sendArtwork(token, { orderItemId: itemId, slotKey: slot.key, file, note }, setProgress);
      setFile(null);
      setNote("");
      setRound((r) => r + 1);
      setSent(true);
      await onSent();
    } catch (e) {
      const problem = e as Error & { detail?: string };
      setError([problem.message, problem.detail].filter(Boolean).join(". "));
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className={styles.slot}>
      <div className={styles.slotHead}>
        <h3 className="t-h5">{slot.label}</h3>
        <span className={styles.status} data-tone={tone}>
          {text}
        </span>
      </div>
      {slot.file ? (
        <p className={`t-body-s ${styles.file}`}>
          {slot.file.name} · version {slot.file.version} · sent {day(slot.file.submittedAt)}
        </p>
      ) : null}
      {tone === "change" ? (
        <Alert tone="warning" title="What to change">
          {slot.reasons.length ? (
            <ul>
              {slot.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          ) : null}
          {slot.message ? <p className={styles.message}>{slot.message}</p> : null}
        </Alert>
      ) : null}
      {tone === "review" && slot.warnings.length ? (
        <Alert tone="info" title="We noticed">
          <ul>
            {slot.warnings.map((w) => (
              <li key={w.code}>{w.message}</li>
            ))}
          </ul>
        </Alert>
      ) : null}
      {sent ? <Alert tone="success" title="File received. We’ll check it and email you." live /> : null}
      {slot.canUpload && enabled ? (
        <form
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <p className="t-body-s">
            {[
              slot.printArea ? `Print area ${slot.printArea}` : "",
              Number(slot.bleedMm) && !/bleed/i.test(slot.printArea ?? "")
                ? `${Number(slot.bleedMm)} mm bleed on each side`
                : "",
              Number(slot.safeMm) ? `keep text ${Number(slot.safeMm)} mm inside the edge` : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <div className={styles.field}>
            <label htmlFor={id} className="t-label-m">
              {slot.file ? "Replace the file" : "Choose your file"}
            </label>
            <input
              key={round}
              id={id}
              type="file"
              accept={slot.acceptedTypes.map((t) => `.${t}`).join(",")}
              disabled={busy}
              aria-describedby={`${id}-hint`}
              onChange={(e) => {
                const chosen = e.target.files?.[0] ?? null;
                const problem = chosen ? fileProblem(chosen, slot) : null;
                setSent(false);
                setError(problem);
                setFile(problem ? null : chosen);
              }}
            />
            <span id={`${id}-hint`} className="t-body-xs">
              {slot.acceptedTypes.map((t) => t.toUpperCase()).join(", ")} · up to {slot.maxMb} MB
            </span>
          </div>
          {file ? (
            <div className={styles.field}>
              <label htmlFor={`${id}-note`} className="t-label-m">
                Note for our team (optional)
              </label>
              <textarea
                id={`${id}-note`}
                rows={2}
                maxLength={500}
                value={note}
                disabled={busy}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          ) : null}
          {error ? <Alert tone="error" title={error} live /> : null}
          {busy ? (
            <div role="status" className="t-body-s">
              <progress max={100} value={progress} aria-label="Upload progress" />
              {progress < 100 ? `Uploading… ${progress}%` : "Checking the file…"}
            </div>
          ) : null}
          <Button type="submit" icon={FileUp} disabled={!file || busy} className={styles.send}>
            {busy ? "Sending…" : "Send file"}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
