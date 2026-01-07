export type EventType =
  | 'System'
  | 'Narration'
  | 'Roll'
  | 'Attack'
  | 'Damage'
  | 'Healing'
  | 'Rest'
  | 'LevelUp'
  | 'EquipmentChange'
  | 'ConditionApplied'
  | 'ConditionRemoved'
  | 'Death'
  | 'Initiative';

export interface GameEvent {
  id: string;
  timestamp: number;
  type: EventType;
  message: string;       // Human-readable description
  data?: any;            // Type-specific data for programmatic use
  characterId?: string;  // Which character this event relates to
}

// Specific event data interfaces for type safety

export interface RollEventData {
  formula: string;       // "1d20+5"
  rolls: number[];       // individual die results
  modifier: number;
  total: number;
  advantage?: boolean;
  disadvantage?: boolean;
  criticalSuccess?: boolean;
  criticalFailure?: boolean;
}

export interface AttackEventData {
  attackerId: string;
  targetId?: string;
  weaponName: string;
  attackRoll: RollEventData;
  hit: boolean;
  critical: boolean;
  targetAC?: number;
}

export interface DamageEventData {
  targetId: string;
  amount: number;
  type: string;
  damageRoll: RollEventData;
  remainingHP: number;
  temporaryHPAbsorbed?: number;
}

export interface HealingEventData {
  targetId: string;
  amount: number;
  newHP: number;
  source: string;  // "short rest", "long rest", "potion", etc.
}

export interface RestEventData {
  type: 'short' | 'long';
  hitDiceSpent?: number;
  hitDiceRolls?: number[];
  hpRestored: number;
  hitDiceRestored?: number;
}
