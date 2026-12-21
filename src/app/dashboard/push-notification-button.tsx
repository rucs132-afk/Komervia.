"use client";

import { useEffect, useState } from "react";
import { Bell, BellRing, Loader2, Smartphone } from "lucide-react";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

interface PushNotificationButtonProps {
  accentColor: string;
}

type PushUiState =
  | "checking"
  | "unsupported"
  | "ios_install_required"
  | "granted"
  | "denied"
  | "prompt";

function detectPushUiState(): PushUiState {
  if (typeof window === "undefined") {
    return "checking";
  }

  const isIos =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  if (isIos && !isStandalone) {
    return "ios_install_required";
  }

  if (
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  ) {
    return "unsupported";
  }

  if (Notification.permission === "granted") {
    return "granted";
  }

  if (Notification.permission === "denied") {
    return "denied";
  }

  return "prompt";
}

export function PushNotificationButton({
  accentColor,
}: PushNotificationButtonProps) {
  const [state, setState] = useState<PushUiState>("checking");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justEnabled, setJustEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setState(detectPushUiState());
      }
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleEnablePush() {
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidPublicKey) {
        setError("Las notificaciones aún no están configuradas en el servidor.");
        setLoading(false);
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "prompt");
        setLoading(false);
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
      });
      await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        const keyBytes = urlBase64ToUint8Array(vapidPublicKey);
        const keyBuffer = new ArrayBuffer(keyBytes.byteLength);
        new Uint8Array(keyBuffer).set(keyBytes);

        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBuffer,
        });
      }

      const json = subscription.toJSON();
      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: json.keys,
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(
          data?.error ?? "No se pudo guardar la suscripción de notificaciones."
        );
        setLoading(false);
        return;
      }

      setJustEnabled(true);
      setState("granted");
    } catch {
      setError(
        "No pudimos activar las notificaciones en este dispositivo. Intenta nuevamente."
      );
    } finally {
      setLoading(false);
    }
  }

  if (state === "checking" || state === "unsupported") {
    return null;
  }

  if (state === "granted" && !justEnabled) {
    return null;
  }

  if (justEnabled) {
    return (
      <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
        <BellRing className="h-4 w-4 shrink-0" />
        Notificaciones activadas. Te avisaremos al instante cuando alguien reserve una cita.
      </div>
    );
  }

  if (state === "ios_install_required") {
    return (
      <div className="flex items-start gap-2.5 rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-xs leading-relaxed text-zinc-600 shadow-xs">
        <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-zinc-700" />
        <p>
          Para recibir notificaciones en iPhone, agrega{" "}
          <span className="font-medium text-zinc-950">Komervia</span> a tu
          pantalla de inicio (botón Compartir →{" "}
          <span className="font-medium text-zinc-950">
            Añadir a pantalla de inicio
          </span>
          ) y ábrela desde ahí.
        </p>
      </div>
    );
  }

  if (state === "denied") {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-xs text-zinc-600 shadow-xs">
        Las notificaciones están bloqueadas en tu navegador. Actívalas en la
        configuración del sitio para recibir avisos de nuevas citas.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs sm:px-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5 sm:items-center">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700 sm:mt-0">
            <Bell className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-medium text-zinc-950">
              Alertas de nuevas citas
            </p>
            <p className="text-xs text-zinc-500">
              Recibe una notificación en tu celular o PC cada vez que reserven.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleEnablePush}
          disabled={loading}
          style={{ backgroundColor: accentColor }}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-medium text-white shadow-xs transition-opacity hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
        >
          {loading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Activando...
            </>
          ) : (
            <>
              <Bell className="h-3.5 w-3.5" />
              Activar notificaciones
            </>
          )}
        </button>
      </div>

      {error && (
        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
