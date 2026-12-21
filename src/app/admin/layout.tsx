import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = {
    title: "Bambulicious - Admin",
    description: "Administrationspanel för Bambulicious.",
};

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    const admin = await requireAdmin();

    return <AdminShell user={admin}>{children}</AdminShell>;
}