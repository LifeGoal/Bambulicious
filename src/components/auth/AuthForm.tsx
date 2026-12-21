"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AuthFormProps } from "@/types/components";

export function AuthForm({ mode }: AuthFormProps) {
    const router = useRouter();
    const isLogin = mode === "login";
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError(null);
        setSubmitting(true);

        try {
            const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";
            const payload = isLogin ? { email, password } : { name, email, password };
            const res = await fetch(endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = (await res.json()) as { error?: string };
            if (!res.ok) throw new Error(data.error || "Något gick fel.");
            router.push("/profile");
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Kunde inte slutföra begäran.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="mx-auto flex w-full max-w-md flex-col gap-8">
            <div className="flex flex-col gap-2 text-center">
                <h1 className="font-display text-3xl font-normal tracking-tight text-neutral-900 sm:text-4xl">
                    {isLogin ? "Logga in" : "Skapa konto"}
                </h1>
                <p className="text-sm text-neutral-600">
                    {isLogin ? "Logga in för att se din profil och dina beställningar." : "Skapa ett konto med samma e-postadress som i kassan för att koppla dina ordrar."}
                </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5 rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
                {error ? (
                    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {error}
                    </div>
                ) : null}

                {!isLogin ? (
                    <div className="flex flex-col gap-1.5">
                        <label htmlFor="auth-name" className="text-sm font-medium text-neutral-900">Namn</label>
                        <input id="auth-name" type="text" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="För- och efternamn" className="rounded-lg bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:ring-2 focus:ring-neutral-900 focus:outline-none" />
                    </div>
                ) : null}

                <div className="flex flex-col gap-1.5">
                    <label htmlFor="auth-email" className="text-sm font-medium text-neutral-900">E-postadress</label>
                    <input id="auth-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="namn@exempel.se" className="rounded-lg bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:ring-2 focus:ring-neutral-900 focus:outline-none" />
                </div>

                <div className="flex flex-col gap-1.5">
                    <label htmlFor="auth-password" className="text-sm font-medium text-neutral-900">Lösenord</label>
                    <input id="auth-password" type="password" required minLength={isLogin ? 1 : 8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={isLogin ? "current-password" : "new-password"} placeholder={isLogin ? "Ditt lösenord" : "Minst 8 tecken"} className="rounded-lg bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:ring-2 focus:ring-neutral-900 focus:outline-none" />
                </div>

                <button type="submit" disabled={submitting} className="flex w-full items-center justify-center rounded-xl bg-neutral-900 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50">
                    {submitting ? "Vänta..." : isLogin ? "Logga in" : "Skapa konto"}
                </button>
            </form>

            <p className="flex flex-col gap-1 text-center text-sm text-neutral-600">
                {isLogin ? "Har du inget konto ännu?" : "Har du redan ett konto?"}
                <Link href={isLogin ? "/register" : "/login"} className="font-medium text-neutral-900 underline underline-offset-4 transition-opacity hover:opacity-70">
                    {isLogin ? "Skapa konto" : "Logga in"}
                </Link>
            </p>
        </div>
    );
}