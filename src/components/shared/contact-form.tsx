"use client";

import { useRef, useState } from "react";
import { MissingChoice, missingProps } from "@/components/shared/missing-choice";
import { useEarlyInput } from "@/lib/hooks/use-early-input";
import { focusBox } from "@/lib/utils/focus-box";
import { FOCUS_RING } from "@/lib/utils/styles";
import { PUBLISHER } from "@/lib/constants/publisher";

type FormState = "idle" | "submitting" | "success" | "error";

type ContactOutcome = { state: "success" | "error"; message: string; offerEmail: boolean };

const GENERIC_FAILURE = "Something went wrong. Please try again.";

const MAX_NAME = 100;
const MAX_MESSAGE = 2000;

/** Pure client-side field validation — mirrors server-side caps. */
export function validateContactFields(
  name: string,
  email: string,
  message: string,
): string | null {
  if (!name.trim()) return "Name is required.";
  if (name.trim().length > MAX_NAME) return `Name must be ${MAX_NAME} characters or fewer.`;
  if (!email.trim()) return "Email address is required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Please enter a valid email address.";
  if (!message.trim()) return "Message is required.";
  if (message.trim().length > MAX_MESSAGE) return `Message must be ${MAX_MESSAGE} characters or fewer.`;
  return null;
}

/** The field a message of validateContactFields is about. */
export const fieldOfError = (message: string) =>
  message.startsWith("Name") ? "contact-name" : message.startsWith("Message") ? "contact-message" : "contact-email";

export function interpretContactResponse(
  status: number,
  data: { ok?: boolean; error?: string } | null,
): ContactOutcome {
  if (status >= 200 && status < 300 && data?.ok === true) {
    return { state: "success", message: "Thank you. Your message has been sent.", offerEmail: false };
  }
  const message = data?.error ?? GENERIC_FAILURE;
  const validationError = status >= 400 && status < 500;
  return { state: "error", message, offerEmail: !validationError };
}

function MessageWithMailbox({ message, offerEmail }: { message: string; offerEmail: boolean }) {
  if (!offerEmail) return <>{message}</>;
  const link = (
    <a
      href={`mailto:${PUBLISHER.email}`}
      className={`font-medium underline hover:text-red-900 ${FOCUS_RING} rounded-sm`}
    >
      {PUBLISHER.email}
    </a>
  );
  const at = message.indexOf(PUBLISHER.email);
  if (at === -1) return <>{message} You can also email {link}.</>;
  return <>{message.slice(0, at)}{link}{message.slice(at + PUBLISHER.email.length)}</>;
}

export function ContactForm() {
  const form = useRef<HTMLFormElement>(null);
  useEarlyInput(form);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [formState, setFormState] = useState<FormState>("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [offerEmail, setOfferEmail] = useState(false);
  const [wrong, setWrong] = useState<{ id: string; message: string } | null>(null);

  const errorAt = (id: string) => wrong?.id === id && <MissingChoice id={id}>{wrong.message}</MissingChoice>;
  const typing = (set: (value: string) => void) => (e: { target: { value: string } }) => {
    set(e.target.value);
    setWrong(null);
  };

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const clientError = validateContactFields(name, email, message);
    if (clientError) {
      const id = fieldOfError(clientError);
      setFormState("idle");
      setWrong({ id, message: clientError });
      focusBox(id);
      return;
    }

    setWrong(null);
    setFormState("submitting");
    setStatusMessage("");
    setOfferEmail(false);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), message: message.trim() }),
      });

      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      const outcome = interpretContactResponse(res.status, data);

      setFormState(outcome.state);
      setStatusMessage(outcome.message);
      setOfferEmail(outcome.offerEmail);
      if (outcome.state === "success") {
        setName("");
        setEmail("");
        setMessage("");
      }
    } catch {
      setFormState("error");
      setStatusMessage("A network error occurred. Please check your connection and try again.");
      setOfferEmail(true);
    }
  }

  const inputBase =
    "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 placeholder:text-slate-500 transition-colors hover:border-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:opacity-50";

  return (
    <form ref={form} method="dialog" onSubmit={handleSubmit} noValidate className="space-y-5">
      {/* Name */}
      <div>
        <label htmlFor="contact-name" className="mb-1.5 block text-base font-semibold text-slate-900">
          Name <span aria-hidden="true" className="text-red-700">*</span>
        </label>
        <input
          id="contact-name"
          type="text"
          autoComplete="name"
          required
          maxLength={MAX_NAME}
          value={name}
          onChange={typing(setName)}
          disabled={formState === "submitting" || formState === "success"}
          placeholder="Your name"
          className={inputBase}
          {...missingProps("contact-name", wrong?.id === "contact-name")}
        />
        {errorAt("contact-name")}
      </div>

      {/* Email */}
      <div>
        <label htmlFor="contact-email" className="mb-1.5 block text-base font-semibold text-slate-900">
          Email <span aria-hidden="true" className="text-red-700">*</span>
        </label>
        <input
          id="contact-email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          value={email}
          onChange={typing(setEmail)}
          disabled={formState === "submitting" || formState === "success"}
          placeholder="you@example.com"
          className={inputBase}
          {...missingProps("contact-email", wrong?.id === "contact-email")}
        />
        {errorAt("contact-email")}
      </div>

      {/* Message */}
      <div>
        <label
          htmlFor="contact-message"
          className="mb-1.5 block text-base font-semibold text-slate-900"
        >
          Message <span aria-hidden="true" className="text-red-700">*</span>
        </label>
        <textarea
          id="contact-message"
          required
          rows={6}
          maxLength={MAX_MESSAGE}
          value={message}
          onChange={typing(setMessage)}
          disabled={formState === "submitting" || formState === "success"}
          placeholder="Your question, correction, or feedback..."
          className={`${inputBase} resize-y`}
          {...missingProps("contact-message", wrong?.id === "contact-message")}
        />
        {errorAt("contact-message")}
        <p className="mt-1 text-right text-sm text-slate-600" aria-live="polite">
          {message.length}/{MAX_MESSAGE}
        </p>
      </div>

      {/* Status region — aria-live for screen readers */}
      <div aria-live="polite" aria-atomic="true" className="min-h-[1.5rem]">
        {formState === "success" && (
          <p role="status" className="rounded-md bg-teal-50 px-4 py-3 text-base text-teal-800 border border-teal-200">
            {statusMessage}
          </p>
        )}
        {formState === "error" && (
          <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-base text-red-700 border border-red-200">
            <MessageWithMailbox message={statusMessage} offerEmail={offerEmail} />
          </p>
        )}
      </div>

      {/* Submit */}
      {formState !== "success" && (
        <button
          type="submit"
          disabled={formState === "submitting"}
          className={`inline-flex min-h-11 w-full items-center justify-center rounded-md bg-teal-700 px-6 text-base font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-50 sm:w-auto ${FOCUS_RING}`}
        >
          {formState === "submitting" ? "Sending…" : "Send Message"}
        </button>
      )}
    </form>
  );
}
