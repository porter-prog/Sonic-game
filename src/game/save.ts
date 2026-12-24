// CORE: persistent progress (localStorage)
import { defaultSocial, ALL_NPCS, type SocialSave } from "./social";

export interface Settings { sens: number; invertY: boolean; sfx: number; music: number; shadows: boolean; scale: number; autoCam: boolean }
export interface SaveData {
  emeralds: boolean[]; redRings: boolean[]; chao: boolean[]; glyphs: boolean[]; towers: boolean[];
  trials: Record<string, number>; blitz: Record<string, number>;
  guardian: boolean; guardianBest: number;
  stats: { badniks: number; rings: number; playTime: number; maxSpeed: number; tricks: number; cyloops: number; bestChain: number; distance: number; loops: number; railDist: number; waterDist: number; supers: number; allEmeraldsTime: number };
  settings: Settings;
  missions: boolean[];
  ghosts: Record<string, number[]>;
  social: SocialSave;
}

export interface Mission { name: string; desc: string; check: (s: SaveData) => boolean }
export const MISSIONS: Mission[] = [
  { name: "First Steps", desc: "Collect 100 rings in total", check: (s) => s.stats.rings >= 100 },
  { name: "Ring Hoarder", desc: "Collect 1,000 rings in total", check: (s) => s.stats.rings >= 1000 },
  { name: "Ring Tycoon", desc: "Collect 5,000 rings in total", check: (s) => s.stats.rings >= 5000 },
  { name: "Sound Barrier", desc: "Reach 300 km/h", check: (s) => s.stats.maxSpeed * 4.2 >= 300 },
  { name: "Ludicrous Speed", desc: "Reach 380 km/h", check: (s) => s.stats.maxSpeed * 4.2 >= 380 },
  { name: "Badnik Buster", desc: "Destroy 25 badniks", check: (s) => s.stats.badniks >= 25 },
  { name: "Badnik Bane", desc: "Destroy 150 badniks", check: (s) => s.stats.badniks >= 150 },
  { name: "Chain Reaction", desc: "Chain 5 homing attacks", check: (s) => s.stats.bestChain >= 5 },
  { name: "Trickster", desc: "Perform 50 air tricks", check: (s) => s.stats.tricks >= 50 },
  { name: "Loop Lover", desc: "Run through 20 loops", check: (s) => s.stats.loops >= 20 },
  { name: "Grind Master", desc: "Grind 5 km on rails", check: (s) => s.stats.railDist >= 5000 },
  { name: "Marathon", desc: "Run 50 km in total", check: (s) => s.stats.distance >= 50000 },
  { name: "Cyloop Artist", desc: "Draw 30 Cyloops", check: (s) => s.stats.cyloops >= 30 },
  { name: "Water Walker", desc: "Run 1 km on water", check: (s) => s.stats.waterDist >= 1000 },
  { name: "Tower Climber", desc: "Activate all 4 Towers", check: (s) => s.towers.every(Boolean) },
  { name: "Chao Guardian", desc: "Rescue all 12 Chao", check: (s) => s.chao.every(Boolean) },
  { name: "Star Collector", desc: "Find all 20 Red Star Rings", check: (s) => s.redRings.every(Boolean) },
  { name: "Gold Rush", desc: "Earn gold on every Time Trial", check: (s) => ["hill", "lake", "ruins", "coast"].every((k, i) => s.trials[k] !== undefined && s.trials[k] <= [14, 34, 20, 22][i]) },
  { name: "Colossus Crusher", desc: "Defeat the Egg Colossus in under 60 seconds", check: (s) => s.guardian && s.guardianBest > 0 && s.guardianBest < 60 },
  { name: "Super Sonic", desc: "Transform into Super Sonic", check: (s) => s.stats.supers >= 1 },
  { name: "Knuckle Sandwich", desc: "Beat Knuckles in a live 1v1 duel", check: (s) => s.social.rel.knuckles.wins >= 1 },
  { name: "Grand Emerald Heist", desc: "Trick or beat Knuckles and steal the Master Emerald", check: (s) => s.social.masterEmerald !== "altar" || s.social.rel.knuckles.tricked >= 1 },
  { name: "Wedding Bells", desc: "Propose to and marry Amy Rose", check: (s) => s.social.rel.amy.marriages >= 1 },
  { name: "Irreconcilable Speed", desc: "Get divorced from Amy Rose", check: (s) => s.social.rel.amy.divorces >= 1 },
  { name: "Sonadow Forever", desc: "Confess to Shadow and become a Chaos Couple", check: (s) => s.social.sonadowStage >= 3 },
  { name: "Ultimate Beatdown", desc: "Defeat Shadow the Hedgehog in a duel", check: (s) => s.social.rel.shadow.wins >= 1 },
  { name: "Hail the Eggman Empire", desc: "Unite with Dr. Eggman against everyone else", check: (s) => s.social.faction === "eggman" },
  { name: "Friendly Chrome", desc: "Defeat and reprogram Metal Sonic", check: (s) => s.social.metalReprogrammed },
  { name: "Zen Angler", desc: "Catch 3 fish with Big the Cat at Crystal Lake", check: (s) => s.social.bigFishCaught >= 3 },
  { name: "Social Butterfly", desc: "Discover 50 unique dialogue lines", check: (s) => s.social.seenLines >= 50 },
  { name: "Conversationalist", desc: "Discover 250 unique dialogue lines", check: (s) => s.social.seenLines >= 250 },
  { name: "Zone Chronicler", desc: "Discover 1,000 unique dialogue lines", check: (s) => s.social.seenLines >= 1000 },
  { name: "First Errand", desc: "Complete any character quest", check: (s) => s.social.questsDone.length >= 1 },
  { name: "Freelance Hero", desc: "Complete 6 character quests", check: (s) => s.social.questsDone.length >= 6 },
  { name: "Everyone's Hero", desc: "Complete all 12 character quests", check: (s) => s.social.questsDone.length >= 12 },
  { name: "Foreman", desc: "Have any 3 structures built on the island", check: (s) => s.social.structures.length >= 3 },
  { name: "General Contractor", desc: "Have 6 structures standing at once", check: (s) => s.social.structures.length >= 6 },
  { name: "Mach 1 Aviation", desc: "Upgrade the Tornado to Level 1", check: (s) => s.social.tornadoLevel >= 1 },
  { name: "Ace Pilot", desc: "Upgrade the Tornado to Level 3", check: (s) => s.social.tornadoLevel >= 3 },
  { name: "Demolition Day", desc: "Destroy a hostile Egg structure", check: (s) => s.social.raidFlags.some((f) => f.startsWith("destroyed the")) },
  { name: "War Is Hell", desc: "Survive a declared war and broker the truce", check: (s) => s.social.warState === "truce" },
  { name: "Master Thief", desc: "Hold 5 key items at once", check: (s) => Object.keys(s.social.inv).length >= 5 },
  { name: "Wrecking Ball", desc: "Smash an Egg Mine with your own attacks", check: (s) => s.social.raidFlags.some((f) => f.includes("Egg Mine")) },
  { name: "Machine Breaker", desc: "Destroy one of Eggman's war machines", check: (s) => s.social.worldEvents.some((e) => e.startsWith("Sonic destroyed an")) },
  { name: "Island Defender", desc: "Rally another character to defend a home", check: (s) => s.social.worldEvents.some((e) => e.includes("rallied with Sonic")) },
  { name: "Air Courier", desc: "Complete 3 Tornado air-mail deliveries", check: (s) => s.social.deliveriesDone >= 3 },
  { name: "Festival Host", desc: "Throw the zone-wide festival with Amy", check: (s) => s.social.worldEvents.some((e) => e.includes("festival")) },
  { name: "Guardian Pact", desc: "Seal a pact or night patrol with a character", check: (s) => s.social.raidFlags.some((f) => f.startsWith("pact:") || f.startsWith("patrol:")) },
  { name: "Runway Ready", desc: "Upgrade Tails' Workshop to Tier 2", check: (s) => s.social.structures.some((st) => st.kind === "workshop" && st.owner === "tails" && (st.tier ?? 1) >= 2) },
  { name: "Research Campus", desc: "Upgrade Tails' Workshop to Tier 4", check: (s) => s.social.structures.some((st) => st.kind === "workshop" && st.owner === "tails" && (st.tier ?? 1) >= 4) },
  { name: "Strip Miner", desc: "Destroy one of Eggman's Mines", check: (s) => s.social.worldEvents.some((e) => e.includes("Egg Mine")) },
  { name: "Carrier Down", desc: "Destroy the true Egg Carrier", check: (s) => s.social.worldEvents.some((e) => e.includes("Egg Carrier")) },
  { name: "No Free Rematch", desc: "Make Eggman rebuild the Egg Colossus", check: (s) => s.social.colossusBuilds >= 1 },
  { name: "Empire Auditor", desc: "Find Eggman with 3 Mines and a Factory", check: (s) => s.social.structures.filter((st) => st.kind === "mine").length >= 3 && s.social.structures.some((st) => st.kind === "factory") },
];
const KEY = "lowpoly-sonic-emerald-plains-v1";

