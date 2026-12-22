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
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/icon-192.png"
        alt="Komervia"
        className={`${iconSize} shrink-0 rounded-lg object-cover shadow-xs`}
      />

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
