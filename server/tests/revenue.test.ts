import { describe, expect, it } from 'vitest';
import { calculateRevenueSplit } from '../src/services/revenueService';

describe('Revenue split calculations (integer cents)', () => {
  it('splits $10.00 (1000 cents) cleanly at 70/30', () => {
    const split = calculateRevenueSplit(1000, 70);
    expect(split.developerShareCents).toBe(700);
    expect(split.platformShareCents).toBe(300);
    expect(split.sharePercentApplied).toBe(70);
  });

  it('never loses a cent on odd gross amounts', () => {
    const split = calculateRevenueSplit(333, 70);
    expect(split.developerShareCents).toBe(233);
    expect(split.platformShareCents).toBe(100);
    expect(split.developerShareCents + split.platformShareCents).toBe(333);
  });

  it('clamps share percentage safely between 0 and 100', () => {
    expect(calculateRevenueSplit(500, 150)).toEqual({
      developerShareCents: 500,
      platformShareCents: 0,
      sharePercentApplied: 100,
    });
    expect(calculateRevenueSplit(500, -10)).toEqual({
      developerShareCents: 0,
      platformShareCents: 500,
      sharePercentApplied: 0,
    });
  });

  it('handles zero gross amounts safely', () => {
    expect(calculateRevenueSplit(0, 70)).toEqual({
      developerShareCents: 0,
      platformShareCents: 0,
      sharePercentApplied: 70,
    });
  });
});
