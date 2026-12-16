"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSignOut() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={loading}
      className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-4 text-sm font-medium text-[#09090B] transition-colors hover:bg-zinc-50 active:scale-[0.99] disabled:opacity-50"
    >
      <LogOut className="h-4 w-4 text-[#52525B]" />
      {loading ? "Saliendo..." : "Cerrar sesión"}
    </button>
  );
}
