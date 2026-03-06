"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Upload,
  List,
  PieChart,
  BarChart3,
  Settings,
  LogOut,
} from "lucide-react";
import { signOut } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/painel", label: "Painel", icon: LayoutDashboard },
  { href: "/painel/importar", label: "Importar", icon: Upload },
  { href: "/painel/transacoes", label: "Transações", icon: List },
  { href: "/painel/orcamento", label: "Orçamento", icon: PieChart },
  { href: "/painel/relatorios", label: "Relatórios", icon: BarChart3 },
  { href: "/painel/definicoes", label: "Definições", icon: Settings },
];

export function Sidebar({ className }: { className?: string }) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "flex flex-col h-full bg-sidebar text-sidebar-foreground",
        className
      )}
    >
      <div className="p-6">
        <Link href="/painel" className="text-2xl font-bold text-sidebar-primary">
          Mixa
        </Link>
        <p className="text-xs text-sidebar-foreground/60 mt-1">
          Controla a tua mixa
        </p>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/painel" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-sidebar-border">
        <form action={signOut}>
          <Button
            type="submit"
            variant="ghost"
            className="w-full justify-start gap-3 text-sidebar-foreground/70 hover:text-sidebar-accent-foreground hover:bg-sidebar-accent/50"
          >
            <LogOut className="h-4 w-4" />
            Terminar Sessão
          </Button>
        </form>
      </div>
    </aside>
  );
}
