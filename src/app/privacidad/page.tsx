import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Política de Privacidad — Komervia",
  description:
    "Política de privacidad y manejo mínimo de datos en la plataforma Komervia.",
};

export default function PrivacidadPage() {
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
            Política de Privacidad
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            Última actualización: diciembre de 2026
          </p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-zinc-600">
            <section className="space-y-2">
              <h2 className="text-base font-semibold text-zinc-950">
                1. Compromiso de recopilación mínima
              </h2>
              <p>
                En Komervia (<strong>www.komervia.lat</strong>) recopilamos
                únicamente los datos estrictamente necesarios para operar las
                cuentas de los negocios y gestionar las reservas de citas. No
                vendemos, alquilamos ni compartimos información personal con
                terceros con fines publicitarios.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-zinc-950">
                2. Datos que recopilamos
              </h2>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <span className="font-medium text-zinc-950">
                    De los negocios registrados:
                  </span>{" "}
                  correo electrónico de acceso, nombre comercial, categoría del
                  negocio, descripción breve, número de WhatsApp comercial,
                  horarios de operación y catálogo de servicios.
                </li>
                <li>
                  <span className="font-medium text-zinc-950">
                    De los clientes que reservan una cita:
                  </span>{" "}
                  nombre, número de teléfono/WhatsApp, servicio seleccionado,
                  fecha y horario de la reserva.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-zinc-950">
                3. Finalidad del tratamiento
              </h2>
              <p>
                Los datos de reservas se utilizan exclusivamente para registrar
                la cita en la agenda del negocio elegido, evitar solapamientos
                de horarios y permitir que el negocio y el cliente se comuniquen
                directamente por WhatsApp en relación con esa cita.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-zinc-950">
                4. Seguridad y almacenamiento
              </h2>
              <p>
                Utilizamos infraestructura moderna con cifrado en tránsito
                (HTTPS/TLS) y controles de acceso por fila (Row Level Security)
                para que únicamente cada negocio autenticado pueda administrar
                su configuración, servicios, bloqueos y citas. Los pagos de
                suscripción, cobros y facturación son procesados directamente
                por <strong>Dodo Payments</strong> como{" "}
                <em>Merchant of Record</em>; Komervia no almacena números
                completos de tarjetas de crédito ni códigos de seguridad.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-semibold text-zinc-950">
                5. Derechos de acceso, corrección y eliminación
              </h2>
              <p>
                Tanto los negocios como los clientes finales pueden solicitar la
                actualización o eliminación de sus datos personales en cualquier
                momento escribiendo a{" "}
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
            <Link href="/terminos" className="hover:text-zinc-950">
              Términos y Condiciones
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
