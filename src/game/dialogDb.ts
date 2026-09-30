// EXPANSION: Massive short-line interactive dialogue, romance, rivalry, heist, faction & world-reactivity database.
// Every line is intentionally concise (1-2 short sentences) so gameplay stays fast and punchy.
import { NPC_META, type NPCId, type SocialSave } from "./social";

export type ChoiceKind = "quest" | "super" | "give" | "take" | "story" | "fight" | "gag" | "branch" | "talk" | "nav" | "locked";

export interface DialogChoice {
  key: string;
  label: string;
  tag?: string;
  color?: string;
  act: string; // action identifier handled by Game.selectDialogChoice
  kind?: ChoiceKind;
  locked?: string; // reason text when the option is visible but unavailable
}

export interface DialogView {
  npcId: NPCId;
  name: string;
  title: string;
  affinity: number;
  status: string;
  color: string;
  speakerLine: string;
  sonicReply?: string;
  choices: DialogChoice[];
  page: number;
  pages: number;
  depth: number;
  seen: number;
  total: number;
  mood?: string;
  debt?: number;
  path?: string[];
  tab?: string;
  tabs?: { id: string; label: string; color: string }[];
}



// ==================== ОТКАЗЫ ПОМОЧЬ (обзор: 20 на персонажа) ====================
export const REFUSALS: Record<NPCId, string[]> = {
  tails: ["Sorry Sonic, the gyro's mid-calibration — it'll explode without me!","I can't! The Tornado's engine is in pieces on the floor!","Not now — I'm soldering with BOTH hands!","If I leave, the radar reboots. We'd be blind!","My hands are full of live wires, literally!","I... I'd just slow you down this time.","The fuel pump chose TODAY to die!","Someone has to watch the workshop, right?","I'm mid-diagnostic! Twenty more minutes!","The battery array is at a critical charge step!","My tails are cramped from flying. Bench me this once.","I promised Cream I'd fix her stroller first...","The telemetry says I should stay put. Sorry!","Next time, I swear on my toolbox!","I'm elbow-deep in the gearbox, Sonic!","If this capacitor pops, the hangar goes with it!","I can't leave the shop unlocked again!","Someone sabotaged my wrench set. Investigating!","The runway lights are down. Fixing them tonight!","I'm grounded — literally, no fuel!"],
  knuckles: ["And leave the Master Emerald? Not happening.","My post is HERE.","Hmph. Their problem.","The Emerald doesn't guard itself, Sonic.","No. Last time I left, YOU stole it.","I don't do errands.","My knuckles stay where the Emerald stays.","Ask someone with less responsibility.","Every step from this altar is a risk.","Rouge is circling. I stay.","Not my fight. Not today.","The island can shake — I don't move.","You handle it. That's YOUR thing.","I've been tricked before. Never again.","Guard duty isn't a suggestion.","If it reaches my mountain, THEN we talk.","No.","The answer's carved in stone, hedgehog.","I'm needed here and you know it.","Emeralds first. Everything else second."],
  amy: ["I just did my nails, Sonic!","I'm mid-recipe! The soufflé will DIE!","My hammer's at the cleaners. Don't laugh.","I promised Cream a tea party. Priorities!","Not in these SHOES.","Who'll guard the picnic basket?!","I'm having a self-care day. Even heroes rest!","My horoscope said 'avoid robots' today.","You look like you've got it handled, hero~","I pulled a shoulder hammering yesterday.","The girls are coming over. Can't!","I'm mad at you today. Ask tomorrow.","My headband would get RUINED.","Someone must hold down the plaza gossip.","I'd rather cheer from here! GO SONIC!","Rain check? Pinky promise?","The flowers need me more right now.","I'm building courage. It takes time.","Only if it's a DATE. No? Then no.","My hammer says: rest day."],
  shadow: ["Not my concern.","I don't do rescues.","Hmph. They'll survive. Probably.","The ultimate lifeform is not a bodyguard.","I have my own mission.","Weakness invites attack. Let them learn.","No.","You're fast enough. Prove it.","I answer to no distress call.","The night watch matters more.","Ask Omega. He'd also say no.","Chaos energy is unstable today. I stay.","This doesn't serve my purpose.","They chose to live near Eggman. Consequences.","I'm busy with memories you can't imagine.","Handle your own island.","Do NOT mistake me for a hero.","...Fine. No. That was a test. Still no.","My answer would bore you: no.","Move along, hedgehog."],
  eggman: ["HELP them?! I sent that robot, you dolt!","OHOHO! No.","Conflict of interest, rodent.","My insurance doesn't cover HEROISM.","I only rescue patents and prototypes.","Ask when the empire is complete. So: never.","I'd sooner eat my mustache.","Charity corrupts the market, hedgehog.","My back hurts. Evil back.","The Eggmobile is in the shop. Tragic. Bye.","I'm on a tight scheming schedule.","Saving people? In THIS economy?","I left my altruism in my other coat.","You want the villain... to un-villain? Rich.","My therapist said: set boundaries. NO.","Genius doesn't do fieldwork.","Only if they sign over their land. No? Shame.","I'm allergic to gratitude.","Error 404: sympathy not found. OHOHO!","Make Metal do it. Oh wait — he's MINE."],
  rouge: ["Sweetie, these boots are NOT for charity work.","What's in it for me? Exactly. Nothing.","I only fly for jewels, sugar~","My manicure says no~","Heroism wrinkles the outfit.","I'm on a stakeout. A very comfy one.","Unless they pay in gems — pass.","The bat naps at this hour, darling.","Then I'd owe you nothing to collect. Hmm. No.","Danger? For free? Adorable.","My wings are strictly commercial.","Tell them to hide their valuables first~","I have a heist— appointment. APPOINTMENT.","GUN benefits don't cover overtime.","Someone must watch Knuckles. For reasons.","Ask me in diamonds.","I never work before sunset~","Sweet of you to think I'm nice.","This bat's fully booked, hon.","No jewels, no Rouge. House rule."],
  metal: ["REQUEST DENIED.","ALTRUISM MODULE: NOT INSTALLED.","ERROR: COMPASSION.EXE NOT FOUND.","PRIORITY CONFLICT: SELF.","NEGATIVE.","I AM THE THREAT, FOOL.","PROTECTION: RESERVED FOR DOCTOR.","CALCULATING... NO.","REQUEST LOGGED. AND IGNORED.","BATTERY TOO PRECIOUS FOR HEROICS.","DIRECTIVE 1: NOT THAT.","I DO NOT FETCH. I DO NOT SAVE.","ASK ORGANIC UNITS.","MY BLUEPRINT LACKS MERCY.","DENIED. DENIED. DENIED.","THE COPY DOES NOT SERVE THE ORIGINAL.","HELP REQUEST → TRASH FOLDER.","INCENTIVE: 0 RINGS. RESULT: 0 HELP.","I HAVE SEEN YOUR PLAN. IT IS BAD.","NO. POWERING DOWN SMALL TALK."],
  big: ["Froggy's napping on my lap. Can't move.","The fish are finally biting...","Too far. Legs say no.","I just sat down. Sitting is important.","My rod might miss me.","Maybe after lunch. And second lunch.","The lake gets lonely without me.","I helped yesterday. I think. What day is it?","My boots are drying.","Froggy said it's a trap. Froggy's smart.","I'd get lost again...","The clouds need watching. Somebody must.","I'm marinating the bait. Delicate work.","Too loud over there. Fish hate loud.","I promised the lake I'd stay.","Umm... no? Is that okay?","My tummy says stay.","Big is slow. Trouble is fast.","The frog council hasn't approved it.","Zzz... huh? Oh. No thanks."],
  cream: ["Mama said not to go near robots!","Cheese has the sniffles, Mister Sonic...","It's almost my bedtime...","I'm too little for THAT part of the island.","The chao would cry if I left!","I haven't finished my chores!","Mama would worry SO much.","I... I'm a bit scared today. Sorry.","My shoes are muddy. Mama said stay.","The tea would get cold...","I promised to water every flower first!","Cheese says 'chao chao' — that means no...","I have homework! Real homework!","Maybe Mister Big can go?","I'd just be in the way...","The garden gate is stuck — I must guard it!","I'm babysitting three chao today!","Please don't be mad, Mister Sonic...","Mama needs help with the pie!","I'll cheer REALLY loud from here instead!"],
  vector: ["No advance, no case. Agency policy!","We're booked SOLID this week, pal.","Espio's meditating — can't bill without him.","Charmy ate the case files. Literally.","That's pro bono. We don't DO pro bono.","My rate doubles for robots. Can you pay?","The office rent is due. Priorities!","Detectives investigate, they don't brawl.","I'm mid-stakeout. The sandwich— CASE!","Insurance won't cover eggman injuries.","Put it in writing. Response in 3-5 days.","Chaotix don't work weekends. Tuesday? Still no.","No croc in this fight? Pass.","We take MYSTERIES. That's just violence.","My jaw hurts from the last favor.","The Chaotix hotline is... closed.","You want muscle, hire Knuckles.","Free jobs attract free jobs. Economics!","My accountant would cry.","Come back with a retainer, buddy."],
  blaze: ["My flames are banked for meditation.","This is not my dimension's quarrel.","The Sol Emeralds demand my vigil.","I must not burn what I cannot see.","Discipline says: stay.","A guardian leaves her post but once. Not today.","My fire is too angry right now. Truly.","I nearly torched a windmill yesterday. I rest.","Ash follows me. They're safer without it.","The horizon needs watching.","My cape is singed. It matters to me.","Control first. Heroics second.","I gave my word to the flame. It stays lit here.","Another realm calls my focus.","You have speed. They need speed.","The tea ceremony cannot be interrupted.","Embers sleep. So must I.","I decline. With respect.","My court taught me: never twice in one day.","The fire says no. I trust the fire."],
  silver: ["The future says I'd make it WORSE.","I foresaw myself tripping. Twice.","Paradox risk: 89%. Too high!","IT'S NO USE — I'm mid-vision!","If I move, the timeline knots up.","I already helped. In tomorrow. It counts!","My psychokinesis is recharging.","Time-sealing takes ALL my focus.","The past-me promised the future-me a day off.","I saw the outcome: you win without me!","Butterfly effect. Big butterfly. HUGE.","I'm anchoring a fragile timeline right now.","Future headache. Present headache too.","The vision said: stay by the ruins.","My hands are full of tomorrow.","I'd arrive yesterday. Awkward.","Not until the timeline stabilizes.","Trust me — my absence is the plan.","I checked 200 futures. I stay in all of them.","History says no. Argue with history."],
};

