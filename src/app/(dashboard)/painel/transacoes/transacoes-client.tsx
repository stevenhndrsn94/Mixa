"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Filter,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";
import { formatCurrency } from "@/lib/constants";
import { updateTransacaoCategoria } from "@/lib/actions/transacoes";
import { toast } from "sonner";

interface CategoriaLight {
  id: string;
  nome: string;
  cor: string;
  icone: string;
  tipo_orcamento: string;
}

interface TransacaoRow {
  id: string;
  data: string;
  descricao: string;
  valor: number;
  tipo: "debito" | "credito";
  categoria_id: string | null;
  categorias: {
    id: string;
    nome: string;
    cor: string;
    icone: string;
  } | null;
}

interface Props {
  transacoes: TransacaoRow[];
  categorias: CategoriaLight[];
  total: number;
  page: number;
  perPage: number;
  filters: {
    pesquisa?: string;
    categoria?: string;
    tipo?: string;
    de?: string;
    ate?: string;
  };
}

export function TransacoesClient({
  transacoes,
  categorias,
  total,
  page,
  perPage,
  filters,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(filters.pesquisa || "");

  const totalPages = Math.ceil(total / perPage);

  function updateFilters(updates: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    }
    params.delete("pagina");
    router.push(`/painel/transacoes?${params.toString()}`);
  }

  function goToPage(p: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("pagina", String(p));
    router.push(`/painel/transacoes?${params.toString()}`);
  }

  async function handleCategoryChange(transacaoId: string, categoriaId: string) {
    startTransition(async () => {
      try {
        await updateTransacaoCategoria(
          transacaoId,
          categoriaId === "__none" ? null : categoriaId
        );
        toast.success("Categoria actualizada");
      } catch {
        toast.error("Erro ao actualizar categoria");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Transações</h1>
        <p className="text-muted-foreground">
          {total} transação{total !== 1 ? "ões" : ""} encontrada
          {total !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Pesquisar por descrição..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    updateFilters({ pesquisa: search });
                  }
                }}
                className="pl-9"
              />
            </div>
            <Select
              value={filters.categoria || "todas"}
              onValueChange={(v) => updateFilters({ categoria: v })}
            >
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as categorias</SelectItem>
                {categorias.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-full inline-block"
                        style={{ backgroundColor: c.cor }}
                      />
                      {c.nome}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={filters.tipo || "todos"}
              onValueChange={(v) => updateFilters({ tipo: v })}
            >
              <SelectTrigger className="w-full sm:w-[140px]">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="debito">Débito</SelectItem>
                <SelectItem value="credito">Crédito</SelectItem>
              </SelectContent>
            </Select>
            <Input
              type="date"
              value={filters.de || ""}
              onChange={(e) => updateFilters({ de: e.target.value })}
              className="w-full sm:w-[150px]"
              placeholder="De"
            />
            <Input
              type="date"
              value={filters.ate || ""}
              onChange={(e) => updateFilters({ ate: e.target.value })}
              className="w-full sm:w-[150px]"
              placeholder="Até"
            />
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {transacoes.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <p>Nenhuma transação encontrada</p>
              <p className="text-sm mt-1">
                Ajusta os filtros ou importa um extracto
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[110px]">Data</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead className="w-[180px]">Categoria</TableHead>
                    <TableHead className="text-right w-[140px]">
                      Valor
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transacoes.map((t) => (
                    <TableRow key={t.id} className={isPending ? "opacity-60" : ""}>
                      <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                        {new Date(t.data).toLocaleDateString("pt-AO")}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {t.tipo === "credito" ? (
                            <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <ArrowUpRight className="h-3.5 w-3.5 text-destructive shrink-0" />
                          )}
                          <span className="text-sm">{t.descricao}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={t.categoria_id || "__none"}
                          onValueChange={(v) => handleCategoryChange(t.id, v)}
                        >
                          <SelectTrigger className="h-8 text-xs w-full">
                            <SelectValue>
                              {t.categorias ? (
                                <span className="flex items-center gap-1.5">
                                  <span
                                    className="h-2 w-2 rounded-full inline-block"
                                    style={{ backgroundColor: t.categorias.cor }}
                                  />
                                  {t.categorias.nome}
                                </span>
                              ) : (
                                <span className="text-muted-foreground">
                                  Sem categoria
                                </span>
                              )}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none">Sem categoria</SelectItem>
                            {categorias.map((c) => (
                              <SelectItem key={c.id} value={c.id}>
                                <span className="flex items-center gap-1.5">
                                  <span
                                    className="h-2 w-2 rounded-full inline-block"
                                    style={{ backgroundColor: c.cor }}
                                  />
                                  {c.nome}
                                </span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant={t.tipo === "credito" ? "default" : "destructive"}
                          className="font-mono text-xs"
                        >
                          {t.tipo === "credito" ? "+" : "-"}
                          {formatCurrency(Math.abs(Number(t.valor)))}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Página {page} de {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(page - 1)}
              disabled={page <= 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(page + 1)}
              disabled={page >= totalPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
