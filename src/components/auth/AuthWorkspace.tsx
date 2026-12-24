"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, KeyRound, Lock, User } from "lucide-react";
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
  oauthConflict,
  passwordResetAvailable,
}: {
  nextPath: string;
  initialMode?: AuthMode;
  googleOAuthEnabled: boolean;
  showDemoLogin?: boolean;
  demoCredentials?: { email: string; password: string } | null;
  resetSuccess?: boolean;
  oauthError?: boolean;
  oauthConflict?: boolean;
  passwordResetAvailable: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    oauthConflict ? "This email already has an Avenir account. Sign in with your password, then connect Google in Profile & Settings." : oauthError ? "Google sign-in could not be completed. Try again or use email and password." : null,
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
    <div className="min-h-screen grid lg:grid-cols-12 bg-white">
      {/* Left: Unified Authentication Panel */}
      <div className="lg:col-span-6 flex flex-col justify-between px-6 py-7 sm:px-12 lg:px-12 xl:px-20">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Return to Avenir home" className="inline-flex items-center">
            <AvenirLogo size="md" />
          </Link>
          <Link
            href="/discover"
            className="text-xs font-medium text-ink-secondary hover:text-accent transition-colors"
          >
            Browse universities
          </Link>
        </div>

        <main className="mx-auto w-full max-w-[430px] py-8 lg:py-10">
          <div className="mb-6">
            <h1 className="font-serif text-[2.2rem] sm:text-4xl leading-[1.1] tracking-[-0.02em] text-ink">
              {mode === "signin"
                ? "Welcome back."
                : mode === "register"
                  ? "Create your Avenir account."
                  : "Reset your password."}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
              {mode === "signin"
                ? "Sign in to continue planning your international education."
                : mode === "register"
                  ? "Save programs, compare universities and manage your applications."
                  : passwordResetAvailable ? "Enter the email associated with your Avenir account to receive a secure reset link." : "Password reset email is temporarily unavailable. If you connected Google, return to sign in and use Google."}
            </p>
          </div>

          {mode !== "reset" ? (
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="mb-6 grid grid-cols-2 rounded-md border border-hairline bg-subtle/70 p-1"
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
                className={`rounded-md py-2.5 text-sm font-semibold transition-colors ${
                  mode === "signin"
                    ? "bg-white text-ink shadow-xs"
                    : "text-ink-secondary hover:text-ink"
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
                className={`rounded-md py-2.5 text-sm font-semibold transition-colors ${
                  mode === "register"
                    ? "bg-white text-ink shadow-xs"
                    : "text-ink-secondary hover:text-ink"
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
                  <p className="font-medium text-accent">Local development reset link:</p>
                  <Link
                    href={devResetUrl}
                    className="mt-1 inline-flex items-center gap-1 underline font-mono text-[11px] break-all text-accent"
                  >
                    {devResetUrl}
                  </Link>
                </div>
              ) : null}
            </div>
          ) : null}

          {googleOAuthEnabled && mode !== "reset" ? (
            <div className="mb-5">
              <a href={`/api/auth/google?next=${encodeURIComponent(nextPath || "/dashboard")}`} className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-lg border border-hairline-strong bg-white text-sm font-bold text-ink transition-colors hover:bg-canvas hover:border-accent">
                <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#4285F4" d="M43.61 24.46c0-1.36-.12-2.67-.35-3.92H24v7.42h11c-.47 2.54-1.9 4.69-4.06 6.15v5h6.56c3.84-3.54 6.11-8.76 6.11-14.65z"/>
                  <path fill="#34A853" d="M24 44c5.4 0 9.93-1.79 13.24-4.86l-6.56-5c-1.82 1.22-4.14 1.94-6.68 1.94-5.22 0-9.64-3.52-11.22-8.25H6v5.17C9.29 39.52 16.1 44 24 44z"/>
                  <path fill="#FBBC05" d="M12.78 27.83a12 12 0 0 1 0-7.66V15H6a20 20 0 0 0 0 18z"/>
                  <path fill="#EA4335" d="M24 11.92c2.94 0 5.58 1.01 7.66 3l5.75-5.75C33.92 5.93 29.4 4 24 4 16.1 4 9.29 8.48 6 15l6.78 5.17c1.58-4.73 6-8.25 11.22-8.25z"/>
                </svg>
                Continue with Google
              </a>
              <div className="mt-5 flex items-center gap-3"><div className="h-px flex-1 bg-hairline" /><span className="text-xs font-medium text-ink-muted">or use your email</span><div className="h-px flex-1 bg-hairline" /></div>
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

            {mode !== "reset" || passwordResetAvailable ? <Input
              label="Email address"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@university.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            /> : null}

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
                      className="text-xs text-ink-secondary hover:text-accent underline-offset-2 hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}

            {mode !== "reset" || passwordResetAvailable ? <Button type="submit" size="lg" loading={loading} className="w-full mt-2">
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
            </Button> : null}

            {mode === "reset" ? (
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError(null);
                  setInfoMessage(null);
                }}
                className="w-full py-2 text-center text-xs font-medium text-ink-secondary hover:text-ink"
              >
                Return to sign in
              </button>
            ) : null}
          </form>



          {showDemoLogin && demoCredentials ? (
            <div className="mt-8 rounded-lg border border-hairline bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-ink">Evaluation account</p>
                  <p className="mt-0.5 text-xs text-ink-secondary">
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

        <footer className="flex flex-wrap items-center justify-between gap-4 text-xs text-ink-muted">
          <span>Avenir — A world beyond borders.</span>
          <div className="flex items-center gap-4">
            <Link href="/discover" className="hover:text-ink">
              Universities
            </Link>
            <Link href="/scholarships" className="hover:text-ink">
              Scholarships
            </Link>
          </div>
        </footer>
      </div>

      <aside className="relative m-3 hidden min-h-[calc(100dvh-24px)] overflow-hidden rounded-[24px] bg-brand lg:block lg:col-span-6">
        <figure className="absolute inset-0 overflow-hidden">
          <Image
            src="/images/universities/sydney.jpg"
            alt="Historic sandstone architecture of the University of Sydney Main Quadrangle"
            fill
            priority
            fetchPriority="high"
            quality={82}
            sizes="(min-width: 1024px) 50vw, 1px"
            className="object-cover object-[52%_52%]"
          />
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(19,23,28,0.98)_0%,rgba(19,23,28,0.83)_20%,rgba(19,23,28,0.30)_50%,transparent_75%)]" aria-hidden="true" />
          <figcaption className="absolute inset-x-0 bottom-0 px-7 pb-7 text-white xl:px-10 xl:pb-9">
            <h2 className="editorial-heading max-w-lg text-4xl font-bold leading-[1.06] xl:text-5xl">Your next chapter starts here.</h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/90">Discover university opportunities and organize your applications with confidence.</p>
            <div className="mt-7 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-white/25 pt-4 text-xs text-white/90">
              <span className="font-semibold">University of Sydney, Australia</span>
              <a href="https://commons.wikimedia.org/wiki/File:The_University_of_Sydney%27s_Main_Quadrangle.jpg" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-white">Jason Tong · CC BY-SA 3.0</a>
            </div>
          </figcaption>
        </figure>
      </aside>
    </div>
  );
}
