"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api-client";
import { signOut } from "@/lib/auth-client";
import { bloodGroups, districts, upazilas } from "@/data/bd-locations";

type UserProfile = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  bloodGroup?: string | null;
  district?: string | null;
  upazila?: string | null;
  role: "donor" | "volunteer" | "admin";
  status: "active" | "blocked";
};

const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80, "Name is too long."),
  bloodGroup: z.enum(bloodGroups, { message: "Select a valid blood group." }),
  district: z.string().trim().min(1, "Select a district."),
  upazila: z.string().trim().min(1, "Select an upazila."),
}).refine((data) => districts.some((d) => d.name === data.district), {
  message: "Select a valid district.",
  path: ["district"],
}).refine((data) => {
  const district = districts.find((d) => d.name === data.district);
  if (!district) return false;
  return upazilas.some((u) => u.districtId === district.id && u.name === data.upazila);
}, { message: "Select a valid upazila for the chosen district.", path: ["upazila"] });

type ProfileValues = z.infer<typeof profileSchema>;

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, reset, control, setValue, formState: { errors } } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", bloodGroup: "A+", district: "", upazila: "" },
  });

  const selectedDistrict = useWatch({ control, name: "district" });
  const districtOptions = useMemo(() => districts.map((d) => d.name).sort((a, b) => a.localeCompare(b)), []);
  const upazilaOptions = useMemo(() => {
    const district = districts.find((d) => d.name === selectedDistrict);
    if (!district) return [];
    return upazilas.filter((u) => u.districtId === district.id).map((u) => u.name).sort((a, b) => a.localeCompare(b));
  }, [selectedDistrict]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await apiFetch<{ data: { user: UserProfile } }>("/api/users/me", { method: "GET" });
        if (!mounted) return;
        const user = res.data.user;
        setProfile(user);
        reset({
          name: user.name || "",
          bloodGroup: (user.bloodGroup as ProfileValues["bloodGroup"]) || "A+",
          district: user.district || "",
          upazila: user.upazila || "",
        });
      } catch (err) {
        const status = (err as Error & { status?: number }).status;
        if (status === 401) {
          toast.error("Your session expired. Please log in again.");
          router.replace("/login");
          return;
        }
        setError(err instanceof Error ? err.message : "Failed to load profile.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [reset, router]);

  const onSave = async (values: ProfileValues) => {
    setSaving(true);
    try {
      const res = await apiFetch<{ data: { user: UserProfile } }>("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      setProfile(res.data.user);
      setEditing(false);
      toast.success("Profile updated successfully.");
    } catch (err) {
      const status = (err as Error & { status?: number }).status;
      if (status === 401) {
        toast.error("Your session expired. Please log in again.");
        router.replace("/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  const onAvatarChange = async (file: File | null) => {
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Please select a JPG, PNG, WEBP, or GIF image.");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error("Image must be 5 MB or smaller.");
      return;
    }
    const preview = URL.createObjectURL(file);
    setAvatarPreview(preview);
    setAvatarUploading(true);
    try {
      const form = new FormData();
      form.append("avatar", file);
      const res = await apiFetch<{ data: { user: UserProfile; imageUrl: string } }>("/api/users/me/avatar", {
        method: "POST",
        body: form,
      });
      setProfile(res.data.user);
      toast.success("Profile photo updated.");
    } catch (err) {
      const status = (err as Error & { status?: number }).status;
      if (status === 401) {
        toast.error("Your session expired. Please log in again.");
        router.replace("/login");
        return;
      }
      toast.error(err instanceof Error ? err.message : "Avatar upload failed.");
      setAvatarPreview(null);
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    router.push("/login");
    router.refresh();
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-3xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">Loading your profile...</div>
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-3xl rounded-3xl border border-red-200 bg-red-50 p-8 text-sm text-red-700">{error || "Profile could not be loaded."}</div>
      </main>
    );
  }

  const avatarSrc = avatarPreview || profile.image || "";

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">My account</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">Profile</h1>
          </div>
          <button onClick={handleLogout} className="rounded-xl border border-border bg-white px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary">Log out</button>
        </div>

        <div className="rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <div className="flex flex-col items-center gap-3">
              <div className="h-24 w-24 overflow-hidden rounded-full border border-border bg-secondary">
                {avatarSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarSrc} alt="Profile avatar" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-primary">{(profile.name || "U").charAt(0).toUpperCase()}</div>
                )}
              </div>
              <label className="inline-flex cursor-pointer items-center rounded-xl border border-border px-3 py-2 text-xs font-semibold text-foreground hover:bg-secondary">
                {avatarUploading ? "Uploading..." : "Change photo"}
                <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" disabled={avatarUploading} onChange={(e) => onAvatarChange(e.target.files?.[0] ?? null)} />
              </label>
              <p className="text-center text-xs text-muted-foreground">JPG, PNG, WEBP or GIF. Max 5 MB.</p>
            </div>

            <div className="flex-1">
              {!editing ? (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Full name</p>
                    <p className="mt-1 text-base text-foreground">{profile.name || "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Email</p>
                    <p className="mt-1 text-base text-foreground">{profile.email}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Email cannot be changed.</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Blood group</p>
                      <p className="mt-1 text-base font-semibold text-primary">{profile.bloodGroup || "—"}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">District</p>
                      <p className="mt-1 text-base text-foreground">{profile.district || "—"}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Upazila</p>
                      <p className="mt-1 text-base text-foreground">{profile.upazila || "—"}</p>
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Role</p>
                      <p className="mt-1 text-sm capitalize text-foreground">{profile.role}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Status</p>
                      <p className="mt-1 text-sm capitalize text-foreground">{profile.status}</p>
                    </div>
                  </div>
                  <button onClick={() => setEditing(true)} className="mt-2 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent">Edit profile</button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSave)} className="space-y-4" noValidate>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-foreground" htmlFor="name">Full name</label>
                    <input id="name" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" {...register("name")} />
                    {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-foreground">Email (read-only)</label>
                    <input value={profile.email} disabled className="w-full rounded-xl border border-border bg-muted px-4 py-3 text-sm text-muted-foreground" />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-foreground" htmlFor="bloodGroup">Blood group</label>
                      <select id="bloodGroup" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" {...register("bloodGroup")}>
                        {bloodGroups.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                      </select>
                      {errors.bloodGroup && <p className="mt-1 text-sm text-red-600">{errors.bloodGroup.message}</p>}
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-foreground" htmlFor="district">District</label>
                      <select id="district" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" {...register("district", { onChange: () => setValue("upazila", "") })}>
                        <option value="">Select district</option>
                        {districtOptions.map((name) => <option key={name} value={name}>{name}</option>)}
                      </select>
                      {errors.district && <p className="mt-1 text-sm text-red-600">{errors.district.message}</p>}
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-foreground" htmlFor="upazila">Upazila</label>
                      <select id="upazila" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" disabled={!selectedDistrict} {...register("upazila")}>
                        <option value="">{selectedDistrict ? "Select upazila" : "Select district first"}</option>
                        {upazilaOptions.map((name) => <option key={name} value={name}>{name}</option>)}
                      </select>
                      {errors.upazila && <p className="mt-1 text-sm text-red-600">{errors.upazila.message}</p>}
                    </div>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button type="submit" disabled={saving} className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent disabled:opacity-70">{saving ? "Saving..." : "Save changes"}</button>
                    <button type="button" onClick={() => { reset({ name: profile.name, bloodGroup: (profile.bloodGroup as ProfileValues["bloodGroup"]) || "A+", district: profile.district || "", upazila: profile.upazila || "" }); setEditing(false); }} className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-secondary">Cancel</button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
