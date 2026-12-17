import { ConvexError, v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  action,
  internalMutation,
  internalQuery,
  query,
  type MutationCtx,
} from "./_generated/server";

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_RESEND_COOLDOWN_MS = 30 * 1000;
export const OTP_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
export const OTP_MAX_SENDS_PER_WINDOW = 5;
export const OTP_MAX_VERIFY_ATTEMPTS = 5;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return email.length >= 5 && email.length <= 254 && EMAIL_REGEX.test(email);
}

export function maskEmail(email: string): string {
  const atIdx = email.indexOf("@");
  if (atIdx <= 1) return email;
  const local = email.slice(0, atIdx);
  const domain = email.slice(atIdx + 1);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function generateNumericOtp(): string {
  const limit = Math.floor(0x1_0000_0000 / 1_000_000) * 1_000_000;
  const buf = new Uint32Array(1);
  while (true) {
    crypto.getRandomValues(buf);
    if (buf[0]! < limit) {
      return String(buf[0]! % 1_000_000).padStart(6, "0");
    }
  }
}

function generateRandomHex(byteLength = 24): string {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function deliverOtpEmail(params: {
  email: string;
  otpCode: string;
  displayName: string;
  purpose: "login" | "mfa";
}): Promise<{ channel: "resend" | "dev_console" }> {
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const fromAddress =
    process.env.AUTH_EMAIL_FROM?.trim() ||
    "FuturisticIOx Admin <onboarding@resend.dev>";

  const subject =
    params.purpose === "mfa"
      ? `${params.otpCode} — FuturisticIOx Admin verification code`
      : `${params.otpCode} — Sign in to FuturisticIOx Admin`;

  const actionLabel =
    params.purpose === "mfa"
      ? "complete two-factor verification for"
      : "sign in to";

  if (resendApiKey) {
    const html = `
      <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e4e4e7;border-radius:12px;background:#ffffff;color:#18181b;">
        <div style="display:inline-block;padding:6px 10px;border-radius:8px;background:#c81e4a;color:#ffffff;font-weight:800;font-size:12px;letter-spacing:0.04em;">
          FUTURISTIC IOX ADMIN
        </div>
        <h2 style="margin:18px 0 8px;font-size:18px;font-weight:700;">Verification Code</h2>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#3f3f46;">
          Hello ${params.displayName.replace(/[<>&"]/g, "")}, use this one-time code to ${actionLabel} your administrator console:
        </p>
        <div style="padding:16px 20px;border-radius:10px;background:#f4f4f5;border:1px solid #e4e4e7;text-align:center;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:28px;font-weight:800;letter-spacing:0.25em;color:#09090b;">
          ${params.otpCode}
        </div>
        <p style="margin:18px 0 0;font-size:12px;line-height:1.5;color:#71717a;">
          This code expires in 10 minutes and works only in the browser session where you requested it. Never share this code with anyone.
        </p>
      </div>
    `.trim();

    const text = `FuturisticIOx Admin Verification Code: ${params.otpCode}\n\nUse this code to ${actionLabel} the admin console. It expires in 10 minutes and only works in the browser where it was requested.`;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [params.email],
        subject,
        html,
        text,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      console.error("Resend email delivery failed:", res.status, errBody);
      throw new ConvexError(
        "Unable to deliver verification email. Check Resend configuration."
      );
    }

    return { channel: "resend" };
  }

  if (process.env.AUTH_DEV_OTP_CONSOLE === "true") {
    console.info(
      `[DEV ADMIN OTP] ${params.email} (${params.purpose}): ${params.otpCode} (expires in 10m)`
    );
    return { channel: "dev_console" };
  }

  throw new ConvexError(
    "Email OTP delivery is not configured. Set RESEND_API_KEY and AUTH_EMAIL_FROM in Convex environment variables."
  );
}

async function issueChallengeRow(
  ctx: MutationCtx,
  params: {
    userId: Id<"users">;
    email: string;
    purpose: "login" | "mfa";
    challengeId: string;
    browserSecretHash: string;
    otpHash: string;
    now: number;
  }
) {
  const recentForEmail = await ctx.db
    .query("adminEmailOtps")
    .withIndex("by_email_createdAt", (q) =>
      q
        .eq("email", params.email)
        .gte("createdAt", params.now - OTP_RATE_LIMIT_WINDOW_MS)
    )
    .collect();

  if (recentForEmail.length >= OTP_MAX_SENDS_PER_WINDOW) {
    const oldest = recentForEmail.reduce(
      (min, row) => (row.createdAt < min ? row.createdAt : min),
      params.now
    );
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + OTP_RATE_LIMIT_WINDOW_MS - params.now) / 1000)
    );
    throw new ConvexError(
      `Too many OTP requests. Wait ${retryAfterSec} seconds before requesting another code.`
    );
  }

  const latest = recentForEmail[recentForEmail.length - 1];
  if (latest && params.now - latest.createdAt < OTP_RESEND_COOLDOWN_MS) {
    const waitSec = Math.max(
      1,
      Math.ceil((OTP_RESEND_COOLDOWN_MS - (params.now - latest.createdAt)) / 1000)
    );
    throw new ConvexError(`Wait ${waitSec} seconds before requesting a new code.`);
  }

  // Invalidate any previous unconsumed OTP challenges for this user & purpose.
  const existingUserChallenges = await ctx.db
    .query("adminEmailOtps")
    .withIndex("by_userId_createdAt", (q) => q.eq("userId", params.userId))
    .collect();

  for (const row of existingUserChallenges) {
    if (row.expiresAt < params.now - OTP_RATE_LIMIT_WINDOW_MS) {
      await ctx.db.delete(row._id);
    } else if (row.consumedAt === undefined && row.purpose === params.purpose) {
      await ctx.db.patch(row._id, { consumedAt: params.now });
    }
  }

  await ctx.db.insert("adminEmailOtps", {
    challengeId: params.challengeId,
    browserSecretHash: params.browserSecretHash,
    userId: params.userId,
    email: params.email,
    purpose: params.purpose,
    otpHash: params.otpHash,
    attempts: 0,
    expiresAt: params.now + OTP_TTL_MS,
    createdAt: params.now,
  });
}

