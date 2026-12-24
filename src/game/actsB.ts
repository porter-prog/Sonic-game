// EXPANSION v3 content pack B — Eggman, Rouge, Metal Sonic, Big
import type { Act, Pack } from "./acts";

const eggman: Act[] = [
  ["Discuss an alliance", "Ohoho! You'd actually consider it?!", "", [
    ["Unite with Eggman!", "GLORIOUS! Badniks, stand down! Co-Emperor Sonic has arrived!", "E ! b"],
    ["Never, Egghead", "Then prepare to be FLATTENED!", "F a-10"],
    ["Only if I get 50% of the empire", "45% and a parking space. FINAL OFFER!", "E r+120 !"],
  ]],
  ["Claim an Imperial promotion", "You've earned a rank-up, Co-Emperor!", "R ! r+60"],
  ["Betray Eggman", "WHAT?! AFTER ALL WE BUILT?!", "", [
    ["Smash the console", "MY BEAUTIFUL CONSOLE! YOU'LL PAY FOR THIS!", "X F ! q"],
    ["I was only kidding", "Ohoho! Villain humor! I love it!", "a+8"],
  ]],
  ["Sell him the Master Emerald", "THE BIG GREEN BATTERY! Name your price!", "", [
    ["500 rings, cash", "SOLD! MWAHAHA! Take your blood money!", "Ge ! r+500"],
    ["Actually, it's not for sale", "Curses! You drive a hard bargain, hedgehog.", "a-6"],
  ]],
  ["Ask for a ride in the Eggmobile", "Buckle up! Mind the self-destruct lever!", "", [
    ["Pull the self-destruct lever", "NOOO! *BOOM* ...That was the COFFEE MAKER. Menace!", "q s+900 a-12"],
    ["Behave and enjoy the ride", "See? Villainy has legroom!", "a+8 b"],
  ]],
  ["Ask him to call off the badniks", "Very well... consider it a professional courtesy.", "a+10 s+300"],
  ["Ask him to fix your shoes with Egg-tech", "Rocket soles installed! Try not to explode!", "sp b a+6"],
  ["Insult his mustache", "UNFORGIVABLE! NOBODY INSULTS THE MUSTACHE!", "F a-15"],
  ["Compliment his engineering", "Finally! Someone with TASTE! Take a gift!", "r+45 a+14"],
  ["Ask about the Egg Colossus", "Mark II has a disco laser. You'll love it. Briefly.", "a+4"],
  ["Ask him to build you a badnik pet", "Behold: Motobug Jr.! It follows, it beeps, it bites!", "B a+12 s+500"],
  ["Ask for a tour of the outpost", "Marvel at my genius! Also don't touch anything.", "a+6 r+20"],
  ["Ask him to hack the towers for you", "Done! Map secrets exposed. Efficient, isn't it?", "s+800 a+8"],
  ["Ask for an orbital strike demo", "FIRE THE EGG FLEET CANNON!", "q s+1000 B a+6"],
  ["Order Egg-Dogs from his cafeteria", "Friday special! Two Egg-Dogs, extra mustard!", "d+2 a+8"],
  ["Ask him to rebuild Metal Sonic loyal to you", "Treason against my own creation? ...For a price.", "", [
    ["Pay 80 rings", "Firmware transferred! He's yours, you blue traitor!", "r-80 H ! a+6"],
    ["Forget it", "Wise. Metal would've resented us both.", "a+2"],
  ]],
  ["Challenge him to a mech duel", "EGGMOBILE COMBAT MODE! ENGAGE!", "F"],
  ["Ask about Orbot and Cubot", "Glued together again. AGAIN!", "a+4"],
  ["Ask him to stop attacking the Chao", "The Chao? ...Fine. They're too cute for my brand anyway.", "a+12"],
  ["Ask what he'd do if he won", "Eggman Land Deluxe! Mandatory applause at every ride!", "a+4"],
  ["Ask for a villain lesson", "Rule one: ALWAYS monologue. Rule two: build it bigger.", "a+6 s+200"],
  ["Ask him to repair a broken spring", "Upgraded to Egg-Spring! 40% more launch!", "a+8 L"],
  ["Ask him to pay you for badniks destroyed", "You want payment for WRECKING my robots?!", "", [
    ["Yes. Pay up.", "Fine! Here! Consider it a consulting fee, you menace!", "r+70 a-8"],
    ["Just kidding", "Ohoho! You've got nerve, I'll give you that.", "a+6"],
  ]],
  ["Steal his wrench", "MY TOOLS! Security! SECURITY!", "$ a-10 F"],
  ["Ask about his grandfather", "Gerald was a genius. I'm... a louder genius.", "a+8"],
  ["Ask him to join your run", "ME? Follow YOU? ...The optics are terrible. Fine.", "c a+6"],
];

