"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function updateTransacaoCategoria(
  transacaoId: string,
  categoriaId: string | null
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("transacoes")
    .update({ categoria_id: categoriaId })
    .eq("id", transacaoId);

  if (error) throw new Error(error.message);
  revalidatePath("/painel/transacoes");
}

export async function deleteTransacao(transacaoId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("transacoes")
    .delete()
    .eq("id", transacaoId);

  if (error) throw new Error(error.message);
  revalidatePath("/painel/transacoes");
}

export async function getCategories() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("categorias")
    .select("*")
    .eq("user_id", user.id)
    .order("nome");

  return data || [];
}
