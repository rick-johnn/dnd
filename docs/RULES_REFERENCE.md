# D&D 5e Rules Reference - Implementation Status

This document tracks which D&D 5e SRD rules are implemented vs planned vs excluded.

## ✅ Implemented (Phase 1)

### Core Mechanics
- [x] Ability scores (3-20 range)
- [x] Ability modifiers ((score - 10) / 2)
- [x] Proficiency bonus by level (PHB p15)
- [x] Advantage/disadvantage (roll 2d20, take higher/lower)
- [x] Difficulty Classes (DC)

### Ability Checks
- [x] d20 + ability modifier
- [x] d20 + ability modifier + proficiency (if proficient in skill)
- [x] Success/failure vs DC

### Combat (Basic)
- [x] Attack rolls: d20 + ability mod + proficiency (if proficient)
- [x] Hit when attack roll >= target AC
- [x] Critical hit on natural 20 (auto-hit, double damage dice)
- [x] Critical miss on natural 1 (auto-miss)
- [x] Damage rolls (e.g., 1d8+STR)
- [x] Critical damage (double dice, not modifier)
- [x] HP reduction
- [x] Temporary HP (absorbed first, doesn't stack)

### Rest
- [x] Short rest: spend hit dice, recover HP (1 hour)
- [x] Long rest: recover all HP, recover half hit dice (minimum 1), reset abilities (8 hours)

### Character Progression
- [x] Level 1 character creation
- [x] Starting equipment by class
- [x] Starting HP = max hit die + CON mod
- [x] Proficiency bonus scaling (+2 at lvl 1-4, +3 at 5-8, etc.)

### Classes (Minimal)
- [x] Fighter (basic)
  - Hit die: d10
  - Proficiencies: All armor, shields, simple/martial weapons, STR & CON saves
  - Skills: Choose 2 from Acrobatics, Animal Handling, Athletics, History, Insight, Intimidation, Perception, Survival
- [x] Rogue (basic)
  - Hit die: d8
  - Proficiencies: Light armor, simple weapons, hand crossbows, longswords, rapiers, shortswords, DEX & INT saves
  - Skills: Choose 4 from Acrobatics, Athletics, Deception, Insight, Intimidation, Investigation, Perception, Performance, Persuasion, Sleight of Hand, Stealth
- [x] Wizard (basic)
  - Hit die: d6
  - Proficiencies: Daggers, darts, slings, quarterstaffs, light crossbows, INT & WIS saves
  - Skills: Choose 2 from Arcana, History, Insight, Investigation, Medicine, Religion

### Equipment (Minimal)
- [x] Weapons: Club, Dagger, Longsword, Greatsword, Shortbow, Longbow
- [x] Armor: Leather, Chain Mail, Plate
- [x] Shields (+2 AC)
- [x] Basic adventuring gear (rope, torches, rations, etc.)

---

## 🚧 Planned (Phase 2)

### Combat (Advanced)
- [ ] Initiative rolls and turn order
- [ ] Action economy (Action, Bonus Action, Reaction, Movement)
- [ ] Multiple attacks (Extra Attack feature)
- [ ] Opportunity attacks
- [ ] Death saves (3 successes = stable, 3 failures = dead)
- [ ] Stabilization (DC 10 Medicine check)
- [ ] Healing (restore HP)

### Conditions
- [ ] Prone (advantage on melee attacks against, disadvantage on ranged)
- [ ] Grappled (speed 0)
- [ ] Restrained (disadvantage on attacks, advantage on attacks against)
- [ ] Unconscious (at 0 HP)
- [ ] Frightened, Charmed, Poisoned, etc. (as needed)

### Party System
- [ ] Multiple PCs (up to 4)
- [ ] Shared turn order
- [ ] Party inventory (optional)

### Experience & Leveling
- [ ] XP awards by CR
- [ ] Level-up triggers
- [ ] HP increase (roll hit die + CON mod)
- [ ] ASI (Ability Score Improvement) at levels 4, 8, 12, 16, 19

### Class Features (Expanded)
- [ ] Fighter: Second Wind, Action Surge, Fighting Style
- [ ] Rogue: Sneak Attack, Cunning Action, Uncanny Dodge
- [ ] Wizard: Spellcasting (Cantrips + Spells Known)

---

## 🔮 Planned (Phase 3)

### Spellcasting
- [ ] Spell slots by level
- [ ] Spell preparation (Wizard)
- [ ] Cantrips (at-will)
- [ ] Concentration
- [ ] Spell save DC: 8 + proficiency + ability mod
- [ ] Spell attack bonus: proficiency + ability mod
- [ ] Basic spell list (5-10 spells to start)

### Monster Manual (Minimal)
- [ ] Goblin (CR 1/4)
- [ ] Wolf (CR 1/4)
- [ ] Orc (CR 1/2)
- [ ] Ogre (CR 2)
- [ ] Basic stat blocks with actions

### World & Exploration
- [ ] Room/location tracking
- [ ] Traps (Perception to notice, DEX save to avoid)
- [ ] Locked doors (Thieves' Tools check)
- [ ] Stealth (DEX Stealth vs passive Perception)

---

## ❌ Explicitly Excluded (v1)

### Not Implementing
- [ ] Feats (ASI only)
- [ ] Multiclassing
- [ ] Races/Species beyond basic stat adjustments (assume human for v1)
- [ ] Alignment tracking
- [ ] Encumbrance (optional rule)
- [ ] Inspiration
- [ ] Exhaustion
- [ ] Mounted combat
- [ ] Underwater combat
- [ ] Flying
- [ ] Magic items (Phase 3+ only)
- [ ] Crafting
- [ ] Downtime activities
- [ ] Advanced class features (subclasses deferred)

---

## 📐 Rules Interpretations & Simplifications

### Rounding
- Always round down (per SRD)

### Temporary HP
- Does not stack (take highest)
- Lost first before real HP

### Death
- At 0 HP: unconscious and making death saves (Phase 2)
- Phase 1: dropping to 0 HP is narrative fail state

### Ability Score Generation
- Phase 1: Standard Array (15, 14, 13, 12, 10, 8) or Point Buy
- No rolling for stats initially (determinism for testing)

### Starting Equipment
- Use class-specific starting packs (simplified)
- No "choose between A or B" prompts in Phase 1
- Default sensible loadout

### Skill Checks
- DC 10: Easy
- DC 15: Medium
- DC 20: Hard
- DC 25: Very Hard
- DC 30: Nearly Impossible

---

## 🎲 Dice Mechanics

### Deterministic Mode (Testing)
- Seeded PRNG for reproducible results
- All tests use fixed seeds

### Random Mode (Gameplay)
- Cryptographically secure random (crypto.randomInt)
- Display individual die results + modifiers

### Dice Notation Parser
Supports:
- `1d20` - single die
- `2d6+3` - multiple dice with modifier
- `1d8+DEX` - dice with ability reference (resolved at runtime)

---

## Version History

### v1.0.0 (Phase 1 - Current)
- Solo character
- Basic combat (attack, damage, HP)
- Ability checks
- Short/long rest
- 3 classes (Fighter, Rogue, Wizard) - basic
- Minimal equipment

### v2.0.0 (Phase 2 - Planned)
- Party of 4
- Initiative & turn order
- Action economy
- Death saves
- Conditions
- Expanded class features

### v3.0.0 (Phase 3 - Future)
- AI narrator integration
- Basic spellcasting
- Monster encounters
- World exploration

---

## References

- [D&D 5e SRD](https://dnd.wizards.com/resources/systems-reference-document)
- [Basic Rules PDF](https://media.wizards.com/2018/dnd/downloads/DnD_BasicRules_2018.pdf)
- [Roll20 SRD](https://roll20.net/compendium/dnd5e/Index:Rules)
