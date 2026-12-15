import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { ProductCatalog } from "@/components/catalog/ProductCatalog";
import { getCatalogPageData } from "@/lib/shopify/storefront";
import type { ProductsPageProps } from "@/types/components";
import type { ShopInfo, StoreProduct } from "@/types/shopify";

export const metadata: Metadata = {
    title: "Bambulicious - Sortiment",
    description: "Utforska 3D-skrivare, filament, tillbehör, mods och reservdelar.",
};

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
    const resolvedSearchParams = await searchParams;
    let shop: ShopInfo = { name: "Bambulicious", description: null };
    let categories: string[] = [];
    let products: StoreProduct[] = [];

    try {
        const data = await getCatalogPageData();
        shop = data.shop;
        categories = data.categories;
        products = data.products;
    } catch (error) {
        console.error("Kunde inte hämta produktkatalog från Shopify:", error);
    }

    return (
        <div className="flex min-h-screen flex-col bg-white">
            <Header shopName={shop.name} categories={categories} solid />
            <main className="flex flex-1 flex-col pt-16">
                <ProductCatalog products={products} categories={categories} initialCategory={resolvedSearchParams.kategori} autoFocusSearch={resolvedSearchParams.sok === "1"} />
            </main>
        </div>
    );
}