"use client";

import * as React from "react";

type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  children?: React.ReactNode;
};

export function Card({ className, children, ...props }: CardProps) {
  return (
    <div className={`rounded-3xl border border-border bg-white p-6 shadow-sm ${className ?? ""}`} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement> & { children?: React.ReactNode }) {
  return (
    <div className={`flex flex-col space-y-1.5 pb-6 ${className ?? ""}`} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...props }: React.HTMLAttributes<HTMLHeadingElement> & { children?: React.ReactNode }) {
  return (
    <h3 className={`text-2xl font-bold font-heading text-foreground ${className ?? ""}`} {...props}>
      {children}
    </h3>
  );
}

export function CardContent({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement> & { children?: React.ReactNode }) {
  return (
    <div className={`pb-6 ${className ?? ""}`} {...props}>
      {children}
    </div>
  );
}
