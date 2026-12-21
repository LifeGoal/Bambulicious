import type { Metadata } from "next";
import { getAdminBatchCatalog } from "@/lib/shopify/admin";
import { BatchStudio } from "@/components/admin/BatchStudio";

export const metadata: Metadata = {
    title: "Bambulicious Admin - Batch Studio",
    description: "Massuppdatera priser, kampanjer, lagersaldo, kategorier och taggar i Shopify.",
};

export default async function AdminBatchPage() {
    const catalog = await getAdminBatchCatalog();

    return (
        <BatchStudio
            initialProducts={catalog.products}
            categories={catalog.categories}
            vendors={catalog.vendors}
            locationName={catalog.locationName}
        />
    );
}