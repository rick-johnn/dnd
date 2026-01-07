# API Documentation

Base URL: `http://localhost:3000/api`

## Game Management

### Create New Game
**POST** `/game/new`

Creates a new game with a character.

**Request Body:**
```json
{
  "name": "Thorin",
  "characterClass": "Fighter",
  "abilityScores": {  // Optional - uses standard array if omitted
    "STR": 16,
    "DEX": 14,
    "CON": 15,
    "INT": 10,
    "WIS": 12,
    "CHA": 8
  },
  "skillChoices": ["Athletics", "Perception"]  // Optional - uses defaults if omitted
}
```

**Response:**
```json
{
  "success": true,
  "gameId": "uuid-here",
  "gameState": { /* full game state */ },
  "items": [ /* item catalog */ ]
}
```

### Get Game State
**GET** `/game/:gameId/state`

Retrieves current game state.

**Response:**
```json
{
  "success": true,
  "gameState": {
    "version": "1.0.0",
    "gameId": "uuid",
    "createdAt": 1234567890,
    "lastModified": 1234567890,
    "activeCharacter": { /* character data */ },
    "items": [],
    "events": [ /* event log */ ],
    "lastEventId": "evt_123"
  },
  "items": [ /* full item catalog */ ]
}
```

### Execute Command
**POST** `/game/:gameId/command`

Executes a game command.

**Request Body:**
```json
{
  "type": "ATTACK",
  "data": {
    "targetAC": 15,
    "advantage": false,
    "disadvantage": false
  }
}
```

**Response:**
```json
{
  "success": true,
  "gameState": { /* updated state */ },
  "newEvents": [
    {
      "id": "evt_456",
      "timestamp": 1234567890,
      "type": "Attack",
      "message": "Attack with Longsword: 19 vs AC 15 - HIT",
      "data": { /* attack data */ }
    }
  ]
}
```

### Close Game Session
**DELETE** `/game/:gameId`