// RESTORE v17: сейв как файл — для переноса между превью/file:// и для отправки
// владельцем в чат (воспроизведение багов на точной копии его мира).
export function exportSaveText(): string | null {
  try { return localStorage.getItem(KEY); } catch { return null; }
}
export function importSaveText(text: string): boolean {
  try {
    const j = JSON.parse(text);
    if (!j || typeof j !== "object" || !("emeralds" in j) || !("social" in j)) return false;
    localStorage.setItem(KEY, text);
    return true;
  } catch { return false; }
}

export function defaultSave(): SaveData {
  return {
    emeralds: Array(7).fill(false), redRings: Array(20).fill(false), chao: Array(12).fill(false), glyphs: Array(8).fill(false), towers: Array(4).fill(false),
    trials: {}, blitz: {}, guardian: false, guardianBest: 0,
    stats: { badniks: 0, rings: 0, playTime: 0, maxSpeed: 0, tricks: 0, cyloops: 0, bestChain: 0, distance: 0, loops: 0, railDist: 0, waterDist: 0, supers: 0, allEmeraldsTime: 0 },
    settings: { sens: 1, invertY: false, sfx: 0.6, music: 0.35, shadows: true, scale: 1, autoCam: true },
    missions: Array(MISSIONS.length).fill(false),
    ghosts: {},
    social: defaultSocial(),
  };
}

