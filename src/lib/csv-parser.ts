import Papa from "papaparse";
import type { CSVPreview, ColumnMapping } from "./types";

export function detectDelimiter(text: string): string {
  const firstLines = text.split("\n").slice(0, 5).join("\n");
  const delimiters = [",", ";", "\t", "|"];
  let best = ",";
  let bestCount = 0;

  for (const d of delimiters) {
    const count = (firstLines.match(new RegExp(`\\${d}`, "g")) || []).length;
    if (count > bestCount) {
      bestCount = count;
      best = d;
    }
  }

  return best;
}

export function parseCSVPreview(
  text: string,
  maxRows = 5
): CSVPreview {
  const delimiter = detectDelimiter(text);

  const result = Papa.parse<string[]>(text, {
    delimiter,
    header: false,
    preview: maxRows + 1,
    skipEmptyLines: true,
  });

  const allRows = result.data;
  const headers = allRows[0] || [];
  const rows = allRows.slice(1, maxRows + 1);

  const lines = text.split("\n").filter((l) => l.trim().length > 0);

  return {
    headers,
    rows,
    delimiter,
    totalRows: Math.max(0, lines.length - 1),
  };
}

export function parseFullCSV(text: string, delimiter: string): string[][] {
  const result = Papa.parse<string[]>(text, {
    delimiter,
    header: false,
    skipEmptyLines: true,
  });

  return result.data.slice(1);
}

export function guessColumnMapping(headers: string[]): Partial<ColumnMapping> {
  const mapping: Partial<ColumnMapping> = {};
  const lower = headers.map((h) => h.toLowerCase().trim());

  const datePatterns = ["data", "date", "dt", "dia"];
  const descPatterns = ["descri", "descrição", "descricao", "description", "detail", "referencia", "ref"];
  const amountPatterns = ["valor", "amount", "montante", "quantia", "total"];
  const debitPatterns = ["debito", "débito", "debit", "saida", "saída"];
  const creditPatterns = ["credito", "crédito", "credit", "entrada"];

  for (let i = 0; i < lower.length; i++) {
    const h = lower[i];
    if (!mapping.data && datePatterns.some((p) => h.includes(p))) {
      mapping.data = headers[i];
    }
    if (!mapping.descricao && descPatterns.some((p) => h.includes(p))) {
      mapping.descricao = headers[i];
    }
    if (!mapping.valor && amountPatterns.some((p) => h.includes(p))) {
      mapping.valor = headers[i];
    }
    if (!mapping.debito && debitPatterns.some((p) => h.includes(p))) {
      mapping.debito = headers[i];
    }
    if (!mapping.credito && creditPatterns.some((p) => h.includes(p))) {
      mapping.credito = headers[i];
    }
  }

  return mapping;
}

export function parseDate(value: string): string | null {
  if (!value) return null;
  const cleaned = value.trim();

  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = cleaned.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  }

  // YYYY-MM-DD
  const ymd = cleaned.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})$/);
  if (ymd) {
    return `${ymd[1]}-${ymd[2].padStart(2, "0")}-${ymd[3].padStart(2, "0")}`;
  }

  const d = new Date(cleaned);
  if (!isNaN(d.getTime())) {
    return d.toISOString().split("T")[0];
  }

  return null;
}

export function parseAmount(value: string): number {
  if (!value) return 0;
  let cleaned = value.trim();
  // Remove currency symbols and spaces
  cleaned = cleaned.replace(/[A-Za-z$€£Kk\s]/g, "");
  // Handle European format: 1.234,56 -> 1234.56
  if (cleaned.includes(",") && cleaned.includes(".")) {
    if (cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")) {
      cleaned = cleaned.replace(/\./g, "").replace(",", ".");
    } else {
      cleaned = cleaned.replace(/,/g, "");
    }
  } else if (cleaned.includes(",")) {
    cleaned = cleaned.replace(",", ".");
  }

  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

export function generateTransactionHash(data: string, descricao: string, valor: number): string {
  const raw = `${data}|${descricao}|${valor}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    const char = raw.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}
