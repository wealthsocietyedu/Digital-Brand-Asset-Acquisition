import { Badge } from "@/components/ui/badge";
import type { ListingStatus } from "@/types/database";
import type { BadgeProps } from "@/components/ui/badge";

const STATUS_CONFIG: Record<
  ListingStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  draft: { label: "Draft", variant: "secondary" },
  pending_review: { label: "In Review", variant: "warning" },
  active: { label: "Active", variant: "success" },
  sold: { label: "Sold", variant: "outline" },
  rejected: { label: "Rejected", variant: "destructive" },
  archived: { label: "Archived", variant: "secondary" },
};

interface ListingStatusBadgeProps {
  status: ListingStatus;
}

export function ListingStatusBadge({ status }: ListingStatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? { label: status, variant: "secondary" as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
