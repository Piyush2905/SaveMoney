import { getTriggeredAlertTypes } from '../services/alertsCalculations';

describe('alert threshold logic', () => {
  it('separates soft and hard threshold decisions', () => {
    expect(
      getTriggeredAlertTypes({
        spentPercentage: 85,
        softAlertThreshold: 80,
        hardAlertThreshold: 100,
      })
    ).toEqual({ soft: true, hard: false });
  });
});
