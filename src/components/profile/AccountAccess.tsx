import { CheckCircle2, Link2, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/Card";

const messages: Record<string, string> = {
  connected: "Google sign-in is connected to your existing Avenir account.",
  error: "Could not connect Google. Choose the Google account with the same email as this Avenir account.",
  password: "Your current Avenir password was incorrect. Please try again.",
  limited: "Too many attempts. Please try again in a few minutes.",
};

export function AccountAccess({ connected, available, provider, recoveryAvailable }: {
  connected: boolean; available: boolean; provider?: string; recoveryAvailable: boolean;
}) {
  const message = provider && messages[provider];
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-ink-secondary" aria-hidden="true" />
        <div>
          <h2 className="text-base font-bold text-ink">Account access</h2>
          <p className="mt-1 text-sm text-ink-secondary">Manage how you securely sign in to Avenir.</p>
        </div>
      </div>
      {message ? <p role={provider === "connected" ? "status" : "alert"} className="mt-4 rounded-lg border border-hairline bg-workspace p-3 text-sm text-ink">{message}</p> : null}
      <div className="mt-5 border-t border-hairline pt-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-ink">Google sign-in</p>
            <p className="mt-1 text-xs text-ink-secondary">{connected ? "Connected to this account." : available ? "Connect your verified Google account without losing your existing workspace." : "Google sign-in is currently unavailable."}</p>
          </div>
          {connected ? <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-ink"><CheckCircle2 className="h-4 w-4" /> Connected</span> : null}
        </div>
        {!connected && available ? <form method="post" action="/api/auth/google" className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="flex-1 text-xs font-medium text-ink-secondary">
            Current Avenir password
            <input name="password" type="password" autoComplete="current-password" required maxLength={256} className="mt-1 block h-11 w-full rounded-lg border border-hairline-strong bg-white px-3 text-sm text-ink" />
          </label>
          <button type="submit" className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover"><Link2 className="h-4 w-4" /> Connect Google</button>
        </form> : null}
      </div>
      <div className="mt-4 border-t border-hairline pt-4">
        <p className="text-sm font-semibold text-ink">Password recovery</p>
        <p className="mt-1 text-xs text-ink-secondary">{recoveryAvailable ? "Email password reset is available from the sign-in page." : "Reset email is not configured. Connecting Google provides an additional way to access your account."}</p>
      </div>
    </Card>
  );
}
