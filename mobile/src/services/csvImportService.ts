import Papa from 'papaparse';
import { createId } from '../utils/id';
import { normalizeText, toNumber } from '../utils/format';

export interface CsvRowRecord {
  [key: string]: string;
}

export interface CsvColumnMapping {
  date: string;
  amount: string;
  merchant: string;
  note?: string;
  category?: string;
}

export interface ParsedCsvResult {
  headers: string[];
  rows: CsvRowRecord[];
}

export interface MappedExpenseImportRow {
  id: string;
  date: string;
  amount: number;
  merchant: string;
  note: string;
  category: string;
  fingerprint: string;
}

const headerIncludes = (headers: string[], targets: string[]) =>
  headers.find((header) =>
    targets.some((target) => normalizeText(header).includes(target))
  );

export const csvImportService = {
  parse(content: string): ParsedCsvResult {
    const parsed = Papa.parse<CsvRowRecord>(content, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header: string) => header.trim(),
    });

    if (parsed.errors.length > 0) {
      throw new Error(`CSV parsing failed: ${parsed.errors[0].message}`);
    }

    const rows = parsed.data.filter((row: CsvRowRecord) =>
      Object.values(row).some((value) => String(value ?? '').trim().length > 0)
    );
    const headers = parsed.meta.fields ?? [];
    if (headers.length === 0) {
      throw new Error('CSV has no headers.');
    }

    return { headers, rows };
  },

  suggestMapping(headers: string[]): CsvColumnMapping {
    const date =
      headerIncludes(headers, ['date', 'transaction date', 'posted']) ?? headers[0];
    const amount =
      headerIncludes(headers, ['amount', 'debit', 'credit', 'value']) ?? headers[1];
    const merchant =
      headerIncludes(headers, ['merchant', 'description', 'payee', 'narration']) ??
      headers[2] ??
      headers[0];
    const note =
      headerIncludes(headers, ['note', 'memo', 'details']) ?? merchant;
    const category = headerIncludes(headers, ['category', 'type']);

    return { date, amount, merchant, note, category };
  },

  mapRows(
    rows: CsvRowRecord[],
    mapping: CsvColumnMapping,
    defaultCategory = 'Other'
  ): MappedExpenseImportRow[] {
    return rows
      .map((row) => {
        const date = String(row[mapping.date] ?? '').trim();
        const amount = Math.abs(toNumber(String(row[mapping.amount] ?? '').replace(/,/g, '')));
        const merchant = String(row[mapping.merchant] ?? '').trim();
        const note = String(mapping.note ? row[mapping.note] ?? '' : '').trim();
        const category = String(
          mapping.category ? row[mapping.category] ?? defaultCategory : defaultCategory
        ).trim();

        if (!date || amount <= 0) {
          return null;
        }

        const fingerprint = `${normalizeText(date)}|${amount.toFixed(2)}|${normalizeText(
          merchant || note || 'unknown'
        )}`;

        return {
          id: createId(),
          date: new Date(date).toISOString(),
          amount,
          merchant,
          note,
          category: category || defaultCategory,
          fingerprint,
        };
      })
      .filter((row): row is MappedExpenseImportRow => row !== null);
  },
};
