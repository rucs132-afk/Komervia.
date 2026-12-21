"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KomerviaLogo } from "@/components/KomerviaLogo";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "login" | "signup" | "verify_otp";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const supabase = createClient();

    if (mode === "verify_otp") {
      const token = otpCode.replace(/\s+/g, "").trim();
      if (!token) {
        setError("Ingresa el código de verificación enviado a tu correo.");
        setLoading(false);
        return;
      }

      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token,
        type: "signup",
      });

      if (verifyError) {
        setError(verifyError.message);
        setLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
      return;
    }

    if (mode === "login") {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message);
        setLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
      return;
    }

    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL || "https://www.komervia.lat"
    ).replace(/\/+$/, "");

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${siteUrl}/login`,
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    if (data.session) {
      router.push("/dashboard");
      router.refresh();
      return;
    }

    setMessage(
      `Enviamos un código de verificación a ${email.trim()}. Ingrésalo aquí para activar tu cuenta.`
    );
    setOtpCode("");
    setMode("verify_otp");
    setLoading(false);
  }

  async function handleResendOtp() {
    if (loading) return;
    setLoading(true);
    setError(null);
    setMessage(null);

    const supabase = createClient();
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
    });

    if (resendError) {
      setError(resendError.message);
    } else {
      setMessage(`Reenviamos un nuevo código a ${email.trim()}.`);
    }
    setLoading(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-4 py-10 text-[#09090B]">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center transition-opacity hover:opacity-85"
          >
            <KomerviaLogo />
          </Link>
          <p className="mt-2 text-sm text-[#52525B]">
            Panel de reservas para negocios de servicios
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-xs">
          <h1 className="text-xl font-semibold text-[#09090B]">
            {mode === "login"
              ? "Iniciar sesión"
              : mode === "signup"
                ? "Crear cuenta"
                : "Verifica tu correo"}
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            {mode === "login"
              ? "Accede a tu agenda, servicios y configuración."
              : mode === "signup"
                ? "Registra tu cuenta para configurar tu página de reservas."
                : "Ingresa el código de 6 dígitos que enviamos a tu correo."}
          </p>

          {mode !== "verify_otp" && (
            <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                  setMessage(null);
                }}
                className={`h-12 rounded-xl text-sm font-medium transition-colors ${
                  mode === "login"
                    ? "bg-[#18181B] text-white shadow-xs"
                    : "text-[#52525B] hover:text-[#09090B]"
                }`}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                  setMessage(null);
                }}
                className={`h-12 rounded-xl text-sm font-medium transition-colors ${
                  mode === "signup"
                    ? "bg-[#18181B] text-white shadow-xs"
                    : "text-[#52525B] hover:text-[#09090B]"
                }`}
              >
                Registrarse
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === "verify_otp" ? (
              <div>
                <label
                  htmlFor="otpCode"
                  className="block text-sm font-medium text-[#09090B]"
                >
                  Código de verificación
                </label>
                <input
                  id="otpCode"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  maxLength={8}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                  className="mt-1.5 block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 text-center text-lg font-semibold tracking-[0.35em] text-[#09090B] tabular-nums placeholder:tracking-normal placeholder:font-normal placeholder:text-zinc-400 focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
                />
              </div>
            ) : (
              <>
                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-[#09090B]"
                  >
                    Correo electrónico
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="hola@tunegocio.com"
                    className="mt-1.5 block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 text-sm text-[#09090B] placeholder:text-zinc-400 focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-[#09090B]"
                  >
                    Contraseña
                  </label>
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="mt-1.5 block h-12 w-full rounded-xl border border-[#E4E4E7] bg-white px-3.5 text-sm text-[#09090B] placeholder:text-zinc-400 focus:border-[#18181B] focus:outline-none focus:ring-1 focus:ring-[#18181B]"
                  />
                </div>
              </>
            )}

            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
                {error}
              </p>
            )}

            {message && (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-xl bg-[#18181B] px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? "Procesando..."
                : mode === "login"
                  ? "Entrar"
                  : mode === "signup"
                    ? "Crear cuenta"
                    : "Verificar código"}
            </button>

            {mode === "verify_otp" && (
              <div className="flex items-center justify-between pt-1 text-xs text-[#52525B]">
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading}
                  className="font-medium text-[#09090B] underline underline-offset-2 hover:opacity-80 disabled:opacity-50"
                >
                  Reenviar código
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError(null);
                    setMessage(null);
                  }}
                  className="hover:text-[#09090B]"
                >
                  Volver a iniciar sesión
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </main>
  );
}
