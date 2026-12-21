"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ArrowRight, Check, ChevronDown, Package, RefreshCw, Search, X } from "lucide-react";
import { buildBatchPreview } from "@/lib/batch";
import { formatMoney } from "@/lib/shopify/storefront";
import type { BatchCatalogData, BatchExecutionResponse, BatchOperationInput, BatchProduct, InventoryAdjustMode, PriceAdjustMode, PriceRounding, TagAdjustMode } from "@/types/batch";
import type { BatchStudioProps } from "@/types/components";

const ACTION_TABS = [
    { id: "PRICE_ADJUST", label: "Pris / Rea" },
    { id: "INVENTORY_ADJUST", label: "Lagersaldo" },
    { id: "COLLECTION_MOVE", label: "Kategori" },
    { id: "TAG_UPDATE", label: "Taggar" },
] as const;

export function BatchStudio({ initialProducts, categories: initialCategories, vendors: initialVendors, locationName }: BatchStudioProps) {
    const [products, setProducts] = useState<BatchProduct[]>(initialProducts);
    const [categories, setCategories] = useState<string[]>(initialCategories);
    const [vendors, setVendors] = useState<string[]>(initialVendors);
    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("all");
    const [vendorFilter, setVendorFilter] = useState("all");
    const [lowStockOnly, setLowStockOnly] = useState(false);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [actionType, setActionType] = useState<BatchOperationInput["actionType"]>("PRICE_ADJUST");
    const [priceMode, setPriceMode] = useState<PriceAdjustMode>("sale-percent");
    const [priceAmount, setPriceAmount] = useState("15");
    const [priceRounding, setPriceRounding] = useState<PriceRounding>("nine");
    const [inventoryMode, setInventoryMode] = useState<InventoryAdjustMode>("delta");
    const [inventoryValue, setInventoryValue] = useState("10");
    const [targetCategory, setTargetCategory] = useState(initialCategories[0] ?? "");
    const [tagMode, setTagMode] = useState<TagAdjustMode>("add");
    const [tagInput, setTagInput] = useState("");
    const [note, setNote] = useState("");
    const [executing, setExecuting] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [lastResult, setLastResult] = useState<BatchExecutionResponse | null>(null);
    const [resultExpanded, setResultExpanded] = useState(false);
    const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

    const filteredProducts = useMemo(() => {
        const q = search.trim().toLowerCase();
        return products.filter((product) => {
            if (categoryFilter !== "all" && product.productType !== categoryFilter) return false;
            if (vendorFilter !== "all" && product.vendor !== vendorFilter) return false;
            if (lowStockOnly && product.totalInventory > 5) return false;
            if (!q) return true;
            return product.title.toLowerCase().includes(q) || product.vendor.toLowerCase().includes(q) || product.productType.toLowerCase().includes(q) || product.tags.some((t) => t.toLowerCase().includes(q));
        });
    }, [products, search, categoryFilter, vendorFilter, lowStockOnly]);

    const selectedProducts = useMemo(() => products.filter((p) => selectedSet.has(p.id)), [products, selectedSet]);
    const selectedVariantCount = useMemo(() => selectedProducts.reduce((sum, p) => sum + p.variants.length, 0), [selectedProducts]);

    const currentOperation = useMemo<BatchOperationInput>(() => {
        if (actionType === "PRICE_ADJUST") return { actionType: "PRICE_ADJUST", mode: priceMode, amount: Number.parseFloat(priceAmount) || 0, rounding: priceRounding };
        if (actionType === "INVENTORY_ADJUST") return { actionType: "INVENTORY_ADJUST", mode: inventoryMode, value: Number.parseInt(inventoryValue, 10) || 0 };
        if (actionType === "COLLECTION_MOVE") return { actionType: "COLLECTION_MOVE", productType: targetCategory.trim() };
        const parsedTags = tagInput.split(",").map((t) => t.trim()).filter(Boolean);
        return { actionType: "TAG_UPDATE", mode: tagMode, tags: parsedTags };
    }, [actionType, priceMode, priceAmount, priceRounding, inventoryMode, inventoryValue, targetCategory, tagMode, tagInput]);

    const previewItems = useMemo(() => buildBatchPreview(selectedProducts, currentOperation), [selectedProducts, currentOperation]);
    const changedItems = useMemo(() => previewItems.filter((item) => item.changed), [previewItems]);

    const toggleProduct = (id: string) => {
        setSelectedIds((prev) => prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]);
    };

    const selectAllFiltered = () => {
        const merged = new Set(selectedIds);
        for (const product of filteredProducts) merged.add(product.id);
        setSelectedIds(Array.from(merged));
    };

    const refreshCatalog = async () => {
        setRefreshing(true);
        try {
            const res = await fetch("/api/admin/batch/products", { cache: "no-store" });
            if (!res.ok) return;
            const data = (await res.json()) as BatchCatalogData;
            setProducts(data.products);
            setCategories(data.categories);
            setVendors(data.vendors);
        } finally {
            setRefreshing(false);
        }
    };

    const handleExecute = async () => {
        if (changedItems.length === 0 || executing) return;
        setExecuting(true);
        setError(null);
        setLastResult(null);

        try {
            const res = await fetch("/api/admin/batch/execute", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    productIds: selectedProducts.map((p) => p.id),
                    operation: currentOperation,
                    note: note.trim() || undefined,
                }),
            });
            const data = (await res.json()) as BatchExecutionResponse & { error?: string };
            if (!res.ok) throw new Error(data.error || "Kunde inte köra batch-uppdatering.");

            setLastResult(data);
            setResultExpanded(false);
            setNote("");
            await refreshCatalog();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Kunde inte köra batch-uppdatering.");
        } finally {
            setExecuting(false);
        }
    };

    return (
        <div className="flex flex-col gap-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="flex flex-col gap-1.5">
                    <h1 className="font-display text-3xl font-normal tracking-tight text-neutral-900 sm:text-4xl">
                        Batch Studio
                    </h1>
                    <p className="text-sm text-neutral-600">
                        Välj produkter, förhandsgranska ändringar och uppdatera flera produkter samtidigt i Shopify.{locationName ? ` Lagerplats: ${locationName}.` : ""}
                    </p>
                </div>

                <button type="button" disabled={refreshing} onClick={refreshCatalog} className="flex w-fit items-center gap-2 rounded-xl bg-neutral-100 px-4 py-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-200/80 disabled:opacity-50">
                    <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} strokeWidth={1.75} />
                    <span>{refreshing ? "Synkar..." : "Uppdatera katalog"}</span>
                </button>
            </div>

            {error ? (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
                    {error}
                </div>
            ) : null}

            {lastResult ? (
                <section role="status" className="flex flex-col gap-5 rounded-2xl bg-neutral-100 p-6">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="flex flex-col gap-1">
                            <span className="font-display text-lg font-medium text-neutral-900">{lastResult.summary}</span>
                            <span className="text-sm text-neutral-600">
                                {lastResult.failureCount === 0
                                    ? `Alla ${lastResult.successCount} uppdateringar genomfördes.`
                                    : `${lastResult.successCount} lyckades och ${lastResult.failureCount} misslyckades.`}
                            </span>
                        </div>

                        <div className="flex items-center gap-2">
                            <button type="button" onClick={() => setResultExpanded((open) => !open)} aria-expanded={resultExpanded} className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-900 hover:text-white">
                                <span>{resultExpanded ? "Visa mindre" : "Visa mer"}</span>
                                <ChevronDown className={`size-4 transition-transform ${resultExpanded ? "rotate-180" : ""}`} strokeWidth={1.75} />
                            </button>
                            <button type="button" onClick={() => { setLastResult(null); setResultExpanded(false); }} aria-label="Stäng resultat" className="flex size-9 items-center justify-center rounded-xl bg-white text-neutral-600 transition-colors hover:bg-neutral-200/80 hover:text-neutral-900">
                                <X className="size-4" strokeWidth={1.75} />
                            </button>
                        </div>
                    </div>

                    {resultExpanded ? (
                        <div className="flex flex-col gap-4 border-t border-neutral-200 pt-5">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <div className="flex flex-col gap-1 rounded-xl bg-white p-4">
                                    <span className="text-sm text-neutral-600">Lyckades</span>
                                    <span className="font-display text-2xl font-medium text-neutral-900">{lastResult.successCount} st</span>
                                </div>
                                <div className="flex flex-col gap-1 rounded-xl bg-white p-4">
                                    <span className="text-sm text-neutral-600">Misslyckades</span>
                                    <span className="font-display text-2xl font-medium text-neutral-900">{lastResult.failureCount} st</span>
                                </div>
                                <div className="flex flex-col gap-1 rounded-xl bg-white p-4">
                                    <span className="text-sm text-neutral-600">Körtid</span>
                                    <span className="font-display text-2xl font-medium text-neutral-900">{lastResult.durationMs} ms</span>
                                </div>
                            </div>

                            <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-1">
                                {lastResult.items.map((item) => (
                                    <li key={`${item.productId}-${item.variantId ?? "p"}`} className="flex flex-col justify-between gap-2 rounded-xl bg-white p-4 sm:flex-row sm:items-center">
                                        <div className="flex min-w-0 flex-col gap-1">
                                            <span className="truncate text-sm font-medium text-neutral-900">
                                                {item.productTitle}{item.variantTitle ? ` (${item.variantTitle})` : ""}
                                            </span>
                                            <div className="flex flex-wrap items-center gap-2 text-sm">
                                                <span className="text-neutral-500">{item.beforeLabel}</span>
                                                <ArrowRight className="size-3.5 shrink-0 text-neutral-400" strokeWidth={2} />
                                                <span className="font-medium text-neutral-900">{item.afterLabel}</span>
                                            </div>
                                            {item.errorMessage ? <span className="text-sm text-red-700">{item.errorMessage}</span> : null}
                                        </div>

                                        <span className={`w-fit shrink-0 rounded-full px-3 py-1 text-sm font-medium ${item.status === "SUCCESS" ? "bg-neutral-900 text-white" : "bg-red-50 text-red-700"}`}>
                                            {item.status === "SUCCESS" ? "Lyckades" : "Misslyckades"}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ) : null}
                </section>
            ) : null}

            <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-12">
                <section className="flex flex-col gap-5 rounded-2xl bg-neutral-100 p-6 xl:col-span-7">
                    <div className="flex flex-col gap-3">
                        <div className="relative">
                            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-500" strokeWidth={1.75} />
                            <input id="batch-product-search" type="search" aria-label="Sök produkter" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Sök produktnamn, märke, kategori eller tagg..." className="w-full rounded-xl bg-white py-2.5 pr-4 pl-10 text-sm text-neutral-900 placeholder:text-neutral-500 focus:ring-2 focus:ring-neutral-900 focus:outline-none" />
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <select id="batch-category-filter" aria-label="Filtrera på kategori" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="rounded-xl bg-white px-3.5 py-2 text-sm text-neutral-900 focus:ring-2 focus:ring-neutral-900 focus:outline-none">
                                <option value="all">Alla kategorier</option>
                                {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                            </select>

                            <select id="batch-vendor-filter" aria-label="Filtrera på märke" value={vendorFilter} onChange={(e) => setVendorFilter(e.target.value)} className="rounded-xl bg-white px-3.5 py-2 text-sm text-neutral-900 focus:ring-2 focus:ring-neutral-900 focus:outline-none">
                                <option value="all">Alla märken</option>
                                {vendors.map((vendor) => <option key={vendor} value={vendor}>{vendor}</option>)}
                            </select>

                            <button type="button" onClick={() => setLowStockOnly((v) => !v)} className={`rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${lowStockOnly ? "bg-neutral-900 text-white" : "bg-white text-neutral-700 hover:bg-neutral-200/70"}`}>
                                Lågt saldo (max 5)
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-y border-neutral-200 py-3 text-sm">
                        <span className="font-medium text-neutral-900">
                            {selectedProducts.length} valda ({selectedVariantCount} varianter)
                        </span>
                        <div className="flex items-center gap-3">
                            <button type="button" onClick={selectAllFiltered} className="font-medium text-neutral-900 underline underline-offset-4 transition-opacity hover:opacity-70">
                                Markera alla ({filteredProducts.length})
                            </button>
                            {selectedIds.length > 0 ? (
                                <button type="button" onClick={() => setSelectedIds([])} className="text-neutral-600 transition-opacity hover:opacity-70">
                                    Rensa val
                                </button>
                            ) : null}
                        </div>
                    </div>

                    {filteredProducts.length === 0 ? (
                        <p className="rounded-xl bg-white p-6 text-sm text-neutral-600">
                            Inga produkter matchar dina filter.
                        </p>
                    ) : (
                        <div className="flex max-h-160 flex-col gap-2.5 overflow-y-auto pr-2">
                            {filteredProducts.map((product) => {
                                const isSelected = selectedSet.has(product.id);
                                const firstVariant = product.variants[0];
                                const compareAtPrice = firstVariant?.compareAtPrice ?? null;
                                const hasDiscount = Boolean(firstVariant && compareAtPrice && Number.parseFloat(compareAtPrice) > Number.parseFloat(firstVariant.price));
                                const checkboxId = `batch-select-${product.handle}`;

                                return (
                                    <label key={product.id} htmlFor={checkboxId} className={`flex cursor-pointer items-center gap-3.5 rounded-xl border-2 bg-white p-3.5 transition-colors ${isSelected ? "border-neutral-900" : "border-transparent hover:bg-neutral-50"}`}>
                                        <input id={checkboxId} type="checkbox" checked={isSelected} onChange={() => toggleProduct(product.id)} aria-label={`Välj ${product.title}`} className="sr-only" />
                                        <span aria-hidden="true" className={`flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors ${isSelected ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300 bg-white"}`}>
                                            {isSelected ? <Check className="size-3.5" strokeWidth={2.5} /> : null}
                                        </span>

                                        <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-neutral-100 p-1.5">
                                            {product.featuredImage ? (
                                                <Image src={product.featuredImage.url} alt={product.featuredImage.altText || product.title} width={48} height={48} loading="lazy" className="size-full object-contain" />
                                            ) : (
                                                <Package className="size-5 text-neutral-400" strokeWidth={1.75} />
                                            )}
                                        </div>

                                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                            <span className="truncate text-sm font-medium text-neutral-900">{product.title}</span>
                                            <span className="truncate text-sm text-neutral-600">
                                                {product.vendor} / {product.productType || "Ingen kategori"}{product.variants.length > 1 ? ` / ${product.variants.length} varianter` : ""}
                                            </span>
                                        </div>

                                        <div className="flex shrink-0 flex-col items-end gap-0.5 text-right">
                                            <div className="flex items-baseline gap-2 whitespace-nowrap">
                                                {hasDiscount && compareAtPrice ? (
                                                    <span className="text-sm text-neutral-500 line-through">{formatMoney(compareAtPrice, "SEK")}</span>
                                                ) : null}
                                                <span className="text-sm font-medium text-neutral-900">
                                                    {firstVariant ? formatMoney(firstVariant.price, "SEK") : "-"}
                                                </span>
                                            </div>
                                            <span className="text-sm text-neutral-600">{product.totalInventory} st</span>
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                    )}
                </section>

                <aside className="flex flex-col gap-6 rounded-2xl bg-neutral-100 p-6 xl:sticky xl:top-8 xl:col-span-5">
                    <div className="grid grid-cols-2 gap-2">
                        {ACTION_TABS.map((tab) => (
                            <button key={tab.id} type="button" onClick={() => { setActionType(tab.id); setError(null); }} className={`rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${actionType === tab.id ? "bg-neutral-900 text-white" : "bg-white text-neutral-700 hover:bg-neutral-200/70 hover:text-neutral-900"}`}>
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-col gap-4 rounded-xl bg-white p-5">
                        {actionType === "PRICE_ADJUST" ? (
                            <>
                                <div className="flex flex-col gap-1.5">
                                    <label htmlFor="batch-price-mode" className="text-sm font-medium text-neutral-900">Typ av prisjustering</label>
                                    <select id="batch-price-mode" value={priceMode} onChange={(e) => setPriceMode(e.target.value as PriceAdjustMode)} className="rounded-lg bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-900 focus:ring-2 focus:ring-neutral-900 focus:outline-none">
                                        <option value="sale-percent">Kampanj / Rea (-% och sätt ord. pris)</option>
                                        <option value="percent">Procentuell justering (+/- %)</option>
                                        <option value="fixed">Fast belopp (+/- kr)</option>
                                        <option value="clear-sale">Avsluta rea (återställ ordinarie pris)</option>
                                    </select>
                                </div>

                                {priceMode !== "clear-sale" ? (
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div className="flex flex-col gap-1.5">
                                            <label htmlFor="batch-price-amount" className="text-sm font-medium text-neutral-900">
                                                {priceMode === "sale-percent" ? "Rabatt (%)" : priceMode === "percent" ? "Ändring (%)" : "Belopp (kr)"}
                                            </label>
                                            <input id="batch-price-amount" type="number" step="1" value={priceAmount} onChange={(e) => setPriceAmount(e.target.value)} placeholder={priceMode === "sale-percent" ? "15" : "-10"} className="rounded-lg bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-900 focus:ring-2 focus:ring-neutral-900 focus:outline-none" />
                                        </div>

                                        <div className="flex flex-col gap-1.5">
                                            <label htmlFor="batch-price-rounding" className="text-sm font-medium text-neutral-900">Avrundning</label>
                                            <select id="batch-price-rounding" value={priceRounding} onChange={(e) => setPriceRounding(e.target.value as PriceRounding)} className="rounded-lg bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-900 focus:ring-2 focus:ring-neutral-900 focus:outline-none">
                                                <option value="nine">Sluta på 9 (t.ex. 499 kr)</option>
                                                <option value="whole">Heltal (kr)</option>
                                                <option value="none">Exakt värde</option>
                                            </select>
                                        </div>
                                    </div>
                                ) : null}
                            </>
                        ) : null}

                        {actionType === "INVENTORY_ADJUST" ? (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="flex flex-col gap-1.5">
                                    <label htmlFor="batch-inv-mode" className="text-sm font-medium text-neutral-900">Lageråtgärd</label>
                                    <select id="batch-inv-mode" value={inventoryMode} onChange={(e) => setInventoryMode(e.target.value as InventoryAdjustMode)} className="rounded-lg bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-900 focus:ring-2 focus:ring-neutral-900 focus:outline-none">
                                        <option value="delta">Justera saldo (+/-)</option>
                                        <option value="set">Sätt exakt antal</option>
                                    </select>
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <label htmlFor="batch-inv-value" className="text-sm font-medium text-neutral-900">Antal enheter</label>
                                    <input id="batch-inv-value" type="number" step="1" value={inventoryValue} onChange={(e) => setInventoryValue(e.target.value)} className="rounded-lg bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-900 focus:ring-2 focus:ring-neutral-900 focus:outline-none" />
                                </div>
                            </div>
                        ) : null}

                        {actionType === "COLLECTION_MOVE" ? (
                            <div className="flex flex-col gap-3">
                                <div className="flex flex-col gap-1.5">
                                    <label htmlFor="batch-target-category" className="text-sm font-medium text-neutral-900">Ny kategori (produkttyp)</label>
                                    <input id="batch-target-category" type="text" value={targetCategory} onChange={(e) => setTargetCategory(e.target.value)} placeholder="t.ex. Filament" className="rounded-lg bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:ring-2 focus:ring-neutral-900 focus:outline-none" />
                                </div>

                                <div className="flex flex-wrap gap-1.5">
                                    {categories.map((cat) => (
                                        <button key={cat} type="button" onClick={() => setTargetCategory(cat)} className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${targetCategory === cat ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200/80"}`}>
                                            {cat}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : null}

                        {actionType === "TAG_UPDATE" ? (
                            <>
                                <div className="flex flex-col gap-1.5">
                                    <label htmlFor="batch-tag-mode" className="text-sm font-medium text-neutral-900">Taggåtgärd</label>
                                    <select id="batch-tag-mode" value={tagMode} onChange={(e) => setTagMode(e.target.value as TagAdjustMode)} className="rounded-lg bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-900 focus:ring-2 focus:ring-neutral-900 focus:outline-none">
                                        <option value="add">Lägg till taggar</option>
                                        <option value="remove">Ta bort taggar</option>
                                        <option value="replace">Ersätt befintliga taggar</option>
                                    </select>
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <label htmlFor="batch-tag-input" className="text-sm font-medium text-neutral-900">Taggar (kommaseparerade)</label>
                                    <input id="batch-tag-input" type="text" value={tagInput} onChange={(e) => setTagInput(e.target.value)} placeholder="t.ex. kampanj, utvald" className="rounded-lg bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:ring-2 focus:ring-neutral-900 focus:outline-none" />
                                </div>
                            </>
                        ) : null}

                        <div className="flex flex-col gap-1.5 border-t border-neutral-200 pt-4">
                            <label htmlFor="batch-note" className="text-sm font-medium text-neutral-900">Logganteckning (valfri)</label>
                            <input id="batch-note" type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="t.ex. Helgkampanj på Bambu Lab PLA" className="rounded-lg bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:ring-2 focus:ring-neutral-900 focus:outline-none" />
                        </div>
                    </div>

                    <div className="flex flex-col gap-4 rounded-xl bg-white p-5">
                        <div className="flex items-baseline justify-between gap-3">
                            <h2 className="font-display text-lg font-medium text-neutral-900">Förhandsgranskning</h2>
                            <span className="text-sm text-neutral-600">{changedItems.length} ändringar</span>
                        </div>

                        {selectedProducts.length === 0 ? (
                            <p className="text-sm text-neutral-600">
                                Markera en eller flera produkter till vänster för att se exakt vad som ändras innan du kör.
                            </p>
                        ) : changedItems.length === 0 ? (
                            <p className="text-sm text-neutral-600">
                                Inga av de markerade produkterna påverkas av nuvarande inställning.
                            </p>
                        ) : (
                            <ul className="flex max-h-64 flex-col divide-y divide-neutral-100 overflow-y-auto pr-1">
                                {changedItems.map((item) => (
                                    <li key={`${item.productId}-${item.variantId ?? "p"}`} className="flex flex-col gap-1 py-2.5 first:pt-0 last:pb-0">
                                        <span className="truncate text-sm font-medium text-neutral-900">
                                            {item.productTitle}{item.variantTitle ? ` / ${item.variantTitle}` : ""}
                                        </span>
                                        <div className="flex flex-wrap items-center gap-2 text-sm">
                                            <span className="text-neutral-500">{item.beforeLabel}</span>
                                            <ArrowRight className="size-3.5 shrink-0 text-neutral-400" strokeWidth={2} />
                                            <span className="font-medium text-neutral-900">{item.afterLabel}</span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <button type="button" disabled={changedItems.length === 0 || executing} onClick={handleExecute} className="flex w-full items-center justify-center rounded-xl bg-neutral-900 px-6 py-3.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40">
                        {executing ? "Uppdaterar i Shopify..." : `Kör batch-uppdatering (${changedItems.length})`}
                    </button>
                </aside>
            </div>
        </div>
    );
}