export const getLoginConfig = query({
  args: {},
  returns: v.object({
    requireEmailOtp2fa: v.boolean(),
    emailDeliveryConfigured: v.boolean(),
    devConsoleOtpEnabled: v.boolean(),
  }),
  handler: async (ctx) => {
    const settings = await ctx.db
      .query("adminAuthSettings")
      .withIndex("by_key", (q) => q.eq("key", "default"))
      .unique();
    return {
      requireEmailOtp2fa: settings?.requireEmailOtp2fa ?? false,
      emailDeliveryConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
      devConsoleOtpEnabled: process.env.AUTH_DEV_OTP_CONSOLE === "true",
    };
  },
});

export const prepareEmailOtpChallenge = internalMutation({
  args: {
    email: v.string(),
    purpose: v.union(v.literal("login"), v.literal("mfa")),
    userId: v.optional(v.id("users")),
    challengeId: v.string(),
    browserSecretHash: v.string(),
    otpHash: v.string(),
  },
  returns: v.object({
    shouldSend: v.boolean(),
    displayName: v.optional(v.string()),
    expiresAt: v.number(),
  }),
  handler: async (ctx, args) => {
    const now = Date.now();
    const email = normalizeEmail(args.email);

    const user = args.userId
      ? await ctx.db.get(args.userId)
      : await ctx.db
          .query("users")
          .withIndex("by_email", (q) => q.eq("email", email))
          .first();

    // Never leak whether an unknown/disabled email exists on passwordless requests.
    if (!user || !user.active || user.email !== email) {
      return {
        shouldSend: false,
        expiresAt: now + OTP_TTL_MS,
      };
    }

    await issueChallengeRow(ctx, {
      userId: user._id,
      email,
      purpose: args.purpose,
      challengeId: args.challengeId,
      browserSecretHash: args.browserSecretHash,
      otpHash: args.otpHash,
      now,
    });

    return {
      shouldSend: true,
      displayName: user.displayName ?? "Admin",
      expiresAt: now + OTP_TTL_MS,
    };
  },
});

export const lookupUserForPasswordOtp = internalQuery({
  args: { username: v.string() },
  returns: v.union(
    v.object({
      ok: v.literal(true),
      userId: v.id("users"),
      email: v.optional(v.string()),
      displayName: v.string(),
      active: v.boolean(),
    }),
    v.object({
      ok: v.literal(false),
    })
  ),
  handler: async (ctx, args) => {
    const userId = await ctx.runQuery(
      components.authUsername.public.getUserIdByUsername,
      { username: args.username.trim() }
    );
    if (userId === null) {
      return { ok: false as const };
    }
    const typedId = userId as Id<"users">;
    const user = await ctx.db.get(typedId);
    if (!user) {
      return { ok: false as const };
    }
    return {
      ok: true as const,
      userId: user._id,
      email: user.email,
      displayName: user.displayName ?? args.username.trim(),
      active: user.active,
    };
  },
});

