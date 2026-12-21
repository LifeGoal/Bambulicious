import { User } from "lucide-react";
import type { UserAvatarProps } from "@/types/components";

const CONTAINER_CLASSES = {
    sm: "size-6",
    md: "size-7",
    lg: "size-16",
};

const ICON_CLASSES = {
    sm: "size-3.5",
    md: "size-4",
    lg: "size-7",
};

export function UserAvatar({ size = "md", tone = "light" }: UserAvatarProps) {
    const toneClass = tone === "dark" ? "bg-white/90 text-neutral-700" : "bg-neutral-200 text-neutral-700";

    return (
        <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full ${CONTAINER_CLASSES[size]} ${toneClass}`}>
            <User className={ICON_CLASSES[size]} strokeWidth={1.75} />
        </span>
    );
}