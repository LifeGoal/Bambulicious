import { Header } from "@/components/layout/Header";
import { Hero } from "@/components/home/Hero";
import { getStoreHomeData, selectHeroProducts } from "@/lib/shopify/storefront";
import type { ShopInfo, StoreProduct } from "@/lib/shopify/types";

export default async function HomePage() {
    let shop: ShopInfo = { name: "Bambulicious", description: null };
    let products: StoreProduct[] = [];
    let categories: string[] = [];

    try {
        const data = await getStoreHomeData(100);
        shop = data.shop;
        products = data.products;
        categories = data.categories;
    } catch (error) {
        console.error("Kunde inte hämta data från Shopify:", error);
    }

    const heroProducts = selectHeroProducts(products, 6);

    return (
        <div className="flex min-h-screen flex-col">
            <Header shopName={shop.name} categories={categories} />
            <main className="flex flex-1 flex-col">
                <Hero products={heroProducts} />
                <section id="produkter" className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-6 py-24 lg:px-12">
                    <h2 className="text-3xl font-normal tracking-tight text-neutral-900" style={{ fontFamily: "var(--font-display)" }}>
                        {/* Detta är bara placeholder just nu */}
                        {categories[0] ?? "Produkter"}
                    </h2>
                    <p className="max-w-lg text-sm text-neutral-600">
                        {products.length} produkter laddade från {shop.name}.
                    </p>
                </section>
            </main>
        </div>
    );
}