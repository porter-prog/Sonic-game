// EXPANSION v4: deterministic combinatorial content engine.
// Generates THOUSANDS of unique, fixed (never random) dialogue lines & mechanical actions
// by crossing per-character VOICE templates with a world SUBJECT database.
import type { Act } from "./acts";
import { ALL_NPCS, NPC_META, type NPCId } from "./social";

// ---------------- WORLD SUBJECT DATABASE (52 fixed subjects) ----------------
type SubKind = "char" | "place" | "thing";
export const SUBJECTS: [string, string, SubKind][] = [
  ["Sonic", "he outran his own sonic boom twice in one lap", "char"],
  ["Tails", "he rebuilt the Tornado's engine blindfolded once", "char"],
  ["Knuckles", "he does 1,500 pushups every dawn on the altar steps", "char"],
  ["Amy Rose", "her hammer swing once deflected a falling meteor", "char"],
  ["Shadow", "he crunches raw coffee beans and calls it efficiency", "char"],
  ["Dr. Eggman", "he patents every robot, even the failed ladybug one", "char"],
  ["Rouge", "she once sold Vector his own magnifying glass twice", "char"],
  ["Metal Sonic", "his fans spin a lullaby frequency when he idles", "char"],
  ["Big the Cat", "he arm-wrestled a boulder and apologized to it after", "char"],
  ["Blaze", "her flames never melt the summit snow unless she wills it", "char"],
  ["Silver", "he floats his breakfast to save time every morning", "char"],
  ["Vector", "he solves half his cases by yelling at the evidence", "char"],
  ["Cream & Cheese", "they bake flower cookies for every zone festival", "char"],
  ["Emerald Plaza", "the sunflower ring there always faces the shrine", "place"],
  ["Mt. Aurora", "the summit wind sings through the grind rail at dusk", "place"],
  ["Crystal Lake", "a golden salmon patrols the island emerald at night", "place"],
  ["the Sky Spire", "its floating islands ride inverse magnetic ore", "place"],
  ["the Ancient Ruins", "the glyphs hum louder whenever you boost past them", "place"],
  ["Windy Mesas", "the canyon drift line holds a 340 km/h record", "place"],
  ["Sunset Coast", "the pier boards creak a tune if you sprint them", "place"],
  ["Pinball Meadow", "the bumpers were tuned by Eggman then abandoned", "place"],
  ["Whispering Forest", "the fireflies spell shapes above the tallest pine", "place"],
  ["the Colossus Arena", "the pillars are older than the Egg Colossus by centuries", "place"],
  ["the Master Emerald", "it can neutralize or overcharge all seven Chaos Emeralds", "thing"],
  ["the Chaos Emeralds", "seven together turn thoughts into raw power", "thing"],
  ["chili dogs", "the zone record is nine eaten mid-boost without choking", "thing"],
  ["golden rings", "losing them hurts less than losing your pride", "thing"],
  ["the Chao Garden", "rescued Chao copy the moves of whoever saved them", "thing"],
  ["grind rails", "the tower spirals were welded by ancient engineers", "thing"],
  ["loop-de-loops", "physics files a complaint every time you clear one", "thing"],
  ["the Cyloop", "a closed circle of wind can wake sleeping stones", "thing"],
  ["Super Sonic", "the golden form drains one ring every second", "thing"],
  ["the Egg Colossus", "its knees are its blind spot, not its orbs", "thing"],
  ["badniks", "every one destroyed frees a captive flicky", "thing"],
  ["the towers", "each one maps a whole quadrant when activated", "thing"],
  ["the red star rings", "twenty of them unlock the plaza shrine's secret", "thing"],
  ["the glyph stones", "eight awakened glyphs quicken any boost gauge", "thing"],
  ["time trials", "the ghost you race is your own stubborn past", "thing"],
  ["the ocean islet", "only water-runners have ever touched its sand", "thing"],
  ["the windmills", "they spin faster when someone boosts through the plaza", "thing"],
  ["the pier", "something shiny waits at its very last plank", "thing"],
  ["the totems", "their painted faces watch six directions at once", "thing"],
  ["Froggy", "he once swallowed a Chaos Emerald's tail-end of energy", "thing"],
  ["the Tornado", "its new coil is wound from Chaos Drive wire", "thing"],
  ["the Piko Hammer", "its true weight is a secret Amy guards fiercely", "thing"],
  ["Chaos Control", "space bends easier when two users sync their pulse", "thing"],
  ["the Eggmobile", "its cup holder cost more than its laser", "thing"],
  ["G.U.N.", "their satellites photograph this island hourly", "thing"],
  ["the Chaotix", "their agency rent is four months overdue", "thing"],
  ["Angel Island", "it floats only while the Master Emerald rests", "thing"],
  ["the flickies", "they remember every hedgehog who freed them", "thing"],
  ["night time", "the zone dreams in firefly constellations after dark", "thing"],
  ["the shrine", "seven pedestals wait there for seven gathered lights", "thing"],
  ["speed itself", "past 300 km/h the world starts whispering back", "thing"],
  ["friendship", "it's the only power-up here that never expires", "thing"],
];

