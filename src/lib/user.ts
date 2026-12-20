export function getFirstName(name: string): string {
    const trimmed = name.trim();
    if (!trimmed) return "Konto";
    return trimmed.split(/\s+/)[0] || "Konto";
}

export function getUserInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "K";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}