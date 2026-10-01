// EXPANSION: Character relationships, factions, world-state flags, and social simulation state.
export type NPCId =
  | "tails"
  | "knuckles"
  | "amy"
  | "shadow"
  | "eggman"
  | "rouge"
  | "metal"
  | "big"
  | "blaze"
  | "silver"
  | "vector"
  | "cream";

export const ALL_NPCS: NPCId[] = [
  "tails", "knuckles", "amy", "shadow", "eggman", "rouge",
  "metal", "big", "blaze", "silver", "vector", "cream",
];

export type RelStatus =
  | "stranger"
  | "friend"
  | "bestie"
  | "rival"
  | "nemesis"
  | "crush"
  | "dating"
  | "married"
  | "divorced"
  | "ally"
  | "subordinate";

export interface CharRel {
  affinity: number;       // -100 to +100
  status: RelStatus;
  talks: number;          // total conversation turns
  topicIdx: number;       // cycles through deep talk pool
  roastIdx: number;       // cycles through insult/roast pool
  flirtIdx: number;       // cycles through flirt/romance pool
  schemeIdx: number;      // cycles through scheme/prank pool
  wins: number;           // times Sonic beat their ass
  losses: number;         // times they knocked Sonic down
  gifts: number;          // gifts given
  tricked: number;        // times tricked
  marriages: number;      // times married to this character
  divorces: number;       // times divorced from this character
  mood?: number;          // -3..3 short-term temper; decays each conversation
  debt?: number;          // rings Sonic owes this character
  lastAct?: string;       // last notable thing Sonic did with them (for callbacks)
}

export type MasterEmeraldState = "altar" | "sonic" | "eggman" | "rouge" | "shadow" | "shattered";

export interface SocialSave {
  rel: Record<NPCId, CharRel>;
  companion: NPCId | null;
  faction: "hero" | "eggman" | "outlaw" | "chaos_couple";
  masterEmerald: MasterEmeraldState;
  knucklesTrickedTimer: number;
  amyAlimonyOwed: number;
  chaoCustody: "sonic" | "amy" | "shared" | "cream";
  framedForEmerald: NPCId | null;
  metalReprogrammed: boolean;
  eggmanRank: number;          // 0..5 in Eggman Empire
  sonadowStage: number;        // 0..5 (0=rival, 1=spark, 2=confessed, 3=dating, 4=soulmates, 5=chaos_husbands)
  amyMarriageStage: number;    // 0=single, 1=engaged, 2=married, 3=rocky, 4=divorced, 5=remarried
  bigFishCaught: number;
  chiliDogs: number;
  chaosControlUnlocked: boolean;
  worldEvents: string[];       // log of major headline choices Sonic made
  seenLines: number;           // legacy counter (kept for save compat)
  seen: string[];              // UNIQUE line ids actually experienced
  quest: { id: string; step: number; base: Record<string, number> } | null;
  questsDone: string[];
  inv: Record<string, number>;
  structures: { id: number; kind: string; owner: string; x: number; y: number; z: number; hp: number; built: boolean; tier?: number }[];
  structSeq: number;
  tornadoLevel: number;
  warState: "peace" | "war" | "truce";
  raidFlags: string[];
  reputation: number;      // -100 villain … +100 hero; moved by super actions
  lastDestroyed: { kind: string; owner: string; x: number; y: number; z: number } | null;
  promises: string[];      // open promises made in dialogue (fulfil for big affinity)
  homeStashes: Record<string, Record<string, number>>;
  rewardTimes: Record<string, number>;
  delivery: { target: NPCId; cargo: string } | null;
  deliveriesDone: number;
  // Autonomous builders: each accumulates its own materials over time.
  builderStock: Record<string, number>;
  eggmanParts: number;      // parts Eggman has mined and can sell
  eggmanCores: number;
  eggmanDrives: number;
  economyTicks: number;
  buildJobs: { owner: NPCId; kind: string; x: number; z: number; progress: number; upgradeId: number | null }[];
  colossusReady: boolean;
  colossusBuilds: number;
  units: { id: number; kind: string; owner: string; x: number; y: number; z: number; hp: number; target: string; targetStruct: number | null; alerted?: boolean }[];
  unitSeq: number;
  defenders: string[];      // characters currently rallied to defend
  raidAlert: string | null; // live headline for an ongoing attack
  // Eggman's troop orders: defend a structure, patrol a zone, or hunt.
  orders: { id: number; kind: "defend" | "patrol" | "hunt"; unitId: number; x: number; z: number; target: string }[];
  repairRobots: { id: number; x: number; z: number; structId: number }[];
  emeraldCaptured: number[];
  scoutTarget: number | null;
  // Sonic's emeralds: carried (speed boost) or banked at Tails' workshop (safe).
  carriedEmeralds: number[];
  // Character-held emeralds: id -> owner NPC id.
  npcEmeralds: Record<string, string>;
  // Eggman's emeralds: held at base or on his person.
  eggmanEmeralds: number[];
  eggmanCarrying: boolean;
  eggmanHasMaster: boolean;
  lowProfile: boolean;
  emeraldSightings: { emerald: number; x: number; z: number }[];
  turretKills: number;
  workshopGarrison: number;
  bankEmeralds: number[];   // safely stored at Tails' workshop
  inTransitEmerald: number | null; // an emerald a courier is carrying to the Egg base
  courierUnitId: number | null;    // the unit visibly carrying it
  npcRings: Record<NPCId, number>;
  bankPledges: string[];        // NPCs who promised to walk their emerald to the shrine
  eggmanTactic: "cluster" | "spread" | "remote"; // стратегия размещения построек
  cagedEmeralds: { em: number; x: number; z: number }[]; // полевые клетки роботов с камнями
  brokenSeals: number[];   // печати, взломанные (Руж/Эггман)
  extraSeals: number[];    // печати, поставленные Сильвером
  metalDown: { x: number; z: number } | null; // сломанный Метал ждёт эвакуации
  // СЮЖЕТНАЯ АРКА «ВИЛЛА ЭГГМАНА» (скам века): 1=скам запущен, 2=вилла построена
  // «не там», 3=Вектор нашёл её, 4=взорвана при соседях (страховка!), 5=развязка.
  villaArc: { stage: number; t: number; houseId: number; sinceSeq: number } | null;
  tacticLosses: number;         // потери зданий при текущей тактике
  baseProduction: Record<string, number>;
  factoryProduction: Record<string, number>;
}

