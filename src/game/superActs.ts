// EXPANSION v5: Mini-snap interactions + SUPER ACTIONS (build / raid / war / time / theft).
import type { Act } from "./acts";
export type SAct = Act;

const R = (...parts: string[]): string => parts.filter(Boolean).join("|");

// =============== MINI-SNAP LINES (relationship & inventory gated) ===============
export interface SnapCtx { debt: number; mood: number; wins: number; rings: number; rep: number }

export function snapTree(id: string, aff: number, sc: SnapCtx = { debt: 0, mood: 0, wins: 0, rings: 0, rep: 0 }): Act[] {
  const out: Act[] = [];
  const g = aff;
  const friendly = g >= 25, enemy = g < -20, devoted = g >= 65;
  const push = (a: Act) => out.push(a);

  // ---- MOOD GATE: a furious character refuses everything until you calm them ----
  if ((sc.mood ?? 0) <= -2) {
    push(["😡 \"Okay, okay — I'm sorry. Truly.\"", "...Hmph. Fine. Apology noted. Don't make me regret it.", "MOOD+2 a+2"]);
    push(["🌭 Offer a peace-offering chili dog", "...You're lucky I'm hungry.", "i-chilidog:1 MOOD+3 a+6", undefined, R("item:chilidog:1")]);
    push(["💍 Slide over 30 rings and say nothing", "...This buys you exactly one conversation.", "i-rings:30 MOOD+2", undefined, R("item:rings:30")]);
    push(["😏 \"Stay mad, then.\"", "Get. Out.", "a-8 F"]);
    return out;
  }

  // ---- DEBT: an unpaid loan blocks new loans and slowly sours things ----
  if (sc.debt > 0) {
    push([`💸 Repay the ${sc.debt} rings you owe`, "About time! ...Thanks. We're square.", `i-rings:${sc.debt} DEBT:clear a+12`, undefined, R(`item:rings:${sc.debt}`)]);
    push([`💸 Repay half (${Math.ceil(sc.debt / 2)}) for now`, "Half is... something. Don't forget the rest.", `i-rings:${Math.ceil(sc.debt / 2)} DEBT:half a+4`, undefined, R(`item:rings:${Math.ceil(sc.debt / 2)}`)]);
    push(["🙈 \"About that loan... next week?\"", "Next week. Sure. That's what you said last time.", "a-6 MOOD-1"]);
  }

  // ---- BRIBE / THREATEN (enemy-side mechanics; the only way hostile characters 'give') ----
  if (enemy) {
    push(["💰 Bribe them with 50 rings", id === "eggman" ? "Ohoho, NOW you speak my language. Fine — one favor." : "...Money talks. Barely. What do you want?", "i-rings:50 a+18 MOOD+1", undefined, R("item:rings:50")]);
    if (sc.wins >= 1) push(["😤 Threaten them (you've beaten them before)", id === "knuckles" ? "Tch... fine! Take it and get lost!" : "You wouldn't— ...okay, okay! Here!", "i+rings:20 a-15 MOOD-2 rep-6"]);
    push(["🤝 Offer a truce for today", "...A truce. For today. Don't push it.", "a+10 MOOD+1"]);
  }

  switch (id) {
    case "tails":
      push(["🤝 Ask Tails for a spare part", friendly ? "Sure! Here, take this from the bin." : "My bin's for MY projects... but okay, one.", "i+parts:1 a+3", undefined, R("rel:15")]);
      push(["🔋 Ask Tails for a Chaos Drive", friendly ? "Careful, that's a fresh cell. Full boost incoming!" : "You broke the last one. ...Fine. Don't melt it.", "i+chaosdrive:1 b a+4", undefined, R("rel:25")]);
      push(["🛡️ Ask Tails to rig a shield", friendly ? "Magnetic field, calibrated. You're good to go!" : "Hmph. You'll just lose it in a pit again.", "i+shield:1 sh a+3", undefined, R("rel:20")]);
      push(["👟 Ask Tails to tune your shoes", friendly ? "Treads regrooved. Go break a sound barrier!" : "Again? Fine, but I'm billing you in mints.", "i+shoes:1 sp a+3", undefined, R("rel:10")]);
      push(["⚙️ Give Tails 4 spare parts", "Ooh, these are perfect! Let me build you something!", "i-parts:4 i+blueprint:1 a+10 s+400", undefined, R("item:parts:4")]);
      push(["🔴 Give Tails a badnik core", "Reverse-engineering time! Here's a Chaos Drive for your trouble.", "i-badnikcore:1 i+chaosdrive:1 a+8 s+300", undefined, R("item:badnikcore:1")]);
      push(["🌭 Give Tails a chili dog", friendly ? "You remembered! You're the best, Sonic!" : "Uh... thanks? I guess I was hungry.", "i-chilidog:1 a+12 h", undefined, R("item:chilidog:1")]);
      push(["📐 Ask about the Tornado upgrade", g < 25 ? "I need 6 parts and a blueprint. Then she'll fly properly!" : "Bring what I asked and we'll get her in the air!", "a+2"]);
      if (enemy) push(["😏 Ask him for rings anyway", "...You're joking, right? We're not exactly on good terms, Sonic.", "a-2"]);
      break;

    case "amy":
      if (sc.debt <= 0) push(["💰 Ask Amy for a loan of 40 rings", friendly ? "For you? Always! Pay me back, okay~?" : "Ugh. Fine. But you OWE me. Literally.", "i+rings:40 DEBT:40 a+2", undefined, R("rel:15")]);
      push(["🍪 Ask Amy for a cookie", friendly ? "Fresh baked! Careful, still warm~" : "You get ONE. And you say thank you.", "i+cookie:1 h a+4", undefined, R("rel:10")]);
      push(["🌸 Ask Amy for a flower", devoted ? "Take the whole bouquet, darling~" : "Just one? ...Okay. Because it's you.", "i+flower:1 a+5", undefined, R("rel:35")]);
      push(["💍 Ask Amy for her lucky charm", friendly ? "My hammer charm! It'll keep you safe, promise~" : "My charm?! ...Fine. Bring it back in one piece!", "i+solcharm:1 sh a+4", undefined, R("rel:30")]);
      push(["🌸 Give Amy a wild flower", "For ME?! Sonic, you sweet thing! Here, take these rings!", "i-flower:1 i+rings:30 a+14", undefined, R("item:flower:1")]);
      push(["🌭 Give Amy a chili dog", friendly ? "A date AND a hot dog? Best day ever!" : "...You're bribing me with food. It's working.", "i-chilidog:1 a+12 h", undefined, R("item:chilidog:1")]);
      push(["💎 Give Amy a shiny gem", "It's BEAUTIFUL! I'll treasure it forever! Here, take my savings!", "i-gem:1 i+rings:70 a+18", undefined, R("item:gem:1")]);
      push(["💸 Ask Amy for a LOT of rings", "Whoa. That's my party fund... What's it for?", "a+2", [
        ["\"A very good cause.\"", "...Okay! But I'm coming with you to see it spent!", "i+rings:100 a+10 c"],
        ["\"Don't worry about it.\"", "...Now I HAVE to worry about it!", "a-6"],
      ], R("rel:40")]);
      if (enemy) push(["😏 Beg Amy for rings anyway", "HA! You've got nerve. Here's ONE ring. For the comedy.", "i+rings:1 a-2"]);
      break;

    case "knuckles":
      push(["🟩 Ask Knuckles for an emerald shard", g >= 35 ? "Found a loose one on the ridge. Don't lose it." : "No. These are guardian-issued. ...Ugh, fine, one.", "i+emeraldshard:1 a+3", undefined, R("rel:20")]);
      push(["💎 Ask Knuckles for a gem", g >= 40 ? "Here. It's only shiny, not sacred." : "My stash?! ...Take it before I change my mind.", "i+gem:1 a+3", undefined, R("rel:30")]);
      push(["🌭 Give Knuckles a chili dog", "GRAPES are the guardian food. ...But I'll eat this.", "i-chilidog:1 a+10 h", undefined, R("item:chilidog:1")]);
      push(["💎 Give Knuckles a shiny gem", "For the altar collection! You're... surprisingly decent, Sonic.", "i-gem:1 a+16 i+rings:25", undefined, R("item:gem:1")]);
      push(["🟩 Hand over an emerald shard", "You FOUND one? Hand it here — the altar feels complete again!", "i-emeraldshard:1 a+20 s+600 i+rings:30", undefined, R("item:emeraldshard:1")]);
      push(["🛡️ Ask Knuckles to guard your stuff", friendly ? "Nothing touches your gear while I'm on duty." : "Guard YOUR stuff? ...Fine. But I'm watching you.", "sh a+5", undefined, R("rel:10")]);
      push(["💪 Ask Knuckles to break something open", friendly ? "Stand back. HRRAAGH! There's your way in." : "Fine. But only because it's fun.", "q i+rings:20 s+400 a+3", undefined, R("rel:5")]);
      if (enemy) push(["😏 Ask the guardian for a gift", "A gift?! From ME?! To a THIEF?! GET OUT!", "a-6 F"]);
      break;

    case "shadow":
      push(["🔋 Ask Shadow for a Chaos Drive", g >= 30 ? "Take it. Don't waste my energy." : "...You ask a lot. Here. Once.", "i+chaosdrive:1 b a+4", undefined, R("rel:20")]);
      push(["🔮 Ask Shadow for a psychic core", g >= 45 ? "Silver left it. It's yours. Don't ask why I have it." : "No. ...You're still here. Fine. Take it.", "i+psychiccore:1 a+4", undefined, R("rel:35")]);
      push(["🌭 Give Shadow a chili dog", friendly ? "...Acceptable. Greasy, but acceptable." : "Bribery. Lazy bribery. ...I'll eat it.", "i-chilidog:1 a+14 h", undefined, R("item:chilidog:1")]);
      push(["💎 Give Shadow a shiny gem", "Keep your trinkets. ...But I'll hold it. For safekeeping.", "i-gem:1 a+12", undefined, R("item:gem:1")]);
      push(["🛡️ Ask Shadow to watch your back", friendly ? "Stay close. Nothing gets through me." : "Hmph. If you die, that's your fault.", "sh c a+5", undefined, R("rel:15")]);
      if (enemy) push(["😏 Ask the Ultimate Lifeform for charity", "Charity is for the weak. So is asking twice.", "a-4"]);
      break;

    case "eggman":
      push(["🔴 Ask Eggman for a badnik core", g >= 0 ? "Take it! Consider it Imperial foreign aid!" : "From MY supplies?! ...Fine. For science.", "i+badnikcore:1 a+3", undefined, R("rel:-30")]);
      push(["🗝️ Ask Eggman for a keycard", g >= 25 ? "Level 2 access! Don't tell Knuckles!" : "Absolutely not! ...Unless you join me.", "i+keycard:1 a+3", undefined, R("rel:25")]);
      push(["⚙️ Ask Eggman for spare parts", g >= 10 ? "My scraps are your scraps, associate!" : "MINE. ...Oh, take them, you pest.", "i+parts:2 a+3", undefined, R("rel:-10")]);
      push(["💎 Sell Eggman a shiny gem", "OHOHO! A genuine gem! Here's your blood money!", "i-gem:1 i+rings:90 a+6", undefined, R("item:gem:1")]);
      push(["⚙️ Sell Eggman 3 spare parts", "Excellent! My factories thank you, hedgehog!", "i-parts:3 i+rings:60 a+4", undefined, R("item:parts:3")]);
      push(["🌭 Give Eggman a chili dog", "An Egg-Dog?! ...You DO have taste. Fine. Truce for today.", "i-chilidog:1 a+12 h", undefined, R("item:chilidog:1")]);
      if (enemy) push(["😏 Ask the doctor for free stuff", "FREE?! I'd sooner donate my mustache comb!", "a-3"]);
      break;

    case "rouge":
      push(["💎 Ask Rouge for a gem", g >= 35 ? "For you, handsome? Just this once~" : "Gems are EARNED, sugar. ...Fine. One.", "i+gem:1 a+3", undefined, R("rel:25")]);
      if (sc.debt <= 0) push(["💍 Ask Rouge to front you 60 rings", g >= 20 ? "A girl loves a gamble. Sixty — with interest~" : "My rings? Ha! ...Take sixty and owe me eighty.", "i+rings:60 DEBT:80 a+2", undefined, R("rel:10")]);
      push(["🗝️ Ask Rouge to swipe a keycard", g >= 40 ? "Nine seconds. It's yours~ Don't ask whose pocket." : "Risky. But you're worth the risk~", "i+keycard:1 a+4 s+300", undefined, R("rel:30")]);
      push(["💎 Give Rouge a shiny gem", "Ooh, genuine! You DO know how to treat a lady~", "i-gem:1 a+16 i+rings:50", undefined, R("item:gem:1")]);
      push(["🗝️ Give Rouge an Egg keycard", "Egg-tech! I'll get this copied. Split's 60/40, my favor~", "i-keycard:1 i+rings:55 a+12", undefined, R("item:keycard:1")]);
      push(["🔧 Give Rouge Vector's wrench", "The detective's OWN wrench?! I'm framing this. Here's a gem.", "i-wrench:1 i+gem:1 a+14", undefined, R("item:wrench:1")]);
      push(["🎒 Ask Rouge to pickpocket for you", g >= 25 ? "Who's the mark?" : "You want a CRIMINAL favor? Cute.", "a+2", [
        ["\"Eggman.\"", "His pockets are 90% receipts... and 40 rings. Enjoy~", "i+rings:40 a+6"],
        ["\"Vector.\"", "He's broke. I left him a tip instead. Feel bad now?", "a+8"],
      ], R("rel:20")]);
      break;

    case "metal":
      push(["🔋 Request a Chaos Drive from Metal", g >= 20 ? "TRANSFER COMPLETE. DO NOT DEPLETE IT." : "ALLOCATING... ANOMALOUS. ...DONE.", "i+chaosdrive:1 b a+4", undefined, R("rel:0")]);
      push(["🔴 Request a badnik core from Metal", g >= 25 ? "SPARE CORE RELEASED. HANDLE WITH CARE." : "GIVING MY OWN PARTS... ILLOGICAL. ...DONE.", "i+badnikcore:1 a+4", undefined, R("rel:15")]);
      push(["⚙️ Give Metal 3 spare parts", "COMPONENTS ACCEPTED. INTEGRITY AT 104%.", "i-parts:3 a+14 s+400", undefined, R("item:parts:3")]);
      push(["🌭 Give Metal a chili dog", "I LACK A DIGESTIVE TRACT. ...I WILL KEEP IT ANYWAY.", "i-chilidog:1 a+16", undefined, R("item:chilidog:1")]);
      if (enemy) push(["😏 Ask the machine for a gift", "CHARITY PROTOCOL: NOT INSTALLED.", "a-3"]);
      break;

    case "big":
      push(["🐟 Ask Big for a fish", g >= 10 ? "Here you go! Caught it this morning." : "Oh... okay. Here.", "i+fish:1 h a+4", undefined, R("rel:0")]);
      push(["🎣 Ask to borrow Big's golden lure", g >= 35 ? "Froggy says you can. Bring it back!" : "It's my best lure... but okay. Careful!", "i+lure:1 a+4", undefined, R("rel:25")]);
      push(["🌭 Give Big a chili dog", friendly ? "For me?! You're the best, Sonic!" : "Mmm... thanks, I guess.", "i-chilidog:1 a+12 h", undefined, R("item:chilidog:1")]);
      push(["🐟 Give Big a fresh fish", "For the pond? Hehe, Froggy's got a new friend!", "i-fish:1 a+14 i+rings:20", undefined, R("item:fish:1")]);
      push(["🎣 Give Big back his golden lure", "My lucky lure! You're a real pal, Sonic.", "i-lure:1 a+20 i+rings:35", undefined, R("item:lure:1")]);
      break;

    case "blaze":
      push(["🔆 Ask Blaze for a Sol Charm", g >= 30 ? "Guard it well. It carries real flame." : "You'd lose it. ...Take it anyway.", "i+solcharm:1 sh a+4", undefined, R("rel:20")]);
      push(["🌭 Give Blaze a chili dog", friendly ? "Sol cuisine this is not... but thank you, Sonic." : "...I will accept this. Once.", "i-chilidog:1 a+14 h", undefined, R("item:chilidog:1")]);
      push(["💎 Give Blaze a shiny gem", "A royal gift? I'll have it set into the palace record.", "i-gem:1 a+16 i+rings:40", undefined, R("item:gem:1")]);
      push(["🌸 Give Blaze a wild flower", "How did you know I keep these? ...Thank you.", "i-flower:1 a+18 h", undefined, R("item:flower:1")]);
      if (enemy) push(["😏 Ask a princess for a handout", "Royalty does not distribute pity. Earn it.", "a-4"]);
      break;

    case "silver":
      push(["🔮 Ask Silver for a psychic core", g >= 25 ? "Careful, it's unstable in this era! Here!" : "Hmm... I probably won't miss it. Take it!", "i+psychiccore:1 a+4", undefined, R("rel:15")]);
      push(["🍎 Ask Silver for an apple", g >= 0 ? "Fresh from the future... I mean, the tree! Here!" : "It's my lunch, but sure!", "i+apple:1 h a+4", undefined, R("rel:0")]);
      push(["🍎 Give Silver an apple", "You remembered! In my time these are legends!", "i-apple:1 a+16 i+rings:25 h", undefined, R("item:apple:1")]);
      push(["🍪 Give Silver a Chao cookie", "A cookie from this era! I'm keeping the crumbs too!", "i-cookie:1 a+14 h", undefined, R("item:cookie:1")]);
      break;

    case "vector":
      push(["🔧 Ask Vector for a tool kit", g >= 20 ? "Client discount! Bring it back, it's rented!" : "Tool rental's 20 rings. ...Fine, free this once.", "i+tool:1 a+3", undefined, R("rel:10")]);
      if (sc.debt <= 0) push(["💰 Ask Vector for a business loan", "Chaotix Credit Union! 50 now, 70 back by Friday. Deal?", "i+rings:50 DEBT:70 a+2", undefined, R("rel:5")]);
      push(["🔨 Ask about Vector's wrench", "This? Never leaves my belt. Family heirloom, pal.", "a+2", [
        ["Offer 60 rings for it", "SIXTY?! ...You've got a deal, you maniac.", "i-rings:60 i+wrench:1 a+12", undefined, R("item:rings:60")],
        ["\"It's kind of rusty.\"", "RUSTY?! It's PATINA! Get out!", "a-10 F"],
      ]]);
      push(["💸 Hire Vector for info (25 rings)", "Standard rate! Here's everything I know.", "i-rings:25 a+6 s+400", undefined, R("item:rings:25")]);
      push(["🐟 Give Vector a fresh fish", "Dinner AND a clue? You're my favorite client!", "i-fish:1 a+14 i+rings:30", undefined, R("item:fish:1")]);
      push(["💍 Give Vector 50 rings", "A RETAINER! You're officially my best client!", "i-rings:50 a+20 s+300", undefined, R("item:rings:50")]);
      if (enemy) push(["😏 Ask the broke detective for money", "Broke?! I'm CASH-FLOW CHALLENGED! Get out!", "a-5"]);
      break;

    case "cream":
      push(["🍪 Ask Cream for a cookie", g >= 0 ? "Of course, Mr. Sonic! Cheese made extra!" : "...Here. Please be kinder.", "i+cookie:1 h a+4", undefined, R("rel:-10")]);
      push(["🌸 Ask Cream for a flower", g >= 5 ? "A blue one! It matches your shoes!" : "One flower. Please be gentle with it.", "i+flower:1 a+4", undefined, R("rel:0")]);
      push(["🌸 Give Cream a wild flower", "For the garden! Cheese is so happy!", "i-flower:1 a+14 i+rings:20", undefined, R("item:flower:1")]);
      push(["🐟 Give Cream a fresh fish", "For the Chao pond! They'll make a friend of it!", "i-fish:1 a+16 sh", undefined, R("item:fish:1")]);
      push(["🌭 Give Cream a chili dog", "Mother says spicy is naughty... but thank you, Mr. Sonic!", "i-chilidog:1 a+10 h", undefined, R("item:chilidog:1")]);
      break;
  }
  return out;
}

