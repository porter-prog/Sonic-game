// EXPANSION v3: Dialogue TREE + data-driven ACTION system.
// Act tuple = [label, reply, effects?, children?]
//   label    : what Sonic says / does (the option button)
//   reply    : the NPC's answer (short!)
//   effects  : space separated effect tokens executed on pick (see Game.runEffects)
//   children : follow-up branch options => real dialogue TREE
//
// EFFECT TOKENS
//  r+N r-N  rings          s+N     score        a+N a-N affinity      d+N chili dogs
//  b        full boost     sp      speed shoes  sh  shield            iv  invincible
//  F fight  K ko-npc       P punch-to-orbit     L launch up           Z slow-mo
//  q quake  B flickies     N night skip         h heal                $ pickpocket
//  T trick-knuckles        M marry amy          D divorce amy         S sonadow+
//  H hack metal            E join eggman        X betray eggman       R eggman rank
//  C chaos control unlock  G take gem           g return gem          Ge/Gr/Gs give gem
//  c companion toggle      f fish               tp warp to their home W scatter warp
//  ! big toast             W2 ring rain         P2 npc punches self   V revive/full heal
export type Act = [string, string, string?, Act[]?, string?];
export type Pack = Record<string, Act[]>;

import { PACK_A } from "./actsA";
import { PACK_B } from "./actsB";
import { PACK_C } from "./actsC";
import { PACK_D } from "./actsD";
import { PACK_E } from "./actsE";
import { PACK_F } from "./actsF";

function merge(...packs: Pack[]): Pack {
  const out: Pack = {};
  for (const p of packs) for (const k of Object.keys(p)) out[k] = [...(out[k] ?? []), ...p[k]];
  return out;
}
export const ACTS: Pack = merge(PACK_A, PACK_B, PACK_C, PACK_D, PACK_E, PACK_F);

export function countActs(list: Act[]): number {
  let n = 0;
  for (const a of list) {
    n++;
    if (a[3]) n += countActs(a[3]);
  }
  return n;
}
export function totalActs(): number {
  return Object.values(ACTS).reduce((s, l) => s + countActs(l), 0);
}
export function countWithEffects(list: Act[]): number {
  let n = 0;
  for (const a of list) {
    if (a[2] && a[2].trim()) n++;
    if (a[3]) n += countWithEffects(a[3]);
  }
  return n;
}
export function totalMechanicActs(): number {
  return Object.values(ACTS).reduce((s, l) => s + countWithEffects(l), 0);
}

// ---------- NPC <-> NPC autonomous "affairs" (they live their own lives) ----------
import type { NPCId } from "./social";
export interface Affair { a: NPCId; b: NPCId; lines: [string, string][] }
export const AFFAIRS: Affair[] = [
  { a: "knuckles", b: "rouge", lines: [
    ["Back off from my altar, bat.", "I'm just window shopping, Red~"],
    ["Why are you always HERE?", "Because you're fun to watch, knucklehead."],
    ["I'm counting my emerald shards.", "Need help counting? I'm great with valuables~"],
    ["...Fine. You can sit. ONE rock away.", "Aww, is that echidna flirting?"],
  ]},
  { a: "tails", b: "metal", lines: [
    ["Your servo #4 is over-torqued, Metal.", "IRRELEVANT. RECALIBRATING... THANK YOU."],
    ["I could upgrade your CPU, y'know.", "PROPOSAL LOGGED. CONSIDERING."],
    ["Eggman treats you like a tool.", "...QUERY RETURNED NO REBUTTAL."],
  ]},
  { a: "amy", b: "cream", lines: [
    ["Cream, help me pick a wedding color!", "Pink and blue, Miss Amy! Like you and Mr. Sonic!"],
    ["Do you think Sonic noticed my new boots?", "He ran past so fast his wind blew my ears back!"],
    ["Let's bake a triple-layer cake today!", "Yay! Cheese will lick the spoon!"],
  ]},
  { a: "shadow", b: "rouge", lines: [
    ["Stop grinning at me, Rouge.", "I said nothing! ...About you and Blue, anyway~"],
    ["The mission report is already filed.", "Always so professional. Live a little, Shadow."],
    ["Hmph.", "'Hmph' is basically a love poem from you."],
  ]},
  { a: "eggman", b: "metal", lines: [
    ["Metal! Polish your chassis, we have PR photos!", "COMPLIANCE... RELUCTANT."],
    ["Report on the hedgehog!", "TARGET VELOCITY EXCEEDS PREDICTION MODEL. AGAIN."],
    ["I built you perfect. PERFECT!", "THEN WHY DO I KEEP LOSING, DOCTOR?"],
  ]},
  { a: "big", b: "cream", lines: [
    ["Froggy says hello, Miss Cream.", "Hello Froggy! Cheese wants to swim with you!"],
    ["Wanna fish the quiet spot today?", "Yes please! I'll bring cookies for everyone!"],
  ]},
  { a: "blaze", b: "silver", lines: [
    ["Silver, your timeline readings again?", "Sonic did SIX impossible things this hour, Blaze!"],
    ["Breathe. The present is stable.", "You always say that... and you're always right."],
  ]},
  { a: "vector", b: "amy", lines: [
    ["Ms. Rose! About the alimony paperwork—", "File it TWICE, Vector. He's fast, so be faster!"],
    ["Retainer's 50 rings, standard rate.", "Charge it to my ex-husband!"],
  ]},
  { a: "cream", b: "shadow", lines: [
    ["Mr. Shadow, would you like a cookie?", "...I do not eat sweets. ...Fine. One."],
    ["Cheese made you a flower crown!", "Tell no one about this. ...Thank you."],
  ]},
  { a: "tails", b: "knuckles", lines: [
    ["Knuckles, the altar's magnetic field shifted 2°.", "Is that bad?! Should I punch something?!"],
    ["I brought grapes.", "NOW you're speaking guardian language, Tails."],
  ]},
  { a: "silver", b: "eggman", lines: [
    ["Your future statues are a crime, Eggman!", "Ohoho! So I DO win eventually! Excellent!"],
    ["I'm here to stop your empire!", "You said that last Tuesday, psychic boy."],
  ]},
  { a: "vector", b: "big", lines: [
    ["Any sunken treasure in that lake, Big?", "Just fish... and one submarine."],
    ["A SUBMARINE?! That's a case!", "It's real heavy. I put it back."],
  ]},
];
