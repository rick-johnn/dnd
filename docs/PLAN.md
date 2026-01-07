# D&D 5e Text-Adventure Engine - Implementation Plan

## A) Milestone Plan with Acceptance Criteria

### Phase 1: Rules Core (Solo) + Web UI (Read-only panels)
**Goal:** Working solo character system with web interface

**Milestones:**
1. **M1.1: Domain Models & Dice** (Days 1-2)
   - Character model with ability scores, HP, AC, proficiency
   - Equipment & Inventory models
   - Deterministic dice roller with advantage/disadvantage
   - **AC:** All unit tests pass for dice and ability calculations

2. **M1.2: Rules Engine Core** (Days 3-4)
   - Ability checks (with proficiency/advantage)
   - Attack rolls vs AC
   - Damage application
   - Short/long rest mechanics
   - **AC:** Rules tests demonstrate correct 5e mechanics

3. **M1.3: Persistence Layer** (Day 5)
   - JSON save/load with schema versioning
   - Game state serialization
   - **AC:** Can save mid-game and restore exact state

4. **M1.4: HTTP API** (Day 6)
   - Game creation/loading endpoints
   - Command processing endpoint
   - Event log system
   - **AC:** Postman/curl can execute full game loop

5. **M1.5: Web UI** (Days 7-8)
   - 3-panel layout (Character | Transcript | Inventory)
   - Real-time state updates
   - Command input box
   - **AC:** Can play full session through browser

**Phase 1 Complete When:**
- [ ] Create level 1 Fighter with starting equipment
- [ ] View character sheet with correct AC, HP, modifiers
- [ ] Roll ability check (STR check with proficiency)
- [ ] Make attack roll vs AC 15, apply damage
- [ ] Take short rest, spend hit dice
- [ ] Take long rest, restore HP and hit dice
- [ ] Save game to JSON file
- [ ] Load game and verify state matches
- [ ] All interactions work through web UI
- [ ] 80%+ code coverage on rules engine

---

### Phase 2: Encounter Loop + Party + Turn Tracker
**Goal:** Support 4-PC party with initiative and turn-based combat

**Milestones:**
1. **M2.1: Party System** (Days 9-10)
   - Party roster (up to 4 PCs)
   - Character switching
   - Shared inventory (optional) vs personal
   - **AC:** Can manage 4 distinct characters

2. **M2.2: Initiative & Turn Order** (Days 11-12)
   - Roll initiative for all participants
   - Sort and display turn order
   - Active turn tracking
   - "End Turn" command advances turn
   - **AC:** Turn order updates correctly, cycles properly

3. **M2.3: Action Economy** (Days 13-14)
   - Track Action/Bonus Action/Reaction per turn
   - Validate command legality ("already used action")
   - Reset economy on turn start
   - **AC:** Can't take 2 actions in one turn

4. **M2.4: Death Saves** (Day 15)
   - Auto-roll death saves when at 0 HP
   - Track successes/failures
   - Stabilization and death
   - **AC:** Character dies at 3 failures, stabilizes at 3 successes

5. **M2.5: UI Updates** (Days 16-17)
   - Turn indicator/highlight
   - Party roster display
   - Action economy indicators
   - Multi-target selection
   - **AC:** UI clearly shows whose turn and actions available

**Phase 2 Complete When:**
- [ ] Create party of 4 (Fighter, Rogue, Wizard, Cleric)
- [ ] Start combat encounter with 2 goblins
- [ ] Roll initiative, display turn order
- [ ] Execute full combat round (all PCs take turns)
- [ ] Reduce PC to 0 HP, roll death saves
- [ ] Stabilize dying PC
- [ ] End combat, distribute XP
- [ ] All rules tests pass
- [ ] UI accurately reflects game state at all times

---

### Phase 3: AI Narrator + World State
**Goal:** AI generates narrative and situations; engine adjudicates mechanics

