import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppInput } from '../../components/common/AppInput';
import { EmptyState } from '../../components/common/EmptyState';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { SectionHeader } from '../../components/common/SectionHeader';
import { BudgetCategoryCard } from '../../components/plan/BudgetCategoryCard';
import { Sparkles } from 'lucide-react-native';
import { monthKey, readableDate } from '../../utils/date';
import { formatCurrency } from '../../utils/format';
import { aiService } from '../../services/aiService';
import { getProxyBaseUrl } from '../../services/integrationConfig';
import {
  aiPlanInputsRepository,
  aiPlanRepository,
  budgetRepository,
  expenseRepository,
  goalRepository,
} from '../../repositories';
import { useAuthStore } from '../../store/authStore';
import { useFinanceStore } from '../../store/financeStore';
import { useAppTheme } from '../../hooks/useAppTheme';
import { AIPlanInputTriggerType, AISpendingCategory } from '../../types/models';

interface SavedPlanSnapshot {
  id: string;
  title: string;
  createdAt: string;
  totalBudget: number;
  categories: AISpendingCategory[];
  summary: string;
  savingRecommendation: string;
}

interface SavedPlanBar {
  category: string;
  allocatedAmount: number;
  spentAmount: number;
  remainingAmount: number;
  fillPercent: number;
}

