"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import type { ProductCatalogProps, SortOption } from "@/types/components";
import { ProductCard } from "./ProductCard";

const ALL_CATEGORY = "Alla";
const ALL_VENDOR = "Alla märken";

export function ProductCatalog({ products, categories, vendors, pageInfo, currentPage, selectedCategory, selectedVendor, searchQuery, sortBy, autoFocusSearch = false }: ProductCatalogProps) {
    const router = useRouter();
    const [searchInput, setSearchInput] = useState(searchQuery);

    useEffect(() => {
        setSearchInput(searchQuery);
    }, [searchQuery]);

    useEffect(() => {
        if (!autoFocusSearch) return;
        const input = document.getElementById("katalog-sok");
        if (input instanceof HTMLInputElement) input.focus();
    }, [autoFocusSearch]);

    const navigate = (updates: { kategori?: string; marke?: string; q?: string; sort?: SortOption; after?: string; before?: string; sida?: number }) => {
        const nextCategory = updates.kategori !== undefined ? updates.kategori : selectedCategory;
        const nextVendor = updates.marke !== undefined ? updates.marke : selectedVendor;
        const nextSearch = updates.q !== undefined ? updates.q : searchQuery;
        const nextSort = updates.sort !== undefined ? updates.sort : sortBy;

        const params = new URLSearchParams();
        if (nextCategory) params.set("kategori", nextCategory);
        if (nextVendor) params.set("marke", nextVendor);
        if (nextSearch.trim()) params.set("q", nextSearch.trim());
        if (nextSort && nextSort !== "default") params.set("sort", nextSort);
        if (updates.after) params.set("after", updates.after);
        if (updates.before) params.set("before", updates.before);
        if (updates.sida && updates.sida > 1) params.set("sida", String(updates.sida));

        const queryString = params.toString();
        router.push(queryString ? `/products?${queryString}` : "/products");
    };

    useEffect(() => {
        const trimmed = searchInput.trim();
        if (trimmed === searchQuery) return;
        const timer = setTimeout(() => navigate({ q: trimmed }), 350);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const activeCategoryLabel = selectedCategory || ALL_CATEGORY;
    const activeVendorLabel = selectedVendor || ALL_VENDOR;
    const hasActiveFilters = Boolean(selectedCategory || selectedVendor || searchQuery);
    const showPagination = pageInfo.hasPreviousPage || pageInfo.hasNextPage || currentPage > 1;

    return (
        <section id="produkter" className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-6 py-12 lg:px-12 lg:py-16">
            <div className="flex flex-col gap-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div className="flex flex-col gap-1">
                        <h2 className="font-display text-3xl font-normal tracking-tight text-neutral-900 sm:text-4xl">
                            {selectedCategory || "Sortiment"}
                        </h2>
                        <p className="text-sm text-neutral-500">
                            Visar {products.length} {products.length === 1 ? "produkt" : "produkter"}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <form onSubmit={(e) => { e.preventDefault(); navigate({ q: searchInput }); }} className="flex flex-1 items-center gap-2 rounded-lg bg-neutral-100 px-3 py-2 text-sm text-neutral-900 sm:flex-initial">
                            <Search className="size-4 shrink-0 text-neutral-600" strokeWidth={1.5} />
                            <input id="katalog-sok" type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Sök skrivare, filament..." className="w-full bg-transparent text-sm text-neutral-900 placeholder:text-neutral-600 focus:outline-none sm:w-52" />
                            {searchInput ? (
                                <button type="button" onClick={() => { setSearchInput(""); navigate({ q: "" }); }} aria-label="Rensa sökning" className="text-neutral-600 transition-colors hover:text-neutral-700">
                                    <X className="size-3.5" strokeWidth={1.5} />
                                </button>
                            ) : null}
                        </form>

                        <select aria-label="Sortera produkter" value={sortBy} onChange={(e) => navigate({ sort: e.target.value as SortOption })} className="rounded-lg bg-neutral-100 px-3 py-2 text-sm text-neutral-700 focus:outline-none">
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
                            const isActive = activeCategoryLabel === category;
                            return (
                                <button key={category} type="button" role="tab" aria-selected={isActive} onClick={() => navigate({ kategori: category === ALL_CATEGORY ? "" : category })} className={`rounded-full px-4 py-1.5 text-sm transition-colors ${isActive ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"}`}>
                                    {category}
                                </button>
                            );
                        })}
                    </div>

                    {vendors.length > 1 ? (
                        <select aria-label="Filtrera på märke" value={activeVendorLabel} onChange={(e) => navigate({ marke: e.target.value === ALL_VENDOR ? "" : e.target.value })} className="rounded-lg bg-neutral-100 px-3 py-2 text-sm text-neutral-700 focus:outline-none">
                            <option value={ALL_VENDOR}>{ALL_VENDOR}</option>
                            {vendors.map((vendor) => <option key={vendor} value={vendor}>{vendor}</option>)}
                        </select>
                    ) : null}
                </div>
            </div>

            {products.length > 0 ? (
                <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {products.map((product) => <ProductCard key={product.id} product={product} />)}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center gap-4 rounded-2xl bg-neutral-100 px-6 py-16 text-center">
                    <p className="text-sm text-neutral-600">Inga produkter matchade ditt urval.</p>
                    {hasActiveFilters ? (
                        <button type="button" onClick={() => { setSearchInput(""); router.push("/products"); }} className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-neutral-800">
                            Återställ filter
                        </button>
                    ) : null}
                </div>
            )}

            {showPagination ? (
                <nav aria-label="Sidnavigering" className="flex items-center justify-between gap-4 border-t border-neutral-200 pt-8">
                    <button type="button" disabled={!pageInfo.hasPreviousPage || !pageInfo.startCursor} onClick={() => pageInfo.startCursor && navigate({ before: pageInfo.startCursor, sida: Math.max(1, currentPage - 1) })} className="flex items-center gap-2 rounded-lg bg-neutral-100 px-4 py-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-40">
                        <ChevronLeft className="size-4" strokeWidth={1.5} />
                        <span>Föregående</span>
                    </button>

                    <span className="text-sm text-neutral-500">Sida {currentPage}</span>

                    <button type="button" disabled={!pageInfo.hasNextPage || !pageInfo.endCursor} onClick={() => pageInfo.endCursor && navigate({ after: pageInfo.endCursor, sida: currentPage + 1 })} className="flex items-center gap-2 rounded-lg bg-neutral-100 px-4 py-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-40">
                        <span>Nästa</span>
                        <ChevronRight className="size-4" strokeWidth={1.5} />
                    </button>
                </nav>
            ) : null}
        </section>
    );
}