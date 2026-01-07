import { v4 as uuidv4 } from 'uuid';
import { GameState } from '../models/GameState';
import { Item } from '../models/Equipment';
import { GameEvent } from '../models/Event';
import { createCharacter, createCharacterWithStandardArray } from '../rules/character-factory';
import { CharacterClass, AbilityScores, Skill } from '../models/Character';
import { executeCommand, Command, CommandResult } from './CommandHandler';
import { saveGame, loadGame } from '../persistence';

export interface GameSession {
  gameState: GameState;
  items: Item[];
}

/**
 * Manages active game sessions
 */
export class GameManager {
  private sessions: Map<string, GameSession> = new Map();

  /**
   * Create a new game with a character
   */
  createGame(
    name: string,
    characterClass: CharacterClass,
    abilityScores?: AbilityScores,
    skillChoices?: Skill[],
    portrait?: string
  ): { gameId: string; gameState: GameState; items: Item[] } {
    let character;
    let items: Item[];

    if (abilityScores) {
      const result = createCharacter(name, characterClass, abilityScores, skillChoices, portrait);
      character = result.character;
      items = result.items;
    } else {
      const result = createCharacterWithStandardArray(name, characterClass, skillChoices);
      character = result.character;
      items = result.items;
    }

    const gameId = uuidv4();

    const initialEvent: GameEvent = {
      id: uuidv4(),
      timestamp: Date.now(),
      type: 'System',
      message: `Welcome, ${name} the ${characterClass}! Your adventure begins...`,
      characterId: character.id
    };

    const gameState: GameState = {
      version: '1.0.0',
      gameId,
      createdAt: Date.now(),
      lastModified: Date.now(),
      activeCharacter: character,
      items,
      events: [initialEvent],
      lastEventId: initialEvent.id
    };

    this.sessions.set(gameId, { gameState, items });

    return { gameId, gameState, items };
  }

  /**
   * Get an active game session
   */
  getGame(gameId: string): GameSession | undefined {
    return this.sessions.get(gameId);
  }

  /**
   * Execute a command on a game
   */
  executeCommand(gameId: string, command: Command): CommandResult {
    const session = this.sessions.get(gameId);

    if (!session) {
      return {
        success: false,
        gameState: {} as GameState,
        newEvents: [],
        error: `Game not found: ${gameId}`
      };
    }

    const result = executeCommand(command, session.gameState, session.items);

    if (result.success) {
      // Update session with modified state
      session.gameState = result.gameState;
    }

    return result;
  }

  /**
   * Save a game to disk
   */
  async saveGame(gameId: string, filename?: string): Promise<string> {
    const session = this.sessions.get(gameId);

    if (!session) {
      throw new Error(`Game not found: ${gameId}`);
    }

    return await saveGame(session.gameState, session.items, filename);
  }

  /**
   * Load a game from disk
   */
  async loadGame(filename: string): Promise<{ gameId: string; gameState: GameState; items: Item[] }> {
    const { gameState, items } = await loadGame(filename);

    // Add to active sessions
    this.sessions.set(gameState.gameId, { gameState, items });

    return { gameId: gameState.gameId, gameState, items };
  }

  /**
   * Remove a game from active sessions
   */
  closeGame(gameId: string): void {
    this.sessions.delete(gameId);
  }

  /**
   * Get all active session IDs
   */
  getActiveSessions(): string[] {
    return Array.from(this.sessions.keys());
  }

  /**
   * Get number of active sessions
   */
  getSessionCount(): number {
    return this.sessions.size;
  }
}