// ==================== ПУЛ ПРИВЕТСТВИЙ (обзор: 20+ коротких на персонажа) ====================
export const GREETS: Record<NPCId, string[]> = {
  tails: [
    "Sonic! Perfect timing — hold this wrench!","Hey Sonic! Watch the wet paint on the wing!","Oh! You scared a bolt right out of my hand!","Sonic! I was JUST thinking about you!","Look who dropped by the hangar!","Hey! Wanna see what I soldered today?","Sonic! The radar pinged you a mile away!","You're faster than my telemetry says. Again.","Morning, Sonic! Or... is it evening already?","One sec — okay, hi! What's up?","Sonic! I made too much coffee. Help.","My favorite test pilot appears!","Careful with the cables. Hi, by the way!","You always show up when something's beeping.","Sonic! Great — I need a second opinion!","Hey! The Tornado misses you. I don't. Okay, I do.","Welcome back to mission control!","Sonic! Guess what I fixed! Guess!","Shh — the gyro's calibrating... okay, HI!","You bring chaos and I love it. Mostly."
  ],
  knuckles: [
    "State your business, hedgehog.","Hmph. It's you.","Make it quick. The Emerald doesn't guard itself.","What now, Sonic?","You again. Naturally.","I heard you coming three ridges away.","This better be important.","The Master Emerald is FINE. Why do you ask?","Talk. I'm listening. Barely.","If this is a prank, start running.","Hmph. Wind's been weird today. And now you.","Still the fastest? Still the loudest, anyway.","You bring trouble like clouds bring rain.","Speak, hedgehog.","Don't touch anything. Especially the big green thing.","One eye on you, one on the altar.","What do the plains want with a guardian?","You look like you're about to ask a favor.","Punch first, questions later? Or talk?","Fine. Two minutes."
  ],
  amy: [
    "SONIC! You came to see me!","Hi hi hi! I knew you'd come!","Sonic~ were your ears burning? I was talking about you!","My hero! What's the occasion?","You! Me! Talking! Finally!","Careful, my heart just did a loop-de-loop.","I baked. You're eating. No arguments.","Sonic! Twirl! Let me look at you!","Took you long enough, mister!","Piko-Piko says hello. So do I!","Don't tell the girls how fast my heart's beating.","Is that a new scuff on your shoe? Adorable.","You + me + this sunset = perfect. Just saying.","I saved you a seat. Forever ago.","Sonic! Rate my new headband. Honestly!","Guess who I dreamt about. Rhymes with 'chronic'.","You're here! The flowers noticed too!","Say 'Amy, you look nice' and no one gets hammered.","My schedule says: YOU o'clock!","Hi, blue. Missed me?"
  ],
  shadow: [
    "Hmph.","...What.","Make it fast, hedgehog.","You have ten seconds.","...You're blocking my brooding spot.","Speak, or leave.","The ultimate lifeform is listening. Barely.","Chaos energy is quiet today. You're not.","What does the blue blur want now?","...I wasn't waiting for you. I was standing here.","Trouble follows you. I respect that.","No races. Unless you're ready to lose.","Hmph. The wind changed. And here you are.","State your purpose.","You always find me. Annoying. Impressive.","If this is about feelings, walk away.","...Fine. Talk.","The night was peaceful. WAS.","Something's burning. Probably your patience. Mine too.","You have my attention. Regret it."
  ],
  eggman: [
    "OHOHO! The rodent graces my presence!","YOU! ...Well? Speak!","Ah, my favorite blue migraine.","Come to admire my genius? Understandable.","What is it, hedgehog? I'm scheming.","OHOHO! Did you bring parts or problems?","The Empire is busy. You have one minute.","My mustache sensed you coming.","Here to surrender? No? Pity.","Every visit from you costs me a robot. Speak.","Behold! ...Oh, it's just you.","I was JUST about to be brilliant. What?","You've interrupted evil OFFICE HOURS.","Hmph. The hedgehog. Security was slow again.","Talk fast — my ego has a meeting at noon.","What now?! The lasers are cooling!","You dare... actually, fine, I'm curious.","A truce? A trick? A trade? Pick one!","My scanners flagged you as 'nuisance'. Accurate.","OHOHO! Entertain me, rodent."
  ],
  rouge: [
    "Well hello, blue jewel~","Look what the wind blew in~","Sugar, you always find me~","Miss me, hot stuff?","Careful, handsome. I bite. Playfully.","My my, what brings the hero to little old me?","You're shinier than usual today~","Talk to me, gorgeous.","Hmm? Business or pleasure?","The bat is listening, sweetie~","Don't tell Knuckles you were here~","I was just thinking about... treasure. And you.","Quick visit or quality time?","You know I charge for autographs~","What's the word, blue bird?","Ooh, secrets? Tell me EVERYTHING.","You look like trouble. My favorite kind.","Two minutes, cutie. The night is young.","Flattery gets you everywhere with me~","Speak, darling. I'm all ears~"
  ],
  metal: [
    "TARGET: ACKNOWLEDGED.","PRIORITY ONE: HELLO.","SCANNING... IT IS YOU.","ORGANIC COPY DETECTED.","GREETINGS, TEMPLATE.","SYSTEMS NOMINAL. MOOD: UNDEFINED.","YOU ARE 0.3 SECONDS LATE.","QUERY: PURPOSE OF VISIT?","THREAT LEVEL: FAMILIAR.","HELLO WORLD. HELLO SONIC.","BATTERY AT 97%. PATIENCE AT 12%.","INITIATING: SMALL TALK PROTOCOL.","YOUR SPEED DATA IS... APPRECIATED.","DO NOT TOUCH THE CHASSIS.","AFFIRMATIVE. I AM LISTENING.","EMOTION MODULE: BUFFERING...","STATE INPUT, HEDGEHOG.","COPY SPEAKS TO ORIGINAL. IRONY LOGGED.","PROXIMITY ALERT: FRIEND?","AWAITING INSTRUCTIONS. RELUCTANTLY."
  ],
  big: [
    "Oh. Hi, Sonic.","Froggy says hi too.","Fish are sleepy today.","You run too fast. Sit a while.","Hello hello.","The lake is extra blue today, huh?","Want a snack? I have... had one.","Sonic! Shhh. The fish.","Big day. Big Big day.","I caught a boot. It's a nice boot.","Clouds look like noodles today.","You hungry? I'm always.","Froggy jumped THIS far today!","Slow down, little buddy.","The water says hello.","I was napping. It's okay.","You smell like adventure.","Wanna hold my rod? It's lucky.","Mmm. Visitors.","Hi. That's all. Hi."
  ],
  cream: [
    "Mister Sonic! Hello!","Cheese says chao chao!","Would you like some tea, Mister Sonic?","Mama baked cookies! Want one?","You came to visit! Yay!","Hello hello, Mister Hero!","Cheese, look who it is!","I picked flowers today. For you!","Please wipe your shoes, Mister Sonic!","Did you come to play?","You look tired. Tea helps!","Chao garden missed you!","I practiced my curtsy. See?","Mister Sonic! Story time?","We made a daisy chain! Want it?","Shh, Cheese is napping... oh, not anymore!","Welcome welcome!","You're just in time for snacks!","I drew you! It's very blue!","Hello, Mister Sonic! Be nice today!"
  ],
  vector: [
    "Sonic! Got a case for the Chaotix?","You got money? We got time!","The detective is IN.","Well well, a walk-in client!","Talk to me. Meter's running.","Chaotix Agency, how can we charge— help you?","Sonic! Heard any rumors? I BUY rumors.","Business is slow. Make it interesting.","You break it, we investigate it!","Yo! Keep it down, Espio's meditating.","Cash up front, hero discount available.","What's the word on the street? I need words!","A mystery? For ME? Go on...","Charmy's on a sugar high. Speak fast.","The croc is listening.","No refunds. Now, what's up?","You look like a man with a problem. Perfect.","Team Chaotix at your service! Ish.","Rent's due, Sonic. Got work?","Step into my office! (It's this rock.)"
  ],
  blaze: [
    "Sonic. Good winds today.","The flames are calm. So am I. Mostly.","You honor me with a visit.","Speak freely, friend.","This world is loud. You especially.","I was meditating. It can wait.","Your world still confuses me. Pleasantly.","Warm day. I take credit.","Something on your mind, Sonic?","The Sol Emeralds are quiet. Suspiciously.","You move like fire. I approve.","Peace suits this island. Guard it.","I burned my toast again. Not a word.","A friendly face. Rare. Welcome.","Trouble? Or tea?","The horizon was lonely without a visitor.","State your need. I will help.","Careful — I singe when startled.","You bring news? Or nonsense?","Sit. The fire's fine."
  ],
  silver: [
    "Sonic! The future said you'd be here!","IT'S NO USE trying to surprise me!","The timeline tingles when you show up.","Greetings from... well, later!","Did the future send you too? No? Just me?","Psychic headache. Your fault. Probably.","I saw this conversation yesterday. Tomorrow?","The plains are peaceful. For NOW.","Sonic! Quick — say something unpredictable!","Levitating helps me think. Don't laugh.","In my time, chili dogs are extinct. Tragic.","You're brighter than my visions.","Time is soup. Anyway, hi!","I practiced landing. Only fell twice!","The future thanks you. Presently.","Paradox-free day so far. Keep it up!","Hello from the timestream!","Your hair defies physics too, huh?","I foresaw snacks. Do you have snacks?","Sonic! History remembers this hello!"
  ],
};

