"use client";

import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ConvexHttpClient } from "convex/browser";
import { useAction, useConvexAuth, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { useSignInWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { api } from "@convex/_generated/api";

function getSafeNextPath(raw: string | null): string {
  if (!raw) return "/";
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return "/";
  }
  return raw;
}

type AuthTab = "otp" | "password";

interface PendingOtpChallenge {
  purpose: "login" | "mfa";
  email?: string;
  username?: string;
  password?: string;
  challengeId: string;
  browserSecret: string;
  maskedEmail: string;
  expiresAt: number;
  devConsoleHint: boolean;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = getSafeNextPath(searchParams.get("next"));

  const { isLoading, isAuthenticated } = useConvexAuth();
  const { setSession } = useAuthActions();
  const { signIn: signInPassword, pending: passwordPending } =
    useSignInWithUsernamePassword(api.auth);

  const requestEmailOtp = useAction(api.emailOtp.requestEmailOtp);
  const verifyPasswordAndSendOtp = useAction(
    api.emailOtp.verifyPasswordAndSendOtp
  );

  const setupStatus = useQuery(api.users.getSetupStatus, {});
  const loginConfig = useQuery(api.emailOtp.getLoginConfig, {});

  const authProxy = useMemo(
    () =>
      new ConvexHttpClient("/auth/signin?path=", {
        skipConvexDeploymentUrlCheck: true,
      }),
    []
  );

  const [tab, setTab] = useState<AuthTab>("password");

  // Email OTP state
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [challenge, setChallenge] = useState<PendingOtpChallenge | null>(null);
  const [otpSubmitting, setOtpSubmitting] = useState(false);
  const [resendCooldownSec, setResendCooldownSec] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Username + password state
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [mfaSending, setMfaSending] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [infoNote, setInfoNote] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace(nextPath);
    }
  }, [isAuthenticated, nextPath, router]);

  useEffect(() => {
    if (!challenge && resendCooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
      setResendCooldownSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [challenge, resendCooldownSec]);

  function handlePasswordKey(e: KeyboardEvent<HTMLInputElement>) {
    setCapsLockOn(e.getModifierState("CapsLock"));
  }

  function switchTab(nextTab: AuthTab) {
    setTab(nextTab);
    setChallenge(null);
    setOtpCode("");
    setError(null);
    setInfoNote(null);
  }

  async function handleRequestEmailOtp(e?: FormEvent) {
    e?.preventDefault();
    setError(null);
    setInfoNote(null);
    const cleanedEmail = email.trim().toLowerCase();
    if (!cleanedEmail) {
      setError("Enter your administrator email address.");
      return;
    }

    setOtpSubmitting(true);
    try {
      const res = await requestEmailOtp({ email: cleanedEmail });
      setChallenge({
        purpose: "login",
        email: cleanedEmail,
        challengeId: res.challengeId,
        browserSecret: res.browserSecret,
        maskedEmail: res.maskedEmail,
        expiresAt: res.expiresAt,
        devConsoleHint: res.devConsoleHint,
      });
      setOtpCode("");
      setResendCooldownSec(30);
      setNowMs(Date.now());
      setInfoNote(
        `If an active admin account is linked to ${res.maskedEmail}, a 6-digit verification code has been sent.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send verification code right now."
      );
    } finally {
      setOtpSubmitting(false);
    }
  }

  async function handleVerifyOtpSubmit(e: FormEvent) {
    e.preventDefault();
    if (!challenge) return;
    setError(null);
    setInfoNote(null);

    const cleanedCode = otpCode.replace(/\D/g, "");
    if (cleanedCode.length !== 6) {
      setError("Enter the 6-digit numeric verification code.");
      return;
    }

    setOtpSubmitting(true);
    try {
      const result = await authProxy.mutation(api.auth.signInWithEmailOtp, {
        challengeId: challenge.challengeId,
        browserSecret: challenge.browserSecret,
        otpCode: cleanedCode,
      });

      if (result.status === "complete") {
        await setSession(result.tokens);
        router.push(nextPath);
        router.refresh();
        return;
      }

      switch (result.userError.error) {
        case "INCORRECT_CODE":
          setError(
            `Incorrect code. ${result.userError.remainingAttempts} attempt(s) remaining.`
          );
          break;
        case "EXPIRED":
          setError("This verification code expired. Request a new code.");
          break;
        case "TOO_MANY_ATTEMPTS":
          setError(
            "Too many incorrect attempts. Request a fresh verification code."
          );
          break;
        case "INVALID_CHALLENGE":
          setError(
            "This OTP session is invalid or was already used. Request a new code."
          );
          break;
        case "ACCOUNT_DISABLED":
          setError("This administrator account is disabled.");
          break;
        default:
          setError("Unable to verify code.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to verify Email OTP."
      );
    } finally {
      setOtpSubmitting(false);
    }
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoNote(null);

    if (loginConfig?.requireEmailOtp2fa) {
      setMfaSending(true);
      try {
        const res = await verifyPasswordAndSendOtp({
          username: username.trim(),
          password,
        });
        if (res.status === "error") {
          setError(res.message);
          return;
        }
        setChallenge({
          purpose: "mfa",
          username: username.trim(),
          password,
          challengeId: res.challengeId,
          browserSecret: res.browserSecret,
          maskedEmail: res.maskedEmail,
          expiresAt: res.expiresAt,
          devConsoleHint: res.devConsoleHint,
        });
        setOtpCode("");
        setResendCooldownSec(30);
        setNowMs(Date.now());
        setInfoNote(
          `Password verified. Enter the 6-digit verification code sent to ${res.maskedEmail}.`
        );
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Two-factor verification failed."
        );
      } finally {
        setMfaSending(false);
      }
      return;
    }

    const result = await signInPassword({ username: username.trim(), password });
    if (result.status === "complete") {
      router.push(nextPath);
      router.refresh();
      return;
    }

    setError(() => {
      switch (result.userError.error) {
        case "USER_NOT_FOUND":
          return "No administrator account exists with that username.";
        case "INVALID_CREDENTIALS":
          return "Incorrect username or password.";
        case "PASSWORD_TOO_SHORT":
          return `Password must be at least ${result.userError.minimumLength} characters.`;
        case "PASSWORD_TOO_LONG":
          return `Password must be at most ${result.userError.maximumLength} characters.`;
        case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
          return "Password cannot start or end with whitespace.";
        case "RATE_LIMITED":
          return `Too many attempts. Try again in ${Math.ceil(result.userError.retryAfterMs / 1000)} seconds.`;
        case "OTHER_ERROR":
          return "Unable to sign in. Confirm your administrator account is active.";
        default:
          result.userError satisfies never;
          return "Sign-in failed.";
      }
    });
  }

  async function handleResendChallenge() {
    if (!challenge || resendCooldownSec > 0) return;
    if (challenge.purpose === "login") {
      await handleRequestEmailOtp();
      return;
    }
    setError(null);
    setInfoNote(null);
    setMfaSending(true);
    try {
      const res = await verifyPasswordAndSendOtp({
        username: challenge.username ?? username.trim(),
        password: challenge.password ?? password,
      });
      if (res.status === "error") {
        setError(res.message);
        return;
      }
      setChallenge({
        ...challenge,
        challengeId: res.challengeId,
        browserSecret: res.browserSecret,
        expiresAt: res.expiresAt,
        devConsoleHint: res.devConsoleHint,
      });
      setOtpCode("");
      setResendCooldownSec(30);
      setNowMs(Date.now());
      setInfoNote(`Sent a fresh 6-digit code to ${res.maskedEmail}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resend OTP.");
    } finally {
      setMfaSending(false);
    }
  }

  const remainingSec = challenge
    ? Math.max(0, Math.floor((challenge.expiresAt - nowMs) / 1000))
    : 0;
  const remainingMinLabel = `${Math.floor(remainingSec / 60)}:${String(
    remainingSec % 60
  ).padStart(2, "0")}`;

  const isBusy = otpSubmitting || passwordPending || mfaSending || isLoading;

  return (
    <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#c81e4a] text-sm font-black text-white">
          F/X
        </span>
        <div>
          <h1 className="text-lg font-bold tracking-tight text-zinc-950">
            FuturisticIOx Admin
          </h1>
          <p className="text-xs text-zinc-600">
            Authorized inventory &amp; operations console
          </p>
        </div>
      </div>

      {setupStatus?.needsSetup && (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <div className="flex items-center gap-2 font-semibold">
            <Terminal className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Initial Owner Account Required</span>
          </div>
          <p className="mt-1.5 leading-relaxed text-amber-900">
            No owner account is provisioned yet. Create the first owner with an
            OTP email from the monorepo root:
          </p>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-zinc-950 px-3 py-2 font-mono-tech text-[11px] text-zinc-100">
            npm run admin:create -- --username owner --email you@domain.com
            --password &quot;...&quot;
          </pre>
        </div>
      )}

      {/* Dual Mode Switcher */}
      {!challenge && (
        <div
          role="tablist"
          aria-label="Sign-in method"
          className="mt-6 grid grid-cols-2 rounded-xl border border-zinc-200 bg-zinc-50 p-1 text-xs font-semibold"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "password"}
            onClick={() => switchTab("password")}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
              tab === "password"
                ? "bg-white text-zinc-950 shadow-xs"
                : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {loginConfig?.requireEmailOtp2fa ? "Password + OTP" : "Password"}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "otp"}
            onClick={() => switchTab("otp")}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
              tab === "otp"
                ? "bg-white text-zinc-950 shadow-xs"
                : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Email OTP</span>
          </button>
        </div>
      )}

      {/* Active OTP Verification Step */}
      {challenge ? (
        <form onSubmit={handleVerifyOtpSubmit} className="mt-6 space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setChallenge(null);
                setOtpCode("");
                setError(null);
                setInfoNote(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-600 hover:text-zinc-950"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
            <span className="font-mono-tech text-[11px] font-semibold text-zinc-500">
              {remainingSec > 0 ? `Expires in ${remainingMinLabel}` : "Expired"}
            </span>
          </div>

          {infoNote && (
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-700">
              {infoNote}
            </div>
          )}

          {challenge.devConsoleHint && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950">
              Dev console mode active: check your Convex dev terminal / dashboard
              logs for <span className="font-mono-tech font-semibold">[DEV ADMIN OTP]</span>.
            </div>
          )}

          <div>
            <label
              htmlFor="otpCode"
              className="block text-xs font-semibold text-zinc-800"
            >
              6-Digit Verification Code
            </label>
            <input
              id="otpCode"
              name="otpCode"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              autoFocus
              required
              disabled={isBusy}
              value={otpCode}
              onChange={(e) =>
                setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="••••••"
              className="mt-1.5 block w-full rounded-lg border border-zinc-300 bg-white px-4 py-3 text-center font-mono-tech text-xl font-bold tracking-[0.4em] text-zinc-950 placeholder:tracking-widest placeholder:text-zinc-300 focus:border-[#c81e4a] focus:outline-none disabled:bg-zinc-100"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-900"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isBusy || otpCode.length !== 6}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#c81e4a] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#b1173f] disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>
              {otpSubmitting ? "Verifying..." : "Verify & Sign in"}
            </span>
          </button>

          <div className="flex items-center justify-center">
            <button
              type="button"
              disabled={isBusy || resendCooldownSec > 0}
              onClick={() => void handleResendChallenge()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 hover:text-zinc-950 disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {resendCooldownSec > 0
                  ? `Resend code in ${resendCooldownSec}s`
                  : "Resend verification code"}
              </span>
            </button>
          </div>
        </form>
      ) : tab === "otp" ? (
        <form onSubmit={handleRequestEmailOtp} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-semibold text-zinc-800"
            >
              Registered Admin Email
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="email"
              autoFocus
              required
              disabled={isBusy}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@futuristiciox.com"
              className="mt-1.5 block w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#c81e4a] focus:outline-none disabled:bg-zinc-100"
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-500">
              First-time setup? Sign in with your Password once and assign your
              OTP email under <span className="font-semibold">Team &amp; Security</span>.
            </p>
          </div>

          {loginConfig &&
            !loginConfig.emailDeliveryConfigured &&
            !loginConfig.devConsoleOtpEnabled && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
                Email delivery is not configured yet (`RESEND_API_KEY`). Use the{" "}
                <span className="font-semibold">Password</span> tab or configure
                Resend in Convex environment variables.
              </div>
            )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-900"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isBusy}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#c81e4a] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#b1173f] disabled:opacity-60"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span>
              {otpSubmitting ? "Sending code..." : "Send 6-Digit Login Code"}
            </span>
          </button>
        </form>
      ) : (
        <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
          {loginConfig?.requireEmailOtp2fa && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-900">
              2-Step Verification active: a 6-digit Email OTP will be sent
              after password check.
            </div>
          )}

          <div>
            <label
              htmlFor="username"
              className="block text-xs font-semibold text-zinc-800"
            >
              Username
            </label>
            <input
              id="username"
              name="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoFocus
              required
              disabled={isBusy}
              placeholder="owner"
              className="mt-1.5 block w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#c81e4a] focus:outline-none disabled:bg-zinc-100"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-zinc-800"
              >
                Password
              </label>
              {capsLockOn && (
                <span className="text-[11px] font-medium text-amber-700">
                  Caps Lock is on
                </span>
              )}
            </div>
            <div className="relative mt-1.5">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyUp={handlePasswordKey}
                onKeyDown={handlePasswordKey}
                autoComplete="current-password"
                required
                disabled={isBusy}
                className="block w-full rounded-lg border border-zinc-300 bg-white py-2.5 pl-3.5 pr-10 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-[#c81e4a] focus:outline-none disabled:bg-zinc-100"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-900"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isBusy}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#c81e4a] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#b1173f] disabled:opacity-60"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>
              {mfaSending
                ? "Verifying & sending OTP..."
                : passwordPending
                  ? "Signing in..."
                  : loginConfig?.requireEmailOtp2fa
                    ? "Continue to Email OTP"
                    : "Sign in to Admin"}
            </span>
          </button>
        </form>
      )}

      <div className="mt-6 flex items-center justify-center gap-2 border-t border-zinc-100 pt-4 text-[11px] text-zinc-500">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
        <span>Email OTP · httpOnly SSR session · 12h idle timeout</span>
      </div>
    </div>
  );
}
