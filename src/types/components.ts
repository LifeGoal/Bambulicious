import type { AdminOrderSummary, CustomerOrder, FeaturedCategorySection, PageInfo, ProductSpecification, ShopInfo, StoreCart, StoreProduct } from "./shopify";
import type { AdminUserRow, BatchJobDetail, BatchJobLogEntry, SessionUser } from "./db";
import type { BatchProduct } from "./batch";

export type SortOption = "default" | "price-asc" | "price-desc" | "title-asc";
export type AuthMode = "login" | "register";

export interface HeaderProps {
    shopName: string;
    categories: string[];
    solid?: boolean;
    user?: SessionUser | null;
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

export interface CartContextValue {
    cart: StoreCart | null;
    isOpen: boolean;
    isBusy: boolean;
    error: string | null;
    openCart: () => void;
    closeCart: () => void;
    addItem: (merchandiseId: string, quantity?: number) => Promise<void>;
    updateQuantity: (lineId: string, quantity: number) => Promise<void>;
    removeItem: (lineId: string) => Promise<void>;
}

export interface CartProviderProps {
    children: React.ReactNode;
}

export interface AuthFormProps {
    mode: AuthMode;
}

export interface ProfileOverviewProps {
    user: SessionUser;
    orders: CustomerOrder[];
    ordersError?: string | null;
}

export interface OrderHistoryListProps {
    orders: CustomerOrder[];
    userEmail: string;
    error?: string | null;
}

export interface UserAvatarProps {
    size?: "sm" | "md" | "lg";
    tone?: "light" | "dark";
}

export interface AdminShellProps {
    user: SessionUser;
    children: React.ReactNode;
}

export interface AdminOrdersManagerProps {
    initialOrders: AdminOrderSummary[];
    error?: string | null;
}

export interface AdminUsersManagerProps {
    initialUsers: AdminUserRow[];
    currentUserId: string;
}

export interface AdminUserRouteContext {
    params: Promise<{ id: string }>;
}

export interface BatchStudioProps {
    initialProducts: BatchProduct[];
    categories: string[];
    vendors: string[];
    locationName: string | null;
}

export interface AdminLogsManagerProps {
    initialJobs: BatchJobLogEntry[];
}

export interface AdminLogDetailViewProps {
    job: BatchJobDetail;
}

export interface AdminLogRouteContext {
    params: Promise<{ id: string }>;
}