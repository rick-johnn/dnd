import { v4 as uuidv4 } from 'uuid';
import {
  Character,
  CharacterClass,
  AbilityScores,
  Skill,
  AbilityType
} from '../models/Character';
import { Item } from '../models/Equipment';
import { getAbilityModifier, getProficiencyBonus } from './abilities';

import classesData from '../content/classes.json';
import equipmentData from '../content/equipment.json';

interface ClassDefinition {
  name: string;
  hitDie: string;
  primaryAbility: AbilityType[];
  savingThrowProficiencies: AbilityType[];
  skillChoices: {
    choose: number;
    from: Skill[];
  };
  armorProficiencies: string[];
  weaponProficiencies: string[];
  startingEquipment: {
    default: string[];
    currency: { gp: number };
  };
}

/**
 * Calculate starting HP for level 1 character
 * Starting HP = max hit die + CON modifier
 */
function calculateStartingHP(hitDie: string, conScore: number): number {
  const dieSize = parseInt(hitDie.replace('d', ''), 10);
  const conMod = getAbilityModifier(conScore);
  return dieSize + conMod;
}

/**
 * Calculate Armor Class based on equipped armor and DEX
 */
function calculateArmorClass(
  equippedArmorId: string | undefined,
  equippedShield: boolean,
  dexScore: number
): number {
  const dexMod = getAbilityModifier(dexScore);
  let baseAC = 10 + dexMod;  // Unarmored

  if (equippedArmorId) {
    const armor = (equipmentData.armor as any)[equippedArmorId];
    if (armor) {
      const acFormula = armor.armorClass;

      if (acFormula === '+2') {
        // Shield - already handled below
      } else if (typeof acFormula === 'number') {
        baseAC = acFormula;
      } else if (acFormula.includes('DEX(max2)')) {
        const base = parseInt(acFormula.split('+')[0], 10);
        baseAC = base + Math.min(2, dexMod);
      } else if (acFormula.includes('DEX')) {
        const base = parseInt(acFormula.split('+')[0], 10);
        baseAC = base + dexMod;
      } else {
        baseAC = parseInt(acFormula, 10);
      }
    }
  }

  if (equippedShield) {
    baseAC += 2;
  }

  return baseAC;
}

/**
 * Convert equipment IDs to Item objects
 */
function loadItems(itemIds: string[]): Item[] {
  const items: Item[] = [];
  const itemCounts = new Map<string, number>();

  // Count occurrences of each item
  itemIds.forEach(id => {
    itemCounts.set(id, (itemCounts.get(id) || 0) + 1);
  });

  itemCounts.forEach((quantity, id) => {
    // Check weapons
    if ((equipmentData.weapons as any)[id]) {
      const weaponData = (equipmentData.weapons as any)[id];
      items.push({
        id: uuidv4(),
        name: weaponData.name,
        type: 'weapon',
        quantity,
        weight: weaponData.weight,
        cost: weaponData.cost,
        description: `${weaponData.damage} ${weaponData.damageType} damage`,
        weaponData
      });
    }
    // Check armor
    else if ((equipmentData.armor as any)[id]) {
      const armorData = (equipmentData.armor as any)[id];
      items.push({
        id: uuidv4(),
        name: armorData.name,
        type: 'armor',
        quantity,
        weight: armorData.weight,
        cost: armorData.cost,
        description: `AC ${armorData.armorClass}`,
        armorData
      });
    }
    // Check gear
    else if ((equipmentData.gear as any)[id]) {
      const gearData = (equipmentData.gear as any)[id];
      items.push({
        id: uuidv4(),
        name: gearData.name,
        type: 'gear',
        quantity,
        weight: gearData.weight,
        cost: gearData.cost,
        description: gearData.description
      });
    }
  });

  return items;
}

/**
 * Create a new level 1 character
 */
