import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/constants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  TrendingDown,
  Upload,
  List,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function PainelPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const now = new Date();
  const firstOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  const lastOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()}`;

  const { data: transacoes } = await supabase
    .from("transacoes")
    .select("valor, tipo, data, descricao, categorias(nome, cor)")
    .eq("user_id", user!.id)
    .gte("data", firstOfMonth)
    .lte("data", lastOfMonth)
    .order("data", { ascending: false });

  const { data: profile } = await supabase
    .from("profiles")
    .select("rendimento_mensal")
    .eq("id", user!.id)
    .single();

  const totalReceitas = (transacoes || [])
    .filter((t) => t.tipo === "credito")
    .reduce((sum, t) => sum + Number(t.valor), 0);

  const totalDespesas = (transacoes || [])
    .filter((t) => t.tipo === "debito")
    .reduce((sum, t) => sum + Math.abs(Number(t.valor)), 0);

  const saldo = totalReceitas - totalDespesas;
  const rendimento = Number(profile?.rendimento_mensal || 0);

  const recentTransactions = (transacoes || []).slice(0, 5);

  const mesNome = now.toLocaleDateString("pt-AO", { month: "long", year: "numeric" });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Painel</h1>
        <p className="text-muted-foreground capitalize">{mesNome}</p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Saldo do Mês
            </CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-bold ${saldo >= 0 ? "text-emerald-600" : "text-destructive"}`}>
              {formatCurrency(saldo)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Receitas
            </CardTitle>
            <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-emerald-600">
              {formatCurrency(totalReceitas)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Despesas
            </CardTitle>
            <ArrowUpRight className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-destructive">
              {formatCurrency(totalDespesas)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Rendimento Mensal
            </CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {rendimento > 0 ? formatCurrency(rendimento) : "Não definido"}
            </p>
            {rendimento === 0 && (
              <Link href="/painel/definicoes">
                <span className="text-xs text-primary hover:underline">
                  Definir rendimento
                </span>
              </Link>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions + Recent Transactions */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Acções Rápidas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link href="/painel/importar" className="block">
              <Button variant="outline" className="w-full justify-start gap-3 h-12">
                <Upload className="h-4 w-4 text-primary" />
                Importar Extracto CSV
              </Button>
            </Link>
            <Link href="/painel/transacoes" className="block">
              <Button variant="outline" className="w-full justify-start gap-3 h-12">
                <List className="h-4 w-4 text-primary" />
                Ver Todas as Transações
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Recent Transactions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Últimas Transações</CardTitle>
            {recentTransactions.length > 0 && (
              <Link href="/painel/transacoes">
                <Button variant="ghost" size="sm" className="text-xs">
                  Ver todas
                </Button>
              </Link>
            )}
          </CardHeader>
          <CardContent>
            {recentTransactions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">Nenhuma transação este mês</p>
                <p className="text-xs mt-1">
                  Importa um extracto para começar
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentTransactions.map((t, i) => {
                  const catRaw = t.categorias;
                  const cat = Array.isArray(catRaw) ? catRaw[0] as { nome: string; cor: string } | undefined : catRaw as { nome: string; cor: string } | null;
                  return (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: cat?.cor || "#95A5A6" }}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">
                            {t.descricao}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(t.data).toLocaleDateString("pt-AO")}
                            {cat ? ` · ${cat.nome}` : ""}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-sm font-medium shrink-0 ${
                          t.tipo === "credito"
                            ? "text-emerald-600"
                            : "text-destructive"
                        }`}
                      >
                        {t.tipo === "credito" ? "+" : "-"}
                        {formatCurrency(Math.abs(Number(t.valor)))}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
