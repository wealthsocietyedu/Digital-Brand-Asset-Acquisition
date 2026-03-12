import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ListingCard } from "@/components/listings/listing-card";
import { createClient } from "@/lib/supabase/server";
import { ArrowRight, ShieldCheck, Zap, Users, TrendingUp } from "lucide-react";

const ASSET_TYPES = [
  { label: "Instagram Pages", emoji: "📸" },
  { label: "TikTok Brands", emoji: "🎵" },
  { label: "YouTube Channels", emoji: "▶️" },
  { label: "Newsletters", emoji: "✉️" },
  { label: "Content Libraries", emoji: "📚" },
  { label: "Media Businesses", emoji: "🏢" },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Browse verified listings",
    description:
      "Explore curated creator brands and digital assets. Every listing is reviewed by our team before going live.",
  },
  {
    step: "02",
    title: "Make an offer",
    description:
      "Submit an offer directly to the seller. Message them, ask questions, and negotiate with confidence.",
  },
  {
    step: "03",
    title: "Complete the transfer",
    description:
      "Use our structured transfer checklist to hand off every asset safely. We track every step.",
  },
];

const TRUST_SIGNALS = [
  {
    icon: ShieldCheck,
    title: "Admin-reviewed listings",
    description: "Every listing is reviewed before going live.",
  },
  {
    icon: Zap,
    title: "Structured transfers",
    description: "Guided checklists for every asset handoff.",
  },
  {
    icon: Users,
    title: "Direct messaging",
    description: "Communicate directly with buyers and sellers.",
  },
  {
    icon: TrendingUp,
    title: "Proof of ownership",
    description: "Sellers upload verification before listing.",
  },
];

export default async function HomePage() {
  const supabase = await createClient();
  const { data: featuredListings } = await supabase
    .from("listings")
    .select("id, title, category, asking_price, currency, metrics, status")
    .eq("status", "active")
    .eq("featured", true)
    .order("created_at", { ascending: false })
    .limit(6);

  const { data: recentListings } = await supabase
    .from("listings")
    .select("id, title, category, asking_price, currency, metrics, status")
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(6);

  const listings = featuredListings?.length
    ? featuredListings
    : recentListings ?? [];

  return (
    <div>
      {/* Hero */}
      <section className="relative border-b border-border bg-background py-24 md:py-32">
        <div className="container text-center">
          <Badge variant="secondary" className="mb-6">
            The marketplace for digital brand acquisitions
          </Badge>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-foreground sm:text-5xl md:text-6xl">
            Buy and sell creator brands with confidence
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            BrandBridge is the premium marketplace for Instagram theme pages,
            TikTok brands, newsletters, YouTube channels, and digital media
            businesses. Structured, trusted, and built for real transactions.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Button size="lg" asChild>
              <Link href="/listings">
                Browse listings <ArrowRight className="ml-2 size-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/register?role=seller">List your brand</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Asset type pills */}
      <section className="border-b border-border bg-secondary/30 py-8">
        <div className="container">
          <div className="flex flex-wrap items-center justify-center gap-3">
            {ASSET_TYPES.map((type) => (
              <Link
                key={type.label}
                href={`/listings?category=${type.label.toLowerCase().replace(/ /g, "_")}`}
                className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
              >
                <span>{type.emoji}</span>
                {type.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured listings */}
      {listings.length > 0 && (
        <section className="py-16">
          <div className="container">
            <div className="mb-8 flex items-center justify-between">
              <h2 className="text-2xl font-bold">
                {featuredListings?.length ? "Featured listings" : "Recent listings"}
              </h2>
              <Button variant="ghost" asChild>
                <Link href="/listings">
                  View all <ArrowRight className="ml-1 size-4" />
                </Link>
              </Button>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* How it works */}
      <section id="how-it-works" className="border-t border-border bg-secondary/20 py-20">
        <div className="container">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold">How BrandBridge works</h2>
            <p className="mt-3 text-muted-foreground">
              A structured process for trusted digital asset transactions.
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {HOW_IT_WORKS.map((step) => (
              <div key={step.step} className="relative">
                <span className="text-5xl font-bold text-primary/20">
                  {step.step}
                </span>
                <h3 className="mt-2 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust signals */}
      <section className="py-20">
        <div className="container">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold">Built for trust</h2>
            <p className="mt-3 text-muted-foreground">
              Every feature is designed to make transactions safer and more transparent.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TRUST_SIGNALS.map((signal) => (
              <Card key={signal.title}>
                <CardContent className="p-6">
                  <signal.icon className="mb-3 size-6 text-primary" />
                  <h3 className="font-semibold">{signal.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {signal.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border bg-secondary/20 py-20">
        <div className="container text-center">
          <h2 className="text-3xl font-bold">
            Ready to buy or sell a creator brand?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Join BrandBridge and access the most trustworthy marketplace for
            digital brand acquisitions.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Button size="lg" asChild>
              <Link href="/register">Create free account</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/listings">Browse listings</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
