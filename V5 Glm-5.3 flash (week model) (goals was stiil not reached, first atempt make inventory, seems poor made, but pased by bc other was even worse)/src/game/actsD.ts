// EXPANSION v3 content pack D — second wave actions (heroes & villains)
import type { Act, Pack } from "./acts";

const tails: Act[] = [
  ["Ask for a ring-doubler chip", "Installed! Next rings you grab count double!", "r+50 a+5"],
  ["Ask him to deploy a repair drone", "Drone out! It patched your shoes mid-run!", "sp sh a+6"],
  ["Ask him to analyze the Master Emerald", "Energy off the charts! Careful holding that thing.", "a+5 s+300"],
  ["Ask him to jam Eggman's radio", "Static everywhere! His badniks are confused!", "s+700 B a+8"],
  ["Ask for a spare Chaos Drive", "Here! Instant boost cell.", "b a+6"],
  ["Ask him to calculate the fastest route", "Take the east road, cut at the loop. Trust me!", "sp a+5 s+200"],
  ["Ask him to build a decoy Sonic", "Decoy deployed! The badniks are attacking a cardboard you!", "s+800 B a+10"],
  ["Ask to co-pilot the Tornado", "Hold the stick! ...okay maybe don't barrel roll!", "L a+10"],
  ["Ask him to record your trick run", "Uploaded to the Miles Electric highlight reel!", "s+600 a+8"],
  ["Ask about his fear of thunder", "...It's not a FEAR. It's a healthy respect. Stay close?", "a+16"],
  ["Ask him to upgrade your Cyloop", "Wider radius! Your loops pull in more rings now!", "a+10 r+30"],
  ["Ask him to stash your rings safely", "Vaulted! You'll keep them even if you crash.", "sh a+6"],
  ["Ask him to fix Cream's broken swing", "Fixed and reinforced! She'll be so happy!", "a+12 s+300"],
  ["Ask him to mediate with Knuckles", "I'll tell him it was a misunderstanding... again.", "a+8"],
  ["Ask for a Chaos Emerald tracker ping", "Ping! The nearest emerald is marked on your map!", "s+500 a+6"],
  ["Ask him to build an ejector seat", "Press it and you'll go FLYING. Ready?", "", [
    ["Press the button", "WHEEE— I mean, telemetry nominal!", "L q s+400"],
    ["Save it for later", "Good idea. It only works once per install.", "a+3"],
  ]],
  ["Ask if he wants to lead for once", "M-me? Lead? ...Okay! Follow me, Sonic!", "c a+18"],
];

const knuckles: Act[] = [
  ["Ask him to smash a path through the mesa", "HRAAGH! There's your tunnel. Don't mention it.", "s+600 sp a+6"],
  ["Ask to borrow his radar sense", "Focus on the hum... feel that? Shard, that way.", "r+35 a+6"],
  ["Bet him 30 rings you can beat him up the cliff", "You're ON, hedgehog!", "", [
    ["Win the bet", "GRR! Take your winnings and your smug grin!", "r+60 a-4 s+700"],
    ["Throw the race", "HA! Easiest 30 rings I ever made!", "r-30 a+16"],
  ]],
  ["Ask him to guard the Chao Garden tonight", "Chao duty? ...They're kind of cute. Fine.", "a+12 N"],
  ["Ask him to teach you the Thunder Arrow", "Punch DOWN, not forward! Feel that shockwave!", "q s+500 a+10"],
  ["Ask him to lift the altar stone", "Underneath is... a very old sandwich. And rings.", "r+45 a+8 s+300"],
  ["Tell him Eggman tricked him again", "AGAIN?! ...Which way did he go?!", "T a-6 s+400"],
  ["Ask him about loneliness", "...Sometimes I talk to the totems. Don't tell anyone.", "a+18"],
  ["Invite him to the plaza festival", "A party? I can't leave the alt— ...one hour. ONE.", "c a+14"],
  ["Ask him to punch a badnik swarm", "STAND BACK! *BOOM* Cleared!", "s+900 B a+8 q"],
  ["Dare him to eat the world's spiciest grape", "GHHK—! WATER! WHERE'S THE LAKE?!", "s+600 a-4 d+1"],
  ["Ask him to spar without powers", "Just fists and heart. Ready?", "F"],
  ["Ask him to forgive the emerald theft", "...Return it and we're square. Deal?", "g a+22"],
  ["Ask him to teach Cream to punch", "She hit the pad harder than Vector. Terrifying.", "a+12 s+300"],
  ["Ask him what he'd wish for", "One night of real sleep. That's it. That's the wish.", "a+16"],
];

