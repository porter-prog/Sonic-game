// EXPANSION v3 content pack A — Tails, Knuckles, Amy, Shadow
import type { Act, Pack } from "./acts";

const tails: Act[] = [
  ["Ask for a gadget upgrade", "I've got prototypes! Which one, Sonic?", "", [
    ["Take the Boost Capacitor", "Installed! Your boost gauge is topped and supercharged!", "b s+300"],
    ["Take the Ring Magnet Mk II", "Magnetic shield online! Rings will fly to you!", "sh s+300"],
    ["Take the Light Speed Soles", "Careful, these burn hot! Speed shoes engaged!", "sp s+300"],
    ["Take all three, buddy!", "Sonic! That'll drain my whole workshop... ugh, fine, take it!", "b sh sp r-30 a-4 s+800"],
  ]],
  ["Ask him to build a new plane part", "The Tornado needs a Chaos coil. Bring 60 rings?", "", [
    ["Pay 60 rings for the Tornado", "YES! Tornado Mk-III online! Take these spare Chaos Drives!", "r-60 a+18 b sp !"],
    ["Maybe later, bud", "No worries! She flies fine on one engine... mostly.", "a-2"],
  ]],
  ["Cook chili dogs together", "Grill's hot! How spicy do we go?", "", [
    ["Mild — I'm racing later", "Two mild dogs, coming up!", "d+2 a+6"],
    ["Mt. Aurora Ghost Pepper!", "WHOA! Your quills are literally steaming, Sonic!", "d+3 sp b a+8 q"],
    ["Make a hundred for the whole island", "That's... 400 rings of beef, Sonic. Worth it!", "r-40 d+6 a+12 !"],
  ]],
  ["Ask him to scan for secrets nearby", "Scanning... got three pings! Want the coordinates?", "", [
    ["Yes, mark my map", "Marked! Also here's a ring stash I found earlier!", "r+35 a+5 s+400"],
    ["Nah, I'll find them myself", "That's the Sonic I know! Go wild!", "a+8 b"],
  ]],
  ["Ask Tails to hack the badniks", "Uploading a scramble virus... ready?", "", [
    ["Do it!", "Badniks in the area just fried themselves! Boom!", "q s+900 r+20 B"],
    ["Wait, I like smashing them", "Hah! Fair. More target practice for you!", "a+4"],
  ]],
  ["Race him around the plaza", "You're faster but I FLY! Go!", "b s+500 a+6", [
    ["Let him win", "I WON! ...You let me win, didn't you? Thanks, Sonic.", "a+20 s+300"],
    ["Win by a mile", "Of course you did. One day, though!", "a+4 s+700 b"],
  ]],
  ["Ask him to fly you somewhere high", "Grab my hands! Where to?", "", [
    ["Straight up as high as you can!", "Going up! Don't look down!", "L q"],
    ["Toss me toward the mountains", "Launching in 3... 2... GO!", "L sp"],
  ]],
  ["Show him the Master Emerald you took", "SONIC! Put that back before Knuckles explodes!", "", [
    ["Nah, it's mine now", "You're impossible... Okay but if he asks, I saw nothing.", "a-8 s+500"],
    ["Fine, I'll return it", "Good call. I'll tell him you found it, deal?", "g a+15"],
  ]],
  ["Ask about reprogramming Metal Sonic", "Knock him offline first and I'll flash new firmware!", "", [
    ["Do it now if you can", "Patch uploaded! Metal answers to you now!", "H a+10 !"],
    ["I'll beat him first", "Good luck! Aim for the chest intake!", "a+4"],
  ]],
  ["Ask him to repair your shoes", "Sole treads regrooved! Grip +20%!", "sp a+5"],
  ["Ask him to check your ring count", "You've got a solid haul! Here, I'll round it up.", "r+15 a+3"],
  ["Ask about Eggman's latest scheme", "He's building something big in the arena. Be careful!", "a+3"],
  ["Ask him to watch the sunset with you", "...Thanks Sonic. Days like this are why we fight.", "a+14 b"],
  ["Tell him he's the best brother ever", "Aw, cut it out! ...Say it again though?", "a+16"],
  ["Ask for a weather report", "Clear skies, tailwind from the west. Perfect running weather!", "b a+2"],
  ["Prank him with a fake Eggman alarm", "AAH! ...Sonic. That's not funny. ...Okay it was a little funny.", "a-6 s+200"],
  ["Ask him to hold your rings", "Sure! I'll keep them safe in the Tornado's vault.", "a+4"],
  ["Ask about the glyph stones", "They're ancient Chaos batteries! Cyloop them to charge up.", "a+3"],
  ["Ask for a pep talk", "You're SONIC THE HEDGEHOG. Nothing on this island can catch you!", "b a+6 sp"],
  ["Ask him to join you on the run", "Ready when you are! Let's go, Sonic!", "c a+8"],
  ["Ask if he ever gets scared", "Sometimes. But then I remember you'd never leave me behind.", "a+12"],
  ["Ask about Chaos Emerald harmonics", "Seven emeralds = closed circuit. That's the Super Sonic secret!", "a+3"],
  ["Challenge him to a wrench-throwing contest", "You throw like a hedgehog! Best two of three!", "s+250 a+5"],
  ["Ask him to fix the zone's broken springs", "Recalibrated! They'll launch 15% higher now.", "a+7 s+400"],
  ["Ask to borrow the Miles Electric", "Careful, it's got my high score on it!", "a+4 r+10"],
  ["Ask what he thinks of Shadow", "Cold guy, warm heart. His Chaos data is off the charts.", "a+2"],
  ["Ask what he thinks of Amy", "Terrifying hammer. Kindest person here. Don't tell her I said one.", "a+2"],
  ["Ask him to tune the Tornado's radio", "Zone Comms boosted! You'll hear everyone's chatter clearer.", "a+6"],
  ["Give him a bear hug", "Hahaha! Okay okay, quills! QUILLS!", "a+14"],
  ["Ask him to compute your top speed", "Your record is stored. Beat it and I'll bake a cake!", "a+3 s+150"],
  ["Ask for emergency rings", "Here's my rainy-day stash. Don't spend it all at once!", "r+40 a-3"],
  ["Tell him you're joining Eggman", "WHAT?! Sonic, please tell me that's a prank...", "a-25", [
    ["Just kidding, bud", "Don't SCARE me like that!", "a+12"],
    ["Dead serious", "...Then I'll be the one who stops you. I mean it.", "a-30 s+500"],
  ]],
  ["Ask him to spot you during tricks", "Scored! That was a 9.8! Boost refilled from the hype!", "b s+600 a+5"],
];