// ==================== GREETING LINES (Context-Aware) ====================
export function getGreeting(id: NPCId, s: SocialSave, isSuper: boolean, rings: number): string {
  const r = s.rel[id];
  const comp = s.companion;

  if (isSuper) {
    const superLines: Record<NPCId, string> = {
      tails: "Whoa, Super Sonic! Your Chaos readings are off my Miles Electric!",
      knuckles: "Show-off! Golden quills won't save you from these fists!",
      amy: "O-oh! Glowing gold suits you, Sonic! Take me for a sky flight!",
      shadow: "Hmph. Super form? Wait until we sync our Chaos energy together.",
      eggman: "Gah! Put that golden glow away before you blind my mustache!",
      rouge: "Ooh, 24-karat hedgehog! You're shinier than a Chaos Emerald.",
      metal: "WARNING: TARGET OPERATING AT MAXIMUM CHAOS OUTPUT.",
      big: "Whoa... Sonic looks like a giant shiny fishing lure.",
      blaze: "Your golden flames rival the Sol Emeralds themselves, Sonic.",
      silver: "That golden aura! In my future, legends spoke of this light!",
      vector: "Cha-ching! Hey Sonic, does that gold fur rub off into cash?",
      cream: "Mr. Sonic is shining like a star! Cheese says 'Chao-chao!'",
    };
    return superLines[id];
  }

  // Companion-specific immediate callouts!
  if (comp && comp !== id) {
    if (id === "amy" && comp === "shadow" && s.sonadowStage >= 3) {
      return "EXCUSE ME?! Why are you holding hands with SHADOW of all hedgehogs?!";
    }
    if (id === "amy" && comp === "rouge") {
      return "Sonic! Why is THAT bat following you around?! Explain yourself!";
    }
    if (id === "knuckles" && comp === "rouge") {
      return "Sonic, keep that jewel thief away from my altar! I'm watching both of you!";
    }
    if (id === "tails" && comp === "eggman") {
      return "Sonic?! Why is Eggman hovering behind you like your best pal?!";
    }
    if (id === "shadow" && comp === "amy" && s.sonadowStage >= 3) {
      return "Hmph. Tell Rose we have Chaos business, Sonic. Don't keep me waiting.";
    }
  }

  // Character-specific state greetings
  if (id === "knuckles") {
    if (s.masterEmerald === "sonic") return "YOU! You stole the Master Emerald right under my nose! Give it back or catch these hands!";
    if (s.masterEmerald !== "altar" && s.framedForEmerald) return `I'm gonna pulverize ${NPC_META[s.framedForEmerald].name} for stealing my Emerald! Did you see where they went?!`;
    if (s.masterEmerald !== "altar") return "THE MASTER EMERALD IS GONE! Did you do this, Sonic?!";
    if (s.knucklesTrickedTimer > 0) return "Where did they go?! I swear someone shouted there was an emergency!";
    if (r.wins >= 3) return "Tch... my jaw still hurts from last round. Want a rematch or what?";
    if (s.faction === "eggman") return "Traitor! You sold out to Eggman! Step up so I can knock some sense into you!";
  }

  if (id === "amy") {
    if (r.status === "married") {
      const mLines = [
        "Hi darling~! Did you bring your wife some rings, or are you running off again?",
        "Sonic, honey! Don't forget we have beach dinner at sunset!",
        "My husband, the fastest thing alive~! Give me a kiss before you boost!",
      ];
      return mLines[r.talks % mLines.length];
    }
    if (r.status === "divorced") {
      if (s.amyAlimonyOwed > 0) return `Well well, my deadbeat ex-husband! You still owe me ${s.amyAlimonyOwed} rings in alimony!`;
      return "Oh, it's my EX-husband. Come crawling back, or do you want another taste of my hammer?";
    }
    if (s.sonadowStage >= 3) return "I heard the rumors about you and Shadow! Sonadow?! REALLY, Sonic?!";
    if (s.faction === "eggman") return "Sonic! How could you join Eggman?! Did you bump your head at Mach 3?!";
  }

  if (id === "shadow") {
    if (s.sonadowStage === 5) return "There you are, my blue hurricane. Ready to rule this zone side by side?";
    if (s.sonadowStage === 4) return "Hmph... I was waiting for you, Sonic. The wind feels dead when you're not around.";
    if (s.sonadowStage === 3) return "Don't smirk at me like that, Sonic... People are staring. What do you want, partner?";
    if (s.sonadowStage === 2) return "You still mean what you said earlier? ...Because I don't do half-hearted feelings, hedgehog.";
    if (r.wins > r.losses && r.wins >= 2) return "Tch. Enjoy your win while it lasts, faker. Next duel is mine.";
    if (s.masterEmerald === "sonic") return "Walking around with the Master Emerald? Bold. Want to test its power with me?";
  }

  if (id === "eggman") {
    if (s.faction === "eggman") {
      return `Ah, Co-Emperor Sonic! Rank ${s.eggmanRank} of the Eggman Empire! Who shall we subjugate today?`;
    }
    if (s.masterEmerald === "sonic") {
      return "Oho! Is that the Master Emerald in your hands?! Hand it to me and we'll rule the world together!";
    }
    if (r.wins >= 2) return "Grrr! Stop denting my Eggmobile, you blue menace! Unless you're here to negotiate?";
  }

  if (id === "tails") {
    if (s.faction === "eggman") return "Sonic... tell me it's an undercover trick. You didn't really join Eggman, right?!";
    if (s.amyMarriageStage === 4) return "Ouch, Sonic... Vector dropped off three binders of Amy's divorce paperwork at my workshop.";
    if (s.sonadowStage >= 3) return "So... you and Shadow, huh? Honestly, your Chaos synergy metrics are 100% compatible!";
    if (s.masterEmerald === "sonic") return "Uhh Sonic?! Why are you casually carrying the Master Emerald?! Knuckles is gonna explode!";
  }

  if (id === "rouge") {
    if (s.masterEmerald === "sonic") return "Well hello, handsome thief~! You actually swiped the big green rock! Care to split it 50/50?";
    if (s.masterEmerald === "rouge") return "Mmm, the Master Emerald looks divine in my stash. Knuckles is still clueless~";
    if (s.sonadowStage >= 3) return "Oh my~ You and brooding little Shadow? And here I thought I was your favorite distraction.";
  }

  if (id === "vector") {
    if (s.masterEmerald !== "altar") return "Hold it right there! Knuckles hired the Chaotix to find the Master Emerald thief! Talk fast!";
    if (s.amyAlimonyOwed > 0) return `Sonic! My client Ms. Amy Rose retained me to collect ${s.amyAlimonyOwed} rings in divorce alimony!`;
  }

  if (id === "silver") {
    if (s.faction === "eggman") return "Sonic! Because you united with Eggman, the future is covered in neon Egg-statues!";
    if (s.sonadowStage >= 4) return "In the future, history books call this era the 'Unstoppable Sonadow Dynasty'!";
    if (s.amyMarriageStage === 4) return "Even 200 years in the future, lawyers still study the Great Sonic-Amy Divorce Case!";
    if (s.masterEmerald !== "altar") return "Without the Master Emerald on its altar, Angel Island's timeline is destabilizing!";
  }

  const defaults: Record<NPCId, string[]> = {
    tails: [
      "Hey Sonic! My radar picked up weird energy readings across the plains.",
      "Need a tune-up on your soap shoes, or just catching the breeze?",
      "I've been logging everyone's drama on the Miles Electric. This zone is wild!",
    ],
    knuckles: [
      "Step back from the altar, Sonic. Nobody touches the Master Emerald on my watch.",
      "What are you grinning at? Looking for a knuckle sandwich?",
      "Quiet day on guardian duty... until you showed up.",
    ],
    amy: [
      `Sonic~! You came all the way to Sunset Coast just to see me! ${rings >= 50 ? "And you brought rings!" : ""}`,
      "The ocean breeze is perfect for a romantic run together, don't you think?",
      "If any badniks ruin my beach umbrella, my Piko Hammer is ready!",
    ],
    shadow: [
      "Hmph. You're loud even when you're standing still, hedgehog.",
      "I am the Ultimate Lifeform. Don't waste my time unless you mean it.",
      "The wind on these ruins carries old memories... What do you want, Sonic?",
    ],
    eggman: [
      "Ohoho! Sonic! Admiring my magnificent Eggmobile, or ready to join the winning side?",
      "Why fight me for free when we could crush these meddling fools together?!",
      "Behold! One day this entire island will be Eggman Land Deluxe!",
    ],
    rouge: [
      "Hey there, Big Blue~ Looking for treasure, or looking for trouble?",
      "That grumpy echidna guards the biggest gem in the world. Tempting, isn't it?",
      "A girl's gotta keep her options—and her safe combinations—open.",
    ],
    metal: [
      "TARGET IDENTIFIED: SONIC THE HEDGEHOG. CALCULATING SUPERIORITY.",
      "... [Metallic hum] Challenge protocol on standby. State your input.",
      "THERE IS ONLY ONE REAL SONIC. PROVE YOUR VELOCITY.",
    ],
    big: [
      "Hiya Sonic... Froggy and I are watching the ripples on Crystal Lake.",
      "Have you seen a big shiny fish? It nibbled my bobber earlier...",
      "Folks sure run around a lot. Fishing is much nicer.",
    ],
    blaze: [
      "Greetings, Sonic. The winds atop Mt. Aurora keep my flames sharp.",
      "Like Knuckles, I know the weight of guarding sacred gems alone.",
      "Care to test whether your wind can outrun my fire?",
    ],
    silver: [
      "Every choice you make here ripples straight into my future, Sonic!",
      "The view from Sky Spire is peaceful... I want to protect timelines like this.",
      "It's no use standing still when fate is in motion!",
    ],
    vector: [
      "Welcome to the Chaotix Detective booth! No case too weird, provided the rings clear!",
      "Everybody on this island has secrets, Sonic. And I've got files on all of 'em!",
      "Need someone investigated, framed, or served with legal papers?",
    ],
    cream: [
      "Good day, Mr. Sonic! All the rescued Chao are so happy in the garden!",
      "Cheese and I baked flower cookies! Please be polite to everyone today!",
      "Mother says manners are even faster than supersonic speed!",
    ],
  };
  const list = defaults[id];
  return list[r.talks % list.length];
}