// =============== BARTER (item-for-item, driven by each character's wants/gives) ===============
import { SNAP_ABILITIES, ITEMS, type ItemId } from "./inventory";
import { NPC_META, type NPCId } from "./social";

const BARTER_VOICE: Record<string, [string, string]> = {
  tails:    ["Ooh, trade? Let me see what you've got.",  "Deal! Careful, it's calibrated."],
  knuckles: ["Trade? Fine. Make it fair.",               "...Hmph. Fair trade. Take it."],
  amy:      ["A trade! Like a little date~",              "Yay! Here you go, darling~"],
  shadow:   ["State your offer. Quickly.",                "Acceptable. Take it and go."],
  eggman:   ["Commerce! My favorite crime!",              "Pleasure doing business, rodent!"],
  rouge:    ["Ooh, haggling~ I LOVE haggling.",           "Done~ You drive a soft bargain."],
  metal:    ["EXCHANGE PROTOCOL ONLINE.",                 "TRANSACTION COMPLETE."],
  big:      ["Trade? Okay! Froggy likes trades.",         "Here you go, buddy!"],
  blaze:    ["A royal exchange. Very well.",              "The Sol court approves."],
  silver:   ["Trading! In the future, we... never mind!", "Awesome! Thanks, Sonic!"],
  vector:   ["Barter? Chaotix accepts barter!",           "Cha-ching! Receipt's in the mail."],
  cream:    ["A swap? Cheese says yes!",                  "Thank you, Mr. Sonic! Here!"],
};

