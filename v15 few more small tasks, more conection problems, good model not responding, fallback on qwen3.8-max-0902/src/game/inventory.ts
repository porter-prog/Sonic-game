// EXPANSION v5: Inventory, key items, and a buildable/raidable world-state simulation.
export type ItemId =
  | "rings" | "chilidog" | "parts" | "tool" | "blueprint" | "gem" | "fish"
  | "apple" | "flower" | "cookie" | "chaosdrive" | "solcharm" | "psychiccore"
  | "emeraldshard" | "badnikcore" | "keycard" | "wrench" | "lure"
  | "shield" | "shoes" | "invinc" | "boosttank";

export interface ItemDef { id: ItemId; name: string; icon: string; kind: "junk" | "food" | "tech" | "key" | "power" }

export const ITEMS: Record<ItemId, ItemDef> = {
  rings:        { id: "rings",        name: "Golden Rings",     icon: "💍", kind: "junk" },
  chilidog:     { id: "chilidog",     name: "Chili Dog",        icon: "🌭", kind: "food" },
  parts:        { id: "parts",        name: "Spare Parts",      icon: "⚙️", kind: "tech" },
  tool:         { id: "tool",         name: "Tool Kit",         icon: "🔧", kind: "tech" },
  blueprint:    { id: "blueprint",    name: "Blueprint",        icon: "📐", kind: "key" },
  gem:          { id: "gem",          name: "Shiny Gem",        icon: "💎", kind: "key" },
  fish:         { id: "fish",         name: "Fresh Fish",       icon: "🐟", kind: "food" },
  apple:        { id: "apple",        name: "Crisp Apple",      icon: "🍎", kind: "food" },
  flower:       { id: "flower",       name: "Wild Flower",      icon: "🌸", kind: "junk" },
  cookie:       { id: "cookie",       name: "Chao Cookie",      icon: "🍪", kind: "food" },
  chaosdrive:   { id: "chaosdrive",   name: "Chaos Drive",      icon: "🔋", kind: "power" },
  solcharm:     { id: "solcharm",     name: "Sol Charm",        icon: "🔆", kind: "power" },
  psychiccore:  { id: "psychiccore",  name: "Psychic Core",     icon: "🔮", kind: "power" },
  emeraldshard: { id: "emeraldshard", name: "Emerald Shard",    icon: "🟩", kind: "key" },
  badnikcore:   { id: "badnikcore",   name: "Badnik Core",      icon: "🔴", kind: "tech" },
  keycard:      { id: "keycard",      name: "Egg Keycard",      icon: "🗝️", kind: "key" },
  wrench:       { id: "wrench",       name: "Vector's Wrench",  icon: "🔨", kind: "key" },
  lure:         { id: "lure",         name: "Golden Lure",      icon: "🎣", kind: "key" },
  shield:       { id: "shield",       name: "Shield",           icon: "🛡️", kind: "power" },
  shoes:        { id: "shoes",        name: "Power Shoes",      icon: "👟", kind: "power" },
  invinc:       { id: "invinc",       name: "Invincibility",    icon: "⭐", kind: "power" },
  boosttank:    { id: "boosttank",    name: "Boost Tank",       icon: "🛢️", kind: "power" },
};

export type Inv = Partial<Record<ItemId, number>>;

// ---------------- STRUCTURES ----------------
export type StructureKind =
  | "house" | "workshop" | "base" | "turret" | "spring" | "booster"
  | "tornado" | "garden" | "statue" | "generator" | "mine" | "factory" | "vault";

export interface StructureDef {
  kind: StructureKind; name: string; icon: string;
  hp: number; w: number; h: number; d: number; color: string; roof: string;
  cost: number; parts: number;
  hostile?: boolean; mechanic?: string;
}

export const STRUCTURES: Record<StructureKind, StructureDef> = {
  house:     { kind: "house",     name: "House",           icon: "🏠", hp: 120, w: 12, h: 9,  d: 12, color: "#e8d9b8", roof: "#c04a3a", cost: 40,  parts: 4 },
  workshop:  { kind: "workshop",  name: "Workshop",        icon: "🔧", hp: 180, w: 16, h: 10, d: 14, color: "#c9c2b0", roof: "#4a6ac0", cost: 60,  parts: 6 },
  base:      { kind: "base",      name: "Egg Base",        icon: "🏭", hp: 300, w: 22, h: 14, d: 20, color: "#8a8f9c", roof: "#d82020", cost: 80,  parts: 8, hostile: true },
  turret:    { kind: "turret",    name: "Egg Turret",      icon: "🔫", hp: 70,  w: 5,  h: 8,  d: 5,  color: "#5a6070", roof: "#ff3030", cost: 35,  parts: 3, hostile: true, mechanic: "shoots" },
  spring:    { kind: "spring",    name: "Mega Spring",     icon: "🟨", hp: 90,  w: 5,  h: 3,  d: 5,  color: "#e8262e", roof: "#ffd400", cost: 25,  parts: 2, mechanic: "launch" },
  booster:   { kind: "booster",   name: "Booster Pad",     icon: "➡️", hp: 90,  w: 8,  h: 2,  d: 10, color: "#333",    roof: "#ffd400", cost: 25,  parts: 2, mechanic: "boost" },
  tornado:   { kind: "tornado",   name: "The Tornado",     icon: "✈️", hp: 200, w: 16, h: 6,  d: 14, color: "#f6a21c", roof: "#e01b24", cost: 100, parts: 10, mechanic: "fly" },
  garden:    { kind: "garden",    name: "Chao Garden",     icon: "🌸", hp: 100, w: 18, h: 4,  d: 18, color: "#7ec8ff", roof: "#7ec8ff", cost: 30,  parts: 2, mechanic: "heal" },
  statue:    { kind: "statue",    name: "Statue of Sonic", icon: "🗿", hp: 150, w: 6,  h: 14, d: 6,  color: "#dcd6c4", roof: "#ffd23a", cost: 45,  parts: 3, mechanic: "fame" },
  generator: { kind: "generator", name: "Chaos Generator", icon: "⚡", hp: 220, w: 10, h: 12, d: 10, color: "#3a4a6a", roof: "#3fe0ff", cost: 70,  parts: 7, mechanic: "power" },
  vault:     { kind: "vault",     name: "Emerald Pedestal", icon: "🏛️", hp: 260, w: 14, h: 8, d: 14, color: "#efe7d2", roof: "#ffd23a", cost: 55, parts: 5, mechanic: "bank" },
  mine:      { kind: "mine",      name: "Egg Mine",        icon: "⛏️", hp: 150, w: 13, h: 7,  d: 13, color: "#6b5a46", roof: "#d88a20", cost: 55,  parts: 5, hostile: true, mechanic: "parts" },
  factory:   { kind: "factory",   name: "Robot Factory",   icon: "🏗️", hp: 260, w: 19, h: 13, d: 17, color: "#7a7f8c", roof: "#ff6a20", cost: 90,  parts: 9, hostile: true, mechanic: "spawns" },
};

