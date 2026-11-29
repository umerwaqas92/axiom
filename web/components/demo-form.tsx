"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Building, Check, Mail, UserIcon } from "./icons";

export function DemoForm() {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      setSent(true);
    }, 850);
  }

  if (sent) {
    return (
      <div>
        <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
          <Check className="h-5 w-5" />
        </span>
        <h1 className="mt-6 text-[26px] font-semibold tracking-[-0.03em]">Request received.</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
          A product specialist will reach out within one business day with a short agenda
          and a calendar link.
        </p>
        <div className="mt-4 rounded-xl border border-ink-200 bg-white p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-ink-400">
            What happens next
          </p>
          <ol className="mt-2 space-y-2">
            {[
              "A 20-minute call about your support volume",
              "A live agent built on one of your sources",
              "A rollout plan with pricing, if it fits",
            ].map((step, i) => (
              <li key={step} className="flex items-start gap-2 text-[12px] text-ink-600">
                <span className="mt-px grid h-4 w-4 shrink-0 place-items-center rounded-full bg-ink-900 text-[8px] text-white">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
        <p className="mt-3 rounded-lg bg-accent-soft/60 px-3 py-2 text-[11px] text-accent-dark">
          UI preview — no request was actually sent.
        </p>
        <Link href="/" className="btn-primary mt-5 w-full">
          Back to home <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div>
      <p className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-ink-400">
        Book a demo
      </p>
      <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.035em]">
        See it on your knowledge.
      </h1>
      <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">
        20 minutes, one real source, no slides. We&apos;ll build a working agent during
        the call.
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-3.5">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="demo-name" className="text-[11.5px] font-medium text-ink-700">
              Full name
            </label>
            <div className="relative mt-1.5">
              <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
              <input
                id="demo-name"
                required
                placeholder="Maya Chen"
                className="h-11 w-full rounded-xl border border-ink-200 bg-white pl-9 pr-3 text-[13px] placeholder:text-ink-300 focus:border-ink-400 focus:outline-none focus:ring-2 focus:ring-accent/15"
              />
            </div>
          </div>
          <div>
            <label htmlFor="demo-company" className="text-[11.5px] font-medium text-ink-700">
              Company
            </label>
            <div className="relative mt-1.5">
              <Building className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
              <input
                id="demo-company"
                required
                placeholder="Northwind"
                className="h-11 w-full rounded-xl border border-ink-200 bg-white pl-9 pr-3 text-[13px] placeholder:text-ink-300 focus:border-ink-400 focus:outline-none focus:ring-2 focus:ring-accent/15"
              />
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="demo-email" className="text-[11.5px] font-medium text-ink-700">
            Work email
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
            <input
              id="demo-email"
              type="email"
              required
              placeholder="you@company.com"
              className="h-11 w-full rounded-xl border border-ink-200 bg-white pl-9 pr-3 text-[13px] placeholder:text-ink-300 focus:border-ink-400 focus:outline-none focus:ring-2 focus:ring-accent/15"
            />
          </div>
        </div>

        <div>
          <label htmlFor="demo-size" className="text-[11.5px] font-medium text-ink-700">
            Support team size
          </label>
          <select
            id="demo-size"
            required
            defaultValue=""
            className="mt-1.5 h-11 w-full rounded-xl border border-ink-200 bg-white px-3 text-[13px] text-ink-800 focus:border-ink-400 focus:outline-none focus:ring-2 focus:ring-accent/15"
          >
            <option value="" disabled>
              Select a range
            </option>
            <option>1–5 people</option>
            <option>6–20 people</option>
            <option>21–50 people</option>
            <option>51–200 people</option>
            <option>200+ people</option>
          </select>
        </div>

        <div>
          <label htmlFor="demo-goal" className="text-[11.5px] font-medium text-ink-700">
            What would you like to solve?
          </label>
          <textarea
            id="demo-goal"
            rows={3}
            placeholder="e.g. deflect order-status questions and reduce first-response time"
            className="mt-1.5 w-full resize-none rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-[13px] placeholder:text-ink-300 focus:border-ink-400 focus:outline-none focus:ring-2 focus:ring-accent/15"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-ink-900 text-[13px] font-medium text-white transition hover:bg-ink-800 disabled:opacity-60"
        >
          {loading ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Sending…
            </>
          ) : (
            <>
              Request demo <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
        <p className="text-center text-[10.5px] text-ink-400">
          No spam. One follow-up, then it&apos;s your call.
        </p>
      </form>
    </div>
  );
}
