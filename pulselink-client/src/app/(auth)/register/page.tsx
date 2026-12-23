"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { signUp } from "@/lib/auth-client";
import { bloodGroups, districts, upazilas } from "@/data/bd-locations";
import { apiFetch } from "@/lib/api-client";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Full name must be at least 2 characters.").max(80, "Full name is too long."),
    email: z.string().trim().email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password is too long."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
    bloodGroup: z.enum(bloodGroups, { message: "Select a blood group." }),
    district: z.string().trim().min(1, "Select a district."),
    upazila: z.string().trim().min(1, "Select an upazila."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })
  .refine((data) => districts.some((d) => d.name === data.district), {
    message: "Select a valid district.",
    path: ["district"],
  })
  .refine((data) => {
    const district = districts.find((d) => d.name === data.district);
    if (!district) return false;
    return upazilas.some((u) => u.districtId === district.id && u.name === data.upazila);
  }, {
    message: "Select a valid upazila for the chosen district.",
    path: ["upazila"],
  });

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "", bloodGroup: undefined, district: "", upazila: "" },
  });

  const selectedDistrict = useWatch({ control, name: "district" });
  const districtOptions = useMemo(() => districts.map((d) => d.name).sort((a, b) => a.localeCompare(b)), []);
  const upazilaOptions = useMemo(() => {
    const district = districts.find((d) => d.name === selectedDistrict);
    if (!district) return [];
    return upazilas.filter((u) => u.districtId === district.id).map((u) => u.name).sort((a, b) => a.localeCompare(b));
  }, [selectedDistrict]);

  const onAvatarChange = (file: File | null) => {
    setAvatarError(null);
    setAvatarFile(null);
    setAvatarPreview(null);
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setAvatarError("Please select a JPG, PNG, WEBP, or GIF image.");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError("Image must be 5 MB or smaller.");
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const onSubmit = async (values: RegisterValues) => {
    setServerError(null);
    // confirmPassword is validated on the client only and is not sent to auth.
    const { error } = await signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
      // Optional profile image URL not set here; avatar is uploaded after sign-up if provided.
      callbackURL: "/",
      // Additional fields accepted by Better Auth (configured as input: true).
      bloodGroup: values.bloodGroup,
      district: values.district,
      upazila: values.upazila,
    } as Parameters<typeof signUp.email>[0]);

    if (error) {
      const message = error.message || "Registration failed. Please try again.";
      setServerError(message);
      toast.error(message);
      return;
    }

    // If user selected an avatar, upload it now (user is auto-signed-in).
    if (avatarFile) {
      try {
        const form = new FormData();
        form.append("avatar", avatarFile);
        await apiFetch<{ success: boolean }>("/api/users/me/avatar", {
          method: "POST",
          body: form,
        });
        toast.success("Account created and avatar uploaded.");
      } catch (err) {
        const message = err instanceof Error ? err.message : "Avatar upload failed.";
        toast.warning(`Account created, but avatar upload failed: ${message}`);
      }
    } else {
      toast.success("Account created successfully.");
    }

    router.push("/dashboard/profile");
    router.refresh();
  };

  return (
    <div className="w-full max-w-2xl rounded-3xl border border-border bg-white p-8 shadow-sm">
      <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-primary">Join PulseLink</p>
      <h1 className="font-heading text-3xl font-bold text-foreground">Create a donor account</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Register as a donor so you can be found when someone needs blood.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5" noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-foreground">Full name</label>
            <input id="name" type="text" autoComplete="name" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" placeholder="Your full name" {...register("name")} />
            {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-foreground">Email</label>
            <input id="email" type="email" autoComplete="email" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" placeholder="you@example.com" {...register("email")} />
            {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="bloodGroup" className="mb-1.5 block text-sm font-medium text-foreground">Blood group</label>
            <select id="bloodGroup" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" defaultValue="" {...register("bloodGroup")}>
              <option value="" disabled>Select blood group</option>
              {bloodGroups.map((bg) => (<option key={bg} value={bg}>{bg}</option>))}
            </select>
            {errors.bloodGroup && <p className="mt-1 text-sm text-red-600">{errors.bloodGroup.message}</p>}
          </div>

          <div>
            <label htmlFor="avatar" className="mb-1.5 block text-sm font-medium text-foreground">Profile image <span className="text-muted-foreground">(optional)</span></label>
            <input id="avatar" type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-secondary file:px-3 file:py-2 file:text-sm file:font-medium file:text-primary" onChange={(e) => onAvatarChange(e.target.files?.[0] ?? null)} />
            {avatarError && <p className="mt-1 text-sm text-red-600">{avatarError}</p>}
            {avatarPreview && (
              // eslint-disable-next-line @next/next/no-img-element -- local blob preview URL; next/image not suitable here
              <img src={avatarPreview} alt="Avatar preview" className="mt-3 h-16 w-16 rounded-full border border-border object-cover" />
            )}
          </div>

          <div>
            <label htmlFor="district" className="mb-1.5 block text-sm font-medium text-foreground">District</label>
            <select id="district" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" defaultValue="" {...register("district", { onChange: () => setValue("upazila", "") })}>
              <option value="" disabled>Select district</option>
              {districtOptions.map((name) => (<option key={name} value={name}>{name}</option>))}
            </select>
            {errors.district && <p className="mt-1 text-sm text-red-600">{errors.district.message}</p>}
          </div>

          <div>
            <label htmlFor="upazila" className="mb-1.5 block text-sm font-medium text-foreground">Upazila</label>
            <select id="upazila" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" defaultValue="" disabled={!selectedDistrict} {...register("upazila")}>
              <option value="" disabled>{selectedDistrict ? "Select upazila" : "Select district first"}</option>
              {upazilaOptions.map((name) => (<option key={name} value={name}>{name}</option>))}
            </select>
            {errors.upazila && <p className="mt-1 text-sm text-red-600">{errors.upazila.message}</p>}
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-foreground">Password</label>
            <input id="password" type="password" autoComplete="new-password" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" placeholder="At least 8 characters" {...register("password")} />
            {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>}
          </div>

          <div>
            <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-medium text-foreground">Confirm password</label>
            <input id="confirmPassword" type="password" autoComplete="new-password" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" placeholder="Re-enter your password" {...register("confirmPassword")} />
            {errors.confirmPassword && <p className="mt-1 text-sm text-red-600">{errors.confirmPassword.message}</p>}
          </div>
        </div>

        {serverError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{serverError}</div>
        )}

        <button type="submit" disabled={isSubmitting} className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-70">
          {isSubmitting ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-primary hover:text-accent">Log in</Link>
      </p>
    </div>
  );
}
