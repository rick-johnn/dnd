import {
  getAbilityModifier,
  getAbilityModifiers,
  getProficiencyBonus,
  getSavingThrowModifier,
  getSkillModifier,
  performAbilityCheck,
  performSkillCheck,
  performSavingThrow,
  getPassiveSkill
} from '../abilities';
import { Character, AbilityScores } from '../../models/Character';
import { DiceRoller, setGlobalRoller } from '../dice';

describe('Abilities', () => {
  describe('getAbilityModifier', () => {
    test('calculates modifiers correctly', () => {
      expect(getAbilityModifier(1)).toBe(-5);
      expect(getAbilityModifier(8)).toBe(-1);
      expect(getAbilityModifier(9)).toBe(-1);
      expect(getAbilityModifier(10)).toBe(0);
      expect(getAbilityModifier(11)).toBe(0);
      expect(getAbilityModifier(12)).toBe(1);
      expect(getAbilityModifier(14)).toBe(2);
      expect(getAbilityModifier(16)).toBe(3);
      expect(getAbilityModifier(18)).toBe(4);
      expect(getAbilityModifier(20)).toBe(5);
    });

    test('always rounds down', () => {
      expect(getAbilityModifier(13)).toBe(1);  // (13-10)/2 = 1.5 -> 1
      expect(getAbilityModifier(15)).toBe(2);  // (15-10)/2 = 2.5 -> 2
    });
  });

  describe('getAbilityModifiers', () => {
    test('returns all modifiers for character', () => {
      const scores: AbilityScores = {
        STR: 16,
        DEX: 14,
        CON: 15,
        INT: 10,
        WIS: 12,
        CHA: 8
      };

      const mods = getAbilityModifiers(scores);

      expect(mods).toEqual({
        STR: 3,
        DEX: 2,
        CON: 2,
        INT: 0,
        WIS: 1,
        CHA: -1
      });
    });
  });

  describe('getProficiencyBonus', () => {
    test('increases at correct levels', () => {
      expect(getProficiencyBonus(1)).toBe(2);
      expect(getProficiencyBonus(2)).toBe(2);
      expect(getProficiencyBonus(3)).toBe(2);
      expect(getProficiencyBonus(4)).toBe(2);
      expect(getProficiencyBonus(5)).toBe(3);
      expect(getProficiencyBonus(8)).toBe(3);
      expect(getProficiencyBonus(9)).toBe(4);
      expect(getProficiencyBonus(12)).toBe(4);
      expect(getProficiencyBonus(13)).toBe(5);
      expect(getProficiencyBonus(16)).toBe(5);
      expect(getProficiencyBonus(17)).toBe(6);
      expect(getProficiencyBonus(20)).toBe(6);
    });
  });

  describe('getSavingThrowModifier', () => {
    const character: Character = {
      id: 'test',
      name: 'Test Fighter',
      class: 'Fighter',
      level: 3,
      abilityScores: {
        STR: 16,
        DEX: 14,
        CON: 15,
        INT: 10,
        WIS: 12,
        CHA: 8
      },
      proficiencyBonus: 2,
      savingThrowProficiencies: ['STR', 'CON'],
      skillProficiencies: ['Athletics'],
      maxHP: 26,
      currentHP: 26,
      temporaryHP: 0,
      armorClass: 18,
      speed: 30,
      hitDice: { total: 3, current: 3, dieType: 'd10' },
      inventory: [],
      currency: { cp: 0, sp: 0, gp: 10, pp: 0 }
    };

    test('includes proficiency bonus when proficient', () => {
      const strSave = getSavingThrowModifier(character, 'STR');
      expect(strSave).toBe(5);  // +3 (STR) + 2 (prof)

      const conSave = getSavingThrowModifier(character, 'CON');
      expect(conSave).toBe(4);  // +2 (CON) + 2 (prof)
    });

    test('excludes proficiency bonus when not proficient', () => {
      const dexSave = getSavingThrowModifier(character, 'DEX');
      expect(dexSave).toBe(2);  // +2 (DEX) only

      const intSave = getSavingThrowModifier(character, 'INT');
      expect(intSave).toBe(0);  // +0 (INT) only
    });
  });

  describe('getSkillModifier', () => {
    const character: Character = {
      id: 'test',
      name: 'Test Rogue',
      class: 'Rogue',
      level: 1,
      abilityScores: {
        STR: 10,
        DEX: 16,
        CON: 12,
        INT: 14,
        WIS: 13,
        CHA: 8
      },
      proficiencyBonus: 2,
      savingThrowProficiencies: ['DEX', 'INT'],
      skillProficiencies: ['Stealth', 'Perception', 'Investigation', 'Sleight of Hand'],
      maxHP: 9,
      currentHP: 9,
      temporaryHP: 0,
      armorClass: 14,
      speed: 30,
      hitDice: { total: 1, current: 1, dieType: 'd8' },
      inventory: [],
      currency: { cp: 0, sp: 0, gp: 25, pp: 0 }
    };

    test('includes proficiency bonus when proficient', () => {
      const stealth = getSkillModifier(character, 'Stealth');
      expect(stealth).toBe(5);  // +3 (DEX) + 2 (prof)

      const investigation = getSkillModifier(character, 'Investigation');
      expect(investigation).toBe(4);  // +2 (INT) + 2 (prof)
    });

    test('excludes proficiency bonus when not proficient', () => {
      const athletics = getSkillModifier(character, 'Athletics');
      expect(athletics).toBe(0);  // +0 (STR) only

      const arcana = getSkillModifier(character, 'Arcana');
      expect(arcana).toBe(2);  // +2 (INT) only
    });
  });

  describe('performAbilityCheck', () => {
    const character: Character = {
      id: 'test',
      name: 'Test',
      class: 'Fighter',
      level: 1,
      abilityScores: {
        STR: 16,
        DEX: 14,
        CON: 15,
        INT: 10,
        WIS: 12,
        CHA: 8
      },
      proficiencyBonus: 2,
      savingThrowProficiencies: ['STR', 'CON'],
      skillProficiencies: [],
      maxHP: 13,
      currentHP: 13,
      temporaryHP: 0,
      armorClass: 16,
      speed: 30,
      hitDice: { total: 1, current: 1, dieType: 'd10' },
      inventory: [],
      currency: { cp: 0, sp: 0, gp: 10, pp: 0 }
    };

    beforeEach(() => {
      setGlobalRoller(new DiceRoller({ seed: 42 }));
    });

    test('performs ability check with correct modifier', () => {
      const result = performAbilityCheck(character, 'STR', 15);

      expect(result.totalModifier).toBe(3);  // STR +3
      expect(result.roll.modifier).toBe(3);
      expect(result.dc).toBe(15);
    });

    test('succeeds when total >= DC', () => {
      setGlobalRoller(new DiceRoller({ seed: 12345 }));

      // Try multiple times to find a success
      for (let i = 0; i < 100; i++) {
        const result = performAbilityCheck(character, 'STR', 10);
        if (result.roll.total >= 10) {
          expect(result.success).toBe(true);
          return;
        }
      }
    });

    test('fails when total < DC', () => {
      setGlobalRoller(new DiceRoller({ seed: 12345 }));

      // Try multiple times to find a failure
      for (let i = 0; i < 100; i++) {
        const result = performAbilityCheck(character, 'STR', 25);
        if (result.roll.total < 25) {
          expect(result.success).toBe(false);
          return;
        }
      }
    });

    test('handles advantage', () => {
      const result = performAbilityCheck(character, 'STR', 15, true, false);

      expect(result.roll.advantage).toBe(true);
      expect(result.roll.rolls.length).toBe(2);
    });

    test('handles disadvantage', () => {
      const result = performAbilityCheck(character, 'STR', 15, false, true);

      expect(result.roll.disadvantage).toBe(true);
      expect(result.roll.rolls.length).toBe(2);
    });
  });

  describe('performSkillCheck', () => {
    const character: Character = {
      id: 'test',
      name: 'Test',
      class: 'Rogue',
      level: 1,
      abilityScores: {
        STR: 10,
        DEX: 16,
        CON: 12,
        INT: 14,
        WIS: 13,
        CHA: 8
      },
      proficiencyBonus: 2,
      savingThrowProficiencies: ['DEX', 'INT'],
      skillProficiencies: ['Stealth'],
      maxHP: 9,
      currentHP: 9,
      temporaryHP: 0,
      armorClass: 14,
      speed: 30,
      hitDice: { total: 1, current: 1, dieType: 'd8' },
      inventory: [],
      currency: { cp: 0, sp: 0, gp: 25, pp: 0 }
    };

    beforeEach(() => {
      setGlobalRoller(new DiceRoller({ seed: 42 }));
    });

    test('performs skill check with proficiency', () => {
      const result = performSkillCheck(character, 'Stealth', 15);

      expect(result.totalModifier).toBe(5);  // DEX +3 + prof +2
      expect(result.roll.modifier).toBe(5);
    });

    test('performs skill check without proficiency', () => {
      const result = performSkillCheck(character, 'Athletics', 15);

      expect(result.totalModifier).toBe(0);  // STR +0 only
      expect(result.roll.modifier).toBe(0);
    });
  });

  describe('performSavingThrow', () => {
    const character: Character = {
      id: 'test',
      name: 'Test',
      class: 'Fighter',
      level: 1,
      abilityScores: {
        STR: 16,
        DEX: 14,
        CON: 15,
        INT: 10,
        WIS: 12,
        CHA: 8
      },
      proficiencyBonus: 2,
      savingThrowProficiencies: ['STR', 'CON'],
      skillProficiencies: [],
      maxHP: 13,
      currentHP: 13,
      temporaryHP: 0,
      armorClass: 16,
      speed: 30,
      hitDice: { total: 1, current: 1, dieType: 'd10' },
      inventory: [],
      currency: { cp: 0, sp: 0, gp: 10, pp: 0 }
    };

    beforeEach(() => {
      setGlobalRoller(new DiceRoller({ seed: 42 }));
    });

    test('performs saving throw with proficiency', () => {
      const result = performSavingThrow(character, 'CON', 15);

      expect(result.totalModifier).toBe(4);  // CON +2 + prof +2
      expect(result.roll.modifier).toBe(4);
    });

    test('performs saving throw without proficiency', () => {
      const result = performSavingThrow(character, 'DEX', 15);

      expect(result.totalModifier).toBe(2);  // DEX +2 only
      expect(result.roll.modifier).toBe(2);
    });
  });

  describe('getPassiveSkill', () => {
    const character: Character = {
      id: 'test',
      name: 'Test',
      class: 'Rogue',
      level: 1,
      abilityScores: {
        STR: 10,
        DEX: 16,
        CON: 12,
        INT: 14,
        WIS: 13,
        CHA: 8
      },
      proficiencyBonus: 2,
      savingThrowProficiencies: ['DEX', 'INT'],
      skillProficiencies: ['Perception'],
      maxHP: 9,
      currentHP: 9,
      temporaryHP: 0,
      armorClass: 14,
      speed: 30,
      hitDice: { total: 1, current: 1, dieType: 'd8' },
      inventory: [],
      currency: { cp: 0, sp: 0, gp: 25, pp: 0 }
    };

    test('calculates passive skill with proficiency', () => {
      const passivePerception = getPassiveSkill(character, 'Perception');
      expect(passivePerception).toBe(13);  // 10 + WIS +1 + prof +2
    });

    test('calculates passive skill without proficiency', () => {
      const passiveInsight = getPassiveSkill(character, 'Insight');
      expect(passiveInsight).toBe(11);  // 10 + WIS +1
    });
  });
});
