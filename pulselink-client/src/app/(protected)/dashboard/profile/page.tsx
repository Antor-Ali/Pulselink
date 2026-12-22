"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";

import { useCurrentUser } from "@/lib/use-current-user";
import { updateProfile, uploadAvatar, getProfile } from "@/services/user.service";
import type { UserProfile } from "@/types/user";
import { bloodGroups, districts, upazilas, isValidLocation } from "@/data/bd-locations";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80, "Name is too long."),
  bloodGroup: z.enum(bloodGroups),
  district: z.string().trim().min(1, "District is required."),
  upazila: z.string().trim().min(1, "Upazila is required."),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

function formatDate(value: string | undefined) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  } catch {
    return "—";
  }
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading, refresh, blocked } = useCurrentUser();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? "",
      bloodGroup: (user?.bloodGroup ?? "A+") as any,
      district: user?.district ?? "",
      upazila: user?.upazila ?? "",
    },
  });

  useEffect(() => {
    if (user) {
      form.reset({
        name: user.name,
        bloodGroup: (user.bloodGroup ?? "A+") as any,
        district: user.district ?? "",
        upazila: user.upazila ?? "",
      });
    }
  }, [user, form]);

  const selectedDistrict = form.watch("district");
  const upazilaOptions = getUpazilasOptions(selectedDistrict);

  const handleSubmit = async (values: ProfileFormValues) => {
    if (!user) return;
    setSaving(true);
    try {
      await updateProfile({
        name: values.name,
        bloodGroup: values.bloodGroup,
        district: values.district,
        upazila: values.upazila,
      });
      toast.success("Profile updated successfully.");
      await refresh();
      setEditMode(false);
    } catch (err) {
      const status = (err as Error & { status?: number }).status;
      if (status === 401) {
        toast.error("Session expired. Please log in again.");
        router.replace("/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be 5 MB or smaller.");
      return;
    }
    setAvatarPreview(URL.createObjectURL(file));
    setUploading(true);
    uploadAvatar(file)
      .then(() => {
        toast.success("Avatar uploaded successfully.");
        return refresh();
      })
      .catch((err) => {
        const status = (err as Error & { status?: number }).status;
        toast.error(status === 401 ? "Session expired. Please log in again." : (err instanceof Error ? err.message : "Avatar upload failed."));
        if (status === 401) router.replace("/login");
      })
      .finally(() => {
        setUploading(false);
        setAvatarPreview(null);
        e.target.value = "";
      });
  };

  if (blocked) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
        <div className="rounded-3xl border border-border bg-white p-10 shadow-sm">
          <p className="text-lg font-semibold text-foreground">Your account is blocked</p>
          <p className="mt-2 text-sm text-muted-foreground">Please contact support to regain access to PulseLink.</p>
          <Link href="/" className="mt-6 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent">
            Go home
          </Link>
        </div>
      </div>
    );
  }

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="rounded-2xl border border-border bg-white px-6 py-4 text-sm text-muted-foreground shadow-sm">
          Loading your profile…
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Profile</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">My profile</h1>
            <p className="mt-2 text-sm text-muted-foreground">Manage your account details and preferences.</p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex items-center rounded-xl border border-border bg-white px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary transition"
          >
            ← Back to dashboard
          </Link>
        </div>

        {/* Profile card */}
        <div className="rounded-3xl border border-border bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-start gap-6">
            <div className="flex flex-col items-center gap-4">
              <div className="relative">
                <img
                  src={user.image || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=9F1239&color=fff`}
                  alt="Avatar"
                  className="h-24 w-24 rounded-full border-4 border-white bg-secondary object-cover shadow-lg"
                />
                {avatarPreview && (
                  <img
                    src={avatarPreview}
                    alt="Avatar preview"
                    className="absolute inset-0 h-24 w-24 rounded-full border-4 border-white bg-secondary object-cover opacity-80 animate-pulse"
                  />
                )}
                <label className="absolute right-0 bottom-0 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white shadow-lg cursor-pointer hover:bg-accent transition">
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={handleAvatarChange}
                    disabled={uploading}
                  />
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3A1 1 0 006.586 5.586L10 9.586l3.414-3.414a1 1 0 00-1.414-1.414L10 7.414 9.293 6.707a1 1 0 00-1.414 1.414L10 7.414l.707.707a1 1 0 001.414-1.414L10 7.414V4a6 6 0 00-6-6z" />
                  </svg>
                </label>
              </div>
              {uploading && <span className="text-xs text-muted-foreground animate-pulse">Uploading…</span>}
              <button
                onClick={() => setEditMode(!editMode)}
                className={`mt-4 inline-flex rounded-xl px-5 py-2.5 text-sm font-semibold transition ${
                  editMode ? "bg-red-50 text-red-700 border border-red-200" : "bg-primary text-white hover:bg-accent"
                }`}
              >
                {editMode ? "Cancel" : "Edit profile"}
              </button>
            </div>

            <div className="flex-1 space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <InfoRow label="Full name" value={user.name} />
                <InfoRow label="Email" value={user.email} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <InfoRow label="Role" value={user.role.charAt(0).toUpperCase() + user.role.slice(1)} />
                <InfoRow label="Status" value={user.status.charAt(0).toUpperCase() + user.status.slice(1)} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <InfoRow label="Blood group" value={user.bloodGroup ?? "Not set"} />
                <InfoRow label="Email verified" value={user.emailVerified ? "Yes" : "No"} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <InfoRow label="District" value={user.district ?? "Not set"} />
                <InfoRow label="Upazila" value={user.upazila ?? "Not set"} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <InfoRow label="Member since" value={formatDate(user.createdAt)} />
                <InfoRow label="Last updated" value={formatDate(user.updatedAt)} />
              </div>
            </div>
          </div>
        </div>

        {/* Edit form */}
        {editMode && (
          <div className="mt-8 rounded-3xl border border-border bg-white p-6 sm:p-8 shadow-sm">
            <h2 className="mb-6 font-heading text-xl font-bold text-foreground">Edit profile</h2>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5" noValidate>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">Full name</label>
                  <input
                    id="name"
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2"
                    {...form.register("name")}
                  />
                  {form.formState.errors.name && (
                    <p className="mt-1 text-sm text-red-600">{form.formState.errors.name.message}</p>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">Blood group</label>
                  <select
                    id="bloodGroup"
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2"
                    {...form.register("bloodGroup")}
                  >
                    {bloodGroups.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                  {form.formState.errors.bloodGroup && (
                    <p className="mt-1 text-sm text-red-600">{form.formState.errors.bloodGroup.message}</p>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">District</label>
                  <select
                    id="district"
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2"
                    {...form.register("district", { onChange: () => form.setValue("upazila", "") })}
                  >
                    <option value="">Select district</option>
                    {districts.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  {form.formState.errors.district && (
                    <p className="mt-1 text-sm text-red-600">{form.formState.errors.district.message}</p>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-foreground">Upazila</label>
                  <select
                    id="upazila"
                    disabled={!selectedDistrict}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2 disabled:opacity-70"
                    {...form.register("upazila")}
                  >
                    <option value="">{selectedDistrict ? "Select upazila" : "Select district first"}</option>
                    {upazilaOptions.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                  {form.formState.errors.upazila && (
                    <p className="mt-1 text-sm text-red-600">{form.formState.errors.upazila.message}</p>
                  )}
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {saving ? "Saving…" : "Save changes"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditMode(false)}
                  className="rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-foreground hover:bg-secondary transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}

function getUpazilasOptions(districtName: string) {
  if (!districtName) return [];
  const district = districts.find((d) => d.name === districtName);
  if (!district) return [];
  return upazilas.filter((u) => u.districtId === district.id).map((u) => u.name).sort((a, b) => a.localeCompare(b));
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-secondary/40 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}
