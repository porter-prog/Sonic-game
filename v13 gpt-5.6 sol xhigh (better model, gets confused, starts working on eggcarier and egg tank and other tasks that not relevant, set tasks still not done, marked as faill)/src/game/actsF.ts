// EXPANSION v3 content pack F — deep branching trees (every root has real choices)
import type { Act, Pack } from "./acts";

const T = (label: string, reply: string, kids: Act[], eff = ""): Act => [label, reply, eff, kids];

const tails: Act[] = [
  T("Ask Tails to run an experiment on you", "Ooh! Which test, Sonic?", [
    ["Speed tolerance test", "You broke my sensor! Take the Egg-grade boost cell!", "b sp s+700 a+8"],
    ["Ring capacity test", "Your pockets are bottomless! Here, proof.", "r+55 a+6"],
    ["Pain tolerance test", "...I'm not hitting you. Amy would kill me.", "a+4"],
    ["Chaos resonance test", "WHOA! You're compatible with Chaos Control!", "C a+12 !"],
  ]),
  T("Ask about the Tornado's new weapon", "I installed something spicy. Wanna see?", [
    ["Fire the ring cannon", "FWOOM! Rings everywhere! Grab 'em!", "r+80 s+600 q"],
    ["Fire the badnik scrambler", "All nearby badniks just rebooted as friendlies!", "B s+800 a+8"],
    ["Don't fire anything", "Probably wise. Last test singed my tails.", "a+4"],
  ]),
  T("Tell Tails a secret", "You can tell me anything, Sonic.", [
    ["\"I'm scared of losing everyone.\"", "...Then we'll just have to keep everyone safe. Together.", "a+26 b"],
    ["\"I ate your emergency chili dog.\"", "THAT WAS LABELED! ...Ugh, fine. I forgive you.", "a-6 d+1"],
    ["\"I stole the Master Emerald.\"", "I KNEW IT! Put it back before Knuckles finds out!", "a-10"],
  ]),
];

const knuckles: Act[] = [
  T("Knuckles flexes: \"Wanna test these fists?\"", "Well? Talk is cheap, hedgehog!", [
    ["\"Hit me with your best shot.\"", "HRAAGH! *ORBITAL UPPERCUT*", "P q s+1200"],
    ["\"I'd rather test your patience.\"", "GRRR— that's WORSE! Get over here!", "F a-8"],
    ["\"Let's punch a boulder instead.\"", "Now THAT'S a good idea. HRAAGH!", "q r+30 a+10 s+400"],
    ["\"Nah, let's get grapes.\"", "...Fine. But only because grapes are excellent.", "a+14 h"],
  ]),
  T("Offer to swap jobs for a day", "YOU guard the altar? And I... run around?", [
    ["\"Deal — go have fun, Knux.\"", "I'M FREE! Watch the emerald! DON'T TOUCH IT!", "T a+20 !"],
    ["\"Just kidding, you'd never leave.\"", "Correct. Guardian duty never sleeps.", "a+4"],
    ["\"Deal — and I'm stealing it.\"", "WHAT— SONIC! GET BACK HERE!", "G F ! s+1500"],
  ]),
  T("Ask what he'd do without the emerald", "Without it? I'd... I don't know. Why?", [
    ["\"You could travel with us.\"", "...Me, on a real adventure? ...Maybe someday.", "a+22"],
    ["\"You'd be unemployed.\"", "I'M NOT UNEMPLOYED, I'M A GUARDIAN!", "a-10 F"],
    ["\"Never mind.\"", "Hmph. Weird question anyway.", "a+2"],
  ]),
];