// ---------------- PER-CHARACTER VOICE TEMPLATES ----------------
// {S}=subject name, {F}=fact, {A}/{B}=speaker names in banter
interface Voice {
  op: string[]; more: string; tease: string;
  req: string[]; yes: string[]; no: string[];
  story: string[]; dareY: string; dareN: string; bark: string[];
}
export const VOICE: Record<NPCId, Voice> = {
  tails: {
    op: ["Oh! I logged data on {S}: {F}.", "Fun fact from the Miles Electric — {F}!", "{S}? My sensors say {F}.", "I ran the numbers on {S}: {F}. Cool, right?"],
    more: "There's more in my logs: {S} pings my radar almost daily!",
    tease: "Hehe, don't tell {S} I said that!",
    req: ["Sure thing, Sonic! Done!", "Easy fix! There you go!", "Gimme two seconds... done!", "For you? Always, buddy!"],
    yes: ["Aw, thanks Sonic!", "You really mean it? Awesome!", "Best big brother ever!", "I'm logging this compliment forever!"],
    no: ["Hey! That's not nice!", "Take that back, Sonic!", "My tails are NOT silly!", "I'm telling Amy you said that!"],
    story: ["So there I was, elbow-deep in the Tornado...", "This one's from my invention journal...", "Okay, true story, no exaggeration..."],
    dareY: "Okay okay, doing it! For science!",
    dareN: "N-no way! Amy would find out somehow!",
    bark: ["Calibrating!", "Radar's clean!", "Where's my wrench?", "Chaos readings stable!", "Mint candy break!", "Tornado check at noon!"],
  },
  knuckles: {
    op: ["{S}? Hmph. All I know is {F}.", "I don't gossip. But {F}. That's fact.", "Guardian files on {S}: {F}.", "{F}. That's everything I care to know about {S}."],
    more: "Why do you care about {S} so much? Suspicious.",
    tease: "Say that about {S} again and see what happens.",
    req: ["Fine. Done. Now stop bugging me.", "Hmph. There. Happy?", "Only because you asked straight.", "Guardian's honor. Done."],
    yes: ["Hmph. ...Thanks, I guess.", "Flattery won't get my emerald.", "Yeah, well. I work hard.", "Say it louder for Rouge to hear."],
    no: ["WHAT did you say?!", "You want a knuckle sandwich?!", "One more word. ONE.", "I've buried tougher guys than you!"],
    story: ["Back on Angel Island...", "One night on guard duty...", "My grandfather's grandfather said..."],
    dareY: "You think I won't?! WATCH ME!",
    dareN: "I'm not falling for that again. ...Probably.",
    bark: ["Eyes on the altar.", "1,499... 1,500!", "Who goes there?!", "Grapes later. Duty now.", "Something smells like bat...", "The emerald hums today."],
  },
  amy: {
    op: ["Ooh, {S}? Well, {F}~!", "Girl talk time: {F}!", "My cards mentioned {S}: {F}!", "Everyone knows {F}. Keep up, darling!"],
    more: "And between us? {S} totally admires you, Sonic.",
    tease: "Tehee! Don't be mean about {S}... much.",
    req: ["Anything for you, darling~!", "Done! You owe me a date!", "Of course! Watch this!", "Only because you smiled~!"],
    yes: ["EEEE! Say it again!", "You noticed! Best day ever!", "My heart just looped!", "Careful, I might marry you!"],
    no: ["Excuse me?!", "The hammer heard that.", "Take. That. Back.", "You're lucky you're cute!"],
    story: ["So during my fortune reading...", "Picture this: me, the beach, destiny...", "This happened at the boutique..."],
    dareY: "For love and glory — DONE!",
    dareN: "A lady declines. Gracefully. Hmph!",
    bark: ["Sonic~!", "Hammer practice!", "Ocean air is the best!", "Where'd he zoom off to?", "Tarot says today's lucky!", "Ice cream later!"],
  },
  shadow: {
    op: ["{S}. Noted: {F}.", "Intel: {F}. Use it wisely.", "Hmph. {F}. Nothing more to say.", "{F}. That is all that matters about {S}."],
    more: "Why the interest in {S}? ...Focus on me instead.",
    tease: "Mock {S} on your own time, hedgehog.",
    req: ["Done. Don't mention it. Ever.", "Hmph. Consider it handled.", "...Fine. For you.", "Efficient. I approve."],
    yes: ["...Hmph. Noted.", "Save the flattery for the finish line.", "I know. But say it again.", "You're stalling. ...Continue."],
    no: ["Choose your next words carefully.", "Pathetic taunt.", "You're testing my patience.", "I've erased threats for less."],
    story: ["On the ARK, long ago...", "During a G.U.N. operation...", "There was a night I don't discuss. Except now..."],
    dareY: "Trivial. Watch closely.",
    dareN: "I don't perform tricks. ...Not for free.",
    bark: ["Hmph.", "Chaos levels rising.", "Where is that blue blur?", "The wind carries memories.", "Ultimate. Lifeform.", "Coffee. Black. Whole bean."],
  },
  eggman: {
    op: ["{S}?! HA! My files say {F}!", "Scientific FACT: {F}! I measured it!", "Ohoho, {S}... {F}. I have footage!", "According to MY genius: {F}!"],
    more: "I have 40 more files on {S}! All incriminating!",
    tease: "Yes! Mock {S}! Ohohoho! Delightful!",
    req: ["FINE! But this counts as a favor owed!", "Egg-tech, deployed! You're welcome!", "Ohoho! Watch this genius at work!", "Consider it Imperial charity!"],
    yes: ["FINALLY someone with taste!", "Yes! Grovel more!", "The mustache thanks you!", "I'm framing this conversation!"],
    no: ["INSOLENCE!", "GUARDS! ...I mean, BADNIKS!", "You DARE?!", "My IQ is THREE HUNDRED!"],
    story: ["Back at Robotnik Academy...", "During my greatest invention...", "Picture a younger, equally brilliant me..."],
    dareY: "A genius NEVER declines glory!",
    dareN: "I refuse! My insurance forbids it!",
    bark: ["Ohohoho!", "Where's my Egg-latte?!", "Soon, this zone... SOON!", "Metal! Status report!", "Polish the Eggmobile!", "Mustache check: magnificent."],
  },
  rouge: {
    op: ["{S}? Sweetie, {F}~", "A little bird told me {F}.", "Classified... but {F}. You owe me~", "Word in the shadows: {F}."],
    more: "Mmm, {S} has more secrets. They all do~",
    tease: "Naughty~! I'll sell that quote to {S} later.",
    req: ["For you, handsome? Free of charge~", "Done. You owe me a gem~", "Easy. Watch and learn~", "Consider it a gift, Big Blue~"],
    yes: ["Flattery accepted~", "Keep talking, sugar~", "You know the way to a girl's heart.", "Careful, I might keep you~"],
    no: ["Rude! Cute, but rude.", "These wings have heard worse.", "Jealousy is loud on you~", "Watch it, or I take your rings."],
    story: ["One heist, years back...", "There was this vault in Prague...", "Between us and the moonlight..."],
    dareY: "Watch a professional, darling~",
    dareN: "A lady never risks her manicure~",
    bark: ["Shiny~", "Red's watching. Good.", "Mama needs a new gem.", "That vault called my name.", "Moonlight suits me.", "Business is boomin'~"],
  },
  metal: {
    op: ["DATA ON {S}: {F}.", "ARCHIVE RETRIEVED: {F}.", "SCANNING {S}... RESULT: {F}.", "FACT VERIFIED: {F}."],
    more: "ADDITIONAL DATA ON {S} REQUIRES CLEARANCE. ...GRANTED.",
    tease: "HUMOR DETECTED. TARGET {S} WOULD OBJECT.",
    req: ["EXECUTING.", "TASK COMPLETE.", "COMPLIANCE. DONE.", "DIRECTIVE ACCEPTED."],
    yes: ["COMPLIMENT STORED.", "CORE TEMPERATURE +2°. UNEXPLAINED.", "GRATITUDE SUBROUTINE ENGAGED.", "...THANK YOU."],
    no: ["INSULT LOGGED.", "PROVOCATION DETECTED.", "RAGE BUFFER AT 78%.", "RECOMMEND YOU RETRACT."],
    story: ["MEMORY FILE 001: LITTLE PLANET...", "PLAYBACK: STARDUST SPEEDWAY...", "ARCHIVED DUEL: ACCESSING..."],
    dareY: "CHALLENGE ACCEPTED. OBSERVE.",
    dareN: "RISK ASSESSMENT: DENIED.",
    bark: ["SCANNING...", "OVERDRIVE READY.", "VELOCITY OPTIMAL.", "TARGET: UNDECIDED.", "IDLE. UNSATISFYING.", "WIND RESISTANCE: 0.03."],
  },
  big: {
    op: ["{S}? Ohh... {F}. Neat, huh?", "Froggy told me {F}. *Ribbit!*", "Hmm... {F}. The lake knows things.", "I heard {F}. While fishin'."],
    more: "{S} should come fish with us sometime.",
    tease: "Aw, be nice to {S}, Sonic.",
    req: ["Okie dokie!", "Sure thing, buddy.", "Big's on it!", "Easy peasy, lemon squeezy."],
    yes: ["Aww, shucks.", "Hehe, you're nice.", "Froggy agrees!", "Big hug time?"],
    no: ["That wasn't nice...", "Hmmph. Froggy's upset now.", "Why'd you say that...", "I'm gonna go fish now."],
    story: ["One time, by the lily pads...", "Me and Froggy were nappin'...", "The lake was real quiet that day..."],
    dareY: "Okay! Here goes Big!",
    dareN: "Nuh-uh. Too splashy.",
    bark: ["Here fishy fishy...", "*Ribbit!*", "Nice breeze...", "Nap o'clock soon.", "The bobber moved!", "Peaches for lunch."],
  },
  blaze: {
    op: ["Regarding {S}: {F}.", "I observed that {F}. Curious.", "In my dimension we'd say: {F}.", "{F}. Take that knowledge seriously."],
    more: "{S} carries more weight than most realize.",
    tease: "Show {S} respect, Sonic. ...Mostly.",
    req: ["Very well. It is done.", "A princess keeps her word. Done.", "Consider it my honor.", "The flames obey. Done."],
    yes: ["You honor me, Sonic.", "...I am not blushing. It's the flames.", "Gracious words. Thank you.", "Careful. Flattery kindles fire."],
    no: ["Mind your tongue.", "The flames heard that.", "I expected better manners.", "Retract that. Slowly."],
    story: ["In the Sol Dimension...", "During my coronation year...", "There was a fire that would not obey..."],
    dareY: "Very well. Witness royal resolve.",
    dareN: "A princess declines with dignity.",
    bark: ["The flames are calm.", "Summit watch continues.", "Discipline. Always.", "The Sol Emeralds rest.", "Cold air, warm heart.", "Steady, flame."],
  },
  silver: {
    op: ["In the future, they teach that {F}!", "Whoa, {S}? The archives say {F}!", "Timeline note: {F}. Isn't that wild?", "{F} — and it matters more than you think!"],
    more: "{S} shows up a LOT in future history books!",
    tease: "Haha! Don't change {S}'s timeline with jokes!",
    req: ["It's no use NOT to help! Done!", "Psychokinesis, activate! Done!", "For the timeline! Done!", "Consider it future-proofed!"],
    yes: ["R-really? Thanks, Sonic!", "The future just got brighter!", "I'm writing that down!", "You mean it? Whoa!"],
    no: ["Hey! That's not fair!", "Take that back or I float you!", "The future remembers insults!", "IT'S NO USE being mean!"],
    story: ["Two hundred years from now...", "In the ruined timeline...", "Blaze and I once crossed an era..."],
    dareY: "For the future — I accept!",
    dareN: "Too risky! Paradox potential!",
    bark: ["Timeline stable!", "So much sky here!", "Psychic field green.", "Is that a paradox? No. Phew.", "Future's bright today!", "Floating practice!"],
  },
  vector: {
    op: ["Case file on {S}: {F}. Boom. Solved.", "My gut says {F}. Gut's never wrong.", "Detective's notes: {F}.", "For 5 rings I'd tell ya {F}. Free sample!"],
    more: "The {S} file is THICK, pal. Real thick.",
    tease: "Ha! Wait'll {S} hears that one!",
    req: ["Chaotix delivers! Done!", "For a client? Done and done!", "Easy case. Closed!", "Boom! Handled!"],
    yes: ["Now THAT'S a review!", "Five stars, tell your friends!", "Music to my ears!", "You get the client discount!"],
    no: ["Hey! Slander!", "My lawyer will hear this! ...It's me.", "Them's fightin' words!", "Watch the suit, pal!"],
    story: ["This one case, real weird...", "So the client walks in...", "Espio vanished mid-briefing once..."],
    dareY: "Detective's honor — watch this!",
    dareN: "Nope! Insurance don't cover dares!",
    bark: ["Any clients?!", "Rent's due Friday...", "I smell a mystery!", "Chaotix, assemble!", "Where's Charmy?!", "Bass drop o'clock!"],
  },
  cream: {
    op: ["Oh! Mister {S}? Um, {F}!", "Cheese told me {F}! Chao-chao!", "Mother says {F}. She's always right!", "Did you know {F}? Isn't that lovely?"],
    more: "{S} is always so kind to the Chao!",
    tease: "Please be nice about {S}, Mr. Sonic!",
    req: ["Okay! Cheese, help please!", "Right away, Mr. Sonic!", "Of course! Tea after?", "Done! Manners make it faster!"],
    yes: ["Thank you, Mr. Sonic!", "You're so polite today!", "Cheese is clapping!", "I'll tell Mother you said that!"],
    no: ["That's not very nice...", "Cheese is frowning now.", "Please apologize, Mr. Sonic.", "Meanies get no cookies."],
    story: ["At the Chao Garden yesterday...", "Mother once told me...", "Cheese had a big adventure..."],
    dareY: "O-okay! Cheese, we can do it!",
    dareN: "Mother said not to. Sorry!",
    bark: ["Chao-chao!", "Flower time!", "Cookies are cooling!", "Be kind today!", "Cheese, come back!", "La-la-lu~"],
  },
};