export const NPC_META: Record<NPCId, {
  name: string;
  title: string;
  color: string;
  accent: string;
  homeName: string;
  maxHp: number;
  speed: number;
}> = {
  tails:    { name: "Tails",        title: "Twin-Tailed Genius",     color: "#f6a21c", accent: "#ffe08a", homeName: "Emerald Plaza",     maxHp: 5, speed: 22 },
  knuckles: { name: "Knuckles",     title: "Guardian of the Altar",  color: "#e0242d", accent: "#27e05a", homeName: "Master Altar",      maxHp: 8, speed: 25 },
  amy:      { name: "Amy Rose",     title: "Piko Hammer Dynamo",     color: "#ff7eb8", accent: "#ff2050", homeName: "Sunset Coast",      maxHp: 6, speed: 24 },
  shadow:   { name: "Shadow",       title: "Ultimate Lifeform",      color: "#222530", accent: "#ff2035", homeName: "Ancient Overlook",  maxHp: 9, speed: 34 },
  eggman:   { name: "Dr. Eggman",   title: "Supreme Genius",         color: "#d82020", accent: "#ffd23a", homeName: "Egg Outpost",       maxHp: 8, speed: 20 },
  rouge:    { name: "Rouge",        title: "Treasure Hunter",        color: "#f0d8ff", accent: "#ff4aa8", homeName: "Jewel Ridge",       maxHp: 6, speed: 26 },
  metal:    { name: "Metal Sonic",  title: "Steel Doppelgänger",     color: "#2456d8", accent: "#ff2020", homeName: "Windy Mesas",       maxHp: 8, speed: 36 },
  big:      { name: "Big the Cat",  title: "Zen Angler & Froggy",    color: "#7a49c8", accent: "#5fd85a", homeName: "Crystal Lake",      maxHp: 12, speed: 12 },
  blaze:    { name: "Blaze",        title: "Sol Princess",           color: "#9a4dff", accent: "#ff7820", homeName: "Mt. Aurora Peak",   maxHp: 8, speed: 30 },
  silver:   { name: "Silver",       title: "Psychic Time Traveler",  color: "#dce8f2", accent: "#3ff0ff", homeName: "Sky Spire",         maxHp: 7, speed: 26 },
  vector:   { name: "Vector",       title: "Chaotix Head Detective", color: "#36b848", accent: "#ffd23a", homeName: "Plaza Agency",      maxHp: 7, speed: 20 },
  cream:    { name: "Cream & Cheese", title: "Chao Garden Hostess",  color: "#f6cfa0", accent: "#7ec8ff", homeName: "Chao Garden",       maxHp: 5, speed: 20 },
};