export const PlanScreen = () => {
  const { appTheme } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const refreshPlan = useFinanceStore((state) => state.refreshPlan);

  const [showBuilder, setShowBuilder] = useState(true);
  const [tuneModalVisible, setTuneModalVisible] = useState(false);
  const [savedPlan, setSavedPlan] = useState<SavedPlanSnapshot | null>(null);
  const [savedPlanBars, setSavedPlanBars] = useState<SavedPlanBar[]>([]);

  const [categories, setCategories] = useState<AISpendingCategory[]>([]);
  const [summary, setSummary] = useState('');
  const [savingRecommendation, setSavingRecommendation] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [proxyBaseUrl, setProxyBaseUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastSource, setLastSource] = useState<'ai' | null>(null);

  const [rent, setRent] = useState('0');
  const [subscriptions, setSubscriptions] = useState('0');
  const [debtPayments, setDebtPayments] = useState('0');
  const [otherFixed, setOtherFixed] = useState('0');

  const [spendMoreOn, setSpendMoreOn] = useState('');
  const [spendLessOn, setSpendLessOn] = useState('');
  const [nonNegotiables, setNonNegotiables] = useState('');
  const [customNotes, setCustomNotes] = useState('');
  const [savingsPriority, setSavingsPriority] = useState('balanced');

  const totalBudget = useMemo(
    () => categories.reduce((sum, item) => sum + item.allocatedAmount, 0),
    [categories]
  );

  const fixedPaymentsTotal = useMemo(
    () =>
      [rent, subscriptions, debtPayments, otherFixed]
        .map((value) => Number(value) || 0)
        .reduce((sum, value) => sum + value, 0),
    [debtPayments, otherFixed, rent, subscriptions]
  );

  const fixedPaymentValues = useMemo(
    () => [rent, subscriptions, debtPayments, otherFixed].map((value) => Number(value) || 0),
    [debtPayments, otherFixed, rent, subscriptions]
  );

  const planRequirements = useMemo(() => {
    const missing: string[] = [];
    if (!user?.monthlyIncome || user.monthlyIncome <= 0) {
      missing.push('Add a monthly income in Settings.');
    }
    if (!user?.preferredCurrency || user.preferredCurrency.trim().length < 3) {
      missing.push('Select a valid currency in Settings.');
    }
    if (!proxyBaseUrl) {
      missing.push('Set Proxy Base URL in Settings and start the server.');
    }
    if (fixedPaymentValues.some((value) => value < 0)) {
      missing.push('Fixed monthly payments cannot be negative.');
    }
    return missing;
  }, [fixedPaymentValues, proxyBaseUrl, user?.monthlyIncome, user?.preferredCurrency]);

  const canGeneratePlan = planRequirements.length === 0 && !loading;

  const budgetPreferences = useMemo(() => {
    const chunks: string[] = [];
    if (spendMoreOn.trim()) {
      chunks.push(`Spend more on: ${spendMoreOn.trim()}`);
    }
    if (spendLessOn.trim()) {
      chunks.push(`Spend less on: ${spendLessOn.trim()}`);
    }
    if (nonNegotiables.trim()) {
      chunks.push(`Must-protect categories: ${nonNegotiables.trim()}`);
    }
    if (customNotes.trim()) {
      chunks.push(`Additional preference notes: ${customNotes.trim()}`);
    }
    chunks.push(`Savings priority level: ${savingsPriority}`);
    return chunks.join('\n');
  }, [customNotes, nonNegotiables, savingsPriority, spendLessOn, spendMoreOn]);

  const clearBuilderState = () => {
    setCategories([]);
    setSummary('');
    setSavingRecommendation('');
    setTuneModalVisible(false);
    setMessage(null);
    setLastSource(null);
    setRent('0');
    setSubscriptions('0');
    setDebtPayments('0');
    setOtherFixed('0');
    setSpendMoreOn('');
    setSpendLessOn('');
    setNonNegotiables('');
    setCustomNotes('');
    setSavingsPriority('balanced');
  };

  const loadLatest = useCallback(async () => {
    if (!user?.id) {
      return;
    }

    const [latestPlan, spendingByCategory, configuredProxyUrl] = await Promise.all([
      aiPlanRepository.getLatestByUserId(user.id),
      expenseRepository.categoryBreakdown(user.id, monthKey(new Date())),
      getProxyBaseUrl(),
    ]);
    setProxyBaseUrl(configuredProxyUrl);

    if (!latestPlan) {
      setSavedPlan(null);
      setSavedPlanBars([]);
      setShowBuilder(true);
      return;
    }

    let parsedCategories: AISpendingCategory[] = [];
    let parsedSummary = latestPlan.summary;
    let parsedRecommendation = latestPlan.savingRecommendation;

    try {
      const parsed = JSON.parse(latestPlan.rawJson) as {
        categories?: AISpendingCategory[];
        summary?: string;
        savingRecommendation?: string;
      };
      parsedCategories = parsed.categories ?? [];
      parsedSummary = parsed.summary ?? latestPlan.summary;
      parsedRecommendation = parsed.savingRecommendation ?? latestPlan.savingRecommendation;
    } catch {
      parsedCategories = [];
    }

    setSavedPlan({
      id: latestPlan.id,
      title: latestPlan.title,
      createdAt: latestPlan.createdAt,
      totalBudget: latestPlan.totalBudget,
      categories: parsedCategories,
      summary: parsedSummary,
      savingRecommendation: parsedRecommendation,
    });

    const spentByCategory = new Map(
      spendingByCategory.map((item) => [item.category.toLowerCase(), item.amount])
    );

    const bars = parsedCategories
      .map((item) => {
        const spent = spentByCategory.get(item.categoryName.toLowerCase()) ?? 0;
        const allocated = Math.max(0, item.allocatedAmount);
        const remaining = Math.max(0, allocated - spent);
        const fillPercent = allocated > 0 ? Math.min((spent / allocated) * 100, 100) : 0;
        return {
          category: item.categoryName,
          allocatedAmount: allocated,
          spentAmount: spent,
          remainingAmount: remaining,
          fillPercent,
        };
      })
      .filter((item) => item.allocatedAmount > 0 || item.spentAmount > 0)
      .sort((a, b) => b.spentAmount - a.spentAmount);

    setSavedPlanBars(bars);
    setShowBuilder(false);
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      void loadLatest();
    }, [loadLatest])
  );

  const generatePlan = async (
    triggerType: AIPlanInputTriggerType,
    usePreferences = false
  ): Promise<boolean> => {
    if (!user?.id) {
      return false;
    }

    if (planRequirements.length > 0) {
      setMessage(planRequirements.join(' '));
      return false;
    }

    setLoading(true);
    setMessage(null);

    try {
      const [goals, spendingByCategory] = await Promise.all([
        goalRepository.listByUserId(user.id, 'active'),
        expenseRepository.categoryBreakdown(user.id),
      ]);

      const fixedPayments = {
        rent: Number(rent) || 0,
        subscriptions: Number(subscriptions) || 0,
        debtPayments: Number(debtPayments) || 0,
        other: Number(otherFixed) || 0,
        total: fixedPaymentsTotal,
      };
      const goalsPayload = goals.map((goal) => ({
        name: goal.name,
        targetAmount: goal.targetAmount,
        timeframeType: goal.timeframeType,
      }));
      const planPayload = {
        monthlyIncome: user.monthlyIncome,
        currency: user.preferredCurrency,
        fixedMonthlyPayments: fixedPayments,
        goals: goalsPayload,
        recentSpendingByCategory: spendingByCategory,
        budgetPreferences: usePreferences ? budgetPreferences : undefined,
      };

      const result = await aiService.generateSpendingPlan(planPayload);

      const normalized = aiService.ensureEssentialCategories(result.plan);
      setCategories(normalized.categories);
      setSummary(normalized.summary);
      setSavingRecommendation(normalized.savingRecommendation);
      setLastSource(result.source);

      try {
        await aiPlanInputsRepository.create(user.id, {
          triggerType,
          monthlyIncome: user.monthlyIncome,
          currency: user.preferredCurrency,
          fixedPaymentsJson: JSON.stringify(fixedPayments),
          goalsJson: JSON.stringify(goalsPayload),
          recentSpendingJson: JSON.stringify(spendingByCategory),
          budgetPreferences: usePreferences ? budgetPreferences : null,
          requestPayloadJson: JSON.stringify(planPayload),
          responsePlanJson: JSON.stringify(result.plan),
          success: true,
          errorMessage: null,
        });
      } catch {
        // Logging should not block core plan generation flow.
      }

      return true;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to generate spending plan.';
      setMessage(errorMessage);

      try {
        await aiPlanInputsRepository.create(user.id, {
          triggerType,
          monthlyIncome: user.monthlyIncome,
          currency: user.preferredCurrency,
          fixedPaymentsJson: JSON.stringify({
            rent: Number(rent) || 0,
            subscriptions: Number(subscriptions) || 0,
            debtPayments: Number(debtPayments) || 0,
            other: Number(otherFixed) || 0,
            total: fixedPaymentsTotal,
          }),
          goalsJson: '[]',
          recentSpendingJson: '[]',
          budgetPreferences: usePreferences ? budgetPreferences : null,
          requestPayloadJson: JSON.stringify({
            monthlyIncome: user.monthlyIncome,
            currency: user.preferredCurrency,
            fixedMonthlyPayments: {
              rent: Number(rent) || 0,
              subscriptions: Number(subscriptions) || 0,
              debtPayments: Number(debtPayments) || 0,
              other: Number(otherFixed) || 0,
              total: fixedPaymentsTotal,
            },
            budgetPreferences: usePreferences ? budgetPreferences : undefined,
          }),
          responsePlanJson: null,
          success: false,
          errorMessage,
        });
      } catch {
        // Logging failure should not break UI flow.
      }
      return false;
    } finally {
      setLoading(false);
    }
  };

  const onGeneratePress = async () => {
    const isRegenerate = categories.length > 0;
    const success = await generatePlan(isRegenerate ? 'regenerate' : 'generate', false);

    if (success && isRegenerate) {
      setTuneModalVisible(true);
    }
  };

  const onTuneAndRegenerate = async () => {
    const success = await generatePlan('regenerate_tuned', true);
    if (success) {
      setTuneModalVisible(false);
    }
  };

  const savePlan = async () => {
    if (!user?.id || categories.length === 0) {
      return;
    }

    setLoading(true);
    try {
      const plan = await aiPlanRepository.create(user.id, {
        title: `Plan ${new Date().toISOString().slice(0, 7)}`,
        monthlyIncome: user.monthlyIncome,
        totalBudget,
        summary,
        savingRecommendation,
        rawJson: JSON.stringify({
          totalBudget,
          categories,
          summary,
          savingRecommendation,
          source: lastSource,
        }),
      });

      if (plan) {
        await budgetRepository.replaceForPlan(
          user.id,
          plan.id,
          categories.map((category) => ({
            categoryName: category.categoryName,
            allocatedAmount: category.allocatedAmount,
            percentage: category.suggestedPercentage,
            rationale: category.rationale,
            editable: true,
          }))
        );
      }

      await refreshPlan(user.id);
      await loadLatest();
      setMessage('Plan saved locally.');
    } finally {
      setLoading(false);
    }
  };

  const renderSavedPlan = () => (
    <>
      <SectionHeader title="Saved Plan" subtitle="This is your currently active monthly plan." />
      {savedPlan ? (
        <View style={styles.savedMeta}>
          <Text style={[styles.savedTitle, { color: appTheme.colors.text }]}>{savedPlan.title}</Text>
          <Text style={[styles.savedDate, { color: appTheme.colors.textMuted }]}>
            Saved on {readableDate(savedPlan.createdAt)}
          </Text>
          <Text style={[styles.savedTotal, { color: appTheme.colors.text }]}>
            Total Budget: {formatCurrency(savedPlan.totalBudget, user?.preferredCurrency ?? 'USD')}
          </Text>
        </View>
      ) : null}

      {savedPlanBars.length === 0 ? (
        <EmptyState
          title="No category allocations found"
          description="Tap Generate New Plan to create a fresh monthly allocation."
          icon={Sparkles}
        />
      ) : (
        <View style={styles.savedBars}>
          {savedPlanBars.map((item) => {
            const spent = formatCurrency(item.spentAmount, user?.preferredCurrency ?? 'USD');
            const allocated = formatCurrency(item.allocatedAmount, user?.preferredCurrency ?? 'USD');
            const remaining = formatCurrency(item.remainingAmount, user?.preferredCurrency ?? 'USD');
            const fillWidth = `${Math.min(100, Math.max(item.fillPercent, item.spentAmount > 0 ? 2 : 0)).toFixed(
              2
            )}%` as `${number}%`;

            return (
              <View key={item.category} style={styles.savedBarRow}>
                <View style={styles.savedBarHeader}>
                  <Text style={[styles.savedCategory, { color: appTheme.colors.text }]}>{item.category}</Text>
                  <Text style={[styles.savedRatio, { color: appTheme.colors.textMuted }]}>
                    {spent} / {allocated}
                  </Text>
                </View>
                <View
                  style={[
                    styles.savedTrack,
                    {
                      borderColor: appTheme.colors.border,
                      backgroundColor: appTheme.colors.surface,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.savedFill,
                      {
                        width: fillWidth,
                        backgroundColor: appTheme.colors.primary,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.savedRemaining, { color: appTheme.colors.textMuted }]}>
                  Left to spend: {remaining}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {savedPlan ? (
        <View style={styles.copy}>
          <Text style={[styles.summary, { color: appTheme.colors.text }]}>{savedPlan.summary}</Text>
          <Text style={[styles.recommendation, { color: appTheme.colors.textMuted }]}>
            {savedPlan.savingRecommendation}
          </Text>
        </View>
      ) : null}

      <PrimaryButton
        label="Generate New Plan"
        variant="secondary"
        onPress={() => {
          clearBuilderState();
          setShowBuilder(true);
        }}
      />
    </>
  );

  const renderBuilder = () => (
    <>
      <SectionHeader
        title="AI Spending Plan"
        subtitle="Generate, edit, and lock your monthly category allocations."
      />
      <View style={styles.fixedPayments}>
        <Text style={[styles.fixedTitle, { color: appTheme.colors.text }]}>Fixed Monthly Payments</Text>
        <View
          style={[
            styles.requirements,
            {
              borderColor:
                planRequirements.length > 0 ? appTheme.colors.danger : appTheme.colors.border,
              backgroundColor: appTheme.colors.surface,
            },
          ]}
        >
          <Text
            style={[
              styles.requirementsTitle,
              {
                color:
                  planRequirements.length > 0 ? appTheme.colors.danger : appTheme.colors.primary,
              },
            ]}
          >
            AI generation requirements
          </Text>
          <Text style={[styles.requirementsText, { color: appTheme.colors.textMuted }]}>
            {planRequirements.length > 0
              ? planRequirements.join(' ')
              : 'Ready to generate with your current income, currency, and AI server settings.'}
          </Text>
        </View>
        <AppInput label="Rent / Mortgage" value={rent} onChangeText={setRent} keyboardType="decimal-pad" />
        <AppInput
          label="Subscriptions"
          value={subscriptions}
          onChangeText={setSubscriptions}
          keyboardType="decimal-pad"
        />
        <AppInput
          label="Debt Payments"
          value={debtPayments}
          onChangeText={setDebtPayments}
          keyboardType="decimal-pad"
        />
        <AppInput
          label="Other Fixed"
          value={otherFixed}
          onChangeText={setOtherFixed}
          keyboardType="decimal-pad"
        />
        <Text style={[styles.fixedTotal, { color: appTheme.colors.textMuted }]}>
          Total Fixed: {user?.preferredCurrency ?? 'USD'} {fixedPaymentsTotal.toFixed(2)}
        </Text>
      </View>

      <View style={styles.buttons}>
        <PrimaryButton
          label={categories.length > 0 ? 'Regenerate' : 'Generate Plan'}
          onPress={() => void onGeneratePress()}
          loading={loading}
          disabled={!canGeneratePlan}
        />
        <PrimaryButton
          label="Save Plan"
          variant="secondary"
          onPress={() => void savePlan()}
          disabled={categories.length === 0}
          loading={loading}
        />
      </View>

      <PrimaryButton
        label="Back to Saved Plan"
        variant="ghost"
        onPress={() => {
          setTuneModalVisible(false);
          setShowBuilder(false);
        }}
      />

      {message ? <Text style={[styles.message, { color: appTheme.colors.textMuted }]}>{message}</Text> : null}

      {categories.length === 0 ? (
        <EmptyState
          title="No plan yet"
          description="Generate a plan to get AI-backed category allocations."
          icon={Sparkles}
        />
      ) : (
        <>
          <Text style={[styles.total, { color: appTheme.colors.text }]}>
            Total Budget: {user?.preferredCurrency ?? 'USD'} {totalBudget.toFixed(2)}
          </Text>
          {categories.map((item, index) => (
            <BudgetCategoryCard
              key={`${item.categoryName}-${index}`}
              item={item}
              currency={user?.preferredCurrency ?? 'USD'}
              onAmountChange={(value) =>
                setCategories((current) =>
                  current.map((entry, currentIndex) => {
                    if (currentIndex !== index) {
                      return entry;
                    }
                    const nextAmount = Math.max(0, value);
                    const percentage =
                      user?.monthlyIncome && user.monthlyIncome > 0
                        ? (nextAmount / user.monthlyIncome) * 100
                        : entry.suggestedPercentage;
                    return {
                      ...entry,
                      allocatedAmount: nextAmount,
                      suggestedPercentage: Number(percentage.toFixed(2)),
                    };
                  })
                )
              }
            />
          ))}

          <View style={styles.copy}>
            <Text style={[styles.summary, { color: appTheme.colors.text }]}>{summary}</Text>
            <Text style={[styles.recommendation, { color: appTheme.colors.textMuted }]}>
              {savingRecommendation}
            </Text>
          </View>
        </>
      )}
    </>
  );

  return (
    <ScreenContainer scroll>
      {showBuilder ? renderBuilder() : renderSavedPlan()}

      <Modal
        transparent
        animationType="slide"
        visible={tuneModalVisible}
        onRequestClose={() => setTuneModalVisible(false)}
      >
        <View style={styles.modalRoot}>
          <Pressable style={styles.modalOverlay} onPress={() => setTuneModalVisible(false)} />
          <View
            style={[
              styles.modalSheet,
              {
                borderColor: appTheme.colors.border,
                backgroundColor: appTheme.colors.background,
              },
            ]}
          >
            <Text style={[styles.modalTitle, { color: appTheme.colors.text }]}>Tune This Plan</Text>
            <Text style={[styles.modalSub, { color: appTheme.colors.textMuted }]}>
              Tell us your priorities and regenerate a plan that fits your lifestyle better.
            </Text>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.modalFields}>
                <AppInput
                  label="Where do you want to spend more?"
                  value={spendMoreOn}
                  onChangeText={setSpendMoreOn}
                  placeholder="e.g. Food, health, courses"
                />
                <AppInput
                  label="Where do you want to cut down?"
                  value={spendLessOn}
                  onChangeText={setSpendLessOn}
                  placeholder="e.g. Shopping, dining out"
                />
                <AppInput
                  label="Non-negotiable categories"
                  value={nonNegotiables}
                  onChangeText={setNonNegotiables}
                  placeholder="e.g. Utilities, transport, kids expenses"
                />

                <View style={styles.priorityWrap}>
                  <Text style={[styles.priorityLabel, { color: appTheme.colors.textMuted }]}>
                    Savings Priority
                  </Text>
                  <View style={styles.priorityRow}>
                    {[
                      { label: 'Balanced', value: 'balanced' },
                      { label: 'High Savings', value: 'high' },
                      { label: 'Aggressive', value: 'aggressive' },
                    ].map((item) => {
                      const isActive = savingsPriority === item.value;
                      return (
                        <Pressable
                          key={item.value}
                          onPress={() => setSavingsPriority(item.value)}
                          style={[
                            styles.priorityChip,
                            {
                              borderColor: isActive ? appTheme.colors.primary : appTheme.colors.border,
                              backgroundColor: isActive ? appTheme.colors.surfaceAlt : appTheme.colors.surface,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.priorityChipText,
                              { color: isActive ? appTheme.colors.primary : appTheme.colors.text },
                            ]}
                          >
                            {item.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <AppInput
                  label="Any other preferences?"
                  value={customNotes}
                  onChangeText={setCustomNotes}
                  placeholder="Lifestyle notes, upcoming events, travel plans..."
                  multiline
                  style={styles.notesInput}
                />
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <PrimaryButton
                label="Regenerate With Preferences"
                variant="secondary"
                onPress={() => void onTuneAndRegenerate()}
                loading={loading}
              />
              <PrimaryButton
                label="Not Now"
                variant="ghost"
                onPress={() => setTuneModalVisible(false)}
                disabled={loading}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  fixedPayments: {
    gap: 8,
    marginBottom: 4,
  },
  fixedTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  fixedTotal: {
    fontSize: 13,
  },
  requirements: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  requirementsTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  requirementsText: {
    fontSize: 12,
    lineHeight: 18,
  },
  buttons: {
    flexDirection: 'row',
    gap: 10,
  },
  message: {
    fontSize: 13,
  },
  total: {
    fontSize: 25,
  },
  notesInput: {
    minHeight: 80,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  copy: {
    gap: 8,
    marginBottom: 16,
  },
  summary: {
    fontSize: 15,
    lineHeight: 22,
  },
  recommendation: {
    fontSize: 14,
    lineHeight: 21,
  },
  savedMeta: {
    gap: 4,
  },
  savedTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  savedDate: {
    fontSize: 12,
  },
  savedTotal: {
    fontSize: 15,
    fontWeight: '600',
  },
  savedBars: {
    gap: 12,
  },
  savedBarRow: {
    gap: 6,
  },
  savedBarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  savedCategory: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  savedRatio: {
    fontSize: 12,
  },
  savedTrack: {
    height: 12,
    borderWidth: 1,
    borderRadius: 999,
    overflow: 'hidden',
  },
  savedFill: {
    height: '100%',
    borderRadius: 999,
  },
  savedRemaining: {
    fontSize: 12,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.24)',
  },
  modalSheet: {
    maxHeight: '82%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 14,
    gap: 10,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '600',
  },
  modalSub: {
    fontSize: 13,
  },
  modalScroll: {
    maxHeight: 360,
  },
  modalFields: {
    gap: 10,
    paddingBottom: 8,
  },
  priorityWrap: {
    gap: 8,
  },
  priorityLabel: {
    fontSize: 13,
  },
  priorityRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  priorityChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  priorityChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalActions: {
    gap: 8,
    marginTop: 2,
  },
});