// ---------------- GENERATORS (all deterministic) ----------------
const t = (tpl: string, S: string, F: string) => tpl.replace(/\{S\}/g, S).replace(/\{F\}/g, F);

export function genAsk(id: NPCId): Act[] {
  const v = VOICE[id];
  const me = NPC_META[id].name;
  const out: Act[] = [];
  SUBJECTS.forEach(([name, fact], i) => {
    if (name === me || name.startsWith(me) || me.startsWith(name.split(" ")[0])) return;
    const reply = t(v.op[i % v.op.length], name, fact);
    out.push([`Ask about ${name}`, reply, "a+2", [
      [`Dig deeper about ${name}`, t(v.more, name, fact), "a+3 s+50"],
      [`Crack a joke about ${name}`, t(v.tease, name, fact), "a-2 s+50"],
    ]]);
  });
  return out;
}

const REQUESTS: [string, string, string][] = [
  ["Ask for spare rings", "r+25", "💰"],
  ["Ask for a big ring loan", "r+60 a-6", "💰"],
  ["Ask them to top off your boost", "b", "⚡"],
  ["Ask for a speed-shoe tune-up", "sp", "👟"],
  ["Ask for a protective charm", "sh", "🛡️"],
  ["Ask for a battle blessing", "iv", "⭐"],
  ["Ask for a healing breather", "h", "💚"],
  ["Ask them to share a snack", "d+1 h", "🌭"],
  ["Ask them to launch you skyward", "L q", "🚀"],
  ["Ask for a ground-shaking demo", "q s+300", "💥"],
  ["Ask them to scare off badniks", "B s+500", "🐦"],
  ["Ask them to run with you", "c", "🏃"],
  ["Ask for an escort to their home turf", "tp", "🧭"],
  ["Ask for a leap-of-faith throw", "W", "🌀"],
  ["Ask them to slow the world down", "Z", "⏱️"],
  ["Ask to camp until nightfall", "N", "🌙"],
  ["Ask for trick coaching", "s+600 b", "🎪"],
  ["Ask them to pace your sprint", "sp s+200", "🏁"],
  ["Ask for the local gossip", "a+4 s+100", "🗞️"],
  ["Ask for a secret stash tip", "r+45 s+300", "🗺️"],
  ["Ask for a friendly spar", "F", "⚔️"],
  ["Ask them to hit you into the sky (for fun)", "P", "💫"],
  ["Trade 20 rings for a favor token", "r-20 a+12", "🎟️"],
  ["Ask them to cheer your name", "b a+6", "📣"],
];
export function genRequests(id: NPCId): Act[] {
  const v = VOICE[id];
  return REQUESTS.map(([label, eff, icon], i) => [`${icon} ${label}`, v.req[i % v.req.length], eff]);
}

