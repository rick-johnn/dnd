import { randomInt } from 'crypto';

export interface DiceRollResult {
  formula: string;
  rolls: number[];
  modifier: number;
  total: number;
  advantage?: boolean;
  disadvantage?: boolean;
  criticalSuccess?: boolean;
  criticalFailure?: boolean;
}

export interface DiceRollerOptions {
  seed?: number;          // If provided, use seeded deterministic mode
  random?: boolean;       // If true, use crypto.randomInt (default)
}

/**
 * Deterministic dice roller with support for:
 * - Standard notation: "1d20", "2d6+3", "1d8-1"
 * - Advantage/disadvantage
 * - Seeded mode for testing
 */
export class DiceRoller {
  private rng: () => number;
  private mode: 'deterministic' | 'random';

  constructor(options: DiceRollerOptions = {}) {
    if (options.seed !== undefined) {
      // Deterministic mode with LCG (Linear Congruential Generator)
      this.mode = 'deterministic';
      let seed = options.seed;
      this.rng = () => {
        // Parameters from Numerical Recipes
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };
    } else {
      // True random mode
      this.mode = 'random';
      this.rng = () => Math.random();
    }
  }

  /**
   * Roll a die with N sides
   */
  private rollDie(sides: number): number {
    if (this.mode === 'random' && typeof randomInt === 'function') {
      // Use crypto.randomInt for better randomness in production
      return randomInt(1, sides + 1);
    }
    return Math.floor(this.rng() * sides) + 1;
  }

  /**
   * Parse dice notation: "2d6+3" -> { count: 2, sides: 6, modifier: 3 }
   */
  private parseDiceNotation(formula: string): {
    count: number;
    sides: number;
    modifier: number;
  } {
    const match = formula.match(/^(\d+)?d(\d+)([+\-]\d+)?$/i);
    if (!match) {
      throw new Error(`Invalid dice formula: ${formula}`);
    }

    const count = match[1] ? parseInt(match[1], 10) : 1;
    const sides = parseInt(match[2], 10);
    const modifier = match[3] ? parseInt(match[3], 10) : 0;

    return { count, sides, modifier };
  }

  /**
   * Roll dice according to formula
   * Examples: "1d20", "2d6+3", "1d8-1"
   */
  roll(formula: string): DiceRollResult {
    const { count, sides, modifier } = this.parseDiceNotation(formula);
    const rolls: number[] = [];

    for (let i = 0; i < count; i++) {
      rolls.push(this.rollDie(sides));
    }

    const total = rolls.reduce((sum, roll) => sum + roll, 0) + modifier;

    const result: DiceRollResult = {
      formula,
      rolls,
      modifier,
      total
    };

    // Only set critical flags for d20 rolls
    if (count === 1 && sides === 20) {
      result.criticalSuccess = rolls[0] === 20;
      result.criticalFailure = rolls[0] === 1;
    }

    return result;
  }

  /**
   * Roll with advantage (take higher of 2d20)
   */
  rollWithAdvantage(formula: string = '1d20'): DiceRollResult {
    const { count, sides, modifier } = this.parseDiceNotation(formula);

    if (count !== 1) {
      throw new Error('Advantage only works with single die rolls');
    }

    const roll1 = this.rollDie(sides);
    const roll2 = this.rollDie(sides);
    const chosen = Math.max(roll1, roll2);

    return {
      formula,
      rolls: [roll1, roll2],
      modifier,
      total: chosen + modifier,
      advantage: true,
      criticalSuccess: sides === 20 && chosen === 20,
      criticalFailure: sides === 20 && chosen === 1
    };
  }

  /**
   * Roll with disadvantage (take lower of 2d20)
   */
  rollWithDisadvantage(formula: string = '1d20'): DiceRollResult {
    const { count, sides, modifier } = this.parseDiceNotation(formula);

    if (count !== 1) {
      throw new Error('Disadvantage only works with single die rolls');
    }

    const roll1 = this.rollDie(sides);
    const roll2 = this.rollDie(sides);
    const chosen = Math.min(roll1, roll2);

    return {
      formula,
      rolls: [roll1, roll2],
      modifier,
      total: chosen + modifier,
      disadvantage: true,
      criticalSuccess: sides === 20 && chosen === 20,
      criticalFailure: sides === 20 && chosen === 1
    };
  }

  /**
   * Roll with optional advantage/disadvantage
   */
  rollCheck(
    formula: string,
    advantage: boolean = false,
    disadvantage: boolean = false
  ): DiceRollResult {
    // Advantage and disadvantage cancel out
    if (advantage && disadvantage) {
      return this.roll(formula);
    }

    if (advantage) {
      return this.rollWithAdvantage(formula);
    }

    if (disadvantage) {
      return this.rollWithDisadvantage(formula);
    }

    return this.roll(formula);
  }
}

// Global roller instance (can be replaced for testing)
let globalRoller = new DiceRoller();

/**
 * Set the global dice roller (useful for testing)
 */
export function setGlobalRoller(roller: DiceRoller): void {
  globalRoller = roller;
}

/**
 * Get the current global dice roller
 */
export function getGlobalRoller(): DiceRoller {
  return globalRoller;
}

/**
 * Convenience function to roll using global roller
 */
export function roll(formula: string): DiceRollResult {
  return globalRoller.roll(formula);
}

/**
 * Convenience function to roll check with advantage/disadvantage
 */
export function rollCheck(
  formula: string,
  advantage: boolean = false,
  disadvantage: boolean = false
): DiceRollResult {
  return globalRoller.rollCheck(formula, advantage, disadvantage);
}
