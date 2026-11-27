import React from "react";

interface BrandMarkProps {
  size?: number;
  className?: string;
}

export function BrandMark({ size = 34, className = "" }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="64" height="64" rx="14" fill="#182932" />
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="12"
        stroke="#5CD5D9"
        strokeOpacity="0.32"
        strokeWidth="1.5"
      />
      <path
        d="M14 31.5L32 16L50 31.5"
        stroke="#FFFFFF"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 27.5V47H44V27.5"
        stroke="#FFFFFF"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M28 47V36.5C28 34.8431 29.3431 33.5 31 33.5H33C34.6569 33.5 36 34.8431 36 36.5V47"
        stroke="#5CD5D9"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="25.5" r="2.2" fill="#5CD5D9" />
    </svg>
  );
}

interface BrandLogoProps {
  size?: number;
  subtitle?: string;
  showSubtitleOnMobile?: boolean;
  tone?: "light" | "dark";
}

export function BrandLogo({
  size = 34,
  subtitle = "A Jornada para o seu novo lar no campo",
  showSubtitleOnMobile = false,
  tone = "light",
}: BrandLogoProps) {
  const titleColor = tone === "light" ? "text-white" : "text-[#182932]";
  const subtitleColor = tone === "light" ? "text-white/65" : "text-[var(--ink-secondary)]";

  return (
    <span className="inline-flex min-w-0 items-center gap-3">
      <BrandMark size={size} />
      <span className="min-w-0">
        <span
          className={`block truncate text-base font-bold leading-tight tracking-tight ${titleColor}`}
        >
          novo lar
        </span>
        {subtitle && (
          <span
            className={`${
              showSubtitleOnMobile ? "block" : "hidden sm:block"
            } truncate text-[11px] leading-snug ${subtitleColor}`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