const DARES: [string, string, string][] = [
  ["Dare them to race you on the spot", "sp b s+500", "🏁"],
  ["Dare yourself to take their best hit", "P", "💥"],
  ["Dare them to shout at the sky", "q s+200", "📢"],
  ["Dare a 10-second staring contest", "a+8 s+150", "👀"],
  ["Dare them to dance right now", "B s+300 a+6", "💃"],
  ["Dare a rock-paper-scissors showdown", "r+15 s+100", "✊"],
  ["Dare them to say something nice about Eggman", "a+4 s+200", "🥚"],
  ["Dare a whisper-only conversation", "a+6", "🤫"],
  ["Dare them to trade catchphrases", "a+8 s+250", "💬"],
  ["Dare a duel, right here, right now", "F", "⚔️"],
];
export function genDares(id: NPCId): Act[] {
  const v = VOICE[id];
  return DARES.map(([label, eff, icon], i) => [
    `${icon} ${label}`,
    i % 2 === 0 ? "You're on. Ready?" : "Hmm... you're serious?",
    "",
    [
      ["Do it!", v.dareY, eff],
      ["Double the stakes!", v.dareY + " ...Twice!", eff + " s+400 a+4"],
      ["Chicken out", v.dareN, "a-4"],
    ],
  ]);
}

