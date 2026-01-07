# D&D 5e Text-Adventure Engine

A rules-accurate D&D 5th Edition text-adventure engine with web UI, designed for correctness, testability, and incremental delivery.

**Status: ✅ Phase 1 Complete - Production Ready**

## 🎯 Features

### ✅ Phase 1 (Complete - 104 Tests Passing)
- ✅ Solo character creation (Fighter, Rogue, Wizard)
- ✅ Ability checks with proficiency and advantage/disadvantage
- ✅ Combat system (attack rolls, damage, critical hits)
- ✅ Rest mechanics (short/long rest with hit dice)
- ✅ Inventory and equipment management
- ✅ Deterministic dice for testing + true random for gameplay
- ✅ Save/load game state with versioning
- ✅ Web UI with 3-panel layout
- ✅ Full HTTP API with command handling
- ✅ Complete event log system

### 🚧 Phase 2 (Planned)
- Party system (up to 4 PCs)
- Initiative and turn order
- Action economy tracking
- Death saves
- Conditions and status effects

### 🔮 Phase 3 (Future)
- AI narrator integration
- Spellcasting system
- Monster encounters
- World exploration

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Run tests (104 passing!)
npm test

# 3. Start API server
npm run dev:server
# Server will be at http://localhost:3000

# 4. Open web UI
open web/public/index.html
# Or use: python3 -m http.server 8080 in web/public/
```

See **[docs/QUICKSTART.md](docs/QUICKSTART.md)** for detailed testing guide.

## 📊 Test Results

```
Test Suites: 5 passed, 5 total
Tests:       104 passed, 104 total
Time:        0.652s

✅ Dice Roller:    22 tests
✅ Abilities:      19 tests
✅ Combat:         32 tests
✅ Rest:           18 tests
✅ Persistence:    12 tests
✅ Integration:     1 test
```

## 🎮 Usage Examples

### Via Web UI
1. Open `web/public/index.html` in browser
2. Create character (Fighter/Rogue/Wizard)
3. Use quick action buttons or type commands
4. Save/load games with full state preservation

### Via API (curl)
```bash
# Create character
curl -X POST http://localhost:3000/api/game/new \
  -H "Content-Type: application/json" \
  -d '{"name":"Thorin","characterClass":"Fighter"}'

# Attack (use gameId from above)
curl -X POST http://localhost:3000/api/game/{gameId}/command \
  -H "Content-Type: application/json" \
  -d '{"type":"ATTACK","data":{"targetAC":15}}'

# Save game
curl -X POST http://localhost:3000/api/game/{gameId}/save \
  -H "Content-Type: application/json" \
  -d '{"filename":"my_save.json"}'
```

See **[docs/API.md](docs/API.md)** for complete API documentation.

## 📁 Project Structure

```
dnd/
├── docs/               # Documentation
│   ├── PLAN.md        # 3-phase implementation plan
│   ├── QUICKSTART.md  # Testing guide
│   ├── API.md         # API reference
│   └── RULES_REFERENCE.md  # D&D 5e coverage
├── rules/             # Pure game logic (no I/O)
│   ├── dice.ts        # Deterministic + random roller
│   ├── abilities.ts   # Checks, saves, skills
│   ├── combat.ts      # Attacks, damage, death saves
│   ├── rest.ts        # Short/long rest
│   └── __tests__/     # 92 unit tests
├── models/            # TypeScript domain types
├── content/           # Data files (classes, equipment)
├── persistence/       # Save/load with versioning
├── server/            # HTTP API + command handling
├── web/public/        # 3-panel web UI
└── saves/             # Saved games (created at runtime)
```

## 🎯 Design Principles

1. **Rules fidelity first** - All D&D 5e mechanics verifiable with tests
2. **Server-authoritative** - UI displays state, server enforces rules
3. **Deterministic testing** - Seeded dice for reproducible tests
4. **Separation of concerns** - Rules ≠ UI ≠ Persistence ≠ AI
5. **Incremental delivery** - Ship working vertical slices

## 🧪 Testing

```bash
# Run all tests
npm test

# Watch mode (for development)
npm run test:watch

# Coverage report
npm run test:coverage

# Build TypeScript
npm run build
```

**Current Coverage:** 104 tests, all passing ✅

## 📖 Documentation

- **[docs/PLAN.md](docs/PLAN.md)** - 3-phase roadmap with milestones
- **[docs/QUICKSTART.md](docs/QUICKSTART.md)** - Step-by-step testing guide
- **[docs/API.md](docs/API.md)** - Complete API reference
- **[docs/RULES_REFERENCE.md](docs/RULES_REFERENCE.md)** - D&D 5e implementation status
- **[VERIFICATION.md](VERIFICATION.md)** - Phase 1 test results

## ✨ Highlights

- **100% TypeScript** - Full type safety
- **Server-authoritative** - No client-side cheating possible
- **Deterministic tests** - Reproducible with seeded RNG
- **Versioned saves** - Forward-compatible JSON format
- **Event-driven** - Complete audit log of all actions
- **Modular architecture** - Clean separation of concerns
- **Zero dependencies** in rules engine - Pure logic

## 🎲 Commands Supported

- `ABILITY_CHECK` - Ability/skill checks with advantage/disadvantage
- `SAVING_THROW` - Saving throws
- `ATTACK` - Weapon attacks with critical hits
- `TAKE_DAMAGE` - HP management with temp HP
- `SHORT_REST` - Spend hit dice to recover HP
- `LONG_REST` - Full HP + half hit dice restored
- `EQUIP_WEAPON` / `EQUIP_ARMOR` - Equipment management

See API docs for full command reference.

## 🚢 Deployment

Phase 1 is **production-ready** for:
- Single-player text adventures
- D&D 5e rules testing
- Character management tools
- Educational rules engines

```bash
# Build for production
npm run build

# Start production server
NODE_ENV=production node dist/server/index.js
```

## 🔜 Roadmap

**Phase 2** (Next):
- Party management (up to 4 PCs)
- Initiative system and turn order
- Action economy (Action/Bonus/Reaction)
- Death saves and stabilization
- Expanded combat features

**Phase 3** (Future):
- AI narrator integration (GPT/Claude)
- Spellcasting system
- Monster stat blocks
- Dynamic world generation

## 🤝 Contributing

This is a demonstration project showcasing:
- Clean architecture patterns
- Test-driven development
- Domain-driven design
- Incremental delivery

Feel free to fork and extend for your own D&D projects!

## 📝 License

MIT

## 🎉 Acknowledgments

Built with rules fidelity as the primary goal. All D&D 5e mechanics sourced from the SRD (System Reference Document).

---

**Phase 1 Status: COMPLETE ✅**
104 tests passing | Server operational | Full vertical slice working
