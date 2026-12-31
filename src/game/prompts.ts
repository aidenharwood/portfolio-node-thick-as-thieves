/**
 * Each list has the prompts for anybody first, then the ones that only come up with adult rounds on.
 * CLEAN, at the bottom, says how many are for anybody.
 */

/** A question about one person. `you` is what they're asked, `them` is what everyone else sees (@ is their name). */
export interface Question { you: string; them: string; planted: string }

const QUESTIONS_CLEAN: readonly Question[] = [
  { you: 'What would you go back into a burning house for?', them: 'What would @ go back into a burning house for?', planted: 'The good scissors' },
  { you: 'What could you talk about for an hour with no warning?', them: 'What could @ talk about for an hour with no warning?', planted: 'Motorway services, ranked' },
  { you: 'What do you always order?', them: 'What does @ always order?', planted: 'Whatever you’re having' },
  { you: 'What’s your most useless talent?', them: 'What’s @’s most useless talent?', planted: 'Guessing the weight of cats' },
  { you: 'What were you afraid of as a child?', them: 'What was @ afraid of as a child?', planted: 'The big slide' },
  { you: 'What did you want to be when you were seven?', them: 'What did @ want to be at seven years old?', planted: 'A lollipop lady' },
  { you: 'What’s the first thing you’d buy with a lottery win?', them: 'What’s the first thing @ would buy with a lottery win?', planted: 'A slightly better sofa' },
  { you: 'What do you always sing at karaoke?', them: 'What does @ always sing at karaoke?', planted: 'Total Eclipse of the Heart' },
  { you: 'What food would you happily never see again?', them: 'What food would @ happily never see again?', planted: 'Egg mayonnaise' },
  { you: 'What gets you irrationally angry?', them: 'What gets @ irrationally angry?', planted: 'People who clap when the plane lands' },
  { you: 'What’s in your fridge that shouldn’t be?', them: 'What’s in @’s fridge that shouldn’t be?', planted: 'A jar from 2019' },
  { you: 'What would your specialist subject be?', them: 'What would @’s specialist subject be?', planted: 'British canals' },
  { you: 'What’s the worst job you’ve ever had to do?', them: 'What’s the worst job @ has ever had to do?', planted: 'Dressing up as a sandwich' },
  { you: 'What do you do when nobody’s home?', them: 'What does @ do when nobody’s home?', planted: 'Practise an acceptance speech' },
  { you: 'Which fictional character are you most like?', them: 'Which fictional character is @ most like?', planted: 'Paddington' },
  { you: 'What would you be arrested for?', them: 'What would @ be arrested for?', planted: 'Releasing the penguins' },
  { you: 'What’s your comfort film or programme?', them: 'What’s @’s comfort film or programme?', planted: 'Antiques Roadshow' },
  { you: 'What’s the last thing you were really proud of?', them: 'What’s the last thing @ was really proud of?', planted: 'A very straight shelf' },
  { you: 'What smell takes you straight back to childhood?', them: 'What smell takes @ straight back to childhood?', planted: 'Swimming pool changing rooms' },
  { you: 'What’s the oddest thing in your bag or pockets?', them: 'What’s the oddest thing in @’s bag or pockets?', planted: 'Somebody else’s key' },
  { you: 'What would your autobiography be called?', them: 'What would @’s autobiography be called?', planted: 'Sorry I’m Late' },
  { you: 'What’s your perfect Sunday?', them: 'What’s @’s perfect Sunday?', planted: 'A long walk and a longer nap' },
  { you: 'What do you put off more than anything?', them: 'What does @ put off more than anything?', planted: 'Ringing the dentist' },
  { you: 'What’s the best present you’ve ever been given?', them: 'What’s the best present @ has ever been given?', planted: 'A label maker' },
  { you: 'What rule would you make if you ran the country?', them: 'What rule would @ make as prime minister?', planted: 'No meetings on a Monday' },
  { you: 'What would you bring to a desert island?', them: 'What would @ bring to a desert island?', planted: 'A deckchair and a grudge' },
  { you: 'What’s your worst habit?', them: 'What’s @’s worst habit?', planted: 'Reading over shoulders' },
  { you: 'What’s your snack of choice at midnight?', them: 'What’s @’s snack of choice at midnight?', planted: 'Cheese, straight from the packet' },
  { you: 'What animal would you be?', them: 'What animal would @ be?', planted: 'A smug heron' },
  { you: 'What’s something small that makes your day?', them: 'What’s something small that makes @’s day?', planted: 'A dog looking out of a car window' },
  { you: 'What did you last cry at?', them: 'What did @ last cry at?', planted: 'An advert for a building society' },
  { you: 'What would you teach a class in?', them: 'What would @ teach a class in?', planted: 'Advanced loafing' },
  { you: 'What fashion choice do you regret?', them: 'What fashion choice does @ regret?', planted: 'The waistcoat phase' },
  { you: 'What’s your most controversial food opinion?', them: 'What’s @’s most controversial food opinion?', planted: 'Soup is a drink' },
  { you: 'What would you do with one extra hour a day?', them: 'What would @ do with one extra hour a day?', planted: 'Lose it immediately' },
  { you: 'Where would you move tomorrow if you could?', them: 'Where would @ move tomorrow, given the chance?', planted: 'A lighthouse with good wifi' },
]

