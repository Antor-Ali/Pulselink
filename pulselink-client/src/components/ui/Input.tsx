"use client";

import * as React from "react";

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
};

export function Input({ className, label, error, ...props }: InputProps) {
  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-sm font-medium text-foreground">{label}</label>
      )}
      <input
        className={`w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none ring-primary transition focus:ring-2 ${
          error ? "border-red-600" : "border-border"
        } ${className ?? ""}`}
        {...props}
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}