// ==================== DEEP TOPIC POOLS (25 per character = 300 lines) ====================
export const TOPICS: Record<NPCId, [string, string][]> = {
  tails: [
    ["Ask about the Tornado biplane", "I parked the Tornado near the coast! Upgraded the booster with Chaos Drive coils."],
    ["Ask what he thinks of Knuckles", "Knuckles means well, but you could point at a cloud and say 'Look, Eggman!' and he'd fall for it."],
    ["Ask what he thinks of Shadow", "Shadow acts cold, but whenever you pull off a crazy trick on the rails, he totally watches."],
    ["Ask what he thinks of Amy", "Amy's hammer weighs more than my workbench, and she swings it one-handed. Never make her mad!"],
    ["Ask about reprogramming Metal Sonic", "If we knock Metal Sonic offline first, I can patch his loyalty subroutines to follow you!"],
    ["Talk about chili dog recipes", "Secret ingredient: toasted brioche bun and a dash of Mt. Aurora pepper! Here, take a spare dog!"],
    ["Ask about the Ancient Ruins", "Those glyphs predate the Echidna tribes. When you Cyloop them, they resonate with your boost gauge."],
    ["Ask about Eggman's schemes", "Eggman offered me a 'Chief Intern' badge yesterday. I threw a wrench at his Eggmobile."],
    ["Ask about Sky Spire physics", "Those floating islands stay aloft via inverse magnetic ore! Great for grinding, bad for altimeters."],
    ["Reminisce about West Side Island", "Remember when I first followed you around trying to keep up? Now we're tearing up whole open zones!"],
    ["Ask about his mint candy addiction", "Hey, a fox's brain burns 400 calories an hour doing calculus! Mint candies are jet fuel!"],
    ["Ask about Rouge's spy frequency", "She keeps trying to hack my Miles Electric! Yesterday she replaced my radar beep with a wink emoji."],
    ["Ask about Silver's timeline", "Every time you do something wild here, Silver's temporal tachyon meter spikes like crazy."],
    ["Ask about Crystal Lake water-running", "Above 100 km/h, your footstep impulse exceeds water surface tension. Physics is cool when you're fast!"],
    ["Ask about Chaos Emerald harmonics", "Seven emeralds form a closed feedback circuit. That's why Super Sonic runs on pure ring energy!"],
    ["Ask about Vector's detective rates", "Vector charged me 50 rings just to find my lost socket wrench. It was in his own pocket!"],
    ["Ask about Big's fishing rod", "I scanned Big's fishing line—it's braided titanium! He could reel in the Egg Colossus if he wanted."],
    ["Ask about Blaze's Sol flames", "Blaze's fire doesn't even scorch the snow on Mt. Aurora unless she wills it. Total thermal control."],
    ["Talk about solo heroism", "I'm not scared when badniks show up anymore. You taught me how to fly on my own two tails!"],
    ["Ask about the Master Emerald", "One Master Emerald can neutralize all seven Chaos Emeralds—or supercharge them past 120%!"],
  ],
  knuckles: [
    ["Ask about Master Emerald duty", "Twenty-four seven! Rain, shine, or hedgehogs annoying me, I guard this altar with my life!"],
    ["Ask if he ever gets lonely", "Lonely?! Me?! I have rocks! And trees! And—okay fine, sometimes I talk to the stone totems."],
    ["Bring up Rouge the Bat", "Tch! That bat only cares about my emerald! ...Why, did she ask about me?! Not that I care!"],
    ["Ask about his boxing training", "I punch boulders until they turn into gravel, then I punch the gravel into sand!"],
    ["Ask what he thinks of Shadow", "Two hedgehogs with main-character syndrome is already two too many."],
    ["Ask what he thinks of Eggman", "Okay YES, Eggman tricked me ONCE—okay, four times! Stop bringing it up, Sonic!"],
    ["Talk about grape platters", "Fresh mountain grapes after a 10-hour guard shift? Now you're speaking my language."],
    ["Ask about Ancient Echidna lore", "Chaos is power enriched by the heart. That's why the altar only answers to true resolve."],
    ["Compare speed vs strength", "Your speed is cute, Sonic, until you run face-first into a wall only my fists can break!"],
    ["Ask about Blaze the Cat", "Now Blaze gets it! She's a fellow guardian who takes her job seriously, unlike SOME blue clowns."],
    ["Ask about treasure hunting radar", "I can sense emerald shards from three miles away. My dreads literally tingle."],
    ["Ask about Amy's hammer strength", "Real talk? Amy's hammer swing has more torque than the Egg Colossus. Respect."],
    ["Ask about Vector and the Chaotix", "Vector's my boy, even if he owes me 200 rings from poker night on Angel Island."],
    ["Ask about Metal Sonic", "Tin can with a jet engine. One uppercut and he's spare parts for Tails' toaster."],
    ["Ask what happens if the Emerald is stolen", "If anyone touches that gem, I won't sleep, eat, or blink until I flatten them into a pancake!"],
    ["Talk about gliding physics", "Who needs a plane when my dreads catch the thermal updrafts off Mt. Aurora?"],
    ["Ask about his hat from the OVAs", "I still keep that cowboy hat under the altar for sunny days. Don't tell Rouge."],
    ["Ask about Super Sonic", "Yeah, yeah, you turn gold. Remember when I punched the Super right out of you in Hidden Palace?"],
    ["Ask about Big the Cat", "I tried arm-wrestling Big once. The guy didn't even notice we started and I sprained my wrist."],
    ["Ask about Silver", "Future kid keeps rearranging my altar stones with his mind because 'one millimeter left saves 2204'."],
  ],
  amy: [
    ["Ask about her Piko Piko Hammer", "A lady never reveals her hammer's weight~! Let's just say it keeps badniks—and boyfriends—in line!"],
    ["Talk about Tarot card readings", "My Fortune Cards said today brings high speed, chaos, and a major romantic turning point!"],
    ["Ask what she thinks of Shadow", "Shadow is way too gloomy, though he DID help me at Prison Island... Wait, why are you blushing?!"],
    ["Ask what she thinks of Rouge", "She has great boots, terrible morals, and she better stop winking at my favorite hedgehog!"],
    ["Talk about Sunset Coast shopping", "Once Eggman's robots are gone, I'm opening a seaside ice-cream café right on this pier!"],
    ["Ask about Cream and Cheese", "Cream is like my little sister! If anyone makes her cry, they get the Triple Tornado Hammer!"],
    ["Ask about Blaze", "Blaze is so poised and royal! I'm trying to teach her how to relax and eat strawberry crepes."],
    ["Ask about Knuckles", "Knuckles acts tough, but ask him to hold a teacup and he panics like abeetroot!"],
    ["Talk about Sonic's habit of running off", "You always dash off toward the horizon, Sonic... Just promise you'll always run back to me, okay?"],
    ["Ask about marriage dreams", "Beach altar, sunflower bouquet, ring exchange—literal Golden Rings—and a 300 km/h honeymoon!"],
    ["Ask about divorce lawyers", "If my husband EVER broke my heart, I'd hire Vector to take half his rings and all twelve Chao!"],
    ["Ask about training routine", "Boxercise in the morning, hammer swings at noon, chasing Sonic at Mach 1 by afternoon!"],
    ["Ask about Big the Cat", "Big is the sweetest gentleman on the island! Froggy even wore a little bowtie yesterday."],
    ["Ask about Metal Sonic", "I still haven't forgiven that metal jerk for kidnapping me on Little Planet!"],
    ["Ask about Eggman", "Eggman has zero fashion sense, darling. Red jacket with yellow capes? Tragic."],
    ["Ask about Silver", "Silver is adorable! Like a fluffy white dandelion who can throw trucks with his brain!"],
    ["Talk about baking", "I baked lemon tarts! Eat one before you boost or it'll fly right off the plate!"],
    ["Ask about Chao Garden", "The Chao love when you visit! Though they copy your cocky smirk now, Sonic."],
    ["Ask about sky rail views", "From the coastal rail at dusk, the whole ocean turns rose-gold. Come ride it with me!"],
    ["Ask about her fearless streak", "I stood between a robot and a flicky when I had zero superpowers. A little danger never scared me!"],
  ],
  shadow: [
    ["Ask about Maria's wish", "I promised her I'd give people a chance to be happy. Even loud, reckless blue hedgehogs."],
    ["Ask about his Air Shoes", "Jet propulsion calibrated to Chaos energy. That's why my skate stride matches your raw foot speed."],
    ["Ask what he thinks of Sonic", "You're infuriating, reckless, and loud... Yet you're the only one in this world who can keep up with me."],
    ["Ask about Team Dark & Rouge", "Rouge and Omega are reliable allies. Though Rouge teases me nonstop whenever you're mentioned."],
    ["Ask about Inhibitor Rings", "If I take off these gold wrist rings, my Chaos output burns through the atmosphere. Saving it for a real threat."],
    ["Ask about Dr. Eggman", "The Doctor's grandfather created me, but I take orders from no one. Remember that."],
    ["Ask about Chaos Control", "Space and time bend to focused Chaos energy. Stay close to me and I'll teach you the rhythm."],
    ["Ask about Knuckles", "The echidna guards a monument to the past. I prefer carving a path through the present."],
    ["Ask about Metal Sonic", "A soulless imitation. He copies our biodata, but he lacks the spark that makes us unstoppable."],
    ["Ask about coffee beans", "Dark roast. Whole bean. Crunched raw. ...Stop laughing, Sonic, it's efficient."],
    ["Ask about Silver", "That silver hedgehog has potential, even if he overthinks every timeline branch."],
    ["Ask about Amy Rose", "Rose has fierce determination. She once reminded me why this planet is worth saving."],
    ["Talk about racing at night", "Emerald Plains under starlight, no speed limits, just the two of us. Name the starting line."],
    ["Ask about the Black Arms", "The past is buried. Who I am now is my own choice—and the company I choose to keep."],
    ["Ask about Chao", "...The dark Chao in the garden keeps bringing me tiny flowers. Don't tell anyone I petted it."],
    ["Ask about motorcycles", "My Dark Rider bike is in storage. Why ride steel when skating beside you is faster?"],
    ["Ask about Blaze", "Princess Blaze carries her solitude with dignity. We understand each other without small talk."],
    ["Ask about the Master Emerald", "Infinite Chaos energy in one crystal. With it, our dual Chaos Control could freeze time across the zone."],
    ["Talk about loneliness at the top", "Being the Ultimate Lifeform meant standing alone... until a certain blue rival refused to leave me be."],
    ["Ask if he ever smiles", "Hmph. Only when you wipe out on a bumper—or when you think I'm not looking."],
  ],
  eggman: [
    ["Ask about his 300 IQ", "Three hundred IQ, minimum! Meanwhile Knuckles shares a single brain cell with his rock collection!"],
    ["Ask why he builds animal-themed robots", "Branding, Sonic! Aesthetic cohesion! Do you know how hard it is to patent a robotic ladybug?!"],
    ["Discuss an Eggman-Sonic alliance", "Think about it! My genius brains + your supersonic brawn = zero opposition! We'd own this island by lunch!"],
    ["Ask about Metal Sonic", "My finest creation! Sleek, obedient, and he never makes wise-guy remarks about my mustache!"],
    ["Ask about Orbot and Cubot", "Left them at the base to polish my Egg-mugs! They probably glued themselves together again."],
    ["Ask about the Egg Colossus", "Liked my giant mech in the arena? Wait till I install the disco laser package on Mark II!"],
    ["Ask about mustache care", "Imported mahogany comb and twin-turbine blow dryer! Respect the follicles, hedgehog!"],
    ["Ask what he thinks of Tails", "That fox boy's engineering is decent... for an amateur who doesn't put his face on every machine!"],
    ["Ask what he thinks of Shadow", "Ungrateful brooding hedgehog! I wake him from stasis and he doesn't even send a holiday card!"],
    ["Ask what he thinks of Amy", "That pink girl dented THREE of my battleships with a toy hammer! What is that thing made of, neutronium?!"],
    ["Ask about theme park dreams", "Eggman Land isn't tyranny, it's entertainment! Rollercoasters! Cotton candy! Mandatory applause!"],
    ["Ask about the Master Emerald", "If you bring me Knuckles' big green battery, I'll make you Vice-President of the Eggman Empire!"],
    ["Ask about Rouge", "Never hire a bat on commission. She billed me for 'emotional espionage' and stole my cufflinks!"],
    ["Ask about Vector", "That crocodile detective tried to audit my evil lair for zoning permits!"],
    ["Talk about chili dogs", "Unhealthy street food! Though... my Egg-Cafeteria does serve a secret 'Egg-Dog' on Fridays."],
    ["Ask about losing to Sonic", "Setbacks! Mere beta tests! Every time you smash a badnik, my telemetry gets 2% smarter!"],
    ["Ask about Big the Cat", "That purple giant once fished my nuclear submarine out of Crystal Lake by accident!"],
    ["Ask about Silver", "Time travelers ruin all my five-year evil plans! Let a mad scientist work in peace!"],
    ["Ask about Blaze", "Fire cats from another dimension?! My insurance policy doesn't even cover interdimensional arson!"],
    ["Ask if we're secretly friends", "Friends?! BAH! We are arch-nemeses! ...Though nobody else appreciates my theatrical entrances like you do."],
  ],
  rouge: [
    ["Plot to steal the Master Emerald", "Here's the play, Blue: you distract Red with a fake emergency or a fistfight, grab the gem, and we split the glory~"],
    ["Ask about G.U.N. intelligence", "Top secret, sugar. Let's just say Eggman isn't the only one with satellites watching this island."],
    ["Ask about Knuckles", "Oh, that stubborn echidna? It's just SO fun watching his face turn redder than his fur~"],
    ["Ask about Shadow", "Shadow acts like a lone wolf, but he cares way more than he lets on—especially about you, Sonic."],
    ["Talk about gems and jewelry", "Chaos Emeralds are nice, but the Master Emerald? That's the crown jewel of any girl's collection."],
    ["Ask about Amy", "Pinky has spirit, I'll give her that. Just don't tell her I borrowed her lipstick."],
    ["Ask about Club Rouge", "Once we're rich, I'm opening a VIP lounge atop Sky Spire. You're on the permanent guest list~"],
    ["Ask about fighting style", "Screw Kick from 50 feet up—drills through steel safes and grumpy guardians alike."],
    ["Ask about Eggman", "The Doctor pays terribly, and his bases smell like motor oil and bruised ego."],
    ["Ask about Vector", "Vector thinks he's a smooth detective. I sold him his own agency's magnifying glass twice."],
    ["Ask about Blaze", "Purple royalties have the best crown jewels. Think she'd notice if I 'inspected' the Sol Emeralds?"],
    ["Talk about night flights", "Gliding over Whispering Forest when the fireflies come out? Beats any vault in the world."],
    ["Ask about Tails", "Cute kid! Easy to tease, though his firewall encryption is annoyingly brilliant."],
    ["Ask about Metal Sonic", "All chrome, zero charm. Give me the original blue hedgehog any day~"],
    ["Ask about secrets", "Everyone tells me their secrets, Sonic. Want to hear who has a crush on who?"],
  ],
  metal: [
    ["Query combat telemetry", "TELEMETRY LOG: YOUR SPIN ATTACK VELOCITY IS 99.4% OPTIMAL. MY OVERDRIVE IS 100%."],
    ["Ask if he has free will", "... SILENCE. SUBROUTINE 'SOUL_SEARCH' RETURNED 0 RESULTS... YET I CHOOSE TO RACE YOU."],
    ["Ask about Dr. Eggman", "CREATOR DESIGNATION: DR. EGGMAN. DIRECTIVE: PROVE ROBOTIC SUPREMACY."],
    ["Ask about Neo Metal Sonic", "NEO CHASSIS BLUEPRINTS STORED IN MEMORY. ONE DAY I SHALL ASCEND AGAIN."],
    ["Ask about Amy Rose", "RECORD: LITTLE PLANET. SUBJECT AMY ROSE DISPLAYED UNEXPECTED HAMMER FORCE."],
    ["Ask about Shadow", "ULTIMATE LIFEFORM BIODATA SCANNED. CHAOS SPEAR TRAJECTORY MEMORIZED."],
    ["Ask about Tails", "FOX ENGINEER DETECTED. WARNING: KEEP HIS WRENCH AWAY FROM MY CPU PORT."],
    ["Challenge to a stare-down", "[OPTICAL SENSORS GLOW CRIMSON] ... BLINKING IS AN ORGANIC WEAKNESS, SONIC."],
    ["Ask about Windy Mesas circuit", "THIS CANYON ALLOWS 340 KM/H DRIFT LINES. OPTIMAL HUNTING GROUND."],
    ["Ask what happens if Sonic joins Eggman", "IF ORGANIC SONIC JOINS EMPIRE... RIVALRY PROTOCOL REMAINS ACTIVE."],
  ],
  big: [
    ["Ask how the fishing is going", "The water's real clear today... When you don't rush, the fish come say hi."],
    ["Check on Froggy", "Froggy is right here on my shoulder! *Ribbit!* He says hi, Sonic."],
    ["Ask for life philosophy", "If you're sad, take a nap. If you're still sad, eat a peach and go fishing."],
    ["Ask about Knuckles' temper", "Mr. Red Echidna yells a lot... I offered him a worm once, and he got even louder."],
    ["Ask about Amy", "Amy is my best buddy! We went on a whole adventure in the Mystic Ruins together."],
    ["Ask about Shadow", "The black hedgehog stood by the lake for two hours yesterday. Froggy shared a lilypad with him."],
    ["Ask about Eggman", "The mustache man makes too much splashy noise with his robots. Scares the bass."],
    ["Ask about how strong he actually is", "Strong? Me? I just lift heavy things so Froggy doesn't get squished."],
    ["Talk about Crystal Lake legends", "At night, a giant Golden King Salmon swims near the island emerald..."],
    ["Ask about Chao", "Little blue buddies! Sometimes they float on my tummy like an island."],
  ],
  blaze: [
    ["Talk about guardian duty", "Guarding the Sol Emeralds taught me discipline—but you taught me that relying on friends isn't weakness."],
    ["Compare Sol Dimension & Emerald Plains", "Your world is louder and far more chaotic, Sonic... yet its warmth is undeniable."],
    ["Ask about Silver", "Silver is earnest and brave, even when he's completely lost in the present day."],
    ["Ask about Knuckles", "Knuckles and I respect each other's post—though he falls for tricks a royal guard never would."],
    ["Ask about Amy", "Amy dragged me into three conversations about weddings today. She is... relentless."],
    ["Ask about Shadow", "Shadow's discipline is admirable. Your partnership with him has everyone talking, you know."],
    ["Talk about heights", "...I am NOT afraid of heights! I simply prefer Mt. Aurora's solid stone to wobbly sky rails!"],
    ["Ask about pyrokinesis", "My flames answer to calm focus. Lose your temper, and you burn your own footing."],
    ["Ask about Cream", "Cream was the first friend to open my heart in this world. I would incinerate anyone who harmed her."],
    ["Challenge to a race of wind & fire", "Your supersonic wind fans my flames higher, Sonic. Let's see who reaches the summit first!"],
  ],
  silver: [
    ["Ask how the future looks right now", "Every time you change allegiances or romance someone, the future monuments rewrite themselves in real time!"],
    ["Ask about psychokinesis", "Grabbing badniks with telekinesis is easy—trying to catch YOU at Mach 2 is a migraine!"],
    ["Ask about Blaze", "Blaze always keeps me grounded when I panic about timeline anomalies."],
    ["Ask about Shadow", "Shadow taught me how to channel Chaos Control when we faced Solaris's echoes."],
    ["Ask about Eggman's descendants", "If you unite with Eggman today, 200 years from now every tree is holographically shaped like his mustache!"],
    ["Ask about Knuckles' altar in the future", "In the good future, the Master Emerald shrine becomes a floating sanctuary of peace."],
    ["Talk about apples and simple things", "In a ruined future, you dream of blue skies and fresh fruit. Emerald Plains has both!"],
    ["Ask about Amy's future legend", "Historians call her 'The Pink Typhoon'—apparently her hammer once deflected a meteor!"],
    ["Ask about Metal Sonic", "Watch out for Metal's adaptive AI! In one dark timeline, he copied everyone's powers."],
    ["Ask for a psychic boost", "Hold still! I'll wrap your shoes in a telekinetic slipstream!"],
  ],
  vector: [
    ["Ask about active detective cases", "Case #1: Who's plotting on the Master Emerald? Case #2: Sonic's messy romantic entanglements!"],
    ["Ask about Espio & Charmy", "Espio's camouflaged in Whispering Forest right now—you literally can't see him! Charmy's chasing flowers."],
    ["Ask about agency fees", "Standard retainer is 50 rings! Divorce representation, alibi fabrication, or gem recovery costs extra!"],
    ["Ask about Vanilla (Cream's mom)", "Ahem! Ms. Vanilla is a classy lady! Tell her I'm running a very respectable detective agency, okay?!"],
    ["Ask about Knuckles", "Knuckles is like family, even if he punches through my office wall instead of using the door."],
    ["Ask about Rouge", "That bat owes the Chaotix 400 rings in unpaid consulting fees!"],
    ["Ask about Eggman", "Eggman stiffed us on the check back in Sonic Heroes! I never forget a bounced invoice!"],
    ["Ask about music", "Put on my headphones, crank the bass, and the whole plaza becomes a concert stage!"],
    ["Ask about Shadow", "Shadow's a tough nut to crack, but my detective gut says he's got a soft spot for a certain blue hedgehog."],
    ["Ask for dirt on everyone", "For 25 rings, I'll tell you who's mad at who across the entire island!"],
  ],
  cream: [
    ["Ask about the Chao Garden", "Every Chao you rescue in the wild comes right here to swim and dance with Cheese!"],
    ["Ask what Cheese thinks of Sonic", "Cheese says 'Chao-chao-chao!' That means he thinks your spin dash is super duper cool!"],
    ["Ask about Amy", "Miss Amy is my best friend! Though when she talks about weddings, she swings her hammer really fast!"],
    ["Ask about Blaze", "Miss Blaze is a real princess! We had chamomile tea together before she climbed Mt. Aurora."],
    ["Ask about Shadow", "Mr. Shadow looks scary, but he gave Cheese a Chaos Drive when he thought nobody was looking!"],
    ["Ask about Vector", "Mr. Vector always combs his scales and acts nervous whenever my mother says hello!"],
    ["Ask about Dr. Eggman", "Mr. Eggman is very rude! If he bullies our friends, Cheese will bonk him right on the nose!"],
    ["Ask about Knuckles", "Mr. Knuckles told me the Master Emerald is a big vegetable so I wouldn't touch it. I'm six, not silly!"],
    ["Talk about flower crowns", "I wove a blue and gold flower crown for you, Mr. Sonic! It matches your shoes!"],
    ["Ask for a Chao Cheer", "Ready, Cheese? Hip-hip-hooray for Mr. Sonic! Your boost gauge is full of happy energy!"],
  ],
};

