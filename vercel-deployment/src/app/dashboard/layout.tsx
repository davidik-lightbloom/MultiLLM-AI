import { redirect } from "next/navigation";
import { getAuthenticatedUserId } from "@/lib/supabase/serverAuth";

// Redirects unauthenticated visitors to /login server-side, before any
// dashboard client code ships. Previously this was only checked client-side
// (ProtectedRoute), so an unauthenticated visit rendered a blank page and
// threw a hydration error before the redirect ever fired. A deployment with
// no backend has no way to sign in, so every visit lands on /login (which says
// so) -- there is no demo session to wave through.
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const userId = await getAuthenticatedUserId();
  if (!userId) redirect("/login");
  return <>{children}</>;
}