**Milestones:**
1. **M3.1: AI Interface** (Days 18-19)
   - Define AI ↔ Engine contract
   - AI receives game state + event history
   - AI returns narrative + suggested mechanical events
   - **AC:** Clear separation between narrative and mechanics

2. **M3.2: World State** (Days 20-21)
   - Location/room tracking
   - NPC roster with stats
   - Quest/objective tracking
   - **AC:** Can navigate between rooms with state preservation

3. **M3.3: AI Narrator Integration** (Days 22-24)
   - Scene setting (room descriptions)
   - Outcome narration (attack hit/miss descriptions)
   - Dynamic encounters (AI proposes monsters, engine validates)
   - Loot generation (AI suggests, engine validates legality)
   - **AC:** AI enhances experience without violating rules

4. **M3.4: Validation & Safety** (Day 25)
   - Engine validates all AI suggestions before applying
   - Reject illegal actions (e.g., cast spell without slots)
   - Log validation failures for AI feedback
   - **AC:** Engine maintains rules authority

**Phase 3 Complete When:**
- [ ] AI describes dungeon entrance
- [ ] Player explores, AI narrates rooms
- [ ] AI proposes goblin ambush, engine runs combat
- [ ] AI narrates attack outcomes colorfully
- [ ] AI suggests loot, engine validates and applies
- [ ] Player levels up, AI provides story context
- [ ] No mechanical errors despite AI involvement
- [ ] Full playthrough of 3-room dungeon with combat & loot

---

## B) Module/Folder Structure

```
dnd/
├── docs/
│   ├── PLAN.md                    # This file
│   ├── RULES_REFERENCE.md         # What's implemented vs SRD
│   ├── API.md                     # API contract details
│   └── AI_NARRATOR_SPEC.md        # Phase 3 interface
│
├── rules/                          # Pure game logic (no I/O)
│   ├── __tests__/
│   │   ├── dice.test.ts
│   │   ├── abilities.test.ts
│   │   ├── combat.test.ts
│   │   ├── rest.test.ts
│   │   └── levelup.test.ts
│   ├── dice.ts                    # Deterministic roller
│   ├── abilities.ts               # Ability scores, mods, checks
│   ├── combat.ts                  # Attack rolls, damage, death saves
│   ├── conditions.ts              # Status effects (Phase 2+)
│   ├── rest.ts                    # Short/long rest mechanics
│   ├── levelup.ts                 # Level progression logic
│   └── index.ts
│
├── models/                         # Domain types
│   ├── Character.ts               # Character sheet
│   ├── Equipment.ts               # Weapons, armor, items
│   ├── GameState.ts               # Top-level state container
│   ├── Event.ts                   # Event log entries
│   ├── Party.ts                   # Phase 2: party roster
│   └── index.ts
│
├── content/                        # Data files (minimal v1)
│   ├── classes.json               # Fighter, Rogue, Wizard
│   ├── equipment.json             # Weapons, armor
│   ├── spells.json                # Phase 2+ (optional)
│   └── schema.json                # Content validation
│
├── persistence/                    # Save/load
│   ├── __tests__/
│   │   └── persistence.test.ts
│   ├── GameStateSerializer.ts     # JSON with versioning
│   └── index.ts
│
├── server/                         # HTTP API
│   ├── __tests__/
│   │   └── commands.test.ts
│   ├── api.ts                     # Express routes
│   ├── CommandHandler.ts          # Command → State changes
│   ├── GameManager.ts             # Session management
│   └── index.ts
│
├── web/                            # Frontend SPA
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   │   ├── CharacterPanel.tsx
│   │   │   ├── TranscriptPanel.tsx
│   │   │   ├── InventoryPanel.tsx
│   │   │   └── CommandInput.tsx
│   │   ├── api/
│   │   │   └── client.ts          # Fetch wrapper
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
│
├── package.json                    # Monorepo or npm workspaces
├── tsconfig.json
├── jest.config.js
└── README.md
```

---

## C) Minimal Domain Model (Key Types)