const amy: Act[] = [
  ["Ask her to hammer you into the sky", "Hold on to your quills, darling!", "L q s+700 a+8"],
  ["Ask her to be your wedding planner (again)", "I have SEVENTEEN binders ready!", "a+14"],
  ["Ask for relationship advice about Shadow", "You want MY advice about HIM?! ...Ugh. Be honest with him.", "a+10 s+200"],
  ["Ask her to guard the pier", "Nothing gets past the Pink Typhoon!", "a+10 sh"],
  ["Buy a seaside ice cream (10 rings)", "One strawberry swirl! Brain freeze is free!", "r-10 h a+12"],
  ["Ask her to teach Cream hammer safety", "Rule one: never swing near friends!", "a+10"],
  ["Ask her to sing on the coast", "La la la~ Did you like it? Be honest!", "", [
    ["It was beautiful", "Sonic! You're going to make me cry happy tears!", "a+22 b"],
    ["...Keep practicing", "HMPH! Critics get the hammer!", "P a-10"],
  ]],
  ["Ask her to chase you for fun", "A chase?! FINALLY! Here I come!", "c sp a+16"],
  ["Ask her to stop chasing you", "...Fine. But I'm still your biggest fan.", "a-12"],
  ["Give her a flower crown", "It matches my dress! You have great taste!", "a+20"],
  ["Ask about her hammer's origin", "It appeared from my heart's determination. Really!", "a+8"],
  ["Ask her to babysit the Chao", "Nap time, story time, and hammer-safety time!", "a+12"],
  ["Ask her to help you prank Knuckles", "Devious! I'll distract him with cake!", "T a+12 s+500"],
  ["Ask her to be your tag-team partner", "Sonic and Amy, unstoppable duo!", "c sh a+16"],
  ["Renew your vows", "Again?! YES! I'll take any excuse!", "M a+25 !"],
];

const shadow: Act[] = [
  ["Ask him to teach Chaos Blast", "Channel rage, release. Stand back— CHAOS BLAST!", "q s+1100 B a+10"],
  ["Ask him to warp you to the summit", "CHAOS CONTROL. ...Enjoy the altitude.", "W Z a+8"],
  ["Ask him to stand guard over the Chao", "Nothing will harm them. On my life.", "a+14"],
  ["Ask him to run a silent night patrol", "The stars, the wind, no words. Acceptable.", "N a+18 b"],
  ["Ask if he considers you a rival or partner", "...Both. And I'd never admit that twice.", "a+20"],
  ["Ask him to lend you his inhibitor ring", "Wear it. It will slow you. ...But it is mine.", "a+16 s+400"],
  ["Ask him to end the Eggman alliance for you", "Consider the Doctor warned. Personally.", "X a+12"],
  ["Ask for a Chaos-powered launch", "CHAOS CONTROL— go!", "L Z s+600"],
  ["Ask him to shield you in battle", "Stay behind me. Nothing gets through.", "sh c a+12"],
  ["Ask him about hope", "Maria believed in it. ...So, apparently, do I.", "a+18"],
  ["Tease him about the flower crown Cream made", "...She insisted. Say one more word and I warp you into the lake.", "a-6 s+300"],
  ["Ask him to race Metal Sonic with you", "A machine against two Ultimate Lifeforms? Pitiful.", "b sp s+900 a+10"],
  ["Ask to hold hands in public", "...People are watching. ...Fine. Don't let go.", "a+24 b"],
  ["Ask him to break the Eggman empire with you", "Then let's tear the Doctor's throne apart.", "X q a+14"],
];

