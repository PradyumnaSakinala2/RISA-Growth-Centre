import React from "react";

interface MeridianMarkProps {
  size?: number;
  theme?: "light" | "dark";
  className?: string;
}

/**
 * Original MERIDIAN geometric symbol:
 * Intersecting meridian arcs and converging network route nodes within a precision compass ring.
 */
export function MeridianMark({ size = 28, theme = "light", className = "" }: MeridianMarkProps) {
  const strokePrimary = theme === "dark" ? "#FFFFFF" : "#16232E";
  const accentOrange = theme === "dark" ? "#FB923C" : "#F97316";
  const subtleRing = theme === "dark" ? "rgba(255,255,255,0.22)" : "rgba(22,35,46,0.16)";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Meridian Logo Mark"
    >
      {/* Outer precision ring */}
      <circle cx="16" cy="16" r="13.5" stroke={subtleRing} strokeWidth="1.5" />

      {/* Meridian axis arc (SW to NE) */}
      <path
        d="M6.8 22.8C10.2 15.2 15.6 10.6 25.2 9.2"
        stroke={strokePrimary}
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Converging route arc (NW to SE) */}
      <path
        d="M8.5 8.8C13.5 11.4 18.2 16.5 23.2 23.2"
        stroke={accentOrange}
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Horizontal latitude chord */}
      <path
        d="M4.5 16H27.5"
        stroke={subtleRing}
        strokeWidth="1.2"
        strokeDasharray="2 2.5"
      />

      {/* Outer network nodes */}
      <circle cx="25.2" cy="9.2" r="2.1" fill={strokePrimary} />
      <circle cx="8.5" cy="8.8" r="2.1" fill={accentOrange} />
      <circle cx="6.8" cy="22.8" r="1.9" fill={strokePrimary} />

      {/* Central converging hub node */}
      <circle cx="16" cy="15.4" r="3.2" fill={accentOrange} stroke={theme === "dark" ? "#16232E" : "#FFFFFF"} strokeWidth="1.4" />
    </svg>
  );
}

interface MeridianLockupProps {
  theme?: "light" | "dark";
  subtitle?: string;
  compact?: boolean;
}

export function MeridianLockup({
  theme = "light",
  subtitle,
  compact = false,
}: MeridianLockupProps) {
  const titleColor = theme === "dark" ? "text-white" : "text-[#16232E]";
  const subColor = theme === "dark" ? "text-slate-400" : "text-[#64748B]";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <MeridianMark size={compact ? 24 : 28} theme={theme} />
      <div className="flex flex-col leading-none">
        <span
          className={`font-bold tracking-[0.14em] ${
            compact ? "text-xs" : "text-sm"
          } ${titleColor}`}
        >
          MERIDIAN
        </span>
        {subtitle && (
          <span className={`text-[11px] font-medium mt-0.5 tracking-normal ${subColor}`}>
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}

