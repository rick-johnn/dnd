import { Character, AbilityType, Skill, SKILL_TO_ABILITY, AbilityScores } from '../models/Character';
import { DiceRollResult, rollCheck } from './dice';

/**
 * Calculate ability modifier from score
 * Formula: (score - 10) / 2, rounded down
 */
export function getAbilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

/**
 * Get all ability modifiers for a character
 */
export function getAbilityModifiers(scores: AbilityScores): Record<AbilityType, number> {
  return {
    STR: getAbilityModifier(scores.STR),
    DEX: getAbilityModifier(scores.DEX),
    CON: getAbilityModifier(scores.CON),
    INT: getAbilityModifier(scores.INT),
    WIS: getAbilityModifier(scores.WIS),
    CHA: getAbilityModifier(scores.CHA)
  };
}

/**
 * Calculate proficiency bonus by character level
 * Per PHB p15: +2 (levels 1-4), +3 (5-8), +4 (9-12), +5 (13-16), +6 (17-20)
 */
export function getProficiencyBonus(level: number): number {
  return Math.floor((level - 1) / 4) + 2;
}

/**
 * Check if character is proficient in a saving throw
 */
export function hasSavingThrowProficiency(
  character: Character,
  ability: AbilityType
): boolean {
  return character.savingThrowProficiencies.includes(ability);
}

/**
 * Check if character is proficient in a skill
 */
export function hasSkillProficiency(character: Character, skill: Skill): boolean {
  return character.skillProficiencies.includes(skill);
}

/**
 * Calculate saving throw modifier
 */
export function getSavingThrowModifier(
  character: Character,
  ability: AbilityType
): number {
  const abilityMod = getAbilityModifier(character.abilityScores[ability]);
  const profBonus = hasSavingThrowProficiency(character, ability)
    ? character.proficiencyBonus
    : 0;

  return abilityMod + profBonus;
}

/**
 * Calculate skill modifier
 */
export function getSkillModifier(character: Character, skill: Skill): number {
  const ability = SKILL_TO_ABILITY[skill];
  const abilityMod = getAbilityModifier(character.abilityScores[ability]);
  const profBonus = hasSkillProficiency(character, skill)
    ? character.proficiencyBonus
    : 0;

  return abilityMod + profBonus;
}

/**
 * Perform an ability check
 */
export interface AbilityCheckResult {
  roll: DiceRollResult;
  totalModifier: number;
  success: boolean;
  dc: number;
}

export function performAbilityCheck(
  character: Character,
  ability: AbilityType,
  dc: number,
  advantage: boolean = false,
  disadvantage: boolean = false
): AbilityCheckResult {
  const abilityMod = getAbilityModifier(character.abilityScores[ability]);
  const formula = `1d20${abilityMod >= 0 ? '+' : ''}${abilityMod}`;

  const roll = rollCheck(formula, advantage, disadvantage);

  return {
    roll,
    totalModifier: abilityMod,
    success: roll.total >= dc,
    dc
  };
}

/**
 * Perform a skill check
 */
export function performSkillCheck(
  character: Character,
  skill: Skill,
  dc: number,
  advantage: boolean = false,
  disadvantage: boolean = false
): AbilityCheckResult {
  const skillMod = getSkillModifier(character, skill);
  const formula = `1d20${skillMod >= 0 ? '+' : ''}${skillMod}`;

  const roll = rollCheck(formula, advantage, disadvantage);

  return {
    roll,
    totalModifier: skillMod,
    success: roll.total >= dc,
    dc
  };
}

/**
 * Perform a saving throw
 */
export function performSavingThrow(
  character: Character,
  ability: AbilityType,
  dc: number,
  advantage: boolean = false,
  disadvantage: boolean = false
): AbilityCheckResult {
  const saveMod = getSavingThrowModifier(character, ability);
  const formula = `1d20${saveMod >= 0 ? '+' : ''}${saveMod}`;

  const roll = rollCheck(formula, advantage, disadvantage);

  return {
    roll,
    totalModifier: saveMod,
    success: roll.total >= dc,
    dc
  };
}

/**
 * Get passive skill score (10 + skill modifier)
 * Used for passive Perception, Investigation, etc.
 */
export function getPassiveSkill(character: Character, skill: Skill): number {
  return 10 + getSkillModifier(character, skill);
}