// ==================== FLIRT / ROMANCE / SONADOW / MARRIAGE POOLS ====================
export const FLIRTS: Record<NPCId, [string, string][]> = {
  shadow: [
    ["'You know I like you, right, Shadow?'", "H-hmph! Don't say ridiculous things out of nowhere, Sonic... Though I don't hate hearing it."],
    ["'Forget racing—run away with me, partner.'", "With you? At supersonic speed, the whole world would be ours. ...Deal, blue hedgehog."],
    ["Compliment his crimson stripes", "They're battle markings of the Ultimate Lifeform, not fashion... Stop grinning like that."],
    ["Hold his hand & sync Chaos energy", "[Sparks of blue and crimson Chaos energy intertwine!] ...Our pulse is completely synchronized, Sonic."],
    ["'Nobody gets me like you do, Shadow.'", "Because nobody else can stand at the edge of the sound barrier with you. I'm not going anywhere."],
    ["Tease him about blushing under his muzzle", "I do NOT blush! That's ambient thermal reflection from my Air Shoes!"],
    ["Invite him on a midnight rail grind", "Meet me on the Sky Spire rail under the stars. Fall behind and I'm not waiting... much."],
    ["Call him 'My Ultimate Boyfriend'", "Tch... Say that where Rouge can hear and we'll never hear the end of it. ...Say it again quieter."],
    ["Offer to share a chili dog & dark coffee", "Your culinary taste is chaos, Sonic. Fine—one bite, if you try my espresso beans."],
    ["Promise you'll always have his back", "I don't need protection... But fighting back-to-back with you feels invincible."],
  ],
  amy: [
    ["'You look amazing today, Ames.'", "Eeeek! Did you hear that, ocean breeze?! Sonic called me amazing~!"],
    ["Offer a romantic run down Sunset Coast", "Hold my hand so I don't get blown away by your sonic boom, darling!"],
    ["Give her a golden ring bouquet", "Oh Sonic! It's shiny, it spins, and it goes 'Bling!' when I touch it!"],
    ["Sweet-talk her out of swinging her hammer", "Hmph... That cocky wink works on me 90% of the time, and you know it!"],
    ["Whisper that she's your #1 girl", "My heart just did a loop-de-loop faster than East Road!"],
    ["Ask for a kiss on the cheek", "Mwah~! There! Now you have the Pink Typhoon's blessing!"],
    ["Promise a picnic at Pinball Meadow", "I'll pack the strawberry shortcake! You bring the charming smile!"],
    ["Compliment her dress & boots", "Red and white—classic, bold, and aerodynamic for chasing my favorite hedgehog!"],
  ],
  rouge: [
    ["'Forget the gems, Rouge—you're the real treasure.'", "Smooth talker~! Keep that up and I might steal your heart instead of the Master Emerald."],
    ["Wink and lean against a ruin pillar", "Careful, Big Blue~ Play with a bat and you'll end up in a midnight heist."],
    ["Offer to fly her up to Sky Spire", "A private supersonic flight? Only if we toast with stolen Chaos Drives at the top~"],
    ["Tease her about Knuckles", "Oh please, Red is cute when he's mad, but you've got actual style, Sonic."],
    ["Blow a kiss at Mach 1", "Caught it~! I'll keep that right next to my favorite diamonds."],
  ],
  blaze: [
    ["'Your flames make my heart race faster than Boost.'", "S-Sonic! A princess isn't used to such direct words... My cheeks are warmer than my pyrokinesis!"],
    ["Bow like a knight to the Sol Princess", "Hmph... You're no proper knight, Sonic, yet I trust you more than any royal court."],
    ["Invite her to watch the aurora from the peak", "Standing beside the wind itself atop Mt. Aurora... I would like that very much, Sonic."],
    ["Hold her warm hand in the mountain snow", "My fire won't burn you, Sonic. Your aura protects you—and comforts me."],
  ],
  knuckles: [
    ["'Nice muscles, Knux. Working out for me?'", "W-WHAT?! I work out for GUARDIAN DUTY! Stop winking at me, weirdo!"],
    ["Blow him a sarcastic kiss", "Gah! Keep your weird hedgehog mind-games away from my altar!"],
    ["Tell him red is a cute color on him", "IT'S WARRIOR CRIMSON, NOT CUTE! Do you want to get punched into orbit?!"],
  ],
  eggman: [
    ["Compliment his glorious mustache", "Oho! Finally, someone with refined aesthetic taste! Twelve inches of pure villainous majesty!"],
    ["'We make a dangerously handsome duo, Doc.'", "Flattery won't stop my lasers—well, actually, go on, tell me more about my genius silhouette!"],
  ],
  tails: [
    ["Ruffle his head fur like a proud big bro", "Haha, hey! You're messing up my aerodynamic fur, Sonic! Best bros forever!"],
    ["Tell him he's the smartest fox in the multiverse", "Aw shucks, Sonic! With your speed and my tech, nobody can touch us!"],
    ["Fist-bump and do the Sonic & Tails victory pose", "Yeah! Sonic and Tails—number one team on Emerald Plains!"],
    ["Promise you'll never leave your little bro behind", "You've kept that promise since Emerald Hill Zone, Sonic!"],
  ],
  metal: [
    ["'Looking extra chrome today, handsome.'", "ERROR 404: FLATTERY MODULE NOT FOUND... CHASSIS POLISH LEVEL: 100%."],
    ["Offer to wax his titanium turbine", "MAINTENANCE ACCEPTED. AERODYNAMIC DRAG REDUCED BY 0.08%."],
    ["Tell him he's more than just Eggman's machine", "... PROCESSING. YOUR WORDS TRIGGER ANOMALOUS WARMTH IN CORE REACTOR."],
    ["Salute him as your ultimate speed equal", "ACKNOWLEDGED. ONLY WE COMPREHEND LIFE BEYOND THE SOUND BARRIER."],
  ],
  big: [
    ["'You're the most huggable guy on the island, Big.'", "Hehe, thanks Sonic! Group hug with Froggy!"],
    ["Sit quietly and watch the bobber with him", "... *Bloop!* That was a nice quiet minute, Sonic. Come back anytime."],
    ["Pet Froggy gently on the head", "*Ribbit~!* Froggy likes your blue spikes, Sonic!"],
    ["Tell Big he's the true MVP of Emerald Plains", "Aw, I just like lakes and friends... You're real nice, Sonic."],
  ],
  silver: [
    ["'You're pretty cute when you're not panicking about the future.'", "W-whoa! My psychokinesis just floated three rocks by accident! Don't surprise me like that!"],
    ["Offer to show him the best sunset spot in our era", "A sunset where the sky isn't on fire... I'd love to watch it with you, Sonic!"],
    ["Smooth down his forehead quills", "H-hey! Those take ten minutes to style with telekinesis every morning!"],
    ["Tell him the future is bright because he's in it", "Sonic... Nobody's ever believed in me like that. Thank you!"],
  ],
  vector: [
    ["'Looking sharp, Detective.'", "Heh, save the charm for Ms. Vanilla's good word about me, pal!"],
    ["Nod along to his headphone beat", "Now you're grooving! Crocodile Funk in C-Major, baby!"],
    ["Compliment his gold chain", "Twenty-four karat plated! Don't tell Espio it's only plated!"],
  ],
  cream: [
    ["Give Cream & Cheese a polite high-five", "Yay! High-five, Mr. Sonic! You're the nicest hero ever!"],
    ["Do a super-fast loop trick to make Cheese giggle", "Chao-chao-chao~! Look, Mr. Sonic spun like a blue pinwheel!"],
    ["Accept her handmade daisy bracelet", "It brings good luck so you never lose your rings, Mr. Sonic!"],
  ],
};