const QUESTIONS_ADULT: readonly Question[] = [
  { you: 'What’s your most reliable chat-up line?', them: 'What’s @’s most reliable chat-up line?', planted: 'Are you a parking ticket?' },
  { you: 'What’s your biggest turn-off?', them: 'What’s @’s biggest turn-off?', planted: 'Socks in bed' },
  { you: 'What’s an unlikely thing you find attractive?', them: 'What unlikely thing does @ find attractive?', planted: 'Confident reverse parking' },
  { you: 'Who’s your most embarrassing celebrity crush?', them: 'Who’s @’s most embarrassing celebrity crush?', planted: 'The Go Compare man' },
  { you: 'Where’s the worst place you’ve woken up?', them: 'Where’s the worst place @ has woken up?', planted: 'A bouncy castle, deflated' },
  { you: 'What ended your worst date?', them: 'What ended @’s worst date?', planted: 'His mum came to collect him' },
  { you: 'What song would you put on to set the mood?', them: 'What song would @ put on to set the mood?', planted: 'The Shipping Forecast' },
  { you: 'What would your stripper name be?', them: 'What would @’s stripper name be?', planted: 'Gravy Train' },
  { you: 'What’s your drink of bad decisions?', them: 'What’s @’s drink of bad decisions?', planted: 'Warm Malibu' },
  { you: 'What would you least like your mum to find?', them: 'What would @ least like their mum to find?', planted: 'The second drawer down' },
  { you: 'What’s the most trouble you’ve got into on a night out?', them: 'What’s the most trouble @ has got into on a night out?', planted: 'Barred from a garden centre' },
  { you: 'What’s the worst thing to hear in bed?', them: 'What does @ think is the worst thing to hear in bed?', planted: 'Is that the time?' },
  { you: 'What’s your biggest red flag?', them: 'What’s @’s biggest red flag?', planted: 'Still friends with every ex' },
  { you: 'What would get you thrown out of a wedding?', them: 'What would get @ thrown out of a wedding?', planted: 'A speech nobody asked for' },
  { you: 'What’s your worst morning-after excuse?', them: 'What’s @’s worst morning-after excuse?', planted: 'I’ve left the oven on' },
  { you: 'What’s your least sexy habit?', them: 'What’s @’s least sexy habit?', planted: 'Narrating the washing-up' },
]
export const QUESTIONS: readonly Question[] = [...QUESTIONS_CLEAN, ...QUESTIONS_ADULT]

/** Finishes “Who’s most likely to…” */
const LIKELY_CLEAN: readonly string[] = [
  'befriend a pigeon',
  'get a tattoo on a dare',
  'cry at a wedding they weren’t invited to',
  'talk their way out of a parking ticket',
  'turn up with snacks when it matters',
  'survive a week in the woods',
  'accidentally join a cult',
  'run it, and end up in charge',
  'fall asleep at a concert',
  'win a pub quiz on their own',
  'send a text to exactly the wrong person',
  'pick up the phone at three in the morning',
  'adopt a dog before asking anyone',
  'get lost with the map open',
  'become famous for something silly',
  'laugh at the worst possible moment',
  'remember everybody’s birthday',
  'start a fight with a self-checkout',
  'write a strongly worded letter',
  'say “five minutes” from the bath',
  'help you move house without being asked',
  'spend all their money at a car boot sale',
  'be recognised by staff at the chip shop',
  'own up straight away',
  'keep a secret for forty years',
  'forget why they walked into the room',
  'make friends in a queue',
  'cheat at a board game',
  'bring a spreadsheet on holiday',
  'dance before anyone else does',
  'know exactly what to say on a bad day',
  'give a goose a nickname, then regret it',
]

