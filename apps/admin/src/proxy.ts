import {
  convexAuthNextjsProxy,
  nextjsProxyRedirect,
} from "@/lib/convexAuth";

function getSafeNextPath(raw: string | null): string {
  if (!raw) return "/";
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return "/";
  }
  return raw;
}

export default convexAuthNextjsProxy(async (request, { isAuthenticated }) => {
  const pathname = request.nextUrl.pathname;
  const isLoginPage = pathname === "/login";
  const authed = await isAuthenticated();

  if (!isLoginPage && !authed) {
    const requested = `${pathname}${request.nextUrl.search}`;
    const loginUrl =
      requested && requested !== "/"
        ? `/login?next=${encodeURIComponent(requested)}`
        : "/login";
    return nextjsProxyRedirect(request, loginUrl);
  }

  if (isLoginPage && authed) {
    const nextPath = getSafeNextPath(request.nextUrl.searchParams.get("next"));
    return nextjsProxyRedirect(request, nextPath);
  }
});

export const config = {
  matcher: ["/((?!auth(?:/|$)|api(?:/|$)|_next/static|_next/image|favicon.ico).*)"],
};
