"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { ProductCatalogProps, SortOption } from "@/types/components";
import { ProductCard } from "./ProductCard";

const ALL_CATEGORY = "Alla";
const ALL_VENDOR = "Alla märken";

export function ProductCatalog({ products, categories, initialCategory, autoFocusSearch = false }: ProductCatalogProps) {
    const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory && categories.includes(initialCategory) ? initialCategory : ALL_CATEGORY);
    const [selectedVendor, setSelectedVendor] = useState<string>(ALL_VENDOR);
    const [searchQuery, setSearchQuery] = useState<string>("");
    const [sortBy, setSortBy] = useState<SortOption>("default");

    useEffect(() => {
        if (initialCategory && categories.includes(initialCategory)) setSelectedCategory(initialCategory);
        else if (!initialCategory) setSelectedCategory(ALL_CATEGORY);
    }, [initialCategory, categories]);

    useEffect(() => {
        if (!autoFocusSearch) return;
        const input = document.getElementById("katalog-sok");
        if (input instanceof HTMLInputElement) input.focus();
    }, [autoFocusSearch]);

    const vendors = useMemo(() => {
        const set = new Set<string>();
        for (const product of products) {
            if (product.vendor.trim()) set.add(product.vendor.trim());
        }
        return [...set];
    }, [products]);

    const filteredProducts = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        const matched = products.filter((product) => {
            if (selectedCategory !== ALL_CATEGORY && product.productType !== selectedCategory) return false;
            if (selectedVendor !== ALL_VENDOR && product.vendor !== selectedVendor) return false;
            if (query) {
                const haystack = [product.title, product.vendor, product.productType, ...product.tags].join(" ").toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            return true;
        });

        if (sortBy === "default") return matched;

        return [...matched].sort((a, b) => {
            const priceA = Number.parseFloat(a.priceRange.minVariantPrice.amount) || 0;
            const priceB = Number.parseFloat(b.priceRange.minVariantPrice.amount) || 0;
            if (sortBy === "price-asc") return priceA - priceB;
            if (sortBy === "price-desc") return priceB - priceA;
            return a.title.localeCompare(b.title, "sv");
        });
    }, [products, selectedCategory, selectedVendor, searchQuery, sortBy]);

    const hasActiveFilters = selectedCategory !== ALL_CATEGORY || selectedVendor !== ALL_VENDOR || searchQuery.trim().length > 0;

    return (
        <section id="produkter" className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-6 py-12 lg:px-12 lg:py-16">
            <div className="flex flex-col gap-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div className="flex flex-col gap-1">
                        <h2 className="font-display text-3xl font-normal tracking-tight text-neutral-900 sm:text-4xl">
                            {selectedCategory === ALL_CATEGORY ? "Sortiment" : selectedCategory}
                        </h2>
                        <p className="text-sm text-neutral-500">
                            {filteredProducts.length} {filteredProducts.length === 1 ? "produkt" : "produkter"}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex flex-1 items-center gap-2 rounded-lg bg-[#F4F5F3] px-3 py-2 text-sm text-neutral-900 sm:flex-initial">
                            <Search className="size-4 shrink-0 text-neutral-400" strokeWidth={1.5} />
                            <input id="katalog-sok" type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Sök skrivare, filament..." className="w-full bg-transparent text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none sm:w-52" />
                            {searchQuery ? (
                                <button type="button" onClick={() => setSearchQuery("")} aria-label="Rensa sökning" className="text-neutral-400 transition-colors hover:text-neutral-700">
                                    <X className="size-3.5" strokeWidth={1.5} />
                                </button>
                            ) : null}
                        </div>

                        <select aria-label="Sortera produkter" value={sortBy} onChange={(e) => setSortBy(e.target.value as SortOption)} className="rounded-lg bg-[#F4F5F3] px-3 py-2 text-sm text-neutral-700 focus:outline-none cursor-pointer">
                            <option value="default">Standard</option>
                            <option value="price-asc">Pris: Lägst först</option>
                            <option value="price-desc">Pris: Högst först</option>
                            <option value="title-asc">Namn: A-Ö</option>
                        </select>
                    </div>
                </div>

                <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-5 md:flex-row md:items-center">
                    <div role="tablist" aria-label="Filtrera på kategori" className="flex flex-wrap items-center gap-2">
                        {[ALL_CATEGORY, ...categories].map((category) => {
                            const isActive = selectedCategory === category;
                            return (
                                <button key={category} type="button" role="tab" aria-selected={isActive} onClick={() => setSelectedCategory(category)} className={`rounded-full px-4 py-1.5 text-sm transition-colors ${isActive ? "bg-neutral-900 text-white" : "bg-[#F4F5F3] text-neutral-700 hover:bg-neutral-200"}`}>
                                    {category}
                                </button>
                            );
                        })}
                    </div>

                    {vendors.length > 1 ? (
                        <select aria-label="Filtrera på märke" value={selectedVendor} onChange={(e) => setSelectedVendor(e.target.value)} className="rounded-lg bg-[#F4F5F3] px-3 py-2 text-sm text-neutral-700 focus:outline-none cursor-pointer">
                            <option value={ALL_VENDOR}>{ALL_VENDOR}</option>
                            {vendors.map((vendor) => <option key={vendor} value={vendor}>{vendor}</option>)}
                        </select>
                    ) : null}
                </div>
            </div>

            {filteredProducts.length > 0 ? (
                <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {filteredProducts.map((product) => <ProductCard key={product.id} product={product} />)}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center gap-4 rounded-2xl bg-[#F4F5F3] px-6 py-16 text-center">
                    <p className="text-sm text-neutral-600">Inga produkter matchade ditt urval.</p>
                    {hasActiveFilters ? (
                        <button type="button" onClick={() => { setSelectedCategory(ALL_CATEGORY); setSelectedVendor(ALL_VENDOR); setSearchQuery(""); }} className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-neutral-800">
                            Återställ filter
                        </button>
                    ) : null}
                </div>
            )}
        </section>
    );
}