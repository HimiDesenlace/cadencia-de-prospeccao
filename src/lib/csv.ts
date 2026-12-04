/**
 * Geração de CSV para abrir no Excel/Planilhas em português:
 * separador ";" (porque a vírgula é o separador decimal no Brasil), quebra de linha CRLF
 * e BOM UTF-8 opcional para os acentos aparecerem certos no Excel.
 */
export type CsvValue = string | number | boolean | null | undefined;

export function escapeCsv(value: CsvValue, sep = ";"): string {
  if (value === null || value === undefined) return "";
  const s = typeof value === "boolean" ? (value ? "sim" : "não") : String(value);
  return s.includes(sep) || s.includes('"') || s.includes("\n") || s.includes("\r") ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(header: string[], rows: CsvValue[][], options: { sep?: string; bom?: boolean } = {}): string {
  const sep = options.sep ?? ";";
  const lines = [header, ...rows].map((r) => r.map((v) => escapeCsv(v, sep)).join(sep));
  return (options.bom ? "\uFEFF" : "") + lines.join("\r\n");
}
