import type { Metadata } from "next";
import { getAdminOrders } from "@/lib/shopify/admin";
import { AdminOrdersManager } from "@/components/admin/AdminOrdersManager";

export const metadata: Metadata = {
    title: "Bambulicious Admin - Ordrar",
    description: "Visa och hantera kundordrar från Shopify.",
};

export default async function AdminOrdersPage() {
    const { orders, error } = await getAdminOrders(50);

    return <AdminOrdersManager initialOrders={orders} error={error} />;
}