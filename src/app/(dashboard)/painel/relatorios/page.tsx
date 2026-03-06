import { Card, CardContent } from "@/components/ui/card";
import { BarChart3 } from "lucide-react";

export default function RelatoriosPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Relatórios</h1>
        <p className="text-muted-foreground">
          Analisa as tuas finanças com gráficos detalhados
        </p>
      </div>
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <BarChart3 className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-semibold">Em Breve</h3>
          <p className="text-sm text-muted-foreground max-w-sm mt-1">
            Gráficos de despesas, tendências mensais e comparações por categoria
            estarão disponíveis em breve.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
