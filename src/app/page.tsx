import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Upload,
  PieChart,
  Shield,
  Smartphone,
  TrendingUp,
  Wallet,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-primary">
            Mixa
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/entrar">
              <Button variant="ghost" className="text-sm">
                Iniciar Sessão
              </Button>
            </Link>
            <Link href="/entrar">
              <Button className="text-sm">Começar Grátis</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-primary/10" />
        <div className="relative max-w-6xl mx-auto px-4 py-20 md:py-32">
          <div className="max-w-3xl mx-auto text-center space-y-8">
            <div className="inline-flex items-center gap-2 rounded-full border bg-card px-4 py-1.5 text-sm text-muted-foreground">
              <Wallet className="h-4 w-4 text-primary" />
              Feito para Angola
            </div>
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight">
              Controla a tua{" "}
              <span className="text-primary">mixa</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Importa os teus extractos bancários, categoriza as tuas despesas
              e descobre exactamente para onde vai o teu dinheiro.
              Sem complicações, sem surpresas.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/entrar">
                <Button size="lg" className="text-base h-12 px-8 gap-2">
                  Começar Agora
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="#como-funciona">
                <Button
                  variant="outline"
                  size="lg"
                  className="text-base h-12 px-8"
                >
                  Como Funciona
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 md:py-28 bg-muted/30">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-3xl md:text-4xl font-bold">
              Tudo o que precisas num só lugar
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              O Mixa foi desenhado para a realidade angolana. Simples, directo e
              eficaz.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <FeatureCard
              icon={<Upload className="h-6 w-6" />}
              title="Importação CSV"
              description="Carrega os extractos do teu banco — BFA, BAI, BIC, Atlântico — e o Mixa organiza tudo automaticamente."
            />
            <FeatureCard
              icon={<PieChart className="h-6 w-6" />}
              title="Categorização Inteligente"
              description="As tuas despesas são categorizadas automaticamente. Tu decides onde cada kwanza foi gasto."
            />
            <FeatureCard
              icon={<TrendingUp className="h-6 w-6" />}
              title="Orçamento 50/30/20"
              description="Recebe sugestões de orçamento baseadas no teu rendimento. Necessidades, desejos e poupança equilibrados."
            />
            <FeatureCard
              icon={<Shield className="h-6 w-6" />}
              title="Segurança Total"
              description="Os teus dados são protegidos com encriptação de nível bancário. Só tu tens acesso às tuas finanças."
            />
            <FeatureCard
              icon={<Smartphone className="h-6 w-6" />}
              title="Funciona no Telemóvel"
              description="Acede ao Mixa de qualquer lugar. Interface optimizada para o teu telemóvel."
            />
            <FeatureCard
              icon={<Wallet className="h-6 w-6" />}
              title="Kwanza Angolano"
              description="Valores em Kwanzas, categorias em português, pensado para o dia-a-dia em Angola."
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="como-funciona" className="py-20 md:py-28">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-3xl md:text-4xl font-bold">
              3 passos para controlar a tua mixa
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Começa em menos de 2 minutos. Sem formulários longos.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <StepCard
              step="1"
              title="Cria a tua conta"
              description="Entra com Google ou Apple. Sem passwords para lembrar."
            />
            <StepCard
              step="2"
              title="Importa o teu extracto"
              description="Carrega o CSV que o teu banco envia por email. O Mixa detecta as colunas automaticamente."
            />
            <StepCard
              step="3"
              title="Vê para onde vai o dinheiro"
              description="Visualiza as tuas despesas por categoria, define um orçamento e começa a poupar."
            />
          </div>
        </div>
      </section>

      {/* Social Proof / Value */}
      <section className="py-20 md:py-28 bg-primary text-primary-foreground">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-8">
          <h2 className="text-3xl md:text-4xl font-bold">
            Pára de adivinhar. Começa a controlar.
          </h2>
          <div className="grid sm:grid-cols-3 gap-8">
            <div className="space-y-2">
              <CheckCircle2 className="h-8 w-8 mx-auto opacity-90" />
              <p className="text-lg font-semibold">100% Gratuito</p>
              <p className="text-sm opacity-80">Para começar, sem custos escondidos</p>
            </div>
            <div className="space-y-2">
              <CheckCircle2 className="h-8 w-8 mx-auto opacity-90" />
              <p className="text-lg font-semibold">Dados Seguros</p>
              <p className="text-sm opacity-80">Encriptação e acesso exclusivo</p>
            </div>
            <div className="space-y-2">
              <CheckCircle2 className="h-8 w-8 mx-auto opacity-90" />
              <p className="text-lg font-semibold">Feito para Angola</p>
              <p className="text-sm opacity-80">Kwanzas, bancos e categorias locais</p>
            </div>
          </div>
          <Link href="/entrar">
            <Button
              size="lg"
              variant="secondary"
              className="text-base h-12 px-8 gap-2 mt-4"
            >
              Criar Conta Grátis
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-10">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold text-primary">Mixa</span>
            <span className="text-sm text-muted-foreground">
              &copy; {new Date().getFullYear()} Todos os direitos reservados.
            </span>
          </div>
          <div className="flex gap-6 text-sm text-muted-foreground">
            <Link href="#" className="hover:text-foreground transition-colors">
              Termos
            </Link>
            <Link href="#" className="hover:text-foreground transition-colors">
              Privacidade
            </Link>
            <Link href="#" className="hover:text-foreground transition-colors">
              Contacto
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="group rounded-xl border bg-card p-6 space-y-3 hover:shadow-md transition-shadow">
      <div className="inline-flex items-center justify-center rounded-lg bg-primary/10 p-2.5 text-primary">
        {icon}
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
    </div>
  );
}

function StepCard({
  step,
  title,
  description,
}: {
  step: string;
  title: string;
  description: string;
}) {
  return (
    <div className="text-center space-y-4">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground text-xl font-bold">
        {step}
      </div>
      <h3 className="text-xl font-semibold">{title}</h3>
      <p className="text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}