const LIKELY_ADULT: readonly string[] = [
  'text an ex before midnight',
  'send a saucy picture to the family group chat',
  'wake up in the wrong town',
  'have a secret second dating profile',
  'get off with somebody at a funeral',
  'lose their trousers and not notice',
  'be sick in a taxi and tip well',
  'go home with the bouncer',
  'have a drawer they’d want emptied if they died',
  'accidentally like a photo from 2014',
  'suggest strip poker, then lose immediately',
  'flirt their way out of a speeding fine',
  'get caught in the act by a neighbour',
  'marry somebody they met on Tuesday',
  'know the names of everyone in the kebab shop',
  'make noises the whole hotel remembers',
]
export const LIKELY: readonly string[] = [...LIKELY_CLEAN, ...LIKELY_ADULT]

/** Finishes “Which of you…”. Partners answer apart, and score when they agree. */
const WHICH_CLEAN: readonly string[] = [
  'would drive the getaway car',
  'would crack first under questioning',
  'takes longer to get ready',
  'gives better advice',
  'is the bigger baby when ill',
  'would eat the last biscuit without asking',
  'is better in a crisis',
  'tells the longer stories',
  'is more stubborn',
  'apologises first',
  'has the worse taste in music',
  'would last longer without a phone',
  'is more likely to be late',
  'makes the better cup of tea',
  'would win an arm wrestle',
  'laughs at their own jokes more',
  'is the better liar',
  'would lose the loot',
  'has better handwriting',
  'would win at karaoke',
  'worries more',
  'is more competitive',
  'would be the better parent to a parrot',
  'would spend the money first',
  'needs more sleep',
  'would make the plan',
  'would forget the plan',
  'gives the better hugs',
  'would be recognised by a witness',
  'is secretly the soft one',
]
const WHICH_ADULT: readonly string[] = [
  'is the bigger flirt',
  'has the worse taste in partners',
  'would do better as a stripper',
  'has more to hide in their search history',
  'is a worse influence after two drinks',
  'would be the louder neighbour',
  'gives the better kisses, probably',
  'has the more shocking stories',
]
export const WHICH: readonly string[] = [...WHICH_CLEAN, ...WHICH_ADULT]

/** Everybody writes an excuse, and the best one wins votes */
const ALIBIS_CLEAN: readonly string[] = [
  'Why were you found asleep in a shop window?',
  'Why is there a horse in your kitchen?',
  'Why did you leave the wedding through a hedge?',
  'Why are your fingerprints on all 400 yoghurts?',
  'Why were you wearing somebody else’s wetsuit?',
  'Why did you ring the coastguard from a car park?',
  'Why does the museum have you on camera hugging a mummy?',
  'Why did you tell the whole train your name was Admiral Biscuits?',
  'Why is your car full of traffic cones?',
  'Why were you shouting at a swan?',
  'Why did the village fête have to be evacuated?',
  'Why have you got nine identical hats?',
  'Why did you bring a ladder to the cinema?',
  'Why are you banned from the ice rink for life?',
  'Why did you bury a trifle?',
  'Why is the mayor’s portrait now of you?',
  'Why did you arrive at work by canal?',
  'Why were you seen running from a soft play centre?',
  'Why does the zoo want its penguin back?',
  'Why did you applaud at the dentist?',
]
const ALIBIS_ADULT: readonly string[] = [
  'Why are your pants on the war memorial?',
  'Why did the hot tub need a new filter?',
  'Why were you handcuffed before the police arrived?',
  'Why has the hen party taken out a restraining order?',
  'Why is there a whip in your work bag?',
  'Why were you naked in the garden centre?',
  'Why did the vicar ask you to put that away?',
  'Why does the hotel charge you a “noise supplement”?',
  'Why did your life drawing class end in tears?',
  'Why was your webcam on for the whole meeting?',
]
export const ALIBIS: readonly string[] = [...ALIBIS_CLEAN, ...ALIBIS_ADULT]