export function barterTree(id: string, aff: number): Act[] {
  const ab = SNAP_ABILITIES[id];
  if (!ab || aff < -10) return [];
  const [open, close] = BARTER_VOICE[id] ?? ["Trade?", "Deal."];
  const kids: Act[] = [];
  // Each character wants up to 3 things and gives up to 5; generate uneven, character-specific swaps.
  ab.wants.forEach((w, wi) => {
    const give = ab.gives[(wi + 1) % ab.gives.length];
    if (!give || give === w) return;
    const wName = ITEMS[w as ItemId]?.name ?? w, gName = ITEMS[give as ItemId]?.name ?? give;
    const wIcon = ITEMS[w as ItemId]?.icon ?? "📦", gIcon = ITEMS[give as ItemId]?.icon ?? "📦";
    const qty = w === "rings" ? 30 : 1;
    kids.push([
      `${wIcon} Trade ${qty > 1 ? qty + " " : ""}${wName} → ${gIcon} ${gName}`,
      close,
      `i-${w}:${qty} i+${give}:1 a+4`,
      undefined,
      R(`item:${w}:${qty}`),
    ]);
  });
  kids.push([`❓ "What are you looking for?"`, `${open} I'm after ${ab.wants.map((w) => ITEMS[w as ItemId]?.name ?? w).join(", ")}. I can part with ${ab.note}.`, "a+1"]);
  return kids;
}

