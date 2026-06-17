import Link from "next/link";

interface BrandLogoProps {
    size?: "sm" | "md" | "lg";
    showText?: boolean;
}

const sizeMap = {
    sm: { icon: 28, text: "text-[14px]" },
    md: { icon: 32, text: "text-[15px]" },
    lg: { icon: 40, text: "text-lg" },
};

export default function BrandLogo({ size = "md", showText = true }: BrandLogoProps) {
    const { icon, text } = sizeMap[size];

    return (
        <Link href="/">
            <div className="flex items-center gap-2.5">
                {/* Icon mark */}
                <div
                    className="relative flex items-center justify-center rounded-xl shadow-md"
                    style={{ width: icon, height: icon }}
                >
                    {/* Gradient background */}
                    <svg
                        width={icon}
                        height={icon}
                        viewBox="0 0 40 40"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="absolute inset-0"
                    >
                        <rect width="40" height="40" rx="10" fill="url(#brandGrad)" />
                        <defs>
                            <linearGradient
                                id="brandGrad"
                                x1="0"
                                y1="0"
                                x2="40"
                                y2="40"
                                gradientUnits="userSpaceOnUse"
                            >
                                <stop stopColor="#6366F1" />
                                <stop offset="0.5" stopColor="#8B5CF6" />
                                <stop offset="1" stopColor="#A78BFA" />
                            </linearGradient>
                        </defs>
                    </svg>

                    {/* "M" lettermark with a subtle price-tag / upward-arrow motif */}
                    <svg
                        width={icon * 0.55}
                        height={icon * 0.55}
                        viewBox="0 0 22 22"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="relative z-10"
                    >
                        <path
                            d="M3 17V7L7.5 12L11 5L14.5 12L19 7V17"
                            stroke="white"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                </div>

                {/* Wordmark */}
                {showText && (
                    <span
                        className={`${text} font-semibold tracking-tight text-zinc-900 dark:text-zinc-100`}
                    >
                        Monetizely
                    </span>
                )}
            </div>
        </Link>
    );
}