export const verifyPasswordForMfaInternal = internalMutation({
  args: {
    userId: v.id("users"),
    password: v.string(),
  },
  returns: v.union(
    v.object({ ok: v.literal(true) }),
    v.object({
      ok: v.literal(false),
      error: v.string(),
      retryAfterMs: v.optional(v.number()),
    })
  ),
  handler: async (ctx, args) => {
    const res = await ctx.runMutation(
      components.authPassword.public.verifyPassword,
      {
        userId: args.userId,
        password: args.password,
      }
    );
    if (res.success) {
      return { ok: true as const };
    }
    return {
      ok: false as const,
      error: res.userError.error,
      retryAfterMs:
        res.userError.error === "RATE_LIMITED"
          ? res.userError.retryAfterMs
          : undefined,
    };
  },
});

export const verifyAndConsumeOtpInternal = internalMutation({
  args: {
    challengeId: v.string(),
    browserSecretHash: v.string(),
    otpCode: v.string(),
  },
  returns: v.union(
    v.object({
      ok: v.literal(true),
      userId: v.id("users"),
      email: v.string(),
      purpose: v.union(v.literal("login"), v.literal("mfa")),
    }),
    v.object({
      ok: v.literal(false),
      error: v.union(
        v.literal("INVALID_CHALLENGE"),
        v.literal("EXPIRED"),
        v.literal("TOO_MANY_ATTEMPTS"),
        v.literal("INCORRECT_CODE"),
        v.literal("ACCOUNT_DISABLED")
      ),
      remainingAttempts: v.optional(v.number()),
    })
  ),
  handler: async (ctx, args) => {
    const now = Date.now();
    const challenge = await ctx.db
      .query("adminEmailOtps")
      .withIndex("by_challengeId", (q) => q.eq("challengeId", args.challengeId))
      .unique();

    if (!challenge || challenge.consumedAt !== undefined) {
      return { ok: false as const, error: "INVALID_CHALLENGE" as const };
    }
    if (challenge.expiresAt < now) {
      await ctx.db.patch(challenge._id, { consumedAt: now });
      return { ok: false as const, error: "EXPIRED" as const };
    }
    if (challenge.attempts >= OTP_MAX_VERIFY_ATTEMPTS) {
      await ctx.db.patch(challenge._id, { consumedAt: now });
      return { ok: false as const, error: "TOO_MANY_ATTEMPTS" as const };
    }
    if (
      !constantTimeEqual(challenge.browserSecretHash, args.browserSecretHash)
    ) {
      return { ok: false as const, error: "INVALID_CHALLENGE" as const };
    }

    const cleanedCode = args.otpCode.replace(/\D/g, "");
    const expectedHash = await sha256Hex(
      `${challenge.challengeId}:${cleanedCode}:${challenge.email}`
    );

    if (
      cleanedCode.length !== 6 ||
      !constantTimeEqual(expectedHash, challenge.otpHash)
    ) {
      const nextAttempts = challenge.attempts + 1;
      const exhausted = nextAttempts >= OTP_MAX_VERIFY_ATTEMPTS;
      await ctx.db.patch(challenge._id, {
        attempts: nextAttempts,
        ...(exhausted ? { consumedAt: now } : {}),
      });
      if (exhausted) {
        return {
          ok: false as const,
          error: "TOO_MANY_ATTEMPTS" as const,
          remainingAttempts: 0,
        };
      }
      return {
        ok: false as const,
        error: "INCORRECT_CODE" as const,
        remainingAttempts: OTP_MAX_VERIFY_ATTEMPTS - nextAttempts,
      };
    }

    const user = await ctx.db.get(challenge.userId);
    if (!user || !user.active || user.email !== challenge.email) {
      await ctx.db.patch(challenge._id, { consumedAt: now });
      return { ok: false as const, error: "ACCOUNT_DISABLED" as const };
    }

    await ctx.db.patch(challenge._id, { consumedAt: now });
    return {
      ok: true as const,
      userId: user._id,
      email: challenge.email,
      purpose: challenge.purpose,
    };
  },
});

type RequestEmailOtpResult = {
  accepted: true;
  challengeId: string;
  browserSecret: string;
  expiresAt: number;
  maskedEmail: string;
  devConsoleHint: boolean;
};

