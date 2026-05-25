import { addDays, format, isValid, parseISO, startOfDay } from 'date-fns';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../hooks/useAppTheme';

interface AppDatePickerProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

const toDate = (value: string) => {
  const parsed = value ? parseISO(value) : new Date();
  return isValid(parsed) ? parsed : new Date();
};

export const AppDatePicker = ({ label, value, onChange, error }: AppDatePickerProps) => {
  const { appTheme } = useAppTheme();
  const [open, setOpen] = useState(false);
  const selectedDate = useMemo(() => toDate(value), [value]);

  const setDate = (date: Date) => {
    onChange(startOfDay(date).toISOString());
  };

  const moveBy = (days: number) => setDate(addDays(selectedDate, days));

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: appTheme.colors.textMuted }]}>{label}</Text>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${format(selectedDate, 'PPP')}`}
        style={[
          styles.trigger,
          {
            borderColor: error ? appTheme.colors.danger : appTheme.colors.border,
            backgroundColor: appTheme.colors.surface,
          },
        ]}
      >
        <Calendar size={18} color={appTheme.colors.primary} />
        <Text style={[styles.value, { color: appTheme.colors.text }]}>
          {format(selectedDate, 'PPP')}
        </Text>
      </Pressable>
      {error ? <Text style={[styles.error, { color: appTheme.colors.danger }]}>{error}</Text> : null}

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.overlay} onPress={() => setOpen(false)} />
        <View
          style={[
            styles.sheet,
            { backgroundColor: appTheme.colors.background, borderColor: appTheme.colors.border },
          ]}
        >
          <Text style={[styles.sheetTitle, { color: appTheme.colors.text }]}>{label}</Text>
          <View style={styles.stepper}>
            <Pressable style={styles.iconButton} onPress={() => moveBy(-1)}>
              <ChevronLeft size={20} color={appTheme.colors.text} />
            </Pressable>
            <Text style={[styles.selected, { color: appTheme.colors.text }]}>
              {format(selectedDate, 'EEEE, MMM d, yyyy')}
            </Text>
            <Pressable style={styles.iconButton} onPress={() => moveBy(1)}>
              <ChevronRight size={20} color={appTheme.colors.text} />
            </Pressable>
          </View>
          <View style={styles.quickGrid}>
            {[
              { label: 'Today', date: new Date() },
              { label: 'Yesterday', date: addDays(new Date(), -1) },
              { label: 'Last Week', date: addDays(new Date(), -7) },
              { label: 'Tomorrow', date: addDays(new Date(), 1) },
            ].map((option) => (
              <Pressable
                key={option.label}
                onPress={() => setDate(option.date)}
                style={[
                  styles.quickButton,
                  { borderColor: appTheme.colors.border, backgroundColor: appTheme.colors.surface },
                ]}
              >
                <Text style={{ color: appTheme.colors.text }}>{option.label}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable
            onPress={() => setOpen(false)}
            style={[styles.doneButton, { backgroundColor: appTheme.colors.primary }]}
          >
            <Text style={styles.doneText}>Done</Text>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 8, flex: 1 },
  label: { fontSize: 13 },
  trigger: {
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 48,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  value: { flex: 1, fontSize: 14 },
  error: { fontSize: 12 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.22)' },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 16,
  },
  sheetTitle: { fontSize: 20, fontWeight: '600' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '600' },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickButton: {
    width: '47%',
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButton: { borderRadius: 12, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  doneText: { color: '#FFFFFF', fontWeight: '700' },
});
