import Link from "next/link";
import { ArrowRight, Check, Clock, Mail, MessageCircle } from "lucide-react";
import { KomerviaLogo } from "@/components/KomerviaLogo";

const NICHES = [
  "Barberías",
  "Salones de belleza",
  "Estudios de uñas",
  "Spas y Estética",
  "Auto Detailing",
  "Entrenadores y Consultorios",
];

const MOCKUP_SLOTS = [
  { time: "10:00", selected: false },
  { time: "10:15", selected: true },
  { time: "10:30", selected: false },
  { time: "10:45", selected: false },
  { time: "11:00", selected: false },
  { time: "11:15", selected: false },
];

const STEPS = [
  {
    number: "01",
    title: "Configuras tus servicios y horario",
    description:
      "Define tus servicios con duración en bloques de 15 minutos, precios en RD$, horario de atención y color de marca.",
  },
  {
    number: "02",
    title: "Compartes tu enlace único",
    description:
      "Publica www.komervia.lat/tu-negocio en tu biografía de Instagram, perfil de WhatsApp o tarjetas de presentación.",
  },
  {
    number: "03",
    title: "Tus clientes reservan solos",
    description:
      "Eligen servicio, fecha y horario libre sin choques y te envían su confirmación lista por WhatsApp en un toque.",
  },
];

const PLAN_FEATURES = [
  "Citas ilimitadas sin comisiones por reserva",
  "Agenda inteligente en bloques de 15 minutos",
  "Confirmación automática por WhatsApp",
  "Bloqueo de horarios (almuerzo, cierres y descansos)",
  "Personalización de marca y color de acento",
  "Soporte prioritario vía soporte@komervia.lat",
];

