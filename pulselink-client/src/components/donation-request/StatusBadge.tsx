import { statusBadgeClass, statusLabel } from "@/lib/donation-status";
import type { DonationStatus } from "@/types/donation-request";

export function StatusBadge({ status }: { status: DonationStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${statusBadgeClass(status)}`}>
      {statusLabel(status)}
    </span>
  );
}
