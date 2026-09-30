// EXPANSION v4.1: per-character quest chains (small stories with tracked objectives)
import type { NPCId } from "./social";

export type QCheck =
  | { kind: "stat"; stat: "rings" | "badniks" | "distance" | "railDist" | "waterDist" | "tricks" | "cyloops" | "loops"; amount: number }
  | { kind: "region"; region: string }
  | { kind: "speed"; kmh: number };

export interface QStep { desc: string; check: QCheck; say: string }
export interface Quest { id: string; giver: NPCId; title: string; intro: string; steps: QStep[]; reward: number; done: string }

export const QUESTS: Quest[] = [
  {
    id: "q_tails", giver: "tails", title: "Field Telemetry",
    intro: "My sensors need live data from a real runner! Three readings, Sonic!",
    steps: [
      { desc: "Hit 320 km/h for the speed probe", check: { kind: "speed", kmh: 320 }, say: "Speed probe: CHART-BREAKING!" },
      { desc: "Grind 400m of rail for the friction log", check: { kind: "stat", stat: "railDist", amount: 400 }, say: "Friction log complete! Sparks everywhere!" },
      { desc: "Collect 40 rings for the magnet test", check: { kind: "stat", stat: "rings", amount: 40 }, say: "Magnet calibrated! You're a natural lab partner!" },
    ],
    reward: 80, done: "Data's beautiful! The Tornado thanks you. Take the grant money!",
  },
  {
    id: "q_knuckles", giver: "knuckles", title: "Guardian's Errand",
    intro: "The altar needs blessing stones from the summit. You're faster. GO.",
    steps: [
      { desc: "Reach Mt. Aurora", check: { kind: "region", region: "Mt. Aurora" }, say: "That's the mountain. Now smash some rocks loose." },
      { desc: "Smash 5 badniks polluting the slopes", check: { kind: "stat", stat: "badniks", amount: 5 }, say: "Slopes cleansed. The stones hum again." },
      { desc: "Return to Green Hill Fields", check: { kind: "region", region: "Green Hill Fields" }, say: "Good. The blessing route is complete." },
    ],
    reward: 90, done: "Hmph. Reliable AND fast. Don't let it go to your head. Payment.",
  },
  {
    id: "q_amy", giver: "amy", title: "Love Letter Relay",
    intro: "Deliver my party invitations across the coast! Romantically fast!",
    steps: [
      { desc: "Visit Sunset Coast", check: { kind: "region", region: "Sunset Coast" }, say: "First invite delivered to the pier crowd!" },
      { desc: "Do 5 tricks to 'stamp' the letters", check: { kind: "stat", stat: "tricks", amount: 5 }, say: "Stylish postage! I love it!" },
      { desc: "Collect 30 rings for party snacks", check: { kind: "stat", stat: "rings", amount: 30 }, say: "Snack budget secured, darling!" },
    ],
    reward: 85, done: "The party's ON! You're my hero-postman! Mwah!",
  },
  {
    id: "q_shadow", giver: "shadow", title: "Ultimate Standard",
    intro: "Prove your pace meets my standard. No excuses.",
    steps: [
      { desc: "Hold 350 km/h", check: { kind: "speed", kmh: 350 }, say: "Acceptable velocity." },
      { desc: "Run 2 km total", check: { kind: "stat", stat: "distance", amount: 2000 }, say: "Endurance verified." },
      { desc: "Destroy 8 badniks", check: { kind: "stat", stat: "badniks", amount: 8 }, say: "Efficient. As expected of my rival." },
    ],
    reward: 120, done: "You meet the standard. Barely. ...Well done, Sonic.",
  },
  {
    id: "q_eggman", giver: "eggman", title: "Industrial Espionage",
    intro: "Ohoho! Scout my OLD outposts. For... insurance purposes!",
    steps: [
      { desc: "Inspect the Windy Mesas", check: { kind: "region", region: "Windy Mesas" }, say: "Mesa site photographed! Excellent!" },
      { desc: "Inspect the Colossus Arena", check: { kind: "region", region: "Colossus Arena" }, say: "Arena assets confirmed! My Colossus misses me!" },
      { desc: "'Decommission' 6 obsolete badniks", check: { kind: "stat", stat: "badniks", amount: 6 }, say: "Write-offs complete! The taxman thanks you!" },
    ],
    reward: 150, done: "Espionage concluded! Here's your consultant fee. Tell NO ONE.",
  },
  {
    id: "q_rouge", giver: "rouge", title: "The Long Way Round",
    intro: "Case the island's edges for me, handsome. Discreetly~",
    steps: [
      { desc: "Sweep Crystal Lake", check: { kind: "region", region: "Crystal Lake" }, say: "Lakeside vault: located~" },
      { desc: "Run 60m on water like a pro", check: { kind: "stat", stat: "waterDist", amount: 60 }, say: "Walking on water! Show-off. I love it." },
      { desc: "Sweep the Ancient Ruins", check: { kind: "region", region: "Ancient Ruins" }, say: "Ruins mapped. The goods are as good as ours~" },
    ],
    reward: 130, done: "Perfect recon, partner. Your cut, plus a little wink~",
  },
  {
    id: "q_metal", giver: "metal", title: "Mirror Protocol",
    intro: "REPLICATE MY BENCHMARKS. PROVE THE ORIGINAL EXCEEDS THE COPY.",
    steps: [
      { desc: "Sustain 340 km/h", check: { kind: "speed", kmh: 340 }, say: "VELOCITY BENCHMARK: MATCHED." },
      { desc: "Clear 2 loop-de-loops", check: { kind: "stat", stat: "loops", amount: 2 }, say: "LOOP TOLERANCE: CONFIRMED." },
      { desc: "Grind 600m", check: { kind: "stat", stat: "railDist", amount: 600 }, say: "RAIL PROTOCOL: SUPERIOR." },
    ],
    reward: 110, done: "BENCHMARKS EXCEEDED. THE ORIGINAL... IS THE ORIGINAL.",
  },
  {
    id: "q_big", giver: "big", title: "Froggy's Picnic",
    intro: "Froggy wants a picnic tour. Can you check the nice spots?",
    steps: [
      { desc: "Visit the Whispering Forest", check: { kind: "region", region: "Whispering Forest" }, say: "Shady! Froggy approves." },
      { desc: "Visit Pinball Meadow", check: { kind: "region", region: "Pinball Meadow" }, say: "Bouncy! Maybe too bouncy for sandwiches." },
      { desc: "Gather 25 rings for picnic supplies", check: { kind: "stat", stat: "rings", amount: 25 }, say: "That's a lot of peaches!" },
    ],
    reward: 75, done: "Best picnic ever planned. You're a good friend, Sonic.",
  },
  {
    id: "q_blaze", giver: "blaze", title: "Trial of Embers",
    intro: "A royal trial: speed, discipline, and altitude.",
    steps: [
      { desc: "Reach Mt. Aurora", check: { kind: "region", region: "Mt. Aurora" }, say: "The mountain acknowledges you." },
      { desc: "Perform 4 tricks in the cold air", check: { kind: "stat", stat: "tricks", amount: 4 }, say: "Graceful, even in frost." },
      { desc: "Hold 300 km/h on the descent", check: { kind: "speed", kmh: 300 }, say: "The embers approve your flame." },
    ],
    reward: 100, done: "Trial complete. Carry the Sol flame's respect, Sonic.",
  },
  {
    id: "q_silver", giver: "silver", title: "Anchor the Timeline",
    intro: "Three anomalies are flickering! Stabilize them by BEING AWESOME at them!",
    steps: [
      { desc: "Cyloop 2 times to seal rifts", check: { kind: "stat", stat: "cyloops", amount: 2 }, say: "Rifts sealed! The timeline purrs!" },
      { desc: "Visit the Sky Spire anomaly", check: { kind: "region", region: "Windy Mesas" }, say: "Anomaly anchored to the mesas!" },
      { desc: "Free 6 flickies from badniks", check: { kind: "stat", stat: "badniks", amount: 6 }, say: "Six futures brightened!" },
    ],
    reward: 105, done: "The archives just rewrote themselves — heroically! Thank you!",
  },
  {
    id: "q_vector", giver: "vector", title: "The Perimeter Case",
    intro: "Client wants the island perimeter checked. You're my legs, I'm the brains!",
    steps: [
      { desc: "Check the Sunset Coast", check: { kind: "region", region: "Sunset Coast" }, say: "South perimeter: clear!" },
      { desc: "Check Crystal Lake", check: { kind: "region", region: "Crystal Lake" }, say: "West perimeter: suspiciously wet. Noted!" },
      { desc: "Check the Whispering Forest", check: { kind: "region", region: "Whispering Forest" }, say: "East perimeter: Espio says hi. He was there all along!" },
    ],
    reward: 95, done: "Case closed! Invoice paid in full — you earned it, partner!",
  },
  {
    id: "q_cream", giver: "cream", title: "Petals for the Garden",
    intro: "The Chao want flower petals from the windy places, please!",
    steps: [
      { desc: "Visit Pinball Meadow's flowers", check: { kind: "region", region: "Pinball Meadow" }, say: "Pink petals! The Chao will love these!" },
      { desc: "Collect 20 rings to buy seeds", check: { kind: "stat", stat: "rings", amount: 20 }, say: "Seed money! Thank you, Mr. Sonic!" },
      { desc: "Return to Emerald Plaza", check: { kind: "region", region: "Emerald Plaza" }, say: "The garden is blooming already!" },
    ],
    reward: 70, done: "Cheese and every Chao say thank you! Here, from all of us!",
  },
];

export const questById = (id: string) => QUESTS.find((q) => q.id === id);
