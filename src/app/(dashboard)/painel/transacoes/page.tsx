import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { TransacoesClient } from "./transacoes-client";

interface Props {
  searchParams: Promise<{
    pagina?: string;
    pesquisa?: string;
    categoria?: string;
    tipo?: string;
    de?: string;
    ate?: string;
  }>;
}

export default async function TransacoesPage({ searchParams }: Props) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/entrar");

  const page = parseInt(params.pagina || "1");
  const perPage = 25;
  const offset = (page - 1) * perPage;

  let query = supabase
    .from("transacoes")
    .select("*, categorias(id, nome, cor, icone)", { count: "exact" })
    .eq("user_id", user.id)
    .order("data", { ascending: false })
    .range(offset, offset + perPage - 1);

  if (params.pesquisa) {
    query = query.ilike("descricao", `%${params.pesquisa}%`);
  }
  if (params.categoria && params.categoria !== "todas") {
    query = query.eq("categoria_id", params.categoria);
  }
  if (params.tipo && params.tipo !== "todos") {
    query = query.eq("tipo", params.tipo);
  }
  if (params.de) {
    query = query.gte("data", params.de);
  }
  if (params.ate) {
    query = query.lte("data", params.ate);
  }

  const { data: transacoes, count } = await query;

  const { data: categorias } = await supabase
    .from("categorias")
    .select("id, nome, cor, icone, tipo_orcamento")
    .eq("user_id", user.id)
    .order("nome");

  return (
    <TransacoesClient
      transacoes={transacoes || []}
      categorias={categorias || []}
      total={count || 0}
      page={page}
      perPage={perPage}
      filters={params}
    />
  );
}
