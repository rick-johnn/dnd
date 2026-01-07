import { DiceRoller, setGlobalRoller, roll, rollCheck } from '../dice';

describe('DiceRoller', () => {
  describe('Deterministic Mode', () => {
    test('produces repeatable results with same seed', () => {
      const roller1 = new DiceRoller({ seed: 12345 });
      const roller2 = new DiceRoller({ seed: 12345 });

      const result1 = roller1.roll('1d20');
      const result2 = roller2.roll('1d20');

      expect(result1.total).toBe(result2.total);
      expect(result1.rolls).toEqual(result2.rolls);
    });

    test('produces different results with different seeds', () => {
      const roller1 = new DiceRoller({ seed: 12345 });
      const roller2 = new DiceRoller({ seed: 54321 });

      const results1 = Array.from({ length: 10 }, () => roller1.roll('1d20'));
      const results2 = Array.from({ length: 10 }, () => roller2.roll('1d20'));

      const totals1 = results1.map(r => r.total);
      const totals2 = results2.map(r => r.total);

      expect(totals1).not.toEqual(totals2);
    });
  });

  describe('Dice Notation Parsing', () => {
    const roller = new DiceRoller({ seed: 42 });

    test('parses simple d20 roll', () => {
      const result = roller.roll('1d20');
      expect(result.formula).toBe('1d20');
      expect(result.rolls.length).toBe(1);
      expect(result.rolls[0]).toBeGreaterThanOrEqual(1);
      expect(result.rolls[0]).toBeLessThanOrEqual(20);
      expect(result.modifier).toBe(0);
    });

    test('parses multiple dice', () => {
      const result = roller.roll('2d6');
      expect(result.rolls.length).toBe(2);
      result.rolls.forEach(roll => {
        expect(roll).toBeGreaterThanOrEqual(1);
        expect(roll).toBeLessThanOrEqual(6);
      });
    });

    test('parses dice with positive modifier', () => {
      const result = roller.roll('1d8+3');
      expect(result.modifier).toBe(3);
      expect(result.total).toBe(result.rolls[0] + 3);
    });

    test('parses dice with negative modifier', () => {
      const result = roller.roll('1d8-1');
      expect(result.modifier).toBe(-1);
      expect(result.total).toBe(result.rolls[0] - 1);
    });

    test('handles d20 without leading 1', () => {
      const result = roller.roll('d20');
      expect(result.rolls.length).toBe(1);
      expect(result.rolls[0]).toBeGreaterThanOrEqual(1);
      expect(result.rolls[0]).toBeLessThanOrEqual(20);
    });

    test('throws error on invalid formula', () => {
      expect(() => roller.roll('invalid')).toThrow('Invalid dice formula');
      expect(() => roller.roll('2d')).toThrow('Invalid dice formula');
      expect(() => roller.roll('d')).toThrow('Invalid dice formula');
    });
  });

  describe('Roll Ranges', () => {
    const roller = new DiceRoller({ seed: 42 });

    test('1d20 produces values between 1 and 20', () => {
      const results = Array.from({ length: 100 }, () => roller.roll('1d20'));
      results.forEach(result => {
        expect(result.rolls[0]).toBeGreaterThanOrEqual(1);
        expect(result.rolls[0]).toBeLessThanOrEqual(20);
      });
    });

    test('2d6+3 produces values between 5 and 15', () => {
      const results = Array.from({ length: 100 }, () => roller.roll('2d6+3'));
      results.forEach(result => {
        expect(result.total).toBeGreaterThanOrEqual(5);  // 2+3
        expect(result.total).toBeLessThanOrEqual(15);    // 12+3
      });
    });
  });

  describe('Advantage/Disadvantage', () => {
    test('advantage rolls 2 dice and takes higher', () => {
      const roller = new DiceRoller({ seed: 42 });
      const result = roller.rollWithAdvantage('1d20');

      expect(result.rolls.length).toBe(2);
      expect(result.advantage).toBe(true);
      expect(result.total).toBe(Math.max(...result.rolls) + result.modifier);
    });

    test('disadvantage rolls 2 dice and takes lower', () => {
      const roller = new DiceRoller({ seed: 42 });
      const result = roller.rollWithDisadvantage('1d20');

      expect(result.rolls.length).toBe(2);
      expect(result.disadvantage).toBe(true);
      expect(result.total).toBe(Math.min(...result.rolls) + result.modifier);
    });

    test('advantage includes modifier in total', () => {
      const roller = new DiceRoller({ seed: 42 });
      const result = roller.rollWithAdvantage('1d20+5');

      expect(result.modifier).toBe(5);
      expect(result.total).toBe(Math.max(...result.rolls) + 5);
    });

    test('advantage and disadvantage cancel out', () => {
      const roller = new DiceRoller({ seed: 42 });
      const result = roller.rollCheck('1d20', true, true);

      expect(result.rolls.length).toBe(1);
      expect(result.advantage).toBeUndefined();
      expect(result.disadvantage).toBeUndefined();
    });

    test('throws error when using advantage with multiple dice', () => {
      const roller = new DiceRoller({ seed: 42 });
      expect(() => roller.rollWithAdvantage('2d6')).toThrow(
        'Advantage only works with single die rolls'
      );
    });
  });

  describe('Critical Success/Failure', () => {
    test('natural 20 is marked as critical success', () => {
      const roller = new DiceRoller({ seed: 42 });

      // Roll until we get a 20
      let result;
      for (let i = 0; i < 1000; i++) {
        result = roller.roll('1d20');
        if (result.rolls[0] === 20) {
          expect(result.criticalSuccess).toBe(true);
          expect(result.criticalFailure).toBe(false);
          return;
        }
      }
    });

    test('natural 1 is marked as critical failure', () => {
      const roller = new DiceRoller({ seed: 42 });

      // Roll until we get a 1
      let result;
      for (let i = 0; i < 1000; i++) {
        result = roller.roll('1d20');
        if (result.rolls[0] === 1) {
          expect(result.criticalSuccess).toBe(false);
          expect(result.criticalFailure).toBe(true);
          return;
        }
      }
    });

    test('critical success on advantage when higher roll is 20', () => {
      const roller = new DiceRoller({ seed: 42 });

      // Roll until we get a 20
      let result;
      for (let i = 0; i < 1000; i++) {
        result = roller.rollWithAdvantage('1d20');
        if (Math.max(...result.rolls) === 20) {
          expect(result.criticalSuccess).toBe(true);
          return;
        }
      }
    });

    test('non-d20 rolls do not trigger critical flags', () => {
      const roller = new DiceRoller({ seed: 42 });
      const results = Array.from({ length: 100 }, () => roller.roll('1d6'));

      results.forEach(result => {
        expect(result.criticalSuccess).toBeUndefined();
        expect(result.criticalFailure).toBeUndefined();
      });
    });
  });

  describe('Global Roller', () => {
    test('can set and use global roller', () => {
      const testRoller = new DiceRoller({ seed: 99999 });
      setGlobalRoller(testRoller);

      const result1 = roll('1d20');
      const result2 = testRoller.roll('1d20');

      // Reset roller after test
      setGlobalRoller(new DiceRoller({ seed: 99999 }));
      const result3 = roll('1d20');

      expect(result1.total).toBe(result3.total);
    });

    test('rollCheck uses global roller', () => {
      const testRoller = new DiceRoller({ seed: 55555 });
      setGlobalRoller(testRoller);

      const result = rollCheck('1d20+3', true, false);

      expect(result.advantage).toBe(true);
      expect(result.modifier).toBe(3);

      // Reset
      setGlobalRoller(new DiceRoller());
    });
  });

  describe('Random Mode', () => {
    test('produces different results on sequential rolls', () => {
      const roller = new DiceRoller();  // No seed = random mode

      const results = Array.from({ length: 20 }, () => roller.roll('1d20'));
      const totals = results.map(r => r.total);

      // Extremely unlikely to get 20 identical rolls
      const allSame = totals.every(t => t === totals[0]);
      expect(allSame).toBe(false);
    });
  });
});
