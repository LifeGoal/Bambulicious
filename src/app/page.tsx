import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/home/Hero";
import { FeaturedCategories } from "@/components/home/FeaturedCategories";
import { getHomeShowcaseData } from "@/lib/shopify/storefront";
import type { FeaturedCategorySection, ShopInfo, StoreProduct } from "@/types/shopify";

export default async function HomePage() {
    let shop: ShopInfo = { name: "Bambulicious", description: null };
    let categories: string[] = [];
    let heroProducts: StoreProduct[] = [];
    let sections: FeaturedCategorySection[] = [];

    try {
        const data = await getHomeShowcaseData(4);
        shop = data.shop;
        categories = data.categories;
        heroProducts = data.heroProducts;
        sections = data.sections;
    } catch (error) {
        console.error("Kunde inte hämta data från Shopify:", error);
    }

    return (
        <div className="flex min-h-screen flex-col">
            <Header shopName={shop.name} categories={categories} />
            <main className="flex flex-1 flex-col">
                <Hero products={heroProducts} />
                <FeaturedCategories sections={sections} />
            </main>
            <Footer shopName={shop.name} categories={categories} />
        </div>
    );
}