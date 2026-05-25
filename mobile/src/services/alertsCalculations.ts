export const getTriggeredAlertTypes = ({
  spentPercentage,
  softAlertThreshold,
  hardAlertThreshold,
}: {
  spentPercentage: number;
  softAlertThreshold: number;
  hardAlertThreshold: number;
}) => ({
  soft: spentPercentage >= softAlertThreshold,
  hard: spentPercentage >= hardAlertThreshold,
});
