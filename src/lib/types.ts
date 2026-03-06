export interface Profile {
  id: string;
  nome: string | null;
  email: string | null;
  rendimento_mensal: number;
  moeda: string;
  created_at: string;
  updated_at: string;
}

export interface Conta {
  id: string;
  user_id: string;
  nome: string;
  tipo: "corrente" | "poupanca" | "cartao";
  saldo_atual: number;
  banco: string | null;
  created_at: string;
}

export interface Categoria {
  id: string;
  user_id: string;
  nome: string;
  tipo_orcamento: "necessidades" | "desejos" | "poupanca";
  percentagem_sugerida: number;
  icone: string;
  cor: string;
  is_default: boolean;
  created_at: string;
}

export interface Transacao {
  id: string;
  user_id: string;
  conta_id: string | null;
  categoria_id: string | null;
  data: string;
  descricao: string;
  valor: number;
  tipo: "debito" | "credito";
  notas: string | null;
  importacao_id: string | null;
  hash: string | null;
  created_at: string;
  categoria?: Categoria;
  conta?: Conta;
}

export interface Importacao {
  id: string;
  user_id: string;
  conta_id: string | null;
  nome_arquivo: string;
  mapeamento_colunas: ColumnMapping | null;
  total_transacoes: number;
  created_at: string;
}

export interface RegraCagetoria {
  id: string;
  user_id: string;
  palavra_chave: string;
  categoria_id: string;
  created_at: string;
}

export interface Orcamento {
  id: string;
  user_id: string;
  categoria_id: string;
  valor_alocado: number;
  mes: number;
  ano: number;
  created_at: string;
}

export interface ColumnMapping {
  data: string;
  descricao: string;
  valor: string;
  tipo?: string;
  debito?: string;
  credito?: string;
}

export interface CSVPreview {
  headers: string[];
  rows: string[][];
  delimiter: string;
  totalRows: number;
}
