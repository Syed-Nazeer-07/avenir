"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound } from "lucide-react";
import { AvenirLogo } from "@/components/brand/AvenirLogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Missing password reset token.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to update password.");
        setLoading(false);
        return;
      }
      router.push("/auth?reset=success");
    } catch {
      setError("Network error updating password.");
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md p-8">
      <div className="mb-6">
        <h1 className="font-serif text-3xl text-ink">Set a new password</h1>
        <p className="mt-1.5 text-sm text-ink-secondary">
          Choose a strong password of at least 8 characters for your Avenir account.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="mb-4 rounded-md border border-[#EBCAC8] bg-[#F8E9E8] px-3.5 py-2.5 text-xs text-[#9E342D]"
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="New password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 8 characters"
        />
        <Input
          label="Confirm new password"
          type="password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter password"
        />
        <Button type="submit" size="lg" loading={loading} className="w-full">
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          Update password
        </Button>
      </form>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-workspace px-6 py-8">
      <header className="mx-auto w-full max-w-5xl flex items-center justify-between">
        <Link href="/">
          <AvenirLogo />
        </Link>
        <Link href="/auth" className="text-xs font-medium text-ink-secondary hover:text-accent">
          Back to sign in
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center py-12">
        <Suspense fallback={<div className="text-sm text-ink-secondary">Loading reset form...</div>}>
          <ResetPasswordForm />
        </Suspense>
      </main>
      <footer className="text-center text-xs text-ink-muted">Avenir — A world beyond borders.</footer>
    </div>
  );
}
