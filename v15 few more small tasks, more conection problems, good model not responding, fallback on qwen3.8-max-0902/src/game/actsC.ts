// EXPANSION v3 content pack C — Blaze, Silver, Vector, Cream
import type { Act, Pack } from "./acts";

const blaze: Act[] = [
  ["Ask for the Sol Flame blessing", "Kneel— or stand, you never kneel. Very well.", "", [
    ["Accept the full blessing", "Sol fire courses through you! Go, Sonic!", "b sp sh a+12 !"],
    ["Just a spark", "Restrained. Wise. Take this warmth.", "b a+6"],
  ]],
  ["Race up Mt. Aurora", "Wind against fire. Begin!", "", [
    ["Take the rail line", "Clever route... and you still nearly lost.", "b s+800 a+8"],
    ["Straight up the cliff", "Reckless! Magnificent! You win, Sonic.", "sp s+1000 a+12"],
  ]],
  ["Ask her to light your path at night", "My flame will guide you until dawn.", "N sh a+10"],
  ["Ask about the Sol Emeralds", "They are my burden and my birthright. Like your Chaos gems.", "a+6"],
  ["Ask her to burn an obstacle away", "Stand back. *FWOOSH* The path is clear.", "s+500 a+8 q"],
  ["Duel the Sol Princess", "Then face the royal flames!", "F"],
  ["Ask her to join your run", "Someone must keep you disciplined. I accept.", "c a+10"],
  ["Tease her about being a cat", "I am NOT a housecat! ...Do not call me kitty.", "a-10", [
    ["Call her kitty anyway", "THAT IS IT! *FLAME BURST*", "F P a-15"],
    ["Apologize sincerely", "...Accepted. You are forgiving company, Sonic.", "a+12"],
  ]],
  ["Ask about Silver", "Earnest, brave, and far too anxious. He needs friends.", "a+6"],
  ["Ask her to teach you fire control", "Focus your temper. Anger burns your own footing.", "a+10 b"],
  ["Offer her tea", "...Chamomile? You remembered. Thank you, Sonic.", "a+18 h"],
  ["Ask her to guard the summit", "The peak is safe under my flame.", "a+8"],
  ["Ask her to melt the snow for a shortcut", "A path of steam, just for you.", "sp s+400 a+6"],
  ["Ask if she misses her dimension", "Sometimes. But this world has... warmth of its own.", "a+14"],
  ["Ask her to spar gently", "A controlled bout. Mind the flames.", "sp s+600 a+10"],
  ["Ask her to bless your shoes", "Sol-forged soles. They will not falter.", "sp a+12"],
  ["Ask about Amy's wedding obsession", "She asked my opinion on veils. Three times. Today.", "a+6"],
];

const silver: Act[] = [
  ["Ask to read the future", "Concentrating... your choices ripple loudly, Sonic!", "a+6 s+200"],
  ["Ask for a psychokinetic boost", "Holding you in a telekinetic slipstream— GO!", "sp b a+8"],
  ["Ask him to lift you into the sky", "Up you go! Don't wiggle, it breaks my focus!", "L a+8"],
  ["Ask about his ruined future", "Fire everywhere. But every good thing you do here dims it.", "a+10"],
  ["Ask him to move a boulder", "It's no use— wait, yes it is! *THROW*", "s+500 r+25 a+8"],
  ["Duel Silver", "IT'S NO USE! Take this!", "F"],
  ["Ask him to slow down time with you", "Combining Chaos and psychic fields... incredible!", "Z b a+12"],
  ["Ask him to join your run", "Yes! I'll guard the timeline AND your back!", "c a+12"],
  ["Ask about Blaze", "She keeps me grounded. I'd be lost without her.", "a+8"],
  ["Tell him the future is safe with him", "Sonic... nobody's ever said that to me. Thank you.", "a+22"],
  ["Ask him to predict your next 10 seconds", "You'll boost, trip on a bumper, and laugh. ...Called it!", "b s+300 a+6"],
  ["Ask him to find a lost item", "Psychic sweep... found a ring cache underground!", "r+50 a+8 s+600"],
  ["Ask if he's met future Sonic", "A statue, mostly. You're way shorter in person!", "a+8"],
  ["Prank him about a time paradox", "WHAT?! DID I BREAK— ...Sonic. That's not funny.", "a-8 s+200"],
  ["Ask him to hold badniks in place", "Psychic grip! Smash them while they float!", "s+700 B a+8"],
  ["Ask about apples", "In my time, fresh fruit is a legend. Here, have one!", "h d+1 a+10"],
  ["Ask him to chart your zone completion", "You're further along than the archives predicted!", "s+400 a+6"],
  ["Ask him to teach you levitation", "You're too heavy with attitude, Sonic! Haha!", "a+10"],
];

