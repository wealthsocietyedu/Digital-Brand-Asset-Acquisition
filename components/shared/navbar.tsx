import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { logout } from "@/lib/actions/auth";
import type { UserRole } from "@/types/database";

const DASHBOARD_PATH: Record<UserRole, string> = {
  buyer: "/buyer",
  seller: "/seller",
  admin: "/admin",
};

export async function Navbar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile = null;
  if (user) {
    const { data } = await supabase
      .from("profiles")
      .select("role, display_name")
      .eq("id", user.id)
      .single();
    profile = data;
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/80 backdrop-blur-sm">
      <div className="container flex h-16 items-center justify-between">
        <Link
          href="/"
          className="text-xl font-bold tracking-tight text-foreground"
        >
          BrandBridge
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link
            href="/listings"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Browse
          </Link>
          {!user && (
            <Link
              href="/#how-it-works"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              How it works
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {user && profile ? (
            <>
              <Link
                href={DASHBOARD_PATH[profile.role as UserRole]}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Dashboard
              </Link>
              <form action={logout}>
                <Button variant="outline" size="sm" type="submit">
                  Sign out
                </Button>
              </form>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Sign in</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/register">Get started</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
