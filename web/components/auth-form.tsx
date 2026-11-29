"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, api } from "@/lib/api";
import {
  ArrowRight,
  Eye,
  EyeOff,
  GoogleMark,
  LockIcon,
  Mail,
  MicrosoftMark,
  UserIcon,
} from "./icons";

type Mode = "login" | "signup";

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");

    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();
    const workspace = String(form.get("workspace") ?? "").trim();

    setLoading(true);
    try {
      if (mode === "login") {
        await api("/v1/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
      } else {
        await api("/v1/auth/signup", {
          method: "POST",
          body: JSON.stringify({
            email,
            password,
            ...(name ? { name } : {}),
            ...(workspace ? { workspace } : {}),
          }),
        });
      }
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Something went wrong. Please try again."
      );
      setLoading(false);
    }
  }

  return (
    <div>
      <p className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-ink-400">
        {mode === "login" ? "Sign in" : "Start free"}
      </p>
      <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.035em]">
        {mode === "login" ? "Welcome back." : "Create your workspace."}
      </h1>
      <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">
        {mode === "login"
          ? "Sign in to your Axiom workspace."
          : "Start a 7-day trial. No credit card required."}
      </p>

      <div className="mt-6 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setNotice("SSO is a UI placeholder in this preview.")}
          className="flex h-10 items-center justify-center gap-2 rounded-xl border border-ink-200 bg-white text-[12px] font-medium text-ink-700 transition hover:border-ink-300 hover:bg-ink-50"
        >
          <GoogleMark className="h-4 w-4" /> Google
        </button>
        <button
          type="button"
          onClick={() => setNotice("SSO is a UI placeholder in this preview.")}
          className="flex h-10 items-center justify-center gap-2 rounded-xl border border-ink-200 bg-white text-[12px] font-medium text-ink-700 transition hover:border-ink-300 hover:bg-ink-50"
        >
          <MicrosoftMark className="h-4 w-4" /> Microsoft
        </button>
      </div>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-ink-200/80" />
        <span className="text-[10px] uppercase tracking-[0.14em] text-ink-400">
          or with email
        </span>
        <span className="h-px flex-1 bg-ink-200/80" />
      </div>

      <form onSubmit={onSubmit} className="space-y-3.5">
        {mode === "signup" && (
          <div>
            <label htmlFor="name" className="text-[11.5px] font-medium text-ink-700">
              Full name
            </label>
            <div className="relative mt-1.5">
              <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
              <input
                id="name"
                name="name"
                required
                autoComplete="name"
                placeholder="Maya Chen"
                className="h-11 w-full rounded-xl border border-ink-200 bg-white pl-9 pr-3 text-[13px] text-ink-900 placeholder:text-ink-300 focus:border-ink-400 focus:outline-none focus:ring-2 focus:ring-accent/15"
              />
            </div>
          </div>
        )}

        {mode === "signup" && (
          <div>
            <label htmlFor="workspace" className="text-[11.5px] font-medium text-ink-700">
              Workspace name
            </label>
            <div className="relative mt-1.5">
              <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
              <input
                id="workspace"
                name="workspace"
                autoComplete="organization"
                placeholder="Acme Support"
                className="h-11 w-full rounded-xl border border-ink-200 bg-white pl-9 pr-3 text-[13px] text-ink-900 placeholder:text-ink-300 focus:border-ink-400 focus:outline-none focus:ring-2 focus:ring-accent/15"
              />
            </div>
          </div>
        )}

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

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="text-[11.5px] font-medium text-ink-700">
              Password
            </label>
            {mode === "login" ? (
              <Link
                href="/forgot-password"
                className="text-[11px] font-medium text-ink-500 underline-offset-4 hover:text-ink-900 hover:underline"
              >
                Forgot password?
              </Link>
            ) : (
              <span className="text-[10.5px] text-ink-400">10+ characters</span>
            )}
          </div>
          <div className="relative mt-1.5">
            <LockIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
            <input
              id="password"
              name="password"
              type={show ? "text" : "password"}
              required
              minLength={10}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              placeholder={mode === "login" ? "Enter your password" : "Create a password"}
              className="h-11 w-full rounded-xl border border-ink-200 bg-white pl-9 pr-10 text-[13px] text-ink-900 placeholder:text-ink-300 focus:border-ink-400 focus:outline-none focus:ring-2 focus:ring-accent/15"
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-400 transition hover:text-ink-700"
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mode === "login" ? (
          <label className="flex items-center gap-2 text-[11.5px] text-ink-500">
            <input
              type="checkbox"
              name="remember"
              className="h-3.5 w-3.5 rounded border-ink-300 accent-ink-900"
            />
            Keep me signed in
          </label>
        ) : (
          <label className="flex items-start gap-2 text-[11px] leading-relaxed text-ink-500">
            <input
              type="checkbox"
              required
              className="mt-0.5 h-3.5 w-3.5 rounded border-ink-300 accent-ink-900"
            />
            <span>
              I agree to the{" "}
              <Link href="#" className="font-medium text-ink-800 underline-offset-2 hover:underline">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="#" className="font-medium text-ink-800 underline-offset-2 hover:underline">
                Privacy Policy
              </Link>
              .
            </span>
          </label>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11.5px] leading-relaxed text-red-700"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-ink-900 text-[13px] font-medium text-white transition hover:bg-ink-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              {mode === "login" ? "Signing in…" : "Creating workspace…"}
            </>
          ) : (
            <>
              {mode === "login" ? "Sign in" : "Start free trial"}
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      {notice && (
        <p className="mt-3 rounded-lg bg-accent-soft/60 px-3 py-2 text-[11px] text-accent-dark">
          {notice}
        </p>
      )}

      <p className="mt-5 text-center text-[12px] text-ink-500">
        {mode === "login" ? (
          <>
            New to Axiom?{" "}
            <Link href="/signup" className="font-medium text-ink-900 underline-offset-4 hover:underline">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-ink-900 underline-offset-4 hover:underline">
              Sign in
            </Link>
          </>
        )}
      </p>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-[10.5px] text-ink-400">
        <LockIcon className="h-3 w-3" /> SOC 2 Type II · GDPR · encrypted in transit
      </p>
    </div>
  );
}
