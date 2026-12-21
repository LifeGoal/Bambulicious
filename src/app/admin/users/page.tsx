import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { AdminUsersManager } from "@/components/admin/AdminUsersManager";
import type { AdminUserRow } from "@/types/db";

export const metadata: Metadata = {
    title: "Bambulicious Admin - Användare",
    description: "Hantera registrerade användare och administratörsbehörigheter.",
};

export default async function AdminUsersPage() {
    const admin = await requireAdmin();
    const db = getDb();
    const rows = await db.select({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        createdAt: users.createdAt,
    }).from(users).orderBy(desc(users.createdAt));

    const userList: AdminUserRow[] = rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));

    return <AdminUsersManager initialUsers={userList} currentUserId={admin.id} />;
}