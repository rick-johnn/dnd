import { v4 as uuidv4 } from 'uuid';
import { GameState } from '../models/GameState';
import { Item, Weapon } from '../models/Equipment';
import { GameEvent, AttackEventData, DamageEventData, RestEventData } from '../models/Event';
import {
  performAbilityCheck,
  performSkillCheck,
  performSavingThrow
} from '../rules/abilities';
import {
  performAttack,
  applyDamage,
  rollDamage
} from '../rules/combat';
import { shortRest, longRest } from '../rules/rest';
import { Skill, AbilityType } from '../models/Character';

export interface Command {
  type: string;
  data?: any;
}

export interface CommandResult {
  success: boolean;
  gameState: GameState;
  newEvents: GameEvent[];
  error?: string;
}

/**
 * Process a command and update game state
 */
export function executeCommand(
  command: Command,
  gameState: GameState,
  items: Item[]
): CommandResult {
  const newEvents: GameEvent[] = [];

  try {
    switch (command.type) {
      case 'ABILITY_CHECK':
        return handleAbilityCheck(command, gameState, newEvents);

      case 'SKILL_CHECK':
        return handleSkillCheck(command, gameState, newEvents);

      case 'SAVING_THROW':
        return handleSavingThrow(command, gameState, newEvents);

      case 'ATTACK':
        return handleAttack(command, gameState, items, newEvents);

      case 'TAKE_DAMAGE':
        return handleTakeDamage(command, gameState, newEvents);

      case 'SHORT_REST':
        return handleShortRest(command, gameState, newEvents);

      case 'LONG_REST':
        return handleLongRest(command, gameState, newEvents);

      case 'EQUIP_WEAPON':
        return handleEquipWeapon(command, gameState, items, newEvents);

      case 'EQUIP_ARMOR':
        return handleEquipArmor(command, gameState, items, newEvents);

      default:
        return {
          success: false,
          gameState,
          newEvents,
          error: `Unknown command type: ${command.type}`
        };
    }
  } catch (error) {
    return {
      success: false,
      gameState,
      newEvents,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

function createEvent(type: GameEvent['type'], message: string, data?: any): GameEvent {
  return {
    id: uuidv4(),
    timestamp: Date.now(),
    type,
    message,
    data
  };
}

function handleAbilityCheck(
  command: Command,
  gameState: GameState,
  newEvents: GameEvent[]
): CommandResult {
  const { ability, dc, advantage, disadvantage } = command.data;

  const result = performAbilityCheck(
    gameState.activeCharacter,
    ability as AbilityType,
    dc,
    advantage,
    disadvantage
  );

  const message = `${ability} check: ${result.roll.total} (${result.roll.formula}) vs DC ${dc} - ${
    result.success ? 'SUCCESS' : 'FAILURE'
  }`;

  newEvents.push(createEvent('Roll', message, result));

  gameState.events.push(...newEvents);
  gameState.lastEventId = newEvents[newEvents.length - 1].id;
  gameState.lastModified = Date.now();

  return { success: true, gameState, newEvents };
}

function handleSkillCheck(
  command: Command,
  gameState: GameState,
  newEvents: GameEvent[]
): CommandResult {
  const { skill, dc, advantage, disadvantage } = command.data;

  const result = performSkillCheck(
    gameState.activeCharacter,
    skill as Skill,
    dc,
    advantage,
    disadvantage
  );

  const message = `${skill} check: ${result.roll.total} (${result.roll.formula}) vs DC ${dc} - ${
    result.success ? 'SUCCESS' : 'FAILURE'
  }`;

  newEvents.push(createEvent('Roll', message, result));

  gameState.events.push(...newEvents);
  gameState.lastEventId = newEvents[newEvents.length - 1].id;
  gameState.lastModified = Date.now();

  return { success: true, gameState, newEvents };
}

function handleSavingThrow(
  command: Command,
  gameState: GameState,
  newEvents: GameEvent[]
): CommandResult {
  const { ability, dc, advantage, disadvantage } = command.data;

  const result = performSavingThrow(
    gameState.activeCharacter,
    ability as AbilityType,
    dc,
    advantage,
    disadvantage
  );

  const message = `${ability} save: ${result.roll.total} (${result.roll.formula}) vs DC ${dc} - ${
    result.success ? 'SUCCESS' : 'FAILURE'
  }`;

  newEvents.push(createEvent('Roll', message, result));

  gameState.events.push(...newEvents);
  gameState.lastEventId = newEvents[newEvents.length - 1].id;
  gameState.lastModified = Date.now();

  return { success: true, gameState, newEvents };
}

function handleAttack(
  command: Command,
  gameState: GameState,
  items: Item[],
  newEvents: GameEvent[]
): CommandResult {
  const { targetAC, advantage, disadvantage } = command.data;
  const character = gameState.activeCharacter;

  // Get equipped weapon
  if (!character.equippedWeapon) {
    return {
      success: false,
      gameState,
      newEvents,
      error: 'No weapon equipped'
    };
  }

  const weaponItem = items.find(i => i.id === character.equippedWeapon);
  if (!weaponItem || !weaponItem.weaponData) {
    return {
      success: false,
      gameState,
      newEvents,
      error: 'Equipped weapon not found'
    };
  }

  const weapon = weaponItem.weaponData as Weapon;

  // Perform attack
  const attackResult = performAttack(character, weapon, targetAC, advantage, disadvantage);

  const attackMessage = `Attack with ${weapon.name}: ${attackResult.roll.total} (${
    attackResult.roll.formula
  }) vs AC ${targetAC} - ${attackResult.hit ? 'HIT' : 'MISS'}${
    attackResult.critical ? ' (CRITICAL!)' : ''
  }`;

  const attackEventData: AttackEventData = {
    attackerId: character.id,
    weaponName: weapon.name,
    attackRoll: attackResult.roll,
    hit: attackResult.hit,
    critical: attackResult.critical,
    targetAC
  };

  newEvents.push(createEvent('Attack', attackMessage, attackEventData));

  if (attackResult.hit && attackResult.damageRoll) {
    const damageMessage = `Damage: ${attackResult.damageRoll.total} ${weapon.damageType}${
      attackResult.critical ? ' (critical damage!)' : ''
    }`;

    newEvents.push(createEvent('Damage', damageMessage, {
      damageRoll: attackResult.damageRoll,
      damageType: weapon.damageType
    }));
  }

  gameState.events.push(...newEvents);
  gameState.lastEventId = newEvents[newEvents.length - 1].id;
  gameState.lastModified = Date.now();

  return { success: true, gameState, newEvents };
}

function handleTakeDamage(
  command: Command,
  gameState: GameState,
  newEvents: GameEvent[]
): CommandResult {
  const { amount, type } = command.data;
  const character = gameState.activeCharacter;

  const result = applyDamage(character, amount);

  const message = `${character.name} takes ${amount} ${type || ''} damage. HP: ${
    result.newHP
  }/${character.maxHP}${
    result.temporaryHPAbsorbed > 0 ? ` (${result.temporaryHPAbsorbed} absorbed by temp HP)` : ''
  }`;

  const eventData: DamageEventData = {
    targetId: character.id,
    amount,
    type,
    damageRoll: result.roll,
    remainingHP: result.newHP,
    temporaryHPAbsorbed: result.temporaryHPAbsorbed
  };

  newEvents.push(createEvent('Damage', message, eventData));

  if (result.newHP === 0) {
    newEvents.push(createEvent('System', `${character.name} is unconscious!`, {}));
  }

  gameState.events.push(...newEvents);
  gameState.lastEventId = newEvents[newEvents.length - 1].id;
  gameState.lastModified = Date.now();

  return { success: true, gameState, newEvents };
}

function handleShortRest(
  command: Command,
  gameState: GameState,
  newEvents: GameEvent[]
): CommandResult {
  const { hitDiceToSpend } = command.data || { hitDiceToSpend: 0 };
  const character = gameState.activeCharacter;

  const result = shortRest(character, hitDiceToSpend);

  let message = `${character.name} takes a short rest.`;
  if (result.hitDiceSpent > 0) {
    message += ` Spent ${result.hitDiceSpent} hit dice (${result.hitDiceRolls.join(
      ', '
    )}) and restored ${result.hpRestored} HP. HP: ${result.newHP}/${character.maxHP}`;
  } else {
    message += ' No hit dice spent.';
  }

  const eventData: RestEventData = {
    type: 'short',
    hitDiceSpent: result.hitDiceSpent,
    hitDiceRolls: result.hitDiceRolls,
    hpRestored: result.hpRestored
  };

  newEvents.push(createEvent('Rest', message, eventData));

  gameState.events.push(...newEvents);
  gameState.lastEventId = newEvents[newEvents.length - 1].id;
  gameState.lastModified = Date.now();

  return { success: true, gameState, newEvents };
}

function handleLongRest(
  command: Command,
  gameState: GameState,
  newEvents: GameEvent[]
): CommandResult {
  const character = gameState.activeCharacter;

  const result = longRest(character);

  const message = `${character.name} takes a long rest. Restored ${result.hpRestored} HP and ${result.hitDiceRestored} hit dice. HP: ${result.newHP}/${character.maxHP}, Hit Dice: ${result.newHitDiceCurrent}/${character.hitDice.total}`;

  const eventData: RestEventData = {
    type: 'long',
    hpRestored: result.hpRestored,
    hitDiceRestored: result.hitDiceRestored
  };

  newEvents.push(createEvent('Rest', message, eventData));

  gameState.events.push(...newEvents);
  gameState.lastEventId = newEvents[newEvents.length - 1].id;
  gameState.lastModified = Date.now();

  return { success: true, gameState, newEvents };
}

function handleEquipWeapon(
  command: Command,
  gameState: GameState,
  items: Item[],
  newEvents: GameEvent[]
): CommandResult {
  const { itemId } = command.data;
  const character = gameState.activeCharacter;

  const item = items.find(i => i.id === itemId);
  if (!item || item.type !== 'weapon') {
    return {
      success: false,
      gameState,
      newEvents,
      error: 'Invalid weapon item'
    };
  }

  character.equippedWeapon = itemId;

  const message = `${character.name} equipped ${item.name}`;
  newEvents.push(createEvent('EquipmentChange', message, { itemId, slot: 'weapon' }));

  gameState.events.push(...newEvents);
  gameState.lastEventId = newEvents[newEvents.length - 1].id;
  gameState.lastModified = Date.now();

  return { success: true, gameState, newEvents };
}

function handleEquipArmor(
  command: Command,
  gameState: GameState,
  items: Item[],
  newEvents: GameEvent[]
): CommandResult {
  const { itemId } = command.data;
  const character = gameState.activeCharacter;

  const item = items.find(i => i.id === itemId);
  if (!item || item.type !== 'armor') {
    return {
      success: false,
      gameState,
      newEvents,
      error: 'Invalid armor item'
    };
  }

  character.equippedArmor = itemId;

  const message = `${character.name} equipped ${item.name}`;
  newEvents.push(createEvent('EquipmentChange', message, { itemId, slot: 'armor' }));

  gameState.events.push(...newEvents);
  gameState.lastEventId = newEvents[newEvents.length - 1].id;
  gameState.lastModified = Date.now();

  return { success: true, gameState, newEvents };
}
