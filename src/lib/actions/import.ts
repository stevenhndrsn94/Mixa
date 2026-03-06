"use server";

import { createClient } from "@/lib/supabase/server";
import {
  parseFullCSV,
  parseDate,
  parseAmount,
  generateTransactionHash,
} from "@/lib/csv-parser";
import type { ColumnMapping } from "@/lib/types";

interface ImportResult {
  success: boolean;
  imported: number;
  duplicates: number;
  errors: number;
  message: string;
}

export async function importTransactions(
  csvText: string,
  delimiter: string,
  mapping: ColumnMapping,
  fileName: string
): Promise<ImportResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, imported: 0, duplicates: 0, errors: 0, message: "Não autenticado." };
  }

  const rows = parseFullCSV(csvText, delimiter);
  const headers = csvText.split("\n")[0].split(delimiter).map((h) => h.trim());

  const dataIdx = headers.indexOf(mapping.data);
  const descIdx = headers.indexOf(mapping.descricao);
  const valorIdx = mapping.valor ? headers.indexOf(mapping.valor) : -1;
  const debitoIdx = mapping.debito ? headers.indexOf(mapping.debito) : -1;
  const creditoIdx = mapping.credito ? headers.indexOf(mapping.credito) : -1;

  if (dataIdx === -1 || descIdx === -1) {
    return { success: false, imported: 0, duplicates: 0, errors: 0, message: "Colunas de data ou descrição não encontradas." };
  }

  // Create import record
  const { data: importacao } = await supabase
    .from("importacoes")
    .insert({
      user_id: user.id,
      nome_arquivo: fileName,
      mapeamento_colunas: mapping,
      total_transacoes: rows.length,
    })
    .select("id")
    .single();

  // Get existing hashes to detect duplicates
  const { data: existingTransactions } = await supabase
    .from("transacoes")
    .select("hash")
    .eq("user_id", user.id)
    .not("hash", "is", null);

  const existingHashes = new Set(
    (existingTransactions || []).map((t) => t.hash)
  );

  let imported = 0;
  let duplicates = 0;
  let errors = 0;
  const batch: {
    user_id: string;
    data: string;
    descricao: string;
    valor: number;
    tipo: "debito" | "credito";
    hash: string;
    importacao_id: string | null;
  }[] = [];

  for (const row of rows) {
    try {
      const rawDate = row[dataIdx]?.trim();
      const descricao = row[descIdx]?.trim();

      if (!rawDate || !descricao) {
        errors++;
        continue;
      }

      const data = parseDate(rawDate);
      if (!data) {
        errors++;
        continue;
      }

      let valor: number;
      let tipo: "debito" | "credito";

      if (debitoIdx !== -1 && creditoIdx !== -1) {
        const debitoVal = parseAmount(row[debitoIdx] || "");
        const creditoVal = parseAmount(row[creditoIdx] || "");
        if (creditoVal > 0) {
          valor = creditoVal;
          tipo = "credito";
        } else {
          valor = Math.abs(debitoVal);
          tipo = "debito";
        }
      } else if (valorIdx !== -1) {
        const rawVal = parseAmount(row[valorIdx] || "");
        valor = Math.abs(rawVal);
        tipo = rawVal >= 0 ? "credito" : "debito";
      } else {
        errors++;
        continue;
      }

      if (valor === 0) {
        errors++;
        continue;
      }

      const hash = generateTransactionHash(data, descricao, valor);

      if (existingHashes.has(hash)) {
        duplicates++;
        continue;
      }
      existingHashes.add(hash);

      batch.push({
        user_id: user.id,
        data,
        descricao,
        valor,
        tipo,
        hash,
        importacao_id: importacao?.id || null,
      });
    } catch {
      errors++;
    }
  }

  if (batch.length > 0) {
    const CHUNK_SIZE = 500;
    for (let i = 0; i < batch.length; i += CHUNK_SIZE) {
      const chunk = batch.slice(i, i + CHUNK_SIZE);
      const { error } = await supabase.from("transacoes").insert(chunk);
      if (error) {
        return {
          success: false,
          imported,
          duplicates,
          errors: errors + chunk.length,
          message: `Erro ao guardar: ${error.message}`,
        };
      }
      imported += chunk.length;
    }
  }

  return {
    success: true,
    imported,
    duplicates,
    errors,
    message: `${imported} transações importadas com sucesso.${duplicates > 0 ? ` ${duplicates} duplicadas ignoradas.` : ""}${errors > 0 ? ` ${errors} linhas com erros.` : ""}`,
  };
}