### Character.ts
```typescript
interface Character {
  id: string;
  name: string;
  class: CharacterClass;  // "Fighter" | "Rogue" | "Wizard"
  level: number;

  // Abilities
  abilityScores: {
    STR: number;
    DEX: number;
    CON: number;
    INT: number;
    WIS: number;
    CHA: number;
  };

  // Combat
  maxHP: number;
  currentHP: number;
  temporaryHP: number;
  armorClass: number;
  initiative: number;      // DEX mod
  speed: number;           // ft per turn

  // Proficiencies
  proficiencyBonus: number;
  savingThrowProficiencies: AbilityType[];
  skillProficiencies: Skill[];

  // Resources
  hitDice: {
    total: number;
    current: number;
    dieType: string;  // "d10", "d8", etc.
  };

  // Equipment
  equippedWeapon?: Weapon;
  equippedArmor?: Armor;
  inventory: Item[];
  currency: { cp: number; sp: number; gp: number; pp: number; };

  // Phase 2
  conditions: Condition[];
  deathSaves?: { successes: number; failures: number; };
  actionEconomy?: { action: boolean; bonus: boolean; reaction: boolean; };
}
```

### Equipment.ts
```typescript
interface Weapon {
  id: string;
  name: string;
  damage: string;        // "1d8", "2d6"
  damageType: DamageType;
  properties: WeaponProperty[];  // "finesse", "versatile", etc.
  proficiency: "simple" | "martial";
}

interface Armor {
  id: string;
  name: string;
  armorClass: number | "formula";  // 11 or "11+DEX" or "13+DEX(max2)"
  type: "light" | "medium" | "heavy" | "shield";
  stealthDisadvantage: boolean;
}

interface Item {
  id: string;
  name: string;
  quantity: number;
  weight?: number;
  description: string;
  equipped: boolean;
}
```

### GameState.ts
```typescript
interface GameState {
  version: string;  // "1.0.0"
  createdAt: number;
  lastModified: number;

  // Phase 1: Solo
  activeCharacter: Character;

  // Phase 2: Party
  party?: Character[];
  activeCharacterIndex?: number;
  encounterState?: EncounterState;

  // Event log (append-only)
  events: GameEvent[];

  // Phase 3
  worldState?: WorldState;
}

interface GameEvent {
  id: string;
  timestamp: number;
  type: EventType;  // "Narration" | "Roll" | "Damage" | "LevelUp" | "System"
  data: any;
  message: string;  // Human-readable
}

interface EncounterState {
  active: boolean;
  round: number;
  turnOrder: TurnEntry[];
  activeIndex: number;
}

interface TurnEntry {
  characterId: string;
  initiative: number;
}
```

---

## D) Command List (v1) with Examples

### Phase 1 Commands

#### 1. Character Creation
```json
{
  "type": "CREATE_CHARACTER",
  "data": {
    "name": "Thorin",
    "class": "Fighter",
    "abilityScores": { "STR": 16, "DEX": 14, "CON": 15, "INT": 10, "WIS": 12, "CHA": 8 },
    "equipment": ["longsword", "chain_mail", "shield", "explorers_pack"]
  }
}
```

#### 2. Ability Check
```json
{
  "type": "ABILITY_CHECK",
  "data": {
    "ability": "STR",
    "skill": "Athletics",  // optional
    "dc": 15,
    "advantage": false,
    "disadvantage": false
  }
}
```

#### 3. Attack
```json
{
  "type": "ATTACK",
  "data": {
    "targetAC": 15,
    "weapon": "longsword",  // or equipped weapon if omitted
    "advantage": false
  }
}
```

#### 4. Take Damage
```json
{
  "type": "TAKE_DAMAGE",
  "data": {
    "amount": 8,
    "type": "slashing"
  }
}
```

#### 5. Short Rest
```json
{
  "type": "SHORT_REST",
  "data": {
    "hitDiceToSpend": 1  // optional, can be 0
  }
}
```

