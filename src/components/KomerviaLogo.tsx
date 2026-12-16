interface KomerviaLogoProps {
  size?: "sm" | "md";
  showText?: boolean;
}

export function KomerviaLogo({
  size = "md",
  showText = true,
}: KomerviaLogoProps) {
  const iconSize = size === "sm" ? "h-7 w-7" : "h-8 w-8";
  const textSize = size === "sm" ? "text-base" : "text-lg";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconSize} shrink-0`}
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="#18181B" />
        <rect
          x="0.5"
          y="0.5"
          width="31"
          height="31"
          rx="7.5"
          stroke="#27272A"
        />
        {/* Vertical stem of K */}
        <rect x="9.5" y="8" width="3.2" height="16" rx="1.6" fill="#FAFAFA" />
        {/* Upper diagonal arm */}
        <path
          d="M14.2 15.6L20.4 9.1C20.9 8.5 21.8 8.5 22.4 9.0C22.9 9.5 22.9 10.4 22.4 11.0L16.5 17.2L14.2 15.6Z"
          fill="#FAFAFA"
        />
        {/* Lower diagonal leg with subtle emerald accent */}
        <path
          d="M15.4 15.6L22.5 22.1C23.0 22.6 23.0 23.4 22.5 23.9C22.0 24.4 21.1 24.4 20.6 23.9L13.8 17.6L15.4 15.6Z"
          fill="#10B981"
        />
      </svg>

      {showText && (
        <span
          className={`${textSize} font-semibold tracking-tight text-zinc-950`}
        >
          Komervia
        </span>
      )}
    </span>
  );
}
