import { Hero } from "@/components/home/Hero";
import { FeaturedCategories } from "@/components/home/FeaturedCategories";
import { getHomeShowcaseData } from "@/lib/shopify/storefront";
import type { FeaturedCategorySection, StoreProduct } from "@/types/shopify";

export default async function HomePage() {
    let heroProducts: StoreProduct[] = [];
    let sections: FeaturedCategorySection[] = [];

    try {
        const data = await getHomeShowcaseData(4);
        heroProducts = data.heroProducts;
        sections = data.sections;
    } catch (error) {
        console.error("Kunde inte hämta data från Shopify:", error);
    }

    return (
        <div className="flex flex-1 flex-col">
            <Hero products={heroProducts} />
            <FeaturedCategories sections={sections} />
        </div>
    );
}