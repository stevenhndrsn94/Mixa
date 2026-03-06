import { Card, CardContent } from "@/components/ui/card";
import { Settings } from "lucide-react";

export default function DefinicoesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Definições</h1>
        <p className="text-muted-foreground">
          Gere o teu perfil e preferências
        </p>
      </div>
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <Settings className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-semibold">Em Breve</h3>
          <p className="text-sm text-muted-foreground max-w-sm mt-1">
            Definições de perfil, rendimento mensal, gestão de categorias e
            mapeamentos CSV guardados estarão disponíveis em breve.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
