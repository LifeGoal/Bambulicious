import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = {
    title: "Bambulicious - Skapa konto",
    description: "Skapa ett kundkonto hos Bambulicious.",
};

export default async function RegisterPage() {
    const user = await getCurrentUser();
    if (user) redirect("/profile");

    return (
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 pt-32 pb-24 lg:px-12">
            <AuthForm mode="register" />
        </div>
    );
}