const vector: Act[] = [
  ["Hire the Chaotix", "Cash up front! What's the job?", "", [
    ["Frame Eggman for the heist (30 rings)", "Evidence planted! Knuckles is hunting the doctor!", "r-30 T ! s+600"],
    ["Frame Rouge (30 rings)", "Fake wing-prints everywhere! Red's furious!", "r-30 T ! s+600"],
    ["Find hidden treasure (40 rings)", "Case closed! X marks a ring vault!", "r-40 r+110 a+10 s+800"],
    ["Investigate Shadow (25 rings)", "He talks about you. A LOT. Case closed!", "r-25 a+8 s+400"],
  ]],
  ["Ask for dirt on everyone (25 rings)", "Amy's plotting a wedding, Rouge robbed Eggman, Knux cried once!", "r-25 a+8 s+500"],
  ["Ask him to represent you in the divorce", "Ethically I represent Amy... but 60 rings buys silence!", "", [
    ["Pay the bribe", "Alimony 'lost in paperwork'! You never saw me!", "r-60 a+10 !"],
    ["Refuse to bribe", "Respectable! Poor, but respectable.", "a+14"],
  ]],
  ["Ask about Espio and Charmy", "Espio's invisible RIGHT NOW. Charmy's chasing a flower.", "a+6"],
  ["Ask him to play music", "Crank it! *BASS DROP* Feel that rhythm, Sonic!", "b a+10"],
  ["Duel the detective", "Hope you got dental insurance, pal!", "F"],
  ["Ask him to join your run", "Chaotix on the case! Rates apply!", "c a+8"],
  ["Ask him to investigate the glyph stones", "Ancient, magnetic, and humming. Cyloop 'em, case solved!", "a+6 s+300"],
  ["Ask about Vanilla", "Ahem! Tell her the agency is very respectable!", "a+12"],
  ["Tip him 50 rings", "A PAYING CLIENT! You're my favorite hedgehog!", "r-50 a+25 !"],
  ["Ask him to find your lost rings", "Found 'em! In a bush. You're welcome.", "r+45 a+6"],
  ["Ask him to arrest Eggman", "On what charge? ...Crimes against architecture? I'll allow it!", "s+600 a+10"],
  ["Ask him to testify for you", "For 20 rings I'll swear you were fishing all day!", "r-20 a+10"],
  ["Insult the agency", "That's it! This beatdown is pro bono!", "F a-12"],
  ["Ask about the Master Emerald case", "Prime suspect? ...You, actually. But I like you.", "a+8"],
  ["Ask him to be your hype man", "SONIC THE HEDGEHOG, FASTEST THING ALIIIIVE!", "b sp a+10"],
];

const cream: Act[] = [
  ["Host a Chao tea party", "Yay! Which tea, Mr. Sonic?", "", [
    ["Chamomile with Cheese", "So calming! Cheese blessed you with a shield!", "sh b a+12"],
    ["Extra-sweet berry tea", "Sugar rush! Your feet are buzzing!", "sp b a+10"],
    ["Invite everyone in the zone", "A BIG party! Everyone came! This is the best day!", "r+60 b sh a+22 !"],
  ]],
  ["Play with the Chao", "They're doing your spin dash pose! So cute!", "a+14 b"],
  ["Ask Cheese for help", "Chao-chao! *Cheese zips off and bonks a badnik!*", "s+500 B a+10"],
  ["Ask her to make a flower crown", "Blue and gold, to match your shoes!", "sh a+14"],
  ["Ask about the Chao Garden", "Every Chao you rescue comes here to play!", "a+8"],
  ["Ask her to cheer you on", "Go go, Mr. Sonic! You're the fastest!", "b sp a+10"],
  ["Ask her to join your run", "Cheese and I will fly right beside you!", "c a+12"],
  ["Teach her a trick", "Like this? *tiny spin* Did I do it right?", "a+16 s+300"],
  ["Ask for a Chao blessing", "Cheese says... good luck and don't lose your rings!", "sh r+20 a+10"],
  ["Ask about her mother", "Mother says manners are faster than supersonic speed!", "a+8"],
  ["Be rude to Cheese", "*Gasp!* That's SO mean! Cheese, get him!", "F a-20"],
  ["Apologize for being rude", "...Cheese forgives you. Please be kind, Mr. Sonic.", "a+12"],
  ["Ask her to bake cookies", "Warm flower cookies! One for you, one for Cheese!", "d+1 h a+12"],
  ["Ask her to babysit a rescued Chao", "I'll take good care of it! Promise!", "a+14 r+15"],
  ["Ask about Mr. Shadow", "He pretends to be scary, but he pets the Chao!", "a+8"],
  ["Ask her to hold your hand across the plaza", "Okay! Not too fast though, my ears flap!", "a+18"],
  ["Ask her for a race (go easy)", "Cheese and I flew ahead! Did we win? Yay!", "a+16 s+200"],
  ["Duel Cream and Cheese", "A practice battle! Cheese, Chao Missile!", "F"],
];

export const PACK_C: Pack = { blaze, silver, vector, cream };