export function defaultSocial(): SocialSave {
  const mk = (affinity: number, status: RelStatus): CharRel => ({
    affinity, status, talks: 0, topicIdx: 0, roastIdx: 0, flirtIdx: 0, schemeIdx: 0,
    wins: 0, losses: 0, gifts: 0, tricked: 0, marriages: 0, divorces: 0,
  });
  return {
    rel: {
      tails:    mk(65, "bestie"),
      knuckles: mk(20, "rival"),
      amy:      mk(55, "crush"),
      shadow:   mk(0,  "rival"),
      eggman:   mk(-50, "nemesis"),
      rouge:    mk(15, "stranger"),
      metal:    mk(-60, "nemesis"),
      big:      mk(40, "friend"),
      blaze:    mk(25, "friend"),
      silver:   mk(20, "friend"),
      vector:   mk(15, "stranger"),
      cream:    mk(50, "friend"),
    },
    companion: null,
    faction: "hero",
    masterEmerald: "altar",
    knucklesTrickedTimer: 0,
    amyAlimonyOwed: 0,
    chaoCustody: "sonic",
    framedForEmerald: null,
    metalReprogrammed: false,
    eggmanRank: 0,
    sonadowStage: 0,
    amyMarriageStage: 0,
    bigFishCaught: 0,
    chiliDogs: 3,
    chaosControlUnlocked: false,
    worldEvents: [],
    seenLines: 0,
    seen: [],
    quest: null,
    questsDone: [],
    inv: { parts: 3, chilidog: 1, flower: 1 },
    structures: [],
    structSeq: 1,
    tornadoLevel: 0,
    warState: "peace",
    raidFlags: [],
    reputation: 20,
    lastDestroyed: null,
    promises: [],
    homeStashes: {},
    rewardTimes: {},
    delivery: null,
    deliveriesDone: 0,
    builderStock: {},
    eggmanParts: 4,
    eggmanCores: 0,
    eggmanDrives: 0,
    economyTicks: 0,
    buildJobs: [],
    colossusReady: true,
    colossusBuilds: 0,
    units: [],
    unitSeq: 1,
    defenders: [],
    raidAlert: null,
    orders: [],
    repairRobots: [],
    emeraldCaptured: [],
    scoutTarget: null,
    carriedEmeralds: [],
    npcEmeralds: {},
    eggmanEmeralds: [],
    eggmanCarrying: false,
    eggmanHasMaster: false,
    lowProfile: true,
    emeraldSightings: [],
    turretKills: 0,
    workshopGarrison: 0,
    bankEmeralds: [],
    inTransitEmerald: null,
    courierUnitId: null,
    npcRings: {
      tails: 30, knuckles: 20, amy: 45, shadow: 15, eggman: 80, rouge: 60,
      metal: 0, big: 18, blaze: 25, silver: 22, vector: 12, cream: 35,
    },
    baseProduction: {},
    bankPledges: [],
    eggmanTactic: "cluster",
    cagedEmeralds: [],
    brokenSeals: [],
    extraSeals: [],
    metalDown: null,
    villaArc: null,
    tacticLosses: 0,
    factoryProduction: {},
  };
}

export function moodLabel(m: number | undefined): string {
  const v = m ?? 0;
  if (v >= 2) return "😄 delighted";
  if (v === 1) return "🙂 pleased";
  if (v === 0) return "😐 neutral";
  if (v === -1) return "😒 annoyed";
  return "😡 furious";
}

export function addWorldEvent(soc: SocialSave, headline: string) {
  if (soc.worldEvents[0] === headline) return;
  soc.worldEvents.unshift(headline);
  if (soc.worldEvents.length > 25) soc.worldEvents.pop();
}

export function getDynamicTitle(id: NPCId, soc: SocialSave): string {
  const r = soc.rel[id];
  if (id === "amy") {
    if (r.status === "married") return r.marriages > 1 ? `Wife #${r.marriages} (Remarried ❤️)` : "Sonic's Wife 💍";
    if (r.status === "divorced") return `Furious Ex-Wife 💔 (${r.divorces}x Divorced)`;
    if (soc.sonadowStage >= 3) return "Heartbroken & Jealous 💢";
  }
  if (id === "shadow") {
    if (soc.sonadowStage === 5) return "Chaos Husband 🖤💙";
    if (soc.sonadowStage === 4) return "Soulmate & Partner ❤️🖤";
    if (soc.sonadowStage === 3) return "Boyfriend (Sonadow ❤️)";
    if (soc.sonadowStage === 2) return "Flustered Rival 😳";
    if (r.wins >= 3) return `Humbled Rival (${r.wins} losses)`;
  }
  if (id === "knuckles") {
    if (soc.masterEmerald !== "altar") return soc.framedForEmerald ? `Hunting ${NPC_META[soc.framedForEmerald].name}! 💢` : "ENRAGED (Emerald Stolen!) 💢";
    if (soc.knucklesTrickedTimer > 0) return "Gullibly Distracted 🤡";
    if (r.wins >= 2) return `Bruised Guardian (${r.wins}x Beaten)`;
  }
  if (id === "eggman") {
    if (soc.faction === "eggman") return `Co-Emperor (Rank ${soc.eggmanRank}) 🤝`;
    if (soc.masterEmerald === "eggman") return "Master-Powered Overlord 💎";
  }
  if (id === "metal" && soc.metalReprogrammed) return "Reprogrammed Loyal Unit 🤖";
  if (r.status === "married") return "Spouse 💍";
  if (r.status === "dating") return "Romantic Partner ❤️";
  if (r.status === "divorced") return "Ex-Spouse 💔";
  if (r.affinity >= 75) return `${NPC_META[id].title} (Devoted ★)`;
  if (r.affinity <= -65) return `${NPC_META[id].title} (Sworn Enemy ⚔️)`;
  return NPC_META[id].title;
}
