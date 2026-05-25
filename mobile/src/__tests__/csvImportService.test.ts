import { csvImportService } from '../services/csvImportService';

describe('csvImportService', () => {
  it('suggests and applies category mapping', () => {
    const parsed = csvImportService.parse(
      'Date,Amount,Merchant,Category\n2026-01-02,-12.50,Cafe,Food'
    );
    const mapping = csvImportService.suggestMapping(parsed.headers);
    const rows = csvImportService.mapRows(parsed.rows, mapping);

    expect(mapping.category).toBe('Category');
    expect(rows[0]).toMatchObject({
      amount: 12.5,
      merchant: 'Cafe',
      category: 'Food',
    });
  });
});
