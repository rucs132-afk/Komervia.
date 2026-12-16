"use client";

import { useState, type ReactNode } from "react";
import { Briefcase, Calendar, SlidersHorizontal } from "lucide-react";

type DashboardTab = "agenda" | "services" | "business";

interface DashboardTabsProps {
  accentColor: string;
  agendaPanel: ReactNode;
  servicesPanel: ReactNode;
  businessPanel: ReactNode;
}

const TABS: { id: DashboardTab; label: string; icon: typeof Calendar }[] = [
  { id: "agenda", label: "Agenda de hoy", icon: Calendar },
  { id: "services", label: "Servicios", icon: Briefcase },
  { id: "business", label: "Mi negocio", icon: SlidersHorizontal },
];

export function DashboardTabs({
  accentColor,
  agendaPanel,
  servicesPanel,
  businessPanel,
}: DashboardTabsProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>("agenda");

  return (
    <div className="space-y-5">
      <nav
        aria-label="Secciones del panel"
        className="grid grid-cols-3 gap-1.5 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xs"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={
                isActive ? { backgroundColor: accentColor } : undefined
              }
              className={`inline-flex h-12 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-medium transition-all sm:text-sm ${
                isActive
                  ? "text-white shadow-xs"
                  : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <div>
        {activeTab === "agenda" && agendaPanel}
        {activeTab === "services" && servicesPanel}
        {activeTab === "business" && businessPanel}
      </div>
    </div>
  );
}
