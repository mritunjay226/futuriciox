"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  CheckCircle2,
  KeyRound,
  Laptop,
  Mail,
  RefreshCw,
  Shield,
  ShieldAlert,
  Trash2,
  UserPlus,
} from "lucide-react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useRevalidation } from "./RevalidationContext";

export function SettingsManager({
  storefrontUrl,
}: {
  storefrontUrl: string;
}) {
  const me = useQuery(api.admin.me, {});
  const isOwner = me?.role === "owner";
  const adminUsers = useQuery(
    api.admin.listAdminUsers,
    isOwner ? {} : "skip"
  );
  const mySessions = useQuery(api.admin.listMySessions, {});
  const authSecurity = useQuery(api.admin.getAuthSecuritySettings, {});

  const changePassword = useMutation(api.auth.changePassword);
  const updateMyEmail = useMutation(api.admin.updateMyEmail);
  const updateAuthSecuritySettings = useMutation(
    api.admin.updateAuthSecuritySettings
  );
  const createAdminUser = useMutation(api.admin.createAdminUser);
  const updateAdminUser = useMutation(api.admin.updateAdminUser);
  const resetAdminPassword = useMutation(api.admin.resetAdminPassword);
  const revokeMySession = useMutation(api.admin.revokeMySession);
  const { notify, revalidateStorefront, isRevalidating, lastRevalidatedAt } =
    useRevalidation();

  // Change password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [signOutOthers, setSignOutOthers] = useState(true);
  const [changingPass, setChangingPass] = useState(false);

  // My OTP email state
  const [myEmailInput, setMyEmailInput] = useState("");
  const [myEmailPassword, setMyEmailPassword] = useState("");
  const [savingMyEmail, setSavingMyEmail] = useState(false);
  const [updatingPolicy, setUpdatingPolicy] = useState(false);

  // New admin user state (owner-only)
  const [newUsername, setNewUsername] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newDisplayName, setNewDisplayName] = useState("");
  const [newUserPass, setNewUserPass] = useState("");
  const [newRole, setNewRole] = useState<"admin" | "owner">("admin");
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  // Owner email / password reset state
  const [resetTargetId, setResetTargetId] = useState<Id<"users"> | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState("");
  const [resettingPass, setResettingPass] = useState(false);

  const [editEmailTargetId, setEditEmailTargetId] =
    useState<Id<"users"> | null>(null);
  const [editEmailValue, setEditEmailValue] = useState("");
  const [savingUserEmail, setSavingUserEmail] = useState(false);

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setChangingPass(true);
    try {
      const res = await changePassword({
        currentPassword,
        newPassword,
        signOutOtherSessions: signOutOthers,
      });
      if (res.success) {
        notify("Password updated successfully.", "success");
        setCurrentPassword("");
        setNewPassword("");
        return;
      }
      switch (res.userError.error) {
        case "INVALID_CREDENTIALS":
          notify("Current password is incorrect.", "error");
          break;
        case "NOT_LOGGED_IN":
          notify("Your session expired. Sign in again.", "error");
          break;
        case "PASSWORD_TOO_SHORT":
          notify(
            `New password must be at least ${res.userError.minimumLength} characters.`,
            "error"
          );
          break;
        case "PASSWORD_TOO_LONG":
          notify(
            `New password must be at most ${res.userError.maximumLength} characters.`,
            "error"
          );
          break;
        case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
          notify("Password cannot start or end with whitespace.", "error");
          break;
        case "PASSWORD_TOO_COMMON":
          notify("Choose a stronger, less common password.", "error");
          break;
        case "RATE_LIMITED":
          notify(
            `Too many attempts. Retry in ${Math.ceil(res.userError.retryAfterMs / 1000)}s.`,
            "error"
          );
          break;
        default:
          res.userError satisfies never;
          notify("Password change failed.", "error");
      }
    } finally {
      setChangingPass(false);
    }
  }

  async function handleUpdateMyEmail(e: FormEvent) {
    e.preventDefault();
    setSavingMyEmail(true);
    try {
      const res = await updateMyEmail({
        email: myEmailInput.trim(),
        currentPassword: myEmailPassword,
      });
      notify(`Updated your OTP email to ${res.email}.`, "success");
      setMyEmailInput("");
      setMyEmailPassword("");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to update email.",
        "error"
      );
    } finally {
      setSavingMyEmail(false);
    }
  }

  async function handleToggle2faPolicy(nextValue: boolean) {
    setUpdatingPolicy(true);
    try {
      await updateAuthSecuritySettings({ requireEmailOtp2fa: nextValue });
      notify(
        nextValue
          ? "Mandatory Email OTP 2FA enabled for password logins."
          : "Switched back to Dual Mode (Email OTP or Password).",
        "success"
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to update 2FA policy.",
        "error"
      );
    } finally {
      setUpdatingPolicy(false);
    }
  }

  async function handleCreateAdmin(e: FormEvent) {
    e.preventDefault();
    setCreatingAdmin(true);
    try {
      const res = await createAdminUser({
        username: newUsername.trim(),
        password: newUserPass,
        displayName: newDisplayName.trim() || newUsername.trim(),
        ...(newEmail.trim() ? { email: newEmail.trim() } : {}),
        role: newRole,
      });
      notify(`Created ${newRole} account @${res.username}.`, "success");
      setNewUsername("");
      setNewEmail("");
      setNewDisplayName("");
      setNewUserPass("");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to create admin user.",
        "error"
      );
    } finally {
      setCreatingAdmin(false);
    }
  }

  async function toggleActive(userId: Id<"users">, currentActive: boolean) {
    try {
      const res = await updateAdminUser({ userId, active: !currentActive });
      notify(
        currentActive
          ? `Administrator deactivated (${res.revokedCount} session(s) revoked).`
          : "Administrator activated.",
        "success"
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to update user.",
        "error"
      );
    }
  }

  async function handleSaveUserEmail(e: FormEvent) {
    e.preventDefault();
    if (!editEmailTargetId) return;
    setSavingUserEmail(true);
    try {
      const res = await updateAdminUser({
        userId: editEmailTargetId,
        email: editEmailValue.trim(),
      });
      notify(
        `Email updated${res.revokedCount > 0 ? ` (${res.revokedCount} session(s) revoked)` : ""}.`,
        "success"
      );
      setEditEmailTargetId(null);
      setEditEmailValue("");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to update account email.",
        "error"
      );
    } finally {
      setSavingUserEmail(false);
    }
  }

  async function handleResetPassword(e: FormEvent) {
    e.preventDefault();
    if (!resetTargetId) return;
    setResettingPass(true);
    try {
      const res = await resetAdminPassword({
        userId: resetTargetId,
        newPassword: resetPasswordValue,
      });
      notify(
        `Password reset and ${res.revokedSessions} existing session(s) revoked.`,
        "success"
      );
      setResetTargetId(null);
      setResetPasswordValue("");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to reset password.",
        "error"
      );
    } finally {
      setResettingPass(false);
    }
  }

  async function handleRevokeSession(sessionId: string) {
    try {
      await revokeMySession({ sessionId });
      notify("Session revoked.", "success");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to revoke session.",
        "error"
      );
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
          Team, Security &amp; Cache Hook
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Configure Email OTP authentication, 2FA policy, active sessions,
          administrator accounts, and storefront cache publishing.
        </p>
      </div>

      {/* Email OTP & Two-Factor Security Card */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#c81e4a]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-zinc-950">
                Email OTP &amp; Two-Factor Authentication
              </h2>
            </div>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-zinc-600">
              Operators can sign in with a 6-digit one-time code sent to their
              registered admin email (10-minute expiry, 5 max attempts,
              browser-bound token).
            </p>
          </div>

          {authSecurity && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                authSecurity.emailDeliveryConfigured
                  ? "bg-emerald-50 text-emerald-800"
                  : authSecurity.devConsoleOtpEnabled
                    ? "bg-amber-50 text-amber-800"
                    : "bg-red-50 text-red-700"
              }`}
            >
              {authSecurity.emailDeliveryConfigured ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Resend Live ({authSecurity.fromAddress})
                </>
              ) : authSecurity.devConsoleOtpEnabled ? (
                <>
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  Dev Console OTP Fallback Active
                </>
              ) : (
                <>
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  Resend Not Configured
                </>
              )}
            </span>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Personal Email OTP Address */}
          <form
            onSubmit={handleUpdateMyEmail}
            className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-900">
                Your OTP Login Email
              </span>
              <span className="font-mono-tech text-[11px] text-zinc-600">
                {me?.email ?? "Not assigned"}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="email"
                required
                value={myEmailInput}
                onChange={(e) => setMyEmailInput(e.target.value)}
                placeholder={me?.email ?? "you@futuristiciox.com"}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs"
              />
              <input
                type="password"
                required
                value={myEmailPassword}
                onChange={(e) => setMyEmailPassword(e.target.value)}
                placeholder="Confirm current password"
                autoComplete="current-password"
                className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={savingMyEmail}
              className="rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              {savingMyEmail ? "Saving..." : "Save My OTP Email"}
            </button>
          </form>

          {/* Workspace 2FA Policy + Resend Env Instructions */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-bold text-zinc-900">
                  Require Email OTP 2FA on Password Sign-In
                </p>
                <p className="mt-1 leading-relaxed text-zinc-600">
                  When enabled, username/password login requires a 6-digit
                  Email OTP as step 2. Keep off for Dual Mode (either Email OTP
                  or Password).
                </p>
              </div>
              {isOwner && authSecurity && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={authSecurity.requireEmailOtp2fa}
                  disabled={updatingPolicy}
                  onClick={() =>
                    void handleToggle2faPolicy(
                      !authSecurity.requireEmailOtp2fa
                    )
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                    authSecurity.requireEmailOtp2fa
                      ? "bg-[#c81e4a]"
                      : "bg-zinc-300"
                  } disabled:opacity-50`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                      authSecurity.requireEmailOtp2fa
                        ? "translate-x-6"
                        : "translate-x-1"
                    }`}
                  />
                </button>
              )}
            </div>

            {!authSecurity?.emailDeliveryConfigured && (
              <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2 font-mono-tech text-[11px] text-zinc-700">
                Production email setup:{" "}
                <span className="font-semibold">
                  npx convex env set RESEND_API_KEY re_xxx
                </span>{" "}
                &amp;{" "}
                <span className="font-semibold">
                  AUTH_EMAIL_FROM &quot;Admin &lt;auth@yourdomain.com&gt;&quot;
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Cross-domain Revalidation Hook Card */}
        <section className="rounded-xl border border-zinc-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-[#c81e4a]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-zinc-950">
              Storefront Revalidation Webhook
            </h2>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
            Because Admin and Storefront run on separate domains, publishing
            sends a server-to-server signed POST request from Admin to{" "}
            <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono-tech text-[11px]">
              {storefrontUrl}/api/revalidate
            </code>{" "}
            to invalidate the Next.js 16{" "}
            <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono-tech text-[11px]">
              catalog
            </code>{" "}
            cache tag.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-xs">
            <span className="font-mono-tech text-zinc-600">
              {lastRevalidatedAt
                ? `Last published: ${new Date(lastRevalidatedAt).toLocaleTimeString("en-IN")}`
                : "Not triggered in this browser session"}
            </span>
            <button
              type="button"
              onClick={() => revalidateStorefront()}
              disabled={isRevalidating}
              className="rounded-lg bg-zinc-900 px-3 py-1.5 font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              {isRevalidating ? "Publishing..." : "Test Cache Revalidation"}
            </button>
          </div>
        </section>

        {/* Change Password */}
        <section className="rounded-xl border border-zinc-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#c81e4a]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-zinc-950">
              Change Your Password
            </h2>
          </div>
          <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-800">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-800">
                New Password (min 10 characters)
              </label>
              <input
                type="password"
                required
                minLength={10}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-zinc-700">
              <input
                type="checkbox"
                checked={signOutOthers}
                onChange={(e) => setSignOutOthers(e.target.checked)}
                className="h-4 w-4 accent-[#c81e4a]"
              />
              <span>Revoke all other active sessions</span>
            </label>
            <button
              type="submit"
              disabled={changingPass}
              className="rounded-lg bg-[#c81e4a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b1173f] disabled:opacity-50"
            >
              {changingPass ? "Updating..." : "Update Password"}
            </button>
          </form>
        </section>
      </div>

      {/* Active Sessions */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Laptop className="h-4 w-4 text-[#c81e4a]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-zinc-950">
              Your Active Sessions ({mySessions?.length ?? 0})
            </h2>
          </div>
          <span className="font-mono-tech text-[11px] text-zinc-500">
            12h idle timeout · 7d max lifetime
          </span>
        </div>

        <div className="mt-4 divide-y divide-zinc-100 rounded-xl border border-zinc-200">
          {mySessions === undefined ? (
            <div className="p-4 text-xs text-zinc-500">Loading sessions...</div>
          ) : mySessions.length === 0 ? (
            <div className="p-4 text-xs text-zinc-500">No active sessions.</div>
          ) : (
            mySessions.map((sess) => (
              <div
                key={sess.sessionId}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-mono-tech font-semibold text-zinc-900">
                    Session {sess.sessionId.slice(0, 12)}…
                  </p>
                  <p className="text-zinc-500">
                    Created{" "}
                    {new Date(sess.creationTime).toLocaleString("en-IN")} · Last
                    active{" "}
                    {new Date(sess.lastRefreshedAt).toLocaleString("en-IN")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRevokeSession(sess.sessionId)}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 font-semibold text-zinc-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Revoke
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Owner-only Team Management */}
      {isOwner && (
        <section className="rounded-xl border border-zinc-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#c81e4a]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-zinc-950">
              Administrator Accounts (Owner Only)
            </h2>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="overflow-x-auto rounded-xl border border-zinc-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
                      <th className="px-4 py-2.5">Account</th>
                      <th className="px-4 py-2.5">OTP Email</th>
                      <th className="px-4 py-2.5">Role / Status</th>
                      <th className="px-4 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {adminUsers?.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-zinc-950">
                            {u.displayName}
                          </p>
                          <p className="font-mono-tech text-zinc-500">
                            @{u.username ?? "unknown"}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          {u.email ? (
                            <span className="font-mono-tech text-zinc-800">
                              {u.email}
                            </span>
                          ) : (
                            <span className="text-amber-700">Not set</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono-tech uppercase text-zinc-700">
                              {u.role}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 font-semibold ${
                                u.active
                                  ? "bg-emerald-50 text-emerald-800"
                                  : "bg-red-50 text-red-700"
                              }`}
                            >
                              {u.active ? "Active" : "Disabled"}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditEmailTargetId(u.id);
                                setEditEmailValue(u.email ?? "");
                                setResetTargetId(null);
                              }}
                              className="rounded border border-zinc-200 px-2.5 py-1 font-semibold text-zinc-700 hover:bg-zinc-50"
                            >
                              Set Email
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResetTargetId(u.id);
                                setResetPasswordValue("");
                                setEditEmailTargetId(null);
                              }}
                              className="rounded border border-zinc-200 px-2.5 py-1 font-semibold text-zinc-700 hover:bg-zinc-50"
                            >
                              Reset Password
                            </button>
                            {u.id !== me?.id && (
                              <button
                                type="button"
                                onClick={() =>
                                  void toggleActive(u.id, u.active)
                                }
                                className="rounded border border-zinc-200 px-2.5 py-1 font-semibold text-zinc-700 hover:bg-zinc-50"
                              >
                                {u.active ? "Disable" : "Enable"}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {editEmailTargetId && (
                <form
                  onSubmit={handleSaveUserEmail}
                  className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs"
                >
                  <span className="font-semibold text-zinc-900">
                    OTP Email:
                  </span>
                  <input
                    type="email"
                    value={editEmailValue}
                    onChange={(e) => setEditEmailValue(e.target.value)}
                    placeholder="admin@futuristiciox.com (blank clears)"
                    className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={savingUserEmail}
                    className="rounded-lg bg-zinc-900 px-3 py-1.5 font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                  >
                    {savingUserEmail ? "Saving..." : "Save Email"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditEmailTargetId(null)}
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-semibold text-zinc-700"
                  >
                    Cancel
                  </button>
                </form>
              )}

              {resetTargetId && (
                <form
                  onSubmit={handleResetPassword}
                  className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs"
                >
                  <span className="font-semibold text-amber-950">
                    Reset password:
                  </span>
                  <input
                    type="password"
                    required
                    minLength={10}
                    value={resetPasswordValue}
                    onChange={(e) => setResetPasswordValue(e.target.value)}
                    placeholder="New 10+ char password"
                    className="flex-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={resettingPass}
                    className="rounded-lg bg-zinc-900 px-3 py-1.5 font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                  >
                    {resettingPass ? "Resetting..." : "Confirm Reset"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetTargetId(null)}
                    className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-semibold text-amber-950"
                  >
                    Cancel
                  </button>
                </form>
              )}
            </div>

            <form
              onSubmit={handleCreateAdmin}
              className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 lg:col-span-5"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-zinc-900">
                <UserPlus className="h-4 w-4 text-[#c81e4a]" aria-hidden="true" />
                <span>Provision New Admin</span>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-800">
                  Username *
                </label>
                <input
                  required
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="ops-staff"
                  className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-800">
                  OTP Email (recommended)
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="ops@futuristiciox.com"
                  className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-800">
                  Display Name
                </label>
                <input
                  value={newDisplayName}
                  onChange={(e) => setNewDisplayName(e.target.value)}
                  placeholder="Inventory Manager"
                  className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Password (10+ chars) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={10}
                    value={newUserPass}
                    onChange={(e) => setNewUserPass(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">
                    Role
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) =>
                      setNewRole(e.target.value as "admin" | "owner")
                    }
                    className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="admin">Admin</option>
                    <option value="owner">Owner</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                disabled={creatingAdmin}
                className="w-full rounded-lg bg-zinc-900 px-3 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
              >
                {creatingAdmin ? "Creating..." : "Create Account"}
              </button>
            </form>
          </div>
        </section>
      )}
    </div>
  );
}
