"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  ACCENT_COLORS,
  BUSINESS_TYPES,
  DEFAULT_ACCENT_COLOR,
} from "@/lib/business";
import {
  COUNTRIES,
  DEFAULT_COUNTRY,
  SUPPORTED_CURRENCIES,
  combinePhoneWithDialCode,
  getCountryByCode,
  getCountryTimezones,
} from "@/lib/countries";

function formatSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

interface BarbershopOnboardingFormProps {
  userId: string;
}

export function BarbershopOnboardingForm({
  userId,
}: BarbershopOnboardingFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [businessType, setBusinessType] = useState<string>("barberia");
  const [description, setDescription] = useState("");
  const [accentColor, setAccentColor] = useState<string>(DEFAULT_ACCENT_COLOR);
  const [countryCode, setCountryCode] = useState<string>(DEFAULT_COUNTRY.code);
  const [currency, setCurrency] = useState<string>(DEFAULT_COUNTRY.currency);
  const [timezone, setTimezone] = useState<string>(
    DEFAULT_COUNTRY.defaultTimezone
  );
  const [whatsappPhone, setWhatsappPhone] = useState("");
  const [openTime, setOpenTime] = useState("09:00");
  const [closeTime, setCloseTime] = useState("20:00");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestedSlugs, setSuggestedSlugs] = useState<string[]>([]);

  const selectedCountry = getCountryByCode(countryCode);
  const countryTimezones = getCountryTimezones(selectedCountry);

  function handleCountryChange(nextCode: string) {
    const nextCountry = getCountryByCode(nextCode);
    setCountryCode(nextCountry.code);
    setCurrency(nextCountry.currency);
    setTimezone(nextCountry.defaultTimezone);
  }

  function handleNameChange(value: string) {
    setName(value);
    if (!slugEdited) {
      setSlug(formatSlug(value));
    }
  }

  function handleSlugChange(value: string) {
    setSlugEdited(true);
    setSuggestedSlugs([]);
    setSlug(
      value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "")
    );
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuggestedSlugs([]);

    const cleanSlug = formatSlug(slug);
    if (!cleanSlug) {
      setError(
        "Ingresa un slug válido (solo letras minúsculas, números y guiones)."
      );
      setLoading(false);
      return;
    }

    const fullWhatsapp = combinePhoneWithDialCode(
      selectedCountry.dialCode,
      whatsappPhone
    );

    const supabase = createClient();
    const { error: insertError } = await supabase.from("barbershops").insert({
      id: userId,
      name: name.trim(),
      slug: cleanSlug,
      business_type: businessType,
      description: description.trim() || null,
      accent_color: accentColor,
      whatsapp_phone: fullWhatsapp,
      open_time: openTime,
      close_time: closeTime,
    });

    if (insertError) {
      if (insertError.code === "23505") {
        const countrySuffix = selectedCountry.code.toLowerCase();
        const candidates = Array.from(
          new Set([
            `${cleanSlug}-2`,
            `${cleanSlug}-${countrySuffix}`,
            `${cleanSlug}-3`,
            `${cleanSlug}-pro`,
            `${cleanSlug}-oficial`,
            `${cleanSlug}-4`,
            `${cleanSlug}-5`,
            `${cleanSlug}-24`,
            `${cleanSlug}-vip`,
          ])
        );

        const { data: existingRows } = await supabase
          .from("barbershops")
          .select("slug")
          .in("slug", candidates);

        const taken = new Set(
          (existingRows ?? []).map((row) => row.slug as string)
        );
        const available = candidates
          .filter((candidate) => !taken.has(candidate))
          .slice(0, 3);

        setSuggestedSlugs(available);
        setError(
          available.length > 0
            ? "Ese enlace ya está en uso. Elige una de estas opciones disponibles:"
            : "Ese enlace ya está en uso. Prueba con otro."
        );
      } else {
        setError(insertError.message);
      }
      setLoading(false);
      return;
    }

    router.refresh();
  }

  return (
    <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-xs">
      <h2 className="text-lg font-semibold text-[#09090B]">
        Configura tu negocio
      </h2>
      <p className="mt-1 text-sm text-[#52525B]">
        Completa estos datos iniciales para activar tu página pública de
        reservas y administrar tus servicios.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="name"
            className="block text-sm font-medium text-[#09090B]"
          >
            Nombre del negocio
          </label>
          <input
            id="name"
            type="text"
            required
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="Ej. Estudio Norte"
            className="mt-1.5 block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 text-sm text-[#09090B] placeholder:text-zinc-400 focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="business_type"
              className="block text-sm font-medium text-[#09090B]"
            >
              Tipo de negocio
            </label>
            <select
              id="business_type"
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value)}
              className="mt-1.5 block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 text-sm text-[#09090B] focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
            >
              {BUSINESS_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="slug"
              className="block text-sm font-medium text-[#09090B]"
            >
              Slug (URL pública)
            </label>
            <input
              id="slug"
              type="text"
              required
              value={slug}
              onChange={(e) => handleSlugChange(e.target.value)}
              placeholder="estudio-norte"
              className="mt-1.5 block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 font-mono text-sm text-[#09090B] placeholder:text-zinc-400 focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="description"
            className="block text-sm font-medium text-[#09090B]"
          >
            Descripción breve (opcional)
          </label>
          <textarea
            id="description"
            rows={2}
            maxLength={180}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ej. Especialistas en cuidado personal, atención con cita previa."
            className="mt-1.5 block w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#09090B] placeholder:text-zinc-400 focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
          />
        </div>

        <div>
          <span className="block text-sm font-medium text-[#09090B]">
            Color de acento
          </span>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {ACCENT_COLORS.map((color) => {
              const isSelected = accentColor === color.value;
              return (
                <button
                  key={color.value}
                  type="button"
                  onClick={() => setAccentColor(color.value)}
                  className={`flex h-12 items-center justify-center gap-2 rounded-xl border px-2.5 text-xs font-medium transition-all ${
                    isSelected
                      ? "border-[#09090B] bg-zinc-50 text-[#09090B] ring-1 ring-[#09090B]"
                      : "border-[#E4E4E7] bg-white text-[#52525B] hover:border-zinc-300"
                  }`}
                >
                  <span
                    style={{ backgroundColor: color.value }}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                  >
                    {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>
                  <span className="truncate">{color.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Configuración regional por país */}
        <div className="space-y-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
          <div>
            <label
              htmlFor="country"
              className="block text-sm font-medium text-[#09090B]"
            >
              País
            </label>
            <select
              id="country"
              value={countryCode}
              onChange={(e) => handleCountryChange(e.target.value)}
              className="mt-1.5 block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 text-sm text-[#09090B] focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
            >
              {COUNTRIES.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.flag} {country.name} (+{country.dialCode})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="currency"
                className="block text-xs font-medium text-[#52525B]"
              >
                Moneda
              </label>
              <select
                id="currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1 block h-11 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 text-xs text-[#09090B] focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
              >
                {SUPPORTED_CURRENCIES.map((curr) => (
                  <option key={curr} value={curr}>
                    {curr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="timezone"
                className="block text-xs font-medium text-[#52525B]"
              >
                Zona horaria
              </label>
              <select
                id="timezone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="mt-1 block h-11 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 text-xs text-[#09090B] focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
              >
                {countryTimezones.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="whatsapp_phone"
            className="block text-sm font-medium text-[#09090B]"
          >
            Teléfono WhatsApp
          </label>
          <div className="mt-1.5 flex gap-2">
            <span className="inline-flex h-12 shrink-0 items-center rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 text-sm font-medium text-[#09090B] tabular-nums">
              {selectedCountry.flag} +{selectedCountry.dialCode}
            </span>
            <input
              id="whatsapp_phone"
              type="tel"
              required
              value={whatsappPhone}
              onChange={(e) => setWhatsappPhone(e.target.value)}
              placeholder="8095550101"
              className="block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 text-sm text-[#09090B] tabular-nums placeholder:text-zinc-400 focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="open_time"
              className="block text-sm font-medium text-[#09090B]"
            >
              Hora de apertura
            </label>
            <input
              id="open_time"
              type="time"
              required
              value={openTime}
              onChange={(e) => setOpenTime(e.target.value)}
              className="mt-1.5 block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 text-sm text-[#09090B] focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
            />
          </div>

          <div>
            <label
              htmlFor="close_time"
              className="block text-sm font-medium text-[#09090B]"
            >
              Hora de cierre
            </label>
            <input
              id="close_time"
              type="time"
              required
              value={closeTime}
              onChange={(e) => setCloseTime(e.target.value)}
              className="mt-1.5 block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 text-sm text-[#09090B] focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
            />
          </div>
        </div>

        {error && (
          <div className="space-y-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
            <p>{error}</p>
            {suggestedSlugs.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {suggestedSlugs.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      setSlugEdited(true);
                      setSlug(option);
                      setError(null);
                      setSuggestedSlugs([]);
                    }}
                    className="inline-flex h-10 items-center rounded-lg border border-zinc-200 bg-white px-3 font-mono text-xs font-medium text-[#09090B] shadow-xs transition-colors hover:border-[#18181B] hover:bg-zinc-50"
                  >
                    komervia.lat/{option}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{ backgroundColor: accentColor }}
          className="h-12 w-full rounded-xl px-4 text-sm font-medium text-white transition-opacity hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Guardando..." : "Crear mi negocio"}
        </button>
      </form>
    </section>
  );
}
