"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Briefcase, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export interface ServiceItem {
  id: string;
  barbershop_id: string;
  name: string;
  duration_minutes: number;
  price_dop: number;
  active: boolean;
}

const DURATION_OPTIONS = [15, 30, 45, 60] as const;

interface ServicesManagerProps {
  barbershopId: string;
  accentColor: string;
  initialServices: ServiceItem[];
}

export function ServicesManager({
  barbershopId,
  accentColor,
  initialServices,
}: ServicesManagerProps) {
  const router = useRouter();
  const [services, setServices] = useState<ServiceItem[]>(initialServices);
  const [name, setName] = useState("");
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [priceDop, setPriceDop] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAddService(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const parsedPrice = Number(priceDop);
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError("Ingresa un precio válido en DOP.");
      setSubmitting(false);
      return;
    }

    const supabase = createClient();
    const { data, error: insertError } = await supabase
      .from("services")
      .insert({
        barbershop_id: barbershopId,
        name: name.trim(),
        duration_minutes: durationMinutes,
        price_dop: parsedPrice,
      })
      .select("id, barbershop_id, name, duration_minutes, price_dop, active")
      .single();

    if (insertError) {
      setError(insertError.message);
      setSubmitting(false);
      return;
    }

    if (data) {
      setServices((prev) => [...prev, data as ServiceItem]);
    }
    setName("");
    setDurationMinutes(30);
    setPriceDop("");
    setSubmitting(false);
    router.refresh();
  }

  async function handleToggleActive(service: ServiceItem) {
    setTogglingId(service.id);
    setError(null);

    const nextActive = !service.active;
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("services")
      .update({ active: nextActive })
      .eq("id", service.id)
      .eq("barbershop_id", barbershopId);

    if (updateError) {
      setError(updateError.message);
      setTogglingId(null);
      return;
    }

    setServices((prev) =>
      prev.map((item) =>
        item.id === service.id ? { ...item, active: nextActive } : item
      )
    );
    setTogglingId(null);
    router.refresh();
  }

  return (
    <section className="rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-xs sm:p-6">
      <div className="flex items-center gap-2">
        <Briefcase className="h-4 w-4 text-[#52525B]" />
        <h2 className="text-lg font-semibold text-[#09090B]">Servicios</h2>
      </div>
      <p className="mt-1 text-sm text-[#52525B]">
        Agrega y administra los servicios disponibles para reserva online.
      </p>

      <form onSubmit={handleAddService} className="mt-4 space-y-3">
        <div>
          <label
            htmlFor="service_name"
            className="block text-xs font-medium text-[#52525B]"
          >
            Nombre del servicio
          </label>
          <input
            id="service_name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Consulta inicial, Manicura gel, Lavado interior..."
            className="mt-1.5 block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 text-sm text-[#09090B] placeholder:text-zinc-400 focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="duration_minutes"
              className="block text-xs font-medium text-[#52525B]"
            >
              Duración
            </label>
            <select
              id="duration_minutes"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="mt-1.5 block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 text-sm text-[#09090B] focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
            >
              {DURATION_OPTIONS.map((mins) => (
                <option key={mins} value={mins}>
                  {mins} min
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="price_dop"
              className="block text-xs font-medium text-[#52525B]"
            >
              Precio (DOP)
            </label>
            <input
              id="price_dop"
              type="number"
              required
              min="0"
              step="any"
              value={priceDop}
              onChange={(e) => setPriceDop(e.target.value)}
              placeholder="500"
              className="mt-1.5 block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 text-sm text-[#09090B] placeholder:text-zinc-400 focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          style={{ backgroundColor: accentColor }}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium text-white transition-opacity hover:opacity-90 active:scale-[0.99] disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {submitting ? "Guardando..." : "Agregar servicio"}
        </button>
      </form>

      {error && (
        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-6">
        {services.length === 0 ? (
          <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-5 text-center">
            <p className="text-sm font-medium text-[#09090B]">
              Aún no tienes servicios
            </p>
            <p className="mt-1 text-xs text-[#52525B]">
              Agrega tu primer servicio para que tus clientes puedan reservar.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {services.map((service) => (
              <li
                key={service.id}
                className="flex flex-col gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        service.active
                          ? "text-[#09090B]"
                          : "text-zinc-400 line-through"
                      }`}
                    >
                      {service.name}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        service.active
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-[#E4E4E7] bg-white text-[#52525B]"
                      }`}
                    >
                      {service.active ? "Activo" : "Inactivo"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#52525B] tabular-nums">
                    {service.duration_minutes} min ·{" "}
                    <span className="font-medium text-[#09090B]">
                      RD$ {Number(service.price_dop).toLocaleString("es-DO")}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleActive(service)}
                  disabled={togglingId === service.id}
                  className="h-12 rounded-xl border border-[#E4E4E7] bg-white px-4 text-sm font-medium text-[#09090B] transition-colors hover:bg-zinc-50 active:scale-[0.99] disabled:opacity-50"
                >
                  {togglingId === service.id
                    ? "Actualizando..."
                    : service.active
                      ? "Desactivar"
                      : "Activar"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
