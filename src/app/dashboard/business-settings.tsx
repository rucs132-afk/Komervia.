"use client";

import { ChangeEvent, FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, SlidersHorizontal, Trash2, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  ACCENT_COLORS,
  BUSINESS_TYPES,
  getBusinessInitials,
  resolveAccentColor,
} from "@/lib/business";
import {
  COUNTRIES,
  SUPPORTED_CURRENCIES,
  combinePhoneWithDialCode,
  getCountryByCode,
  getCountryTimezones,
  inferCountryFromBusiness,
  splitPhoneNumber,
} from "@/lib/countries";

const ALLOWED_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

interface BusinessSettingsProps {
  business: {
    id: string;
    name: string;
    business_type: string;
    description: string | null;
    accent_color: string;
    logo_url: string | null;
    whatsapp_phone: string;
    open_time: string;
    close_time: string;
  };
}

export function BusinessSettings({ business }: BusinessSettingsProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(business.name);
  const [businessType, setBusinessType] = useState(business.business_type);
  const [description, setDescription] = useState(business.description ?? "");
  const [accentColor, setAccentColor] = useState(
    resolveAccentColor(business.accent_color)
  );
  const [logoUrl, setLogoUrl] = useState<string | null>(business.logo_url);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [removingLogo, setRemovingLogo] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);

  const initialCountry = inferCountryFromBusiness({
    whatsapp_phone: business.whatsapp_phone,
  });
  const initialSplitPhone = splitPhoneNumber(
    business.whatsapp_phone,
    initialCountry
  );

  const [countryCode, setCountryCode] = useState<string>(initialCountry.code);
  const [currency, setCurrency] = useState<string>(initialCountry.currency);
  const [timezone, setTimezone] = useState<string>(
    initialCountry.defaultTimezone
  );
  const [whatsappPhone, setWhatsappPhone] = useState(
    initialSplitPhone.localNumber
  );
  const [openTime, setOpenTime] = useState(business.open_time.slice(0, 5));
  const [closeTime, setCloseTime] = useState(business.close_time.slice(0, 5));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCountry = getCountryByCode(countryCode);
  const countryTimezones = getCountryTimezones(selectedCountry);

  function handleCountryChange(nextCode: string) {
    const nextCountry = getCountryByCode(nextCode);
    setCountryCode(nextCountry.code);
    setCurrency(nextCountry.currency);
    setTimezone(nextCountry.defaultTimezone);
  }

  async function handleLogoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    // Reset input value so re-selecting the same file triggers onChange again
    e.target.value = "";
    if (!file) return;

    setLogoError(null);

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setLogoError("Formato no válido. Usa PNG, JPG o WEBP.");
      return;
    }

    if (file.size > MAX_LOGO_SIZE_BYTES) {
      setLogoError("La imagen supera el límite de 2 MB.");
      return;
    }

    setUploadingLogo(true);
    const supabase = createClient();

    const ext =
      file.type === "image/png"
        ? "png"
        : file.type === "image/webp"
          ? "webp"
          : "jpg";
    const filePath = `${business.id}/logo-${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("business-logos")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: true,
        contentType: file.type,
      });

    if (uploadError) {
      setLogoError(uploadError.message);
      setUploadingLogo(false);
      return;
    }

    const { data: publicUrlData } = supabase.storage
      .from("business-logos")
      .getPublicUrl(filePath);

    const nextLogoUrl = publicUrlData.publicUrl;

    const { error: updateError } = await supabase
      .from("barbershops")
      .update({ logo_url: nextLogoUrl })
      .eq("id", business.id);

    if (updateError) {
      setLogoError(updateError.message);
      setUploadingLogo(false);
      return;
    }

    setLogoUrl(nextLogoUrl);
    setUploadingLogo(false);
    router.refresh();
  }

  async function handleRemoveLogo() {
    setRemovingLogo(true);
    setLogoError(null);

    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("barbershops")
      .update({ logo_url: null })
      .eq("id", business.id);

    if (updateError) {
      setLogoError(updateError.message);
      setRemovingLogo(false);
      return;
    }

    setLogoUrl(null);
    setRemovingLogo(false);
    router.refresh();
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);

    const fullWhatsapp = combinePhoneWithDialCode(
      selectedCountry.dialCode,
      whatsappPhone
    );

    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("barbershops")
      .update({
        name: name.trim(),
        business_type: businessType,
        description: description.trim() || null,
        accent_color: accentColor,
        whatsapp_phone: fullWhatsapp,
        open_time: openTime,
        close_time: closeTime,
      })
      .eq("id", business.id);

    if (updateError) {
      setError(updateError.message);
      setSaving(false);
      return;
    }

    setSaving(false);
    setSaved(true);
    router.refresh();
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex items-center gap-2">
        <SlidersHorizontal className="h-4 w-4 text-zinc-500" />
        <h2 className="text-lg font-semibold text-zinc-950">Mi negocio</h2>
      </div>
      <p className="mt-1 text-sm text-zinc-600">
        Personaliza el logo, la identidad, el color de acento y el horario de tu
        página de reservas.
      </p>

      {/* Logo del negocio */}
      <div className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4">
        <span className="block text-xs font-medium text-zinc-600">
          Logo del negocio
        </span>

        <div className="mt-3 flex flex-wrap items-center gap-4">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={name || "Logo del negocio"}
              className="h-16 w-16 shrink-0 rounded-2xl border border-zinc-200 bg-white object-cover shadow-xs"
            />
          ) : (
            <div
              style={{ backgroundColor: accentColor }}
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-lg font-semibold tracking-tight text-white shadow-xs"
            >
              {getBusinessInitials(name || business.name)}
            </div>
          )}

          <div className="flex flex-1 flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleLogoChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingLogo || removingLogo}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-950 shadow-xs transition-colors hover:bg-zinc-50 active:scale-[0.99] disabled:opacity-50"
            >
              <Upload className="h-4 w-4 text-zinc-600" />
              {uploadingLogo
                ? "Subiendo..."
                : logoUrl
                  ? "Cambiar logo"
                  : "Subir logo"}
            </button>

            {logoUrl && (
              <button
                type="button"
                onClick={handleRemoveLogo}
                disabled={uploadingLogo || removingLogo}
                className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 active:scale-[0.99] disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                {removingLogo ? "Quitando..." : "Quitar"}
              </button>
            )}
          </div>
        </div>

        <p className="mt-2.5 text-xs text-zinc-500">
          PNG, JPG o WEBP. Tamaño máximo 2 MB. Si no subes uno, mostraremos tus
          iniciales automáticamente.
        </p>

        {logoError && (
          <p className="mt-2.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {logoError}
          </p>
        )}
      </div>

      <form onSubmit={handleSave} className="mt-5 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="settings_name"
              className="block text-xs font-medium text-zinc-600"
            >
              Nombre del negocio
            </label>
            <input
              id="settings_name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 block h-12 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            />
          </div>

          <div>
            <label
              htmlFor="settings_type"
              className="block text-xs font-medium text-zinc-600"
            >
              Tipo de negocio
            </label>
            <select
              id="settings_type"
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value)}
              className="mt-1.5 block h-12 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            >
              {BUSINESS_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="settings_description"
            className="block text-xs font-medium text-zinc-600"
          >
            Descripción breve
          </label>
          <textarea
            id="settings_description"
            rows={2}
            maxLength={180}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe brevemente tu negocio o especialidad..."
            className="mt-1.5 block w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </div>

        <div>
          <span className="block text-xs font-medium text-zinc-600">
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
                      ? "border-zinc-950 bg-zinc-50 text-zinc-950 ring-1 ring-zinc-950"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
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
        <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4">
          <div>
            <label
              htmlFor="settings_country"
              className="block text-xs font-medium text-zinc-600"
            >
              País
            </label>
            <select
              id="settings_country"
              value={countryCode}
              onChange={(e) => handleCountryChange(e.target.value)}
              className="mt-1.5 block h-12 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-950 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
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
                htmlFor="settings_currency"
                className="block text-xs font-medium text-zinc-500"
              >
                Moneda
              </label>
              <select
                id="settings_currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1 block h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs text-zinc-950 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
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
                htmlFor="settings_timezone"
                className="block text-xs font-medium text-zinc-500"
              >
                Zona horaria
              </label>
              <select
                id="settings_timezone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="mt-1 block h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs text-zinc-950 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="settings_whatsapp"
              className="block text-xs font-medium text-zinc-600"
            >
              WhatsApp
            </label>
            <div className="mt-1.5 flex gap-1.5">
              <span className="inline-flex h-12 shrink-0 items-center rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-950 tabular-nums">
                {selectedCountry.flag} +{selectedCountry.dialCode}
              </span>
              <input
                id="settings_whatsapp"
                type="tel"
                required
                value={whatsappPhone}
                onChange={(e) => setWhatsappPhone(e.target.value)}
                className="block h-12 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 tabular-nums focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="settings_open"
              className="block text-xs font-medium text-zinc-600"
            >
              Apertura
            </label>
            <input
              id="settings_open"
              type="time"
              required
              value={openTime}
              onChange={(e) => setOpenTime(e.target.value)}
              className="mt-1.5 block h-12 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-950 tabular-nums focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            />
          </div>

          <div>
            <label
              htmlFor="settings_close"
              className="block text-xs font-medium text-zinc-600"
            >
              Cierre
            </label>
            <input
              id="settings_close"
              type="time"
              required
              value={closeTime}
              onChange={(e) => setCloseTime(e.target.value)}
              className="mt-1.5 block h-12 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-950 tabular-nums focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {saved && (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
            Cambios guardados correctamente.
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          style={{ backgroundColor: accentColor }}
          className="h-12 w-full rounded-xl px-4 text-sm font-medium text-white shadow-xs transition-opacity hover:opacity-90 active:scale-[0.99] disabled:opacity-50"
        >
          {saving ? "Guardando..." : "Guardar cambios"}
        </button>
      </form>
    </section>
  );
}
