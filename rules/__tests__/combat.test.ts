import {
  getAttackBonus,
  performAttack,
  rollDamage,
  applyDamage,
  healCharacter,
  grantTemporaryHP,
  isUnconscious,
  isDead,
  rollDeathSave
} from '../combat';
import { Character } from '../../models/Character';
import { Weapon } from '../../models/Equipment';
import { DiceRoller, setGlobalRoller } from '../dice';

describe('Combat', () => {
  const longsword: Weapon = {
    id: 'longsword',
    name: 'Longsword',
    damage: '1d8',
    damageType: 'slashing',
    properties: ['versatile'],
    proficiency: 'martial',
    weight: 3,
    cost: 15,
    versatileDamage: '1d10'
  };

  const rapier: Weapon = {
    id: 'rapier',
    name: 'Rapier',
    damage: '1d8',
    damageType: 'piercing',
    properties: ['finesse'],
    proficiency: 'martial',
    weight: 2,
    cost: 25
  };

  const longbow: Weapon = {
    id: 'longbow',
    name: 'Longbow',
    damage: '1d8',
    damageType: 'piercing',
    properties: ['ammunition', 'two-handed'],
    proficiency: 'martial',
    range: { normal: 150, long: 600 },
    weight: 2,
    cost: 50
  };

  const fighter: Character = {
    id: 'fighter1',
    name: 'Test Fighter',
    class: 'Fighter',
    level: 1,
    abilityScores: {
      STR: 16,  // +3
      DEX: 14,  // +2
      CON: 15,  // +2
      INT: 10,  // +0
      WIS: 12,  // +1
      CHA: 8    // -1
    },
    proficiencyBonus: 2,
    savingThrowProficiencies: ['STR', 'CON'],
    skillProficiencies: ['Athletics'],
    maxHP: 13,
    currentHP: 13,
    temporaryHP: 0,
    armorClass: 18,
    speed: 30,
    hitDice: { total: 1, current: 1, dieType: 'd10' },
    inventory: [],
    currency: { cp: 0, sp: 0, gp: 10, pp: 0 }
  };

  describe('getAttackBonus', () => {
    test('uses STR for melee weapons', () => {
      const bonus = getAttackBonus(fighter, longsword);
      expect(bonus).toBe(5);  // +3 STR + 2 prof
    });

    test('uses DEX for ranged weapons', () => {
      const bonus = getAttackBonus(fighter, longbow);
      expect(bonus).toBe(4);  // +2 DEX + 2 prof
    });

    test('uses higher of STR/DEX for finesse weapons', () => {
      const bonus = getAttackBonus(fighter, rapier);
      expect(bonus).toBe(5);  // +3 STR (higher) + 2 prof
    });

    test('uses DEX for finesse if higher', () => {
      const dexFighter = {
        ...fighter,
        abilityScores: { ...fighter.abilityScores, STR: 12, DEX: 16 }
      };
      const bonus = getAttackBonus(dexFighter, rapier);
      expect(bonus).toBe(5);  // +3 DEX (higher) + 2 prof
    });
  });

  describe('performAttack', () => {
    beforeEach(() => {
      setGlobalRoller(new DiceRoller({ seed: 42 }));
    });

    test('hits when roll + bonus >= AC', () => {
      setGlobalRoller(new DiceRoller({ seed: 100 }));

      // Keep trying until we get a hit
      for (let i = 0; i < 100; i++) {
        const result = performAttack(fighter, longsword, 15);
        if (result.roll.total >= 15) {
          expect(result.hit).toBe(true);
          expect(result.damageRoll).toBeDefined();
          expect(result.totalDamage).toBeGreaterThan(0);
          return;
        }
      }
    });

    test('misses when roll + bonus < AC', () => {
      setGlobalRoller(new DiceRoller({ seed: 100 }));

      // Keep trying until we get a miss
      for (let i = 0; i < 100; i++) {
        const result = performAttack(fighter, longsword, 25);
        if (result.roll.total < 25) {
          expect(result.hit).toBe(false);
          expect(result.damageRoll).toBeUndefined();
          expect(result.totalDamage).toBeUndefined();
          return;
        }
      }
    });

    test('natural 20 always hits and is critical', () => {
      setGlobalRoller(new DiceRoller({ seed: 42 }));

      // Roll until we get a natural 20
      for (let i = 0; i < 1000; i++) {
        const result = performAttack(fighter, longsword, 30);
        if (result.roll.criticalSuccess) {
          expect(result.hit).toBe(true);
          expect(result.critical).toBe(true);
          return;
        }
      }
    });

    test('natural 1 always misses', () => {
      setGlobalRoller(new DiceRoller({ seed: 42 }));

      // Roll until we get a natural 1
      for (let i = 0; i < 1000; i++) {
        const result = performAttack(fighter, longsword, 5);
        if (result.roll.criticalFailure) {
          expect(result.hit).toBe(false);
          return;
        }
      }
    });

    test('handles advantage', () => {
      const result = performAttack(fighter, longsword, 15, true, false);
      expect(result.roll.advantage).toBe(true);
      expect(result.roll.rolls.length).toBe(2);
    });

    test('handles disadvantage', () => {
      const result = performAttack(fighter, longsword, 15, false, true);
      expect(result.roll.disadvantage).toBe(true);
      expect(result.roll.rolls.length).toBe(2);
    });
  });

  describe('rollDamage', () => {
    beforeEach(() => {
      setGlobalRoller(new DiceRoller({ seed: 42 }));
    });

    test('includes ability modifier for melee weapons', () => {
      const damage = rollDamage(fighter, longsword, false);

      expect(damage.modifier).toBe(3);  // STR +3
      expect(damage.total).toBeGreaterThanOrEqual(4);  // 1+3 minimum
      expect(damage.total).toBeLessThanOrEqual(11);    // 8+3 maximum
    });

    test('includes DEX modifier for ranged weapons', () => {
      const damage = rollDamage(fighter, longbow, false);

      expect(damage.modifier).toBe(2);  // DEX +2
      expect(damage.total).toBeGreaterThanOrEqual(3);  // 1+2 minimum
      expect(damage.total).toBeLessThanOrEqual(10);    // 8+2 maximum
    });

    test('doubles dice on critical hit', () => {
      const damage = rollDamage(fighter, longsword, true);

      // Critical: 2d8+3 instead of 1d8+3
      expect(damage.modifier).toBe(3);
      expect(damage.rolls.length).toBe(2);
      expect(damage.total).toBeGreaterThanOrEqual(5);  // 2+3 minimum
      expect(damage.total).toBeLessThanOrEqual(19);    // 16+3 maximum
    });

    test('does not double modifier on critical', () => {
      const damage = rollDamage(fighter, longsword, true);

      // Modifier should still be +3, not +6
      expect(damage.modifier).toBe(3);
    });
  });

  describe('applyDamage', () => {
    test('reduces HP by damage amount', () => {
      const char = { ...fighter, currentHP: 13 };
      const result = applyDamage(char, 5);

      expect(char.currentHP).toBe(8);
      expect(result.newHP).toBe(8);
      expect(result.actualDamage).toBe(5);
      expect(result.temporaryHPAbsorbed).toBe(0);
    });

    test('does not reduce HP below 0', () => {
      const char = { ...fighter, currentHP: 5 };
      const result = applyDamage(char, 10);

      expect(char.currentHP).toBe(0);
      expect(result.newHP).toBe(0);
    });

    test('temporary HP absorbs damage first', () => {
      const char = { ...fighter, currentHP: 13, temporaryHP: 5 };
      const result = applyDamage(char, 3);

      expect(char.currentHP).toBe(13);  // Real HP unchanged
      expect(char.temporaryHP).toBe(2);  // Temp HP reduced
      expect(result.temporaryHPAbsorbed).toBe(3);
      expect(result.actualDamage).toBe(0);
    });

    test('overflow damage affects real HP after temp HP depleted', () => {
      const char = { ...fighter, currentHP: 13, temporaryHP: 5 };
      const result = applyDamage(char, 8);

      expect(char.currentHP).toBe(10);  // 13 - 3 (overflow)
      expect(char.temporaryHP).toBe(0);  // All temp HP gone
      expect(result.temporaryHPAbsorbed).toBe(5);
      expect(result.actualDamage).toBe(3);
    });
  });

  describe('healCharacter', () => {
    test('restores HP', () => {
      const char = { ...fighter, currentHP: 5 };
      healCharacter(char, 4);

      expect(char.currentHP).toBe(9);
    });

    test('cannot exceed max HP', () => {
      const char = { ...fighter, currentHP: 10, maxHP: 13 };
      healCharacter(char, 10);

      expect(char.currentHP).toBe(13);  // Capped at max
    });
  });

  describe('grantTemporaryHP', () => {
    test('grants temporary HP', () => {
      const char = { ...fighter, temporaryHP: 0 };
      grantTemporaryHP(char, 5);

      expect(char.temporaryHP).toBe(5);
    });

    test('does not stack - takes higher value', () => {
      const char = { ...fighter, temporaryHP: 5 };
      grantTemporaryHP(char, 3);

      expect(char.temporaryHP).toBe(5);  // Keeps higher value
    });

    test('replaces lower value with higher value', () => {
      const char = { ...fighter, temporaryHP: 3 };
      grantTemporaryHP(char, 7);

      expect(char.temporaryHP).toBe(7);  // Takes new higher value
    });
  });

  describe('isUnconscious', () => {
    test('returns true when HP is 0', () => {
      const char = { ...fighter, currentHP: 0 };
      expect(isUnconscious(char)).toBe(true);
    });

    test('returns false when HP > 0', () => {
      const char = { ...fighter, currentHP: 1 };
      expect(isUnconscious(char)).toBe(false);
    });
  });

  describe('Death Saves (Phase 2)', () => {
    test('initializes death saves when rolling', () => {
      const char = { ...fighter, currentHP: 0, deathSaves: undefined };
      setGlobalRoller(new DiceRoller({ seed: 42 }));

      rollDeathSave(char);

      expect(char.deathSaves).toBeDefined();
    });

    test('success on roll >= 10', () => {
      const char = { ...fighter, currentHP: 0, deathSaves: { successes: 0, failures: 0 } };
      setGlobalRoller(new DiceRoller({ seed: 42 }));

      // Find a success
      for (let i = 0; i < 100; i++) {
        const result = rollDeathSave(char);
        if (result.roll.total >= 10 && !result.roll.criticalSuccess) {
          expect(result.success).toBe(true);
          expect(char.deathSaves!.successes).toBeGreaterThan(0);
          return;
        }
        // Reset for next attempt
        char.deathSaves = { successes: 0, failures: 0 };
      }
    });

    test('failure on roll < 10', () => {
      const char = { ...fighter, currentHP: 0, deathSaves: { successes: 0, failures: 0 } };
      setGlobalRoller(new DiceRoller({ seed: 42 }));

      // Find a failure
      for (let i = 0; i < 100; i++) {
        const result = rollDeathSave(char);
        if (result.roll.total < 10 && !result.roll.criticalFailure) {
          expect(result.success).toBe(false);
          expect(char.deathSaves!.failures).toBeGreaterThan(0);
          return;
        }
        // Reset for next attempt
        char.deathSaves = { successes: 0, failures: 0 };
      }
    });

    test('3 successes stabilizes character', () => {
      const char = { ...fighter, currentHP: 0, deathSaves: { successes: 2, failures: 0 } };
      setGlobalRoller(new DiceRoller({ seed: 100 }));

      // Force a success
      for (let i = 0; i < 100; i++) {
        const result = rollDeathSave(char);
        if (result.success && !result.revived) {
          if (char.deathSaves!.successes >= 3) {
            expect(result.stabilized).toBe(true);
            return;
          }
        }
        // Reset and try again
        char.deathSaves = { successes: 2, failures: 0 };
      }
    });

    test('3 failures kills character', () => {
      const char = { ...fighter, currentHP: 0, deathSaves: { successes: 0, failures: 2 } };
      setGlobalRoller(new DiceRoller({ seed: 100 }));

      // Force a failure
      for (let i = 0; i < 100; i++) {
        const result = rollDeathSave(char);
        if (!result.success) {
          if (char.deathSaves!.failures >= 3) {
            expect(result.died).toBe(true);
            expect(isDead(char)).toBe(true);
            return;
          }
        }
        // Reset and try again
        char.deathSaves = { successes: 0, failures: 2 };
      }
    });

    test('natural 20 restores 1 HP', () => {
      const char = { ...fighter, currentHP: 0, deathSaves: { successes: 1, failures: 1 } };
      setGlobalRoller(new DiceRoller({ seed: 100 }));

      // Find a natural 20
      for (let i = 0; i < 1000; i++) {
        const result = rollDeathSave(char);
        if (result.roll.criticalSuccess) {
          expect(result.revived).toBe(true);
          expect(char.currentHP).toBe(1);
          expect(char.deathSaves).toEqual({ successes: 0, failures: 0 });
          return;
        }
        // Reset
        char.currentHP = 0;
        char.deathSaves = { successes: 1, failures: 1 };
      }
    });

    test('natural 1 counts as 2 failures', () => {
      const char = { ...fighter, currentHP: 0, deathSaves: { successes: 0, failures: 0 } };
      setGlobalRoller(new DiceRoller({ seed: 100 }));

      // Find a natural 1
      for (let i = 0; i < 1000; i++) {
        const result = rollDeathSave(char);
        if (result.roll.criticalFailure) {
          expect(char.deathSaves!.failures).toBe(2);
          return;
        }
        // Reset
        char.deathSaves = { successes: 0, failures: 0 };
      }
    });
  });
});
