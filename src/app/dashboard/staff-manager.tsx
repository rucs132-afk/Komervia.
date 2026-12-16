"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export interface StaffMemberItem {
  id: string;
  business_id: string;
  name: string;
  role: string | null;
  active: boolean;
}

interface StaffManagerProps {
  businessId: string;
  accentColor: string;
  initialStaff: StaffMemberItem[];
}

export function StaffManager({
  businessId,
  accentColor,
  initialStaff,
}: StaffManagerProps) {
  const router = useRouter();
  const [staff, setStaff] = useState<StaffMemberItem[]>(initialStaff);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAddStaff(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    setSubmitting(true);
    setError(null);

    const supabase = createClient();
    const { data, error: insertError } = await supabase
      .from("staff_members")
      .insert({
        business_id: businessId,
        name: trimmedName,
        role: role.trim() || null,
        active: true,
      })
      .select("id, business_id, name, role, active")
      .single();

    if (insertError) {
      setError(insertError.message);
      setSubmitting(false);
      return;
    }

    if (data) {
      setStaff((prev) => [...prev, data as StaffMemberItem]);
    }
    setName("");
    setRole("");
    setSubmitting(false);
    router.refresh();
  }

  async function handleToggleActive(member: StaffMemberItem) {
    setBusyId(member.id);
    setError(null);

    const nextActive = !member.active;
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("staff_members")
      .update({ active: nextActive })
      .eq("id", member.id)
      .eq("business_id", businessId);

    if (updateError) {
      setError(updateError.message);
      setBusyId(null);
      return;
    }

    setStaff((prev) =>
      prev.map((item) =>
        item.id === member.id ? { ...item, active: nextActive } : item
      )
    );
    setBusyId(null);
    router.refresh();
  }

  async function handleDelete(member: StaffMemberItem) {
    setBusyId(member.id);
    setError(null);

    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("staff_members")
      .delete()
      .eq("id", member.id)
      .eq("business_id", businessId);

    if (deleteError) {
      setError(deleteError.message);
      setBusyId(null);
      return;
    }

    setStaff((prev) => prev.filter((item) => item.id !== member.id));
    setBusyId(null);
    router.refresh();
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex items-center gap-2">
        <Users className="h-4 w-4 text-zinc-500" />
        <h2 className="text-lg font-semibold text-zinc-950">Equipo</h2>
      </div>
      <p className="mt-1 text-sm text-zinc-600">
        Agrega los profesionales que atienden en tu negocio. Si no agregas
        ninguno, tu agenda funcionará como un calendario único.
      </p>

      <form onSubmit={handleAddStaff} className="mt-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="staff_name"
              className="block text-xs font-medium text-zinc-600"
            >
              Nombre del profesional
            </label>
            <input
              id="staff_name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Luis Martínez"
              className="mt-1.5 block h-12 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            />
          </div>

          <div>
            <label
              htmlFor="staff_role"
              className="block text-xs font-medium text-zinc-600"
            >
              Especialidad / rol (opcional)
            </label>
            <input
              id="staff_role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Ej. Barbero, Estilista, Especialista..."
              className="mt-1.5 block h-12 w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          style={{ backgroundColor: accentColor }}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium text-white shadow-xs transition-opacity hover:opacity-90 active:scale-[0.99] disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {submitting ? "Agregando..." : "Agregar profesional"}
        </button>
      </form>

      {error && (
        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-6">
        {staff.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-5 text-center">
            <p className="text-sm font-medium text-zinc-950">
              Calendario único activo
            </p>
            <p className="mt-1 text-xs text-zinc-600">
              Aún no has registrado profesionales. Agrega 2 o más para habilitar
              la selección de profesional en tu página pública.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {staff.map((member) => (
              <li
                key={member.id}
                className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        member.active
                          ? "text-zinc-950"
                          : "text-zinc-400 line-through"
                      }`}
                    >
                      {member.name}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        member.active
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-zinc-200 bg-white text-zinc-600"
                      }`}
                    >
                      {member.active ? "Activo" : "Inactivo"}
                    </span>
                  </div>
                  {member.role && (
                    <p className="mt-0.5 text-xs text-zinc-600">
                      {member.role}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(member)}
                    disabled={busyId === member.id}
                    className="h-12 flex-1 rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-950 transition-colors hover:bg-zinc-50 active:scale-[0.99] disabled:opacity-50 sm:flex-none"
                  >
                    {busyId === member.id
                      ? "..."
                      : member.active
                        ? "Desactivar"
                        : "Activar"}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(member)}
                    disabled={busyId === member.id}
                    aria-label={`Eliminar a ${member.name}`}
                    className="inline-flex h-12 items-center justify-center rounded-xl border border-zinc-200 bg-white px-3.5 text-zinc-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 active:scale-[0.99] disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
