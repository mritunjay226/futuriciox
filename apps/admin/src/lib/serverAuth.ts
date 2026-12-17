import { setupConvexAuthServer } from "@convex-dev/auth/ssr";
import { api } from "@convex/_generated/api";

const allowedOrigins = (process.env.ADMIN_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

export const auth = setupConvexAuthServer({
  convexUrl: process.env.NEXT_PUBLIC_CONVEX_URL!,
  refreshSession: api.auth.refreshSession,
  signOut: api.auth.signOut,
  signIn: [api.auth.signInWithUsernamePassword, api.auth.signInWithEmailOtp],
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
  },
  ...(allowedOrigins.length > 0 ? { allowedOrigins } : {}),
});
