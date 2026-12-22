"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { searchDonors } from "@/services/user.service";
import { bloodGroups, districts, upazilas } from "@/data/bd-locations";
import type { PublicDonor } from "@/types/user";
import { toast } from "sonner";
import { Search, MapPin, Droplet, Users } from "lucide-react";

export default function SearchPage() {
  const [filters, setFilters] = useState({ bloodGroup: "", district: "", upazila: "" });
  const [donors, setDonors] = useState<PublicDonor[]>([]);
  const [loading, setLoading] = useState(false);

  const districtOptions = useMemo(() => districts.map((d) => d.name).sort((a, b) => a.localeCompare(b)), []);
  const upazilaOptions = useMemo(() => {
    const d = districts.find((x) => x.name === filters.district);
    if (!d) return [];
    return upazilas.filter((u) => u.districtId === d.id).map((u) => u.name).sort((a, b) => a.localeCompare(b));
  }, [filters.district]);

  const search = async () => {
    setLoading(true);
    try {
      const res = await searchDonors({
        bloodGroup: filters.bloodGroup || undefined,
        district: filters.district || undefined,
        upazila: filters.upazila || undefined,
      });
      setDonors(res.data.donors);
    } catch {
      toast.error("Search failed.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(search, 300);
    return () => clearTimeout(t);
  }, [filters]);

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Find donors</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">Search donors</h1>
          </div>
          <Link href="/" className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-secondary transition">
            Back home
          </Link>
        </div>

        <div className="rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8 mb-8">
          <div className="grid gap-4 sm:grid-cols-4 items-end">
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Blood group</label>
              <select
                value={filters.bloodGroup}
                onChange={(e) => setFilters({ ...filters, bloodGroup: e.target.value })}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2"
              >
                <option value="">Any</option>
                {bloodGroups.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">District</label>
              <select
                value={filters.district}
                onChange={(e) => setFilters({ ...filters, district: e.target.value, upazila: "" })}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2"
              >
                <option value="">Any</option>
                {districtOptions.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Upazila</label>
              <select
                value={filters.upazila}
                onChange={(e) => setFilters({ ...filters, upazila: e.target.value })}
                disabled={!filters.district}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2"
              >
                <option value="">Any</option>
                {upazilaOptions.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </div>
            <div className="flex h-[138px] items-end">
              <button onClick={search} className="rounded-xl bg-primary w-full py-3 text-sm font-semibold text-white hover:bg-accent transition">
                <Search className="h-4 w-4 mr-2" /> Search
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-primary">
            <Users className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-semibold text-foreground">{donors.length} donors</h2>
          <span className="ml-auto text-xs text-muted-foreground">{filters.bloodGroup || filters.district || filters.upazila ? "Filtered results" : "All active donors"}</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {donors.map((donor) => (
            <div key={donor.id} className="rounded-3xl border border-border bg-white p-5 shadow-sm hover:shadow-md transition">
              <div className="flex items-center gap-3 mb-3">
                <Avatar src={donor.image} name={donor.name} size="md" />
                <div>
                  <p className="text-sm font-medium text-foreground">{donor.name}</p>
                  <p className="text-xs text-muted-foreground">{donor.role.charAt(0).toUpperCase() + donor.role.slice(1)}</p>
                </div>
              </div>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>
                  <MapPin className="h-4 w-4 inline mr-1.5 text-primary" /> {donor.district ?? "—"}, {donor.upazila ?? "—"}
                </p>
                <p>
                  <Droplet className="h-4 w-4 inline mr-1.5 text-primary" /> {donor.bloodGroup ?? "—"}
                </p>
              </div>
              <Link href={`/profile`} className="mt-3 block rounded-xl border border-border px-3 py-2 text-xs text-center text-primary hover:bg-secondary transition text-sm">
                Contact
              </Link>
            </div>
          ))}
          {donors.length === 0 && !loading && (
            <div className="col-span-full rounded-3xl border border-border bg-white p-16 text-center shadow-sm">
              <p className="text-muted-foreground">No donors match your filters.</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
