import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Clock, Globe, Mail } from "lucide-react";

export const metadata: Metadata = {
  title: "Contacto y Soporte — Komervia",
  description:
    "Canales oficiales de soporte, facturación y atención al cliente de Komervia (www.komervia.lat).",
};

export default function ContactoPage() {
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="text-base font-semibold tracking-tight text-zinc-950"
          >
            Komervia
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al inicio
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <article className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Atención al cliente
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl">
            Contacto y Soporte
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">
            Si tienes preguntas sobre tu cuenta, configuración de tu negocio,
            suscripciones, cancelaciones o reembolsos en{" "}
            <strong>Komervia</strong> (<strong>www.komervia.lat</strong>),
            contáctanos por nuestro canal oficial de soporte.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-5">
              <div className="flex items-center gap-2 text-zinc-950">
                <Mail className="h-4 w-4" />
                <h2 className="text-sm font-semibold">Correo de soporte</h2>
              </div>
              <a
                href="mailto:soporte@komervia.lat"
                className="mt-2 block text-sm font-medium text-zinc-950 underline underline-offset-2"
              >
                soporte@komervia.lat
              </a>
              <p className="mt-1.5 text-xs text-zinc-600">
                Soporte técnico, facturación, cancelaciones y solicitudes de
                reembolso.
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-5">
              <div className="flex items-center gap-2 text-zinc-950">
                <Clock className="h-4 w-4" />
                <h2 className="text-sm font-semibold">Horario y respuesta</h2>
              </div>
              <p className="mt-2 text-sm font-medium text-zinc-950">
                Lunes a viernes, 9:00 AM – 6:00 PM (UTC-4)
              </p>
              <p className="mt-1.5 text-xs text-zinc-600">
                Tiempo de respuesta habitual: menos de 24 a 48 horas hábiles.
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50/70 p-5 text-sm text-zinc-600">
            <div className="flex items-center gap-2 text-zinc-950">
              <Globe className="h-4 w-4" />
              <h2 className="text-sm font-semibold">Información comercial</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-zinc-600">
              <strong>Nombre comercial:</strong> Komervia ·{" "}
              <strong>Sitio web:</strong> https://www.komervia.lat ·{" "}
              <strong>Procesamiento de pagos:</strong> los cobros, impuestos y
              facturación de suscripciones son gestionados de forma segura por{" "}
              <strong>Dodo Payments</strong> como Merchant of Record.
            </p>
          </div>
        </article>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500">
          <span>© 2026 Komervia</span>
          <div className="flex flex-wrap gap-4">
            <Link href="/terminos" className="hover:text-zinc-950">
              Términos y Condiciones
            </Link>
            <Link href="/privacidad" className="hover:text-zinc-950">
              Privacidad
            </Link>
            <Link href="/reembolsos" className="hover:text-zinc-950">
              Cancelación y Reembolsos
            </Link>
            <a
              href="mailto:soporte@komervia.lat"
              className="hover:text-zinc-950"
            >
              soporte@komervia.lat
            </a>
          </div>
        </footer>
      </main>
    </div>
  );
}
