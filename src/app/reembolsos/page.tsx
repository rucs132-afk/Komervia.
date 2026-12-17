import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Política de Prueba Gratuita, Cancelación y Reembolsos — Komervia",
  description:
    "Política de prueba gratuita de 14 días, cancelación sin penalidad y reembolsos en Komervia.",
};

export default function ReembolsosPage() {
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
            Documento legal
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl">
            Política de Prueba Gratuita, Cancelación y Reembolsos
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            Última actualización: diciembre de 2026
          </p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-zinc-600">
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-zinc-950">
                1. Prueba gratuita de 14 días
              </h2>
              <p>
                Todo negocio nuevo que se registra en Komervia (
                <strong>www.komervia.lat</strong>) dispone de 14 días calendario
                gratuitos para evaluar todas las funciones del Plan Profesional
                (US$12/mes o RD$750/mes) antes de realizar cualquier pago.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-zinc-950">
                2. Cancelación en cualquier momento sin penalidad
              </h2>
              <p>
                Puedes cancelar tu suscripción en cualquier momento sin cargos
                adicionales ni penalidades. Si cancelas antes de que finalice tu
                período de prueba de 14 días, no se realizará ningún cobro. Si
                cancelas durante un ciclo mensual ya activo, la cancelación
                detendrá la renovación automática para el próximo período y
                conservarás acceso completo al servicio hasta el último día del
                mes ya facturado.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-zinc-950">
                3. Política de reembolsos
              </h2>
              <p>
                Debido a que Komervia ofrece 14 días gratuitos para probar la
                plataforma en condiciones reales antes del primer cobro, los
                ciclos mensuales ya iniciados no tienen reembolso prorrateado
                por días no utilizados. Sin embargo, otorgamos reembolso
                completo en caso de:
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Error técnico comprobable de la plataforma que impida el uso
                  del servicio.
                </li>
                <li>
                  Error de facturación comprobable, incluyendo cobros duplicados
                  o cobros realizados tras una cancelación oportuna.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-zinc-950">
                4. Atención de solicitudes
              </h2>
              <p>
                Toda solicitud de cancelación, aclaración de cobro o reembolso
                se atiende directamente en{" "}
                <a
                  href="mailto:soporte@komervia.lat"
                  className="font-medium text-zinc-950 underline underline-offset-2"
                >
                  soporte@komervia.lat
                </a>
                . Incluye el correo electrónico de tu cuenta y el detalle de tu
                solicitud; responderemos en un plazo máximo de 2 días hábiles y
                los reembolsos aprobados se procesarán y acreditarán al método
                de pago original a través de <strong>Dodo Payments</strong>.
              </p>
            </section>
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
            <Link href="/contacto" className="hover:text-zinc-950">
              Contacto
            </Link>
            <a href="mailto:soporte@komervia.lat" className="hover:text-zinc-950">
              soporte@komervia.lat
            </a>
          </div>
        </footer>
      </main>
    </div>
  );
}
