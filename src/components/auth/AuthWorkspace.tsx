"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, KeyRound, Lock, Mail, ShieldCheck, User } from "lucide-react";
import { AvenirLogo } from "@/components/brand/AvenirLogo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

type AuthMode = "signin" | "register" | "reset";

export function AuthWorkspace({
  nextPath,
  initialMode = "signin",
  googleOAuthEnabled,
  showDemoLogin = false,
  demoCredentials = null,
  resetSuccess,
  oauthError,
}: {
  nextPath: string;
  initialMode?: AuthMode;
  googleOAuthEnabled: boolean;
  showDemoLogin?: boolean;
  demoCredentials?: { email: string; password: string } | null;
  resetSuccess?: boolean;
  oauthError?: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    oauthError ? "Google OAuth could not be completed. Use email and password below." : null,
  );
  const [infoMessage, setInfoMessage] = useState<string | null>(
    resetSuccess ? "Your password has been updated. Sign in with your new credentials." : null,
  );
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setDevResetUrl(null);
    setLoading(true);

    try {
      if (mode === "signin") {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Unable to sign in.");
          setLoading(false);
          return;
        }
        router.replace(nextPath || (data.onboardingCompleted ? "/dashboard" : "/onboarding"));
        router.refresh();
        return;
      }

      if (mode === "register") {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fullName, email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Unable to create account.");
          setLoading(false);
          return;
        }
        router.replace("/onboarding");
        router.refresh();
        return;
      }

      // Reset password request
      const res = await fetch("/api/auth/reset-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to request password reset.");
        setLoading(false);
        return;
      }
      setInfoMessage(data.message);
      if (data.devResetUrl) {
        setDevResetUrl(data.devResetUrl);
      }
    } catch {
      setError("Network error while communicating with Avenir authentication service.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemoStudent() {
    if (!demoCredentials) return;
    setMode("signin");
    setEmail(demoCredentials.email);
    setPassword(demoCredentials.password);
    setError(null);
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F7F6F2]">
      {/* Left: Unified Authentication Panel */}
      <div className="lg:col-span-6 flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16 xl:px-24">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Return to Avenir home" className="inline-flex items-center">
            <AvenirLogo size="md" />
          </Link>
          <Link
            href="/discover"
            className="text-xs font-medium text-[#4A524E] hover:text-[#183D32] transition-colors"
          >
            Browse universities
          </Link>
        </div>

        <main className="mx-auto w-full max-w-[440px] py-10">
          <div className="mb-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#705A34]">
              Avenir Student Workspace
            </p>
            <h1 className="mt-2 font-serif text-4xl leading-[1.08] tracking-[-0.02em] text-[#171B19]">
              {mode === "signin"
                ? "Welcome back to your dossier."
                : mode === "register"
                  ? "Begin your international plan."
                  : "Reset your password."}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#4A524E]">
              {mode === "signin"
                ? "Sign in to access your shortlist, eligibility notes, application tasks, and private documents."
                : mode === "register"
                  ? "Create an account to evaluate verified programs, save comparisons, and track official deadlines."
                  : "Enter the email associated with your Avenir account to receive a secure reset link."}
            </p>
          </div>

          {mode !== "reset" ? (
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="mb-6 grid grid-cols-2 rounded-md border border-[#E2DFD7] bg-[#EFEDE7]/70 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signin"}
                onClick={() => {
                  setMode("signin");
                  setError(null);
                  setInfoMessage(null);
                }}
                className={`rounded py-2 text-xs font-medium transition-colors ${
                  mode === "signin"
                    ? "bg-[#FFFFFF] text-[#171B19] shadow-xs"
                    : "text-[#4A524E] hover:text-[#171B19]"
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                onClick={() => {
                  setMode("register");
                  setError(null);
                  setInfoMessage(null);
                }}
                className={`rounded py-2 text-xs font-medium transition-colors ${
                  mode === "register"
                    ? "bg-[#FFFFFF] text-[#171B19] shadow-xs"
                    : "text-[#4A524E] hover:text-[#171B19]"
                }`}
              >
                Create account
              </button>
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="mb-5 rounded-md border border-[#EBCAC8] bg-[#F8E9E8] px-3.5 py-2.5 text-xs text-[#9E342D]"
            >
              {error}
            </div>
          ) : null}

          {infoMessage ? (
            <div
              role="status"
              className="mb-5 rounded-md border border-[#C3DFD0] bg-[#E8F2ED] px-3.5 py-3 text-xs text-[#1D5C43] space-y-2"
            >
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{infoMessage}</span>
              </div>
              {devResetUrl ? (
                <div className="pt-1 border-t border-[#C3DFD0]">
                  <p className="font-medium text-[#183D32]">Local development reset link:</p>
                  <Link
                    href={devResetUrl}
                    className="mt-1 inline-flex items-center gap-1 underline font-mono text-[11px] break-all text-[#183D32]"
                  >
                    {devResetUrl}
                  </Link>
                </div>
              ) : null}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === "register" ? (
              <Input
                label="Full name"
                name="fullName"
                type="text"
                autoComplete="name"
                required
                placeholder="e.g. Clara Lindqvist"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            ) : null}

            <Input
              label="Email address"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@university.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            {mode !== "reset" ? (
              <div className="space-y-1.5">
                <Input
                  label="Password"
                  name="password"
                  type="password"
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  required
                  placeholder={mode === "register" ? "Minimum 8 characters" : "Enter your password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {mode === "signin" ? (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setMode("reset");
                        setError(null);
                      }}
                      className="text-xs text-[#4A524E] hover:text-[#183D32] underline-offset-2 hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}

            <Button type="submit" size="lg" loading={loading} className="w-full mt-2">
              {mode === "signin" ? (
                <>
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  Sign in to workspace
                </>
              ) : mode === "register" ? (
                <>
                  <User className="h-4 w-4" aria-hidden="true" />
                  Create account
                </>
              ) : (
                <>
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                  Request reset link
                </>
              )}
            </Button>

            {mode === "reset" ? (
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError(null);
                  setInfoMessage(null);
                }}
                className="w-full py-2 text-center text-xs font-medium text-[#4A524E] hover:text-[#171B19]"
              >
                Return to sign in
              </button>
            ) : null}
          </form>

          {googleOAuthEnabled && mode !== "reset" ? (
            <div className="mt-5">
              <div className="relative my-4 flex items-center">
                <div className="flex-1 border-t border-[#E2DFD7]" />
                <span className="px-3 text-[11px] uppercase tracking-wider text-[#5B645F]">or</span>
                <div className="flex-1 border-t border-[#E2DFD7]" />
              </div>
              <a
                href={`/api/auth/google?next=${encodeURIComponent(nextPath || "/dashboard")}`}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-[#CCC8BD] bg-[#FFFFFF] px-4 text-sm font-medium text-[#171B19] shadow-[0_1px_2px_rgba(23,27,25,0.04)] transition-all duration-150 hover:border-[#9E998D] hover:bg-[#EFEDE7] active:bg-[#E7E4DC]"
              >
                Continue with Google
              </a>
            </div>
          ) : null}

          {showDemoLogin && demoCredentials ? (
            <div className="mt-8 rounded-lg border border-[#E2DFD7] bg-[#FFFFFF] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#171B19]">Evaluation account</p>
                  <p className="mt-0.5 text-xs text-[#4A524E]">
                    Explore pre-seeded shortlist, applications, and budget scenarios.
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={fillDemoStudent}>
                  Use demo
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#5B645F]">
          <span>Avenir — A world beyond borders.</span>
          <div className="flex items-center gap-4">
            <Link href="/discover" className="hover:text-[#171B19]">
              Universities
            </Link>
            <Link href="/scholarships" className="hover:text-[#171B19]">
              Scholarships
            </Link>
          </div>
        </footer>
      </div>

      {/* Right: Architectural Photography & Integrity Commitments */}
      <aside className="hidden lg:flex lg:col-span-6 relative flex-col justify-between bg-[#183D32] text-[#F7F6F2] overflow-hidden p-12 xl:p-16">
        <Image
          src="/images/editorial/auth-library.jpg"
          alt="Multi-tiered historic academic research library interior"
          fill
          priority
          className="object-cover opacity-35"
          sizes="50vw"
        />
        <div className="relative z-10 flex items-center justify-between">
          <span className="inline-flex items-center gap-2 rounded border border-[#F7F6F2]/25 bg-[#171B19]/40 px-3 py-1 text-[11px] font-medium tracking-wider uppercase text-[#F7F6F2]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#B6A17A]" aria-hidden="true" />
            Verified Data Architecture
          </span>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <blockquote className="font-serif text-3xl xl:text-4xl leading-[1.15] text-[#F7F6F2]">
            International admissions demand verifiable facts, transparent costs, and calm execution.
          </blockquote>
          <div className="grid gap-3 pt-4 border-t border-[#F7F6F2]/20 text-sm text-[#F7F6F2]/90">
            <div className="flex items-start gap-2.5">
              <Mail className="h-4 w-4 text-[#B6A17A] shrink-0 mt-0.5" aria-hidden="true" />
              <span>Every university requirement links directly to its official registrar or department source.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#B6A17A] shrink-0 mt-0.5" aria-hidden="true" />
              <span>Personal transcripts, statements, and scores remain strictly isolated in private storage.</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
