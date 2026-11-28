"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n";
import { LoadingStatusMessage } from "@/components/LoadingStatusMessage";
import { ConsolePage } from "@/components/ui/console-frame";

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [magicLinkLoading, setMagicLinkLoading] = useState(false);
  const [ssoLoading, setSsoLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const ssoError = searchParams.get("error");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        setError(authError.message);
        return;
      }

      const redirectTo = searchParams.get("redirect") || "/dashboard";
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordRecovery = async () => {
    setError(null);
    setMessage(null);

    if (!email) {
      setError(t('auth.enterEmailForRecovery'));
      return;
    }

    setRecoveryLoading(true);

    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (authError) {
        setError(authError.message);
        return;
      }

      setMessage(t('auth.recoveryEmailSent'));
    } catch {
      setError(t('common.error'));
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleMagicLink = async () => {
    setError(null);
    setMessage(null);

    if (!email) {
      setError(t('auth.enterEmailForMagicLink'));
      return;
    }

    setMagicLinkLoading(true);

    try {
      const redirectTo = searchParams.get("redirect") || "/dashboard";
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("next", redirectTo);

      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithOtp({
        email,
        options: {
          // Existing users only — do not auto-create Free accounts via magic link.
          shouldCreateUser: false,
          emailRedirectTo: callbackUrl.toString(),
        },
      });

      if (authError) {
        setError(authError.message);
        return;
      }

      setMessage(t('auth.magicLinkSent'));
    } catch {
      setError(t('common.error'));
    } finally {
      setMagicLinkLoading(false);
    }
  };

  const handleSso = () => {
    setError(null);
    setMessage(null);
    setSsoLoading(true);
    const params = new URLSearchParams();
    const redirectTo = searchParams.get("redirect") || "/dashboard";
    params.set("next", redirectTo);
    if (email.trim()) params.set("login_hint", email.trim());
    // Full navigation required for server-side WorkOS OAuth redirect route
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- server OAuth redirect
    window.location.assign(`/auth/workos/start?${params.toString()}`);
  };

  return (
    <div className="w-full max-w-sm">
      <h2 className="text-xl font-semibold text-white mb-1">{t('auth.welcomeBack')}</h2>
      <p className="text-sm text-neutral-500 mb-8">{t('auth.signInSubtitle')}</p>

      <form onSubmit={handleLogin} className="space-y-3.5">
        <div>
          <label htmlFor="email" className="block text-[11px] text-neutral-500 font-mono uppercase tracking-[0.18em] mb-1.5">
            {t('auth.email')}
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-neutral-900/80 border border-neutral-800 rounded-none text-white text-sm focus:outline-none focus:border-neutral-600 transition-colors"
            required
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-[11px] text-neutral-500 font-mono uppercase tracking-[0.18em] mb-1.5">
            {t('auth.password')}
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-neutral-900/80 border border-neutral-800 rounded-none text-white text-sm focus:outline-none focus:border-neutral-600 transition-colors"
            required
          />
        </div>

        {(error || ssoError) && (
          <div className="rounded-none border border-white/30 bg-black p-3 text-xs text-white/80">
            {error ||
              (ssoError === "sso_unconfigured"
                ? t("auth.ssoUnconfigured")
                : t("auth.ssoFailed"))}
          </div>
        )}

        {message && (
          <div className="rounded-none border border-white/40 bg-black p-3 text-xs text-white">
            {message}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || recoveryLoading || magicLinkLoading || ssoLoading}
          className="w-full py-2.5 bg-white hover:bg-neutral-200 disabled:bg-neutral-800 disabled:text-neutral-600 text-black text-sm font-medium rounded-none transition-colors mt-2"
        >
          {loading ? t('auth.signingIn') : t('auth.signIn')}
        </button>

        <button
          type="button"
          onClick={handleMagicLink}
          disabled={loading || recoveryLoading || magicLinkLoading || ssoLoading}
          className="w-full py-2.5 border border-neutral-800 hover:border-neutral-700 disabled:border-neutral-900 disabled:text-neutral-700 text-neutral-200 text-sm font-medium rounded-none transition-colors"
        >
          {magicLinkLoading ? t('auth.sendingMagicLink') : t('auth.emailMagicLink')}
        </button>

        <button
          type="button"
          data-auth-workos-sso=""
          onClick={handleSso}
          disabled={loading || recoveryLoading || magicLinkLoading || ssoLoading}
          className="w-full py-2.5 border border-neutral-800 hover:border-neutral-700 disabled:border-neutral-900 disabled:text-neutral-700 text-neutral-200 text-sm font-medium rounded-none transition-colors"
        >
          {ssoLoading ? t("auth.ssoSigningIn") : t("auth.ssoSignIn")}
        </button>

        <button
          type="button"
          onClick={handlePasswordRecovery}
          disabled={loading || recoveryLoading || magicLinkLoading || ssoLoading}
          className="w-full py-2 text-neutral-400 hover:text-white disabled:text-neutral-700 text-xs font-medium transition-colors"
        >
          {recoveryLoading ? t('auth.sendingRecoveryEmail') : t('auth.forgotPassword')}
        </button>
      </form>

      <p className="text-center text-xs text-neutral-600 mt-6">
        {t('auth.noAccount')}{" "}
        {(() => {
          const redirect = searchParams.get("redirect") || "";
          const inviteMatch = redirect.match(/^\/invite\/([^/?#]+)/);
          if (inviteMatch) {
            return (
              <Link
                href={`/register?inviteToken=${encodeURIComponent(decodeURIComponent(inviteMatch[1]))}`}
                className="text-neutral-400 hover:text-white transition-colors"
              >
                {t('auth.signUp')}
              </Link>
            );
          }
          return (
            <Link href="/register" className="text-neutral-400 hover:text-white transition-colors">
              {t('auth.signUp')}
            </Link>
          );
        })()}
      </p>
    </div>
  );
}

export default function LoginPage() {
  const { t } = useI18n();
  
  return (
    <ConsolePage label="Auth">
      <Navbar showNav={false} />

      <div className="flex flex-1 items-center justify-center px-6">
        <Suspense fallback={
          <div className="w-full max-w-sm flex justify-center">
            <LoadingStatusMessage tone="muted" message={t('common.loading')} />
          </div>
        }>
          <LoginForm />
        </Suspense>
      </div>
    </ConsolePage>
  );
}
