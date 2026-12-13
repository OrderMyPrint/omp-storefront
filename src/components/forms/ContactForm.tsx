"use client";

import { Send } from "lucide-react";
import { useState } from "react";
import { Alert } from "@/components/ui/Alert/Alert";
import { Button } from "@/components/ui/Button/Button";
import { TextArea, TextField } from "@/components/ui/Field/TextField";
import { PreLaunchNotice } from "@/components/ui/PreLaunchNotice/PreLaunchNotice";
import { API_URL } from "@/lib/api";
import { digitsOnly, isEmail, isIndianMobile } from "@/lib/validation";
import styles from "./forms.module.css";

const topics = [
  { value: "order", label: "An existing order" },
  { value: "artwork", label: "Artwork & files" },
  { value: "pricing", label: "Pricing & products" },
  { value: "bulk", label: "Bulk & corporate" },
  { value: "other", label: "Something else" },
];

type Errors = Partial<Record<"name" | "mobile" | "email" | "message", string>>;

/** SF-HELP-02 · Contact form. */
export function ContactForm() {
  const [values, setValues] = useState({ name: "", mobile: "", email: "", topic: "order", message: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  /** Hidden from people; bots that fill it in are dropped by the API. */
  const [website, setWebsite] = useState("");
  /** Result of sending the message to the API (omp-api, POST /contact), which emails the support team. */
  const [sent, setSent] = useState<{ state: "idle" | "sending" | "done" | "failed"; text?: string }>({
    state: "idle",
  });
  const set = (key: keyof typeof values, value: string) => setValues((current) => ({ ...current, [key]: value }));

  const send = async () => {
    setSent({ state: "sending" });
    try {
      const res = await fetch(`${API_URL}/api/v1/contact`, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          name: values.name.trim(),
          phone: values.mobile,
          ...(values.email.trim() ? { email: values.email.trim() } : {}),
          topic: values.topic,
          message: values.message.trim(),
          ...(website ? { website } : {}),
        }),
      });
      if (res.ok) {
        setSent({ state: "done" });
        setValues((current) => ({ ...current, message: "" }));
      } else
        setSent({
          state: "failed",
          text:
            res.status === 429
              ? "Too many messages just now. Please try again in a minute."
              : res.status === 503
                ? "Messages can’t be sent right now. Please call or WhatsApp us instead."
                : "We couldn’t send your message. Please check the details and try again.",
        });
    } catch {
      setSent({ state: "failed", text: "We couldn’t reach the server. Please check your connection and try again." });
    }
  };

  return (
    <form
      className={`${styles.card} ${styles.pageCard}`}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const next: Errors = {
          name: values.name.trim().length >= 2 ? undefined : "Enter your name.",
          mobile: isIndianMobile(values.mobile) ? undefined : "Enter a 10-digit Indian mobile number.",
          email: !values.email || isEmail(values.email) ? undefined : "Enter a valid email address, or leave it empty.",
          message: values.message.trim().length >= 10 ? undefined : "Tell us a little more (at least 10 characters).",
        };
        setErrors(next);
        const valid = Object.values(next).every((value) => !value);
        setSubmitted(valid);
        if (valid && API_URL && sent.state !== "sending") void send();
      }}
    >
      <div className={styles.cardHead}>
        <h2 className="t-h4">Send us a message</h2>
        <p className="t-body-s">Fields are required unless marked optional.</p>
      </div>
      <fieldset className={styles.topics}>
        <legend className="t-label-m">What is it about?</legend>
        <div className={styles.topicList}>
          {topics.map((topic) => (
            <label key={topic.value} className={styles.topic}>
              <input
                type="radio"
                name="topic"
                value={topic.value}
                checked={values.topic === topic.value}
                onChange={() => set("topic", topic.value)}
              />
              <span>{topic.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className={styles.row}>
        <TextField
          label="Your name"
          autoComplete="name"
          value={values.name}
          error={errors.name}
          onChange={(e) => set("name", e.target.value)}
        />
        <TextField
          label="Mobile number"
          prefix="+91"
          inputMode="numeric"
          autoComplete="tel-national"
          value={values.mobile}
          error={errors.mobile}
          onChange={(e) => set("mobile", digitsOnly(e.target.value, 10))}
        />
      </div>
      <TextField
        label="Email"
        optional
        type="email"
        autoComplete="email"
        value={values.email}
        error={errors.email}
        onChange={(e) => set("email", e.target.value)}
      />
      <TextArea
        label="Message"
        maxLength={2000}
        value={values.message}
        error={errors.message}
        hint="Include your order number if your message is about an order."
        onChange={(e) => set("message", e.target.value)}
      />
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        style={{ position: "absolute", left: "-10000px", width: 1, height: 1, opacity: 0 }}
      />
      {sent.state === "done" ? (
        <Alert tone="success" title="Message sent">
          Thanks — our support team will reply{values.email.trim() ? " by email" : ""} or call you on the number you
          gave.
        </Alert>
      ) : null}
      <Button type="submit" variant="primary" icon={Send} disabled={sent.state === "sending"}>
        {sent.state === "sending" ? "Sending…" : "Send message"}
      </Button>
      {sent.state === "failed" ? (
        <Alert tone="error" title="Not sent">
          {sent.text}
        </Alert>
      ) : null}
      {submitted && !API_URL ? <PreLaunchNotice action="messaging" /> : null}
    </form>
  );
}
