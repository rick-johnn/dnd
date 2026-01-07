import { DiceRoller } from './dice';
import { AbilityScores, AbilityType } from '../models/Character';

export interface AbilityRollResult {
  rolls: number[];      // All 4 dice
  dropped: number;      // Which die was dropped
  total: number;        // Sum of best 3
}

export interface AbilityScoreRolls {
  rolls: AbilityRollResult[];
  totals: number[];
  totalModifier: number;  // Sum of all modifiers
  isValid: boolean;       // Meets minimum standards
}

/**
 * Roll 4d6, drop the lowest die
 * This is the standard D&D ability score rolling method
 */
export function roll4d6DropLowest(roller?: DiceRoller): AbilityRollResult {
  const r = roller || new DiceRoller();

  const rolls: number[] = [];
  for (let i = 0; i < 4; i++) {
    const result = r.roll('1d6');
    rolls.push(result.total);
  }

  // Find the lowest roll
  const lowest = Math.min(...rolls);
  const lowestIndex = rolls.indexOf(lowest);

  // Sum the best 3 (all except the lowest)
  const total = rolls.reduce((sum, roll, idx) => {
    return idx === lowestIndex ? sum : sum + roll;
  }, 0);

  return {
    rolls,
    dropped: lowest,
    total
  };
}

/**
 * Roll a complete set of 6 ability scores using 4d6 drop lowest
 */
export function rollAbilityScores(roller?: DiceRoller): AbilityScoreRolls {
  const r = roller || new DiceRoller();

  const rolls: AbilityRollResult[] = [];
  const totals: number[] = [];

  for (let i = 0; i < 6; i++) {
    const result = roll4d6DropLowest(r);
    rolls.push(result);
    totals.push(result.total);
  }

  // Calculate total modifier
  const totalModifier = totals.reduce((sum, score) => {
    const mod = Math.floor((score - 10) / 2);
    return sum + mod;
  }, 0);

  // Validation: At least one score >= 15 OR total modifier >= 1
  // This prevents catastrophically bad rolls
  const hasHighScore = totals.some(score => score >= 15);
  const hasDecentMods = totalModifier >= 1;
  const isValid = hasHighScore || hasDecentMods;

  return {
    rolls,
    totals,
    totalModifier,
    isValid
  };
}

/**
 * Assign rolled scores to ability scores
 * Takes an array of 6 scores and assigns them in order: STR, DEX, CON, INT, WIS, CHA
 */
export function assignAbilityScores(scores: number[]): AbilityScores {
  if (scores.length !== 6) {
    throw new Error('Must provide exactly 6 ability scores');
  }

  // Validate each score is in valid range (3-18 for rolled stats)
  scores.forEach(score => {
    if (score < 3 || score > 18) {
      throw new Error(`Invalid ability score: ${score}. Must be between 3 and 18.`);
    }
  });

  return {
    STR: scores[0],
    DEX: scores[1],
    CON: scores[2],
    INT: scores[3],
    WIS: scores[4],
    CHA: scores[5]
  };
}

/**
 * Assign rolled scores to specific abilities (player choice)
 */
export function assignScoresToAbilities(
  scores: number[],
  assignment: AbilityType[]
): AbilityScores {
  if (scores.length !== 6 || assignment.length !== 6) {
    throw new Error('Must provide exactly 6 scores and 6 ability assignments');
  }

  // Check for duplicates in assignment
  const unique = new Set(assignment);
  if (unique.size !== 6) {
    throw new Error('Each ability must be assigned exactly once');
  }

  const result: Partial<AbilityScores> = {};

  assignment.forEach((ability, index) => {
    result[ability] = scores[index];
  });

  return result as AbilityScores;
}

/**
 * Get the standard array (for comparison or fallback)
 */
export function getStandardArray(): number[] {
  return [15, 14, 13, 12, 10, 8];
}

/**
 * Calculate point buy cost (optional advanced method)
 * Points available: 27
 * Costs: 8=0, 9=1, 10=2, 11=3, 12=4, 13=5, 14=7, 15=9
 */
export function calculatePointBuyCost(scores: AbilityScores): number {
  const costTable: Record<number, number> = {
    8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9
  };

  const abilities: number[] = [
    scores.STR, scores.DEX, scores.CON,
    scores.INT, scores.WIS, scores.CHA
  ];

  return abilities.reduce((total, score) => {
    if (score < 8 || score > 15) {
      throw new Error(`Point buy scores must be between 8 and 15. Got: ${score}`);
    }
    return total + costTable[score];
  }, 0);
}

/**
 * Validate point buy scores
 */
export function isValidPointBuy(scores: AbilityScores): boolean {
  try {
    const cost = calculatePointBuyCost(scores);
    return cost === 27;
  } catch {
    return false;
  }
}
