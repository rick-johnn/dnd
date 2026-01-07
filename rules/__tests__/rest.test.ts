import { shortRest, longRest, needsRest } from '../rest';
import { Character } from '../../models/Character';
import { DiceRoller, setGlobalRoller } from '../dice';

describe('Rest', () => {
  const character: Character = {
    id: 'test',
    name: 'Test Fighter',
    class: 'Fighter',
    level: 3,
    abilityScores: {
      STR: 16,
      DEX: 14,
      CON: 14,  // +2 CON mod
      INT: 10,
      WIS: 12,
      CHA: 8
    },
    proficiencyBonus: 2,
    savingThrowProficiencies: ['STR', 'CON'],
    skillProficiencies: ['Athletics'],
    maxHP: 26,
    currentHP: 10,  // Damaged
    temporaryHP: 0,
    armorClass: 18,
    speed: 30,
    hitDice: { total: 3, current: 3, dieType: 'd10' },
    inventory: [],
    currency: { cp: 0, sp: 0, gp: 10, pp: 0 }
  };

  describe('shortRest', () => {
    beforeEach(() => {
      setGlobalRoller(new DiceRoller({ seed: 42 }));
    });

    test('spends hit dice and restores HP', () => {
      const char = { ...character, currentHP: 10, hitDice: { ...character.hitDice, current: 3 } };
      const result = shortRest(char, 1);

      expect(result.hitDiceSpent).toBe(1);
      expect(result.hitDiceRolls.length).toBe(1);
      expect(char.hitDice.current).toBe(2);  // 3 - 1
      expect(char.currentHP).toBeGreaterThan(10);  // Some HP restored
    });

    test('includes CON modifier in HP restored', () => {
      const char = { ...character, currentHP: 10, hitDice: { ...character.hitDice, current: 3 } };

      setGlobalRoller(new DiceRoller({ seed: 12345 }));
      const result = shortRest(char, 1);

      // Each roll should restore: die roll + 2 (CON mod)
      const expectedMin = result.hitDiceRolls[0] + 2;
      // HP restored should be at least die roll + CON mod (if not at max HP)
      expect(result.hpRestored).toBeGreaterThanOrEqual(Math.min(expectedMin, char.maxHP - 10));
    });

    test('cannot exceed max HP', () => {
      const char = { ...character, currentHP: 24, maxHP: 26, hitDice: { ...character.hitDice, current: 3 } };

      setGlobalRoller(new DiceRoller({ seed: 99999 }));
      const result = shortRest(char, 2);

      expect(char.currentHP).toBe(26);  // Capped at max
      expect(char.currentHP).toBeLessThanOrEqual(char.maxHP);
    });

    test('restores minimum 1 HP per hit die even with negative CON', () => {
      const weakChar = {
        ...character,
        abilityScores: { ...character.abilityScores, CON: 8 },  // -1 CON mod
        currentHP: 10,
        hitDice: { ...character.hitDice, current: 3 }
      };

      setGlobalRoller(new DiceRoller({ seed: 12345 }));
      const result = shortRest(weakChar, 1);

      // Even with negative CON, should restore at least 1 HP per die
      expect(result.hpRestored).toBeGreaterThanOrEqual(1);
    });

    test('can spend zero hit dice', () => {
      const char = { ...character, currentHP: 10, hitDice: { ...character.hitDice, current: 3 } };
      const result = shortRest(char, 0);

      expect(result.hitDiceSpent).toBe(0);
      expect(result.hpRestored).toBe(0);
      expect(char.currentHP).toBe(10);  // No change
      expect(char.hitDice.current).toBe(3);  // No change
    });

    test('cannot spend more hit dice than available', () => {
      const char = { ...character, hitDice: { ...character.hitDice, current: 1 } };

      expect(() => shortRest(char, 2)).toThrow('only 1 available');
    });

    test('cannot spend negative hit dice', () => {
      const char = { ...character };

      expect(() => shortRest(char, -1)).toThrow('Cannot spend negative hit dice');
    });

    test('can spend multiple hit dice', () => {
      const char = { ...character, currentHP: 10, hitDice: { ...character.hitDice, current: 3 } };
      const result = shortRest(char, 2);

      expect(result.hitDiceSpent).toBe(2);
      expect(result.hitDiceRolls.length).toBe(2);
      expect(char.hitDice.current).toBe(1);  // 3 - 2
    });
  });

  describe('longRest', () => {
    test('restores all HP', () => {
      const char = { ...character, currentHP: 5, maxHP: 26 };
      const result = longRest(char);

      expect(char.currentHP).toBe(26);
      expect(result.hpRestored).toBe(21);  // 26 - 5
      expect(result.newHP).toBe(26);
    });

    test('restores half of total hit dice (minimum 1)', () => {
      const char = { ...character, hitDice: { total: 4, current: 0, dieType: 'd10' } };
      const result = longRest(char);

      expect(char.hitDice.current).toBe(2);  // 4 / 2
      expect(result.hitDiceRestored).toBe(2);
    });

    test('restores minimum 1 hit die', () => {
      const char = { ...character, hitDice: { total: 1, current: 0, dieType: 'd10' } };
      const result = longRest(char);

      expect(char.hitDice.current).toBe(1);
      expect(result.hitDiceRestored).toBe(1);
    });

    test('does not exceed total hit dice', () => {
      const char = { ...character, hitDice: { total: 3, current: 2, dieType: 'd10' } };
      const result = longRest(char);

      expect(char.hitDice.current).toBe(3);  // Can't go above total
      expect(result.hitDiceRestored).toBe(1);  // Only restored 1
    });

    test('removes temporary HP', () => {
      const char = { ...character, temporaryHP: 10 };
      longRest(char);

      expect(char.temporaryHP).toBe(0);
    });

    test('works when already at full HP', () => {
      const char = { ...character, currentHP: 26, maxHP: 26, hitDice: { total: 3, current: 1, dieType: 'd10' } };
      const result = longRest(char);

      expect(result.hpRestored).toBe(0);
      expect(char.currentHP).toBe(26);
      expect(char.hitDice.current).toBe(2);  // Still restores hit dice
    });
  });

  describe('needsRest', () => {
    test('suggests short rest when HP < 75% and has hit dice', () => {
      const char = { ...character, currentHP: 15, maxHP: 26, hitDice: { total: 3, current: 2, dieType: 'd10' } };
      const result = needsRest(char);

      expect(result.needsShortRest).toBe(true);
    });

    test('suggests long rest when HP < 50%', () => {
      const char = { ...character, currentHP: 10, maxHP: 26, hitDice: { total: 3, current: 3, dieType: 'd10' } };
      const result = needsRest(char);

      expect(result.needsLongRest).toBe(true);
    });

    test('suggests long rest when hit dice < 50%', () => {
      const char = { ...character, currentHP: 20, maxHP: 26, hitDice: { total: 4, current: 1, dieType: 'd10' } };
      const result = needsRest(char);

      expect(result.needsLongRest).toBe(true);
      expect(result.reason).toContain('hit dice');
    });

    test('no rest needed when HP and resources are good', () => {
      const char = { ...character, currentHP: 24, maxHP: 26, hitDice: { total: 3, current: 3, dieType: 'd10' } };
      const result = needsRest(char);

      expect(result.needsShortRest).toBe(false);
      expect(result.needsLongRest).toBe(false);
      expect(result.reason).toBe('No rest needed');
    });

    test('no short rest suggested if no hit dice available', () => {
      const char = { ...character, currentHP: 15, maxHP: 26, hitDice: { total: 3, current: 0, dieType: 'd10' } };
      const result = needsRest(char);

      expect(result.needsShortRest).toBe(false);  // Can't short rest without hit dice
      expect(result.needsLongRest).toBe(true);    // But needs long rest
    });
  });
});
