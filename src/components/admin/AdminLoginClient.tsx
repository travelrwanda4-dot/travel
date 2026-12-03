"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { getFirebaseClientAuth } from "@/lib/firebase/client";
import logoImg from "../../../public/logo.png";

interface AdminLoginClientProps {
  firebaseAuthEnabled?: boolean;
}

function mapFirebaseAuthError(
  err: unknown,
  fallbackInvalid: string,
  fallbackGeneric: string
): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-email":
      return fallbackInvalid;
    case "auth/user-disabled":
      return "This staff account has been disabled.";
    case "auth/too-many-requests":
      return "Too many sign-in attempts. Please wait a few minutes and try again.";
    case "auth/network-request-failed":
      return "Network error while connecting to Firebase Authentication.";
    default:
      return err instanceof Error ? err.message : fallbackGeneric;
  }
}

export function AdminLoginClient({
  firebaseAuthEnabled = false,
}: AdminLoginClientProps) {
  const { locale, dict } = useI18n();
  const t = dict.admin.login;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  const handlePasswordReset = async () => {
    setError(null);
    setInfoMessage(null);

    const auth = getFirebaseClientAuth();
    if (!auth) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError(
        locale === "fr"
          ? "Veuillez saisir votre adresse e-mail pour réinitialiser le mot de passe."
          : "Enter your staff email address first to receive a password reset link."
      );
      return;
    }

    setSendingReset(true);
    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setInfoMessage(
        locale === "fr"
          ? "Si un compte existe pour cet e-mail, un lien de réinitialisation a été envoyé."
          : "If an account exists for this email, a password reset link has been sent."
      );
    } catch (err: unknown) {
      setError(
        mapFirebaseAuthError(err, t.invalidCredentials, t.loginFailed)
      );
    } finally {
      setSendingReset(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError(t.invalidCredentials);
      return;
    }

    setLoading(true);

    try {
      const firebaseAuth = firebaseAuthEnabled ? getFirebaseClientAuth() : null;

      if (firebaseAuth) {
        const credential = await signInWithEmailAndPassword(
          firebaseAuth,
          trimmedEmail,
          password
        );
        const idToken = await credential.user.getIdToken();

        const res = await fetch("/api/admin/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken, locale }),
        });

        const data = (await res.json().catch(() => ({}))) as { error?: string };

        if (!res.ok) {
          await signOut(firebaseAuth).catch(() => {});
          throw new Error(data.error || t.loginFailed);
        }
      } else {
        const res = await fetch("/api/admin/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: trimmedEmail, password, locale }),
        });

        const data = (await res.json().catch(() => ({}))) as { error?: string };

        if (!res.ok) {
          throw new Error(data.error || t.loginFailed);
        }
      }

      window.location.assign(
        new URL("/admin", window.location.origin).toString()
      );
    } catch (err: unknown) {
      setError(
        mapFirebaseAuthError(err, t.invalidCredentials, t.loginFailed)
      );
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfoMessage(null);

    const firebaseAuth = firebaseAuthEnabled ? getFirebaseClientAuth() : null;
    if (!firebaseAuth) return;

    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const credential = await signInWithPopup(firebaseAuth, provider);
      const idToken = await credential.user.getIdToken();

      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken, locale }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };

      if (!res.ok) {
        await signOut(firebaseAuth).catch(() => {});
        throw new Error(data.error || t.loginFailed);
      }

      window.location.assign(
        new URL("/admin", window.location.origin).toString()
      );
    } catch (err: unknown) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";
      if (code === "auth/popup-closed-by-user") {
        setLoading(false);
        return;
      }
      setError(
        mapFirebaseAuthError(err, t.invalidCredentials, t.loginFailed)
      );
      setLoading(false);
    }
  };

  return (
    <main
      style={{
        background:
          "linear-gradient(150deg, #061226 0%, #0F284E 55%, #091A34 100%)",
      }}
      className="relative flex-1 min-h-dvh w-full overflow-hidden flex items-center justify-center px-5 py-10"
    >
      {/* Subtle Top Navy/Gold Atmospheric Glow */}
      <div
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(ellipse at 50% 0%, rgba(250, 204, 21, 0.14) 0%, transparent 62%)",
        }}
        className="pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 w-full max-w-[420px] flex flex-col gap-4">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-1">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-[#FACC15] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.backToSite}</span>
          </Link>

          <LanguageSwitcher variant="footer" />
        </div>

        {/* Elevated Login Card */}
        <div
          style={{
            boxShadow:
              "0 32px 72px -18px rgba(0, 0, 0, 0.65), 0 8px 24px -8px rgba(6, 18, 38, 0.5)",
          }}
          className="w-full overflow-hidden rounded-3xl border border-white/15 bg-white"
        >
          {/* Brand Hairline */}
          <div
            style={{
              background:
                "linear-gradient(90deg, #0F284E 0%, #10B981 60%, #FACC15 100%)",
            }}
            className="h-1 w-full"
          />

          <div className="p-7 sm:p-9">
            {/* Centered Brand Header */}
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-2 shadow-2xs">
                <Image
                  src={logoImg}
                  alt={dict.common.logoAlt}
                  width={40}
                  height={40}
                  priority
                  className="h-10 w-10 object-contain"
                />
              </div>

              <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#0F284E] leading-tight">
                {t.portalTitle}
              </h1>
              <p className="mt-1 text-xs sm:text-[13px] font-medium text-slate-500">
                {t.portalSubtitle}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 flex items-center gap-2"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {infoMessage && (
              <div
                role="status"
                className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 flex items-center gap-2"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{infoMessage}</span>
              </div>
            )}

            <form onSubmit={handleLogin} noValidate className="mt-7 space-y-4">
              {/* Email */}
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-login-email"
                  className="block text-xs font-bold text-[#0F284E]"
                >
                  {t.staffEmail}
                </label>
                <div className="relative group">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-[#0F284E] transition-colors" />
                  <input
                    id="admin-login-email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.emailPlaceholder}
                    className="w-full h-11 sm:h-12 rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-base sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0F284E] focus:outline-none focus:ring-4 focus:ring-[#0F284E]/10 transition-all"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="admin-login-password"
                    className="block text-xs font-bold text-[#0F284E]"
                  >
                    {t.password}
                  </label>
                  {firebaseAuthEnabled && (
                    <button
                      type="button"
                      disabled={sendingReset}
                      onClick={handlePasswordReset}
                      className="cursor-pointer text-[11px] font-semibold text-[#0F284E]/75 hover:text-[#0F284E] hover:underline disabled:opacity-50"
                    >
                      {sendingReset
                        ? locale === "fr"
                          ? "Envoi..."
                          : "Sending..."
                        : locale === "fr"
                          ? "Mot de passe oublié ?"
                          : "Forgot password?"}
                    </button>
                  )}
                </div>
                <div className="relative group">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-[#0F284E] transition-colors" />
                  <input
                    id="admin-login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 sm:h-12 rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-11 text-base sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0F284E] focus:outline-none focus:ring-4 focus:ring-[#0F284E]/10 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? t.hidePassword : t.showPassword}
                    aria-pressed={showPassword}
                    className="cursor-pointer absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-[#0F284E] transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Sign In CTA */}
              <div className="pt-2 space-y-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="group cursor-pointer w-full h-12 inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#0F284E] hover:bg-[#1A3E72] px-5 text-sm font-bold text-white shadow-lg shadow-[#0F284E]/25 active:scale-[0.99] disabled:opacity-65 transition-all"
                >
                  <span>{loading ? t.authenticating : t.signIn}</span>
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#FACC15]" />
                  ) : (
                    <ArrowRight className="h-4 w-4 text-[#FACC15] transition-transform group-hover:translate-x-0.5" />
                  )}
                </button>

                {firebaseAuthEnabled && (
                  <>
                    <div className="relative flex items-center py-1">
                      <div className="flex-grow border-t border-slate-200" />
                      <span className="mx-3 shrink text-[10px] font-bold uppercase tracking-widest text-slate-400">
                        {locale === "fr" ? "ou" : "or"}
                      </span>
                      <div className="flex-grow border-t border-slate-200" />
                    </div>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleGoogleSignIn}
                      className="cursor-pointer w-full h-11 inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 text-xs sm:text-sm font-semibold text-slate-800 shadow-2xs transition-all disabled:opacity-65"
                    >
                      <svg
                        className="h-4 w-4 shrink-0"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                        />
                      </svg>
                      <span>
                        {locale === "fr"
                          ? "Continuer avec Google"
                          : "Continue with Google"}
                      </span>
                    </button>
                  </>
                )}
              </div>
            </form>

            <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>
                {locale === "fr"
                  ? "Accès sécurisé réservé au personnel autorisé"
                  : "Protected staff operations access"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
