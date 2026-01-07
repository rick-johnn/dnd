import { Character, AbilityType } from '../models/Character';
import { Weapon, Item } from '../models/Equipment';
import { DiceRollResult, rollCheck, roll } from './dice';
import { getAbilityModifier } from './abilities';

export interface AttackResult {
  roll: DiceRollResult;
  attackBonus: number;
  targetAC: number;
  hit: boolean;
  critical: boolean;
  damageRoll?: DiceRollResult;
  totalDamage?: number;
}

export interface DamageResult {
  roll: DiceRollResult;
  totalDamage: number;
  temporaryHPAbsorbed: number;
  actualDamage: number;
  newHP: number;
  newTemporaryHP: number;
}

/**
 * Calculate attack bonus for a weapon
 * Attack Bonus = Ability Modifier + Proficiency Bonus (if proficient)
 */
export function getAttackBonus(
  character: Character,
  weapon: Weapon
): number {
  // Determine which ability modifier to use
  let abilityMod: number;

  if (weapon.properties.includes('finesse')) {
    // Finesse weapons can use DEX or STR (use higher)
    const strMod = getAbilityModifier(character.abilityScores.STR);
    const dexMod = getAbilityModifier(character.abilityScores.DEX);
    abilityMod = Math.max(strMod, dexMod);
  } else if (weapon.range) {
    // Ranged weapons use DEX
    abilityMod = getAbilityModifier(character.abilityScores.DEX);
  } else {
    // Melee weapons use STR
    abilityMod = getAbilityModifier(character.abilityScores.STR);
  }

  // For simplicity in Phase 1, assume all characters are proficient with their equipped weapons
  // TODO Phase 2: Check weapon proficiencies properly
  const profBonus = character.proficiencyBonus;

  return abilityMod + profBonus;
}

/**
 * Perform an attack roll
 */
export function performAttack(
  attacker: Character,
  weapon: Weapon,
  targetAC: number,
  advantage: boolean = false,
  disadvantage: boolean = false
): AttackResult {
  const attackBonus = getAttackBonus(attacker, weapon);
  const formula = `1d20${attackBonus >= 0 ? '+' : ''}${attackBonus}`;

  const attackRoll = rollCheck(formula, advantage, disadvantage);

  // Natural 20 is always a hit and critical
  const critical = attackRoll.criticalSuccess || false;

  // Natural 1 is always a miss
  const miss = attackRoll.criticalFailure || false;

  const hit = miss ? false : (critical ? true : attackRoll.total >= targetAC);

  let damageRoll: DiceRollResult | undefined;
  let totalDamage: number | undefined;

  if (hit) {
    damageRoll = rollDamage(attacker, weapon, critical);
    totalDamage = damageRoll.total;
  }

  return {
    roll: attackRoll,
    attackBonus,
    targetAC,
    hit,
    critical,
    damageRoll,
    totalDamage
  };
}

/**
 * Roll damage for a weapon
 */
export function rollDamage(
  character: Character,
  weapon: Weapon,
  critical: boolean = false
): DiceRollResult {
  // Determine which ability modifier to use (same logic as attack)
  let abilityMod: number;

  if (weapon.properties.includes('finesse')) {
    const strMod = getAbilityModifier(character.abilityScores.STR);
    const dexMod = getAbilityModifier(character.abilityScores.DEX);
    abilityMod = Math.max(strMod, dexMod);
  } else if (weapon.range) {
    abilityMod = getAbilityModifier(character.abilityScores.DEX);
  } else {
    abilityMod = getAbilityModifier(character.abilityScores.STR);
  }

  // Parse the damage dice (e.g., "1d8")
  const damageDice = weapon.damage;

  if (critical) {
    // Critical hit: double the dice (not the modifier)
    // e.g., 1d8+3 becomes 2d8+3
    const match = damageDice.match(/^(\d+)d(\d+)$/);
    if (!match) {
      throw new Error(`Invalid damage dice: ${damageDice}`);
    }

    const count = parseInt(match[1], 10);
    const sides = match[2];
    const critDice = `${count * 2}d${sides}`;

    const damageRoll = roll(critDice);

    return {
      ...damageRoll,
      modifier: abilityMod,
      total: damageRoll.total + abilityMod,
      formula: `${critDice}${abilityMod >= 0 ? '+' : ''}${abilityMod}`
    };
  } else {
    // Normal damage
    const formula = `${damageDice}${abilityMod >= 0 ? '+' : ''}${abilityMod}`;
    return roll(formula);
  }
}

