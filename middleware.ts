import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { createServerClient } from "@supabase/ssr";
import type { UserRole } from "@/types/database";

// Routes that require authentication
const PROTECTED_PREFIXES = ["/buyer", "/seller", "/admin"];

// Routes only accessible to unauthenticated users
const AUTH_ROUTES = ["/login", "/register"];

// Role → allowed path prefix mapping
const ROLE_PATHS: Record<UserRole, string[]> = {
  buyer: ["/buyer"],
  seller: ["/seller"],
  admin: ["/admin", "/buyer", "/seller"], // admins can access all dashboards
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Refresh Supabase session on every request
  const { response, user } = await updateSession(request);

  // 2. Redirect authenticated users away from auth pages
  if (user && AUTH_ROUTES.some((r) => pathname.startsWith(r))) {
    return redirectToDashboard(request, user.id);
  }

  // 3. Redirect unauthenticated users away from protected routes
  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
  if (!user && isProtected) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 4. Enforce role-based access on protected routes
  if (user && isProtected) {
    const supabase = // eslint-disable-next-line @typescript-eslint/no-explicit-any
    createServerClient<any>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: () => {},
        },
      }
    );

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile) {
      // Profile missing — sign out and redirect
      return NextResponse.redirect(new URL("/login", request.url));
    }

    const role = profile.role as UserRole;
    const allowedPaths = ROLE_PATHS[role] ?? [];
    const isAllowed = allowedPaths.some((p) => pathname.startsWith(p));

    if (!isAllowed) {
      // Redirect to their own dashboard
      const dashboardUrl = getRoleDashboard(role);
      return NextResponse.redirect(new URL(dashboardUrl, request.url));
    }
  }

  return response;
}

function getRoleDashboard(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "seller":
      return "/seller";
    case "buyer":
    default:
      return "/buyer";
  }
}

async function redirectToDashboard(
  request: NextRequest,
  userId: string
): Promise<NextResponse> {
  const supabase = // eslint-disable-next-line @typescript-eslint/no-explicit-any
    createServerClient<any>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: () => {},
      },
    }
  );

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();

  const role = (profile?.role ?? "buyer") as UserRole;
  return NextResponse.redirect(new URL(getRoleDashboard(role), request.url));
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     * - public files (images, fonts, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2)).*)",
  ],
};