const STORIES: [string, string, string, string][] = [
  ["The Day the Loop Broke", "The east loop jammed mid-run — someone was still inside it.", "Upside down, mid-air, holding a chili dog. Didn't drop it.", "The lesson? Commit to the loop. Here's your souvenir."],
  ["The Great Badnik Uprising", "A hundred badniks marched on the plaza at dawn.", "Halfway through, their leader ran out of battery. Awkward.", "We kept the battery as a trophy. Take a share of the salvage."],
  ["The Vanishing Chao", "One Chao went missing during the storm week.", "Turns out it nested inside a spring. Boing. Every. Night.", "It still bounces in its sleep. Here's what it collected."],
  ["The Emerald That Blinked", "The Master Emerald blinked out for a full second once.", "Knuckles didn't sleep for a week straight after.", "It was a passing cloud. Don't tell him. Take this."],
  ["The Fastest Storm", "A storm rolled in faster than the coastal express rail.", "We raced it. The storm cheated with a tailwind.", "Officially: a draw. Unofficially, we won. Reward's yours."],
  ["The Midnight Grind", "Someone grinds the sky rail every midnight. No one knows who.", "I waited up there once. Heard the rail sing. Saw nobody.", "The rail still hums that tune. Listen next time. Here."],
  ["The Two-Ring Problem", "Two rings landed in the exact same spot once.", "They spun in sync for three whole days. Physicists cried.", "One of them is this one. Now it's yours."],
  ["The Colossus Sneezed", "The Egg Colossus sneezed during a fight once.", "The shockwave launched a motobug into the lake. Big caught it.", "It's his best fishing story now. Split the pot."],
  ["The Sunflower Secret", "The plaza sunflowers all turned east one morning.", "They were tracking a red star ring stuck on a windmill blade.", "Flowers find treasure. Remember that. Your cut."],
  ["The Quiet Day", "One day, nothing happened. Nothing at all.", "Everyone panicked. Eggman filed a complaint about it.", "Turns out peace is suspicious here. Enjoy the souvenir."],
];
export function genStories(id: NPCId): Act[] {
  const v = VOICE[id];
  return STORIES.map(([title, p1, p2, p3], i) => [
    `📖 Story: ${title}`,
    `${v.story[i % v.story.length]} ${p1}`,
    "a+2",
    [[
      "Keep listening…", p2, "a+2",
      [["Hear the ending", `${p3}`, "r+20 s+300 a+4"]],
    ]],
  ]);
}

