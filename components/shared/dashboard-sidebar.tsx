import Link from "next/link";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/database";
import {
  LayoutDashboard,
  ListPlus,
  FileText,
  MessageSquare,
  Heart,
  Tag,
  ArrowLeftRight,
  AlertTriangle,
  ScrollText,
  Users,
  LogOut,
} from "lucide-react";
import { logout } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const BUYER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/buyer", icon: LayoutDashboard },
  { label: "Browse listings", href: "/listings", icon: ListPlus },
  { label: "Favorites", href: "/buyer/favorites", icon: Heart },
  { label: "Offers", href: "/buyer/offers", icon: Tag },
  { label: "Messages", href: "/buyer/messages", icon: MessageSquare },
  { label: "Transactions", href: "/buyer/transactions", icon: ArrowLeftRight },
];

const SELLER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/seller", icon: LayoutDashboard },
  { label: "My listings", href: "/seller/listings", icon: FileText },
  { label: "Offers", href: "/seller/offers", icon: Tag },
  { label: "Messages", href: "/seller/messages", icon: MessageSquare },
  { label: "Transactions", href: "/seller/transactions", icon: ArrowLeftRight },
];

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Listings", href: "/admin/listings", icon: FileText },
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Disputes", href: "/admin/disputes", icon: AlertTriangle },
  { label: "Audit logs", href: "/admin/audit-logs", icon: ScrollText },
];

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  buyer: BUYER_NAV,
  seller: SELLER_NAV,
  admin: ADMIN_NAV,
};

interface DashboardSidebarProps {
  role: UserRole;
  currentPath: string;
  displayName: string | null;
}

export function DashboardSidebar({
  role,
  currentPath,
  displayName,
}: DashboardSidebarProps) {
  const navItems = NAV_BY_ROLE[role];

  return (
    <aside className="flex h-full w-64 flex-col border-r border-border bg-card">
      {/* Brand + user */}
      <div className="p-6">
        <Link href="/" className="text-lg font-bold">
          BrandBridge
        </Link>
        <div className="mt-4 flex items-center gap-3">
          <div className="flex size-8 items-center justify-center rounded-full bg-primary/20 text-xs font-semibold text-primary">
            {(displayName ?? "?")[0].toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{displayName ?? "User"}</p>
            <p className="text-xs capitalize text-muted-foreground">{role}</p>
          </div>
        </div>
      </div>

      <Separator />

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto p-3">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive =
              currentPath === item.href ||
              (item.href !== "/buyer" &&
                item.href !== "/seller" &&
                item.href !== "/admin" &&
                currentPath.startsWith(item.href));

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  <item.icon className="size-4 shrink-0" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <Separator />

      {/* Sign out */}
      <div className="p-3">
        <form action={logout}>
          <Button
            type="submit"
            variant="ghost"
            size="sm"
            className="w-full justify-start gap-3 text-muted-foreground"
          >
            <LogOut className="size-4" />
            Sign out
          </Button>
        </form>
      </div>
    </aside>
  );
}
