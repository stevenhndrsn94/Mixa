import { Card, CardContent } from "@/components/ui/card";
import { PieChart } from "lucide-react";

export default function OrcamentoPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Orçamento</h1>
        <p className="text-muted-foreground">
          Define como distribuir o teu rendimento
        </p>
      </div>
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <PieChart className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-semibold">Em Breve</h3>
          <p className="text-sm text-muted-foreground max-w-sm mt-1">
            A ferramenta de orçamento com a regra 50/30/20 adaptada para Angola
            estará disponível em breve.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
