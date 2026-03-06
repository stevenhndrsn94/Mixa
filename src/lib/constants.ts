export const APP_NAME = "Mixa";
export const APP_SLOGAN = "Controla a tua mixa";
export const APP_DESCRIPTION =
  "A ferramenta financeira feita para Angola. Importa os teus extractos bancários, categoriza despesas e toma controlo do teu dinheiro.";
export const CURRENCY = "AOA";
export const CURRENCY_SYMBOL = "Kz";
export const CURRENCY_LOCALE = "pt-AO";

export function formatCurrency(value: number): string {
  return `${new Intl.NumberFormat("pt-AO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)} ${CURRENCY_SYMBOL}`;
}

export const BUDGET_RULES = {
  necessidades: { label: "Necessidades", percent: 50 },
  desejos: { label: "Desejos", percent: 30 },
  poupanca: { label: "Poupança & Dívidas", percent: 20 },
} as const;

export type BudgetType = keyof typeof BUDGET_RULES;

export const DEFAULT_CATEGORIES: {
  nome: string;
  tipo_orcamento: BudgetType;
  percentagem_sugerida: number;
  icone: string;
  cor: string;
}[] = [
  { nome: "Habitação", tipo_orcamento: "necessidades", percentagem_sugerida: 25, icone: "Home", cor: "#E67E22" },
  { nome: "Alimentação", tipo_orcamento: "necessidades", percentagem_sugerida: 15, icone: "UtensilsCrossed", cor: "#E74C3C" },
  { nome: "Transporte", tipo_orcamento: "necessidades", percentagem_sugerida: 5, icone: "Car", cor: "#3498DB" },
  { nome: "Serviços", tipo_orcamento: "necessidades", percentagem_sugerida: 5, icone: "Zap", cor: "#F39C12" },
  { nome: "Comunicações", tipo_orcamento: "desejos", percentagem_sugerida: 5, icone: "Smartphone", cor: "#9B59B6" },
  { nome: "Lazer", tipo_orcamento: "desejos", percentagem_sugerida: 5, icone: "Music", cor: "#1ABC9C" },
  { nome: "Vestuário", tipo_orcamento: "desejos", percentagem_sugerida: 5, icone: "Shirt", cor: "#E91E63" },
  { nome: "Saúde", tipo_orcamento: "desejos", percentagem_sugerida: 5, icone: "Heart", cor: "#FF5722" },
  { nome: "Educação", tipo_orcamento: "desejos", percentagem_sugerida: 5, icone: "GraduationCap", cor: "#2196F3" },
  { nome: "Outros", tipo_orcamento: "desejos", percentagem_sugerida: 5, icone: "MoreHorizontal", cor: "#95A5A6" },
  { nome: "Poupança", tipo_orcamento: "poupanca", percentagem_sugerida: 10, icone: "PiggyBank", cor: "#27AE60" },
  { nome: "Investimentos", tipo_orcamento: "poupanca", percentagem_sugerida: 5, icone: "TrendingUp", cor: "#00BCD4" },
  { nome: "Dívidas", tipo_orcamento: "poupanca", percentagem_sugerida: 5, icone: "CreditCard", cor: "#FF9800" },
];
