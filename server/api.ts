import express, { Request, Response } from 'express';
import cors from 'cors';
import { GameManager } from './GameManager';
import { CharacterClass, AbilityScores, Skill } from '../models/Character';
import { listSaves, deleteSave } from '../persistence';
import { rollAbilityScores } from '../rules/ability-rolling';

const app = express();
const gameManager = new GameManager();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    activeSessions: gameManager.getSessionCount(),
    timestamp: Date.now()
  });
});

// Roll ability scores
app.post('/api/ability-scores/roll', (req: Request, res: Response) => {
  try {
    const result = rollAbilityScores();

    res.json({
      success: true,
      rolls: result.rolls,
      totals: result.totals,
      totalModifier: result.totalModifier,
      isValid: result.isValid
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Create new game
app.post('/api/game/new', (req: Request, res: Response) => {
  try {
    const { name, characterClass, abilityScores, skillChoices, portrait } = req.body;

    if (!name || !characterClass) {
      res.status(400).json({
        success: false,
        error: 'Missing required fields: name and characterClass'
      });
      return;
    }

    const { gameId, gameState, items } = gameManager.createGame(
      name,
      characterClass as CharacterClass,
      abilityScores as AbilityScores | undefined,
      skillChoices as Skill[] | undefined,
      portrait as string | undefined
    );

    res.json({
      success: true,
      gameId,
      gameState,
      items
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get game state
app.get('/api/game/:gameId/state', (req: Request, res: Response) => {
  try {
    const { gameId } = req.params;
    const session = gameManager.getGame(gameId);

    if (!session) {
      res.status(404).json({
        success: false,
        error: 'Game not found'
      });
      return;
    }

    res.json({
      success: true,
      gameState: session.gameState,
      items: session.items
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Execute command
app.post('/api/game/:gameId/command', (req: Request, res: Response) => {
  try {
    const { gameId } = req.params;
    const command = req.body;

    if (!command.type) {
      res.status(400).json({
        success: false,
        error: 'Missing command type'
      });
      return;
    }

    const result = gameManager.executeCommand(gameId, command);

    if (!result.success) {
      res.status(400).json(result);
      return;
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Save game
app.post('/api/game/:gameId/save', async (req: Request, res: Response) => {
  try {
    const { gameId } = req.params;
    const { filename } = req.body;

    const filepath = await gameManager.saveGame(gameId, filename);

    res.json({
      success: true,
      filepath,
      timestamp: Date.now()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Load game
app.post('/api/game/load', async (req: Request, res: Response) => {
  try {
    const { filename } = req.body;

    if (!filename) {
      res.status(400).json({
        success: false,
        error: 'Missing filename'
      });
      return;
    }

    const { gameId, gameState, items } = await gameManager.loadGame(filename);

    res.json({
      success: true,
      gameId,
      gameState,
      items
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// List saves
app.get('/api/saves', async (req: Request, res: Response) => {
  try {
    const saves = await listSaves();

    res.json({
      success: true,
      saves
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Delete save
app.delete('/api/saves/:filename', async (req: Request, res: Response) => {
  try {
    const { filename } = req.params;

    await deleteSave(filename);

    res.json({
      success: true
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Close game session
app.delete('/api/game/:gameId', (req: Request, res: Response) => {
  try {
    const { gameId } = req.params;

    gameManager.closeGame(gameId);

    res.json({
      success: true
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export { app, gameManager };
