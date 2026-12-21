"use client";

import { useState } from "react";
import { ArrowRight, Clock, Loader2, Lock, Mail } from "lucide-react";

interface SubscriptionBannerProps {
  subscriptionStatus: string;
  trialDaysRemaining: number;
  isLocked: boolean;
  accentColor: string;
}

export function SubscriptionBanner({
  subscriptionStatus,
  trialDaysRemaining,
  isLocked,
  accentColor,
}: SubscriptionBannerProps) {
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleActivateClick() {
    if (loading) return;
    setLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
      });

      const data = (await response.json().catch(() => null)) as {
        url?: string;
        error?: string;
      } | null;

      if (!response.ok || !data?.url) {
        setErrorMessage(
          data?.error ??
            "No pudimos iniciar el proceso de pago. Intenta nuevamente o escribe a soporte@komervia.lat."
        );
        setLoading(false);
        return;
      }

      window.location.href = data.url;
    } catch {
      setErrorMessage(
        "Error de conexión al iniciar el checkout. Revisa tu internet e intenta nuevamente."
      );
      setLoading(false);
    }
  }

  // Full paywall lock card when trial has expired or subscription is canceled/past_due
  if (isLocked) {
    const title =
      subscriptionStatus === "canceled"
        ? "Tu suscripción está cancelada"
        : subscriptionStatus === "past_due"
          ? "Pago pendiente de tu suscripción"
          : "Tu prueba gratis finalizó";

    const description =
      subscriptionStatus === "past_due"
        ? "Actualiza tu suscripción del Plan Profesional (US$12/mes) para reactivar tus reservas. Tus citas, clientes, servicios y enlace público siguen guardados."
        : "Tu prueba gratis finalizó. Tus citas, clientes, servicios y enlace público siguen guardados. Activa el Plan Profesional (US$12/mes) para reactivar tus reservas.";

    return (
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 text-center shadow-xs sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-50 text-zinc-950">
          <Lock className="h-5 w-5" />
        </div>

        <h2 className="mt-4 text-xl font-semibold tracking-tight text-zinc-950">
          {title}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-zinc-600">
          {description}
        </p>

        <div className="mx-auto mt-6 max-w-sm space-y-3">
          <button
            type="button"
            onClick={handleActivateClick}
            disabled={loading}
            style={{ backgroundColor: accentColor }}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-medium text-white shadow-xs transition-opacity hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Redirigiendo al pago...
              </>
            ) : (
              <>
                Activar plan ($12/mes)
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          {errorMessage && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs leading-relaxed text-red-800"
            >
              {errorMessage}
            </p>
          )}

          <p className="text-xs text-zinc-500">
            ¿Necesitas ayuda?{" "}
            <a
              href="mailto:soporte@komervia.lat"
              className="inline-flex items-center gap-1 font-medium text-zinc-700 hover:text-zinc-950"
            >
              <Mail className="h-3 w-3" />
              soporte@komervia.lat
            </a>
          </p>
        </div>
      </section>
    );
  }

  // Discreet trial banner when subscription_status === 'trialing'
  if (subscriptionStatus === "trialing") {
    const daysLabel =
      trialDaysRemaining === 1
        ? "Te queda 1 día de prueba gratis"
        : `Te quedan ${trialDaysRemaining} días de prueba gratis`;

    return (
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 sm:items-center">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700 sm:mt-0">
              <Clock className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-zinc-950 tabular-nums">
                {daysLabel}
              </p>
              <p className="text-xs text-zinc-500">
                Plan Profesional · US$12/mes · Cancela cuando quieras
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleActivateClick}
            disabled={loading}
            style={{ backgroundColor: accentColor }}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-medium text-white shadow-xs transition-opacity hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Redirigiendo...
              </>
            ) : (
              <>
                Activar plan ($12/mes)
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>

        {errorMessage && (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-relaxed text-red-800"
          >
            {errorMessage}
          </p>
        )}
      </section>
    );
  }

  return null;
}
