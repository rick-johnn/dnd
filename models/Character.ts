export type AbilityType = 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA';

export type CharacterClass = 'Fighter' | 'Rogue' | 'Wizard';

export type Skill =
  | 'Acrobatics'      // DEX
  | 'Animal Handling' // WIS
  | 'Arcana'          // INT
  | 'Athletics'       // STR
  | 'Deception'       // CHA
  | 'History'         // INT
  | 'Insight'         // WIS
  | 'Intimidation'    // CHA
  | 'Investigation'   // INT
  | 'Medicine'        // WIS
  | 'Nature'          // INT
  | 'Perception'      // WIS
  | 'Performance'     // CHA
  | 'Persuasion'      // CHA
  | 'Religion'        // INT
  | 'Sleight of Hand' // DEX
  | 'Stealth'         // DEX
  | 'Survival';       // WIS

export const SKILL_TO_ABILITY: Record<Skill, AbilityType> = {
  'Acrobatics': 'DEX',
  'Animal Handling': 'WIS',
  'Arcana': 'INT',
  'Athletics': 'STR',
  'Deception': 'CHA',
  'History': 'INT',
  'Insight': 'WIS',
  'Intimidation': 'CHA',
  'Investigation': 'INT',
  'Medicine': 'WIS',
  'Nature': 'INT',
  'Perception': 'WIS',
  'Performance': 'CHA',
  'Persuasion': 'CHA',
  'Religion': 'INT',
  'Sleight of Hand': 'DEX',
  'Stealth': 'DEX',
  'Survival': 'WIS'
};

export interface AbilityScores {
  STR: number;
  DEX: number;
  CON: number;
  INT: number;
  WIS: number;
  CHA: number;
}

export interface HitDice {
  total: number;      // Max hit dice (= level for most classes)
  current: number;    // Available to spend on short rest
  dieType: string;    // "d10", "d8", "d6"
}

export interface Currency {
  cp: number;  // copper pieces
  sp: number;  // silver pieces
  gp: number;  // gold pieces
  pp: number;  // platinum pieces
}

export interface Character {
  id: string;
  name: string;
  class: CharacterClass;
  level: number;

  // Portrait (base64 encoded image)
  portrait?: string;  // Optional character image

  // Abilities
  abilityScores: AbilityScores;

  // Combat stats
  maxHP: number;
  currentHP: number;
  temporaryHP: number;
  armorClass: number;
  speed: number;  // feet per turn

  // Proficiencies
  proficiencyBonus: number;
  savingThrowProficiencies: AbilityType[];
  skillProficiencies: Skill[];

  // Resources
  hitDice: HitDice;

  // Equipment
  equippedWeapon?: string;  // Item ID
  equippedArmor?: string;   // Item ID
  equippedShield?: boolean;
  inventory: string[];      // Array of item IDs
  currency: Currency;

  // Phase 2 fields (optional for now)
  conditions?: string[];
  deathSaves?: {
    successes: number;
    failures: number;
  };
  actionEconomy?: {
    action: boolean;
    bonus: boolean;
    reaction: boolean;
  };
}

export type AbilityScoreMethod = 'standard-array' | 'rolled' | 'point-buy';

export interface CharacterCreationData {
  name: string;
  class: CharacterClass;
  abilityScores: AbilityScores;
  skillChoices?: Skill[];  // If not provided, use defaults
  portrait?: string;       // Base64 encoded image
  abilityScoreMethod?: AbilityScoreMethod;  // How scores were generated
}
