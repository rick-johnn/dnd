export type DamageType =
  | 'slashing'
  | 'piercing'
  | 'bludgeoning'
  | 'fire'
  | 'cold'
  | 'lightning'
  | 'acid'
  | 'poison'
  | 'radiant'
  | 'necrotic'
  | 'force'
  | 'psychic'
  | 'thunder';

export type WeaponProperty =
  | 'light'
  | 'finesse'
  | 'thrown'
  | 'two-handed'
  | 'versatile'
  | 'ammunition'
  | 'loading'
  | 'heavy'
  | 'reach'
  | 'special';

export interface Weapon {
  id: string;
  name: string;
  damage: string;        // e.g., "1d8", "2d6"
  damageType: DamageType;
  properties: WeaponProperty[];
  proficiency: 'simple' | 'martial';
  range?: {
    normal: number;      // feet
    long?: number;       // feet (for ranged weapons)
  };
  weight: number;        // lbs
  cost: number;          // gp
  versatileDamage?: string;  // e.g., "1d10" for longsword when two-handed
}

export type ArmorType = 'light' | 'medium' | 'heavy' | 'shield';

export interface Armor {
  id: string;
  name: string;
  type: ArmorType;
  armorClass: number | string;  // 11 or "11+DEX" or "13+DEX(max2)"
  stealthDisadvantage: boolean;
  weight: number;        // lbs
  cost: number;          // gp
  strengthRequirement?: number;  // e.g., 15 for plate armor
}

export interface Item {
  id: string;
  name: string;
  type: 'weapon' | 'armor' | 'gear' | 'consumable';
  quantity: number;
  weight: number;        // lbs per unit
  cost: number;          // gp per unit
  description: string;
  equipped?: boolean;
  consumable?: boolean;

  // Type-specific data
  weaponData?: Weapon;
  armorData?: Armor;
}

export interface InventoryState {
  items: Item[];
  currency: {
    cp: number;
    sp: number;
    gp: number;
    pp: number;
  };
  totalWeight: number;
  capacity: number;  // STR * 15 (variant encumbrance not implemented yet)
}
