"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Mail } from "./icons";

export function ForgotForm() {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      setSent(true);
    }, 700);
  }

  if (sent) {
    return (
      <div>
        <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
          <Check className="h-5 w-5" />
        </span>
        <h1 className="mt-6 text-[26px] font-semibold tracking-[-0.03em]">Check your inbox.</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
          If an account exists for that address, a reset link is on its way. The link
          expires in 30 minutes.
        </p>
        <p className="mt-3 rounded-lg bg-accent-soft/60 px-3 py-2 text-[11px] text-accent-dark">
          UI preview — no email is actually sent.
        </p>
        <Link href="/login" className="btn-primary mt-6 w-full">
          Back to sign in <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div>
      <p className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-ink-400">
        Account recovery
      </p>
      <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.035em]">
        Reset your password.
      </h1>
      <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">
        Enter the email tied to your workspace and we&apos;ll send a reset link.
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="email" className="text-[11.5px] font-medium text-ink-700">
            Work email
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              className="h-11 w-full rounded-xl border border-ink-200 bg-white pl-9 pr-3 text-[13px] text-ink-900 placeholder:text-ink-300 focus:border-ink-400 focus:outline-none focus:ring-2 focus:ring-accent/15"
            />
          </div>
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
              Send reset link <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <Link
        href="/login"
        className="mt-5 inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-500 hover:text-ink-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
      </Link>
    </div>
  );
}