#### 6. Long Rest
```json
{
  "type": "LONG_REST"
}
```

#### 7. Equip Item
```json
{
  "type": "EQUIP_ITEM",
  "data": {
    "itemId": "greatsword_001"
  }
}
```

#### 8. Save/Load
```json
{ "type": "SAVE_GAME", "data": { "filename": "thorin_session1" } }
{ "type": "LOAD_GAME", "data": { "filename": "thorin_session1" } }
```

### Phase 2 Commands (Additional)

#### 9. Roll Initiative
```json
{
  "type": "ROLL_INITIATIVE",
  "data": {
    "participants": ["pc1", "pc2", "goblin1", "goblin2"]
  }
}
```

#### 10. End Turn
```json
{ "type": "END_TURN" }
```

#### 11. Death Save
```json
{ "type": "DEATH_SAVE" }
```

---

## E) UI Wireframe Description

```
╔══════════════════════════════════════════════════════════════════════════╗
║                         D&D Text Adventure                                ║
╠═══════════════════╦══════════════════════════════╦═══════════════════════╣
║                   ║                              ║                       ║
║  LEFT PANEL       ║      CENTER PANEL            ║    RIGHT PANEL        ║
║  Character Sheet  ║      Adventure Log           ║    Inventory          ║
║                   ║                              ║                       ║
║ ┌───────────────┐ ║ ┌──────────────────────────┐ ║ ┌───────────────────┐║
║ │ Thorin        │ ║ │ [16:34:22] NARRATION     │ ║ │ Currency          │║
║ │ Fighter Lv 1  │ ║ │ You enter a dark cave... │ ║ │ 15 gp, 23 sp      │║
║ └───────────────┘ ║ │                          │ ║ └───────────────────┘║
║                   ║ │ [16:34:45] ROLL          │ ║                       ║
║ HP: 12/12         ║ │ Athletics check: 18      │ ║ ┌───────────────────┐║
║ AC: 18            ║ │ (1d20: 15 + 3)           │ ║ │ Equipped          │║
║ Speed: 30 ft      ║ │ Success! You climb up.   │ ║ │ ⚔ Longsword (1d8) │║
║                   ║ │                          │ ║ │ 🛡 Chain Mail (AC16)│║
║ STR: +3 [16]      ║ │ [16:35:12] ATTACK        │ ║ │ 🛡 Shield (+2 AC) │║
║ DEX: +2 [14]      ║ │ Attack roll: 19 vs AC 15 │ ║ └───────────────────┘║
║ CON: +2 [15]      ║ │ Hit! Damage: 6 slashing  │ ║                       ║
║ INT: +0 [10]      ║ │                          │ ║ ┌───────────────────┐║
║ WIS: +1 [12]      ║ │ [16:35:20] DAMAGE        │ ║ │ Backpack          │║
║ CHA: -1 [8]       ║ │ Goblin takes 6 damage    │ ║ │ • Torch (10)      │║
║                   ║ │                          │ ║ │ • Rations (5)     │║
║ Proficiency: +2   ║ │ [Scroll continues...]    │ ║ │ • Rope (50 ft)    │║
║                   ║ │                          │ ║ │ • Bedroll         │║
║ Saving Throws:    ║ └──────────────────────────┘ ║ │ [+] Add Item      │║
║ ✓ STR +5          ║                              ║ └───────────────────┘║
║ ✓ CON +4          ║ ┌──────────────────────────┐ ║                       ║
║                   ║ │ > Command:               │ ║ Weight: 45/150 lb    ║
║ Skills:           ║ │ attack goblin            │ ║                       ║
║ ✓ Athletics +5    ║ │ [Send] [Dice 🎲]        │ ║                       ║
║   Perception +1   ║ └──────────────────────────┘ ║                       ║
║                   ║                              ║                       ║
╠═══════════════════╩══════════════════════════════╩═══════════════════════╣
║ Phase 2 Addition: Turn Tracker Bar                                       ║
║ Turn 1, Round 1 | ► Thorin (17) | Goblin1 (14) | Goblin2 (9)           ║
║ Action: ✓ | Bonus: ✓ | Reaction: ✓              [End Turn]              ║
╚══════════════════════════════════════════════════════════════════════════╝
```

