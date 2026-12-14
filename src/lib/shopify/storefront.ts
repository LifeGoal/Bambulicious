import type { ShopInfo, StoreProduct } from "./types";

interface GraphQLResponse<T> {
    data?: T;
    errors?: { message: string }[];
}

function getStorefrontConfig() {
    const rawDomain = process.env.SHOPIFY_STORE_DOMAIN ?? "";
    const domain = rawDomain.replace(/^https?:\/\//, "").replace(/\/+$/, "").trim();
    const apiVersion = process.env.SHOPIFY_API_VERSION?.trim() || "2026-10";
    const privateToken = process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN?.trim() ?? "";

    return {
        domain,
        privateToken,
        endpoint: `https://${domain}/api/${apiVersion}/graphql.json`,
    };
}

export async function shopifyStorefrontFetch<T>(query: string, variables?: Record<string, unknown>, revalidate = 30): Promise<T> {
    const { domain, privateToken, endpoint } = getStorefrontConfig();
    if (!domain || !privateToken) throw new Error("SHOPIFY_STORE_DOMAIN eller SHOPIFY_STOREFRONT_PRIVATE_TOKEN saknas i .env.local");

    const response = await fetch(endpoint, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Shopify-Storefront-Private-Token": privateToken,
        },
        body: JSON.stringify({ query, variables }),
        next: { revalidate },
    });

    if (!response.ok) {
        const body = await response.text();
        throw new Error(`Shopify Storefront API fel (${response.status}): ${body.slice(0, 200)}`);
    }

    const json = (await response.json()) as GraphQLResponse<T>;
    if (json.errors?.length) throw new Error(json.errors.map((error) => error.message).join(", "));
    if (!json.data) throw new Error("Shopify Storefront API returnerade tom data.");

    return json.data;
}

const STORE_HOME_QUERY = `
    query GetStoreHomeData($first: Int!) {
        shop {
            name
            description
        }
        products(first: $first) {
            nodes {
                id
                handle
                title
                description
                vendor
                productType
                tags
                availableForSale
                featuredImage {
                    url
                    altText
                    width
                    height
                }
                images(first: 6) {
                    nodes {
                        url
                        altText
                        width
                        height
                    }
                }
                priceRange {
                    minVariantPrice {
                        amount
                        currencyCode
                    }
                    maxVariantPrice {
                        amount
                        currencyCode
                    }
                }
                variants(first: 20) {
                    nodes {
                        id
                        title
                        availableForSale
                        quantityAvailable
                        price {
                            amount
                            currencyCode
                        }
                        compareAtPrice {
                            amount
                            currencyCode
                        }
                        selectedOptions {
                            name
                            value
                        }
                        image {
                            url
                            altText
                            width
                            height
                        }
                    }
                }
            }
        }
    }
`;

interface RawProductNode {
    id: string;
    handle: string;
    title: string;
    description: string;
    vendor: string;
    productType: string;
    tags: string[];
    availableForSale: boolean;
    featuredImage: StoreProduct["featuredImage"];
    images: { nodes: StoreProduct["images"] };
    priceRange: StoreProduct["priceRange"];
    variants: { nodes: StoreProduct["variants"] };
}

export async function getStoreHomeData(first = 100): Promise<{ shop: ShopInfo; products: StoreProduct[]; categories: string[]; }> {
    const data = await shopifyStorefrontFetch<{ shop: ShopInfo; products: { nodes: RawProductNode[] }; }>(STORE_HOME_QUERY, { first });

    const products: StoreProduct[] = data.products.nodes.map((node) => ({
        id: node.id,
        handle: node.handle,
        title: node.title,
        description: node.description,
        vendor: node.vendor,
        productType: node.productType,
        tags: node.tags,
        availableForSale: node.availableForSale,
        featuredImage: node.featuredImage,
        images: node.images.nodes,
        priceRange: node.priceRange,
        variants: node.variants.nodes,
    }));

    const categorySet = new Set<string>();
    for (const product of products) {
        if (product.productType.trim()) categorySet.add(product.productType.trim());
    }

    return {
        shop: data.shop,
        products,
        categories: [...categorySet],
    };
}

export function selectHeroProducts(products: StoreProduct[], limit = 6): StoreProduct[] {
    const taggedHero = products.filter((p) => p.tags.some((t) => t.toLowerCase() === "hero"));
    if (taggedHero.length > 0) return taggedHero.slice(0, limit);

    const printers = products.filter((p) => p.productType.toLowerCase() === "3d-skrivare");
    const pool = printers.length > 0 ? printers : products;

    return pool.slice(0, limit);
}

export function formatMoney(amount: string, currencyCode: string): string {
    const value = Number.parseFloat(amount);
    if (Number.isNaN(value)) return `0 ${currencyCode}`;
    const formatted = new Intl.NumberFormat("sv-SE", { maximumFractionDigits: value % 1 === 0 ? 0 : 2 }).format(value);

    return currencyCode === "SEK" ? `${formatted} kr` : `${formatted} ${currencyCode}`;
}