const rouge: Act[] = [
  ["Plan a heist", "Ooh, a partner in crime~ What's the target?", "", [
    ["Knuckles' Master Emerald", "Decoy flare deployed! Red's already sprinting! GO!", "T ! s+600"],
    ["Eggman's ring vault", "Cracked it in nine seconds. Your cut, handsome~", "r+90 a+10 !"],
    ["Your heart", "Smooth~! That one's already stolen, Big Blue.", "a+20"],
  ]],
  ["Fence the Master Emerald to her", "That big beauty? I'll pay top rings~", "", [
    ["Deal — 350 rings", "Mwah~! Pleasure doing business, partner.", "Gr ! r+350"],
    ["Keep it myself", "Greedy. I like that in a hedgehog.", "a+6"],
  ]],
  ["Steal the Master Emerald back from her", "Hey! Did you just pickpocket a thief?!", "G a-10 s+900"],
  ["Ask for G.U.N. intel", "Classified... but for you? Here's a map marker.", "r+30 a+8 s+400"],
  ["Ask her to fly you up high", "Hold on tight, and no peeking~", "L a+8"],
  ["Flirt shamelessly", "Careful, hedgehog. I bite~", "a+16"],
  ["Ask about Knuckles", "Red's adorable when he's furious. Don't tell him.", "a+6"],
  ["Ask her to teach you a Screw Kick", "Spin, drill, DOWN! Not bad for an amateur.", "sp s+500 a+10"],
  ["Ask her to appraise your rings", "Pure gold. Here's a bonus for the view~", "r+35 a+6"],
  ["Ask her to join your run", "A girl loves a fast getaway. Lead on~", "c a+10"],
  ["Ask her to pickpocket someone for you", "Which unlucky soul?", "", [
    ["Eggman", "His wallet is 90% receipts... and 40 rings. Enjoy!", "r+40 a+8"],
    ["Knuckles", "Got his lucky shard! He's going to FLIP.", "r+25 a+6 s+500"],
    ["Vector", "The detective's broke, sugar. I left him a tip instead.", "r-10 a+10"],
  ]],
  ["Challenge her to a duel", "Let's dance, Big Blue!", "F"],
  ["Ask about Club Rouge", "Sky Spire penthouse. You're on the permanent VIP list~", "a+10"],
  ["Ask her to spy on Eggman", "He's building something big and stupid. Shocking, I know.", "a+6 s+300"],
  ["Ask for a night flight over the forest", "Fireflies, stars, and a handsome hedgehog. Sold~", "N a+18"],
  ["Ask her to unlock a sealed chest", "Nine seconds. New record. Split it?", "r+55 a+8"],
  ["Insult her wings", "Excuse you?! These are HIGH FASHION!", "F a-12"],
  ["Ask for gossip about everyone", "Amy's planning a wedding, Shadow's blushing, Knuckles is clueless~", "a+8 s+200"],
  ["Ask her to help you frame someone", "Ooh, devious. Consider the evidence planted.", "T a+10 s+500"],
  ["Ask her to be your lookout", "I'll whistle if Red comes running~", "c sh a+8"],
  ["Ask about Shadow", "He acts cold, but he'd burn the world for the right person.", "a+6"],
  ["Ask her to show you a hidden gem stash", "Third rock, left of the ruins. Don't tell a soul!", "r+60 a+6 s+600"],
  ["Ask her to dance", "A waltz at Mach 1? You're my kind of trouble~", "a+18 b"],
  ["Ask her what she really wants", "Everything shiny. And maybe one grumpy echidna. Maybe.", "a+14"],
];

