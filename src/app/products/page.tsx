import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ProductCatalog } from "@/components/catalog/ProductCatalog";
import { getCatalogPageData } from "@/lib/shopify/storefront";
import type { ProductsPageProps, SortOption } from "@/types/components";
import type { PageInfo, ShopInfo, StoreProduct } from "@/types/shopify";

const VALID_SORTS: SortOption[] = ["default", "price-asc", "price-desc", "title-asc"];

export const metadata: Metadata = {
    title: "Bambulicious - Sortiment",
    description: "Utforska 3D-skrivare, filament, tillbehör, mods och reservdelar.",
};

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
    const params = await searchParams;
    const selectedCategory = params.kategori?.trim() || "";
    const selectedVendor = params.marke?.trim() || "";
    const searchQuery = params.q?.trim() || "";
    const sortBy: SortOption = VALID_SORTS.includes(params.sort as SortOption) ? (params.sort as SortOption) : "default";
    const parsedPage = Number.parseInt(params.sida ?? "1", 10);
    const currentPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

    let shop: ShopInfo = { name: "Bambulicious", description: null };
    let categories: string[] = [];
    let vendors: string[] = [];
    let products: StoreProduct[] = [];
    let pageInfo: PageInfo = { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null };

    try {
        const data = await getCatalogPageData({
            pageSize: 20,
            category: selectedCategory || undefined,
            vendor: selectedVendor || undefined,
            search: searchQuery || undefined,
            sort: sortBy,
            after: params.after || undefined,
            before: params.before || undefined,
        });
        shop = data.shop;
        categories = data.categories;
        vendors = data.vendors;
        products = data.products;
        pageInfo = data.pageInfo;
    } catch (error) {
        console.error("Kunde inte hämta produktkatalog från Shopify:", error);
    }

    return (
        <div className="flex min-h-screen flex-col bg-white">
            <Header shopName={shop.name} categories={categories} solid />
            <main className="flex flex-1 flex-col pt-16">
                <ProductCatalog
                    products={products}
                    categories={categories}
                    vendors={vendors}
                    pageInfo={pageInfo}
                    currentPage={currentPage}
                    pageSize={20}
                    selectedCategory={selectedCategory}
                    selectedVendor={selectedVendor}
                    searchQuery={searchQuery}
                    sortBy={sortBy}
                    autoFocusSearch={params.sok === "1"}
                />
            </main>
            <Footer shopName={shop.name} categories={categories} />
        </div>
    );
}