/** Everyone answers the first question, except the mole, who is quietly asked the second */
const MOLES_CLEAN: readonly (readonly [string, string])[] = [
  ['How many hours could you go without your phone?', 'How many biscuits could you eat in one sitting?'],
  ['How many times a week do you do the washing-up?', 'How many times a day do you look in the mirror?'],
  ['What would you take on a camping trip?', 'What would you take to a job interview?'],
  ['What’s a good present for a grandparent?', 'What’s a good present for a six-year-old?'],
  ['What would you shout at a football match?', 'What would you shout at a burglar?'],
  ['Name something you’d find in a shed', 'Name something you’d find in a haunted house'],
  ['What’s a bad name for a baby?', 'What’s a good name for a goldfish?'],
  ['What would you do if you were invisible for a day?', 'What would you do if you won the lottery?'],
  ['Name something people lie about on their CV', 'Name something people lie about to their dentist'],
  ['What’s a good reason to leave a party early?', 'What’s a good reason to be late for work?'],
  ['How old were you when you learned to ride a bike?', 'How old is too old for a bouncy castle?'],
  ['Name something that’s always sticky', 'Name something you’d never lend to a friend'],
  ['What’s the best thing to eat on a beach?', 'What’s the best thing to eat when you’re ill?'],
  ['How many people came to your last birthday?', 'How many people could you fit in your bathroom?'],
  ['What’s the worst thing to step on barefoot?', 'What’s the worst thing to find in a sandwich?'],
  ['What makes a good neighbour?', 'What makes a good dog?'],
  ['Name something you’d hear at an airport', 'Name something you’d hear at a hospital'],
  ['How much would you pay for a really good coat?', 'How much would you want for eating a worm?'],
]
const MOLES_ADULT: readonly (readonly [string, string])[] = [
  ['What do you look for in a one-night stand?', 'What do you look for in a used car?'],
  ['What would you bring to a naughty weekend?', 'What would you bring to a car boot sale?'],
  ['How many people have you kissed?', 'How many pairs of shoes do you own?'],
  ['What’s a good thing to shout in bed?', 'What’s a good thing to shout at bingo?'],
  ['What’s the worst thing about sharing a bed?', 'What’s the worst thing about flying?'],
  ['Name something that’s better in the dark', 'Name something that’s better the next day'],
  ['What would you wear on a hot date?', 'What would you wear to rob a bank?'],
  ['How long should a first date last?', 'How long should a best man’s speech last?'],
]
export const MOLES: readonly (readonly [string, string])[] = [...MOLES_CLEAN, ...MOLES_ADULT]

/** Finishes “Who here has…”. Answered in secret, then everyone guesses how many said yes. */
const DEEDS_CLEAN: readonly string[] = [
  'pretended not to see somebody they know in a shop',
  'been ill on the day of something they didn’t want to go to',
  'regifted a present',
  'blamed a smell on a dog',
  'waved back at somebody who wasn’t waving at them',
  'eaten something off the floor today, or this week',
  'pretended to have seen a film everyone was talking about',
  'cried at an advert',
  'worn the same socks two days running, this month',
  'locked themselves out and climbed back in',
  'read a message and decided to reply “later”, a month ago',
  'talked to a houseplant',
  'taken a towel, a robe or worse from a hotel',
  'googled themselves this year',
  'fallen over in public and pretended to jog',
  'sung a whole song with completely the wrong words',
  'hidden food from the people they live with',
  'said “you too” to a waiter who said “enjoy your meal”',
  'sent a message about somebody to that somebody',
  'kept a library book for more than a year',
  'practised an argument in the shower and won',
  'told somebody here a lie this week',
]
const DEEDS_ADULT: readonly string[] = [
  'sent a naughty photo',
  'kissed somebody whose name they never learned',
  'faked it',
  'been walked in on',
  'fancied a friend’s partner',
  'skinny-dipped',
  'gone home with somebody purely for the flat',
  'been thrown out of a club',
  'done it outdoors',
  'texted an ex after midnight this year',
  'used the word “daddy” and meant it',
  'been caught by a parent',
  'had a dream about somebody in this game',
  'bought something they’d rather the postman didn’t shake',
  'done the walk of shame in fancy dress',
  'slept with somebody they met that day',
  'kissed two people in one night',
  'fancied somebody at work and dressed for it',
  'fallen asleep at the worst possible moment',
  'told somebody they were single when it was complicated',
  'lied about their number',
  'been attracted to a cartoon',
]
export const DEEDS: readonly string[] = [...DEEDS_CLEAN, ...DEEDS_ADULT]

