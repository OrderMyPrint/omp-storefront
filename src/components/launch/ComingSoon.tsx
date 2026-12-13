"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import styles from "./ComingSoon.module.css";

type Props = {
  launchAt: string;
  autoLive: boolean;
  headline: string;
  message: string;
  contact: { phone: string; phoneHref: string; hours: string };
};

const UNITS = [
  { key: "days", label: "Days", ms: 86_400_000 },
  { key: "hours", label: "Hours", ms: 3_600_000 },
  { key: "minutes", label: "Minutes", ms: 60_000 },
  { key: "seconds", label: "Seconds", ms: 1000 },
] as const;

function split(ms: number) {
  let rest = Math.max(0, ms);
  return UNITS.map((u) => {
    const value = Math.floor(rest / u.ms);
    rest -= value * u.ms;
    return { ...u, value };
  });
}

const launchDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

const launchTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** A countdown to launch on a printer's proof sheet, with crop marks and a CMYK colour bar. */
export function ComingSoon({ launchAt, autoLive, headline, message, contact }: Props) {
  const target = Date.parse(launchAt);
  // null until mounted, so server and browser render the same first frame.
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const remaining = now === null ? null : target - now;
  const done = remaining !== null && remaining <= 0;

  // When the countdown ends and the site opens by itself, load the real site.
  useEffect(() => {
    if (!done || !autoLive) return;
    const id = window.setTimeout(() => window.location.replace("/"), 4000);
    return () => window.clearTimeout(id);
  }, [done, autoLive]);

  const parts = split(remaining ?? target - Date.parse("2026-01-01T00:00:00Z"));
  const midnight = launchTime(launchAt) === "12:00 am";

  return (
    <div className={styles.page} data-coming-soon>
      <div className={styles.stripe} aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>

      <div className={styles.stage}>
        <section className={styles.sheet} aria-labelledby="cs-title">
          <div className={styles.marks} aria-hidden="true">
            <span className={styles.crop} data-corner="tl" />
            <span className={styles.crop} data-corner="tr" />
            <span className={styles.crop} data-corner="bl" />
            <span className={styles.crop} data-corner="br" />
            <span className={styles.reg} data-side="left" />
            <span className={styles.reg} data-side="right" />
          </div>
          <div className={styles.cmyk} aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>

          <Image
            className={styles.logo}
            src="/images/logo-compact.png"
            alt="Order My Print"
            width={770}
            height={347}
            priority
          />

          <p className={styles.eyebrow}>
            {done ? "We're open" : `Opening ${launchDate(launchAt)}${midnight ? "" : ` · ${launchTime(launchAt)}`}`}
          </p>
          <h1 id="cs-title" className={styles.title}>
            {done && autoLive ? "The presses are running" : headline}
          </h1>
          {message ? <p className={styles.message}>{message}</p> : null}

          {done ? (
            <div className={styles.doneBox} role="status">
              {autoLive ? (
                <>
                  <p>Taking you to the shop…</p>
                  {/* A full page load, so the launch check runs again. */}
                  {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                  <a className={styles.enter} href="/">
                    Enter the shop
                  </a>
                </>
              ) : (
                <p>We&rsquo;re putting on the finishing touches. Please check back very soon.</p>
              )}
            </div>
          ) : (
            <div className={styles.timer} role="timer" aria-live="off" data-ready={now !== null}>
              {parts.map((p) => (
                <div key={p.key} className={styles.unit}>
                  <span className={styles.value}>{now === null ? "––" : String(p.value).padStart(2, "0")}</span>
                  <span className={styles.label}>{p.label}</span>
                </div>
              ))}
            </div>
          )}
          {!done && now !== null ? (
            <p className="visually-hidden">
              {parts[0].value} days, {parts[1].value} hours and {parts[2].value} minutes to go.
            </p>
          ) : null}

          <div className={styles.contact}>
            <span>Questions or a bulk order before we open?</span>
            <a href={contact.phoneHref}>{contact.phone}</a>
            <span className={styles.hours}>{contact.hours}</span>
          </div>
        </section>
      </div>

      <p className={styles.foot}>Order My Print · Custom printing online in India</p>
    </div>
  );
}