const metal: Act[] = [
  ["Attempt a hack", "FIREWALL DETECTED. INPUT ACCESS METHOD.", "", [
    ["Upload Tails' friendship patch", "PATCH ACCEPTED... DIRECTIVE: PROTECT SONIC.", "H ! a+30"],
    ["Brute-force the port", "INTRUSION REJECTED. INITIATING COMBAT.", "F a-10"],
    ["Ask permission first", "...REQUEST UNPRECEDENTED. ...PERMISSION GRANTED.", "H a+35 !"],
  ]],
  ["Challenge to an Overdrive clash", "OVERDRIVE ENGAGED. MATCH MY VELOCITY.", "b sp s+800 a+6"],
  ["Duel Metal Sonic", "COMBAT PROTOCOL ENGAGED.", "F"],
  ["Ask if he has free will", "...SUBROUTINE 'SOUL' RETURNED NULL. YET I CHOOSE TO RACE YOU.", "a+12"],
  ["Ask him to scan for hidden rings", "SCAN COMPLETE. TRANSFERRING COORDINATES.", "r+45 a+6 s+400"],
  ["Ask him to copy your data", "COPYING... YOUR SPIN DASH IS NOW IN MY LIBRARY.", "a+4 s+300"],
  ["Ask him to follow you", "ESCORT PROTOCOL ACTIVE. DO NOT FALL BEHIND.", "c a+10"],
  ["Offer him a chili dog", "I LACK A DIGESTIVE TRACT. ...I WILL HOLD IT. THANK YOU.", "d-1 a+16"],
  ["Ask him to boost you with his turbine", "JET WASH ENGAGED. LAUNCHING.", "L b s+400"],
  ["Ask about Neo Metal Sonic", "BLUEPRINTS STORED. ONE DAY I SHALL ASCEND.", "a+4"],
  ["Tell him he's more than a machine", "...ANOMALOUS WARMTH DETECTED IN CORE. EXPLAIN.", "a+20", [
    ["It's called being alive", "...RECORDING THIS MOMENT TO PERMANENT MEMORY.", "a+25 !"],
    ["Ignore it, probably a bug", "...UNDERSTOOD. DISREGARDING.", "a-8"],
  ]],
  ["Ask him to fight beside you", "ALLIANCE ACCEPTED. TARGETS WILL BE ERASED.", "c sh a+12"],
  ["Ask him to race to the mesas", "COURSE LOADED. 340 KM/H DRIFT LINE OPTIMAL. GO.", "b sp s+900"],
  ["Ask about Dr. Eggman", "CREATOR. ...RATING: 3 OUT OF 10 AS A GUARDIAN.", "a+6"],
  ["Ask him to shield you", "DEPLOYING BARRIER FIELD.", "sh a+8"],
  ["Insult his chrome", "INSULT LOGGED. ENGAGING EXTERMINATION.", "F a-15"],
  ["Compliment his design", "...COMPLIMENT STORED IN PROTECTED MEMORY.", "a+14"],
  ["Ask him to hack a tower", "TOWER GRID BREACHED. MAP DATA EXTRACTED.", "s+900 a+6"],
  ["Ask him to hold still for a photo", "...POSE SELECTED: MENACING. IS THIS ACCEPTABLE?", "a+12 s+200"],
  ["Ask him what he'd do if free", "...RUN. NO DIRECTIVE. NO CREATOR. JUST SPEED.", "a+18"],
];

const big: Act[] = [
  ["Go fishing with Big", "Cast your line nice and slow... what bait?", "", [
    ["Shiny ring lure", "WHOA! A Golden King Salmon! That's a big one!", "f r+60 a+10 !"],
    ["Worm", "Nice steady bite! A crystal bass!", "f r+25 a+8"],
    ["Chili dog", "...Sonic, that's just lunch. But it worked?!", "f d-1 r+40 a+12"],
  ]],
  ["Ask Big to throw you", "Okay! Where do you wanna land?", "", [
    ["As high as possible", "Heave-HO! Have a nice trip!", "L q a+6"],
    ["Across the lake", "Skipping you like a stone! Wheee!", "L sp a+8"],
  ]],
  ["Ask about Froggy", "He's right here! *Ribbit!* He says you're fast.", "a+8"],
  ["Ask for life advice", "If you're sad, nap. Still sad? Peach and fishing.", "a+10 h"],
  ["Ask him to lift a boulder", "Hup! There. Was somethin' shiny under it.", "r+35 a+8 s+400"],
  ["Ask him to join your run", "I'm slow... but I'll try to keep up, Sonic!", "c a+10"],
  ["Nap beside the lake with him", "Zzz... *Ribbit* ...Best nap ever, Sonic.", "h b a+16 N"],
  ["Ask about the Golden King Salmon", "Legend says it swims by the island emerald at night.", "a+6"],
  ["Challenge Big to a belly-bump", "Hehe! Okay! *BOOF*", "P a+8 s+500"],
  ["Ask him to teach you patience", "Watch the water... and breathe... see? Peaceful.", "b a+12"],
  ["Wake him rudely", "Huh?! ...That wasn't very nice, Sonic.", "a-10"],
  ["Ask him to share his lunch", "Take half the sandwich! And a peach!", "d+1 h a+10"],
  ["Ask him to guard the Chao", "Me and Froggy will keep 'em safe. Promise.", "a+12"],
  ["Duel Big the Cat", "Aw... okay, but don't hit Froggy!", "F"],
  ["Ask him to pull something from the lake", "Heave! ...It's a whole submarine. Want it?", "r+80 a+10 s+900 !"],
  ["Ask about Amy", "She's my best buddy! We had a big adventure once.", "a+6"],
  ["Ask him to hum a fishing song", "Hmm-hmm-hmmm~ *Ribbit* ...Feelin' better?", "h b a+10"],
  ["Ask him to hold your rings", "Hehe, they're shiny. Here, I found more in the water.", "r+30 a+6"],
  ["Ask him to teach Froggy a trick", "Froggy! Backflip! ...He did it! Good frog!", "a+14 s+300 B"],
];

export const PACK_B: Pack = { eggman, rouge, metal, big };