// ---------------- MOBILE WAR UNITS ----------------
export type UnitKind = "eggmobile" | "robot" | "eggtank" | "eggcarrier";

export interface UnitDef {
  kind: UnitKind; name: string; icon: string;
  hp: number; speed: number; damage: number; range: number; parts: number; cost: number;
}

export const UNITS: Record<UnitKind, UnitDef> = {
  eggmobile: { kind: "eggmobile", name: "Eggmobile",   icon: "🥚", hp: 90,  speed: 15, damage: 14, range: 26, parts: 4,  cost: 50 },
  robot:     { kind: "robot",     name: "Egg Walker",  icon: "🤖", hp: 170, speed: 10, damage: 24, range: 20, parts: 7,  cost: 80 },
  eggtank:   { kind: "eggtank",   name: "Egg Tank",    icon: "🛡️", hp: 340, speed: 7,  damage: 40, range: 34, parts: 12, cost: 140 },
  eggcarrier:{ kind: "eggcarrier",name: "Egg Carrier", icon: "☁️", hp: 900, speed: 5,  damage: 75, range: 60, parts: 40, cost: 500 },
};

export interface Structure {
  id: number; kind: StructureKind; owner: NPCId2;
  x: number; y: number; z: number; hp: number; built: boolean; tier?: number;
}

export type NPCId2 = string;

export function defaultInv(): Inv {
  return { rings: 0, chilidog: 0, parts: 0, gem: 0 };
}

export function invCount(inv: Inv, id: ItemId): number { return inv[id] ?? 0; }
export function invAdd(inv: Inv, id: ItemId, n = 1) { inv[id] = Math.max(0, (inv[id] ?? 0) + n); }
export function invTake(inv: Inv, id: ItemId, n = 1): boolean {
  if ((inv[id] ?? 0) < n) return false;
  inv[id] = (inv[id] ?? 0) - n;
  return true;
}

// Who can hand out what — deliberately uneven, relationship-gated.
export const SNAP_ABILITIES: Record<string, { gives: ItemId[]; wants: ItemId[]; note: string }> = {
  tails:    { gives: ["parts", "tool", "chaosdrive", "shield", "shoes"], wants: ["parts", "badnikcore", "blueprint"], note: "gadgets & parts" },
  knuckles: { gives: ["emeraldshard", "gem"],                            wants: ["chilidog", "gem"],                 note: "emerald shards & gems" },
  amy:      { gives: ["rings", "cookie", "flower"],                      wants: ["flower", "gem", "chilidog"],       note: "rings & treats" },
  shadow:   { gives: ["chaosdrive", "psychiccore"],                      wants: ["chilidog", "gem"],                 note: "chaos drives" },
  eggman:   { gives: ["badnikcore", "keycard", "parts"],                 wants: ["gem", "emeraldshard", "parts"],    note: "badnik cores & keys" },
  rouge:    { gives: ["gem", "rings"],                                   wants: ["gem", "keycard", "wrench"],        note: "gems (if she trusts you)" },
  metal:    { gives: ["chaosdrive", "badnikcore"],                       wants: ["parts", "chaosdrive"],             note: "data cores" },
  big:      { gives: ["fish", "lure"],                                   wants: ["chilidog", "fish"],                note: "fish & lures" },
  blaze:    { gives: ["solcharm"],                                       wants: ["chilidog", "gem"],                 note: "sol charms" },
  silver:   { gives: ["psychiccore", "apple"],                           wants: ["apple", "cookie"],                 note: "psychic cores & fruit" },
  vector:   { gives: ["wrench", "tool"],                                 wants: ["rings", "fish"],                   note: "info & tools (for a fee)" },
  cream:    { gives: ["cookie", "flower", "apple"],                      wants: ["flower", "fish", "apple"],         note: "cookies & flowers" },
};

export const MAX_INV_SHOWN = 24;
