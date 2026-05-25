import { useCallback, useEffect, useState } from 'react';
import { onboardingRepository } from '../repositories';
import { OnboardingState } from '../types/models';

export const useOnboarding = (userId?: string) => {
  const [state, setState] = useState<OnboardingState | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!userId) {
      return;
    }
    setLoading(true);
    const data = await onboardingRepository.getByUserId(userId);
    setState(data);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = useCallback(
    async (payload: {
      currentStep?: number;
      monthlyIncome?: number | null;
      preferredCurrency?: string | null;
      firstGoalName?: string | null;
      firstGoalTarget?: number | null;
      completed?: boolean;
    }) => {
      if (!userId) {
        return;
      }
      const updated = await onboardingRepository.upsert(userId, payload);
      setState(updated);
    },
    [userId]
  );

  return { onboardingState: state, loading, reload: load, save };
};

