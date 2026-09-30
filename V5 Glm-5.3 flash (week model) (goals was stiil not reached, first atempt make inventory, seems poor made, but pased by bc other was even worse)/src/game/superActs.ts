// EXPANSION v5: Mini-snap interactions + SUPER ACTIONS (build / raid / war / time / theft).
import type { Act } from "./acts";
export type SAct = Act;

const R = (...parts: string[]): string => parts.filter(Boolean).join("|");

// =============== MINI-SNAP LINES (relationship & inventory gated) ===============
export function snapTree(id: string, aff: number): Act[] {
  const out: Act[] = [];
  const g = aff;
  const friendly = g >= 25, enemy = g < -20, devoted = g >= 65;
  const push = (a: Act) => out.push(a);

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
      push(["💰 Ask Amy to lend you rings", friendly ? "For you? Always! Don't spend it all on hot dogs!" : "Ugh. Fine. But you owe me a date.", "i+rings:40 a+3", undefined, R("rel:15")]);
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
      push(["💍 Ask Rouge to spot you rings", g >= 20 ? "A girl loves a gamble. Here~" : "My rings? Ha! ...Take forty and owe me.", "i+rings:40 a+3", undefined, R("rel:10")]);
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

// =============== SUPER ACTIONS (build / raid / war / time / theft) ===============
export interface SuperCtx {
  tornado: number; structures: { kind: string; owner: string; built: boolean }[];
  war: string; faction: string; emeralds: number; master: string; metalTurned: boolean; raidFlags: string[];
}

export function superTree(id: string, aff: number, ctx: SuperCtx): Act[] {
  const out: Act[] = [];
  const has = (n: number) => `item:parts:${n}`;
  const noSt = (kind: string, owner: string) => `nost:${kind}:${owner}`;

  // ---- BUILD ----
  if (id === "tails" || id === "eggman") {
    const isE = id === "eggman";
    const kids: Act[] = [];
    kids.push(["🏠 Build a house for Amy", isE ? "Egg-Housing, deluxe model! She'll hate the paint." : "A real house! She's going to cry happy tears.", "BUILD:house:amy", undefined, R(has(4), noSt("house", "amy"))]);
    kids.push(["🏠 Build a house for Big", isE ? "One Egg-Cabin, frog-friendly!" : "Lakefront property! He'll love it.", "BUILD:house:big", undefined, R(has(4), noSt("house", "big"))]);
    kids.push(["🏠 Build a house for Vector", isE ? "An Egg-Office. Rent still due!" : "A proper agency at last!", "BUILD:house:vector", undefined, R(has(4), noSt("house", "vector"))]);
    kids.push(["🏠 Build a house for Cream", isE ? "A Chao-proof Egg-Cottage. Probably." : "Safest little cottage on the island!", "BUILD:house:cream", undefined, R(has(4), noSt("house", "cream"))]);
    kids.push(["🔧 Build a Workshop", isE ? "Egg-Fabricator online! Production doubled!" : "Now I can build real things. Watch this!", "BUILD:workshop:sameme i+parts:2", undefined, R(has(6), "nost:workshop:any")]);
    kids.push(["🟨 Install a Mega Spring", isE ? "Egg-Spring! Launches 40% harder!" : "Installed! It'll fling you sky-high!", "BUILD:spring:zone", undefined, R(has(2), "nost:spring:zone4")]);
    kids.push(["➡️ Lay down a Booster Pad", isE ? "Egg-Propulsion strip! Try not to explode!" : "Free speed, forever!", "BUILD:booster:zone", undefined, R(has(2), "nost:booster:zone4")]);
    kids.push(["🌸 Plant a Chao Garden", "The rescued Chao finally have a real home!", "BUILD:garden:cream", undefined, R(has(2), "nost:garden:any")]);
    kids.push(["🗿 Commission a statue of Sonic", isE ? "Ugh. Fine. Your FACE, in bronze." : "A statue of YOU? ...Okay, it's kind of great.", "BUILD:statue:zone s+1500", undefined, R(has(3), "nost:statue:any")]);
    kids.push(["⚡ Build a Chaos Generator", "Infinite boost trickle! The whole zone hums!", "BUILD:generator:zone b", undefined, R(has(7), "nost:generator:any")]);
    if (isE) {
      kids.push(["🏭 Raise an Egg Base", "OHOHO! A foothold! The island trembles!", "BUILD:base:eggman a+10", undefined, R(has(8), "nost:base:any")]);
      kids.push(["🔫 Deploy an Egg Turret", "Automatic badnik defense! Don't stand in front of it!", "BUILD:turret:eggman a+8", undefined, R(has(3), "nost:turret:zone3")]);
    } else {
      const lv = ctx.tornado;
      kids.push([`✈️ Upgrade the Tornado (Lv ${lv} → ${lv + 1})`, lv === 0 ? "She'll actually FLY! This is the big one!" : lv === 1 ? "Chaos coil installed! Higher, faster, louder!" : "She's a legend now, Sonic. Maximum Tornado!", "TORNADO a+15 b sp s+2000", undefined, R(has(10), `tornado:${lv}`)]);
    }
    out.push(["🏗️ Build something…", isE ? "Ohoho! State your order, my architect is EAGER." : "Blueprints ready! What are we building?", "", kids]);
  }

  // ---- RAID / DESTROY ----
  const targets = ctx.structures.filter((s) => s.built);
  if (targets.length > 0) {
    const kids: Act[] = [];
    for (const s of targets.slice(0, 6)) {
      const own = s.owner === id ? " (yours)" : ` (${s.owner})`;
      if (id === "shadow") kids.push([`💥 Annihilate the ${s.kind}${own}`, "CHAOS BLAST. ...Consider it a smear on the horizon.", "DESTROY", undefined, R(`struct:${s.kind}`)]);
      else if (id === "rouge") kids.push([`🕵️ Rob the ${s.kind}${own}`, "In and out before anyone blinks~ Look what I found!", "ROB", undefined, R(`struct:${s.kind}`)]);
      else if (id === "eggman") kids.push([`🏭 Send badniks to raid the ${s.kind}${own}`, "OHOHO! Relocate their valuables to MY base!", "ROB", undefined, R(`struct:${s.kind}`)]);
      else kids.push([`💥 Smash the ${s.kind}${own} yourself`, "You want me to wreck it?! ...Say less.", "DESTROY", undefined, R(`struct:${s.kind}`)]);
    }
    if (kids.length) out.push(["🎯 Raid or destroy a structure…", id === "rouge" ? "Ooh, targets~ Name one." : "Destruction? My favorite subject.", "", kids]);
  }

  // ---- WAR ----
  if (id === "eggman") {
    if (ctx.war !== "war") out.push(["🚀 Declare WAR on the island", "FINALLY! Full mobilization! Turrets, bases, BADNIKS!", "WAR a+10 !"]);
    else out.push(["🕊️ Stand the army down", "A tactical... retreat. FINE. But I want it in writing.", "TRUCE a-4"]);
  }
  if (id === "knuckles" && ctx.war === "war") out.push(["🛡️ Lead a counter-attack on Eggman", "About time! Guardians don't wait for permission!", "TRUCE a+18 s+800 !"]);
  if (id === "tails" && ctx.war === "war") out.push(["🕊️ Negotiate a truce with Eggman", "I'll talk to the Doctor. He owes me a favor... and a wrench.", "TRUCE a+15 s+600"]);

  // ---- TIME ----
  if (id === "silver" && ctx.raidFlags.length > 0) {
    const last = ctx.raidFlags[ctx.raidFlags.length - 1];
    out.push([`⏪ Undo: ${last}`, "Concentrating... the timeline folds back! As if it never happened!", "REVERT a+10 !"]);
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
    if (ctx.tornado >= 2) out.push(["✈️ Bomb a hostile structure from the Tornado", "Cannons hot! Pick your target!", "", [
      ["Target the nearest hostile building", "BOOM! Direct hit! Beautiful!", "BOMB"],
    ]]);
  }

  // ---- EMERALD HUNT ----
  if (ctx.emeralds < 7 && (id === "tails" || id === "knuckles" || id === "silver")) {
    out.push([`🔎 Ask about the next Chaos Emerald (${ctx.emeralds}/7)`, id === "silver" ? "I can SEE it in the timeline — I'll mark your map!" : id === "knuckles" ? "I can feel its hum. Go northeast." : "Triangulating... there! It's marked!", "a+5 s+500 r+20"]);
  }

  return out;
}