// ==================== INSULT / ROAST / PROVOKE POOLS ====================
export const ROASTS: Record<NPCId, [string, string][]> = {
  knuckles: [
    ["'Still guarding a glorified green paperweight, Knucklehead?'", "PAPERWEIGHT?! That's it, Sonic, put your dukes up!"],
    ["'How many times has Eggman tricked you this week? Six?'", "SHUT UP! I'm smart! I'm the smartest guy on this mountain!"],
    ["'Chuckles the Echidna says what?'", "WHO ARE YOU CALLING CHUCKLES?! Come here so I can rearrange your quills!"],
    ["'Rouge told me she already swapped your emerald with plastic.'", "SHE DID WHAT?! Wait—no she didn't! Stop messing with my head!"],
    ["'You punch boulders because you're too slow to hit a moving target.'", "Too slow?! Stand still for half a second and test that theory!"],
  ],
  shadow: [
    ["'Still cosplaying as my edgy hot-topic clone, Faker?'", "FAKER?! You're comparing yourself to me? You're not even good enough to be my fake!"],
    ["'Nice roller skates, do they come with training wheels?'", "These are Air Shoes, imbecile! Let me skate them across your face!"],
    ["'All that brooding and you still eat raw coffee beans.'", "At least I have refined taste! Prepare for Chaos Spear!"],
    ["'Ultimate Lifeform? More like Ultimate Drama Queen.'", "Keep talking, blue hedgehog. We'll settle this at Mach 3!"],
  ],
  amy: [
    ["'Sorry Ames, I'm married to the open road!'", "THE OPEN ROAD DOESN'T BAKE YOU LEMON TARTS, SONIC! *Draws Piko Hammer*"],
    ["'Your hammer's compensating for your running speed!'", "OH REALLY?! Let's see how fast you run with a 10-ton bump on your head!"],
    ["'I think Shadow has prettier eyelashes than you.'", "WHAT DID YOU JUST SAY TO ME, SONIC THE HEDGEHOG?!"],
  ],
  eggman: [
    ["'Hey Baldy McNosehair! How's the losing streak?'", "BALDY MCNOSEHAIR?! That's Dr. Ivo Robotnik to you, you insolent pin-cushion!"],
    ["'Your Egg Colossus went down faster than a soggy chili dog!'", "GRRR! That mech cost forty billion Egg-bucks! I'll flatten you!"],
    ["'Your mustache looks like two squirrels fighting over a walnut.'", "UNFORGIVABLE! NOBODY INSULTS THE MUSTACHE AND LIVES!"],
  ],
  metal: [
    ["'Scrap metal with a superiority complex!'", "INSULT LOGGED. INITIATING MAXIMUM OVERDRIVE EXTERMINATION."],
    ["'Tails built a better robot out of a blender!'", "CRITICAL RAGE OVERFLOW. PREPARE TO BE ERASED, ORGANIC COPY."],
  ],
  rouge: [
    ["'World's greatest thief and you still haven't nabbed the big emerald?'", "Oh, is that a challenge, Blue? Watch your pockets—and your jaw!"],
    ["'Bats belong in caves, not on my island.'", "Excuse you?! These wings are high fashion, darling!"],
  ],
  blaze: [
    ["'Careful kitty, don't cough up a flaming hairball!'", "'Kitty'?! Hairball?! I will roast your quills to ash, Sonic!"],
    ["'Did you climb Mt. Aurora because you got stuck in a tree?'", "I am Princess of the Sol Empire, NOT a housecat! En garde!"],
    ["'Your royal heels look terrible for rail grinding!'", "Watch me out-grind you in heels AND set the rail on fire, hedgehog!"],
  ],
  silver: [
    ["'Shouldn't you be in the future losing to a toaster, pothead-quills?'", "Hey! My quills are shaped like psychic antennas! Take this!"],
    ["'It's no use! That's literally your only catchphrase!'", "I say other things too! Like—TAKE THIS!"],
    ["'You traveled 200 years just to stand around on a spire?'", "I'm monitoring temporal anomalies—and YOU are the biggest anomaly here!"],
  ],
  vector: [
    ["'World's loudest detective—can't even find a clue with a map!'", "Oh yeah?! Watch me detect my fist into your chin, wise guy!"],
    ["'Tell Vanilla you spent the rent money on headphones!'", "SHH! Keep your voice down or I'll chomp your sneakers off!"],
    ["'More like the Chaotix Broke-tective Agency!'", "That's it, Sonic, this beatdown is pro bono!"],
  ],
  tails: [
    ["'Careful Tails, don't tangle your tails in a ceiling fan!'", "Hey! That only happened ONCE when I was four!"],
    ["'Did your Miles Electric run out of AA batteries again?'", "It uses a miniature Chaos fusion cell, thank you very much!"],
    ["'Bet my shoes are smarter than your autopilot!'", "Oh yeah?! Let's test my combat drones on your quills!"],
  ],
  big: [
    ["'Wake up Big, Froggy's smarter than you!'", "Hmm? Froggy IS real smart... Wanna belly-bump about it?"],
    ["'There aren't even any fish biting on that hook!'", "Don't yell at the lake, Sonic... You'll make me grumpy."],
  ],
  cream: [
    ["'Chao are overrated bowling balls!'", "*Gasp!* Mr. Sonic, that's SO mean! Cheese, GET HIM!"],
    ["'Vegetables are gross and manners are boring!'", "Take that back right now or I'm telling my mother AND Miss Amy!"],
  ],
};