const knuckles: Act[] = [
  ["\"Do you want to get punched into orbit?\"... say YES", "YOU ASKED FOR IT!", "", [
    ["Yes. Punch me into orbit.", "HAAAA! *MEGA UPPERCUT* SEE YOU IN THE STRATOSPHERE!", "P q ! s+1200"],
    ["Actually no, I take it back", "Too late to chicken out— fine. FINE. Coward.", "a-5"],
    ["Punch me AND I'll do a trick", "Then stick the landing, showoff! *LAUNCH*", "P q sp s+1500"],
  ]],
  ["Trick him about the altar", "WHAT?! Explain, fast!", "", [
    ["\"Rouge is robbing the Plaza shrine!\"", "THAT BAT! Watch my emerald, I'll be right back!", "T ! s+400"],
    ["\"Eggman built a grape crusher!\"", "NOT THE GRAPES! I'm gone!", "T ! s+400"],
    ["\"Your guardian license expired.\"", "Bureaucrats?! Where do I sign?! Hold the altar!", "T ! s+400"],
    ["\"Shadow called you a wet noodle.\"", "THAT EDGY PINCUSHION! Round two, right now!", "T ! s+500"],
  ]],
  ["Arm-wrestle him", "Hah! Put your wrist up, hedgehog!", "", [
    ["Go all out", "GUH—! You... you cheated with SPEED! Rematch!", "a+8 s+700 r+15"],
    ["Let him win", "HA! Undisputed champion of Angel Island!", "a+20 s+200"],
    ["Tickle his elbow", "WHAT—HEY! That's not arm-wrestling! Get back here!", "F a-10"],
  ]],
  ["Ask to hold the Master Emerald", "Absolutely not. ...Why are you smiling like that?", "", [
    ["Grab it and run!", "SONIIIIC!! GET BACK HERE WITH MY EMERALD!", "G F ! s+2000"],
    ["Just kidding, Knux", "Good. My blood pressure can't take you today.", "a+6"],
  ]],
  ["Ask him to train you", "Fine. Hit this boulder with everything you've got.", "", [
    ["Spin dash the boulder", "Pulverized! Not bad for a blue blur.", "a+12 s+600 b"],
    ["Punch it like Knuckles", "OW—! Your knuckles aren't built for that, buddy.", "a+6 r-5"],
  ]],
  ["Ask him to guard something for you", "I'm a professional guardian. What is it?", "", [
    ["Guard my chili dog", "...You're mocking me. ...But I WILL guard it with my life.", "a+10 d+1"],
    ["Guard my ring stash", "Safest vault on the island. Here's interest.", "r+25 a+5"],
  ]],
  ["Challenge him to a climbing race", "Up the pillar! GO!", "", [
    ["Take the rail shortcut", "THAT'S CHEATING! ...Clever, but cheating.", "a-4 s+500 sp"],
    ["Climb honest", "You actually climbed?! Respect, hedgehog.", "a+15 s+400"],
  ]],
  ["Tell him Rouge said he's cute", "SHE SAID WHAT?! ...I mean. Hmph. Whatever.", "a+6 s+250", [
    ["Push the topic", "STOP IT! I'm on DUTY! ...Did she really say that?", "a+10"],
    ["Admit you made it up", "I KNEW IT! Get out of here before I flatten you!", "a-12 F"],
  ]],
  ["Ask for grapes", "Take some. Mountain grapes, best on the island.", "r+10 a+6"],
  ["Ask about Echidna history", "Chaos is power, enriched by the heart. Remember that.", "a+4"],
  ["Ask him to break a wall for you", "Stand back. HRRAAGH! There's your shortcut.", "a+8 s+400 r+20"],
  ["Ask him to join your run", "Someone has to keep you out of trouble. Fine.", "c a+8"],
  ["Insult his intelligence", "I'M SMART! I'M THE SMARTEST— that's IT, come here!", "F a-15"],
  ["Compliment his dedication", "...Thanks. Nobody ever says that. Hmph.", "a+16"],
  ["Ask him to teach you gliding", "Spread your arms— no, you're a hedgehog. Never mind.", "a+5"],
  ["Ask him to test your spin dash", "Hit me with it. I can take it.", "", [
    ["Full power", "OOF! Okay! OKAY! You've been training!", "a+10 s+800 q"],
    ["Gentle tap", "...That was pathetic. Try again someday.", "a-3"],
  ]],
  ["Ask what happens if the altar falls", "Angel Island sinks. That's why I never sleep.", "a+4"],
  ["Offer to guard the altar for a night", "You? ...Actually, I could use one hour of sleep.", "a+18 s+700"],
  ["Steal a shard from his pouch", "HEY! MY POCKET! GET BACK HERE!", "$ F"],
  ["Ask about his cowboy hat", "It's under the altar. Don't tell Rouge!", "a+5"],
  ["Dare him to punch the ground", "HRAAGH! *QUAKE* Impressed yet?", "q s+300 a+4 B"],
  ["Ask him to spot you for tricks", "A 7.5. Points off for showboating.", "s+300 a+3"],
  ["Ask about Blaze", "Now SHE understands guardian duty. Respect.", "a+3"],
  ["Ask him to settle a bet with Vector", "That croc still owes me 200 rings from poker!", "a+4"],
  ["Tell him you married Amy", "You WHAT?! Congratulations?! I guess?! Take a wedding gift.", "r+40 a+8"],
  ["Tell him about you and Shadow", "Two hedgehogs, one attitude. Good luck with that.", "a+4"],
  ["Ask to borrow his shovel claws", "They're grafted to my hands, genius.", "a+2"],
  ["Ask if he's ever left the island", "Once. It was loud. I came back.", "a+3"],
  ["Ask him to yell at a badnik for you", "HEY TIN CAN! *the badnik flees in terror*", "s+400 a+5 B"],
];