// =============== SUPER ACTIONS (build / raid / war / time / theft) ===============
export interface SuperCtx {
  tornado: number; structures: { id: number; kind: string; owner: string; built: boolean; hp: number; tier?: number }[];
  war: string; faction: string; emeralds: number; master: string; metalTurned: boolean; raidFlags: string[];
  delivery: string | null;
  eggmanParts: number;
  eggmanCores: number;
  eggmanDrives: number;
  colossusReady: boolean;
  masterEmerald: string;
  lowProfile: boolean;
  units: { id: number; kind: string; owner: string; target: string }[];
  reputation: number;
}

export function superTree(id: string, aff: number, ctx: SuperCtx): Act[] {
  const out: Act[] = [];
  const has = (n: number) => `item:parts:${n}`;
  const noSt = (kind: string, owner: string) => `nost:${kind}:${owner}`;

  // ---- BUILD (needs parts AND rings; both checked before the option is offered) ----
  if (id === "tails" || id === "eggman") {
    const isE = id === "eggman";
    const kids: Act[] = [];
    const discounted = ctx.structures.some((s) => s.kind === "workshop" && s.built);
    const rq = (parts: number, rings: number, ...more: string[]) => R(has(parts), `item:rings:${discounted ? Math.ceil(rings / 2) : rings}`, ...more);
    if (!isE) {
      for (const [who, flavour] of [
        ["amy", "A real house! She's going to cry happy tears."], ["big", "Lakefront property! He'll love it."],
        ["vector", "A proper agency at last!"], ["cream", "Safest little cottage on the island!"],
        ["tails", "Finally, a place to keep my blueprints dry!"], ["knuckles", "A house with a clear view of the altar."],
        ["shadow", "A quiet room to watch the night from."], ["rouge", "A private safe and a balcony."],
        ["metal", "A charging bay he can call home."], ["blaze", "A warm hearth on this cold island."], ["silver", "A real home in this timeline."],
      ]) kids.push([`🏠 Build ${who}'s house (4⚙️ 40💍)`, flavour, `BUILD:house:${who}`, undefined, rq(4, 40, noSt("house", who))]);
      kids.push(["🔧 Build Tails' Workshop / Hangar (6⚙️ 60💍)", "Now I can build real things. Watch this!", "BUILD:workshop:tails i+parts:2", undefined, rq(6, 60, "nost:workshop:tails")]);
      kids.push(["🟨 Install a Mega Spring (2⚙️ 25💍)", "Installed! It'll fling you sky-high!", "BUILD:spring:zone", undefined, rq(2, 25, "nost:spring:zone4")]);
      kids.push(["➡️ Lay down a Booster Pad (2⚙️ 25💍)", "Free speed, forever!", "BUILD:booster:zone", undefined, rq(2, 25, "nost:booster:zone4")]);
      kids.push(["🌸 Plant a Chao Garden (2⚙️ 30💍)", "The rescued Chao finally have a real home!", "BUILD:garden:cream", undefined, rq(2, 30, "nost:garden:any")]);
      kids.push(["🗿 Commission a statue of Sonic (3⚙️ 45💍)", "A statue of YOU? ...Okay, it's kind of great.", "BUILD:statue:zone s+1500", undefined, rq(3, 45, "nost:statue:any")]);
      kids.push(["⚡ Build a Chaos Generator (7⚙️ 70💍)", "Infinite boost trickle! The whole zone hums!", "BUILD:generator:zone b", undefined, rq(7, 70, "nost:generator:any")]);
      const lv = ctx.tornado;
      const hasRunway = ctx.structures.some((s) => s.kind === "workshop" && s.owner === "tails" && (s.tier ?? 1) >= 2);
      if (lv === 0 && !hasRunway) {
        kids.push(["🛠️ Tails needs his runway first (upgrade the Workshop to Tier 2)", "I can't even park her without a runway! Build my workshop up first.", "a+1"]);
      } else if (lv < 3) {
        kids.push([`✈️ Build/Upgrade the Tornado Lv ${lv} → ${lv + 1} (10⚙️ 100💍)`,
          lv === 0 ? "She'll roll out on my runway and actually FLY! This is the big one!"
          : lv === 1 ? "Chaos coil installed! Higher, faster, louder!" : "She's a legend now, Sonic. Maximum Tornado!",
          "TORNADO a+15 b sp s+2000 rep+5", undefined, R(has(10), "item:rings:100", `tornado:${lv}`)]);
      }
    } else {
      const baseCount = ctx.structures.filter((s) => s.kind === "base" && s.owner === "eggman").length;
      if (!baseCount) kids.push(["🏭 Authorize Eggman's first base (FREE)", "My first foothold! I'll fly there and supervise every bolt!", "EGGJOB:base a+8 rep-10"]);
      else {
        kids.push(["🏭 Authorize another Egg Base (18 parts, 5 cores)", "Expansion! I'll survey a distant sector personally.", "EGGJOB:base rep-12", undefined, R("eggstock:18", "eggcore:5")]);
        kids.push(["⛏️ Authorize an Egg Mine (7 parts)", "More mines, more parts, more GLORY!", "EGGJOB:mine rep-5", undefined, R("eggstock:7")]);
        kids.push(["🏗️ Authorize a Robot Factory (12 parts, 4 cores, 1 drive)", "An assembly line for my mechanical legions!", "EGGJOB:factory rep-12", undefined, R("eggstock:12", "eggcore:4", "eggdrive:1", "nost:factory:any")]);
        kids.push(["🔫 Authorize an Egg Turret (8 parts, 2 cores)", "I'll fly out and choose the nastiest angle!", "EGGJOB:turret rep-8", undefined, R("eggstock:8", "eggcore:2")]);
        kids.push(["🏠 Let Eggman build his own villa (6 parts)", "Even a tyrant deserves a hot tub!", "EGGJOB:house", undefined, R("eggstock:6", "nost:house:eggman")]);
      }
    }
    kids.push(["🛠️ Where do resources come from?", isE ? "Base first. Mines produce parts. Bases produce cores. Upgraded bases synthesize Chaos Drives. Factories spend all three." : "Badniks drop cores; I turn cores into parts. Rocks hide a few too. Or trade me a Chaos Drive.", "a+1"]);
    out.push(["🏗️ Build something…", discounted ? "Our workshop halves ring costs on structures. Parts still cost the same!" : isE ? "Ohoho! State your order, my architect is EAGER." : "Blueprints ready! What are we building?", "", kids]);

    const upgrades: Act[] = ctx.structures
      .filter((s) => s.owner === id && ["workshop", "base", "mine", "factory", "turret"].includes(s.kind))
      .filter((s) => {
        const max = s.kind === "workshop" ? 4 : 3;
        return (s as typeof s & { tier?: number }).tier === undefined || ((s as typeof s & { tier?: number }).tier ?? 1) < max;
      })
      .map((s) => {
        const tier = (s as typeof s & { tier?: number }).tier ?? 1;
        const parts = 3 + tier * 3, rings = 35 + tier * 25;
        const nextFeature = s.kind === "workshop" ? ["runway", "palm-lined runway", "research lab"][tier - 1]
          : s.kind === "base" ? ["command tower", "radar and super-laser"][tier - 1]
          : s.kind === "mine" ? ["ore processor", "giant drill"][tier - 1]
          : s.kind === "factory" ? ["assembly wing", "heavy-unit foundry"][tier - 1]
          : "twin cannon system";
        return [`⬆️ Upgrade ${s.kind} #${s.id} to Tier ${tier + 1} (${parts}⚙️ ${rings}💍)`,
          `Adding the ${nextFeature}. You'll see the difference from across the island!`,
          `UPGRADE:${s.id} i-parts:${parts} i-rings:${rings}`, undefined,
          R(`building:${s.id}`, `item:parts:${parts}`, `item:rings:${rings}`)] as Act;
      });
    if (upgrades.length) out.push(["⬆️ Upgrade an existing installation…", "Upgrades add real new facilities, not just stronger walls.", "", upgrades]);
  }

  // ---- PROMISES (a commitment you can keep or break) ----
  if (!ctx.raidFlags.includes("promise:" + id) && aff > -10) {
    const promiseKids: Act[] = [];
    if (id === "amy") promiseKids.push(["Promise Amy a house by sunset", "You PROMISE? Sonic, I'm holding you to that!", "PROMISE:house_amy a+8"]);
    if (id === "knuckles") promiseKids.push(["Promise Knuckles you'll never touch the altar", "Hmph. Words are cheap. But... noted.", "PROMISE:no_altar a+6"]);
    if (id === "tails") promiseKids.push(["Promise Tails you'll bring 10 parts for the Tornado", "Really?! Then I'll start on the frame today!", "PROMISE:parts_tails a+8"]);
    if (id === "cream") promiseKids.push(["Promise Cream you'll rescue every Chao", "Every single one? Cheese says thank you, Mr. Sonic!", "PROMISE:all_chao a+8"]);
    if (id === "big") promiseKids.push(["Promise Big you'll bring back his lure", "Okay! Froggy will wait too.", "PROMISE:lure_big a+6"]);
    if (promiseKids.length) out.push(["🤞 Make a promise…", "A promise? From you? ...Go on.", "", promiseKids]);
  }
  // Fulfil open promises
  if (ctx.raidFlags.includes("promise:" + id)) {
    if (id === "amy" && ctx.structures.some((s) => s.kind === "house" && s.owner === "amy")) out.push(["✅ \"Amy — your house is done, like I promised.\"", "You KEPT it! Sonic... nobody ever keeps promises to me!", "FULFIL a+30 i+rings:60 !"]);
    if (id === "tails") out.push(["✅ \"Tails — here are the 10 parts I promised.\"", "You actually brought them! Tornado frame, here we go!", "FULFIL i-parts:10 a+25 i+blueprint:1 !", undefined, R("item:parts:10")]);
    if (id === "big") out.push(["✅ \"Big — your lure, safe and sound.\"", "My lure! You kept your word. Froggy's proud of you.", "FULFIL i-lure:1 a+25 i+rings:40", undefined, R("item:lure:1")]);
    if (id === "knuckles" && ctx.master === "altar") out.push(["✅ \"Knuckles — I kept my word. Altar's untouched.\"", "...You did. Huh. Maybe you're alright, hedgehog.", "FULFIL a+22"]);
  }

  // ---- RAID / DESTROY ----
  const targets = ctx.structures.filter((s) => s.built);
  if (targets.length > 0) {
    const kids: Act[] = [];
    for (const s of targets.slice(0, 6)) {
      const own = s.owner === id ? " (yours)" : ` (${s.owner})`;
      if (id === "shadow") kids.push([`💥 Annihilate the ${s.kind}${own}`, "CHAOS BLAST. ...Consider it a smear on the horizon.", `DESTROY:${s.id}`, undefined, `building:${s.id}`]);
      else if (id === "rouge") kids.push([`🕵️ Rob the ${s.kind}${own}`, "In and out before anyone blinks~ Look what I found!", `ROB:${s.id}`, undefined, `building:${s.id}`]);
      else if (id === "eggman") kids.push([`🏭 Send badniks to raid the ${s.kind}${own}`, "OHOHO! Relocate their valuables to MY base!", `ROB:${s.id}`, undefined, `building:${s.id}`]);
      else kids.push([`💥 Smash the ${s.kind}${own} yourself`, "You want me to wreck it?! ...Say less.", `DESTROY:${s.id}`, undefined, `building:${s.id}`]);
    }
    if (kids.length) out.push(["🎯 Raid or destroy a structure…", id === "rouge" ? "Ooh, targets~ Name one." : "Destruction? My favorite subject.", "", kids]);
  }
  if (id === "tails" || id === "eggman" || id === "knuckles") {
    const repairs: Act[] = targets.filter((s) => s.hp > 0).slice(0, 7).map((s) => [
      `🛠️ Repair ${s.owner}'s ${s.kind} (#${s.id})`,
      id === "tails" ? "Tightened every bolt. It feels solid again!" : id === "eggman" ? "Egg-repair drones deployed! Don't look at the invoice." : "I hammered the dents flat. By hand.",
      `FIX:${s.id}`, undefined, R(`building:${s.id}`, "item:parts:2"),
    ]);
    if (repairs.length) out.push(["🛠️ Repair a building (2 parts)…", "Point me toward the damaged one.", "", repairs]);
  }
  // Eggman's own repair robots and guard badniks are ordered through dialogue.
  if (id === "eggman") {
    const base = ctx.structures.find((s) => s.kind === "base" && s.owner === "eggman");
    const canRepair = base && ((base as { tier?: number }).tier ?? 1) >= 2;
    const eggBuildings = ctx.structures.filter((s) => s.owner === "eggman");
    if (canRepair) {
      out.push(["🤖 Deploy an Egg Repair Robot (3 parts)", "Maintenance drones dispatched! My empire will never crumble!", "EGGREPAIR rep-2", undefined, R("eggstock:3")]);
      out.push(["🔧 Order all repair robots to the worst-damaged structure", "Priority override! Patch the biggest hole first!", "EGGREPAIRALL a+2"]);
    }
    if (eggBuildings.length) out.push(["🐜 Authorize guard badniks for my installations (4 parts, 1 core)",
      "Tiny defenders at every door! Let the hedgehog try now!", "EGGGUARD rep-4", undefined, R("eggstock:4", "eggcore:1")]);
    out.push(["🚨 Reorganize troop priorities…", "Base first, factories second, mines third. But I can rotate!", "", [
      ["🛡️ Rotate every idle unit to defend the HQ", "All units, protect the main base! Nothing gets through!", "ORDER:defend a+2"],
      ["🚨 Send idle units to patrol my mines", "Circus patrols around every mine shaft. Go!", "ORDER:patrol a+2"],
      ["⚔ Release all units to attack", "Forget defence — TOTAL ASSAULT! Destroy them all!", "ORDER:hunt rep-6"],
      ["🏳️ Withdraw everyone back to base", "Recall! We defend, we do not gamble!", "ORDER:withdraw a+1"],
    ]]);
  }

  // ---- PERSUASION (deterministic social checks; success unlocks things no item can buy) ----
  if (id === "knuckles" && ctx.master === "altar") out.push(["🗣️ Persuade Knuckles to LEND you the Master Emerald", "...Sixty seconds. SIXTY. And I'm counting out loud.", "PERSUADE:70 T G a+5 rep+4 !"]);
  if (id === "shadow" && !ctx.metalTurned) out.push(["🗣️ Convince Shadow to teach you Chaos Control", "...Fine. Focus your breath. Feel the drift of time. Now — CHAOS CONTROL.", "PERSUADE:50 C a+10 !"]);
  if (id === "eggman" && ctx.structures.some((s) => s.owner === "eggman" && s.built)) out.push(["🗣️ Talk Eggman into surrendering a fortification", "GRR... one. ONE. Because the paperwork is cheaper than fighting you.", "PERSUADE:30 BOMB a-6 rep+8"]);
  if (id === "amy") out.push(["🗣️ Sweet-talk Amy into forgiving your debt", "Ohh... those eyes. FINE. Debt forgiven. This time~", "PERSUADE:60 DEBT:clear a+4", undefined, R("rel:20")]);
  if (id === "rouge") out.push(["🗣️ Convince Rouge to reveal where a Red Star Ring is", "For you? There's one tucked behind the northeast tower's top. Don't tell Red~", "PERSUADE:45 s+800 a+6"]);
  if (id === "vector") out.push(["🗣️ Talk Vector into waiving his fee", "Waive the— ...you know what? First one's free. Chaotix hospitality.", "PERSUADE:40 i+tool:1 a+6"]);
  if (id === "silver") out.push(["🗣️ Persuade Silver to fast-forward to nightfall", "Hold on tight... the sun's going down!", "PERSUADE:25 N a+4"]);
  if (id === "cream") out.push(["🗣️ Ask Cream sweetly for a Chao escort", "Cheese will fly with you! Please bring him home safe!", "PERSUADE:20 c sh a+6"]);

  // ---- REPUTATION-GATED (villain / hero exclusive) ----
  if (id === "eggman") out.push(["😈 Offer to become Eggman's enforcer (villain rep)", "OHOHO! A REAL villain at last! Here — imperial signing bonus!", "i+rings:120 i+badnikcore:2 a+20 rep-25 !", undefined, R("repmax:-20")]);
  if (id === "knuckles") out.push(["🦸 Ask Knuckles to name you Honorary Guardian (hero rep)", "...An honorary guardian. Don't make me regret this. Take the shard.", "i+emeraldshard:2 a+25 rep+5 !", undefined, R("rep:70")]);
  if (id === "tails") out.push(["🦸 Ask Tails to unveil the Sonic Statue plans (hero rep)", "You earned it! The island WANTS to see you in bronze!", "i+blueprint:1 i+parts:3 a+10", undefined, R("rep:60", "nost:statue:any")]);

  // ---- EGGMAN'S WAR ECONOMY: mines, parts trade, and directed raids ----
  if (id === "eggman") {
    const mines = ctx.structures.filter((s) => s.kind === "mine" && s.built).length;
    out.push([`⛏️ Ask about the Egg Mines (${mines} running, ${ctx.eggmanParts} parts stockpiled)`,
      mines === 0 ? "I'm surveying sites! Soon this island will be hollow and PROFITABLE!" :
      `${mines} mines, ${ctx.eggmanParts} parts in the vault. Don't get any ideas, hedgehog.`, "a+1", [
      ["💰 Buy 5 parts (60 rings)", "A fair price! For me, anyway. OHOHO!", "BUYPARTS:5:60 a+4", undefined, R("item:rings:60", "eggstock:5")],
      ["💰 Buy 12 parts (130 rings)", "Bulk discount! You're funding my empire, you know.", "BUYPARTS:12:130 a+6", undefined, R("item:rings:130", "eggstock:12")],
      ["😤 Demand free parts as tribute", "TRIBUTE?! To YOU?! ...Take three. Just stop glaring.", "BUYPARTS:3:0 a-10 MOOD-1", undefined, R("rel:20", "eggstock:3")],
      ["🗺️ Ask where the next mine will be dug", "The southeast ridge. Not that you could stop me.", "a+2 s+200"]],
    ]);
    const mainBase = ctx.structures.find((s) => s.kind === "base" && s.owner === "eggman") as (SuperCtx["structures"][number] & { tier?: number }) | undefined;
    const factory = ctx.structures.find((s) => s.kind === "factory" && s.owner === "eggman") as (SuperCtx["structures"][number] & { tier?: number }) | undefined;
    out.push(["📊 Ask for an Egg Empire production report",
      `Bases ${ctx.structures.filter((s) => s.kind === "base" && s.owner === "eggman").length} (HQ T${mainBase?.tier ?? 0}) · Mines ${mines} · Factory T${factory?.tier ?? 0} · ${ctx.eggmanParts} parts · ${ctx.eggmanCores} cores · ${ctx.eggmanDrives} drives.`, "a+1"]);
    if (!ctx.colossusReady && (factory?.tier ?? 0) >= 2) out.push(["🤖 Order a new Egg Colossus (25 parts, 8 cores, 2 drives)",
      "My arena masterpiece returns! I'll fly to the site and assemble every miserable ton myself!", "BUILDCOL !", undefined,
      R("eggstock:25", "eggcore:8", "eggdrive:2")]);
    if (mines > 0) out.push(["💣 Threaten to collapse every mine you own", "You WOULDN'T. ...You would. Fine, take six parts and leave my drills alone!",
      "PERSUADE:35 BUYPARTS:6:0 a-14 MOOD-2 rep+4", undefined, R("eggstock:6")]);

    out.push(["📡 Launch an emerald scout sweep", "My scanners only see what my machines SEE. Point them at the hedgehog!", "EGGSCOUT a+2"]);
    if (ctx.units.length) out.push(["🥚 Order the robots to seize the observed emerald", "It's logged. Take it — worth the risk or not!", "EGGHUNT a+4 rep-8 !"]);
    if (ctx.masterEmerald === "sonic" || ctx.masterEmerald === "altar") {
      out.push(["💎 STEAL THE MASTER EMERALD (+500% industry, huge risk)",
        "Knuckles and Rouge would hunt me to the ends of the island... but the POWER! OHOHO!",
        "EGGMASTER a+6 rep-25 !", undefined, R("rel:-10")]);
    }
    if (ctx.war !== "war" && !ctx.lowProfile) out.push(["🚀 Declare WAR on the island", "FINALLY! Full mobilization! Turrets, bases, BADNIKS!", "WAR a+10 !"]);
    else if (ctx.lowProfile) out.push(["🐌 Stay in low profile", "Not yet... I'm not strong enough. Patience...", "a+1"]);
    else out.push(["🕊️ Stand the army down", "A tactical... retreat. FINE. But I want it in writing.", "TRUCE a-4"]);

    // Ordering a strike is only possible while allied with him.
    if (ctx.faction === "eggman" && mines > 0) {
      const strike: Act[] = [];
      if (mainBase) strike.push(["Send an Eggmobile at Knuckles", "The echidna won't know what hit his altar!", "RAID:eggmobile:knuckles rep-10", undefined, R("eggstock:4", "eggcore:1")]);
      if (factory) {
        strike.push(["Send an Egg Walker at Tails", "That fox's workshop is due for demolition!", "RAID:robot:tails rep-14", undefined, R("eggstock:7", "eggcore:2")]);
        strike.push(["Send an Egg Walker at Amy", "Her hammer versus my hydraulics! Place your bets!", "RAID:robot:amy rep-14", undefined, R("eggstock:7", "eggcore:2")]);
      }
      if ((factory?.tier ?? 0) >= 2) strike.push(["Launch an Egg Tank at Vector", "THE EGG TANK ROLLS! Chaotix Agency, prepare to be flattened!", "RAID:eggtank:vector rep-20", undefined, R("eggstock:12", "eggcore:4", "eggdrive:1")]);
      if ((mainBase?.tier ?? 0) >= 3 && (factory?.tier ?? 0) >= 3 && !ctx.units.some((u) => u.kind === "eggcarrier")) {
        strike.push(["Launch the TRUE Egg Carrier at Tails", "THE FLYING FORTRESS RISES! Super-laser charging!", "RAID:eggcarrier:tails rep-30", undefined,
          R("eggstock:40", "eggcore:15", "eggdrive:4")]);
      }
      if (strike.length) out.push(["🎯 Order a machine strike on someone…", "OHOHO! Point and I shall unleash! Who suffers today?", "", strike]);
    }
    if (ctx.units.length > 0) out.push([`🛑 Call off the ${ctx.units.length} machine(s) currently attacking`, "Recall them?! ...The fuel bill IS obscene. Fine.", "RECALL a-6 rep+10"]);
  }

  // ---- RETAKING THE MASTER EMERALD (draws Sonic into the hunt too) ----
  if (ctx.master === "eggman" && id !== "eggman" && id !== "metal" && aff > 0) {
    out.push([`⚔️ Rally a strike on the Egg Base holding the Master Emerald`,
      id === "knuckles" ? "IT'S MINE! Lead the way and I'll smash every turret!" :
      id === "rouge" ? "That gem's calling my name anyway. Let's go~" :
      "For Knuckles? Fine — but we hit the base hard and fast!",
      "RETAKEMASTER a+22 rep+14 !"]);
  }

  // ---- DEFENDING THE ISLAND (only friends will answer the call) ----
  if (ctx.units.length > 0 && id !== "eggman" && id !== "metal" && aff > -10) {
    const raid = ctx.units[0];
    out.push([`🛡️ "${NPC_META[raid.target as NPCId]?.name ?? "Someone"} is under attack — fight with me!"`,
      aff > 40 ? "Say no more. Let's wreck that machine together!" : "...Fine. But only because innocents are involved.",
      "RALLY a+14 c rep+6 !"]);
    out.push(["🏚️ Ask them to shelter the victim in their home", "My door is open. Send them over — they'll be safe.", "SHELTER a+10 rep+8", undefined, R(`struct:house`)]);
  }

  // ---- HIRED CONSTRUCTION: other characters will not build for free ----
  if ((id === "tails" || id === "eggman") && ctx.structures.some((s) => s.kind === "workshop" || s.kind === "base")) {
    out.push(["📜 Commission a build for someone else (contract)…",
      id === "eggman" ? "I don't do charity. Rings first, blueprints second." : "I'll happily build for a friend — but materials aren't free.", "", [
      ["Pay 90 rings: house for Amy", "Contract signed! Foundations today, roof tomorrow.", "CONTRACT:house:amy a+8 rep+6", undefined, R("item:rings:90", "item:parts:3", "nost:house:amy")],
      ["Pay 90 rings: house for Cream", "For the little one? I'll even paint it.", "CONTRACT:house:cream a+8 rep+8", undefined, R("item:rings:90", "item:parts:3", "nost:house:cream")],
      ["Pay 90 rings: house for Big", "Lakeside cabin, extra frog door. Done.", "CONTRACT:house:big a+8 rep+6", undefined, R("item:rings:90", "item:parts:3", "nost:house:big")],
      ["Pay 120 rings: workshop for Vector", "An office with a working lock! Luxury!", "CONTRACT:workshop:vector a+10 rep+6", undefined, R("item:rings:120", "item:parts:4", "nost:workshop:vector")],
    ]]);
  }
  if (id === "knuckles" && ctx.war === "war") out.push(["🛡️ Lead a counter-attack on Eggman", "About time! Guardians don't wait for permission!", "TRUCE a+18 s+800 !"]);
  if (id === "tails" && ctx.war === "war") out.push(["🕊️ Negotiate a truce with Eggman", "I'll talk to the Doctor. He owes me a favor... and a wrench.", "TRUCE a+15 s+600"]);

  // ---- SEALS (обзор): Руж ломает, Сильвер ставит ----
  if (id === "rouge") out.push(["🦇 Crack the nearest emerald seal (safecracker special)",
    "Locks, seals, hearts — nothing stays shut around me, sugar~", "ROUGEBREAK a+8 rep-4", undefined, R("rel:25", "item:rings:60")]);
  if (id === "silver") out.push(["⏳ Time-seal the nearest loose emerald",
    "IT'S NO USE stealing what's locked outside of time!", "SILVERSEAL a+8 rep+4", undefined, R("rel:20")]);

  // ---- TIME ----
  // RESTORE (обзор): в откат Сильвера попадают только ЧЕЛОВЕКОЧИТАЕМЫЕ деяния
  // («destroyed/wrecked the …»), а не технические флаги вроде mig:chili.
  if (id === "silver" && ctx.raidFlags.some((f) => f.startsWith("destroyed the") || f.startsWith("wrecked the"))) {
    const deeds = ctx.raidFlags.filter((f) => f.startsWith("destroyed the") || f.startsWith("wrecked the"));
    const last = deeds[deeds.length - 1];
    out.push([`⏪ Undo: you ${last}`, "Concentrating... the timeline folds back! As if it never happened!", "REVERT a+10 !"]);
    out.push(["⏩ Show me the consequences instead", "Careful what you wish for... look what it caused!", "a+6 s+300"]);
  }

  // ---- METAL ----
  if (id === "metal" && !ctx.metalTurned && aff >= 40) out.push(["🤖 \"Metal — leave Eggman. Work with me.\"", "...DIRECTIVE CONFLICT... RESOLVING... I CHOOSE YOU, SONIC.", "STEALMETAL a+30 !"]);
  if ((id === "tails" || id === "eggman") && !ctx.metalTurned) out.push(["🤖 Steal Metal Sonic's core code", id === "tails" ? "Plug in here... and he's mine. OURS." : "Ripping out my own creation's brain? DELICIOUS.", "STEALMETAL a+20 !", undefined, R("emerald")]);
  if ((id === "tails" || id === "eggman") && ctx.metalTurned) out.push(["🤖 Reprogram Metal back to Eggman", id === "tails" ? "Undo it? He'd be heartless again. You sure?" : "Restore my masterpiece? OHOHO! Yes!", "a+2", [
    ["Yes, revert him", "...Firmware rolled back. He won't remember us.", "UNMETAL a-15"],
    ["No, keep him loyal", "Good call. He's family now, sort of.", "a+8"],
  ]]);

  // ---- MASTER EMERALD PLOTS ----
  if (id === "eggman" && ctx.master === "sonic") out.push(["💎 Sell Eggman the Master Emerald", "THE BIG GREEN BATTERY! Name ANY price!", "GIVEGEM:eggman ! i+rings:500"]);
  if (id === "rouge" && ctx.master === "sonic") out.push(["💎 Fence the Master Emerald to Rouge", "That beauty? Top rings, and a kiss on top~", "GIVEGEM:rouge ! i+rings:350"]);
  if (id === "shadow" && ctx.master === "sonic") out.push(["🖤 Give Shadow the Master Emerald", "Then time itself kneels to us both. Chaos Control, forever.", "GIVEGEM:shadow ! C"]);
  if (id === "knuckles" && ctx.master === "sonic") out.push(["💎 Return the Master Emerald", "Hmph! About time! ...Thanks, hedgehog. Seriously.", "GIVEGEM:altar a+35"]);

  // ---- TORNADO ----
  if (id === "tails" && ctx.tornado >= 1) {
    out.push([`✈️ Take the Tornado up (Lv ${ctx.tornado})`, "Grab the wing! Going up — hold on TIGHT!", "FLY a+6 b"]);
    if (ctx.delivery) out.push([`📦 Current air-mail: ${ctx.delivery}`, "Don't abandon the package up there, Sonic!", "", [
      ["Keep flying", "That's my ace pilot!", "a+1"],
      ["Cancel this delivery", "Package returned to the workshop. We'll try another day.", "CANCELDELIVERY"],
    ]]);
    else out.push(["📦 Take an air-mail job in the Tornado…", "I've got packages waiting! Pick a route, then fly over their home.", "", [
      ["Bring Amy flower cookies at Sunset Coast", "Careful with these! She'll share the ring tips.", "DELIVER:amy:cookie"],
      ["Bring Big a new golden lure at Crystal Lake", "Drop it by the shore. Froggy will see you coming.", "DELIVER:big:lure"],
      ["Bring Cream a box of Chao treats at the garden", "Cheese can smell the cargo from a mile away!", "DELIVER:cream:cookie"],
      ["Bring Knuckles fresh grapes at the altar", "A peace offering. Try not to drop them in the snow!", "DELIVER:knuckles:apple"],
    ]]);
    if (ctx.tornado >= 2) out.push(["✈️ Bomb a hostile structure from the Tornado", "Cannons hot! Pick your target!", "", [
      ["Target the nearest hostile building", "BOOM! Direct hit! Beautiful!", "BOMB"],
    ]]);
  }

  // ---- NEW STORY SUPER ACTIONS (no construction required) ----
  if (id === "knuckles") {
    out.push(["⚖️ Propose a Guardian Pact: he patrols, you scout", "A formal pact? ...Agreed. Cover the lowlands, I hold the altar.",
      "PACT:knuckles a+20 rep+10 s+900 !", undefined, R("rel:30")]);
    out.push(["🪨 Challenge him to a boulder-breaking contest", "HA! First to pulverise ten rocks. Loser buys grapes!",
      "CONTEST:knuckles a+12 sp s+700"]);
    if (ctx.units.length) out.push(["🧱 Ask Knuckles to fortify the threatened home", "I'll brace the walls with altar stone. Nothing gets through!", "FORTIFY a+14 rep+6 !"]);
  }
  if (id === "shadow") {
    out.push(["🌑 Ask Shadow to run night patrols against Eggman", "Fine. Nothing moves in the dark without me knowing.",
      "PATROL:shadow a+16 rep+8 !", undefined, R("rel:25")]);
    out.push(["🏁 Challenge Shadow to a no-rings speed duel", "No rings. No excuses. Just velocity. GO.", "CONTEST:shadow a+14 sp b s+900"]);
    if (ctx.units.length) out.push(["🌑 Ask Shadow to Chaos-warp the lead attacker away", "CHAOS CONTROL. It wakes up in the ocean.", "WARPUNIT a+12 rep+6 !"]);
  }
  if (id === "amy") {
    out.push(["🎪 Plan a zone-wide festival with Amy", "A FESTIVAL?! I'll make the banners! Everyone will come!",
      "FESTIVAL a+22 rep+14 s+1200 !", undefined, R("item:rings:60")]);
    if (ctx.units.length) out.push(["📣 Ask Amy to evacuate everyone to Emerald Plaza", "I'll get every friend and Chao out before that machine arrives!", "EVACUATE a+16 rep+10 !"]);
  }
  if (id === "vector") {
    out.push(["🕵️ Hire the Chaotix to investigate the Egg Mines", "Undercover at a mine? Dangerous. Expensive. ...I'm in!",
      "INVESTIGATE a+12 s+800", undefined, R("item:rings:40")]);
    out.push(["📢 Put a bounty on Eggman's war machines", "A bounty board! Every ring you post, someone swings harder!",
      "BOUNTY a+10 rep+6", undefined, R("item:rings:70")]);
  }
  if (id === "rouge") {
    out.push(["🦇 Send Rouge to steal Eggman's parts stockpile", `His vault holds ${ctx.eggmanParts} parts. I'll take my cut in gems~`,
      "HEISTPARTS a+12 rep-6 !", undefined, R("rel:25", "eggstock:6")]);
    if (ctx.structures.some((s) => s.kind === "factory" && s.owner === "eggman")) out.push(["🧨 Send Rouge to sabotage the Robot Factory", "One shaped charge in the assembly line. Nobody sees me go in~", "SABOTAGE a+14 rep+4 !", undefined, R("rel:30")]);
  }
  if (id === "silver") {
    out.push(["🔮 Ask Silver to foresee Eggman's next target", "Concentrating... I see it! I'll mark who he's coming for!",
      "FORESEE a+10 s+600"]);
    if (ctx.units.length) out.push(["⏱️ Ask Silver to freeze every war machine in time", "Psychic stasis! They'll stay frozen — move NOW!", "FREEZEUNITS a+12 rep+6 !"]);
  }
  if (id === "blaze") {
    out.push(["🔥 Ask Blaze to burn a path through the Egg lines", "Stand back. The Sol flames will clear the way.",
      "SCORCH a+14 rep+6 !", undefined, R("rel:25")]);
    if (ctx.units.length) out.push(["🔥 Ask Blaze to raise a fire wall around the target", "The Sol flame becomes their shield. Let the machines try.", "FIREWALL a+14 rep+8 !"]);
  }
  if (id === "cream") {
    out.push(["🕊️ Ask Cream to plead for peace with Eggman", "I'll ask him nicely. Mother says even grumpy people listen to manners.",
      "PLEAD a+16 rep+12 !", undefined, R("rel:35")]);
    if (ctx.structures.some((s) => s.kind === "house" && s.hp > 0)) out.push(["🪽 Ask the Chao to repair every damaged home", "Cheese! Chao repair team — let's help everybody!", "CHAOREPAIR a+16 rep+10 !", undefined, R("item:cookie:1")]);
  }
  if (id === "big") {
    out.push(["🎣 Ask Big to haul scrap out of the lake", "There's all sorts down there. Froggy will help me pull!",
      "SALVAGE a+12"]);
    if (ctx.units.some((u) => u.kind === "eggtank")) out.push(["🎣 Ask Big to tow the Egg Tank into Crystal Lake", "Hook's set... heave-HO! Big splash coming!", "TOWTANK a+16 rep+8 !"]);
  }
  if (id === "metal" && ctx.metalTurned) {
    out.push(["🤖 Send Metal to intercept Eggman's machines", "INTERCEPT ORDER ACCEPTED. HOSTILE UNITS WILL BE ENGAGED.",
      "INTERCEPT a+14 rep+8 !"]);
    if (ctx.units.length) out.push(["📡 Have Metal hack the lead machine", "UPLINK ESTABLISHED. HOSTILE DIRECTIVES DELETED.", "HACKUNIT a+14 rep+8 !"]);
  }
  if (id === "tails") {
    out.push(["📡 Ask Tails to jam the Egg Mine network", "Give me sixty seconds and their drills all stop at once!",
      "JAMMINES a+14 rep+8 !", undefined, R("item:parts:2")]);
    if (ctx.units.length) out.push(["🛡️ Ask Tails to deploy a defence drone network", "Drones launched! They'll intercept fire around every friendly home!", "DRONES a+14 rep+8 !", undefined, R("item:badnikcore:1", "item:parts:2")]);
  }

  // ---- EMERALD HUNT ----
  if (ctx.emeralds < 7 && (id === "tails" || id === "knuckles" || id === "silver")) {
    out.push([`🔎 Ask about the next Chaos Emerald (${ctx.emeralds}/7)`, id === "silver" ? "I can SEE it in the timeline — I'll mark your map!" : id === "knuckles" ? "I can feel its hum. Go northeast." : "Triangulating... there! It's marked!", "a+5 s+500 r+20"]);
  }

  return out;
}
