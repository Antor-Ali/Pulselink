"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import * as z from "zod";
import { Camera, Pencil, Save, X } from "lucide-react";

import { useCurrentUser } from "@/lib/use-current-user";
import { updateProfile, uploadAvatar } from "@/services/user.service";
import { bloodGroups, districts, upazilas } from "@/data/bd-locations";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const profileSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80, "Name is too long."),
    bloodGroup: z.enum(bloodGroups, { message: "Select a valid blood group." }),
    district: z.string().trim().min(1, "District is required."),
    upazila: z.string().trim().min(1, "Upazila is required."),
  })
  .refine((data) => districts.some((d) => d.name === data.district), {
    message: "Select a valid district.",
    path: ["district"],
  })
  .refine(
    (data) => {
      const district = districts.find((d) => d.name === data.district);
      if (!district) return false;
      return upazilas.some((u) => u.districtId === district.id && u.name === data.upazila);
    },
    { message: "Select a valid upazila for the chosen district.", path: ["upazila"] },
  );

type ProfileFormValues = z.infer<typeof profileSchema>;

function formatDate(value: string | undefined) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  } catch {
    return "—";
  }
}

const fieldClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground";

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading, refresh, blocked } = useCurrentUser();
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", bloodGroup: "A+", district: "", upazila: "" },
  });

  useEffect(() => {
    if (user) {
      form.reset({
        name: user.name,
        bloodGroup: (user.bloodGroup ?? "A+") as ProfileFormValues["bloodGroup"],
        district: user.district ?? "",
        upazila: user.upazila ?? "",
      });
    }
  }, [user, form]);

  const selectedDistrict = useWatch({ control: form.control, name: "district" });
  const upazilaOptions = selectedDistrict
    ? upazilas
        .filter((u) => u.districtId === districts.find((d) => d.name === selectedDistrict)?.id)
        .map((u) => u.name)
        .sort((a, b) => a.localeCompare(b))
    : [];

  const startEditing = () => {
    if (user) {
      form.reset({
        name: user.name,
        bloodGroup: (user.bloodGroup ?? "A+") as ProfileFormValues["bloodGroup"],
        district: user.district ?? "",
        upazila: user.upazila ?? "",
      });
    }
    setEditMode(true);
  };

  const cancelEditing = () => {
    if (user) {
      form.reset({
        name: user.name,
        bloodGroup: (user.bloodGroup ?? "A+") as ProfileFormValues["bloodGroup"],
        district: user.district ?? "",
        upazila: user.upazila ?? "",
      });
    }
    setEditMode(false);
  };

  const handleSubmit = async (values: ProfileFormValues) => {
    if (!user || !editMode) return;
    setSaving(true);
    try {
      const res = await updateProfile(values);
      await refresh();
      form.reset({
        name: res.data.user.name,
        bloodGroup: (res.data.user.bloodGroup ?? "A+") as ProfileFormValues["bloodGroup"],
        district: res.data.user.district ?? "",
        upazila: res.data.user.upazila ?? "",
      });
      setEditMode(false);
      toast.success("Profile updated successfully.");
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
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Please select a JPG, PNG, WEBP, or GIF image.");
      input.value = "";
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error("Image must be 5 MB or smaller.");
      input.value = "";
      return;
    }
    const preview = URL.createObjectURL(file);
    setAvatarPreview(preview);
    setUploading(true);
    uploadAvatar(file)
      .then(async () => {
        toast.success("Avatar uploaded successfully.");
        await refresh();
      })
      .catch((err) => {
        const status = (err as Error & { status?: number }).status;
        toast.error(
          status === 401
            ? "Session expired. Please log in again."
            : err instanceof Error
              ? err.message
              : "Avatar upload failed.",
        );
        if (status === 401) router.replace("/login");
      })
      .finally(() => {
        setUploading(false);
        setAvatarPreview(null);
        URL.revokeObjectURL(preview);
        input.value = "";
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
      <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-4xl rounded-3xl border border-border bg-white p-8 text-sm text-muted-foreground shadow-sm">
          Loading your profile...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#FCE7F3_0%,_#FAFAFA_45%,_#FAFAFA_100%)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Account</p>
            <h1 className="font-heading text-3xl font-bold text-foreground">My profile</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              View your account details. Click Edit profile to make changes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {!editMode ? (
              <button
                type="button"
                onClick={startEditing}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-accent"
              >
                <Pencil className="h-4 w-4" /> Edit profile
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-foreground transition hover:bg-secondary disabled:opacity-60"
                >
                  <X className="h-4 w-4" /> Cancel
                </button>
                <button
                  type="submit"
                  form="profile-form"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save changes"}
                </button>
              </>
            )}
            <Link
              href="/dashboard"
              className="inline-flex items-center rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-secondary"
            >
              Back to dashboard
            </Link>
          </div>
        </div>

        <form
          id="profile-form"
          onSubmit={form.handleSubmit(handleSubmit)}
          className="rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8"
          noValidate
        >
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <div className="flex flex-col items-center gap-3">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- blob preview or remote ImageBB URL */}
                <img
                  src={avatarPreview || user.image || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=9F1239&color=fff&size=200`}
                  alt="Profile avatar"
                  className="h-28 w-28 rounded-full border-4 border-white bg-secondary object-cover shadow-lg"
                />
                {editMode && (
                  <label
                    className={`absolute bottom-0 right-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-primary text-white shadow-lg transition hover:bg-accent ${
                      uploading ? "cursor-wait opacity-70" : ""
                    }`}
                    title="Change profile photo"
                  >
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="sr-only"
                      onChange={handleAvatarChange}
                      disabled={uploading || saving}
                      aria-label="Upload profile photo"
                    />
                    <Camera className="h-4 w-4" />
                  </label>
                )}
              </div>
              {uploading ? (
                <span className="text-xs text-muted-foreground">Uploading photo...</span>
              ) : (
                <span className="text-center text-xs text-muted-foreground">
                  {editMode ? "JPG, PNG, WEBP or GIF. Max 5 MB." : "Click Edit profile to change your photo."}
                </span>
              )}
              <div className="mt-1 flex flex-wrap justify-center gap-2">
                <span className="rounded-full border border-border bg-secondary/50 px-3 py-1 text-xs font-semibold capitalize text-foreground">
                  {user.role}
                </span>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
                    user.status === "active"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-rose-200 bg-rose-50 text-rose-700"
                  }`}
                >
                  {user.status}
                </span>
              </div>
            </div>

            <div className="grid flex-1 gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-name" className="mb-1.5 block text-sm font-medium text-foreground">
                  Full name
                </label>
                <input
                  id="profile-name"
                  className={fieldClass}
                  disabled={!editMode || saving}
                  {...form.register("name")}
                />
                {form.formState.errors.name && (
                  <p className="mt-1 text-sm text-red-600">{form.formState.errors.name.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="profile-email" className="mb-1.5 block text-sm font-medium text-foreground">
                  Email
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={user.email}
                  readOnly
                  disabled
                  aria-describedby="profile-email-help"
                  className={fieldClass}
                />
                <p id="profile-email-help" className="mt-1 text-xs text-muted-foreground">
                  Email is permanent and cannot be changed.
                </p>
              </div>

              <div>
                <label htmlFor="profile-bloodGroup" className="mb-1.5 block text-sm font-medium text-foreground">
                  Blood group
                </label>
                <select
                  id="profile-bloodGroup"
                  className={fieldClass}
                  disabled={!editMode || saving}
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
                <span className="mb-1.5 block text-sm font-medium text-foreground">Member since</span>
                <div className={`${fieldClass} flex items-center`}>{formatDate(user.createdAt)}</div>
              </div>

              <div>
                <label htmlFor="profile-district" className="mb-1.5 block text-sm font-medium text-foreground">
                  District
                </label>
                <select
                  id="profile-district"
                  className={fieldClass}
                  disabled={!editMode || saving}
                  {...form.register("district", { onChange: () => form.setValue("upazila", "") })}
                >
                  <option value="">Select district</option>
                  {[...districts]
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((d) => (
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
                <label htmlFor="profile-upazila" className="mb-1.5 block text-sm font-medium text-foreground">
                  Upazila
                </label>
                <select
                  id="profile-upazila"
                  className={fieldClass}
                  disabled={!editMode || saving || !selectedDistrict}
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
          </div>
        </form>
      </div>
    </main>
  );
}
