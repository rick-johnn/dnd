import { promises as fs } from 'fs';
import * as path from 'path';
import {
  serialize,
  deserialize,
  saveGame,
  loadGame,
  listSaves,
  deleteSave,
  saveExists,
  DEFAULT_SAVE_DIR,
  CURRENT_VERSION
} from '../GameStateSerializer';
import { GameState } from '../../models/GameState';
import { Character } from '../../models/Character';
import { Item } from '../../models/Equipment';

describe('GameStateSerializer', () => {
  const testSaveDir = './test-saves';

  // Mock game state for testing
  const mockCharacter: Character = {
    id: 'char123',
    name: 'Test Fighter',
    class: 'Fighter',
    level: 3,
    abilityScores: {
      STR: 16,
      DEX: 14,
      CON: 15,
      INT: 10,
      WIS: 12,
      CHA: 8
    },
    maxHP: 26,
    currentHP: 20,
    temporaryHP: 0,
    armorClass: 18,
    speed: 30,
    proficiencyBonus: 2,
    savingThrowProficiencies: ['STR', 'CON'],
    skillProficiencies: ['Athletics'],
    hitDice: { total: 3, current: 2, dieType: 'd10' },
    inventory: ['item1', 'item2'],
    currency: { cp: 0, sp: 0, gp: 50, pp: 0 }
  };

  const mockGameState: GameState = {
    version: CURRENT_VERSION,
    gameId: 'game123',
    createdAt: Date.now(),
    lastModified: Date.now(),
    activeCharacter: mockCharacter,
    items: [],
    events: [],
    lastEventId: 'evt_0'
  };

  const mockItems: Item[] = [
    {
      id: 'item1',
      name: 'Longsword',
      type: 'weapon',
      quantity: 1,
      weight: 3,
      cost: 15,
      description: '1d8 slashing'
    },
    {
      id: 'item2',
      name: 'Chain Mail',
      type: 'armor',
      quantity: 1,
      weight: 55,
      cost: 75,
      description: 'AC 16'
    }
  ];

  describe('serialize and deserialize', () => {
    test('serializes game state to JSON', () => {
      const json = serialize(mockGameState, mockItems);

      expect(json).toBeTruthy();
      expect(typeof json).toBe('string');

      const parsed = JSON.parse(json);
      expect(parsed.version).toBe(CURRENT_VERSION);
      expect(parsed.gameState).toBeDefined();
      expect(parsed.items).toBeDefined();
      expect(parsed.savedAt).toBeDefined();
    });

    test('deserializes JSON back to game state', () => {
      const json = serialize(mockGameState, mockItems);
      const { gameState, items } = deserialize(json);

      expect(gameState.gameId).toBe('game123');
      expect(gameState.activeCharacter.name).toBe('Test Fighter');
      expect(items.length).toBe(2);
      expect(items[0].name).toBe('Longsword');
    });

    test('throws error if version is missing', () => {
      const invalidJson = JSON.stringify({ gameState: mockGameState });

      expect(() => deserialize(invalidJson)).toThrow('missing version');
    });

    test('preserves all character data', () => {
      const json = serialize(mockGameState, mockItems);
      const { gameState } = deserialize(json);

      const char = gameState.activeCharacter;
      expect(char.id).toBe('char123');
      expect(char.level).toBe(3);
      expect(char.currentHP).toBe(20);
      expect(char.maxHP).toBe(26);
      expect(char.abilityScores.STR).toBe(16);
      expect(char.hitDice.current).toBe(2);
      expect(char.currency.gp).toBe(50);
    });
  });

  describe('file operations', () => {
    // Use a test directory to avoid polluting the main saves dir
    beforeAll(async () => {
      // Override save directory for tests
      const { setSaveDirectory } = await import('../GameStateSerializer');
      setSaveDirectory(testSaveDir);
    });

    beforeEach(async () => {
      // Clean up test directory before each test
      try {
        const files = await fs.readdir(testSaveDir);
        for (const file of files) {
          await fs.unlink(path.join(testSaveDir, file));
        }
      } catch {
        // Directory doesn't exist yet, that's fine
      }
    });

    afterAll(async () => {
      // Clean up test directory after all tests
      try {
        const files = await fs.readdir(testSaveDir);
        for (const file of files) {
          await fs.unlink(path.join(testSaveDir, file));
        }
        await fs.rmdir(testSaveDir);
      } catch {
        // Directory cleanup failed, ignore
      }
    });

    test('saveGame creates file with correct content', async () => {
      const filepath = await saveGame(mockGameState, mockItems);

      expect(filepath).toContain('game123.json');
      expect(filepath.includes(testSaveDir.replace('./', ''))).toBe(true);

      const fileContent = await fs.readFile(filepath, 'utf-8');
      const parsed = JSON.parse(fileContent);
      expect(parsed.version).toBe(CURRENT_VERSION);
      expect(parsed.gameState.gameId).toBe('game123');
    });

    test('loadGame retrieves saved state', async () => {
      await saveGame(mockGameState, mockItems);
      const { gameState, items } = await loadGame('game123.json');

      expect(gameState.gameId).toBe('game123');
      expect(gameState.activeCharacter.name).toBe('Test Fighter');
      expect(items.length).toBe(2);
    });

    test('saveExists returns true for existing save', async () => {
      await saveGame(mockGameState, mockItems);
      const exists = await saveExists('game123.json');

      expect(exists).toBe(true);
    });

    test('saveExists returns false for non-existing save', async () => {
      const exists = await saveExists('nonexistent.json');

      expect(exists).toBe(false);
    });

    test('listSaves returns all saved games', async () => {
      const state1 = { ...mockGameState, gameId: 'game1' };
      const state2 = {
        ...mockGameState,
        gameId: 'game2',
        activeCharacter: { ...mockCharacter, name: 'Rogue Character', class: 'Rogue' as const }
      };

      await saveGame(state1, mockItems);
      await saveGame(state2, mockItems);

      const saves = await listSaves();

      expect(saves.length).toBe(2);
      expect(saves.some(s => s.gameId === 'game1')).toBe(true);
      expect(saves.some(s => s.gameId === 'game2')).toBe(true);
    });

    test('listSaves includes metadata', async () => {
      await saveGame(mockGameState, mockItems);
      const saves = await listSaves();

      expect(saves.length).toBe(1);
      expect(saves[0].characterName).toBe('Test Fighter');
      expect(saves[0].characterLevel).toBe(3);
      expect(saves[0].characterClass).toBe('Fighter');
      expect(saves[0].version).toBe(CURRENT_VERSION);
      expect(saves[0].savedAt).toBeDefined();
    });

    test('deleteSave removes file', async () => {
      await saveGame(mockGameState, mockItems);
      expect(await saveExists('game123.json')).toBe(true);

      await deleteSave('game123.json');
      expect(await saveExists('game123.json')).toBe(false);
    });

    test('custom filename works', async () => {
      const filepath = await saveGame(mockGameState, mockItems, 'custom_save.json');

      expect(filepath).toContain('custom_save.json');
      expect(await saveExists('custom_save.json')).toBe(true);
    });
  });
});
