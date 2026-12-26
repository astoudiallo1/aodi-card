import { AdminShell } from "@/components/admin/AdminShell";
import type { Metadata } from "next";
import "./admin-theme.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Administration",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
