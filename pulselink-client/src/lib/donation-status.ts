import type { DonationStatus } from "@/types/donation-request";

export function statusLabel(status: DonationStatus) {
  switch (status) {
    case "pending": return "Pending";
    case "inprogress": return "In Progress";
    case "done": return "Done";
    case "canceled": return "Canceled";
  }
}

export function statusBadgeClass(status: DonationStatus) {
  switch (status) {
    case "pending":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "inprogress":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "done":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "canceled":
      return "bg-rose-100 text-rose-800 border-rose-200";
  }
}
