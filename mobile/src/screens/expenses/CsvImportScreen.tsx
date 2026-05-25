import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppPicker } from '../../components/common/AppPicker';
import { EmptyState } from '../../components/common/EmptyState';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { SectionHeader } from '../../components/common/SectionHeader';
import { csvImportRepository, expenseRepository } from '../../repositories';
import {
  CsvColumnMapping,
  MappedExpenseImportRow,
  csvImportService,
} from '../../services/csvImportService';
import { alertsService } from '../../services/alertsService';
import { useAuthStore } from '../../store/authStore';
import { useFinanceStore } from '../../store/financeStore';
import { useAppTheme } from '../../hooks/useAppTheme';
import { FileText } from 'lucide-react-native';

export const CsvImportScreen = () => {
  const { appTheme } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const refreshExpenses = useFinanceStore((state) => state.refreshExpenses);
  const refreshAlerts = useFinanceStore((state) => state.refreshAlerts);

  const [fileName, setFileName] = useState<string | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Array<Record<string, string>>>([]);
  const [mapping, setMapping] = useState<CsvColumnMapping | null>(null);
  const [preview, setPreview] = useState<MappedExpenseImportRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const mappingOptions = useMemo(
    () => headers.map((header) => ({ label: header, value: header })),
    [headers]
  );
  const optionalMappingOptions = useMemo(
    () => [{ label: 'Use default', value: '' }, ...mappingOptions],
    [mappingOptions]
  );

  const pickCsv = async () => {
    setError(null);
    const result = await DocumentPicker.getDocumentAsync({ type: 'text/csv' });
    if (result.canceled || result.assets.length === 0) {
      return;
    }

    const asset = result.assets[0];
    setFileName(asset.name);

    try {
      const content = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      const parsed = csvImportService.parse(content);
      setHeaders(parsed.headers);
      setRows(parsed.rows);
      const suggested = csvImportService.suggestMapping(parsed.headers);
      setMapping(suggested);
      setPreview(csvImportService.mapRows(parsed.rows, suggested).slice(0, 8));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not parse CSV file.');
    }
  };

  const regeneratePreview = () => {
    if (!mapping) {
      return;
    }
    const mapped = csvImportService.mapRows(rows, mapping);
    setPreview(mapped.slice(0, 8));
  };

  const onImport = async () => {
    if (!user?.id || !mapping) {
      return;
    }

    setImporting(true);
    setError(null);
    try {
      const mappedRows = csvImportService.mapRows(rows, mapping);
      let importedCount = 0;
      let duplicateCount = 0;

      for (const row of mappedRows) {
        const duplicate = await expenseRepository.findDuplicate(user.id, row.fingerprint);
        if (duplicate) {
          duplicateCount += 1;
          continue;
        }

        await expenseRepository.create(user.id, {
          amount: row.amount,
          category: row.category || 'Other',
          date: row.date,
          merchant: row.merchant,
          note: row.note,
          recurring: false,
          source: 'csv',
          fingerprint: row.fingerprint,
        });
        importedCount += 1;
      }

      await csvImportRepository.logImport(user.id, fileName ?? 'import.csv', importedCount);
      if (importedCount > 0) {
        await alertsService.evaluate(user.id);
      }
      await refreshExpenses(user.id);
      await refreshAlerts(user.id);
      setError(
        `Imported ${importedCount} rows. Skipped ${duplicateCount} duplicates and ${
          rows.length - mappedRows.length
        } invalid rows.`
      );
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <ScreenContainer scroll>
      <SectionHeader
        title="CSV Import"
        subtitle="Bring in bank statement rows and map them safely before saving."
      />
      <PrimaryButton label="Choose CSV File" onPress={() => void pickCsv()} />
      {fileName ? (
        <Text
          style={[
            styles.fileName,
            { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
          ]}
        >
          File: {fileName}
        </Text>
      ) : null}
      {error ? <Text style={[styles.error, { color: appTheme.colors.danger }]}>{error}</Text> : null}

      {mapping ? (
        <View style={styles.mappingSection}>
          <AppPicker
            label="Date Column"
            selectedValue={mapping.date}
            onValueChange={(value) => setMapping((prev) => (prev ? { ...prev, date: value } : prev))}
            options={mappingOptions}
          />
          <AppPicker
            label="Amount Column"
            selectedValue={mapping.amount}
            onValueChange={(value) =>
              setMapping((prev) => (prev ? { ...prev, amount: value } : prev))
            }
            options={mappingOptions}
          />
          <AppPicker
            label="Merchant Column"
            selectedValue={mapping.merchant}
            onValueChange={(value) =>
              setMapping((prev) => (prev ? { ...prev, merchant: value } : prev))
            }
            options={mappingOptions}
          />
          <AppPicker
            label="Note Column"
            selectedValue={mapping.note ?? mapping.merchant}
            onValueChange={(value) => setMapping((prev) => (prev ? { ...prev, note: value } : prev))}
            options={mappingOptions}
          />
          <AppPicker
            label="Category Column"
            selectedValue={mapping.category ?? ''}
            onValueChange={(value) =>
              setMapping((prev) => (prev ? { ...prev, category: value || undefined } : prev))
            }
            options={optionalMappingOptions}
          />
          <View style={styles.actions}>
            <PrimaryButton label="Refresh Preview" variant="ghost" onPress={regeneratePreview} />
            <PrimaryButton
              label="Import Rows"
              variant="secondary"
              onPress={() => void onImport()}
              loading={importing}
            />
          </View>
        </View>
      ) : (
        <EmptyState
          title="No file selected"
          description="Select a CSV statement file to map columns and preview entries."
          icon={FileText}
        />
      )}

      {preview.length > 0 ? (
        <View style={styles.preview}>
          <Text
            style={[
              styles.previewTitle,
              { color: appTheme.colors.text, fontFamily: appTheme.typography.heading },
            ]}
          >
            Preview
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.table}>
              {preview.map((row) => (
                <View
                  key={row.id}
                  style={[
                    styles.row,
                    { borderBottomColor: appTheme.colors.border, backgroundColor: appTheme.colors.surface },
                  ]}
                >
                  <Text style={[styles.cell, { color: appTheme.colors.text }]}>{row.date.slice(0, 10)}</Text>
                  <Text style={[styles.cell, { color: appTheme.colors.text }]}>{row.amount.toFixed(2)}</Text>
                  <Text style={[styles.cell, { color: appTheme.colors.text }]}>{row.merchant}</Text>
                  <Text style={[styles.cell, { color: appTheme.colors.text }]}>{row.category}</Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      ) : null}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  fileName: {
    fontSize: 13,
  },
  error: {
    fontSize: 13,
  },
  mappingSection: {
    gap: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  preview: {
    gap: 10,
  },
  previewTitle: {
    fontSize: 24,
  },
  table: {
    minWidth: 560,
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  cell: {
    width: 140,
    fontSize: 13,
  },
});