### Interaction Flow
1. User types command in input box
2. Client sends POST /api/game/command
3. Server validates → resolves → updates state → emits events
4. Response includes new state + events
5. UI updates all panels atomically
6. New events append to transcript (auto-scroll)

---

## F) API Contract Sketches

### 1. Create New Game
```http
POST /api/game/new
Content-Type: application/json

{
  "characterData": {
    "name": "Thorin",
    "class": "Fighter",
    "abilityScores": { "STR": 16, "DEX": 14, "CON": 15, "INT": 10, "WIS": 12, "CHA": 8 }
  }
}

Response 200:
{
  "gameId": "game_abc123",
  "state": { /* full GameState */ },
  "events": [
    { "id": "evt_1", "type": "System", "message": "Game created", "timestamp": 1704556800 }
  ]
}
```

### 2. Get Current State
```http
GET /api/game/{gameId}/state

Response 200:
{
  "state": { /* full GameState */ },
  "lastEventId": "evt_42"
}
```

### 3. Execute Command
```http
POST /api/game/{gameId}/command
Content-Type: application/json

{
  "command": {
    "type": "ATTACK",
    "data": { "targetAC": 15 }
  }
}

Response 200:
{
  "success": true,
  "state": { /* updated GameState */ },
  "events": [
    { "id": "evt_43", "type": "Roll", "message": "Attack roll: 19 (1d20: 17+2)", "data": {...} },
    { "id": "evt_44", "type": "Damage", "message": "Hit! Damage: 6 slashing", "data": {...} }
  ]
}

Response 400 (Invalid):
{
  "success": false,
  "error": "NO_WEAPON_EQUIPPED",
  "message": "Character has no equipped weapon"
}
```

### 4. Save Game
```http
POST /api/game/{gameId}/save
Content-Type: application/json

{
  "filename": "thorin_cave_session"
}

Response 200:
{
  "success": true,
  "filepath": "/saves/thorin_cave_session.json",
  "timestamp": 1704556800
}
```

### 5. Load Game
```http
POST /api/game/load
Content-Type: application/json

{
  "filename": "thorin_cave_session"
}

Response 200:
{
  "gameId": "game_xyz789",
  "state": { /* restored GameState */ },
  "events": [ /* all historical events */ ]
}
```

---

## G) Testing Strategy

### Test Pyramid
1. **Unit Tests (70%)**: Pure rules logic
2. **Integration Tests (20%)**: Command handlers + state
3. **E2E Tests (10%)**: Full API flow

### Representative Test Cases

#### Dice Tests (rules/__tests__/dice.test.ts)
```typescript
describe('Dice Roller', () => {
  test('deterministic mode produces repeatable results', () => {
    const roller1 = new DiceRoller({ seed: 12345 });
    const roller2 = new DiceRoller({ seed: 12345 });
    expect(roller1.roll('1d20')).toBe(roller2.roll('1d20'));
  });

  test('advantage takes higher of two rolls', () => {
    const roller = new DiceRoller({ seed: 42 });
    const result = roller.rollWithAdvantage('1d20');
    expect(result.rolls.length).toBe(2);
    expect(result.total).toBe(Math.max(...result.rolls));
  });

  test('parses complex dice expressions', () => {
    const roller = new DiceRoller();
    const result = roller.roll('2d6+3');
    expect(result.total).toBeGreaterThanOrEqual(5);  // min: 2+3
    expect(result.total).toBeLessThanOrEqual(15);    // max: 12+3
  });
});
```

