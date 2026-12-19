import type { CatalogQueryParams, FeaturedCategorySection, GraphQLResponse, PageInfo, ProductSpecification, RawCart, RawProductNode, ShopInfo, StoreCart, StoreProduct } from "@/types/shopify";

function getStorefrontConfig() {
    const domain = (process.env.SHOPIFY_STORE_DOMAIN ?? "").replace(/^https?:\/\//, "").replace(/\/+$/, "").trim();
    const apiVersion = process.env.SHOPIFY_API_VERSION?.trim() || "2026-10";
    const privateToken = process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN?.trim() ?? "";

    return { domain, privateToken, endpoint: `https://${domain}/api/${apiVersion}/graphql.json` };
}

export async function shopifyStorefrontFetch<T>(query: string, variables?: Record<string, unknown>, revalidate = 30): Promise<T> {
    const { domain, privateToken, endpoint } = getStorefrontConfig();
    if (!domain || !privateToken) throw new Error("SHOPIFY_STORE_DOMAIN eller SHOPIFY_STOREFRONT_PRIVATE_TOKEN saknas i .env.local");

    const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Shopify-Storefront-Private-Token": privateToken },
        body: JSON.stringify({ query, variables }),
        ...(revalidate === 0 ? { cache: "no-store" as const } : { next: { revalidate } }),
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

const PRODUCT_FIELDS_FRAGMENT = `
    fragment ProductFields on Product {
        id
        handle
        title
        description
        descriptionHtml
        vendor
        productType
        tags
        availableForSale
        featuredImage { url altText width height }
        images(first: 10) { nodes { url altText width height } }
        options { id name values }
        specMetafield: metafield(namespace: "custom", key: "specifikationer") { value }
        priceRange {
            minVariantPrice { amount currencyCode }
            maxVariantPrice { amount currencyCode }
        }
        variants(first: 30) {
            nodes {
                id
                title
                availableForSale
                quantityAvailable
                price { amount currencyCode }
                compareAtPrice { amount currencyCode }
                selectedOptions { name value }
                image { url altText width height }
            }
        }
    }
`;

const SHOP_AND_CATEGORIES_QUERY = `
    query GetShopAndCategories {
        shop {
            name
            description
            shippingPolicy { title body }
            refundPolicy { title body }
        }
        productTypes(first: 25) { nodes }
    }
`;

const VENDORS_QUERY = `
    query GetStoreVendors {
        products(first: 250) {
            nodes { vendor }
        }
    }
`;

const PRODUCTS_BY_QUERY = `
    ${PRODUCT_FIELDS_FRAGMENT}
    query GetProductsByQuery($first: Int!, $query: String) {
        products(first: $first, query: $query) {
            nodes { ...ProductFields }
        }
    }
`;

const PRODUCT_BY_HANDLE_QUERY = `
    ${PRODUCT_FIELDS_FRAGMENT}
    query GetProductByHandle($handle: String!) {
        product(handle: $handle) { ...ProductFields }
    }
`;

const PAGINATED_PRODUCTS_QUERY = `
    ${PRODUCT_FIELDS_FRAGMENT}
    query GetPaginatedProducts($first: Int, $last: Int, $after: String, $before: String, $query: String, $sortKey: ProductSortKeys, $reverse: Boolean) {
        products(first: $first, last: $last, after: $after, before: $before, query: $query, sortKey: $sortKey, reverse: $reverse) {
            pageInfo { hasNextPage hasPreviousPage startCursor endCursor }
            nodes { ...ProductFields }
        }
    }
`;

function parseSpecifications(metafield: { value: string } | null): ProductSpecification[] {
    if (!metafield?.value) return [];
    try {
        const parsed = JSON.parse(metafield.value);
        if (!Array.isArray(parsed)) return [];
        const specs: ProductSpecification[] = [];
        for (const entry of parsed) {
            if (typeof entry !== "string") continue;
            const colonIndex = entry.indexOf(":");
            if (colonIndex <= 0) continue;
            const label = entry.slice(0, colonIndex).trim();
            const value = entry.slice(colonIndex + 1).trim();
            if (label && value) specs.push({ label, value });
        }
        return specs;
    } catch {
        return [];
    }
}

function mapProduct(node: RawProductNode): StoreProduct {
    return {
        id: node.id,
        handle: node.handle,
        title: node.title,
        description: node.description,
        descriptionHtml: node.descriptionHtml,
        vendor: node.vendor,
        productType: node.productType,
        tags: node.tags,
        availableForSale: node.availableForSale,
        featuredImage: node.featuredImage,
        images: node.images.nodes,
        options: node.options,
        specifications: parseSpecifications(node.specMetafield),
        priceRange: node.priceRange,
        variants: node.variants.nodes,
    };
}

function escapeQueryValue(value: string): string {
    return value.replace(/["\\]/g, "").trim();
}

function buildProductQuery({ category, vendor, search }: Pick<CatalogQueryParams, "category" | "vendor" | "search">): string | undefined {
    const clauses: string[] = [];
    if (category) clauses.push(`product_type:"${escapeQueryValue(category)}"`);
    if (vendor) clauses.push(`vendor:"${escapeQueryValue(vendor)}"`);
    if (search) {
        const cleaned = escapeQueryValue(search);
        if (cleaned) clauses.push(cleaned);
    }
    return clauses.length > 0 ? clauses.join(" AND ") : undefined;
}

function mapSortOption(sort?: string, hasSearch = false): { sortKey: string; reverse: boolean } {
    if (sort === "price-asc") return { sortKey: "PRICE", reverse: false };
    if (sort === "price-desc") return { sortKey: "PRICE", reverse: true };
    if (sort === "title-asc") return { sortKey: "TITLE", reverse: false };
    return { sortKey: hasSearch ? "RELEVANCE" : "ID", reverse: false };
}

export async function getShopAndCategories(): Promise<{ shop: ShopInfo; categories: string[] }> {
    const data = await shopifyStorefrontFetch<{ shop: ShopInfo; productTypes: { nodes: string[] } }>(SHOP_AND_CATEGORIES_QUERY, undefined, 60);
    const categories = data.productTypes.nodes.map((type) => type.trim()).filter(Boolean);
    return { shop: data.shop, categories };
}

export async function getStoreVendors(): Promise<string[]> {
    const data = await shopifyStorefrontFetch<{ products: { nodes: { vendor: string }[] } }>(VENDORS_QUERY, undefined, 300);
    const vendorSet = new Set<string>();
    for (const node of data.products.nodes) {
        if (node.vendor.trim()) vendorSet.add(node.vendor.trim());
    }
    return [...vendorSet];
}

export async function getProducts(first = 20, query?: string): Promise<StoreProduct[]> {
    const data = await shopifyStorefrontFetch<{ products: { nodes: RawProductNode[] } }>(PRODUCTS_BY_QUERY, { first, query: query || undefined }, 30);
    return data.products.nodes.map(mapProduct);
}

export async function getProductByHandle(handle: string): Promise<StoreProduct | null> {
    const data = await shopifyStorefrontFetch<{ product: RawProductNode | null }>(PRODUCT_BY_HANDLE_QUERY, { handle }, 30);
    return data.product ? mapProduct(data.product) : null;
}

export async function getProductPageData(handle: string): Promise<{ shop: ShopInfo; categories: string[]; product: StoreProduct | null; relatedProducts: StoreProduct[] }> {
    const [{ shop, categories }, product] = await Promise.all([getShopAndCategories(), getProductByHandle(handle)]);
    if (!product) return { shop, categories, product: null, relatedProducts: [] };

    const categoryQuery = product.productType ? `product_type:"${escapeQueryValue(product.productType)}"` : undefined;
    const candidates = await getProducts(5, categoryQuery);
    const relatedProducts = candidates.filter((item) => item.id !== product.id).slice(0, 4);

    return { shop, categories, product, relatedProducts };
}

export async function getHomeShowcaseData(perCategory = 4): Promise<{ shop: ShopInfo; categories: string[]; heroProducts: StoreProduct[]; sections: FeaturedCategorySection[] }> {
    const { shop, categories } = await getShopAndCategories();

    const [taggedHero, fallbackPrinters, ...categoryResults] = await Promise.all([
        getProducts(6, "tag:Hero"),
        getProducts(6, 'product_type:"3D-skrivare"'),
        ...categories.map((category) => getProducts(perCategory, `product_type:"${escapeQueryValue(category)}"`)),
    ]);

    const heroProducts = taggedHero.length > 0 ? taggedHero : fallbackPrinters.length > 0 ? fallbackPrinters : categoryResults.flat().slice(0, 6);
    const sections: FeaturedCategorySection[] = categories.map((category, index) => ({ category, products: categoryResults[index] ?? [] })).filter((section) => section.products.length > 0);

    return { shop, categories, heroProducts, sections };
}

export async function getCatalogPageData(params: CatalogQueryParams = {}): Promise<{ shop: ShopInfo; categories: string[]; vendors: string[]; products: StoreProduct[]; pageInfo: PageInfo }> {
    const pageSize = params.pageSize ?? 20;
    const query = buildProductQuery(params);
    const { sortKey, reverse } = mapSortOption(params.sort, Boolean(params.search));
    const isBackward = Boolean(params.before);

    const [{ shop, categories }, vendors, catalogData] = await Promise.all([
        getShopAndCategories(),
        getStoreVendors(),
        shopifyStorefrontFetch<{ products: { pageInfo: PageInfo; nodes: RawProductNode[] } }>(
            PAGINATED_PRODUCTS_QUERY,
            {
                first: isBackward ? undefined : pageSize,
                last: isBackward ? pageSize : undefined,
                after: isBackward ? undefined : params.after || undefined,
                before: isBackward ? params.before : undefined,
                query,
                sortKey,
                reverse,
            },
            30
        ),
    ]);

    return {
        shop,
        categories,
        vendors,
        products: catalogData.products.nodes.map(mapProduct),
        pageInfo: catalogData.products.pageInfo,
    };
}

export function formatMoney(amount: string, currencyCode: string): string {
    const value = Number.parseFloat(amount);
    if (Number.isNaN(value)) return `0 ${currencyCode}`;
    const formatted = new Intl.NumberFormat("sv-SE", { maximumFractionDigits: value % 1 === 0 ? 0 : 2 }).format(value);
    return currencyCode === "SEK" ? `${formatted} kr` : `${formatted} ${currencyCode}`;
}

const CART_FIELDS_FRAGMENT = `
    fragment CartFields on Cart {
        id
        checkoutUrl
        totalQuantity
        cost {
            subtotalAmount { amount currencyCode }
            totalAmount { amount currencyCode }
        }
        lines(first: 50) {
            nodes {
                id
                quantity
                cost { totalAmount { amount currencyCode } }
                merchandise {
                    ... on ProductVariant {
                        id
                        title
                        price { amount currencyCode }
                        image { url altText width height }
                        product { id handle title vendor }
                    }
                }
            }
        }
    }
`;

function mapCart(raw: RawCart): StoreCart {
    return {
        id: raw.id,
        checkoutUrl: raw.checkoutUrl,
        totalQuantity: raw.totalQuantity,
        cost: raw.cost,
        lines: raw.lines.nodes,
    };
}

export async function getCart(cartId: string): Promise<StoreCart | null> {
    const data = await shopifyStorefrontFetch<{ cart: RawCart | null }>(
        `${CART_FIELDS_FRAGMENT} query GetCart($cartId: ID!) { cart(id: $cartId) { ...CartFields } }`,
        { cartId },
        0
    );
    return data.cart ? mapCart(data.cart) : null;
}

export async function createCart(lines: { merchandiseId: string; quantity: number }[] = []): Promise<StoreCart> {
    const data = await shopifyStorefrontFetch<{ cartCreate: { cart: RawCart | null; userErrors: { message: string }[] } }>(
        `${CART_FIELDS_FRAGMENT} mutation CartCreate($lines: [CartLineInput!]) { cartCreate(input: { lines: $lines }) { cart { ...CartFields } userErrors { message } } }`,
        { lines },
        0
    );
    if (data.cartCreate.userErrors.length) throw new Error(data.cartCreate.userErrors.map((e) => e.message).join(", "));
    if (!data.cartCreate.cart) throw new Error("Kunde inte skapa varukorg.");
    return mapCart(data.cartCreate.cart);
}

export async function addCartLines(cartId: string, lines: { merchandiseId: string; quantity: number }[]): Promise<StoreCart> {
    const data = await shopifyStorefrontFetch<{ cartLinesAdd: { cart: RawCart | null; userErrors: { message: string }[] } }>(
        `${CART_FIELDS_FRAGMENT} mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) { cartLinesAdd(cartId: $cartId, lines: $lines) { cart { ...CartFields } userErrors { message } } }`,
        { cartId, lines },
        0
    );
    if (data.cartLinesAdd.userErrors.length) throw new Error(data.cartLinesAdd.userErrors.map((e) => e.message).join(", "));
    if (!data.cartLinesAdd.cart) throw new Error("Kunde inte lägga till i varukorgen.");
    return mapCart(data.cartLinesAdd.cart);
}

export async function updateCartLines(cartId: string, lines: { id: string; quantity: number }[]): Promise<StoreCart> {
    const data = await shopifyStorefrontFetch<{ cartLinesUpdate: { cart: RawCart | null; userErrors: { message: string }[] } }>(
        `${CART_FIELDS_FRAGMENT} mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) { cartLinesUpdate(cartId: $cartId, lines: $lines) { cart { ...CartFields } userErrors { message } } }`,
        { cartId, lines },
        0
    );
    if (data.cartLinesUpdate.userErrors.length) throw new Error(data.cartLinesUpdate.userErrors.map((e) => e.message).join(", "));
    if (!data.cartLinesUpdate.cart) throw new Error("Kunde inte uppdatera varukorgen.");
    return mapCart(data.cartLinesUpdate.cart);
}

export async function removeCartLines(cartId: string, lineIds: string[]): Promise<StoreCart> {
    const data = await shopifyStorefrontFetch<{ cartLinesRemove: { cart: RawCart | null; userErrors: { message: string }[] } }>(
        `${CART_FIELDS_FRAGMENT} mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!) { cartLinesRemove(cartId: $cartId, lineIds: $lineIds) { cart { ...CartFields } userErrors { message } } }`,
        { cartId, lineIds },
        0
    );
    if (data.cartLinesRemove.userErrors.length) throw new Error(data.cartLinesRemove.userErrors.map((e) => e.message).join(", "));
    if (!data.cartLinesRemove.cart) throw new Error("Kunde inte ta bort produkten.");
    return mapCart(data.cartLinesRemove.cart);
}