const FAQS = [
  {
    question: "¿Cómo funciona la prueba gratuita de 14 días?",
    answer:
      "Al crear tu cuenta obtienes acceso completo a todas las funciones del Plan Profesional durante 14 días sin costo. Si decides continuar, la suscripción mensual es de US$12/mes (o RD$750/mes). Si cancelas antes de terminar los 14 días, no se realiza ningún cobro.",
  },
  {
    question: "¿Puedo cancelar en cualquier momento?",
    answer:
      "Sí. No hay contratos ni penalidades. Puedes cancelar tu suscripción en cualquier momento antes del siguiente ciclo de facturación y conservarás el acceso hasta el final del período ya pagado.",
  },
  {
    question: "¿Cómo evita Komervia choques o dobles reservas en los horarios?",
    answer:
      "Tu agenda calcula automáticamente los espacios libres cada 15 minutos según la duración de cada servicio, las citas confirmadas y tus horarios bloqueados. Antes de guardar una cita, el sistema valida nuevamente en servidor que el bloque siga disponible.",
  },
  {
    question: "¿Funciona desde el celular sin instalar aplicaciones?",
    answer:
      "Sí. Tanto tu panel de administración como la página pública de reservas están diseñados mobile-first para usarse cómodamente con una sola mano desde cualquier navegador móvil, sin que tus clientes deban instalar apps.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      {/* Navbar */}
      <header className="sticky top-0 z-20 border-b border-zinc-200 bg-zinc-50/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="transition-opacity hover:opacity-85">
            <KomerviaLogo />
          </Link>

          <nav className="flex items-center gap-2">
            <Link
              href="/login"
              className="inline-flex h-11 items-center justify-center rounded-xl px-3.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
            >
              Iniciar sesión
            </Link>
            <Link
              href="/login"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white shadow-xs transition-colors hover:bg-zinc-800"
            >
              Probar 14 días gratis
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-5xl px-4 pb-14 pt-12 sm:px-6 sm:pb-20 sm:pt-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Hero Copy */}
            <div className="text-center lg:col-span-7 lg:text-left">
              <span className="inline-flex items-center rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-600 shadow-xs">
                Software SaaS de citas y reservas online
              </span>

              <h1 className="mt-5 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-5xl sm:leading-[1.08]">
                Reservas online sin choques y confirmación directa por WhatsApp
              </h1>

              <p className="mt-5 text-base leading-relaxed text-zinc-600 sm:text-lg">
                Komervia organiza tu agenda en bloques de 15 minutos para
                barberías, salones, estudios y negocios de servicios. Comparte
                tu enlace, evita dobles reservas y confirma citas por WhatsApp.
              </p>

              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row lg:justify-start">
                <Link
                  href="/login"
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-6 text-sm font-medium text-white shadow-xs transition-colors hover:bg-zinc-800 active:scale-[0.99] sm:w-auto"
                >
                  Comenzar prueba gratis de 14 días
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#precios"
                  className="inline-flex h-12 w-full items-center justify-center rounded-xl border border-zinc-200 bg-white px-6 text-sm font-medium text-zinc-950 shadow-xs transition-colors hover:bg-zinc-50 active:scale-[0.99] sm:w-auto"
                >
                  Ver precio
                </a>
              </div>

              <p className="mt-4 text-xs text-zinc-500">
                Listo en 3 minutos · Sin apps para tus clientes · Cancela cuando
                quieras
              </p>
            </div>

            {/* Mobile Booking Card Mockup */}
            <div className="mx-auto w-full max-w-[360px] lg:col-span-5 lg:max-w-none">
              <div className="rounded-[28px] border border-zinc-200 bg-white p-3 shadow-sm">
                {/* Browser / Mobile Top Bar */}
                <div className="flex items-center justify-between rounded-2xl border border-zinc-100 bg-zinc-50 px-3.5 py-2">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-zinc-300" />
                    <span className="h-2 w-2 rounded-full bg-zinc-300" />
                    <span className="h-2 w-2 rounded-full bg-zinc-300" />
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">
                    komervia.lat/estudio-norte
                  </span>
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                </div>

                {/* Inner Booking Preview */}
                <div className="mt-3 space-y-3 rounded-2xl border border-zinc-100 bg-zinc-50/70 p-3.5">
                  {/* Business Header */}
                  <div className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                        Barbería &amp; Grooming
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 tabular-nums">
                        <Clock className="h-3 w-3" />
                        9:00 AM – 8:00 PM
                      </span>
                    </div>
                    <p className="mt-2 text-base font-semibold tracking-tight text-zinc-950">
                      Estudio Norte
                    </p>
                  </div>

                  {/* Selected Service */}
                  <div className="rounded-xl border border-zinc-900 bg-white p-3 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-zinc-900 text-white">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-zinc-950">
                            Corte Clásico + Barba
                          </p>
                          <p className="text-[11px] text-zinc-500 tabular-nums">
                            45 min
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-zinc-950 tabular-nums">
                        RD$ 850
                      </span>
                    </div>
                  </div>

                  {/* 15-min Slots */}
                  <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-xs">
                    <div className="flex items-center justify-between text-[11px] text-zinc-500">
                      <span className="font-medium uppercase tracking-wider">
                        Horarios disponibles
                      </span>
                      <span>Hoy</span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                      {MOCKUP_SLOTS.map((slot) => (
                        <div
                          key={slot.time}
                          className={`flex h-9 items-center justify-center rounded-lg border text-xs font-medium tabular-nums ${
                            slot.selected
                              ? "border-zinc-900 bg-zinc-900 text-white shadow-xs"
                              : "border-zinc-200 bg-zinc-50/60 text-zinc-700"
                          }`}
                        >
                          {slot.time}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* WhatsApp Confirm CTA */}
                  <div className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-medium text-white shadow-xs">
                    <MessageCircle className="h-3.5 w-3.5" />
                    Confirmar cita por WhatsApp · 10:15
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Franja sutil de rubros compatibles */}
        <section
          aria-label="Rubros compatibles"
          className="border-y border-zinc-200 bg-white/80 py-5"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="shrink-0 text-xs font-medium uppercase tracking-wider text-zinc-500">
                Ideal para
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
                {NICHES.map((niche) => (
                  <span
                    key={niche}
                    className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700"
                  >
                    {niche}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Cómo funciona */}
        <section className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Cómo funciona
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl">
                Tu agenda lista en menos de 3 minutos
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 sm:text-base">
                Pensado para que puedas operar tu negocio desde el celular sin
                complicaciones técnicas.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
              {STEPS.map((step) => (
                <div
                  key={step.number}
                  className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6 shadow-xs"
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-zinc-950 tabular-nums">
                    {step.number}
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-zinc-950">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Precios — Plan único transparente */}
        <section id="precios" className="border-t border-zinc-200 py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="mx-auto max-w-xl text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Precio simple y transparente
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl">
                Un solo plan con todo incluido
              </h2>
              <p className="mt-2 text-sm text-zinc-600 sm:text-base">
                Sin letras pequeñas, sin comisiones por cita y sin planes
                confusos.
              </p>
            </div>

            <div className="mx-auto mt-10 max-w-lg">
              <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-semibold text-zinc-950">
                    Plan Profesional
                  </h3>
                  <span className="inline-flex items-center rounded-full bg-zinc-900 px-3 py-1 text-xs font-medium text-white">
                    14 días de prueba gratis
                  </span>
                </div>

                <p className="mt-1.5 text-sm text-zinc-600">
                  Acceso completo a todas las herramientas de Komervia para tu
                  negocio.
                </p>

                <div className="mt-6 border-y border-zinc-100 py-5">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-semibold tracking-tight text-zinc-950 tabular-nums">
                      US$12
                    </span>
                    <span className="text-sm text-zinc-500">/ mes</span>
                  </div>
                  <p className="mt-1 text-sm text-zinc-500 tabular-nums">
                    o RD$750 / mes
                  </p>
                </div>

                <ul className="mt-6 space-y-3 text-sm text-zinc-700">
                  {PLAN_FEATURES.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-950" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/login"
                  className="mt-8 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-zinc-800 active:scale-[0.99]"
                >
                  Comenzar prueba gratis de 14 días
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <p className="mt-3.5 text-center text-xs leading-relaxed text-zinc-500">
                  Prueba todas las funciones gratis durante 14 días. Puedes
                  cancelar en cualquier momento antes de finalizar la prueba sin
                  cargos.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Preguntas frecuentes */}
        <section className="border-t border-zinc-200 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Preguntas frecuentes
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl">
                Todo claro antes de empezar
              </h2>
            </div>

            <div className="mt-10 space-y-4">
              {FAQS.map((item) => (
                <div
                  key={item.question}
                  className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-5 shadow-xs sm:p-6"
                >
                  <h3 className="text-sm font-semibold text-zinc-950 sm:text-base">
                    {item.question}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                    {item.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200 bg-zinc-50 py-10">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <KomerviaLogo size="sm" />
              <div className="mt-2">
                <a
                  href="mailto:soporte@komervia.lat"
                  className="inline-flex items-center gap-1.5 text-sm text-zinc-600 hover:text-zinc-950"
                >
                  <Mail className="h-3.5 w-3.5" />
                  soporte@komervia.lat
                </a>
              </div>
            </div>

            <nav
              aria-label="Enlaces legales"
              className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-zinc-600"
            >
              <Link href="/terminos" className="hover:text-zinc-950">
                Términos y Condiciones
              </Link>
              <Link href="/privacidad" className="hover:text-zinc-950">
                Política de Privacidad
              </Link>
              <Link href="/reembolsos" className="hover:text-zinc-950">
                Cancelación y Reembolsos
              </Link>
              <Link href="/contacto" className="hover:text-zinc-950">
                Contacto
              </Link>
            </nav>
          </div>

          <p className="mt-8 border-t border-zinc-200 pt-6 text-xs text-zinc-500">
            © 2026 Komervia. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