#### Ability Tests (rules/__tests__/abilities.test.ts)
```typescript
describe('Ability Checks', () => {
  test('calculates ability modifier correctly', () => {
    expect(getAbilityModifier(10)).toBe(0);
    expect(getAbilityModifier(16)).toBe(3);
    expect(getAbilityModifier(8)).toBe(-1);
  });

  test('proficiency bonus increases at correct levels', () => {
    expect(getProficiencyBonus(1)).toBe(2);
    expect(getProficiencyBonus(5)).toBe(3);
    expect(getProficiencyBonus(9)).toBe(4);
    expect(getProficiencyBonus(17)).toBe(6);
  });

  test('skill check includes ability mod + proficiency when proficient', () => {
    const char: Character = {
      abilityScores: { STR: 16, ... },
      level: 3,
      skillProficiencies: ['Athletics']
    };
    const result = abilityCheck(char, 'STR', 'Athletics', 15);
    // Base roll + 3 (STR) + 2 (prof) = roll + 5
    expect(result.modifier).toBe(5);
  });
});
```

#### Combat Tests (rules/__tests__/combat.test.ts)
```typescript
describe('Combat Mechanics', () => {
  test('attack hits when roll + modifier >= AC', () => {
    const result = resolveAttack({
      attackBonus: 5,
      roll: 12,  // total 17
      targetAC: 15
    });
    expect(result.hit).toBe(true);
  });

  test('natural 20 is always a hit and doubles damage dice', () => {
    const result = resolveAttack({
      attackBonus: 0,
      roll: 20,
      targetAC: 25,
      damageDice: '1d8+3'
    });
    expect(result.hit).toBe(true);
    expect(result.critical).toBe(true);
    // Damage should be 2d8+3 (dice doubled, modifier not doubled)
  });

  test('natural 1 is always a miss', () => {
    const result = resolveAttack({
      attackBonus: 10,
      roll: 1,
      targetAC: 5
    });
    expect(result.hit).toBe(false);
  });

  test('applying damage reduces HP correctly', () => {
    const char: Character = { currentHP: 20, maxHP: 20, ... };
    applyDamage(char, 8);
    expect(char.currentHP).toBe(12);
  });

  test('excess damage does not reduce HP below 0', () => {
    const char: Character = { currentHP: 5, maxHP: 20, ... };
    applyDamage(char, 10);
    expect(char.currentHP).toBe(0);
  });
});
```

#### Rest Tests (rules/__tests__/rest.test.ts)
```typescript
describe('Rest Mechanics', () => {
  test('short rest allows spending hit dice to recover HP', () => {
    const char: Character = {
      currentHP: 5,
      maxHP: 20,
      hitDice: { total: 3, current: 3, dieType: 'd10' },
      abilityScores: { CON: 14, ... }  // +2 mod
    };

    shortRest(char, 2);  // spend 2 hit dice

    expect(char.hitDice.current).toBe(1);
    expect(char.currentHP).toBeGreaterThan(5);
    expect(char.currentHP).toBeLessThanOrEqual(20);
  });

  test('long rest restores all HP and half of hit dice', () => {
    const char: Character = {
      currentHP: 5,
      maxHP: 20,
      hitDice: { total: 4, current: 0, dieType: 'd10' }
    };

    longRest(char);

    expect(char.currentHP).toBe(20);
    expect(char.hitDice.current).toBe(2);  // 4 / 2 (min 1)
  });
});
```

