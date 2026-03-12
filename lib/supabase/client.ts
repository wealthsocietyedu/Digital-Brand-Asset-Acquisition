import { createBrowserClient } from "@supabase/ssr";

/**
 * Browser-side Supabase client.
 * Use this in Client Components only.
 * Never import this in Server Components or Server Actions.
 *
 * NOTE: The Database generic is omitted until `supabase gen types typescript`
 * can be run against a live project. Cast query results to types from
 * @/types/database at the call site.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createClient(): ReturnType<typeof createBrowserClient<any>> {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
