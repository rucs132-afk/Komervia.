export const BUSINESS_TYPES = [
  { value: "barberia", label: "Barbería" },
  { value: "salon", label: "Salón de belleza" },
  { value: "unas", label: "Estudio de uñas" },
  { value: "spa", label: "Spa / Estética" },
  { value: "detailing", label: "Auto / Detailing" },
  { value: "entrenador", label: "Entrenador / Salud" },
  { value: "otro", label: "Otro" },
] as const;

export type BusinessTypeValue = (typeof BUSINESS_TYPES)[number]["value"];

export const ACCENT_COLORS = [
  { value: "#18181B", label: "Negro carbón" },
  { value: "#1E3A5F", label: "Azul pizarra" },
  { value: "#B4533C", label: "Terracota" },
  { value: "#1B4332", label: "Verde bosque" },
  { value: "#9A7426", label: "Dorado sobrio" },
] as const;

export const DEFAULT_ACCENT_COLOR = "#18181B";

export function getBusinessTypeLabel(value: string | null | undefined): string {
  const found = BUSINESS_TYPES.find((item) => item.value === value);
  return found ? found.label : "Negocio de servicios";
}

export function resolveAccentColor(color: string | null | undefined): string {
  if (!color) return DEFAULT_ACCENT_COLOR;
  const trimmed = color.trim();
  return /^#[0-9A-Fa-f]{6}$/.test(trimmed) ? trimmed : DEFAULT_ACCENT_COLOR;
}

export function getBusinessInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "K";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}
