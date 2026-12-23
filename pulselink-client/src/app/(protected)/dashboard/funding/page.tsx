"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, HeartHandshake, Wallet, X } from "lucide-react";

import { createFunding, listFundings, type Funding } from "@/services/funding.service";

const QUICK_AMOUNTS = [100, 500, 1000, 2000];

const formatMoney = (value: number) =>
  `৳${Number(value || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

const formatFundingDate = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

export default function FundingPage() {
  const [fundings, setFundings] = useState<Funding[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await listFundings();
      setFundings(res.data.fundings ?? []);
      setTotal(Number(res.data.total ?? 0));
      setLoadError(null);
    } catch (err) {
      const code = (err as Error & { status?: number }).status;
      const message = err instanceof Error ? err.message : "Failed to load funding.";
      setLoadError(message);
      if (code !== 401) toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const params = new URLSearchParams(window.location.search);
      const payment = params.get("payment");
      if (payment === "success") {
        toast.success("Thank you! Your funding payment was successful.");
      } else if (payment === "failed") {
        toast.error("Your payment could not be completed. No funds were recorded.");
      } else if (payment === "canceled") {
        toast.message("Payment was canceled. No funds were recorded.");
      }
      if (payment) {
        window.history.replaceState({}, "", "/dashboard/funding");
      }
      try {
        const res = await listFundings();
        if (!active) return;
        setFundings(res.data.fundings ?? []);
        setTotal(Number(res.data.total ?? 0));
        setLoadError(null);
      } catch (err) {
        if (!active) return;
        const code = (err as Error & { status?: number }).status;
        const message = err instanceof Error ? err.message : "Failed to load funding.";
        setLoadError(message);
        if (code !== 401) toast.error(message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !creating) {
        setModalOpen(false);
        setFormError(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen, creating]);

  const openModal = () => {
    setAmount("");
    setFormError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (creating) return;
    setModalOpen(false);
    setFormError(null);
  };

  const handleGiveFund = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 1) {
      setFormError("Enter a valid amount of at least 1 BDT.");
      return;
    }
    if (value > 1_000_000) {
      setFormError("Amount cannot exceed 1,000,000 BDT.");
      return;
    }

    setCreating(true);
    setFormError(null);
    try {
      const res = await createFunding(value);
      const data = res.data;
      if (data.checkoutUrl) {
        toast.message("Redirecting you to the secure SSLcommerz checkout...");
        window.location.assign(data.checkoutUrl);
        return;
      }
      toast.success("Thank you! Your funding contribution has been recorded.");
      setModalOpen(false);
      setAmount("");
      await load();
    } catch (err) {
      const code = (err as Error & { status?: number }).status;
      if (code === 401) {
        toast.error("Your session expired. Please log in again.");
        return;
      }
      const message = err instanceof Error ? err.message : "Funding failed. Please try again.";
      setFormError(message);
      toast.error(message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Support PulseLink</p>
            <h1 className="font-heading text-3xl font-bold text-foreground sm:text-4xl">Funding</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Contributions help PulseLink keep blood donation requests, donor matching, and community support running.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-secondary"
            >
              <ArrowLeft className="h-4 w-4" /> Dashboard
            </Link>
            <button
              type="button"
              onClick={openModal}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-accent"
            >
              <HeartHandshake className="h-4 w-4" /> Give Fund
            </button>
          </div>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-4 rounded-3xl border border-border bg-white p-6 shadow-sm">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
              <Wallet className="h-6 w-6" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Total funds received</p>
              <p className="mt-1 font-heading text-3xl font-bold text-foreground">{formatMoney(total)}</p>
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-3xl border border-border bg-white p-6 shadow-sm">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
              <HeartHandshake className="h-6 w-6" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Contributions</p>
              <p className="mt-1 font-heading text-3xl font-bold text-foreground">{fundings.length}</p>
            </div>
          </div>
        </div>

        <section className="rounded-3xl border border-border bg-white shadow-sm">
          <div className="flex flex-col gap-1 border-b border-border px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-heading text-xl font-bold text-foreground">Funding history</h2>
              <p className="text-sm text-muted-foreground">Every verified contribution from the PulseLink community.</p>
            </div>
            <span className="text-xs font-medium text-muted-foreground">{fundings.length} entries</span>
          </div>

          {loading ? (
            <div className="px-6 py-12 text-center text-sm text-muted-foreground">Loading funding history...</div>
          ) : loadError ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm text-rose-600">{loadError}</p>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  void load();
                }}
                className="mt-4 rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary"
              >
                Try again
              </button>
            </div>
          ) : fundings.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="font-heading text-lg font-bold text-foreground">No contributions yet</p>
              <p className="mt-1 text-sm text-muted-foreground">Be the first supporter to give fund to PulseLink.</p>
              <button
                type="button"
                onClick={openModal}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent"
              >
                <HeartHandshake className="h-4 w-4" /> Give Fund
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-6 py-4">Supporter name</th>
                    <th className="px-6 py-4">Amount</th>
                    <th className="px-6 py-4">Funding date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {fundings.map((funding) => (
                    <tr key={funding.id} className="transition hover:bg-muted/30">
                      <td className="px-6 py-4 font-medium text-foreground">{funding.userName}</td>
                      <td className="whitespace-nowrap px-6 py-4 font-semibold text-primary">
                        {formatMoney(funding.amount)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-muted-foreground">
                        {formatFundingDate(funding.paidAt || funding.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="give-fund-title"
            className="w-full max-w-md rounded-3xl border border-border bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary">
                  <HeartHandshake className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="give-fund-title" className="font-heading text-xl font-bold text-foreground">
                    Give Fund
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Choose an amount to support PulseLink&apos;s community work.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={creating}
                aria-label="Close Give Fund dialog"
                className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-secondary hover:text-primary disabled:opacity-60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleGiveFund} className="mt-5 space-y-4" noValidate>
              <div>
                <label htmlFor="fund-amount" className="mb-1.5 block text-sm font-medium text-foreground">
                  Amount (BDT)
                </label>
                <input
                  id="fund-amount"
                  type="number"
                  min="1"
                  max="1000000"
                  step="1"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  disabled={creating}
                  placeholder="e.g. 500"
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2 disabled:opacity-70"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {QUICK_AMOUNTS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setAmount(String(value))}
                    disabled={creating}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                      Number(amount) === value
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-background text-foreground hover:border-primary/40 hover:text-primary"
                    }`}
                  >
                    {formatMoney(value)}
                  </button>
                ))}
              </div>

              {formError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                  {formError}
                </p>
              )}

              <p className="rounded-xl border border-border bg-background px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                Payments are processed securely by SSLcommerz. You will be redirected to the payment page and returned
                here after your contribution is verified.
              </p>

              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={creating}
                  className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-foreground transition hover:bg-secondary disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {creating ? "Processing..." : "Proceed to payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