/**
 * Apply damage to a character
 * Handles temporary HP absorption
 */
export function applyDamage(
  character: Character,
  damage: number
): DamageResult {
  const originalHP = character.currentHP;
  const originalTempHP = character.temporaryHP;

  // Temporary HP absorbs damage first
  let temporaryHPAbsorbed = 0;
  let remainingDamage = damage;

  if (character.temporaryHP > 0) {
    if (character.temporaryHP >= damage) {
      // Temp HP absorbs all damage
      temporaryHPAbsorbed = damage;
      character.temporaryHP -= damage;
      remainingDamage = 0;
    } else {
      // Temp HP absorbs some damage
      temporaryHPAbsorbed = character.temporaryHP;
      remainingDamage = damage - character.temporaryHP;
      character.temporaryHP = 0;
    }
  }

  // Apply remaining damage to real HP
  const actualDamage = remainingDamage;
  character.currentHP = Math.max(0, character.currentHP - actualDamage);

  return {
    roll: {
      formula: `${damage}`,
      rolls: [damage],
      modifier: 0,
      total: damage
    },
    totalDamage: damage,
    temporaryHPAbsorbed,
    actualDamage,
    newHP: character.currentHP,
    newTemporaryHP: character.temporaryHP
  };
}

/**
 * Heal a character
 * Cannot exceed max HP
 */
export function healCharacter(character: Character, amount: number): void {
  character.currentHP = Math.min(character.maxHP, character.currentHP + amount);
}

/**
 * Grant temporary HP
 * Does not stack - take the higher value
 */
export function grantTemporaryHP(character: Character, amount: number): void {
  character.temporaryHP = Math.max(character.temporaryHP, amount);
}

/**
 * Check if character is unconscious (at 0 HP)
 */
export function isUnconscious(character: Character): boolean {
  return character.currentHP === 0;
}

/**
 * Check if character is dead (Phase 2: after 3 failed death saves)
 * Phase 1: just check if at 0 HP
 */
export function isDead(character: Character): boolean {
  if (!character.deathSaves) {
    return false;  // Phase 1: no death saves yet
  }

  return character.deathSaves.failures >= 3;
}

/**
 * Check if character is stable (Phase 2)
 */
export function isStable(character: Character): boolean {
  if (!character.deathSaves) {
    return true;  // Phase 1: no death saves
  }

  return character.deathSaves.successes >= 3;
}

/**
 * Roll death save (Phase 2)
 * DC 10: success if >= 10, failure if < 10
 * Natural 20: regain 1 HP
 * Natural 1: 2 failures
 */
export function rollDeathSave(character: Character): {
  roll: DiceRollResult;
  success: boolean;
  stabilized: boolean;
  revived: boolean;
  died: boolean;
} {
  if (!character.deathSaves) {
    character.deathSaves = { successes: 0, failures: 0 };
  }

  const deathRoll = roll('1d20');
  const success = deathRoll.total >= 10;

  let stabilized = false;
  let revived = false;
  let died = false;

  if (deathRoll.criticalSuccess) {
    // Natural 20: regain 1 HP
    character.currentHP = 1;
    character.deathSaves = { successes: 0, failures: 0 };
    revived = true;
  } else if (deathRoll.criticalFailure) {
    // Natural 1: 2 failures
    character.deathSaves.failures += 2;
    if (character.deathSaves.failures >= 3) {
      died = true;
    }
  } else if (success) {
    character.deathSaves.successes++;
    if (character.deathSaves.successes >= 3) {
      stabilized = true;
    }
  } else {
    character.deathSaves.failures++;
    if (character.deathSaves.failures >= 3) {
      died = true;
    }
  }

  return {
    roll: deathRoll,
    success,
    stabilized,
    revived,
    died
  };
}
