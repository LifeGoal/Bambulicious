import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getOrdersByEmail } from "@/lib/shopify/admin";
import { ProfileOverview } from "@/components/profile/ProfileOverview";

export const metadata: Metadata = {
    title: "Bambulicious - Min profil",
    description: "Se dina kontouppgifter och dina beställningar hos Bambulicious.",
};

export default async function ProfilePage() {
    const user = await getCurrentUser();
    if (!user) redirect("/login");

    const { orders, error } = await getOrdersByEmail(user.email);

    return (
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-6 pt-32 pb-24 lg:px-12">
            <ProfileOverview user={user} orders={orders} ordersError={error} />
        </div>
    );
}