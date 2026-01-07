import { Character } from './Character';
import { GameEvent } from './Event';
import { Item } from './Equipment';

export interface GameState {
  version: string;           // Schema version (e.g., "1.0.0")
  gameId: string;
  createdAt: number;         // Unix timestamp
  lastModified: number;      // Unix timestamp

  // Phase 1: Solo character
  activeCharacter: Character;
  items: Item[];             // Master item catalog (references by ID)

  // Event log (append-only, drives UI transcript)
  events: GameEvent[];
  lastEventId: string;

  // Phase 2 fields (optional for now)
  party?: Character[];
  activeCharacterIndex?: number;
  encounterState?: EncounterState;

  // Phase 3 fields (future)
  worldState?: WorldState;
}

// Phase 2: Combat encounter state
export interface EncounterState {
  active: boolean;
  round: number;
  turnOrder: TurnEntry[];
  activeIndex: number;      // Index into turnOrder
  combatants: Combatant[];  // PCs + NPCs/monsters
}

export interface TurnEntry {
  combatantId: string;      // Reference to Character.id or NPC id
  initiative: number;
  name: string;             // For display
}

export interface Combatant {
  id: string;
  name: string;
  type: 'pc' | 'npc';
  character?: Character;    // If PC
  npcData?: NPCData;        // If NPC (Phase 2+)
}

export interface NPCData {
  hp: number;
  maxHP: number;
  ac: number;
  initiative: number;
  actions: NPCAction[];
}

export interface NPCAction {
  name: string;
  attackBonus?: number;
  damage?: string;
  description: string;
}

// Phase 3: World state
export interface WorldState {
  currentLocation: string;
  locations: Record<string, Location>;
  npcs: Record<string, NPC>;
  quests: Quest[];
}

export interface Location {
  id: string;
  name: string;
  description: string;
  exits: Record<string, string>;  // direction -> locationId
  npcs: string[];                 // NPC IDs present
  items: string[];                // Item IDs present
  explored: boolean;
}

export interface NPC {
  id: string;
  name: string;
  description: string;
  hostile: boolean;
  stats?: NPCData;  // If combatant
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  status: 'active' | 'completed' | 'failed';
  objectives: QuestObjective[];
}

export interface QuestObjective {
  description: string;
  completed: boolean;
}
