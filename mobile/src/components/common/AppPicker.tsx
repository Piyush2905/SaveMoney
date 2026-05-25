import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../hooks/useAppTheme';

interface PickerOption {
  label: string;
  value: string;
}

interface AppPickerProps {
  label: string;
  selectedValue: string;
  onValueChange: (value: string) => void;
  options: PickerOption[];
  error?: string;
}

export const AppPicker = ({
  label,
  selectedValue,
  onValueChange,
  options,
  error,
}: AppPickerProps) => {
  const { appTheme } = useAppTheme();
  const [open, setOpen] = useState(false);

  const selectedLabel = useMemo(() => {
    return options.find((option) => option.value === selectedValue)?.label ?? 'Select';
  }, [options, selectedValue]);

  return (
    <View style={styles.container}>
      <Text
        style={[
          styles.label,
          { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
        ]}
      >
        {label}
      </Text>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}. ${selectedLabel}`}
        style={[
          styles.trigger,
          {
            borderColor: error ? appTheme.colors.danger : appTheme.colors.border,
            backgroundColor: appTheme.colors.surface,
          },
        ]}
      >
        <Text
          style={[
            {
              color: appTheme.colors.text,
              fontFamily: appTheme.typography.body,
            },
          ]}
        >
          {selectedLabel}
        </Text>
        <Text
          style={[
            styles.chevron,
            { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
          ]}
        >
          v
        </Text>
      </Pressable>
      {error ? (
        <Text
          style={[
            styles.error,
            { color: appTheme.colors.danger, fontFamily: appTheme.typography.body },
          ]}
        >
          {error}
        </Text>
      ) : null}

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.overlay} onPress={() => setOpen(false)} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: appTheme.colors.background,
              borderColor: appTheme.colors.border,
            },
          ]}
        >
          <Text
            style={[
              styles.sheetTitle,
              { color: appTheme.colors.text, fontFamily: appTheme.typography.heading },
            ]}
          >
            {label}
          </Text>
          <ScrollView
            style={styles.optionsList}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {options.map((option) => {
              const isSelected = option.value === selectedValue;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => {
                    onValueChange(option.value);
                    setOpen(false);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  style={[
                    styles.optionRow,
                    {
                      borderColor: appTheme.colors.border,
                      backgroundColor: isSelected
                        ? appTheme.colors.surfaceAlt
                        : appTheme.colors.surface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      {
                        color: appTheme.colors.text,
                        fontFamily: appTheme.typography.body,
                      },
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <Pressable
            onPress={() => setOpen(false)}
            style={[
              styles.closeButton,
              {
                borderColor: appTheme.colors.border,
                backgroundColor: appTheme.colors.surface,
              },
            ]}
          >
            <Text style={{ color: appTheme.colors.text, fontFamily: appTheme.typography.body }}>
              Close
            </Text>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 8,
    flex: 1,
  },
  label: {
    fontSize: 13,
  },
  trigger: {
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 48,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chevron: {
    fontSize: 12,
    marginLeft: 8,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  sheet: {
    maxHeight: '62%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 18,
    gap: 12,
  },
  sheetTitle: {
    fontSize: 20,
  },
  optionsList: {
    maxHeight: 280,
  },
  optionRow: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginBottom: 8,
  },
  optionText: {
    fontSize: 14,
  },
  closeButton: {
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 12,
  },
  error: {
    fontSize: 12,
  },
});
