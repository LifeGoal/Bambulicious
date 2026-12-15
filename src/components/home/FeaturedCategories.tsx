import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { FeaturedCategoriesProps } from "@/types/components";
import { ProductCard } from "@/components/catalog/ProductCard";

function formatSectionHeading(category: string): string {
    const trimmed = category.trim();
    if (!trimmed) return "Utvalda produkter";
    const formatted = /^[0-9]|^[A-Z]{2,}/.test(trimmed) ? trimmed : trimmed.toLowerCase();
    return `Utvalda ${formatted}`;
}

export function FeaturedCategories({ sections }: FeaturedCategoriesProps) {
    if (sections.length === 0) return null;

    return (
        <div id="produkter" className="mx-auto flex w-full max-w-7xl flex-col gap-20 px-6 py-24 lg:px-12">
            {sections.map((section) => (
                <section key={section.category} className="flex flex-col gap-8">
                    <div className="flex items-baseline justify-between gap-4 border-b border-neutral-200 pb-4">
                        <h2 className="font-display text-2xl font-normal tracking-tight text-neutral-900 sm:text-3xl">
                            {formatSectionHeading(section.category)}
                        </h2>

                        <Link href={`/products?kategori=${encodeURIComponent(section.category)}`} className="group flex shrink-0 items-center gap-1.5 text-sm font-normal text-neutral-600 transition-colors hover:text-neutral-900">
                            <span>Visa alla</span>
                            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                        {section.products.map((product) => <ProductCard key={product.id} product={product} />)}
                    </div>
                </section>
            ))}
        </div>
    );
}