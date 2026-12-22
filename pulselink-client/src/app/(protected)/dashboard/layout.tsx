"use client";

import { useEffect, useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { SidebarToggler } from "@/components/Sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <SidebarToggler onToggle={() => setMobileMenuOpen((prev) => !prev)} collapsed={collapsed} />
      <Sidebar collapsed={collapsed} />
      <div
        className={`transition-all duration-300 ${mobileMenuOpen ? "inset-0 fixed z-50 bg-black/40" : ""}`}
        onClick={() => setMobileMenuOpen(false)}
      />
      <main
        className={`transition-all duration-300 md:pl-64 min-h-screen py-10 px-4 sm:px-6 lg:px-8 ${mobileMenuOpen ? "inset-0 fixed z-40 bg-background overflow-hidden" : ""}`}
      >
        {children}
      </main>
    </div>
  );
}