const eggman: Act[] = [
  ["Ask him to build an amusement ride", "The Egg-Coaster! Hop on and scream!", "L s+700 a+10"],
  ["Ask him to badnik-proof your route", "Route cleared! For today. ONLY today.", "s+600 a+8"],
  ["Ask him to upgrade your boost", "Egg-Turbo installed! Try not to melt your shoes!", "b sp a+8"],
  ["Ask about his retirement plan", "Retire?! I'll be conquering from a rocking chair!", "a+6"],
  ["Demand tribute as Co-Emperor", "Fine, FINE! Take the imperial treasury stipend!", "r+100 a-6 s+500"],
  ["Ask him to bomb a badnik nest", "FIRE! Ohohoho! Delightful!", "q B s+900 a+6"],
  ["Ask him to name a zone after you", "'Sonic Boulevard'? ...Ugh. Approved.", "a+14 s+400"],
  ["Ask him to repair the broken bridge", "Egg-engineering! It'll hold. Probably.", "a+10 s+300"],
  ["Suggest firing Metal Sonic", "Fire my masterpiece?! ...He HAS been moody lately.", "a+6"],
  ["Ask him to duel you in the arena", "THE COLOSSUS AWAITS! ...Well, its smaller cousin.", "F"],
  ["Ask him to teach you villain monologuing", "Stand tall! Laugh from the DIAPHRAGM! Ohohoho!", "a+12 s+300"],
  ["Ask him to give the Chao amnesty", "The Chao? ...Fine, they're bad for PR anyway.", "a+14"],
  ["Ask him for a badnik bodyguard", "Motobug Deluxe, at your service!", "sh c a+10"],
  ["Ask him to shut down the empire", "Shut it DOWN?! ...You drive a hard bargain, hedgehog.", "X a+8"],
];

const rouge: Act[] = [
  ["Ask her to case the Sky Spire", "Three guards, one vent, zero problem~", "s+500 a+8"],
  ["Ask her to crack Eggman's vault", "Nine seconds flat. Your cut, darling~", "r+95 a+10"],
  ["Ask her to teach you lockpicking", "Feel the pins... there! You're a natural thief~", "a+12 s+400"],
  ["Ask her to distract Knuckles", "Watch this. *wink* ...He's completely frozen. Go!", "T a+10 s+600"],
  ["Ask her for a night flight", "Stars, wind, and scandal~ Let's go.", "N a+16"],
  ["Ask her to sell you a gem (40 rings)", "Genuine, mostly. Enjoy the sparkle!", "r-40 sh a+10"],
  ["Ask her to tail Shadow for you", "He's brooding on a cliff. Shocking, I know.", "a+8 s+300"],
  ["Ask her to appraise the Master Emerald", "Priceless. Which means I want it twice as badly~", "a+8"],
  ["Ask her to be your getaway driver", "Buckle up, handsome. Nobody catches us~", "c sp a+12"],
  ["Ask her to split her treasure stash", "Half? ...For you? Fine. Just this once~", "r+120 a+14 !"],
  ["Ask her to prank Vector", "I replaced his case files with love letters~", "s+500 a+10"],
  ["Ask her to help the Chao Garden", "Me? Charity? ...Don't tell anyone. Here's a donation.", "r-20 a+18"],
  ["Challenge her to a treasure hunt", "First to find the buried stash wins!", "r+70 s+700 a+10"],
];

export const PACK_D: Pack = { tails, knuckles, amy, shadow, eggman, rouge };
