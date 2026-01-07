import { Character } from '../models/Character';
import { roll } from './dice';
import { getAbilityModifier } from './abilities';

export interface ShortRestResult {
  hitDiceSpent: number;
  hitDiceRolls: number[];
  hpRestored: number;
  newHP: number;
  newHitDiceCurrent: number;
}

export interface LongRestResult {
  hpRestored: number;
  newHP: number;
  hitDiceRestored: number;
  newHitDiceCurrent: number;
}

/**
 * Perform a short rest (1 hour)
 * - Can spend hit dice to recover HP
 * - Each hit die rolled adds CON modifier to HP restored
 * - Minimum 1 HP per hit die (even with negative CON)
 */
export function shortRest(
  character: Character,
  hitDiceToSpend: number = 0
): ShortRestResult {
  if (hitDiceToSpend < 0) {
    throw new Error('Cannot spend negative hit dice');
  }

  if (hitDiceToSpend > character.hitDice.current) {
    throw new Error(
      `Cannot spend ${hitDiceToSpend} hit dice (only ${character.hitDice.current} available)`
    );
  }

  const conMod = getAbilityModifier(character.abilityScores.CON);
  const rolls: number[] = [];
  let totalRestored = 0;

  for (let i = 0; i < hitDiceToSpend; i++) {
    const dieRoll = roll(character.hitDice.dieType);
    rolls.push(dieRoll.total);

    // Each hit die restores: roll + CON mod (minimum 1)
    const restored = Math.max(1, dieRoll.total + conMod);
    totalRestored += restored;
  }

  // Apply HP restoration (cannot exceed max HP)
  const originalHP = character.currentHP;
  character.currentHP = Math.min(character.maxHP, character.currentHP + totalRestored);
  const actualRestored = character.currentHP - originalHP;

  // Spend hit dice
  character.hitDice.current -= hitDiceToSpend;

  return {
    hitDiceSpent: hitDiceToSpend,
    hitDiceRolls: rolls,
    hpRestored: actualRestored,
    newHP: character.currentHP,
    newHitDiceCurrent: character.hitDice.current
  };
}

/**
 * Perform a long rest (8 hours)
 * - Restore all HP
 * - Restore hit dice (half of total, minimum 1)
 * - Reset daily abilities (future: spell slots, class features, etc.)
 */
export function longRest(character: Character): LongRestResult {
  const originalHP = character.currentHP;

  // Restore all HP
  character.currentHP = character.maxHP;
  const hpRestored = character.maxHP - originalHP;

  // Restore hit dice: half of total (rounded down), minimum 1
  const hitDiceToRestore = Math.max(1, Math.floor(character.hitDice.total / 2));
  const actualRestored = Math.min(
    hitDiceToRestore,
    character.hitDice.total - character.hitDice.current
  );

  character.hitDice.current += actualRestored;

  // Reset temp HP (per RAW, temp HP goes away after a long rest)
  character.temporaryHP = 0;

  // TODO Phase 2: Reset spell slots, class features, etc.

  return {
    hpRestored,
    newHP: character.currentHP,
    hitDiceRestored: actualRestored,
    newHitDiceCurrent: character.hitDice.current
  };
}

/**
 * Check if character needs a rest (low HP or resources)
 */
export function needsRest(character: Character): {
  needsShortRest: boolean;
  needsLongRest: boolean;
  reason: string;
} {
  const hpPercent = (character.currentHP / character.maxHP) * 100;
  const hitDicePercent = (character.hitDice.current / character.hitDice.total) * 100;

  const needsShortRest = hpPercent < 75 && character.hitDice.current > 0;
  const needsLongRest = hpPercent < 50 || hitDicePercent < 50;

  let reason = '';
  if (needsLongRest) {
    if (hpPercent < 50) {
      reason = 'Low HP (needs long rest)';
    } else if (hitDicePercent < 50) {
      reason = 'Low hit dice (needs long rest)';
    }
  } else if (needsShortRest) {
    reason = 'Low HP (can short rest)';
  } else {
    reason = 'No rest needed';
  }

  return {
    needsShortRest,
    needsLongRest,
    reason
  };
}