export function loadSave(): SaveData {
  const d = defaultSave();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return d;
    const s = JSON.parse(raw);
    const fixArr = (a: unknown, n: number) => { const r = Array(n).fill(false); if (Array.isArray(a)) a.forEach((v, i) => { if (i < n) r[i] = !!v; }); return r; };
    const soc = { ...d.social, ...(s.social ?? {}), rel: { ...d.social.rel } };
    if (s.social?.rel) {
      for (const id of ALL_NPCS) {
        if (s.social.rel[id]) soc.rel[id] = { ...d.social.rel[id], ...s.social.rel[id] };
      }
    }
    return {
      ...d, ...s,
      emeralds: fixArr(s.emeralds, 7), redRings: fixArr(s.redRings, 20), chao: fixArr(s.chao, 12), glyphs: fixArr(s.glyphs, 8), towers: fixArr(s.towers, 4),
      stats: { ...d.stats, ...(s.stats ?? {}) }, settings: { ...d.settings, ...(s.settings ?? {}) },
      trials: s.trials ?? {}, blitz: s.blitz ?? {},
      missions: fixArr(s.missions, MISSIONS.length), ghosts: s.ghosts ?? {},
      social: {
        ...soc,
        inv: s.social?.inv && Object.keys(s.social.inv).length ? s.social.inv : { parts: 3, chilidog: 1, flower: 1 },
        structures: (s.social?.structures ?? []).map((st: any) => ({ ...st, tier: st.tier ?? 1 })), structSeq: s.social?.structSeq ?? 1,
        tornadoLevel: s.social?.tornadoLevel ?? 0, warState: s.social?.warState ?? "peace",
        raidFlags: s.social?.raidFlags ?? [], questsDone: s.social?.questsDone ?? [],
        reputation: s.social?.reputation ?? 20, lastDestroyed: s.social?.lastDestroyed ?? null, promises: s.social?.promises ?? [],
        homeStashes: s.social?.homeStashes ?? {},
        rewardTimes: s.social?.rewardTimes ?? {},
        delivery: s.social?.delivery ?? null, deliveriesDone: s.social?.deliveriesDone ?? 0,
        builderStock: s.social?.builderStock ?? {}, eggmanParts: s.social?.eggmanParts ?? 4,
        eggmanCores: s.social?.eggmanCores ?? 0, eggmanDrives: s.social?.eggmanDrives ?? 0,
        economyTicks: s.social?.economyTicks ?? 0, buildJobs: s.social?.buildJobs ?? [],
        colossusReady: s.social?.colossusReady ?? !s.guardian, colossusBuilds: s.social?.colossusBuilds ?? 0,
        units: (s.social?.units ?? []).map((u: any) => ({ ...u, kind: u.kind === "carrier" ? "eggtank" : u.kind })), unitSeq: s.social?.unitSeq ?? 1,
        defenders: s.social?.defenders ?? [], raidAlert: s.social?.raidAlert ?? null,
        orders: s.social?.orders ?? [], repairRobots: s.social?.repairRobots ?? [],
        emeraldCaptured: s.social?.emeraldCaptured ?? [], scoutTarget: s.social?.scoutTarget ?? null,
        carriedEmeralds: s.social?.carriedEmeralds ?? [], npcEmeralds: s.social?.npcEmeralds ?? {},
        eggmanEmeralds: s.social?.eggmanEmeralds ?? [], eggmanCarrying: s.social?.eggmanCarrying ?? false,
        eggmanHasMaster: s.social?.eggmanHasMaster ?? false, lowProfile: s.social?.lowProfile ?? true,
        emeraldSightings: s.social?.emeraldSightings ?? [], turretKills: s.social?.turretKills ?? 0,
        workshopGarrison: s.social?.workshopGarrison ?? 0, bankEmeralds: s.social?.bankEmeralds ?? [], inTransitEmerald: s.social?.inTransitEmerald ?? null, courierUnitId: s.social?.courierUnitId ?? null,
        npcRings: { ...d.social.npcRings, ...(s.social?.npcRings ?? {}) },
        baseProduction: s.social?.baseProduction ?? {}, factoryProduction: s.social?.factoryProduction ?? {},
        bankPledges: s.social?.bankPledges ?? [],
        eggmanTactic: s.social?.eggmanTactic ?? "cluster", tacticLosses: s.social?.tacticLosses ?? 0,
        cagedEmeralds: s.social?.cagedEmeralds ?? [],
        brokenSeals: s.social?.brokenSeals ?? [], extraSeals: s.social?.extraSeals ?? [],
        metalDown: s.social?.metalDown ?? null,
        villaArc: s.social?.villaArc ?? null,
      },
    };
  } catch { return d; }
}

export function writeSave(s: SaveData) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
}

export function clearSave() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
