import { PenLine, Trash2 } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../hooks/useAppTheme';
import { Goal } from '../../types/models';
import { formatCurrency } from '../../utils/format';
import { ProgressBar } from '../common/ProgressBar';
import { SurfaceCard } from '../common/SurfaceCard';

interface GoalCardProps {
  goal: Goal;
  currency: string;
  onPress: () => void;
  onEdit: () => void;
  onDelete: () => void;
  progressPercentOverride?: number;
  progressHint?: string;
}

export const GoalCard = ({
  goal,
  currency,
  onPress,
  onEdit,
  onDelete,
  progressPercentOverride,
  progressHint,
}: GoalCardProps) => {
  const { appTheme } = useAppTheme();
  const progress =
    progressPercentOverride ?? (goal.targetAmount > 0 ? (goal.savedAmount / goal.targetAmount) * 100 : 0);
  return (
    <Pressable onPress={onPress}>
      <SurfaceCard>
        <View style={styles.header}>
          <Text
            style={[
              styles.title,
              { color: appTheme.colors.text, fontFamily: appTheme.typography.heading },
            ]}
          >
            {goal.name}
          </Text>
          <View style={styles.actions}>
            <Text
              style={[
                styles.status,
                {
                  color:
                    goal.status === 'completed'
                      ? appTheme.colors.positive
                      : goal.status === 'archived'
                        ? appTheme.colors.textMuted
                        : appTheme.colors.primary,
                  fontFamily: appTheme.typography.body,
                },
              ]}
            >
              {goal.status.toUpperCase()}
            </Text>
            <Pressable
              onPress={(event) => {
                event.stopPropagation();
                onEdit();
              }}
              style={styles.iconButton}
            >
              <PenLine size={16} color={appTheme.colors.textMuted} />
            </Pressable>
            <Pressable
              onPress={(event) => {
                event.stopPropagation();
                onDelete();
              }}
              style={styles.iconButton}
            >
              <Trash2 size={16} color={appTheme.colors.danger} />
            </Pressable>
          </View>
        </View>
        <Text
          style={[
            styles.amount,
            { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
          ]}
        >
          {formatCurrency(goal.savedAmount, currency)} / {formatCurrency(goal.targetAmount, currency)}
        </Text>
        <ProgressBar progressPercent={progress} color={appTheme.colors.secondary} />
        {progressHint ? (
          <Text
            style={[
              styles.hint,
              { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
            ]}
          >
            {progressHint}
          </Text>
        ) : null}
      </SurfaceCard>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 21,
    flex: 1,
  },
  status: {
    fontSize: 12,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amount: {
    fontSize: 14,
    marginBottom: 12,
  },
  hint: {
    marginTop: 8,
    fontSize: 12,
  },
});
