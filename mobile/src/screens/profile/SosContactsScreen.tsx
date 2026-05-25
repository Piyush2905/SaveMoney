import { zodResolver } from '@hookform/resolvers/zod';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppInput } from '../../components/common/AppInput';
import { EmptyState } from '../../components/common/EmptyState';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { SectionHeader } from '../../components/common/SectionHeader';
import { ChevronLeft, ContactRound } from 'lucide-react-native';
import { sosRepository } from '../../repositories';
import { useAuthStore } from '../../store/authStore';
import { useFinanceStore } from '../../store/financeStore';
import { ProfileStackParamList } from '../../types/navigation';
import { SosContactFormData, sosContactSchema } from '../../utils/schemas';
import { useAppTheme } from '../../hooks/useAppTheme';

type ProfileNavigation = NativeStackNavigationProp<ProfileStackParamList>;

export const SosContactsScreen = () => {
  const { appTheme } = useAppTheme();
  const navigation = useNavigation<ProfileNavigation>();
  const user = useAuthStore((state) => state.user);
  const contacts = useFinanceStore((state) => state.contacts);
  const refreshContacts = useFinanceStore((state) => state.refreshContacts);
  const [editingId, setEditingId] = useState<string | null>(null);

  const {
    setValue,
    watch,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SosContactFormData>({
    resolver: zodResolver(sosContactSchema),
    defaultValues: {
      name: '',
      phoneNumber: '',
      emailToSmsAddress: '',
      relationship: '',
      isPrimary: false,
    },
  });

  useFocusEffect(
    useCallback(() => {
      if (user?.id) {
        void refreshContacts(user.id);
      }
    }, [refreshContacts, user?.id])
  );

  const onSave = handleSubmit(async (values) => {
    if (!user?.id) {
      return;
    }

    if (editingId) {
      await sosRepository.update(editingId, user.id, {
        name: values.name,
        phoneNumber: values.phoneNumber || null,
        emailToSmsAddress: values.emailToSmsAddress || null,
        relationship: values.relationship || null,
        isPrimary: values.isPrimary ?? false,
      });
    } else {
      await sosRepository.create(user.id, {
        name: values.name,
        phoneNumber: values.phoneNumber || null,
        emailToSmsAddress: values.emailToSmsAddress || null,
        relationship: values.relationship || null,
        isPrimary: values.isPrimary ?? false,
      });
    }
    await refreshContacts(user.id);
    setEditingId(null);
    reset({
      name: '',
      phoneNumber: '',
      emailToSmsAddress: '',
      relationship: '',
      isPrimary: false,
    });
  });

  const startEdit = (id: string) => {
    const contact = contacts.find((item) => item.id === id);
    if (!contact) {
      return;
    }
    setEditingId(contact.id);
    setValue('name', contact.name);
    setValue('phoneNumber', contact.phoneNumber ?? '');
    setValue('emailToSmsAddress', contact.emailToSmsAddress ?? '');
    setValue('relationship', contact.relationship ?? '');
    setValue('isPrimary', contact.isPrimary);
  };

  const onDelete = (id: string) => {
    if (!user?.id) {
      return;
    }
    Alert.alert('Delete SOS contact?', 'This removes the contact permanently.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await sosRepository.remove(id, user.id);
          await refreshContacts(user.id);
        },
      },
    ]);
  };

  return (
    <ScreenContainer scroll>
      <Pressable onPress={() => navigation.goBack()} style={styles.backRow}>
        <ChevronLeft size={18} color={appTheme.colors.textMuted} />
        <Text style={{ color: appTheme.colors.textMuted }}>Back to Profile</Text>
      </Pressable>
      <SectionHeader
        title="SOS Contacts"
        subtitle="Configure emergency contacts for hard budget warnings."
      />
      <View style={styles.form}>
        <AppInput
          label="Name"
          value={watch('name')}
          onChangeText={(value) => setValue('name', value)}
          error={errors.name?.message}
        />
        <AppInput
          label="Phone Number"
          value={watch('phoneNumber') ?? ''}
          onChangeText={(value) => setValue('phoneNumber', value)}
          keyboardType="phone-pad"
          error={errors.phoneNumber?.message}
        />
        <AppInput
          label="Email-to-SMS Address"
          value={watch('emailToSmsAddress') ?? ''}
          onChangeText={(value) => setValue('emailToSmsAddress', value)}
          autoCapitalize="none"
          error={errors.emailToSmsAddress?.message}
        />
        <AppInput
          label="Relationship"
          value={watch('relationship') ?? ''}
          onChangeText={(value) => setValue('relationship', value)}
          error={errors.relationship?.message}
        />
        <View style={styles.actions}>
          <PrimaryButton
            label={editingId ? 'Update Contact' : 'Add Contact'}
            onPress={() => void onSave()}
            variant="secondary"
          />
          {editingId ? (
            <PrimaryButton
              label="Cancel Edit"
              variant="ghost"
              onPress={() => {
                setEditingId(null);
                reset({
                  name: '',
                  phoneNumber: '',
                  emailToSmsAddress: '',
                  relationship: '',
                  isPrimary: false,
                });
              }}
            />
          ) : null}
        </View>
      </View>

      {contacts.length === 0 ? (
        <EmptyState
          title="No SOS contacts"
          description="Add at least one contact if you want optional hard-alert SOS messaging."
          icon={ContactRound}
        />
      ) : (
        contacts.map((contact) => (
          <View
            key={contact.id}
            style={[
              styles.contactCard,
              { borderColor: appTheme.colors.border, backgroundColor: appTheme.colors.surface },
            ]}
          >
            <Text style={{ color: appTheme.colors.text, fontSize: 16 }}>{contact.name}</Text>
            <Text style={{ color: appTheme.colors.textMuted, fontSize: 12 }}>
              {contact.relationship || 'Relationship not set'}
            </Text>
            <Text style={{ color: appTheme.colors.textMuted, fontSize: 12 }}>
              {contact.phoneNumber || 'No phone'} • {contact.emailToSmsAddress || 'No SMS gateway'}
            </Text>
            {contact.isPrimary ? (
              <Text style={{ color: appTheme.colors.secondary, fontSize: 12 }}>PRIMARY</Text>
            ) : null}
            <View style={styles.actions}>
              <PrimaryButton label="Edit" variant="ghost" onPress={() => startEdit(contact.id)} />
              <PrimaryButton
                label="Set Primary"
                variant="secondary"
                onPress={async () => {
                  if (user?.id) {
                    await sosRepository.update(contact.id, user.id, { isPrimary: true });
                    await refreshContacts(user.id);
                  }
                }}
              />
              <PrimaryButton
                label="Delete"
                variant="danger"
                onPress={() => onDelete(contact.id)}
              />
            </View>
          </View>
        ))
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  form: {
    gap: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  contactCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
});
