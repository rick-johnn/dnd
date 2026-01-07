import { promises as fs } from 'fs';
import * as path from 'path';
import { GameState } from '../models/GameState';
import { Item } from '../models/Equipment';

export const CURRENT_VERSION = '1.0.0';

let saveDirectory = './saves';

export function getSaveDirectory(): string {
  return saveDirectory;
}

export function setSaveDirectory(dir: string): void {
  saveDirectory = dir;
}

// For backwards compatibility
export const DEFAULT_SAVE_DIR = './saves';

export interface SerializedGameState {
  version: string;
  gameState: GameState;
  items: Item[];
  savedAt: number;
}

export interface SaveMetadata {
  filename: string;
  gameId: string;
  characterName: string;
  characterLevel: number;
  characterClass: string;
  savedAt: number;
  version: string;
}

/**
 * Serialize game state to JSON with versioning
 */
export function serialize(gameState: GameState, items: Item[]): string {
  const serialized: SerializedGameState = {
    version: CURRENT_VERSION,
    gameState,
    items,
    savedAt: Date.now()
  };

  return JSON.stringify(serialized, null, 2);
}

/**
 * Deserialize game state from JSON
 * Handles version migrations if needed
 */
export function deserialize(json: string): { gameState: GameState; items: Item[] } {
  const serialized: SerializedGameState = JSON.parse(json);

  // Version check
  if (!serialized.version) {
    throw new Error('Save file missing version information');
  }

  // Future: Handle migrations between versions
  if (serialized.version !== CURRENT_VERSION) {
    console.warn(
      `Save file version (${serialized.version}) differs from current (${CURRENT_VERSION}). Attempting to load...`
    );
  }

  return {
    gameState: serialized.gameState,
    items: serialized.items
  };
}

/**
 * Ensure save directory exists
 */
async function ensureSaveDirectory(): Promise<void> {
  try {
    await fs.mkdir(getSaveDirectory(), { recursive: true });
  } catch (error) {
    // Ignore error if directory already exists
  }
}

/**
 * Generate filename from game ID
 */
function getFilename(gameId: string): string {
  return `${gameId}.json`;
}

/**
 * Save game state to disk
 */
export async function saveGame(
  gameState: GameState,
  items: Item[],
  customFilename?: string
): Promise<string> {
  await ensureSaveDirectory();

  const filename = customFilename || getFilename(gameState.gameId);
  const filepath = path.join(getSaveDirectory(), filename);

  const json = serialize(gameState, items);
  await fs.writeFile(filepath, json, 'utf-8');

  return filepath;
}

/**
 * Load game state from disk
 */
export async function loadGame(
  filename: string
): Promise<{ gameState: GameState; items: Item[] }> {
  const filepath = path.join(getSaveDirectory(), filename);

  const json = await fs.readFile(filepath, 'utf-8');
  return deserialize(json);
}

/**
 * List all saved games
 */
export async function listSaves(): Promise<SaveMetadata[]> {
  await ensureSaveDirectory();

  const files = await fs.readdir(getSaveDirectory());
  const jsonFiles = files.filter(f => f.endsWith('.json'));

  const saves: SaveMetadata[] = [];

  for (const file of jsonFiles) {
    try {
      const filepath = path.join(getSaveDirectory(), file);
      const json = await fs.readFile(filepath, 'utf-8');
      const serialized: SerializedGameState = JSON.parse(json);

      saves.push({
        filename: file,
        gameId: serialized.gameState.gameId,
        characterName: serialized.gameState.activeCharacter.name,
        characterLevel: serialized.gameState.activeCharacter.level,
        characterClass: serialized.gameState.activeCharacter.class,
        savedAt: serialized.savedAt,
        version: serialized.version
      });
    } catch (error) {
      console.error(`Error reading save file ${file}:`, error);
    }
  }

  // Sort by most recent first
  saves.sort((a, b) => b.savedAt - a.savedAt);

  return saves;
}

/**
 * Delete a saved game
 */
export async function deleteSave(filename: string): Promise<void> {
  const filepath = path.join(getSaveDirectory(), filename);
  await fs.unlink(filepath);
}

/**
 * Check if a save file exists
 */
export async function saveExists(filename: string): Promise<boolean> {
  const filepath = path.join(getSaveDirectory(), filename);

  try {
    await fs.access(filepath);
    return true;
  } catch {
    return false;
  }
}
