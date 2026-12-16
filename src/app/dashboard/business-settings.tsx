"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, SlidersHorizontal } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  ACCENT_COLORS,
  BUSINESS_TYPES,
  resolveAccentColor,
} from "@/lib/business";

interface BusinessSettingsProps {
  business: {
    id: string;
    name: string;
    business_type: string;
    description: string | null;
    accent_color: string;
    whatsapp_phone: string;
    open_time: string;
    close_time: string;
  };
}

export function BusinessSettings({ business }: BusinessSettingsProps) {
  const router = useRouter();
  const [name, setName] = useState(business.name);
  const [businessType, setBusinessType] = useState(business.business_type);
  const [description, setDescription] = useState(business.description ?? "");
  const [accentColor, setAccentColor] = useState(
    resolveAccentColor(business.accent_color)
  );
  const [whatsappPhone, setWhatsappPhone] = useState(business.whatsapp_phone);
  const [openTime, setOpenTime] = useState(business.open_time.slice(0, 5));
  const [closeTime, setCloseTime] = useState(business.close_time.slice(0, 5));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);

    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("barbershops")
      .update({
        name: name.trim(),
        business_type: businessType,
        description: description.trim() || null,
        accent_color: accentColor,
        whatsapp_phone: whatsappPhone.trim(),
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
        Personaliza la identidad, el color de acento y el horario de tu página
        de reservas.
      </p>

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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="settings_whatsapp"
              className="block text-xs font-medium text-zinc-600"
            >
              WhatsApp
            </label>
            <input
              id="settings_whatsapp"
              type="tel"
              required
              value={whatsappPhone}
              onChange={(e) => setWhatsappPhone(e.target.value)}
              className="mt-1.5 block h-12 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-950 tabular-nums focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            />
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
