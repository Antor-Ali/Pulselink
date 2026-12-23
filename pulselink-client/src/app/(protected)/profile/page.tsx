import { redirect } from "next/navigation";

// Legacy route kept for old links/bookmarks; the canonical profile page is /dashboard/profile.
export default function LegacyProfilePage() {
  redirect("/dashboard/profile");
}
