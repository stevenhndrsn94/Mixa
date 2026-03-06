"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Upload,
  FileText,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import { parseCSVPreview, guessColumnMapping } from "@/lib/csv-parser";
import { importTransactions } from "@/lib/actions/import";
import type { CSVPreview, ColumnMapping } from "@/lib/types";
import { toast } from "sonner";

type Step = 1 | 2 | 3 | 4;

export default function ImportarPage() {
  const [step, setStep] = useState<Step>(1);
  const [file, setFile] = useState<File | null>(null);
  const [csvText, setCsvText] = useState("");
  const [preview, setPreview] = useState<CSVPreview | null>(null);
  const [mapping, setMapping] = useState<Partial<ColumnMapping>>({});
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    imported: number;
    duplicates: number;
    errors: number;
    message: string;
  } | null>(null);

  const handleFile = useCallback(async (f: File) => {
    setFile(f);
    const text = await f.text();
    setCsvText(text);
    const p = parseCSVPreview(text);
    setPreview(p);
    const guessed = guessColumnMapping(p.headers);
    setMapping(guessed);
    setStep(2);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const f = e.dataTransfer.files[0];
      if (f && (f.name.endsWith(".csv") || f.type === "text/csv")) {
        handleFile(f);
      } else {
        toast.error("Por favor, carrega um ficheiro CSV.");
      }
    },
    [handleFile]
  );

  const handleSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) handleFile(f);
    },
    [handleFile]
  );

  const handleImport = async () => {
    if (!preview || !mapping.data || !mapping.descricao || (!mapping.valor && !mapping.debito)) {
      toast.error("Mapeia pelo menos as colunas de data, descrição e valor.");
      return;
    }

    setImporting(true);
    try {
      const res = await importTransactions(
        csvText,
        preview.delimiter,
        mapping as ColumnMapping,
        file?.name || "import.csv"
      );
      setResult(res);
      setStep(4);
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Erro inesperado ao importar.");
    } finally {
      setImporting(false);
    }
  };

  const reset = () => {
    setStep(1);
    setFile(null);
    setCsvText("");
    setPreview(null);
    setMapping({});
    setResult(null);
  };

  const hasAmountMapping = mapping.valor || (mapping.debito && mapping.credito);
  const canProceedToStep3 = mapping.data && mapping.descricao && hasAmountMapping;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold">Importar Extracto</h1>
        <p className="text-muted-foreground">
          Carrega o ficheiro CSV do teu banco
        </p>
      </div>

      {/* Progress */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span className={step >= 1 ? "text-primary font-medium" : ""}>
            1. Carregar
          </span>
          <span className={step >= 2 ? "text-primary font-medium" : ""}>
            2. Mapear
          </span>
          <span className={step >= 3 ? "text-primary font-medium" : ""}>
            3. Rever
          </span>
          <span className={step >= 4 ? "text-primary font-medium" : ""}>
            4. Resultado
          </span>
        </div>
        <Progress value={(step / 4) * 100} className="h-2" />
      </div>

      {/* Step 1: Upload */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Carregar Ficheiro CSV</CardTitle>
            <CardDescription>
              Arrasta o ficheiro ou clica para seleccionar. Aceita ficheiros .csv
              de qualquer banco.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              className="border-2 border-dashed rounded-xl p-12 text-center hover:border-primary/50 hover:bg-primary/5 transition-colors cursor-pointer"
            >
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleSelect}
                className="hidden"
                id="csv-upload"
              />
              <label htmlFor="csv-upload" className="cursor-pointer space-y-4">
                <Upload className="h-12 w-12 mx-auto text-muted-foreground" />
                <div>
                  <p className="text-lg font-medium">
                    Arrasta o ficheiro CSV aqui
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    ou clica para seleccionar
                  </p>
                </div>
                <Badge variant="secondary" className="text-xs">
                  .csv
                </Badge>
              </label>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Column Mapping */}
      {step === 2 && preview && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Mapear Colunas</CardTitle>
                <CardDescription>
                  Indica qual coluna corresponde a cada campo. Detectámos{" "}
                  {preview.totalRows} linhas com delimitador &quot;
                  {preview.delimiter === "\t" ? "TAB" : preview.delimiter}&quot;.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <FileText className="h-4 w-4" />
                {file?.name}
                <button onClick={reset}>
                  <X className="h-4 w-4 hover:text-destructive" />
                </button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Preview Table */}
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50">
                    {preview.headers.map((h, i) => (
                      <th
                        key={i}
                        className="px-3 py-2 text-left font-medium whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.map((row, ri) => (
                    <tr key={ri} className="border-t">
                      {row.map((cell, ci) => (
                        <td
                          key={ci}
                          className="px-3 py-2 whitespace-nowrap text-muted-foreground"
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Column Mapping Selects */}
            <div className="grid sm:grid-cols-2 gap-4">
              <MappingSelect
                label="Data *"
                value={mapping.data}
                headers={preview.headers}
                onChange={(v) => setMapping((m) => ({ ...m, data: v }))}
              />
              <MappingSelect
                label="Descrição *"
                value={mapping.descricao}
                headers={preview.headers}
                onChange={(v) => setMapping((m) => ({ ...m, descricao: v }))}
              />
              <MappingSelect
                label="Valor (coluna única)"
                value={mapping.valor}
                headers={preview.headers}
                onChange={(v) => setMapping((m) => ({ ...m, valor: v }))}
                optional
              />
              <div className="sm:col-span-2 border-t pt-4">
                <p className="text-xs text-muted-foreground mb-3">
                  Ou, se o teu extracto tem colunas separadas para débito e
                  crédito:
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <MappingSelect
                    label="Débito"
                    value={mapping.debito}
                    headers={preview.headers}
                    onChange={(v) => setMapping((m) => ({ ...m, debito: v }))}
                    optional
                  />
                  <MappingSelect
                    label="Crédito"
                    value={mapping.credito}
                    headers={preview.headers}
                    onChange={(v) => setMapping((m) => ({ ...m, credito: v }))}
                    optional
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-between">
              <Button variant="outline" onClick={reset}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar
              </Button>
              <Button
                onClick={() => setStep(3)}
                disabled={!canProceedToStep3}
              >
                Continuar
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Review & Confirm */}
      {step === 3 && preview && (
        <Card>
          <CardHeader>
            <CardTitle>Confirmar Importação</CardTitle>
            <CardDescription>
              Revê os detalhes antes de importar
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <InfoItem label="Ficheiro" value={file?.name || ""} />
              <InfoItem
                label="Total de linhas"
                value={String(preview.totalRows)}
              />
              <InfoItem label="Coluna Data" value={mapping.data || "-"} />
              <InfoItem
                label="Coluna Descrição"
                value={mapping.descricao || "-"}
              />
              <InfoItem
                label="Coluna Valor"
                value={
                  mapping.valor ||
                  `Débito: ${mapping.debito || "-"} / Crédito: ${mapping.credito || "-"}`
                }
              />
              <InfoItem
                label="Delimitador"
                value={preview.delimiter === "\t" ? "TAB" : preview.delimiter}
              />
            </div>

            <div className="flex justify-between pt-4">
              <Button variant="outline" onClick={() => setStep(2)}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar
              </Button>
              <Button onClick={handleImport} disabled={importing}>
                {importing ? (
                  <>
                    <svg
                      className="h-4 w-4 mr-2 animate-spin"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                    A importar...
                  </>
                ) : (
                  <>
                    Importar {preview.totalRows} Transações
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 4: Result */}
      {step === 4 && result && (
        <Card>
          <CardContent className="py-12 text-center space-y-4">
            {result.success ? (
              <CheckCircle2 className="h-16 w-16 mx-auto text-emerald-600" />
            ) : (
              <AlertCircle className="h-16 w-16 mx-auto text-destructive" />
            )}
            <h3 className="text-xl font-semibold">
              {result.success ? "Importação Concluída!" : "Erro na Importação"}
            </h3>
            <p className="text-muted-foreground">{result.message}</p>

            <div className="flex justify-center gap-6 text-sm">
              <div>
                <p className="text-2xl font-bold text-emerald-600">
                  {result.imported}
                </p>
                <p className="text-muted-foreground">Importadas</p>
              </div>
              {result.duplicates > 0 && (
                <div>
                  <p className="text-2xl font-bold text-amber-500">
                    {result.duplicates}
                  </p>
                  <p className="text-muted-foreground">Duplicadas</p>
                </div>
              )}
              {result.errors > 0 && (
                <div>
                  <p className="text-2xl font-bold text-destructive">
                    {result.errors}
                  </p>
                  <p className="text-muted-foreground">Erros</p>
                </div>
              )}
            </div>

            <div className="flex justify-center gap-3 pt-4">
              <Button variant="outline" onClick={reset}>
                Importar Outro
              </Button>
              <Button asChild>
                <a href="/painel/transacoes">Ver Transações</a>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function MappingSelect({
  label,
  value,
  headers,
  onChange,
  optional,
}: {
  label: string;
  value?: string;
  headers: string[];
  onChange: (value: string) => void;
  optional?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label className="text-sm">
        {label}
        {optional && (
          <span className="text-muted-foreground ml-1">(opcional)</span>
        )}
      </Label>
      <Select value={value || ""} onValueChange={onChange}>
        <SelectTrigger>
          <SelectValue placeholder="Seleccionar coluna..." />
        </SelectTrigger>
        <SelectContent>
          {optional && (
            <SelectItem value="__none">Nenhuma</SelectItem>
          )}
          {headers.map((h) => (
            <SelectItem key={h} value={h}>
              {h}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/50 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium mt-0.5">{value}</p>
    </div>
  );
}
