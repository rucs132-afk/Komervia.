"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KomerviaLogo } from "@/components/KomerviaLogo";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "login" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const supabase = createClient();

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
      "Cuenta creada. Revisa tu correo para confirmar tu cuenta y luego inicia sesión."
    );
    setMode("login");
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
            {mode === "login" ? "Iniciar sesión" : "Crear cuenta"}
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            {mode === "login"
              ? "Accede a tu agenda, servicios y configuración."
              : "Registra tu cuenta para configurar tu página de reservas."}
          </p>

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

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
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
                  : "Crear cuenta"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