#### Death Save Tests (Phase 2)
```typescript
describe('Death Saves', () => {
  test('character at 0 HP must roll death saves', () => {
    const char: Character = { currentHP: 0, ... };
    expect(requiresDeathSave(char)).toBe(true);
  });

  test('3 failures results in death', () => {
    const char: Character = {
      currentHP: 0,
      deathSaves: { successes: 1, failures: 2 }
    };

    rollDeathSave(char, 5);  // failure

    expect(char.deathSaves.failures).toBe(3);
    expect(isCharacterDead(char)).toBe(true);
  });

  test('3 successes stabilizes character', () => {
    const char: Character = {
      currentHP: 0,
      deathSaves: { successes: 2, failures: 1 }
    };

    rollDeathSave(char, 15);  // success

    expect(char.deathSaves.successes).toBe(3);
    expect(isStabilized(char)).toBe(true);
    expect(char.currentHP).toBe(0);  // stable but unconscious
  });

  test('natural 20 on death save restores 1 HP', () => {
    const char: Character = {
      currentHP: 0,
      deathSaves: { successes: 1, failures: 1 }
    };

    rollDeathSave(char, 20);  // natural 20

    expect(char.currentHP).toBe(1);
  });
});
```

### Coverage Goals
- **Rules Engine**: 90%+ line coverage
- **Models**: 80%+ (mostly data structures)
- **API Handlers**: 85%+ (all error paths)
- **UI**: 60%+ (focus on logic, not rendering)

### CI/CD
- Run tests on every commit
- Block merge if tests fail
- Generate coverage reports
- Lint TypeScript for consistency

---

## H) AI Narrator Interface Spec (Deferred to Phase 3)

### Design Principles
1. **AI proposes, Engine validates, Engine executes**
2. AI NEVER directly modifies game state
3. AI receives full context (state + events) but operates through commands
4. Engine logs validation failures to help AI learn

### Interface Contract

```typescript
interface AIRequest {
  gameState: GameState;
  recentEvents: GameEvent[];  // last N events
  prompt: string;  // player's action or "continue narration"
}

interface AIResponse {
  narration: string;  // Descriptive text (always included)
  suggestedCommands?: Command[];  // Mechanical proposals
  environmentChanges?: {
    newNPCs?: NPC[];
    loot?: Item[];
    roomDescription?: string;
  };
}

interface ValidationResult {
  valid: boolean;
  command?: Command;  // if valid, resolved command
  error?: string;     // if invalid, reason
}
```

### Example Flow

1. **Player input**: "I attack the goblin"

2. **Engine → AI**:
```json
{
  "gameState": { /* current state */ },
  "recentEvents": [ /* last 5 events */ ],
  "prompt": "Player attacks goblin"
}
```

3. **AI → Engine**:
```json
{
  "narration": "You swing your longsword at the goblin!",
  "suggestedCommands": [
    { "type": "ATTACK", "data": { "targetAC": 15, "weapon": "longsword" } }
  ]
}
```

4. **Engine validates**:
   - Character has longsword equipped? ✓
   - Has action available? ✓
   - Target AC = 15 is legal? ✓

5. **Engine executes**:
   - Rolls attack: 17 (hit!)
   - Rolls damage: 6 slashing
   - Updates state
   - Emits events

6. **Engine → AI** (outcome narration):
```json
{
  "gameState": { /* updated */ },
  "recentEvents": [
    { "type": "Attack", "message": "Hit! 6 slashing damage" }
  ],
  "prompt": "Describe attack outcome"
}
```

7. **AI → Player**:
```json
{
  "narration": "Your blade bites deep into the goblin's shoulder. It shrieks in pain and staggers backward, green blood dripping from the wound."
}
```

### Validation Rules
- AI cannot give items that don't exist in content packs
- AI cannot grant XP outside of encounter resolution
- AI cannot force ability score changes
- AI cannot skip death saves
- AI cannot violate action economy

### Safety Checks
- Max items per loot suggestion: 5
- Max gold per loot: 1000 gp × party level
- NPC stat blocks must match CR guidelines
- Room descriptions < 500 words

---

## Summary

This plan provides:
- **Clear milestones** with acceptance criteria
- **Modular architecture** for separation of concerns
- **Explicit domain model** for type safety
- **Command-based API** for server authority
- **3-panel UI** with clean boundaries
- **Comprehensive testing** strategy
- **AI narrator contract** (Phase 3) with validation

**Next Step:** Implement Phase 1 vertical slice with full stack working end-to-end.
