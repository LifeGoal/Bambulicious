import type { FeaturedCategorySection, PageInfo, ProductSpecification, ShopInfo, StoreProduct } from "./shopify";

export type SortOption = "default" | "price-asc" | "price-desc" | "title-asc";

export interface HeaderProps {
    shopName: string;
    categories: string[];
    solid?: boolean;
}

export interface FooterProps {
    shopName: string;
    categories: string[];
}

export interface HeroProps {
    products: StoreProduct[];
}

export interface FeaturedCategoriesProps {
    sections: FeaturedCategorySection[];
}

export interface ProductCardProps {
    product: StoreProduct;
}

export interface ProductCatalogProps {
    products: StoreProduct[];
    categories: string[];
    vendors: string[];
    pageInfo: PageInfo;
    currentPage: number;
    pageSize: number;
    selectedCategory: string;
    selectedVendor: string;
    searchQuery: string;
    sortBy: SortOption;
    autoFocusSearch?: boolean;
}

export interface ProductsPageProps {
    searchParams: Promise<{
        kategori?: string;
        marke?: string;
        q?: string;
        sort?: string;
        after?: string;
        before?: string;
        sida?: string;
        sok?: string;
    }>;
}

export interface ProductDetailProps {
    product: StoreProduct;
    shop?: ShopInfo;
}

export interface ProductInfoItem {
    id: string;
    title: string;
    body: string;
    isHtml?: boolean;
}

export interface ProductDescriptionProps {
    descriptionHtml: string;
    description: string;
}

export interface SafeHtmlProps {
    html: string;
    className?: string;
}

export interface SafeHtmlBlock {
    type: "heading" | "paragraph" | "list";
    text?: string;
    items?: string[];
}

export interface ProductSpecsProps {
    specifications: ProductSpecification[];
}

export interface ProductPageProps {
    params: Promise<{ handle: string }>;
}