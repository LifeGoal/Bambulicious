import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ProductDetail } from "@/components/product/ProductDetail";
import { ProductDescription } from "@/components/product/ProductDescription";
import { ProductSpecs } from "@/components/product/ProductSpecs";
import { ProductCard } from "@/components/catalog/ProductCard";
import { getProductByHandle, getProductPageData, getShopAndCategories } from "@/lib/shopify/storefront";
import type { ProductPageProps } from "@/types/components";

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
    const { handle } = await params;
    try {
        const [{ shop }, product] = await Promise.all([getShopAndCategories(), getProductByHandle(handle)]);
        if (!product) return { title: `${shop.name} - Produkt saknas` };
        return {
            title: `${shop.name} - ${product.title}`,
            description: product.description.slice(0, 155) || `${product.title} från ${product.vendor}`,
        };
    } catch {
        return { title: `Bambulicious - Produkt` };
    }
}

export default async function ProductPage({ params }: ProductPageProps) {
    const { handle } = await params;
    const { shop, categories, product, relatedProducts } = await getProductPageData(handle);

    if (!product) notFound();

    return (
        <div className="flex min-h-screen flex-col bg-white">
            <Header shopName={shop.name} categories={categories} solid />

            <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-16 px-6 pt-28 pb-24 lg:px-12">
                <nav aria-label="Brödsmulor" className="flex flex-wrap items-center gap-2 text-sm text-neutral-500">
                    <Link href="/products" className="transition-colors hover:text-neutral-900">
                        Sortiment
                    </Link>
                    {product.productType ? (
                        <>
                            <span>/</span>
                            <Link href={`/products?kategori=${encodeURIComponent(product.productType)}`} className="transition-colors hover:text-neutral-900">
                                {product.productType}
                            </Link>
                        </>
                    ) : null}
                    <span>/</span>
                    <span className="text-neutral-900">{product.title}</span>
                </nav>

                <ProductDetail product={product} shop={shop} />

                <ProductDescription descriptionHtml={product.descriptionHtml} description={product.description} />

                <ProductSpecs specifications={product.specifications} />

                {relatedProducts.length > 0 ? (
                    <section className="flex flex-col gap-8 border-t border-neutral-200 pt-16">
                        <div className="flex items-baseline justify-between gap-4">
                            <h2 className="font-display text-2xl font-normal tracking-tight text-neutral-900 sm:text-3xl">
                                Liknande produkter
                            </h2>
                            {product.productType ? (
                                <Link href={`/products?kategori=${encodeURIComponent(product.productType)}`} className="group flex shrink-0 items-center gap-1.5 text-sm text-neutral-600 transition-colors hover:text-neutral-900">
                                    <span>Visa alla</span>
                                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" strokeWidth={1.5} />
                                </Link>
                            ) : null}
                        </div>

                        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                            {relatedProducts.map((item) => <ProductCard key={item.id} product={item} />)}
                        </div>
                    </section>
                ) : null}
            </main>
            <Footer shopName={shop.name} categories={categories} />
        </div>
    );
}