const COMPLIMENTS: string[] = [
  "Tell them they're the heart of this zone",
  "Praise their signature move",
  "Say the zone is safer with them around",
  "Admire their style today",
  "Say you'd pick them for your team first",
  "Thank them for always being there",
  "Say their home turf is your favorite spot",
  "Call them the toughest fighter you know",
  "Say the Chao adore them",
  "Praise their taste in music",
  "Say Eggman fears them most",
  "Call them a legend in the making",
  "Say you'd trust them with your rings",
  "Admire how far they've come",
  "Say the sunrise reminds you of them",
  "Praise their laugh",
  "Say the zone talks about them kindly",
  "Call them your favorite rival",
  "Say history will remember them",
  "Just say: 'You're pretty cool, you know?'",
  "Salute them, no words",
  "Offer a sincere fist bump",
  "Dedicate your next trick to them",
  "Promise you've always got their back",
];
export function genCompliments(id: NPCId): Act[] {
  const v = VOICE[id];
  return COMPLIMENTS.map((label, i) => [`😊 ${label}`, v.yes[i % v.yes.length], "a+6 s+50"]);
}

const INSULTS: string[] = [
  "Say their top speed is 'adorable'",
  "Claim Eggman runs faster",
  "Say their catchphrase is overused",
  "Call their home turf 'mid'",
  "Say a motobug nearly beat them once",
  "Claim you carry every team-up",
  "Say their hairstyle defies no physics",
  "Call their training routine 'cute'",
  "Say the Chao imitate them as a joke",
  "Claim their best story is made up",
  "Say Big could out-think them",
  "Declare yourself their superior in every way",
  "Yawn loudly mid-conversation",
  "Rate their last fight 3/10",
  "Say even Vector charges less nonsense",
];
export function genInsults(id: NPCId): Act[] {
  const v = VOICE[id];
  return INSULTS.map((label, i) => [`💢 ${label}`, v.no[i % v.no.length], "a-8 ?F s+50"]);
}