export const requestEmailOtp = action({
  args: { email: v.string() },
  returns: v.object({
    accepted: v.literal(true),
    challengeId: v.string(),
    browserSecret: v.string(),
    expiresAt: v.number(),
    maskedEmail: v.string(),
    devConsoleHint: v.boolean(),
  }),
  handler: async (ctx, args): Promise<RequestEmailOtpResult> => {
    const email = normalizeEmail(args.email);
    if (!isValidEmail(email)) {
      throw new ConvexError("Enter a valid administrator email address.");
    }

    const otpCode = generateNumericOtp();
    const challengeId = generateRandomHex(24);
    const browserSecret = generateRandomHex(24);
    const [browserSecretHash, otpHash] = await Promise.all([
      sha256Hex(browserSecret),
      sha256Hex(`${challengeId}:${otpCode}:${email}`),
    ]);

    const prepared = await ctx.runMutation(
      internal.emailOtp.prepareEmailOtpChallenge,
      {
        email,
        purpose: "login",
        challengeId,
        browserSecretHash,
        otpHash,
      }
    );

    let devConsoleHint = false;
    if (prepared.shouldSend) {
      const delivery = await deliverOtpEmail({
        email,
        otpCode,
        displayName: prepared.displayName ?? "Admin",
        purpose: "login",
      });
      devConsoleHint = delivery.channel === "dev_console";
    } else if (
      !process.env.RESEND_API_KEY?.trim() &&
      process.env.AUTH_DEV_OTP_CONSOLE !== "true"
    ) {
      throw new ConvexError(
        "Email OTP delivery is not configured. Set RESEND_API_KEY and AUTH_EMAIL_FROM in Convex environment variables."
      );
    }

    return {
      accepted: true as const,
      challengeId,
      browserSecret,
      expiresAt: prepared.expiresAt,
      maskedEmail: maskEmail(email),
      devConsoleHint,
    };
  },
});

type VerifyPasswordOtpResult =
  | {
      status: "otp_required";
      challengeId: string;
      browserSecret: string;
      maskedEmail: string;
      expiresAt: number;
      devConsoleHint: boolean;
    }
  | {
      status: "error";
      message: string;
    };

export const verifyPasswordAndSendOtp = action({
  args: {
    username: v.string(),
    password: v.string(),
  },
  returns: v.union(
    v.object({
      status: v.literal("otp_required"),
      challengeId: v.string(),
      browserSecret: v.string(),
      maskedEmail: v.string(),
      expiresAt: v.number(),
      devConsoleHint: v.boolean(),
    }),
    v.object({
      status: v.literal("error"),
      message: v.string(),
    })
  ),
  handler: async (ctx, args): Promise<VerifyPasswordOtpResult> => {
    const lookup = await ctx.runQuery(
      internal.emailOtp.lookupUserForPasswordOtp,
      { username: args.username }
    );
    if (!lookup.ok) {
      return {
        status: "error" as const,
        message: "No administrator account exists with that username.",
      };
    }

    const verify = await ctx.runMutation(
      internal.emailOtp.verifyPasswordForMfaInternal,
      { userId: lookup.userId, password: args.password }
    );
    if (!verify.ok) {
      if (verify.error === "RATE_LIMITED" && verify.retryAfterMs) {
        return {
          status: "error" as const,
          message: `Too many attempts. Try again in ${Math.ceil(verify.retryAfterMs / 1000)} seconds.`,
        };
      }
      return {
        status: "error" as const,
        message: "Incorrect username or password.",
      };
    }

    if (!lookup.active) {
      return {
        status: "error" as const,
        message: "This administrator account is disabled.",
      };
    }
    if (!lookup.email) {
      return {
        status: "error" as const,
        message:
          "No email address is linked to this account yet. Ask an owner to assign your admin email in Settings before signing in with Email OTP.",
      };
    }

    const email = normalizeEmail(lookup.email);
    const otpCode = generateNumericOtp();
    const challengeId = generateRandomHex(24);
    const browserSecret = generateRandomHex(24);
    const [browserSecretHash, otpHash] = await Promise.all([
      sha256Hex(browserSecret),
      sha256Hex(`${challengeId}:${otpCode}:${email}`),
    ]);

    const prepared = await ctx.runMutation(
      internal.emailOtp.prepareEmailOtpChallenge,
      {
        email,
        userId: lookup.userId,
        purpose: "mfa",
        challengeId,
        browserSecretHash,
        otpHash,
      }
    );

    let devConsoleHint = false;
    if (prepared.shouldSend) {
      const delivery = await deliverOtpEmail({
        email,
        otpCode,
        displayName: lookup.displayName,
        purpose: "mfa",
      });
      devConsoleHint = delivery.channel === "dev_console";
    }

    return {
      status: "otp_required" as const,
      challengeId,
      browserSecret,
      maskedEmail: maskEmail(email),
      expiresAt: prepared.expiresAt,
      devConsoleHint,
    };
  },
});
