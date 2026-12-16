"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Link2 } from "lucide-react";

interface PublicLinkBarProps {
  slug: string;
  accentColor: string;
}

export function PublicLinkBar({ slug, accentColor }: PublicLinkBarProps) {
  const [copied, setCopied] = useState(false);
  const displayUrl = `www.komervia.lat/${slug}`;

  async function handleCopy() {
    const shareUrl = `https://www.komervia.lat/${slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copia el enlace de tu página de reservas:", shareUrl);
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
          <Link2 className="h-3.5 w-3.5" />
          Tu enlace público
        </div>
        <a
          href={`/${slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-950"
        >
          Ver página
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="flex h-12 flex-1 items-center truncate rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 font-mono text-sm text-zinc-950">
          <span className="truncate">{displayUrl}</span>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          style={!copied ? { backgroundColor: accentColor } : undefined}
          className={`inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-sm font-medium transition-all active:scale-[0.99] ${
            copied
              ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
              : "text-white shadow-xs hover:opacity-90"
          }`}
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-emerald-700" />
              ¡Enlace copiado!
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Copiar enlace
            </>
          )}
        </button>
      </div>
    </section>
  );
}
