# Quick Start Guide - Phase 1 Vertical Slice

This guide will help you test the complete Phase 1 implementation: create character → display → actions → save/load.

## Prerequisites

```bash
# Make sure dependencies are installed
npm install
```

## Step 1: Run Tests

Verify the rules engine is working correctly:

```bash
npm test
```

You should see **92 tests passing** with 100% coverage of the rules engine.

## Step 2: Start the API Server

In one terminal:

```bash
npm run dev:server
```

You should see:
```
╔══════════════════════════════════════════════════════════════╗
║       D&D 5e Text-Adventure Engine - API Server             ║
╠══════════════════════════════════════════════════════════════╣
║  Server running on http://localhost:3000                     ║
...
```

## Step 3: Open the Web UI

Open `web/public/index.html` in your web browser:

```bash
# Option 1: Use a simple HTTP server
cd web/public
python3 -m http.server 8080
# Then open http://localhost:8080

# Option 2: Or just open the file directly
open web/public/index.html  # Mac
xdg-open web/public/index.html  # Linux
start web/public/index.html  # Windows
```

## Step 4: Test the Vertical Slice

### 4.1 Character Creation
1. Enter a character name (default: "Thorin")
2. Select a class (Fighter, Rogue, or Wizard)
3. Click "Begin Adventure"

### 4.2 View Character Sheet (Left Panel)
Verify you see:
- Character name, class, level
- HP bar (should be full)
- AC, Speed, Proficiency bonus
- All 6 ability scores with modifiers
- Hit dice
- Skill proficiencies

### 4.3 View Inventory (Right Panel)
Verify you see:
- Starting gold
- Equipped weapon
- Equipped armor (if applicable)
- Backpack items (starting equipment)

### 4.4 Execute Actions (Center Panel)

#### Test Ability Check
Click "🎲 STR Check (DC 15)" or type `check STR 15`

Expected result:
- See roll result in transcript
- Shows "SUCCESS" or "FAILURE"
- Displays die roll + modifier

#### Test Attack
Click "⚔️ Attack (AC 15)" or type `attack`

Expected results:
- Attack roll appears
- If hit: damage roll appears
- Critical hits should double damage dice

#### Test Taking Damage
Click "💥 Take 5 Damage" or type `damage 5`

Expected results:
- HP decreases by 5
- HP bar updates
- Transcript shows damage taken

#### Test Short Rest
Click "🛏️ Short Rest" or type `rest`
- Enter number of hit dice to spend (try 1)

Expected results:
- HP restored (visible in HP bar)
- Hit dice count decreases
- Transcript shows rolls and HP restored

#### Test Long Rest
Type `long rest` in command box

Expected results:
- HP fully restored to max
- Half of hit dice restored (minimum 1)
- Transcript shows restoration

### 4.5 Save/Load Game

#### Save
Click "💾 Save Game" or type `save`
- Enter filename (e.g., `thorin_session1.json`)

Expected results:
- System message confirms save
- File created in `./saves/` directory

#### Verify Save File
```bash
ls saves/
cat saves/thorin_session1.json
```

You should see JSON with:
- `version`: "1.0.0"
- `gameState`: full character state
- `items`: inventory items
- `savedAt`: timestamp

#### Load (via API)
```bash
curl -X POST http://localhost:3000/api/game/load \
  -H "Content-Type: application/json" \
  -d '{"filename": "thorin_session1.json"}'
```

Expected: Returns game state with same character data

## Step 5: Test via API (Optional)

### Create Character via curl
```bash
curl -X POST http://localhost:3000/api/game/new \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Gimli",
    "characterClass": "Fighter"
  }'
```

### Get Game State
```bash
# Use the gameId from previous response
curl http://localhost:3000/api/game/<GAME_ID>/state
```

### Execute Attack Command
```bash
curl -X POST http://localhost:3000/api/game/<GAME_ID>/command \
  -H "Content-Type: application/json" \
  -d '{
    "type": "ATTACK",
    "data": {"targetAC": 15}
  }'
```

### Save Game
```bash
curl -X POST http://localhost:3000/api/game/<GAME_ID>/save \
  -H "Content-Type: application/json" \
  -d '{"filename": "gimli_save.json"}'
```

## Phase 1 Acceptance Criteria Checklist

- [x] Create level 1 Fighter/Rogue/Wizard with starting equipment
- [x] View character sheet with correct AC, HP, modifiers
- [x] Roll ability check (STR check with proficiency)
- [x] Make attack roll vs AC, apply damage
- [x] Take short rest, spend hit dice
- [x] Take long rest, restore HP and hit dice
- [x] Save game to JSON file
- [x] Load game and verify state matches
- [x] All interactions work through web UI
- [x] 92 tests passing with excellent coverage

## Common Issues

### Port 3000 already in use
```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9

# Or use different port
PORT=3001 npm run dev:server
```

### CORS errors in browser
- Make sure API server is running on port 3000
- Check browser console for specific error
- Verify API_BASE in `web/public/app.js` matches server URL

### Tests failing
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
npm test
```

## Next Steps

Phase 1 is complete! Next phase adds:
- Party system (up to 4 PCs)
- Initiative and turn order
- Action economy tracking
- Death saves
- Multiple targets

See `PLAN.md` for Phase 2 details.

## Troubleshooting

**Q: Character sheet not updating?**
A: Check browser console for JavaScript errors. Verify API responses in Network tab.

**Q: Commands not working?**
A: Check that server is running and gameId is set. Open browser console for errors.

**Q: Save/load not working?**
A: Verify `./saves/` directory exists. Check file permissions.

**Q: Tests fail on persistence tests?**
A: The persistence tests create `./test-saves/` directory. If tests fail, check file system permissions.

## Development Notes

### Running Tests Only
```bash
npm test                 # Run all tests once
npm run test:watch       # Watch mode for development
npm run test:coverage    # Generate coverage report
```

### Building TypeScript
```bash
npm run build
```

### Project Structure
```
dnd/
├── rules/          # Pure game logic + tests (92 passing!)
├── models/         # TypeScript types
├── content/        # Class & equipment data
├── persistence/    # Save/load system
├── server/         # Express API
└── web/public/     # Simple web UI
```
