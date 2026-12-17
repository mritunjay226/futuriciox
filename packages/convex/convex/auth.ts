import { createFunctionHandle } from "convex/server";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import { mutation } from "./_generated/server";
import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupUsernamePassword } from "@convex-dev/auth/methods/username-password/server";
import { sha256Hex } from "./emailOtp";

// Production-grade Admin session lifetimes:
// - 60s short-lived JWT access tokens
// - 12h refresh inactivity timeout
// - 7d absolute session max lifetime
export const ACCESS_TOKEN_TTL_SECONDS = 60;
export const REFRESH_INACTIVITY_TIMEOUT_SECONDS = 60 * 60 * 12;
export const SESSION_MAX_LIFETIME_SECONDS = 60 * 60 * 24 * 7;

const auth = setupConvexAuth({
  component: components.auth,
  accessTokenTtlSeconds: ACCESS_TOKEN_TTL_SECONDS,
  refreshInactivityTimeoutSeconds: REFRESH_INACTIVITY_TIMEOUT_SECONDS,
  sessionMaxLifetimeSeconds: SESSION_MAX_LIFETIME_SECONDS,
});

export const { signOut, refreshSession, isAuthenticated } = auth;

// Only sign-in and password-change are exposed publicly; account creation is
// restricted to internal CLI provisioning and authenticated owners.
export const { signInWithUsernamePassword, changePassword } =
  setupUsernamePassword(auth, {
    component: components.authPassword,
    usernameComponent: components.authUsername,
  }).attachUserCallbacks({
    createUser: internal.users.createUser,
    onSignIn: internal.users.onSignIn,
  });

const vEmailOtpError = v.union(
  v.object({ error: v.literal("INVALID_CHALLENGE") }),
  v.object({ error: v.literal("EXPIRED") }),
  v.object({ error: v.literal("TOO_MANY_ATTEMPTS") }),
  v.object({
    error: v.literal("INCORRECT_CODE"),
    remainingAttempts: v.number(),
  }),
  v.object({ error: v.literal("ACCOUNT_DISABLED") })
);

const vSignInEnvelope = v.union(
  v.object({
    status: v.literal("complete"),
    tokens: v.object({
      accessToken: v.string(),
      refreshToken: v.string(),
      refreshTokenExpiresAt: v.number(),
      userId: v.string(),
    }),
  }),
  v.object({
    status: v.literal("error"),
    userError: vEmailOtpError,
  })
);

type EmailOtpSignInEnvelope =
  | {
      status: "complete";
      tokens: {
        accessToken: string;
        refreshToken: string;
        refreshTokenExpiresAt: number;
        userId: string;
      };
    }
  | {
      status: "error";
      userError:
        | { error: "INVALID_CHALLENGE" }
        | { error: "EXPIRED" }
        | { error: "TOO_MANY_ATTEMPTS" }
        | { error: "INCORRECT_CODE"; remainingAttempts: number }
        | { error: "ACCOUNT_DISABLED" };
    };

/**
 * Verify a 6-digit Email OTP challenge and mint a standard @convex-dev/auth
 * session so /auth/signin issues the httpOnly refresh cookie seamlessly.
 */
export const signInWithEmailOtp = mutation({
  args: {
    challengeId: v.string(),
    browserSecret: v.string(),
    otpCode: v.string(),
  },
  returns: vSignInEnvelope,
  handler: async (ctx, args): Promise<EmailOtpSignInEnvelope> => {
    const browserSecretHash = await sha256Hex(args.browserSecret);
    const verified = await ctx.runMutation(
      internal.emailOtp.verifyAndConsumeOtpInternal,
      {
        challengeId: args.challengeId,
        browserSecretHash,
        otpCode: args.otpCode,
      }
    );

    if (!verified.ok) {
      if (verified.error === "INCORRECT_CODE") {
        return {
          status: "error" as const,
          userError: {
            error: "INCORRECT_CODE" as const,
            remainingAttempts: verified.remainingAttempts ?? 0,
          },
        };
      }
      return {
        status: "error" as const,
        userError: { error: verified.error },
      };
    }

    const onSignInHandle = await createFunctionHandle(internal.users.onSignIn);
    const tokens = await ctx.runMutation(
      components.auth.public._internal_dangerous_signIn,
      {
        accessTokenTtlSeconds: ACCESS_TOKEN_TTL_SECONDS,
        refreshInactivityTimeoutSeconds: REFRESH_INACTIVITY_TIMEOUT_SECONDS,
        sessionMaxLifetimeSeconds: SESSION_MAX_LIFETIME_SECONDS,
        claims: {
          method: "emailOtp",
          profile: { purpose: verified.purpose },
        },
        componentPath: "auth",
        userId: verified.userId,
        onSignInHandle,
      }
    );

    return {
      status: "complete" as const,
      tokens,
    };
  },
});
