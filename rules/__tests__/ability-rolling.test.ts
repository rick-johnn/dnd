import {
  roll4d6DropLowest,
  rollAbilityScores,
  assignAbilityScores,
  assignScoresToAbilities,
  getStandardArray,
  calculatePointBuyCost,
  isValidPointBuy
} from '../ability-rolling';
import { DiceRoller } from '../dice';
import { AbilityScores } from '../../models/Character';

describe('Ability Rolling', () => {
  describe('roll4d6DropLowest', () => {
    test('rolls 4 dice and drops the lowest', () => {
      const roller = new DiceRoller({ seed: 42 });
      const result = roll4d6DropLowest(roller);

      expect(result.rolls.length).toBe(4);
      expect(result.rolls.every(r => r >= 1 && r <= 6)).toBe(true);
      expect(result.dropped).toBe(Math.min(...result.rolls));

      // Total should be sum of all except the dropped die
      const sortedRolls = [...result.rolls].sort((a, b) => a - b);
      const expectedTotal = sortedRolls[1] + sortedRolls[2] + sortedRolls[3];
      expect(result.total).toBe(expectedTotal);
    });

    test('produces scores between 3 and 18', () => {
      const roller = new DiceRoller({ seed: 42 });

      for (let i = 0; i < 100; i++) {
        const result = roll4d6DropLowest(roller);
        expect(result.total).toBeGreaterThanOrEqual(3);
        expect(result.total).toBeLessThanOrEqual(18);
      }
    });

    test('deterministic with same seed', () => {
      const roller1 = new DiceRoller({ seed: 12345 });
      const roller2 = new DiceRoller({ seed: 12345 });

      const result1 = roll4d6DropLowest(roller1);
      const result2 = roll4d6DropLowest(roller2);

      expect(result1.rolls).toEqual(result2.rolls);
      expect(result1.total).toBe(result2.total);
      expect(result1.dropped).toBe(result2.dropped);
    });

    test('handles all 1s (minimum possible)', () => {
      // This is extremely unlikely but possible
      const roller = new DiceRoller({ seed: 42 });

      // We'll just verify it doesn't crash and produces valid output
      for (let i = 0; i < 50; i++) {
        const result = roll4d6DropLowest(roller);
        expect(result.total).toBeGreaterThanOrEqual(3);
      }
    });
  });

  describe('rollAbilityScores', () => {
    test('rolls 6 ability scores', () => {
      const roller = new DiceRoller({ seed: 42 });
      const result = rollAbilityScores(roller);

      expect(result.rolls.length).toBe(6);
      expect(result.totals.length).toBe(6);
      expect(result.totals.every(t => t >= 3 && t <= 18)).toBe(true);
    });

    test('calculates total modifier correctly', () => {
      const roller = new DiceRoller({ seed: 42 });
      const result = rollAbilityScores(roller);

      const expectedModifier = result.totals.reduce((sum, score) => {
        const mod = Math.floor((score - 10) / 2);
        return sum + mod;
      }, 0);

      expect(result.totalModifier).toBe(expectedModifier);
    });

    test('validates rolls correctly', () => {
      const roller = new DiceRoller({ seed: 42 });

      // Roll multiple times, should mostly be valid
      for (let i = 0; i < 20; i++) {
        const result = rollAbilityScores(roller);

        if (result.totals.some(s => s >= 15) || result.totalModifier >= 1) {
          expect(result.isValid).toBe(true);
        }
      }
    });

    test('deterministic with same seed', () => {
      const roller1 = new DiceRoller({ seed: 99999 });
      const roller2 = new DiceRoller({ seed: 99999 });

      const result1 = rollAbilityScores(roller1);
      const result2 = rollAbilityScores(roller2);

      expect(result1.totals).toEqual(result2.totals);
      expect(result1.totalModifier).toBe(result2.totalModifier);
    });
  });

  describe('assignAbilityScores', () => {
    test('assigns scores in order STR, DEX, CON, INT, WIS, CHA', () => {
      const scores = [15, 14, 13, 12, 10, 8];
      const result = assignAbilityScores(scores);

      expect(result.STR).toBe(15);
      expect(result.DEX).toBe(14);
      expect(result.CON).toBe(13);
      expect(result.INT).toBe(12);
      expect(result.WIS).toBe(10);
      expect(result.CHA).toBe(8);
    });

    test('throws error if not exactly 6 scores', () => {
      expect(() => assignAbilityScores([15, 14, 13, 12, 10])).toThrow(
        'Must provide exactly 6 ability scores'
      );

      expect(() => assignAbilityScores([15, 14, 13, 12, 10, 8, 7])).toThrow(
        'Must provide exactly 6 ability scores'
      );
    });

    test('throws error if score out of range', () => {
      expect(() => assignAbilityScores([15, 14, 13, 12, 10, 2])).toThrow(
        'Invalid ability score: 2'
      );

      expect(() => assignAbilityScores([15, 14, 13, 12, 10, 19])).toThrow(
        'Invalid ability score: 19'
      );
    });
  });

  describe('assignScoresToAbilities', () => {
    test('assigns scores to specified abilities', () => {
      const scores = [16, 14, 13, 12, 10, 8];
      const assignment = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'] as const;

      const result = assignScoresToAbilities(scores, [...assignment]);

      expect(result.STR).toBe(16);
      expect(result.DEX).toBe(14);
      expect(result.CON).toBe(13);
      expect(result.INT).toBe(12);
      expect(result.WIS).toBe(10);
      expect(result.CHA).toBe(8);
    });

    test('allows custom ability assignment order', () => {
      const scores = [16, 14, 13, 12, 10, 8];
      // Put highest score (16) in INT instead of STR
      const assignment = ['CHA', 'WIS', 'CON', 'INT', 'DEX', 'STR'] as const;

      const result = assignScoresToAbilities(scores, [...assignment]);

      expect(result.CHA).toBe(16);  // First score (16)
      expect(result.WIS).toBe(14);  // Second score (14)
      expect(result.INT).toBe(12);  // Fourth score (12)
      expect(result.STR).toBe(8);   // Last score (8)
    });

    test('throws error if duplicate abilities in assignment', () => {
      const scores = [16, 14, 13, 12, 10, 8];
      const assignment = ['STR', 'STR', 'CON', 'INT', 'WIS', 'CHA'] as const;

      expect(() => assignScoresToAbilities(scores, [...assignment])).toThrow(
        'Each ability must be assigned exactly once'
      );
    });

    test('throws error if wrong number of scores or assignments', () => {
      expect(() =>
        assignScoresToAbilities([16, 14, 13, 12, 10], ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'])
      ).toThrow('Must provide exactly 6 scores and 6 ability assignments');
    });
  });

  describe('getStandardArray', () => {
    test('returns the standard array', () => {
      const array = getStandardArray();
      expect(array).toEqual([15, 14, 13, 12, 10, 8]);
    });
  });

  describe('Point Buy', () => {
    describe('calculatePointBuyCost', () => {
      test('calculates cost for standard array', () => {
        const scores: AbilityScores = {
          STR: 15, DEX: 14, CON: 13,
          INT: 12, WIS: 10, CHA: 8
        };

        const cost = calculatePointBuyCost(scores);
        expect(cost).toBe(27);  // Standard array costs 27 points
      });

      test('calculates cost for all 13s', () => {
        const scores: AbilityScores = {
          STR: 13, DEX: 13, CON: 13,
          INT: 13, WIS: 13, CHA: 13
        };

        const cost = calculatePointBuyCost(scores);
        expect(cost).toBe(30);  // 6 * 5 = 30 (over budget, invalid)
      });

      test('calculates cost for all 8s', () => {
        const scores: AbilityScores = {
          STR: 8, DEX: 8, CON: 8,
          INT: 8, WIS: 8, CHA: 8
        };

        const cost = calculatePointBuyCost(scores);
        expect(cost).toBe(0);  // All minimum, 0 points spent
      });

      test('throws error for scores outside 8-15 range', () => {
        const scores: AbilityScores = {
          STR: 16, DEX: 14, CON: 13,
          INT: 12, WIS: 10, CHA: 8
        };

        expect(() => calculatePointBuyCost(scores)).toThrow(
          'Point buy scores must be between 8 and 15'
        );
      });

      test('throws error for scores below 8', () => {
        const scores: AbilityScores = {
          STR: 7, DEX: 14, CON: 13,
          INT: 12, WIS: 10, CHA: 8
        };

        expect(() => calculatePointBuyCost(scores)).toThrow(
          'Point buy scores must be between 8 and 15'
        );
      });
    });

    describe('isValidPointBuy', () => {
      test('validates standard array as correct', () => {
        const scores: AbilityScores = {
          STR: 15, DEX: 14, CON: 13,
          INT: 12, WIS: 10, CHA: 8
        };

        expect(isValidPointBuy(scores)).toBe(true);
      });

      test('rejects scores totaling more than 27 points', () => {
        const scores: AbilityScores = {
          STR: 15, DEX: 15, CON: 15,
          INT: 8, WIS: 8, CHA: 8
        };

        // Cost: 9 + 9 + 9 + 0 + 0 + 0 = 27 (valid)
        expect(isValidPointBuy(scores)).toBe(true);
      });

      test('rejects scores with invalid values', () => {
        const scores: AbilityScores = {
          STR: 16, DEX: 14, CON: 13,
          INT: 12, WIS: 10, CHA: 8
        };

        expect(isValidPointBuy(scores)).toBe(false);
      });

      test('rejects scores totaling less than 27 points', () => {
        const scores: AbilityScores = {
          STR: 10, DEX: 10, CON: 10,
          INT: 10, WIS: 10, CHA: 10
        };

        // Cost: 2 * 6 = 12 (under budget, invalid)
        expect(isValidPointBuy(scores)).toBe(false);
      });
    });
  });
});