const amy: Act[] = [
  T("Amy raises the hammer: \"Choose your fate!\"", "Well?! What'll it be, Sonic?!", [
    ["\"Hammer me to the moon.\"", "AS YOU WISH~! *MEGA SWING*", "P q s+1100"],
    ["\"Hug instead?\"", "...You win. Get over here!", "a+22 h"],
    ["\"Let's settle this properly.\"", "THEN COME ON, SONIC!", "F"],
    ["\"I'd rather take you dancing.\"", "EEEE! Best answer EVER!", "a+26 b !"],
  ]),
  T("Ask Amy about the future you two could have", "Oh! Well... where do we start?", [
    ["\"A beach house on Sunset Coast.\"", "With a ring-shaped pool! I'm designing it tonight!", "a+20"],
    ["\"A racing team.\"", "Team Rose vs Team Sonic! I love it!", "a+16 sp"],
    ["\"I'm not ready for that.\"", "...That's okay. I'll wait. I'm stubborn like that.", "a+8"],
  ]),
  T("Amy spots you with someone else", "And WHO was that you were talking to?!", [
    ["\"Just a friend, Ames.\"", "Hmph! I'll accept that. Barely.", "a+4"],
    ["\"Someone better looking.\"", "SONIC THE HEDGEHOG!!", "P F a-20"],
    ["\"Are you jealous?\"", "OF COURSE I AM! ...Don't make me say it again.", "a+14"],
  ]),
];

const shadow: Act[] = [
  T("Shadow offers a test of resolve", "Prove you can stand beside me. Choose.", [
    ["Take a Chaos Spear head-on", "...You endured it. Impressive. Heal up.", "h iv a+18 q"],
    ["Dodge everything for ten seconds", "Flawless. Your reflexes match mine.", "sp b a+16 s+900"],
    ["Refuse the test", "Hmph. Then you are not ready.", "a-12"],
  ]),
  T("Ask Shadow what he wants most", "...Why do you ask questions like that?", [
    ["\"Because I care.\"", "...Then stay. That's what I want. You, staying.", "S a+28 !"],
    ["\"Just curious.\"", "Curiosity is a poor reason. ...Peace. That's my answer.", "a+8"],
    ["\"Power, obviously.\"", "Wrong. Power is easy. Keeping people is hard.", "a+4"],
  ]),
  T("Propose a dangerous plan together", "Speak. I'll decide if it's suicidal.", [
    ["Storm Eggman's outpost", "Finally. Let's dismantle the Doctor's toys.", "X q s+1000 a+14"],
    ["Steal the Master Emerald together", "A heist with you? ...Chaos Control is ready.", "G C a+16 !"],
    ["Protect the Chao Garden all night", "...Sentimental. Acceptable. I'll take first watch.", "N a+20"],
  ]),
];

const eggman: Act[] = [
  T("Eggman offers a deal", "Choose wisely, hedgehog! These offers expire!", [
    ["Take 200 rings for one favor", "Sold! You now owe me one villainous errand!", "r+200 a+10 !"],
    ["Take a badnik army", "They're yours! Try not to scratch them!", "B c s+900 a+8"],
    ["Refuse everything", "BAH! Your loss! ...My feelings are hurt, actually.", "a-10"],
  ]),
  T("Ask Eggman to solve a problem for you", "State the nuisance and I shall engineer it away!", [
    ["The badniks keep attacking me", "Stand down order issued! Enjoy the peace, Co-Emperor.", "E a+12"],
    ["Knuckles keeps chasing me", "Ohoho! Distraction deployed! He's chasing a decoy!", "T a+10 s+500"],
    ["My boost keeps running out", "Egg-Turbo capacitor! Try not to explode!", "b sp a+8"],
  ]),
  T("Ask Eggman about his dreams", "Dreams?! I'm a SCIENTIST! ...Fine. Which one?", [
    ["The theme park dream", "Eggman Land Deluxe! Rides! Applause! Mandatory joy!", "a+12"],
    ["The world domination dream", "It's not about power! It's about... okay, it's power.", "a+8"],
    ["The friendship dream", "...Preposterous. ...Take a ring and never repeat that.", "r+40 a+20"],
  ]),
];

