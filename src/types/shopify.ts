export interface Money {
    amount: string;
    currencyCode: string;
}

export interface ProductImage {
    url: string;
    altText: string | null;
    width: number | null;
    height: number | null;
}

export interface ProductOption {
    id: string;
    name: string;
    values: string[];
}

export interface ProductSpecification {
    label: string;
    value: string;
}

export interface ProductVariant {
    id: string;
    title: string;
    availableForSale: boolean;
    quantityAvailable: number | null;
    price: Money;
    compareAtPrice: Money | null;
    selectedOptions: { name: string; value: string }[];
    image: ProductImage | null;
}

export interface StoreProduct {
    id: string;
    handle: string;
    title: string;
    description: string;
    descriptionHtml: string;
    vendor: string;
    productType: string;
    tags: string[];
    availableForSale: boolean;
    featuredImage: ProductImage | null;
    images: ProductImage[];
    options: ProductOption[];
    specifications: ProductSpecification[];
    priceRange: { minVariantPrice: Money; maxVariantPrice: Money };
    variants: ProductVariant[];
}

export interface ShopPolicy {
    title: string;
    body: string;
}

export interface ShopInfo {
    name: string;
    description: string | null;
    shippingPolicy?: ShopPolicy | null;
    refundPolicy?: ShopPolicy | null;
}

export interface CartLine {
    id: string;
    quantity: number;
    cost: { totalAmount: Money };
    merchandise: {
        id: string;
        title: string;
        price: Money;
        image: ProductImage | null;
        product: { id: string; handle: string; title: string; vendor: string };
    };
}

export interface StoreCart {
    id: string;
    checkoutUrl: string;
    totalQuantity: number;
    cost: { subtotalAmount: Money; totalAmount: Money };
    lines: CartLine[];
}

export interface RawCart {
    id: string;
    checkoutUrl: string;
    totalQuantity: number;
    cost: { subtotalAmount: Money; totalAmount: Money };
    lines: { nodes: CartLine[] };
}

export interface FeaturedCategorySection {
    category: string;
    products: StoreProduct[];
}

export interface PageInfo {
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    startCursor: string | null;
    endCursor: string | null;
}

export interface CatalogQueryParams {
    pageSize?: number;
    category?: string;
    vendor?: string;
    search?: string;
    sort?: string;
    after?: string;
    before?: string;
}

export interface GraphQLResponse<T> {
    data?: T;
    errors?: { message: string }[];
}

export interface RawProductNode {
    id: string;
    handle: string;
    title: string;
    description: string;
    descriptionHtml: string;
    vendor: string;
    productType: string;
    tags: string[];
    availableForSale: boolean;
    featuredImage: ProductImage | null;
    images: { nodes: ProductImage[] };
    options: ProductOption[];
    specMetafield: { value: string } | null;
    priceRange: { minVariantPrice: Money; maxVariantPrice: Money };
    variants: { nodes: ProductVariant[] };
}

export interface MoneyBag {
    shopMoney: Money;
}

export interface OrderLineItem {
    id: string;
    title: string;
    variantTitle: string | null;
    quantity: number;
    productHandle: string | null;
    image: ProductImage | null;
    originalTotal: Money;
    discountedTotal: Money;
}

export interface CustomerOrder {
    id: string;
    name: string;
    email: string | null;
    createdAt: string;
    cancelledAt: string | null;
    financialStatus: string | null;
    fulfillmentStatus: string | null;
    totalPrice: Money;
    subtotalPrice: Money;
    shippingPrice: Money;
    statusPageUrl: string | null;
    lineItems: OrderLineItem[];
}

export interface CustomerOrdersResult {
    orders: CustomerOrder[];
    error: string | null;
}

export interface RawAdminOrderLineItem {
    id: string;
    title: string;
    variantTitle: string | null;
    quantity: number;
    image: ProductImage | null;
    originalTotalSet: MoneyBag;
    discountedTotalSet: MoneyBag;
    product: { handle: string } | null;
}

export interface RawAdminOrderNode {
    id: string;
    name: string;
    email: string | null;
    createdAt: string;
    cancelledAt: string | null;
    displayFinancialStatus: string | null;
    displayFulfillmentStatus: string | null;
    statusPageUrl: string | null;
    totalPriceSet: MoneyBag;
    subtotalPriceSet: MoneyBag | null;
    totalShippingPriceSet: MoneyBag | null;
    lineItems: { nodes: RawAdminOrderLineItem[] };
}

export interface AdminTokenCache {
    token: string;
    expiresAt: number;
}

export interface OrderAddress {
    name: string | null;
    company: string | null;
    address1: string | null;
    address2: string | null;
    zip: string | null;
    city: string | null;
    country: string | null;
    phone: string | null;
}

export interface AdminOrderSummary extends CustomerOrder {
    numericId: string;
    customerName: string | null;
    billingAddress: OrderAddress | null;
    shippingAddress: OrderAddress | null;
    note: string | null;
    tags: string[];
    shopifyAdminUrl: string;
}

export interface AdminOrdersResult {
    orders: AdminOrderSummary[];
    error: string | null;
}

export interface AdminProductSummary {
    id: string;
    handle: string;
    title: string;
    vendor: string;
    productType: string;
    status: string;
    totalInventory: number;
    featuredImage: ProductImage | null;
}

export interface AdminInventoryOverview {
    totalProducts: number;
    outOfStockCount: number;
    lowStockProducts: AdminProductSummary[];
}

export interface RawAdminFullOrderNode extends RawAdminOrderNode {
    note: string | null;
    tags: string[];
    billingAddress: OrderAddress | null;
    shippingAddress: OrderAddress | null;
}

export interface RawAdminProductNode {
    id: string;
    handle: string;
    title: string;
    vendor: string;
    productType: string;
    status: string;
    totalInventory: number;
    featuredImage: ProductImage | null;
}