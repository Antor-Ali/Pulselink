"use client";

import * as React from "react";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
};

const variants: Record<string, string> = {
  primary: "bg-primary text-white hover:bg-accent",
  secondary: "bg-secondary text-primary hover:bg-secondary/80",
  outline: "border border-border bg-transparent text-foreground hover:bg-secondary",
  ghost: "bg-transparent text-foreground hover:bg-secondary",
  danger: "bg-rose-600 text-white hover:bg-rose-700",
};

const sizes: Record<string, string> = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2.5 text-sm",
  lg: "px-5 py-3.5 text-base",
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: ButtonProps) {
  return (
    <button
      className={`rounded-xl font-medium transition ${variants[variant]} ${sizes[size]} ${className ?? ""}`}
      {...props}
    />
  );
}
