import Link from "next/link";
import { Separator } from "@/components/ui/separator";

export function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="container py-12">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="text-lg font-bold">
              BrandBridge
            </Link>
            <p className="mt-2 text-sm text-muted-foreground">
              The premium marketplace for creator brands and digital audience
              assets.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold">Marketplace</h4>
            <ul className="mt-3 space-y-2">
              <li>
                <Link
                  href="/listings"
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  Browse listings
                </Link>
              </li>
              <li>
                <Link
                  href="/listings?category=newsletter"
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  Newsletters
                </Link>
              </li>
              <li>
                <Link
                  href="/listings?category=instagram"
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  Instagram pages
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold">Company</h4>
            <ul className="mt-3 space-y-2">
              <li>
                <Link
                  href="/#how-it-works"
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  How it works
                </Link>
              </li>
              <li>
                <Link
                  href="/register"
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  Sell your brand
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold">Account</h4>
            <ul className="mt-3 space-y-2">
              <li>
                <Link
                  href="/login"
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  Sign in
                </Link>
              </li>
              <li>
                <Link
                  href="/register"
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  Create account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <Separator className="my-8" />

        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} BrandBridge. All rights reserved.
          </p>
          <p className="text-sm text-muted-foreground">
            Trusted marketplace for digital brand acquisitions.
          </p>
        </div>
      </div>
    </footer>
  );
}
