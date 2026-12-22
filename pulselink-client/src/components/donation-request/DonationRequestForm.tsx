"use client";

import { useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { bloodGroups, districts, upazilas } from "@/data/bd-locations";
import { donationRequestSchema, type DonationRequestFormValues } from "@/validations/donation-request.validation";

type Props = {
  defaultValues?: Partial<DonationRequestFormValues>;
  onSubmit: (values: DonationRequestFormValues) => Promise<void> | void;
  submitLabel: string;
  submitting?: boolean;
  requesterName?: string;
  requesterEmail?: string;
};

export function DonationRequestForm({ defaultValues, onSubmit, submitLabel, submitting, requesterName, requesterEmail }: Props) {
  const { register, handleSubmit, control, setValue, reset, formState: { errors } } = useForm<DonationRequestFormValues>({
    resolver: zodResolver(donationRequestSchema),
    defaultValues: {
      recipientName: "",
      recipientDistrict: "",
      recipientUpazila: "",
      hospitalName: "",
      fullAddress: "",
      bloodGroup: "A+",
      donationDate: "",
      donationTime: "",
      requestMessage: "",
      ...defaultValues,
    },
  });

  useEffect(() => {
    if (defaultValues) {
      reset({
        recipientName: defaultValues.recipientName ?? "",
        recipientDistrict: defaultValues.recipientDistrict ?? "",
        recipientUpazila: defaultValues.recipientUpazila ?? "",
        hospitalName: defaultValues.hospitalName ?? "",
        fullAddress: defaultValues.fullAddress ?? "",
        bloodGroup: (defaultValues.bloodGroup as DonationRequestFormValues["bloodGroup"]) ?? "A+",
        donationDate: defaultValues.donationDate ?? "",
        donationTime: defaultValues.donationTime ?? "",
        requestMessage: defaultValues.requestMessage ?? "",
      });
    }
  }, [defaultValues, reset]);

  const selectedDistrict = useWatch({ control, name: "recipientDistrict" });
  const districtOptions = useMemo(() => districts.map((d) => d.name).sort((a, b) => a.localeCompare(b)), []);
  const upazilaOptions = useMemo(() => {
    const district = districts.find((d) => d.name === selectedDistrict);
    if (!district) return [];
    return upazilas.filter((u) => u.districtId === district.id).map((u) => u.name).sort((a, b) => a.localeCompare(b));
  }, [selectedDistrict]);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {(requesterName || requesterEmail) && (
        <div className="grid gap-4 rounded-2xl border border-border bg-secondary/40 p-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Requester name (read-only)</p>
            <p className="mt-1 text-sm font-medium text-foreground">{requesterName || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Requester email (read-only)</p>
            <p className="mt-1 text-sm font-medium text-foreground">{requesterEmail || "—"}</p>
          </div>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground" htmlFor="recipientName">Recipient name</label>
          <input id="recipientName" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" {...register("recipientName")} />
          {errors.recipientName && <p className="mt-1 text-sm text-red-600">{errors.recipientName.message}</p>}
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground" htmlFor="bloodGroup">Blood group needed</label>
          <select id="bloodGroup" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" {...register("bloodGroup")}>
            {bloodGroups.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
          </select>
          {errors.bloodGroup && <p className="mt-1 text-sm text-red-600">{errors.bloodGroup.message}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground" htmlFor="recipientDistrict">Recipient district</label>
          <select id="recipientDistrict" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" {...register("recipientDistrict", { onChange: () => setValue("recipientUpazila", "") })}>
            <option value="">Select district</option>
            {districtOptions.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
          {errors.recipientDistrict && <p className="mt-1 text-sm text-red-600">{errors.recipientDistrict.message}</p>}
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground" htmlFor="recipientUpazila">Recipient upazila</label>
          <select id="recipientUpazila" disabled={!selectedDistrict} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2 disabled:opacity-70" {...register("recipientUpazila")}>
            <option value="">{selectedDistrict ? "Select upazila" : "Select district first"}</option>
            {upazilaOptions.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
          {errors.recipientUpazila && <p className="mt-1 text-sm text-red-600">{errors.recipientUpazila.message}</p>}
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-medium text-foreground" htmlFor="hospitalName">Hospital name</label>
          <input id="hospitalName" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" placeholder="e.g. Dhaka Medical College Hospital" {...register("hospitalName")} />
          {errors.hospitalName && <p className="mt-1 text-sm text-red-600">{errors.hospitalName.message}</p>}
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-medium text-foreground" htmlFor="fullAddress">Full address</label>
          <input id="fullAddress" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" placeholder="Road, area, ward, etc." {...register("fullAddress")} />
          {errors.fullAddress && <p className="mt-1 text-sm text-red-600">{errors.fullAddress.message}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground" htmlFor="donationDate">Donation date</label>
          <input id="donationDate" type="date" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" {...register("donationDate")} />
          {errors.donationDate && <p className="mt-1 text-sm text-red-600">{errors.donationDate.message}</p>}
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-foreground" htmlFor="donationTime">Donation time</label>
          <input id="donationTime" type="time" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" {...register("donationTime")} />
          {errors.donationTime && <p className="mt-1 text-sm text-red-600">{errors.donationTime.message}</p>}
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-medium text-foreground" htmlFor="requestMessage">Request message</label>
          <textarea id="requestMessage" rows={4} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2" placeholder="Explain why the blood is needed and any important details." {...register("requestMessage")} />
          {errors.requestMessage && <p className="mt-1 text-sm text-red-600">{errors.requestMessage.message}</p>}
        </div>
      </div>

      <button type="submit" disabled={submitting} className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-70">
        {submitting ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}