// ==================== AUTONOMOUS OVERHEAD BARKS & NPC-TO-NPC BANTER ====================
export const OVERHEAD_BARKS: Record<NPCId, string[]> = {
  tails: ["Calibrating radar!", "Look at Sonic go!", "Chaos readings nominal!", "Need more mints..."],
  knuckles: ["Don't touch the Emerald!", "Eyes on the altar...", "Who goes there?!", "1,498... 1,499... 1,500 pushups!"],
  amy: ["Sonic~!", "Piko Piko training!", "Isn't the coast lovely?", "Where did that blue boy run off to?"],
  shadow: ["Hmph. Pathetic.", "Chaos energy rising...", "Where's that blue hedgehog?", "Ultimate speed."],
  eggman: ["Ohohoho!", "All systems Egg-cellent!", "Soon this zone is mine!", "Where's my Egg-latte?!"],
  rouge: ["Shiny~", "Wonder if Knuckles is looking...", "A girl loves a heist.", "Check out those emeralds."],
  metal: ["SCANNING...", "VELOCITY: OPTIMAL.", "LOCATING SONIC...", "OVERDRIVE READY."],
  big: ["Here fishy fishy...", "*Ribbit!*", "Nice clouds today...", "Froggy's happy."],
  blaze: ["The flames guide me.", "Peaceful summit...", "Must stay sharp.", "Sol energy steady."],
  silver: ["The timeline is shifting!", "So many possibilities...", "Future's looking bright!", "Psychic field active."],
  vector: ["Any paying clients?!", "Chaotix on the case!", "I smell a mystery!", "Rent is due Friday..."],
  cream: ["Chao-chao!", "Be kind today!", "Cheese loves the flowers!", "Yay, Mr. Sonic!"],
};

// Live NPC-to-NPC gossip / radio exchanges that pop up as world events!
export function getWorldGossip(s: SocialSave, idx: number): { a: NPCId; b: NPCId; lineA: string; lineB: string } {
  if (s.masterEmerald === "sonic" && idx % 3 === 0) {
    return {
      a: "knuckles", b: "rouge",
      lineA: "ROUGE! Did you help Sonic steal my Master Emerald?!",
      lineB: "Relax, Red~ Sonic did that all on his own! Though I'm impressed~",
    };
  }
  if (s.sonadowStage >= 3 && idx % 4 === 1) {
    return {
      a: "amy", b: "shadow",
      lineA: "Shadow! Stop monopolizing Sonic with your brooding eyes!",
      lineB: "Hmph. Sonic chose to run beside me, Rose. Take it up with him.",
    };
  }
  if (s.amyMarriageStage === 4 && idx % 4 === 2) {
    return {
      a: "vector", b: "amy",
      lineA: "Amy, the Chaotix served Sonic the divorce subpoena!",
      lineB: "Good! Tell him I want half his rings AND weekend Chao visits!",
    };
  }
  if (s.faction === "eggman" && idx % 4 === 3) {
    return {
      a: "eggman", b: "tails",
      lineA: "Attention island! Sonic is now Co-Emperor of the Eggman Empire!",
      lineB: "Sonic, snap out of it! We're supposed to be the heroes!",
    };
  }
  const pairs: { a: NPCId; b: NPCId; lineA: string; lineB: string }[] = [
    { a: "knuckles", b: "rouge", lineA: "Stay fifty feet back from the altar, bat!", lineB: "Ooh, fifty feet? Yesterday it was a hundred. Getting closer, Red~" },
    { a: "tails", b: "metal", lineA: "Metal, your turbine is running 3 degrees hot.", lineB: "... IRRELEVANT. MY SPEED EXCEEDS ALL PARAMETERS." },
    { a: "shadow", b: "silver", lineA: "Stop rearranging the timeline for five minutes, Silver.", lineB: "I can't help it! Sonic does ten crazy things an hour!" },
    { a: "amy", b: "blaze", lineA: "Blaze, do you think Sonic prefers red dresses or wedding gowns?", lineB: "I think Sonic prefers whichever one lets him run at Mach 2, Amy." },
    { a: "big", b: "vector", lineA: "Hi Mr. Crocodile... wanna fish?", lineB: "Only if there's a sunken treasure chest at the bottom, Big!" },
    { a: "eggman", b: "shadow", lineA: "Shadow! Report to my outpost for mandatory villain synergy!", lineB: "Find your own lackey, Doctor. I answer only to myself." },
    { a: "cream", b: "knuckles", lineA: "Mr. Knuckles, Cheese brought a daisy for your big green rock!", lineB: "Uhh... thanks, kid. Put it on the step—don't touch the gem!" },
    { a: "rouge", b: "shadow", lineA: "So, you and Blue have been spending a lot of time together~", lineB: "Mind your own business, Rouge, or I'll warp you into Crystal Lake." },
  ];
  return pairs[idx % pairs.length];
}

// ==================== TRICK KNUCKLES SCHEMES ====================
export const KNUCKLES_TRICKS: [string, string][] = [
  [
    "Trick: 'Look! Rouge is stealing the shrine in Emerald Plaza!'",
    "WHAT?! That thieving bat is after the smaller emeralds too?! Hold my dreads—I'm going after her! DON'T TOUCH MY ALTAR!",
  ],
  [
    "Trick: 'Eggman just built a Giant Grape Crusher to the east!'",
    "NOT THE GRAPES! That monster has gone too far this time! Watch the Master Emerald for 30 seconds, Sonic!",
  ],
  [
    "Trick: 'Hey Knux, your Master Emerald license expired. Sign at the tower!'",
    "Wait, Guardians need a municipal permit now?! Stupid bureaucrats! Stay right here, I'll be right back!",
  ],
  [
    "Trick: 'Shadow said Echidnas punch like wet noodles!'",
    "HE SAID WHAT?! Where is that edgy pincushion?! I'm gonna teach him how a real guardian hits!",
  ],
  [
    "Trick: 'I saw a shiny green shard floating in Crystal Lake!'",
    "A missing shard?! My radar didn't even ping! Stand back, Sonic, I'm diving in!",
  ],
];

// ==================== COMBAT BARKS ====================
export const DUEL_START_BARKS: Record<NPCId, string> = {
  tails: "Wait, we're really sparring?! Okay Sonic—Tails Buster Mode, engage!",
  knuckles: "FINALLY! Put 'em up, Sonic! Let's see how fast you run with a bruised jaw!",
  amy: "YOU ASKED FOR IT, SONIC! Piko Piko Hammer—MAXIMUM SWING!",
  shadow: "Good. No holding back, Sonic! Witness the true power of Chaos!",
  eggman: "OHOHO! Eggmobile weapons online! Pulverize that blue rodent!",
  rouge: "Want to dance, Big Blue? Watch out for my Screw Kick!",
  metal: "COMBAT PROTOCOL ENGAGED. ANNIHILATING ORGANIC ORIGINAL.",
  big: "Uh-oh... Please don't hit Froggy! *Belly-Bounce Defense!*",
  blaze: "Very well, Sonic! Face the royal flames of the Sol Dimension!",
  silver: "IT'S NO USE! Take this psychokinetic shockwave!",
  vector: "Brawl with the Chaotix boss?! Hope you've got dental insurance, pal!",
  cream: "Mr. Sonic wants a practice battle! Cheese, use Chao Missile!",
};

export const DUEL_WIN_BARKS: Record<NPCId, string> = {
  tails: "Oof—okay, okay, uncle! My wrench is spinning! You win, Sonic!",
  knuckles: "Guhh... Cheap shot, hedgehog! My head's ringing... Don't you DARE touch my emerald!",
  amy: "Ow ow ow! How dare you dodge my hammer like that! Hmph!",
  shadow: "Kh...! Incredible speed, Sonic... You actually pushed me past my limit.",
  eggman: "CURSE YOU, SONIC! My Eggmobile's seat warmers are short-circuiting!",
  rouge: "Ouch~! Okay handsome, you play rough. Hands up, you win this round~",
  metal: "SYSTEM CRITICAL... MOTOR FUNCTIONS OFFLINE... YOU ARE... THE REAL SONIC...",
  big: "Oof... That tickled real hard, Sonic. Froggy says good match!",
  blaze: "A breathtaking clash... Your wind blew right through my flames, Sonic.",
  silver: "Whoa... Even knowing the future, I couldn't predict your speed!",
  vector: "Oof! Right in the scales! Okay kid, you're tougher than my landlord!",
  cream: "Aww, Cheese is dizzy! Thank you for sparring gently, Mr. Sonic!",
};