const rouge: Act[] = [
  T("Rouge proposes a wager", "Care to bet, handsome? What's the stake?", [
    ["50 rings on a race", "You won! ...This time. Take my rings~", "r+50 a+10 s+700"],
    ["A kiss on the outcome", "Bold! ...Alright. Win and we'll see~", "a+22 sp"],
    ["The Master Emerald", "Ooh, high stakes! I love a reckless partner~", "G a+14 !"],
  ]),
  T("Ask Rouge to pull a con with you", "Which mark, partner?", [
    ["Con Eggman out of rings", "Sold him a 'genuine Chaos Emerald'. It's glass!", "r+140 a+12 !"],
    ["Con Knuckles into a truce", "Told him you saved his emerald. He's confused but grateful!", "g a+14"],
    ["Con Vector into free work", "He billed us anyway. Worth a try~", "r-15 a+8"],
  ]),
];

const metal: Act[] = [
  T("Give Metal Sonic a direct order", "AWAITING INSTRUCTION.", [
    ["\"Protect the Chao Garden.\"", "PROTECTION PROTOCOL: CHAO. ACCEPTED.", "a+18"],
    ["\"Destroy every badnik nearby.\"", "PURGING... AREA CLEAR.", "B q s+900 a+8"],
    ["\"Be free. No orders.\"", "...NO DIRECTIVE?... PROCESSING... THANK YOU, SONIC.", "H a+30 !"],
  ]),
  T("Challenge Metal to prove who's real", "PROVE IT HOW, ORGANIC?", [
    ["A race", "VELOCITY CONTEST ACCEPTED. GO.", "b sp s+900 a+8"],
    ["A fight", "COMBAT ACCEPTED.", "F"],
    ["Kindness", "...UNPARSEABLE. ...AND YET I AM MOVED.", "a+24"],
  ]),
];

const big: Act[] = [
  T("Big asks if you want to slow down", "You run so fast... wanna just sit a while?", [
    ["Sit and watch the water", "...That was real nice, Sonic. Come back soon.", "h b a+20"],
    ["Fish instead", "Line's in! Ooh, a bite already!", "f r+50 a+12"],
    ["No time, gotta run!", "Okay... be careful out there, Sonic.", "a-4 sp"],
  ]),
];

const blaze: Act[] = [
  T("Blaze asks about your burden", "You carry this whole zone. Does it weigh on you?", [
    ["\"Never. I love it.\"", "...Then your fire burns brighter than mine.", "a+18 b"],
    ["\"Sometimes, yeah.\"", "Then rest here a moment. The flame will keep watch.", "h a+22"],
    ["\"That's why I have friends.\"", "...You taught me that lesson once. Thank you.", "a+24"],
  ]),
];

const silver: Act[] = [
  T("Silver panics about a timeline shift", "Something changed! What did you just do, Sonic?!", [
    ["\"I married Amy.\"", "The archives just added 200 pages of wedding photos!", "a+14 s+400"],
    ["\"I joined Eggman.\"", "NO! The future is full of mustache statues again!", "a-16 s+400"],
    ["\"I fell for Shadow.\"", "The Chaos Duo era! That's actually a GOOD timeline!", "a+16 s+500"],
    ["\"Nothing. Probably.\"", "'Probably' is doing a LOT of work in that sentence!", "a+6"],
  ]),
];

const vector: Act[] = [
  T("Vector pitches a case", "I got three files open. Which one's yours?", [
    ["The Missing Emerald File", "Prime suspect is... you. Want me to lose the file? 30 rings.", "r-30 a+12 s+500"],
    ["The Broken Heart File", "Amy's retainer. I'm legally obligated to squeeze you.", "a+6"],
    ["The Treasure File", "X marks the pier! Split it 70-30, my favor!", "r+100 a+10 s+700"],
  ]),
];

const cream: Act[] = [
  T("Cream asks a big question", "Mr. Sonic... can I ask something important?", [
    ["\"Anything, Cream.\"", "Will you always come back to visit the Chao? ...Yay!", "a+24 sh"],
    ["\"Make it quick.\"", "Oh... okay. Never mind then.", "a-12"],
    ["\"Only if Cheese asks too.\"", "Chao-chao! He asked! Now you HAVE to answer!", "a+18 b"],
  ]),
];

export const PACK_F: Pack = { tails, knuckles, amy, shadow, eggman, rouge, metal, big, blaze, silver, vector, cream };