const amy: Act[] = [
  ["Propose to Amy", "S-Sonic?! Are you SERIOUS right now?!", "", [
    ["Marry me right here (50 rings)", "I DO! A thousand times I DO!", "M !"],
    ["Just testing your reaction", "SONIC THE HEDGEHOG! *HAMMER SWING*", "P a-20"],
  ]],
  ["Ask for a divorce", "AFTER EVERYTHING?!", "", [
    ["Yes. It's over, Ames.", "Then I'm taking half your rings AND the Chao!", "D !"],
    ["No no, I misspoke!", "You'd BETTER have misspoken, mister.", "a-6"],
  ]],
  ["Ask her to swing you like a hammer ball", "Hold on TIGHT! One... two... THREE!", "L q s+900 a+6"],
  ["Ask for a tarot reading", "The cards say... which spread do you want?", "", [
    ["Love spread", "The Lovers, reversed... and a hedgehog silhouette. Curious!", "a+10"],
    ["Fortune spread", "Wealth incoming! Here, the cards insist I give you rings!", "r+30 a+5"],
    ["Danger spread", "Death card! ...It means CHANGE, silly. Take a shield.", "sh a+6"],
  ]],
  ["Ask her to bake you something", "Coming right up! What flavor?", "", [
    ["Strawberry shortcake", "One slice of love! Your boost gauge is full of sugar!", "b a+8 d+1"],
    ["Lemon tarts", "Tangy! That'll wake up those legs of yours!", "sp a+8"],
    ["Chili dog cupcakes", "That's... disgusting. I made twelve.", "d+3 a+10"],
  ]],
  ["Take her on a date", "A DATE?! Where are we going?!", "", [
    ["Sunset run down the coast", "The wind, the waves, and you~ Perfect!", "a+22 b !"],
    ["Pinball Meadow picnic", "Bumpers and sandwiches! So romantic!", "a+18 r+20"],
    ["Fight badniks together", "Only you would call that a date. I LOVE IT!", "a+16 c"],
  ]],
  ["Ask to hold the Piko Piko Hammer", "Careful! It's heavier than it looks—", "", [
    ["Swing it", "WHOA! You dented the ground! Give it back before you hurt yourself!", "q s+700 a+4"],
    ["Drop it on your foot", "SONIC! Are you okay?! Here, let me heal that!", "h a+12 r-5"],
  ]],
  ["Dodge her hug", "HEY! Get back here and take your hug like a hedgehog!", "a-8 F"],
  ["Accept her hug", "Eeee! Warmest hug in the zone! Take some rings, darling!", "r+25 a+18"],
  ["Ask her to train with you", "Hammer drills! Keep up, Sonic!", "sp b a+10 s+500"],
  ["Ask about Cream", "She's my little sister. Anyone who upsets her meets my hammer.", "a+4"],
  ["Ask her to join your run", "Together at last! Let's GO!", "c a+12"],
  ["Ask what she loves about you", "Your smile. Your freedom. The way you never give up.", "a+20"],
  ["Tell her about you and Shadow", "...Excuse me?! SHADOW?!", "a-20", [
    ["It's true, we're together", "Then I'll just have to out-run him for your heart!", "a-12 s+600"],
    ["I'm joking!", "Phew! Don't joke about my future husband!", "a+8"],
  ]],
  ["Ask her to be your bodyguard", "Nobody touches my hedgehog! Hammer ready!", "c sh a+10"],
  ["Ask for alimony forgiveness", "Hmph! Fine. But you owe me a dinner.", "a+10"],
  ["Pay off the alimony", "Payment accepted. ...And maybe my heart too.", "a+25"],
  ["Ask about her fearless streak", "I stood up to a robot with zero powers. Fear is optional!", "a+6"],
  ["Ask her to cheer you on", "GO SONIC GO! Fastest thing aliiive!", "b sp a+8"],
  ["Compliment her dress", "You NOTICED?! Best day ever!", "a+16"],
  ["Ask her to hammer a badnik for you", "One Piko Special, coming up! *SMASH*", "s+600 B a+6"],
  ["Ask to see her Sonic scrapbook", "Page 40 is you eating a chili dog upside down!", "a+12"],
  ["Ask her to teach you hammer techniques", "Grip, twist, SWING! You've got decent form!", "a+10 s+400"],
  ["Ask if she'd ever date someone else", "Only if a certain blue someone stays too slow to notice me.", "a+8"],
  ["Ask her to guard the Chao Garden", "On it! Not one Chao will shed a tear!", "a+10"],
  ["Start a hammer-vs-spin duel", "Then don't hold back, Sonic!", "F"],
  ["Ask her to forgive your running off", "...You always come back. That's enough for me.", "a+18 b"],
];