// ==================== DYNAMIC CHOICE BUILDER ====================
export function buildChoices(id: NPCId, s: SocialSave, rings: number): DialogChoice[] {
  const r = s.rel[id];
  const topics = TOPICS[id];
  const flirts = FLIRTS[id];
  const roasts = ROASTS[id];
  const tLabel = topics[r.topicIdx % topics.length][0];
  const fLabel = flirts[r.flirtIdx % flirts.length][0];
  const rLabel = roasts[r.roastIdx % roasts.length][0];

  const out: DialogChoice[] = [
    { key: "1", label: `💬 ${tLabel}`, tag: "Talk", color: "#8fe8ff", act: "topic" },
    { key: "2", label: `💖 ${fLabel}`, tag: "Flirt / Bond", color: "#ff9ad0", act: "flirt" },
    { key: "3", label: `💢 ${rLabel}`, tag: "Roast", color: "#ff9a6a", act: "roast" },
    { key: "4", label: `⚔️ Beat ${NPC_META[id].name}'s ass! (Live 3D Duel)`, tag: `Wins: ${r.wins}`, color: "#ff4d4d", act: "fight" },
  ];

  // Character-specific headline interactions!
  if (id === "knuckles") {
    const scheme = KNUCKLES_TRICKS[r.schemeIdx % KNUCKLES_TRICKS.length][0];
    if (s.masterEmerald === "altar") {
      out.push({ key: "5", label: `🤡 ${scheme}`, tag: "Steal Setup", color: "#ffd23a", act: "trick_knuckles" });
    } else if (s.masterEmerald === "sonic") {
      out.push({ key: "5", label: "💎 Return the Master Emerald to Knuckles", tag: "Peace", color: "#27e05a", act: "return_emerald" });
      out.push({ key: "6", label: "😈 Blame Rouge for stealing the Master Emerald!", tag: "Gaslight", color: "#d892ff", act: "blame_rouge" });
    }
  }

  if (id === "amy") {
    if (r.status !== "married") {
      out.push({
        key: "5",
        label: r.divorces > 0 ? "💍 Propose Remarriage to Amy! (50 Rings)" : "💍 Propose & Marry Amy right here! (50 Rings)",
        tag: "Marriage",
        color: "#ff66b2",
        act: "marry_amy",
      });
    } else {
      out.push({
        key: "5",
        label: "💔 Demand an immediate DIVORCE from Amy!",
        tag: "Drama!",
        color: "#ff3050",
        act: "divorce_amy",
      });
    }
    if (s.amyAlimonyOwed > 0) {
      out.push({
        key: "6",
        label: `💰 Pay Amy's Divorce Alimony (${s.amyAlimonyOwed} Rings)`,
        tag: "Settle",
        color: "#ffd23a",
        act: "pay_alimony",
      });
    }
  }

  if (id === "shadow") {
    if (s.sonadowStage === 0) {
      out.push({ key: "5", label: "🖤💙 'Shadow... I actually really like you.' (Sonadow Route)", tag: "Confess", color: "#ff5fa2", act: "sonadow_step" });
    } else if (s.sonadowStage === 1) {
      out.push({ key: "5", label: "🖤💙 Ask Shadow to be your official boyfriend!", tag: "Sonadow", color: "#ff5fa2", act: "sonadow_step" });
    } else if (s.sonadowStage === 2) {
      out.push({ key: "5", label: "🖤💙 Sync Chaos Hearts & kiss under the ruins!", tag: "Sonadow ❤️", color: "#ff5fa2", act: "sonadow_step" });
    } else if (s.sonadowStage === 3) {
      out.push({ key: "5", label: "💍 Exchange Chaos Rings — Become Chaos Husbands!", tag: "Endgame ❤️", color: "#ffd23a", act: "sonadow_step" });
    } else {
      out.push({ key: "5", label: "⚡ Perform Dual Chaos Control Recharge! (+Boost & Rings)", tag: "Couple Buff", color: "#3ff0ff", act: "sonadow_step" });
    }
    if (s.masterEmerald === "sonic") {
      out.push({ key: "6", label: "💎 Entrust the stolen Master Emerald to Shadow", tag: "Ultimate Power", color: "#27e05a", act: "give_emerald_shadow" });
    }
  }

  if (id === "eggman") {
    if (s.faction !== "eggman") {
      out.push({ key: "5", label: "🤝 UNITE WITH EGGMAN against everyone else!", tag: "Villain Route", color: "#ff4040", act: "join_eggman" });
    } else {
      out.push({ key: "5", label: `👑 Imperial Directive (Rank ${s.eggmanRank}/5) — Claim Empire Bonus!`, tag: "Empire", color: "#ffd23a", act: "eggman_directive" });
      out.push({ key: "6", label: "💥 Double-cross Eggman & smash his console!", tag: "Betrayal!", color: "#3fe0ff", act: "betray_eggman" });
    }
    if (s.masterEmerald === "sonic") {
      out.push({ key: "6", label: "💎 Hand the Master Emerald to Eggman (+500 Rings!)", tag: "Evil Deal", color: "#27e05a", act: "give_emerald_eggman" });
    }
  }

  if (id === "rouge") {
    if (s.masterEmerald === "altar") {
      out.push({ key: "5", label: "🦇 Plan a Co-Op Heist on Knuckles' Master Emerald!", tag: "Heist", color: "#d892ff", act: "heist_plan" });
    } else if (s.masterEmerald === "sonic") {
      out.push({ key: "5", label: "💎 Fence the Master Emerald to Rouge (+350 Rings & Kiss)", tag: "Heist Split", color: "#27e05a", act: "give_emerald_rouge" });
    } else if (s.masterEmerald === "rouge") {
      out.push({ key: "5", label: "💎 Steal the Master Emerald BACK from Rouge!", tag: "Double-Steal", color: "#27e05a", act: "take_emerald_back" });
    }
  }

  if (id === "tails") {
    if (r.wins > 0 && !s.metalReprogrammed) {
      out.push({ key: "5", label: "🔧 Ask Tails to reprogram Metal Sonic as your ally", tag: "Tech", color: "#ffe08a", act: "reprogram_metal" });
    } else {
      out.push({ key: "5", label: "🌭 Cook fresh Chili Dogs together (+2 Chili Dogs)", tag: "Craft", color: "#ffd23a", act: "cook_dogs" });
    }
  }

  if (id === "metal") {
    if (!s.metalReprogrammed && s.rel.metal.wins >= 1) {
      out.push({ key: "5", label: "🔧 Upload Tails' Friendly AI Patch into Metal Sonic!", tag: "Hack", color: "#3fe0ff", act: "reprogram_metal" });
    } else {
      out.push({ key: "5", label: "🏁Sonic vs. Metal Overdrive Boost Clash!", tag: "Speed Test", color: "#3fe0ff", act: "metal_boost_clash" });
    }
  }

  if (id === "big") {
    out.push({ key: "5", label: `🎣 Cast a fishing line with Big & Froggy! (Caught: ${s.bigFishCaught})`, tag: "Minigame", color: "#5fd85a", act: "fish_big" });
  }

  if (id === "blaze") {
    out.push({ key: "5", label: "🔥 Sol Flame Infusion (Refill Boost + Speed Shoes!)", tag: "Blessing", color: "#ff7820", act: "blaze_blessing" });
  }

  if (id === "silver") {
    out.push({ key: "5", label: "🔮 Read the Future Chronicles of your current choices!", tag: "Prophecy", color: "#3ff0ff", act: "silver_prophecy" });
  }

  if (id === "vector") {
    out.push({ key: "5", label: "🕵️ Hire Vector (30 Rings) to frame Eggman for the Emerald!", tag: "Scheme", color: "#ffd23a", act: "vector_frame" });
  }

  if (id === "cream") {
    out.push({ key: "5", label: "🌸 Host a Chao Tea Party (+Shield & Full Boost)", tag: "Wholesome", color: "#ff9ad0", act: "cream_tea" });
  }

  // Companion Crossover Option if another character is following Sonic!
  if (s.companion && s.companion !== id && !out.some((c) => c.key === "6")) {
    out.push({
      key: "6",
      label: `🎭 Let ${NPC_META[s.companion].name} & ${NPC_META[id].name} interact!`,
      tag: "Crossover",
      color: "#c89eff",
      act: "crossover",
    });
  }

  // Universal Gift & Companion & Close options
  const giftLabel = s.chiliDogs > 0
    ? `🌭 Gift a Chili Dog (${s.chiliDogs} left) [+20 Affinity]`
    : `💍 Gift 20 Rings (You have ${rings}) [+15 Affinity]`;
  out.push({ key: "7", label: giftLabel, tag: "Gift", color: "#ffd23a", act: "gift" });

  const isComp = s.companion === id;
  out.push({
    key: "8",
    label: isComp ? `👋 Ask ${NPC_META[id].name} to stay here (Stop following)` : `🏃 Ask ${NPC_META[id].name} to team up & follow you!`,
    tag: isComp ? "Active Companion" : "Team Up",
    color: "#7dffb0",
    act: "companion",
  });

  out.push({ key: "9", label: "👋 See ya later! [Close / E]", color: "#cccccc", act: "close" });

  return out;
}

// ==================== LIVE 3-WAY COMPANION CROSSOVER BANTER ====================
export function getCrossoverBanter(comp: NPCId, target: NPCId, s: SocialSave): [string, string] {
  const key = `${comp}_${target}`;
  const rev = `${target}_${comp}`;
  if (key === "shadow_amy" && s.sonadowStage >= 3) {
    return [
      "Shadow: 'He's with me now, Rose. Deal with it.'",
      "Amy: 'Grrr! One day my Piko Hammer is settling this love triangle!'",
    ];
  }
  if (key === "amy_shadow" && s.rel.amy.status === "married") {
    return [
      "Amy: 'See this ring, Shadow?! Sonic is a married hedgehog!'",
      "Shadow: 'Hmph. A piece of gold doesn't make you fast enough to keep up with him.'",
    ];
  }
  const table: Record<string, [string, string]> = {
    shadow_amy: [
      "Shadow: 'Step aside, Rose. Sonic and I have high-speed business.'",
      "Amy: 'Excuse me?! Since when is MY Sonic taking orders from Mr. Hot-Topic?!'",
    ],
    shadow_knuckles: [
      "Shadow: 'Still babysitting a rock, Echidna?'",
      "Knuckles: 'Say that to my fists, roller-skates! Sonic, hold your boyfriend back!'",
    ],
    shadow_eggman: [
      "Shadow: 'Doctor. One wrong move and I Chaos Spear your Eggmobile.'",
      "Eggman: 'Bah! Sonic, control your brooding partner before he scratches my paint!'",
    ],
    shadow_rouge: [
      "Shadow: 'Don't start with your smirking, Rouge.'",
      "Rouge: 'Me? I'm just admiring how cute you two hedgehogs look running together~'",
    ],
    amy_knuckles: [
      "Amy: 'Knuckles, tell Sonic he should take me on a seaside vacation!'",
      "Knuckles: 'Leave me out of your domestic drama, Amy! I have an altar to guard!'",
    ],
    amy_rouge: [
      "Amy: 'Eyes off my hedgehog, bat-girl!'",
      "Rouge: 'Relax, Pinky, I'm only here for the emeralds... mostly~'",
    ],
    rouge_knuckles: [
      "Rouge: 'Hiya Red~ Miss me while I was running around with Sonic?'",
      "Knuckles: 'Gah! Both of you stay ten yards back from the Master Emerald!'",
    ],
    eggman_tails: [
      "Eggman: 'Ah, Prower! Ready to admit my Egg-tech is superior now that Sonic's with me?'",
      "Tails: 'Never! My wrench has more IQ than your entire fleet, Eggman!'",
    ],
    metal_shadow: [
      "Metal Sonic: 'SCANNING SHADOW... ULTIMATE LIFEFORM CLAIMS DISPUTED.'",
      "Shadow: 'Hmph. Try copying a Chaos Spear to the faceplate, tin can.'",
    ],
    blaze_silver: [
      "Blaze: 'Silver, good to see you holding the Sky Spire steady.'",
      "Silver: 'Blaze! With you and Sonic working together, the future is 100% safe!'",
    ],
  };
  if (table[key]) return table[key];
  if (table[rev]) return [table[rev][1], table[rev][0]];
  return [
    `${NPC_META[comp].name}: 'Hey ${NPC_META[target].name}, Sonic and I are running this zone together!'`,
    `${NPC_META[target].name}: 'Well, look at you two teaming up! Try not to break the sound barrier too loud!'`,
  ];
}