// ---------------- HOT TAKES & DEBATES (each char holds fixed stances) ----------------
const DEBATES: string[] = [
  "Boost is better than spin dash",
  "Grinding beats gliding, always",
  "Chili dogs are a breakfast food",
  "The loop-de-loop is the peak of engineering",
  "Water running is basically cheating",
  "Homing attacks take no skill",
  "Night time is the best time to run",
  "The Master Emerald is prettier than all seven Chaos Emeralds",
  "Badniks deserve a little sympathy",
  "Tricks are just showing off",
  "The pier is the best view on the island",
  "Rings taste like victory",
  "Every hero needs a rival",
  "Eggman would win with a better haircut",
  "The Chao secretly run this island",
  "Slow walks are underrated",
  "Storms make the best running weather",
  "The towers should have elevators",
  "Fishing is a sport",
  "The sunflowers are watching us",
];
export function genDebates(id: NPCId): Act[] {
  const v = VOICE[id];
  const ci = ALL_NPCS.indexOf(id);
  return DEBATES.map((st, i) => {
    const agree = (ci + i) % 2 === 0;
    const stance = agree ? "Obviously true. " : "Complete nonsense. ";
    return [
      `🗣️ Debate: "${st}"`,
      stance + (agree ? v.yes[i % v.yes.length] : v.no[i % v.no.length]),
      "",
      [
        ["Take their side", agree ? v.yes[(i + 1) % v.yes.length] : v.no[(i + 1) % v.no.length], "a+5 s+100"],
        ["Argue the opposite", agree ? v.no[(i + 2) % v.no.length] : v.yes[(i + 2) % v.yes.length], "a-5 s+150"],
        ["Bet 10 rings you can change their mind", agree ? "Ha! Never. Pay up." : "...Fine. You make a good point. Ugh.", agree ? "r-10 a+2" : "r+20 a+4"],
      ],
    ] as Act;
  });
}

