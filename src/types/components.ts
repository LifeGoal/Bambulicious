import type { FeaturedCategorySection, PageInfo, StoreProduct } from "./shopify";

export type SortOption = "default" | "price-asc" | "price-desc" | "title-asc";

export interface HeaderProps {
    shopName: string;
    categories: string[];
    solid?: boolean;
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
}

export interface ProductPageProps {
    params: Promise<{ handle: string }>;
}

export interface ProductDetailProps {
    product: StoreProduct;
}

export interface ProductPageProps {
    params: Promise<{ handle: string }>;
}