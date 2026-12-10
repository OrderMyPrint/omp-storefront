"use client";

import { Mic, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import styles from "./Header.module.css";

/** The browser's speech recognition (Chrome, Edge, Safari), typed loosely: it isn't in the DOM types. */
type Recognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  abort(): void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const ERRORS: Record<string, string> = {
  "not-allowed": "Allow the microphone to search by voice.",
  "service-not-allowed": "Voice search isn't available in this browser.",
  "no-speech": "Didn't catch that — try again.",
  network: "Voice search needs a connection.",
  "audio-capture": "No microphone found.",
};

/**
 * Site search with voice input (docs/approvals/header-menu-approval.md). Submits to /search?q=….
 * The mic shows only where the browser supports speech recognition; speech fills the box and searches.
 */
export function SearchForm({ className }: { className?: string }) {
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const recognition = useRef<Recognition | null>(null);
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setSupported(!!recognitionCtor());
    return () => recognition.current?.abort();
  }, []);

  const listen = () => {
    if (listening) {
      recognition.current?.abort();
      return;
    }
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "en-IN";
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript?.trim();
      if (!text || !input.current) return;
      input.current.value = text;
      form.current?.requestSubmit();
    };
    r.onerror = (event) =>
      setMessage(ERRORS[event.error] ?? (event.error === "aborted" ? null : "Voice search stopped."));
    r.onend = () => setListening(false);
    recognition.current = r;
    setMessage(null);
    setListening(true);
    try {
      r.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <form ref={form} role="search" action="/search" className={cx(styles.searchForm, className)}>
      <label htmlFor="site-search" className="visually-hidden">
        Search products
      </label>
      <Search size={20} aria-hidden="true" className={styles.searchIcon} />
      <input
        ref={input}
        id="site-search"
        name="q"
        type="search"
        placeholder={listening ? "Listening…" : "Search visiting cards, stickers, T-shirts…"}
        className={`t-body-m ${styles.searchInput}`}
        autoComplete="off"
        onInput={() => setMessage(null)}
      />
      {supported ? (
        <button
          type="button"
          className={styles.micButton}
          data-listening={listening}
          aria-pressed={listening}
          aria-label={listening ? "Stop voice search" : "Search by voice"}
          title={listening ? "Stop voice search" : "Search by voice"}
          onClick={listen}
        >
          <Mic size={20} aria-hidden="true" />
        </button>
      ) : null}
      <span className={cx("t-body-xs", styles.searchMessage)} role="status" aria-live="polite">
        {message}
      </span>
    </form>
  );
}
