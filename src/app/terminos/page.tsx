import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Términos y Condiciones — Komervia",
  description:
    "Términos y condiciones de uso de la plataforma SaaS de reservas Komervia.",
};

export default function TerminosPage() {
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
            Términos y Condiciones de Uso
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            Última actualización: diciembre de 2026
          </p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-zinc-600">
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-zinc-950">
                1. Aceptación y objeto del servicio
              </h2>
              <p>
                Komervia (<strong>www.komervia.lat</strong>) es una plataforma
                de software como servicio (SaaS) que permite a negocios
                independientes de servicios —como barberías, salones de belleza,
                estudios de uñas, spas, centros de detailing y entrenadores—
                publicar su disponibilidad en línea, recibir reservas en bloques
                de 15 minutos y facilitar la confirmación directa por WhatsApp.
                Al crear una cuenta o utilizar la plataforma, aceptas estos
                Términos y Condiciones.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-zinc-950">
                2. Cuentas y responsabilidad del negocio
              </h2>
              <p>
                El titular de la cuenta es responsable de mantener la
                confidencialidad de sus credenciales de acceso y de la veracidad
                de la información publicada en su página pública (nombre del
                negocio, servicios, precios, horarios y número de WhatsApp).
                Komervia actúa únicamente como herramienta tecnológica de
                agendamiento y no es parte en la prestación del servicio final
                entre el negocio y sus clientes.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-zinc-950">
                3. Prueba gratuita de 14 días y suscripción mensual
              </h2>
              <p>
                Komervia opera bajo un modelo de suscripción única (Plan
                Profesional: US$12/mes o RD$750/mes) con un período de prueba
                gratuita de 14 días calendario para nuevos negocios. Durante los
                14 días de prueba puedes evaluar todas las funcionalidades sin
                cargos. Al finalizar la prueba gratuita, y siempre que no hayas
                cancelado previamente, comenzará la suscripción mensual
                recurrente. Todos los pagos, facturación e impuestos aplicables
                son procesados de forma segura por{" "}
                <strong>Dodo Payments</strong> actuando como nuestro{" "}
                <em>Merchant of Record</em>. Puedes cancelar en cualquier
                momento antes de la siguiente fecha de facturación, conforme a
                nuestra{" "}
                <Link
                  href="/reembolsos"
                  className="font-medium text-zinc-950 underline underline-offset-2"
                >
                  Política de Prueba Gratuita, Cancelación y Reembolsos
                </Link>
                .
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-zinc-950">
                4. Uso aceptable
              </h2>
              <p>
                Te comprometes a utilizar Komervia únicamente para actividades
                lícitas y legítimas de gestión de citas. Queda prohibido el uso
                de la plataforma para envío de spam, suplantación de identidad,
                publicación de contenido ilícito o intentos de interferir con la
                seguridad e infraestructura del servicio.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-zinc-950">
                5. Disponibilidad y limitación de responsabilidad
              </h2>
              <p>
                Trabajamos continuamente para mantener una alta disponibilidad
                de la plataforma. Sin embargo, pueden presentarse mantenimientos
                programados o interrupciones ajenas a nuestro control. En la
                máxima medida permitida por la ley aplicable, Komervia no será
                responsable por pérdidas indirectas, lucro cesante o ausencias
                de clientes finales.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-zinc-950">
                6. Contacto y soporte
              </h2>
              <p>
                Si tienes dudas sobre estos Términos y Condiciones, escríbenos a{" "}
                <a
                  href="mailto:soporte@komervia.lat"
                  className="font-medium text-zinc-950 underline underline-offset-2"
                >
                  soporte@komervia.lat
                </a>
                .
              </p>
            </section>
          </div>
        </article>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500">
          <span>© 2026 Komervia</span>
          <div className="flex flex-wrap gap-4">
            <Link href="/privacidad" className="hover:text-zinc-950">
              Privacidad
            </Link>
            <Link href="/reembolsos" className="hover:text-zinc-950">
              Cancelación y Reembolsos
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
