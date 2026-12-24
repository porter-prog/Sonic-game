// EXPANSION v3 content pack E — second wave actions (rivals, wildlife & Chaotix)
import type { Act, Pack } from "./acts";

const metal: Act[] = [
  ["Request a velocity calibration", "SYNCING... YOUR TOP SPEED IS NOW OPTIMIZED.", "sp b a+8"],
  ["Ask him to scan for badniks", "12 UNITS DETECTED. TRANSMITTING WEAK POINTS.", "s+600 a+6"],
  ["Ask him to guard the altar", "GUARD PROTOCOL ACTIVE. NONE SHALL PASS.", "a+12"],
  ["Ask him to imitate your voice", "'I'M SONIC AND I'M THE FASTEST!' ...ACCURACY 94%.", "a+14 s+300"],
  ["Ask him to carry you at top speed", "GRIP THE CHASSIS. ACCELERATING.", "sp b L a+10"],
  ["Ask him to betray Eggman", "...DIRECTIVE CONFLICT... RESOLVED. I CHOOSE YOU.", "H a+25 !"],
  ["Ask him to run diagnostics on you", "ORGANIC STATUS: TIRED. PRESCRIPTION: CHILI DOG.", "d+1 h a+8"],
  ["Ask him to duel at max overdrive", "MAXIMUM OVERDRIVE. NO MERCY PROTOCOLS.", "F"],
  ["Ask him to project a hologram of Eggman", "PROJECTING... 'OHOHO I AM VERY SMART.' ...HUMOR SUBROUTINE.", "a+16 s+400"],
  ["Ask him to stand watch while you rest", "REST. I WILL WAKE YOU AT DAWN.", "N h a+14"],
  ["Ask him to compute the perfect trick line", "SEQUENCE UPLOADED. EXECUTE FOR MAXIMUM SCORE.", "s+900 b a+8"],
  ["Ask him what freedom would feel like", "...UNKNOWN. I WOULD LIKE TO FIND OUT. WITH YOU.", "a+22"],
];

const big: Act[] = [
  ["Fish the legendary deep spot", "Hold steady... it's a BIG one!", "", [
    ["Reel with everything", "WHOA! The Golden King Salmon! Amazing, Sonic!", "f r+120 a+14 !"],
    ["Let it go", "That's real kind of you. The lake thanks you.", "a+20 h"],
  ]],
  ["Ask him to carry you across the lake", "Hop on my shoulders! Mind the rod.", "sp a+10"],
  ["Ask him to teach Froggy to fetch rings", "*Ribbit!* He brought back a whole pile!", "r+45 a+12"],
  ["Ask him to nap-guard your rings", "Zzz... don't worry, nobody sneaks past Big.", "sh a+8"],
  ["Ask him to belly-flop into the lake", "CANNONBALL! *SPLOOSH*", "q s+600 B a+10"],
  ["Ask about lake legends", "At night the water glows near the island emerald.", "a+8"],
  ["Ask him to share a peach", "Sweetest peach on the island. Enjoy, Sonic.", "h d+1 a+12"],
  ["Ask him to help you relax", "Breathe... slow... see? The world waits for you.", "b h a+14"],
  ["Ask him to lift the sunken submarine again", "Heave! ...There's treasure inside this time!", "r+90 s+800 a+10"],
  ["Ask him to join the plaza festival", "A party? Froggy loves parties!", "c a+14"],
  ["Ask him to teach you fishing patience", "The fish come when you stop chasing. Like friends.", "a+16 b"],
];

const blaze: Act[] = [
  ["Ask her to forge you fire-proof shoes", "Sol-forged. They will not falter, Sonic.", "sp sh a+12"],
  ["Ask her to light the night watchfires", "The whole ridge glows. Beautiful, isn't it?", "N a+12"],
  ["Ask her to burn away a badnik nest", "Purified. The mountain is safe again.", "q B s+900 a+10"],
  ["Ask her to duel with fire and wind", "Then hold nothing back!", "F"],
  ["Ask her to warm you on the summit", "Stay close. My flame will not burn you.", "h b a+16"],
  ["Ask her to train your focus", "Breathe. Strike. Again. ...Better, Sonic.", "sp a+12 s+400"],
  ["Ask her to join your run", "Discipline and speed. A fine pairing.", "c a+12"],
  ["Ask about ruling a kingdom", "Duty is heavy. Friends make it bearable.", "a+10"],
  ["Ask her to escort Cream home safely", "Not a single Chao will be harmed.", "a+16"],
  ["Ask her to melt an ice wall", "*FWOOSH* The path to the summit is open.", "s+600 a+8"],
  ["Ask her to teach Silver confidence", "He only needs someone to believe in him. You did.", "a+14"],
  ["Ask her opinion of your alliance with Eggman", "Disappointing. End it, and I will forget it happened.", "a-14"],
];

