"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { Check, Copy, MessageCircle } from "lucide-react";
import { api } from "@convex/_generated/api";
import { STORE_INFO } from "@/lib/store-info";

const TOPICS = [
  "Bulk Component Quote / BOM",
  "Custom IoT / Robotics Project",
  "Industrial PLC / Sensor Consultation",
  "School / College Lab Setup",
  "Order Status / Gurgaon Pickup",
];

export function ContactFormClient() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState("");
  const [sentPreview, setSentPreview] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const submitInquiry = useMutation(api.storefront.submitInquiry);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.reportValidity();
      return;
    }
    const text = [
      `*FuturisticIOx Website Inquiry*`,
      `*Name:* ${name}`,
      `*Phone:* ${phone}`,
      `*Topic:* ${topic}`,
      `*Message:* ${message}`,
    ].join("\n");
    setSentPreview(text);
    void submitInquiry({ name, phone, topic, message }).catch(() => undefined);
    window.open(
      `https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleCopyInquiry = async () => {
    if (!sentPreview) return;
    await navigator.clipboard.writeText(sentPreview);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-xs"
    >
      <div>
        <h2 className="text-xl font-bold text-zinc-950">Send an Engineering or Order Inquiry</h2>
        <p className="mt-1 text-xs sm:text-sm text-zinc-500">
          Select a topic and submit to launch a pre-filled WhatsApp message to our Gurgaon desk.
        </p>
      </div>

      <div>
        <span className="block text-xs font-semibold text-zinc-800 mb-2">
          Inquiry Category
        </span>
        <div className="flex flex-wrap gap-1.5">
          {TOPICS.map((t) => {
            const active = topic === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTopic(t)}
                aria-pressed={active}
                className="rounded-full border px-3 py-1.5 text-[11px] font-semibold transition"
                style={
                  active
                    ? {
                        backgroundColor: "var(--btn-accent)",
                        borderColor: "var(--btn-accent)",
                        color: "var(--btn-accent-fg)",
                      }
                    : {
                        backgroundColor: "#ffffff",
                        borderColor: "#d4d4d8",
                        color: "#3f3f46",
                      }
                }
              >
                {t}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="block text-xs font-semibold text-zinc-800">
            Your Name *
          </label>
          <input
            id="contact-name"
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="fiox-input mt-1 w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white focus:outline-none"
          />
          <div className="fiox-error-msg">Please enter your name.</div>
        </div>

        <div>
          <label htmlFor="contact-phone" className="block text-xs font-semibold text-zinc-800">
            Phone / WhatsApp Number *
          </label>
          <input
            id="contact-phone"
            type="tel"
            autoComplete="tel"
            required
            minLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98XXXXXXXX"
            className="fiox-input mt-1 w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white focus:outline-none"
          />
          <div className="fiox-error-msg">Enter a valid 10+ digit phone number.</div>
        </div>
      </div>

      <div>
        <label htmlFor="contact-msg" className="block text-xs font-semibold text-zinc-800">
          Requirement Details *
        </label>
        <textarea
          id="contact-msg"
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="List part SKUs (e.g. F01297 × 2), project scope, or delivery city..."
          className="fiox-input mt-1 w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-500 focus:bg-white focus:outline-none"
        />
        <div className="fiox-error-msg">Please describe your requirement.</div>
      </div>

      <button
        type="submit"
        className="pill-btn-accent inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-bold uppercase tracking-wider"
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        Send Inquiry on WhatsApp
      </button>

      {sentPreview && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-xs">
          <span className="text-zinc-600">
            WhatsApp window opened. Need to paste manually?
          </span>
          <button
            type="button"
            onClick={handleCopyInquiry}
            className="pill-btn-light inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3" style={{ color: "var(--ink-accent)" }} aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 text-zinc-500" aria-hidden="true" />
                Copy Text
              </>
            )}
          </button>
        </div>
      )}
    </form>
  );
}
