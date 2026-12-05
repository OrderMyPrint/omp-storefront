"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, ChevronDown, Tag } from "lucide-react";
import { Button } from "@/components/ui/Button/Button";
import { TextField } from "@/components/ui/Field/TextField";
import { formatINR } from "@/lib/format";
import { applyCoupon, removeCoupon, type ServerCart } from "@/lib/serverCart";
import styles from "./CouponBox.module.css";

/**
 * Figma "Coupon Box" (SF-CART-01): Collapsed → Entering → Checking → Applied or Rejected.
 * The code is checked by the API against the server cart; its reason is shown as the error.
 */
export function CouponBox({ coupon }: { coupon: ServerCart["coupon"] }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const value = code.trim();
    if (!value) return setError("Enter a coupon code.");
    setBusy(true);
    setError(null);
    try {
      await applyCoupon(value);
      setCode("");
      setOpen(false);
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await removeCoupon();
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (coupon?.valid) {
    return (
      <div className={styles.applied} role="status">
        <CheckCircle2 size={20} aria-hidden="true" />
        <div className={styles.appliedText}>
          <p className="t-label-m">{coupon.code} applied</p>
          <p className="t-body-xs">You save {formatINR(Number(coupon.discount))} before GST</p>
          {error ? <p className={`t-body-xs ${styles.error}`}>{error}</p> : null}
        </div>
        <button type="button" className={`t-label-s ${styles.link}`} onClick={remove} disabled={busy}>
          {busy ? "Removing…" : "Remove"}
        </button>
      </div>
    );
  }

  // A coupon saved on the cart that no longer applies (expired, cart changed…): say why, offer another.
  const stale = coupon && !coupon.valid ? coupon : null;

  if (!open && !stale) {
    return (
      <button
        type="button"
        className={`t-label-m ${styles.toggle}`}
        aria-expanded="false"
        onClick={() => setOpen(true)}
      >
        <Tag size={20} aria-hidden="true" />
        <span>Have a coupon code?</span>
        <ChevronDown size={20} aria-hidden="true" />
      </button>
    );
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <TextField
        label="Coupon code"
        name="coupon"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={30}
        value={code}
        onChange={(event) => setCode(event.target.value)}
        disabled={busy}
        autoFocus={open}
        error={error ?? (stale ? `${stale.code}: ${stale.message ?? "This code no longer applies."}` : undefined)}
        className={styles.field}
      />
      <Button type="submit" variant="secondary" disabled={busy} className={styles.apply}>
        {busy ? "Checking…" : "Apply"}
      </Button>
      {stale ? (
        <button type="button" className={`t-label-s ${styles.link} ${styles.clear}`} onClick={remove} disabled={busy}>
          Remove {stale.code}
        </button>
      ) : null}
    </form>
  );
}
