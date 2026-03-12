/**
 * Supabase database types.
 * These are hand-authored until `supabase gen types typescript` can run
 * against a live project. Keep in sync with supabase/migrations/.
 */

export type UserRole = "buyer" | "seller" | "admin";

export type ListingStatus =
  | "draft"
  | "pending_review"
  | "active"
  | "sold"
  | "rejected"
  | "archived";

export type ListingCategory =
  | "instagram"
  | "tiktok"
  | "youtube"
  | "newsletter"
  | "content_library"
  | "brand_package"
  | "media_business"
  | "other";

export type OfferStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "countered"
  | "withdrawn"
  | "expired";

export type TransactionStatus =
  | "initiated"
  | "in_transfer"
  | "completed"
  | "disputed"
  | "cancelled";

export type DisputeStatus = "open" | "under_review" | "resolved" | "closed";

export type ChecklistItemRole = "buyer" | "seller" | "admin";

// ─── Table row types ────────────────────────────────────────────────────────

export interface Profile {
  id: string; // matches auth.users.id
  role: UserRole;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  website_url: string | null;
  verified: boolean;
  trust_score: number;
  created_at: string;
  updated_at: string;
}

export interface Listing {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  category: ListingCategory;
  asking_price: number; // stored in cents
  currency: string; // ISO 4217, default "USD"
  status: ListingStatus;
  metrics: ListingMetrics | null;
  proof_urls: string[];
  rejection_reason: string | null;
  featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface ListingMetrics {
  followers?: number;
  monthly_revenue?: number;
  monthly_pageviews?: number;
  subscribers?: number;
  average_views?: number;
  engagement_rate?: number;
  age_months?: number;
  niche?: string;
}

export interface Offer {
  id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  amount: number; // cents
  currency: string;
  status: OfferStatus;
  message: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  listing_id: string;
  offer_id: string;
  buyer_id: string;
  seller_id: string;
  amount: number; // cents
  currency: string;
  status: TransactionStatus;
  // Payment fields — populated when Stripe is connected
  stripe_payment_intent_id: string | null;
  stripe_transfer_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface TransferChecklistItem {
  id: string;
  transaction_id: string;
  label: string;
  description: string | null;
  required_role: ChecklistItemRole;
  completed: boolean;
  completed_by: string | null;
  completed_at: string | null;
  sort_order: number;
  created_at: string;
}

export interface Conversation {
  id: string;
  listing_id: string | null;
  buyer_id: string;
  seller_id: string;
  created_at: string;
  last_message_at: string | null;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  read: boolean;
  created_at: string;
}

export interface Favorite {
  id: string;
  user_id: string;
  listing_id: string;
  created_at: string;
}

export interface Dispute {
  id: string;
  transaction_id: string;
  raised_by: string;
  reason: string;
  status: DisputeStatus;
  resolution_notes: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

// ─── Database shape (for Supabase typed client) ─────────────────────────────

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, "created_at" | "updated_at">;
        Update: Partial<Omit<Profile, "id" | "created_at">>;
      };
      listings: {
        Row: Listing;
        Insert: Omit<Listing, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Listing, "id" | "seller_id" | "created_at">>;
      };
      offers: {
        Row: Offer;
        Insert: Omit<Offer, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Offer, "id" | "created_at">>;
      };
      transactions: {
        Row: Transaction;
        Insert: Omit<Transaction, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Transaction, "id" | "created_at">>;
      };
      transfer_checklist_items: {
        Row: TransferChecklistItem;
        Insert: Omit<TransferChecklistItem, "id" | "created_at">;
        Update: Partial<Omit<TransferChecklistItem, "id" | "created_at">>;
      };
      conversations: {
        Row: Conversation;
        Insert: Omit<Conversation, "id" | "created_at">;
        Update: Partial<Omit<Conversation, "id" | "created_at">>;
      };
      messages: {
        Row: Message;
        Insert: Omit<Message, "id" | "created_at">;
        Update: Partial<Omit<Message, "id" | "created_at">>;
      };
      favorites: {
        Row: Favorite;
        Insert: Omit<Favorite, "id" | "created_at">;
        Update: never;
      };
      disputes: {
        Row: Dispute;
        Insert: Omit<Dispute, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Dispute, "id" | "created_at">>;
      };
      audit_logs: {
        Row: AuditLog;
        Insert: Omit<AuditLog, "id" | "created_at">;
        Update: never;
      };
    };
  };
}