/** Everybody writes one about the same friend (@), who gets the vote that counts double. Adult rounds only. */
export const HEARTS: readonly string[] = [
  'Write @’s dating profile in one line',
  'What’s the warning label on @?',
  'What will @’s next partner complain about first?',
  'What does @ whisper to seal the deal?',
  'What’s the review after a night with @?',
  'What’s @’s signature move?',
  'What’s written about @ on a toilet wall?',
  'What’s in @’s bedside drawer?',
  'What would @’s adult film be called?',
  'How does @ end every first date?',
  'What’s @’s safe word?',
  'What’s the real reason @ is still blocked by an ex?',
]

/** The photofit round's suspects. Three people draw each one. */
export const SUSPECTS: readonly string[] = [
  'Big Trevor', 'Auntie Knuckles', 'The Biscuit Bandit', 'Slippery Sandra', 'Doctor Elbows', 'The Duchess of Swindon', 'Baby-Face Brian', 'Mad Maureen',
  'Captain Gravy', 'Fingers McGinty', 'The Goose Whisperer', 'Lord Bin-Day', 'Sweaty Pete', 'Granny Lightning', 'The Phantom Plumber', 'Barry Two-Hats',
  'Madame Trousers', 'Kevin the Magnificent', 'The Midnight Milkman', 'Professor Crumbs', 'Nigel From Accounts', 'The Hairy Godmother', 'Disco Linda', 'Uncle Danger',
]

/** What starts each rumour off. @ is one of the players. */
export const RUMOURS: readonly string[] = [
  '@ riding a giant snail to work', '@ arresting a snowman', '@ stuck in a cat flap', '@ winning a fight with a goose', '@ stealing the moon', '@ proposing to a cactus',
  '@ being chased by a sausage', '@ teaching penguins to dance', '@ hiding in a wedding cake', '@ surfing on an ironing board', '@ having tea with a ghost', '@ robbing a bank with a banana',
  '@ living inside a whale', '@ wrestling an octopus', '@ on a date with a robot', '@ stuck up a tree with a cow', '@ as the king of the pigeons', '@ flying away with too many balloons',
  '@ cutting a dinosaur’s hair', '@ sold at a car boot sale', '@ juggling hedgehogs', '@ crying over a dropped ice cream', '@ driving a bus full of sheep', '@ haunting a supermarket',
]

/** Everyone draws the first thing, except the forger, who is quietly asked for the second */
export const FORGERIES: readonly (readonly [string, string])[] = [
  ['a hedgehog', 'a pineapple'], ['a snowman', 'a chess pawn'], ['the sun', 'a sunflower'], ['a spider', 'a crab'], ['a jellyfish', 'an umbrella'], ['a wizard', 'a garden gnome'],
  ['a banana', 'the moon'], ['a ghost', 'an octopus'], ['a doughnut', 'a car tyre'], ['a caterpillar', 'a train'], ['a tree', 'a piece of broccoli'], ['a robot', 'a washing machine'],
  ['a sheep', 'a cloud'], ['a lighthouse', 'a candle'], ['a snail', 'a cinnamon bun'], ['a cactus', 'a hand waving'], ['a hot air balloon', 'a light bulb'], ['a penguin', 'a waiter'],
]

/** What somebody's mugshot gets turned into */
export const DISGUISES: readonly string[] = [
  'a pirate', 'a very old wizard', 'a cat', 'the king', 'a clown on a bad day', 'a vampire', 'a rock star', 'a baby', 'a Viking', 'a werewolf', 'a posh lady', 'an alien',
  'a robot', 'a wrestler', 'a chef who’s been in a fire', 'a Christmas tree', 'a detective', 'a goose', 'a cowboy', 'a zombie', 'a mermaid', 'a superhero', 'a scarecrow', 'a hot dog',
]