Removes game from active sessions (doesn't delete save).

**Response:**
```json
{
  "success": true
}
```

## Save Management

### Save Game
**POST** `/game/:gameId/save`

Saves game to disk.

**Request Body:**
```json
{
  "filename": "my_save.json"  // Optional - uses gameId if omitted
}
```

**Response:**
```json
{
  "success": true,
  "filepath": "./saves/my_save.json",
  "timestamp": 1234567890
}
```

### Load Game
**POST** `/game/load`

Loads a saved game into active session.

**Request Body:**
```json
{
  "filename": "my_save.json"
}
```

**Response:**
```json
{
  "success": true,
  "gameId": "uuid",
  "gameState": { /* loaded state */ },
  "items": [ /* item catalog */ ]
}
```

### List Saves
**GET** `/saves`

Lists all saved games.

**Response:**
```json
{
  "success": true,
  "saves": [
    {
      "filename": "thorin_save.json",
      "gameId": "uuid",
      "characterName": "Thorin",
      "characterLevel": 3,
      "characterClass": "Fighter",
      "savedAt": 1234567890,
      "version": "1.0.0"
    }
  ]
}
```

### Delete Save
**DELETE** `/saves/:filename`

Deletes a save file permanently.

**Response:**
```json
{
  "success": true
}
```

## Health Check

### Health
**GET** `/health`

Server health check.

**Response:**
```json
{
  "status": "ok",
  "activeSessions": 2,
  "timestamp": 1234567890
}
```

## Commands Reference

All commands use the same endpoint: `POST /game/:gameId/command`

### ABILITY_CHECK
```json
{
  "type": "ABILITY_CHECK",
  "data": {
    "ability": "STR",  // STR, DEX, CON, INT, WIS, CHA
    "dc": 15,
    "advantage": false,
    "disadvantage": false
  }
}
```

### SKILL_CHECK
```json
{
  "type": "SKILL_CHECK",
  "data": {
    "skill": "Athletics",  // Any skill from character's available skills
    "dc": 15,
    "advantage": false,
    "disadvantage": false
  }
}
```

### SAVING_THROW
```json
{
  "type": "SAVING_THROW",
  "data": {
    "ability": "DEX",
    "dc": 12,
    "advantage": false,
    "disadvantage": false
  }
}
```

### ATTACK
```json
{
  "type": "ATTACK",
  "data": {
    "targetAC": 15,
    "advantage": false,
    "disadvantage": false
  }
}
```

Requires character to have equipped weapon.

### TAKE_DAMAGE
```json
{
  "type": "TAKE_DAMAGE",
  "data": {
    "amount": 8,
    "type": "slashing"  // damage type (optional)
  }
}
```

### SHORT_REST
```json
{
  "type": "SHORT_REST",
  "data": {
    "hitDiceToSpend": 2  // 0 to character.hitDice.current
  }
}
```

### LONG_REST
```json
{
  "type": "LONG_REST",
  "data": {}
}
```

### EQUIP_WEAPON
```json
{
  "type": "EQUIP_WEAPON",
  "data": {
    "itemId": "uuid-of-weapon-in-inventory"
  }
}
```

### EQUIP_ARMOR
```json
{
  "type": "EQUIP_ARMOR",
  "data": {
    "itemId": "uuid-of-armor-in-inventory"
  }
}
```

## Error Responses

All errors follow this format:

```json
{
  "success": false,
  "error": "Error message here"
}
```

**HTTP Status Codes:**
- `400` - Bad Request (invalid command, missing fields)
- `404` - Not Found (game session not found)
- `500` - Internal Server Error

## Examples

### Full Game Flow

```bash
# 1. Create character
curl -X POST http://localhost:3000/api/game/new \
  -H "Content-Type: application/json" \
  -d '{"name":"Aragorn","characterClass":"Fighter"}'

# Response includes gameId, save it!

# 2. Get state
curl http://localhost:3000/api/game/GAME_ID/state

# 3. Perform ability check
curl -X POST http://localhost:3000/api/game/GAME_ID/command \
  -H "Content-Type: application/json" \
  -d '{"type":"ABILITY_CHECK","data":{"ability":"STR","dc":15}}'

# 4. Attack
curl -X POST http://localhost:3000/api/game/GAME_ID/command \
  -H "Content-Type: application/json" \
  -d '{"type":"ATTACK","data":{"targetAC":15}}'

# 5. Take damage
curl -X POST http://localhost:3000/api/game/GAME_ID/command \
  -H "Content-Type: application/json" \
  -d '{"type":"TAKE_DAMAGE","data":{"amount":8,"type":"slashing"}}'

# 6. Short rest
curl -X POST http://localhost:3000/api/game/GAME_ID/command \
  -H "Content-Type: application/json" \
  -d '{"type":"SHORT_REST","data":{"hitDiceToSpend":1}}'

# 7. Save game
curl -X POST http://localhost:3000/api/game/GAME_ID/save \
  -H "Content-Type: application/json" \
  -d '{"filename":"aragorn_session1.json"}'

# 8. List saves
curl http://localhost:3000/api/saves

# 9. Load save
curl -X POST http://localhost:3000/api/game/load \
  -H "Content-Type: application/json" \
  -d '{"filename":"aragorn_session1.json"}'
```

## Event Types

Events in the transcript can be:
- `System` - System messages
- `Narration` - Story text (Phase 3)
- `Roll` - Ability checks, skill checks, saving throws
- `Attack` - Attack rolls
- `Damage` - Damage dealt or taken
- `Healing` - HP restored
- `Rest` - Short or long rests
- `LevelUp` - Level progression (Phase 2+)
- `EquipmentChange` - Equip/unequip items
- `ConditionApplied` - Status effects (Phase 2+)
- `Death` - Character death (Phase 2+)
- `Initiative` - Initiative rolls (Phase 2+)

## Rate Limiting

Currently no rate limiting implemented. For production, recommend:
- 100 requests/minute per IP
- 10 game creations/hour per IP
