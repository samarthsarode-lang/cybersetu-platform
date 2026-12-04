import React from "react";

interface CyberSetuLogoProps {
  className?: string;
  variant?: "full" | "reversed" | "icon";
  size?: "sm" | "md" | "lg" | "xl";
  showTagline?: boolean;
}

export function CyberSetuLogo({
  className = "",
  variant = "full",
  size = "md",
  showTagline = false,
}: CyberSetuLogoProps) {
  const isReversed = variant === "reversed";

  // Height mappings
  const heightMap = {
    sm: "h-7",
    md: "h-9",
    lg: "h-12",
    xl: "h-16",
  };

  // Icon only
  if (variant === "icon") {
    return (
      <svg
        viewBox="0 0 120 70"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${heightMap[size]} w-auto ${className}`}
      >
        {/* Main Arch Frame */}
        <path
          d="M15 54C19 28 38 14 60 14C82 14 101 28 105 54"
          stroke={isReversed ? "#FFFFFF" : "#0f223d"}
          strokeWidth="7"
          strokeLinecap="round"
        />
        {/* Left Cable */}
        <path
          d="M33 54V32"
          stroke={isReversed ? "#FFFFFF" : "#0f223d"}
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Center Cable */}
        <path
          d="M60 54V18"
          stroke={isReversed ? "#FFFFFF" : "#0f223d"}
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Right Cable */}
        <path
          d="M87 54V32"
          stroke={isReversed ? "#FFFFFF" : "#0f223d"}
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Horizontal Bridge Deck */}
        <path
          d="M8 55H112"
          stroke="#ea580c"
          strokeWidth="9"
          strokeLinecap="round"
        />
        {/* Top Node */}
        <circle cx="60" cy="14" r="6.5" fill="#ea580c" />
      </svg>
    );
  }

  // Full Brand Logo with Wordmark
  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      {/* Bridge Emblem */}
      <svg
        viewBox="0 0 120 70"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${heightMap[size]} w-auto shrink-0`}
      >
        {/* Arch */}
        <path
          d="M15 54C19 28 38 14 60 14C82 14 101 28 105 54"
          stroke={isReversed ? "#FFFFFF" : "#0f223d"}
          strokeWidth="7"
          strokeLinecap="round"
        />
        {/* Left Cable */}
        <path
          d="M33 54V32"
          stroke={isReversed ? "#FFFFFF" : "#0f223d"}
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Center Cable */}
        <path
          d="M60 54V18"
          stroke={isReversed ? "#FFFFFF" : "#0f223d"}
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Right Cable */}
        <path
          d="M87 54V32"
          stroke={isReversed ? "#FFFFFF" : "#0f223d"}
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Horizontal Deck */}
        <path
          d="M8 55H112"
          stroke="#ea580c"
          strokeWidth="9"
          strokeLinecap="round"
        />
        {/* Top Node */}
        <circle cx="60" cy="14" r="6.5" fill="#ea580c" />
      </svg>

      {/* Wordmark */}
      <div className="flex flex-col leading-none">
        <div className="flex items-baseline font-black tracking-tight text-xl sm:text-2xl">
          <span className={isReversed ? "text-white" : "text-[#0f223d]"}>
            Cyber
          </span>
          <span className="text-[#ea580c]">
            setu
          </span>
        </div>
        {showTagline && (
          <span
            className={`text-[9px] sm:text-[10px] font-bold tracking-[0.18em] uppercase mt-1 ${
              isReversed ? "text-slate-300" : "text-slate-500"
            }`}
          >
            Digital Seva, From Home
          </span>
        )}
      </div>
    </div>
  );
}