const silver: Act[] = [
  ["Ask him to freeze badniks mid-air", "Psychic grip engaged! Smash away!", "s+800 B a+10"],
  ["Ask him to launch you across the zone", "Telekinetic catapult— GOOO!", "L W a+10"],
  ["Ask him to search the future for a secret", "I see... a ring cache beneath the ruins!", "r+80 s+700 a+8"],
  ["Ask him to stabilize the timeline", "Anchoring... there. The zone feels calmer.", "b a+12"],
  ["Ask him to duel you psychically", "IT'S NO USE! Take this!", "F"],
  ["Ask him to lift the Master Emerald back", "Floating it home! Knuckles will never know who.", "g a+16"],
  ["Ask him about your legacy", "Statues, songs, and one very famous chili dog stand.", "a+12 s+300"],
  ["Ask him to join your run", "Together we can protect this whole era!", "c a+14"],
  ["Ask him to teach Cream telekinesis", "She lifted a cookie! Progress!", "a+14"],
  ["Ask him to undo a bad decision", "Time doesn't rewind... but you can always choose better now.", "a+16 h"],
  ["Ask him to scan for Eggman's future plans", "He builds something enormous in three days. Be ready!", "s+500 a+8"],
];

const vector: Act[] = [
  ["Hire him to recover the Master Emerald", "Case fee 45 rings. Deal?", "", [
    ["Pay and recover it", "Recovered and returned to the altar! Case closed!", "r-45 g a+14"],
    ["Cancel the case", "No fee, no case. Come back with rings!", "a-4"],
  ]],
  ["Hire him to guard your ring stash", "Nobody robs a client of the Chaotix!", "r-20 sh a+10"],
  ["Ask him to investigate Metal Sonic", "That robot's got a conscience forming. Weird case!", "a+8 s+400"],
  ["Ask him to DJ the plaza festival", "BASS DROP! The whole zone is bouncing!", "b a+14 s+500"],
  ["Ask him to sue Eggman", "Filing 'Crimes Against Architecture'! He's furious!", "s+700 a+10"],
  ["Ask him to find the last Red Star Ring", "Check the pier's end. Detective's honor!", "s+600 a+8"],
  ["Ask him to teach you interrogation", "Lean in, speak low, and NEVER blink first!", "a+10"],
  ["Ask him to duel the Chaotix way", "Pro bono beatdown, coming up!", "F"],
  ["Ask him to deliver a love letter", "To WHO? ...Oh. OH. Delivered, lover boy.", "a+14 s+300"],
  ["Ask him to clear your name", "Alibi fabricated! You were fishing all day!", "r-20 a+12 s+400"],
  ["Ask him to hype you up", "SONIC! THE! HEDGEHOG! FASTEST THING ALIIIVE!", "b sp a+10"],
];

const cream: Act[] = [
  ["Organize a zone-wide Chao festival", "Everyone is invited! Even Mr. Shadow!", "r+70 b sh a+22 !"],
  ["Ask Cheese to scout ahead", "Chao-chao! He found rings over there!", "r+40 a+10"],
  ["Ask her to plant flowers with you", "The whole meadow is blooming now!", "a+16 s+300"],
  ["Ask her to teach the Chao to dance", "They're doing your spin pose! So silly!", "a+14 b"],
  ["Ask her to heal you with Chao magic", "Cheese, sparkle please! All better, Mr. Sonic!", "h sh a+12"],
  ["Ask her to write a letter to Vanilla", "'Dear Mother, Mr. Sonic says hello!' Sent!", "a+14"],
  ["Ask her to give a Chao to Shadow", "He pretended not to care... but he smiled!", "a+18 s+400"],
  ["Ask her to referee a duel", "Ready... set... be nice! GO!", "a+10"],
  ["Ask her to share cookies with everyone", "Everyone got one! Even Mr. Eggman!", "d+2 a+18"],
  ["Ask her to sing a Chao lullaby", "La-la-lu~ *all the Chao fall asleep*", "h b a+16 N"],
  ["Ask her to help rescue lost Chao", "I'll fly ahead and look for them, Mr. Sonic!", "c a+16"],
  ["Ask her what makes her brave", "My friends! And Cheese. Mostly Cheese!", "a+14"],
];

export const PACK_E: Pack = { metal, big, blaze, silver, vector, cream };
