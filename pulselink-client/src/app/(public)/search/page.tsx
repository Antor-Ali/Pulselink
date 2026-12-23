"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Droplet, MapPin, Search, Users } from "lucide-react";

import { Avatar } from "@/components/ui/Avatar";
import { searchDonors } from "@/services/user.service";
import { bloodGroups, districts, upazilas } from "@/data/bd-locations";
import type { PublicDonor } from "@/types/user";

type SearchFilters = { bloodGroup: string; district: string; upazila: string };

const EMPTY_FILTERS: SearchFilters = { bloodGroup: "", district: "", upazila: "" };

const fieldClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60";

export default function SearchPage() {
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);
  const [donors, setDonors] = useState<PublicDonor[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchedFilters, setSearchedFilters] = useState<SearchFilters>(EMPTY_FILTERS);

  const districtOptions = useMemo(
    () => districts.map((d) => d.name).sort((a, b) => a.localeCompare(b)),
    [],
  );

  const upazilaOptions = useMemo(() => {
    const district = districts.find((item) => item.name === filters.district);
    if (!district) return [];
    return upazilas
      .filter((item) => item.districtId === district.id)
      .map((item) => item.name)
      .sort((a, b) => a.localeCompare(b));
  }, [filters.district]);

  const updateFilter = (key: keyof SearchFilters, value: string) => {
    setFilters((current) => {
      if (key === "district") {
        return { ...current, district: value, upazila: "" };
      }
      return { ...current, [key]: value };
    });
    // Results should only appear after an explicit Search, so edits reset them.
    setHasSearched(false);
    setDonors([]);
  };

  const handleSearch = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitted = { ...filters };
    setLoading(true);
    try {
      const res = await searchDonors({
        bloodGroup: submitted.bloodGroup || undefined,
        district: submitted.district || undefined,
        upazila: submitted.upazila || undefined,
      });
      setDonors(res.data.donors);
      setSearchedFilters(submitted);
      setHasSearched(true);
    } catch (err) {
      setDonors([]);
      setSearchedFilters(submitted);
      setHasSearched(true);
      toast.error(err instanceof Error ? err.message : "Search failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const hasActiveFilters = Boolean(
    searchedFilters.bloodGroup || searchedFilters.district || searchedFilters.upazila,
  );

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Find donors</p>
            <h1 className="font-heading text-3xl font-bold text-foreground sm:text-4xl">Search donors</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Filter active donors by blood group, district, and upazila.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 self-start rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-secondary sm:self-auto"
          >
            <ArrowLeft className="h-4 w-4" /> Back home
          </Link>
        </div>

        <form
          onSubmit={handleSearch}
          className="mb-8 rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="search-bloodGroup" className="mb-2 block text-sm font-medium text-foreground">
                Blood group
              </label>
              <select
                id="search-bloodGroup"
                value={filters.bloodGroup}
                onChange={(event) => updateFilter("bloodGroup", event.target.value)}
                className={fieldClass}
              >
                <option value="">Any blood group</option>
                {bloodGroups.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="search-district" className="mb-2 block text-sm font-medium text-foreground">
                District
              </label>
              <select
                id="search-district"
                value={filters.district}
                onChange={(event) => updateFilter("district", event.target.value)}
                className={fieldClass}
              >
                <option value="">Any district</option>
                {districtOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="search-upazila" className="mb-2 block text-sm font-medium text-foreground">
                Upazila
              </label>
              <select
                id="search-upazila"
                value={filters.upazila}
                onChange={(event) => updateFilter("upazila", event.target.value)}
                disabled={!filters.district}
                className={fieldClass}
              >
                <option value="">{filters.district ? "Any upazila" : "Select district first"}</option>
                {upazilaOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-70"
              >
                <Search className="h-4 w-4" />
                {loading ? "Searching..." : "Search"}
              </button>
            </div>
          </div>
        </form>

        {!hasSearched ? (
          <div className="rounded-3xl border border-dashed border-border bg-white p-12 text-center shadow-sm sm:p-16">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-primary">
              <Search className="h-6 w-6" />
            </span>
            <h2 className="mt-4 font-heading text-xl font-bold text-foreground">Find donors near you</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Choose a blood group, district, or upazila, then press Search to see matching active donors.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-primary">
                <Users className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-semibold text-foreground">
                {donors.length} {donors.length === 1 ? "donor" : "donors"} found
              </h2>
              <span className="ml-auto text-xs text-muted-foreground">
                {hasActiveFilters ? "Filtered results" : "All active donors"}
              </span>
            </div>

            {donors.length === 0 ? (
              <div className="rounded-3xl border border-border bg-white p-12 text-center shadow-sm sm:p-16">
                <p className="font-heading text-lg font-bold text-foreground">No donors match your filters</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Try a different blood group or location, then press Search again.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {donors.map((donor) => (
                  <article
                    key={donor.id}
                    className="flex h-full flex-col rounded-3xl border border-border bg-white p-5 shadow-sm transition hover:shadow-md"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar src={donor.image} name={donor.name} size="md" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">{donor.name || "PulseLink donor"}</p>
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Active donor
                        </span>
                      </div>
                    </div>

                    <dl className="mt-5 space-y-3 text-sm text-muted-foreground">
                      <div className="flex items-start gap-2">
                        <dt className="sr-only">Blood group</dt>
                        <Droplet className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <dd className="font-semibold text-foreground">{donor.bloodGroup ?? "Not provided"}</dd>
                      </div>
                      <div className="flex items-start gap-2">
                        <dt className="sr-only">Location</dt>
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <dd>
                          {[donor.upazila, donor.district].filter(Boolean).join(", ") || "Location not provided"}
                        </dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