const shadow: Act[] = [
  ["Confess your feelings", "...Say that again, hedgehog. Slowly.", "", [
    ["\"I really like you, Shadow.\"", "Hmph. Then don't look at anyone else. Take my Chaos energy.", "S C ! b"],
    ["\"Never mind, forget it.\"", "...Coward. Come back when you've decided.", "a-10"],
    ["\"I like you AND I can beat you.\"", "Bold. Prove the second half right now.", "S F"],
  ]],
  ["Ask for Chaos Control training", "Focus. Feel the space bend. Now—CHAOS CONTROL!", "C Z ! s+800"],
  ["Ask him to race at Mach 3", "Name the finish line. Loser buys chili dogs.", "", [
    ["Around Crystal Lake", "Go. ...You actually kept pace. Impressive.", "b sp s+900 a+10"],
    ["Up Mt. Aurora", "The summit is mine— tch. A tie. This time.", "b s+900 a+8"],
  ]],
  ["Ask him to remove his inhibitor rings", "You want to see my true power?", "", [
    ["Yes. Show me everything.", "*CRIMSON CHAOS EXPLOSION* ...This is what I am, Sonic.", "q iv ! s+1500 a+12"],
    ["Maybe keep those on", "Wise. The island wouldn't survive it.", "a+4"],
  ]],
  ["Ask about Maria", "...She wanted people to be happy. I keep that promise.", "a+16"],
  ["Ask him to guard your back", "Stay close. Nothing gets through me.", "c sh a+10"],
  ["Spar with the Ultimate Lifeform", "No holding back, Sonic.", "F"],
  ["Ask for a Chaos Spear demonstration", "CHAOS SPEAR! ...The badniks over there no longer exist.", "s+700 q B a+6"],
  ["Share a chili dog with him", "...Greasy. Fast food for a fast life. Acceptable.", "d-1 a+14"],
  ["Ask him to teach you the Spin Kick", "Pivot on the heel. Again. ...Better.", "sp a+8 s+400"],
  ["Ask if he ever smiles", "Only when you wipe out on a bumper.", "a+6"],
  ["Ask him to warp you somewhere", "Where to? Chaos Control has range.", "", [
    ["Anywhere. Surprise me.", "CHAOS CONTROL. ...Enjoy the view.", "W Z"],
    ["Back to the plaza", "Done. Try not to get lost next time.", "tp"],
  ]],
  ["Offer him the Master Emerald", "With this, time itself kneels. Are you certain?", "", [
    ["Take it, Shadow", "Then we rule this zone together. Chaos Control, permanently yours.", "Gs C !"],
    ["Changed my mind", "Hmph. Indecisive.", "a-6"],
  ]],
  ["Ask about the Black Arms", "Buried. Who I am now is my choice—and my company.", "a+8"],
  ["Ask him to run beside you in silence", "...This is acceptable. Better than talking.", "a+18 b"],
  ["Call him \"Faker\"", "FAKER?! You're not even good enough to be MY fake!", "F a-12"],
  ["Ask about his motorcycle", "In storage. Skating beside you is faster.", "a+8"],
  ["Ask him to test your reflexes", "Dodge this. CHAOS SPEAR.", "", [
    ["Dodge it", "Excellent reflexes. You've earned this.", "r+40 a+12 sp"],
    ["Take it head-on", "...Reckless. Here, mend yourself.", "h a+4 r-10"],
  ]],
  ["Ask him to join Team Dark on a mission", "Rouge and Omega would tolerate you. Barely.", "a+6"],
  ["Ask what he thinks of Amy", "Rose has resolve. She reminded me this planet is worth saving.", "a+4"],
  ["Ask about the dark Chao", "...It brings me flowers. Tell no one.", "a+14"],
  ["Ask him to slow down time for fun", "CHAOS CONTROL. The world crawls. Go be reckless.", "Z b a+8"],
  ["Ask for a night ride under the stars", "Sky Spire rail. Midnight. Don't be late.", "a+20 N"],
  ["Ask him to hit you with full power", "You asked. CHAOS BLAST!", "P q s+1300"],
  ["Ask him to protect the Chao Garden", "...Fine. Nothing will harm them.", "a+12"],
  ["Tell him you married Amy", "You married Rose? ...Then why are you still here with me?", "a-18", [
    ["I made a mistake", "Hmph. Fix it, or stop wasting my time.", "a+6"],
    ["Because I want to be", "...Then don't let go of my hand, hedgehog.", "S a+20"],
  ]],
];

export const PACK_A: Pack = { tails, knuckles, amy, shadow };
