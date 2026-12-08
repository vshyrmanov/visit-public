import { parseRegistryRows } from "@/lib/registry/parse";
import type { ParseResult } from "@/lib/registry/types";

export async function readRegistryFile(file: File): Promise<ParseResult> {
  const XLSX = await import("xlsx");
  const data = await file.arrayBuffer();

  const workbook = XLSX.read(data, { type: "array", cellDates: false });

  const sheetName = workbook.SheetNames[0];
  const sheet = sheetName ? workbook.Sheets[sheetName] : undefined;
  if (!sheet) return { ok: false, error: "empty" };

  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, defval: null, blankrows: false });

  const date1904 = Boolean(workbook.Workbook?.WBProps?.date1904);

  return parseRegistryRows(rows, date1904);
}