// ---------------- CATEGORY ROOT BUILDER ----------------
const rootCache = new Map<NPCId, Act[]>();
export function genCategories(id: NPCId): Act[] {
  let c = rootCache.get(id);
  if (c) return c;
  c = [
    ["⚡ Requests & favors…", "What do you need? Pick one.", "", genRequests(id)],
    ["💬 Ask about someone or something…", "Sure — who or what?", "", genAsk(id)],
    ["🎲 Dares & games…", "Feeling bold today, huh?", "", genDares(id)],
    ["📖 Story time…", "Sit down, this one's good.", "", genStories(id)],
    ["🗣️ Hot takes & debates…", "Careful — I have OPINIONS.", "", genDebates(id)],
    ["😊 Compliments…", "Oh? Go on then.", "", genCompliments(id)],
    ["💢 Insults (at your own risk)…", "...Choose your words carefully.", "", genInsults(id)],
  ];
  rootCache.set(id, c);
  return c;
}

// ---------------- GENERATED PAIR BANTER (affairs fuel) ----------------
const BANTER_TPL: [string, string][] = [
  ["Hey {B}, heard the news about {S}?", "Only that {F}. Old news, {A}."],
  ["{B}! Settle a bet: {S} — overrated?", "Please. {F}. Case closed."],
  ["Been to {S} lately, {B}?", "Yesterday. Still true that {F}."],
  ["{B}, quick — one fact about {S}. Go.", "{F}. Don't test me, {A}."],
  ["I dreamed about {S} last night, {B}.", "Weird. Everyone knows {F}."],
  ["{B}, Sonic keeps asking me about {S}.", "Tell him {F} and charge him for it."],
  ["Race you past {S} at dawn, {B}?", "Only if you admit {F} first."],
  ["{B}, write this down: {S} matters.", "Noted. Also noted: {F}."],
];
export interface GenAffair { a: NPCId; b: NPCId; lineA: string; lineB: string }
export function genAffair(idx: number): GenAffair {
  const pairs: [NPCId, NPCId][] = [];
  for (let i = 0; i < ALL_NPCS.length; i++)
    for (let j = i + 1; j < ALL_NPCS.length; j++) pairs.push([ALL_NPCS[i], ALL_NPCS[j]]);
  const total = pairs.length * BANTER_TPL.length;
  const k = ((idx % total) + total) % total;
  const [a, b] = pairs[k % pairs.length];
  const e = Math.floor(k / pairs.length) % BANTER_TPL.length;
  const s = SUBJECTS[(k * 7 + e * 13) % SUBJECTS.length];
  const A = NPC_META[a].name, B = NPC_META[b].name;
  const rep = (x: string) =>
    x.replace(/\{A\}/g, A).replace(/\{B\}/g, B).replace(/\{S\}/g, s[0]).replace(/\{F\}/g, s[1]);
  return { a, b, lineA: rep(BANTER_TPL[e][0]), lineB: rep(BANTER_TPL[e][1]) };
}
export const BANTER_COUNT = 66 * BANTER_TPL.length * 2;

// ---------------- GENERATED CONTEXT BARKS ----------------
const barkCache = new Map<NPCId, string[]>();
export function genBarks(id: NPCId): string[] {
  let b = barkCache.get(id);
  if (b) return b;
  const v = VOICE[id];
  b = [...v.bark];
  for (let i = 0; i < 24; i++) {
    const s = SUBJECTS[(i * 5 + id.length * 3) % SUBJECTS.length];
    const tpl = v.op[i % v.op.length];
    b.push(t(tpl, s[0], s[1]));
  }
  barkCache.set(id, b);
  return b;
}

// ---------------- STATS ----------------
function walk(list: Act[]): [number, number, number] {
  let acts = 0, strings = 0, mech = 0;
  for (const a of list) {
    acts++; strings += 2;
    if (a[2] && a[2].trim() && a[2] !== "a+2") mech++;
    if (a[3]) { const [x, y, z] = walk(a[3]); acts += x; strings += y; mech += z; }
  }
  return [acts, strings, mech];
}
export function genStats() {
  let acts = 0, strings = 0, mech = 0;
  for (const id of ALL_NPCS) {
    const [x, y, z] = walk(genCategories(id));
    acts += x; strings += y; mech += z;
    strings += genBarks(id).length;
  }
  strings += BANTER_COUNT;
  return { acts, strings, mech };
}