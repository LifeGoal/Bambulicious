import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = {
    title: "Bambulicious - Logga in",
    description: "Logga in på ditt konto hos Bambulicious.",
};

export default async function LoginPage() {
    const user = await getCurrentUser();
    if (user) redirect("/profile");

    return (
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 pt-32 pb-24 lg:px-12">
            <AuthForm mode="login" />
        </div>
    );
}