export function createCharacter(
  name: string,
  characterClass: CharacterClass,
  abilityScores: AbilityScores,
  skillChoices?: Skill[],
  portrait?: string
): { character: Character; items: Item[] } {
  const classData = (classesData as any)[characterClass] as ClassDefinition;

  if (!classData) {
    throw new Error(`Unknown class: ${characterClass}`);
  }

  const level = 1;
  const proficiencyBonus = getProficiencyBonus(level);
  const conMod = getAbilityModifier(abilityScores.CON);
  const maxHP = calculateStartingHP(classData.hitDie, abilityScores.CON);

  // Handle skill proficiencies
  let skillProficiencies: Skill[] = [];
  if (skillChoices && skillChoices.length > 0) {
    // Validate choices
    if (skillChoices.length !== classData.skillChoices.choose) {
      throw new Error(
        `Must choose exactly ${classData.skillChoices.choose} skills for ${characterClass}`
      );
    }

    const invalidSkills = skillChoices.filter(
      skill => !classData.skillChoices.from.includes(skill)
    );
    if (invalidSkills.length > 0) {
      throw new Error(`Invalid skill choices: ${invalidSkills.join(', ')}`);
    }

    skillProficiencies = skillChoices;
  } else {
    // Use defaults (first N skills from the list)
    skillProficiencies = classData.skillChoices.from.slice(0, classData.skillChoices.choose);
  }

  // Load starting equipment
  const items = loadItems(classData.startingEquipment.default);
  const itemIds = items.map(item => item.id);

  // Find default weapon and armor
  let equippedWeapon: string | undefined;
  let equippedArmor: string | undefined;
  let equippedShield = false;

  items.forEach(item => {
    if (item.type === 'weapon' && !equippedWeapon) {
      equippedWeapon = item.id;
    } else if (item.type === 'armor') {
      if (item.armorData?.type === 'shield') {
        equippedShield = true;
      } else if (!equippedArmor) {
        equippedArmor = item.id;
      }
    }
  });

  const armorClass = calculateArmorClass(
    equippedArmor,
    equippedShield,
    abilityScores.DEX
  );

  const character: Character = {
    id: uuidv4(),
    name,
    class: characterClass,
    level,
    portrait,  // Optional character portrait
    abilityScores,
    maxHP,
    currentHP: maxHP,
    temporaryHP: 0,
    armorClass,
    speed: 30,  // Standard speed for most races
    proficiencyBonus,
    savingThrowProficiencies: classData.savingThrowProficiencies,
    skillProficiencies,
    hitDice: {
      total: level,
      current: level,
      dieType: classData.hitDie
    },
    equippedWeapon,
    equippedArmor,
    equippedShield,
    inventory: itemIds,
    currency: {
      cp: 0,
      sp: 0,
      gp: classData.startingEquipment.currency.gp,
      pp: 0
    }
  };

  return { character, items };
}

/**
 * Standard Array ability scores (for quick character creation)
 */
export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

/**
 * Create a character with standard array applied to suggested abilities
 */
export function createCharacterWithStandardArray(
  name: string,
  characterClass: CharacterClass,
  skillChoices?: Skill[]
): { character: Character; items: Item[] } {
  const classData = (classesData as any)[characterClass] as ClassDefinition;

  // Assign standard array based on class
  let abilityScores: AbilityScores;

  switch (characterClass) {
    case 'Fighter':
      // STR, CON, DEX, WIS, INT, CHA
      abilityScores = {
        STR: 15,
        DEX: 14,
        CON: 13,
        INT: 10,
        WIS: 12,
        CHA: 8
      };
      break;

    case 'Rogue':
      // DEX, INT, CON, WIS, STR, CHA
      abilityScores = {
        STR: 8,
        DEX: 15,
        CON: 13,
        INT: 14,
        WIS: 12,
        CHA: 10
      };
      break;

    case 'Wizard':
      // INT, DEX, CON, WIS, CHA, STR
      abilityScores = {
        STR: 8,
        DEX: 14,
        CON: 13,
        INT: 15,
        WIS: 12,
        CHA: 10
      };
      break;

    default:
      throw new Error(`Unknown class: ${characterClass}`);
  }

  return createCharacter(name, characterClass, abilityScores, skillChoices);
}