/** The shared drawing. Whoever's in the dark is only told the first bit, and has to guess which of the rest it was. */
export const SCENES: readonly { category: string; things: readonly string[] }[] = [
  { category: 'an animal', things: ['a giraffe', 'an elephant', 'a crocodile', 'a kangaroo', 'a flamingo', 'a tortoise'] },
  { category: 'something you eat', things: ['a hamburger', 'an ice cream', 'a slice of pizza', 'a fried egg', 'a birthday cake', 'a pineapple'] },
  { category: 'a way to get about', things: ['a bicycle', 'a helicopter', 'a tractor', 'a sailing boat', 'a skateboard', 'a submarine'] },
  { category: 'a building', things: ['a castle', 'a windmill', 'a lighthouse', 'an igloo', 'a church', 'the Eiffel Tower'] },
  { category: 'something in the kitchen', things: ['a kettle', 'a toaster', 'a frying pan', 'a cheese grater', 'a fridge', 'a whisk'] },
  { category: 'something you wear', things: ['a top hat', 'a pair of glasses', 'a high heel', 'a bow tie', 'a woolly jumper', 'a welly'] },
  { category: 'a creature that isn’t real', things: ['a dragon', 'a unicorn', 'a mermaid', 'a ghost', 'the Loch Ness monster', 'a one-eyed giant'] },
  { category: 'something that makes a noise', things: ['a guitar', 'a drum kit', 'a trumpet', 'an alarm clock', 'a piano', 'a megaphone'] },
  { category: 'something at the seaside', things: ['a crab', 'a sandcastle', 'a deckchair', 'a shark', 'a palm tree', 'a bucket and spade'] },
  { category: 'something in the garden', things: ['a snail', 'a wheelbarrow', 'a sunflower', 'a watering can', 'a garden gnome', 'a lawnmower'] },
  { category: 'somebody’s job', things: ['a firefighter', 'a chef', 'a clown', 'an astronaut', 'a dentist', 'a judge'] },
  { category: 'something in a bathroom', things: ['a toilet', 'a rubber duck', 'a toothbrush', 'a shower', 'a hairdryer', 'a pair of scales'] },
]

/** What's on the dials, a list for each safe, getting harder to shout across a room */
export const SAFES: readonly (readonly (readonly string[])[])[] = [
  [
    ['13', '30', '14', '40', '15', '50', '16', '60'],
    ['17', '70', '18', '80', '19', '90', '71', '81'],
    ['212', '221', '122', '112', '211', '121', '222', '111'],
  ],
  [
    ['PAIR', 'PEAR', 'BEAR', 'BARE', 'PARE', 'BEER', 'PIER', 'PEER'],
    ['FLOUR', 'FLOWER', 'FLOOR', 'FLAW', 'FOUR', 'FOR', 'FLYER', 'FLUOR'],
    ['WHICH', 'WITCH', 'WHITTLE', 'WITTER', 'TWITCH', 'WHAT', 'WATT', 'WET'],
  ],
  [
    ['BAD DAD', 'DAD BAD', 'BED DAD', 'BAD BED', 'DEAD BED', 'BED DEAD', 'DAD DEAD', 'DEAD DAD'],
    ['RED LORRY', 'YELLOW LORRY', 'RED LOLLY', 'YELLOW LOLLY', 'LORRY RED', 'LOLLY YELLOW', 'LORRY YELLOW', 'LOLLY RED'],
    ['NO, LEFT', 'KNOW LEFT', 'LEFT, NO', 'NO, RIGHT', 'RIGHT, NO', 'KNOW RIGHT', 'WRITE NO', 'WRITE LEFT'],
  ],
]

/** What there is to share, or not */
export const LOOT: readonly string[] = [
  'The Duchess’s pearls', 'A lorry full of cheese', 'The office biscuit fund', 'A suitcase of used fivers', 'The mayor’s good hat', 'A solid gold toilet seat',
  'Nan’s secret savings', 'The raffle prizes', 'A racehorse called Gerald', 'The crown jewels, or a good copy', 'Forty mobility scooters', 'The church roof',
  'A briefcase nobody dares open', 'The last sausage roll', 'A painting of a sad dog', 'The arcade’s two-pence pieces', 'A very old bottle of wine', 'The tooth fairy’s float',
]

export const CLEAN = {
  questions: QUESTIONS_CLEAN.length, likely: LIKELY_CLEAN.length, which: WHICH_CLEAN.length,
  alibis: ALIBIS_CLEAN.length, moles: MOLES_CLEAN.length, deeds: DEEDS_CLEAN.length, hearts: 0,
  suspects: SUSPECTS.length, rumours: RUMOURS.length, forgeries: FORGERIES.length, disguises: DISGUISES.length,
  scenes: SCENES.length, loot: LOOT.length,
}
export const SIZES: typeof CLEAN = {
  questions: QUESTIONS.length, likely: LIKELY.length, which: WHICH.length,
  alibis: ALIBIS.length, moles: MOLES.length, deeds: DEEDS.length, hearts: HEARTS.length,
  suspects: SUSPECTS.length, rumours: RUMOURS.length, forgeries: FORGERIES.length, disguises: DISGUISES.length,
  scenes: SCENES.length, loot: LOOT.length,
}
