'use strict';
const PREMISE = [
  ['shrine', 'A thousand summers ago, the people of Hinode launched one last great firework. It has never finished falling.'],
  ['shrine', 'Every colour in the world is a spark of it, still drifting down. The red of a gate. The blue of a deep breath.'],
  ['neon', 'This summer the last five sparks came to earth, and five people reached out and caught them.'],
  ['palace', 'A spark gives you power. Its price is quiet: you can no longer see its colour. The one you loved most.'],
  ['shrine', 'Whoever carries all five into the sky may light the firework again, and ask for one colour back. So they fight. This is SORAHANA, the flower of the empty sky.'],
];
const TALE = {
  hibari: {
    tag: 'Courier of the firework makers', weapon: 'Matoi, the spinning fire standard', p1: ['Starmine', 'A rocket that bursts on contact'], p2: ['Skyrocket', 'Rising kick wrapped in flame. Beats jump-ins'], sup: ['Thousandth Summer', '千夏大輪'], stats: [4, 5, 3, 3], lost: 'red',
    bio: 'She delivers live shells by hand, at a sprint. She has never dropped one. She has set fire to four hats.', intro: ['My brother built shells with me. Red was his. Every one he ever packed burst red.', 'Then I caught the spark, and red went grey. Now I can’t find him in the sky.', 'Five sparks. One race. I’ve never been late in my life.'],
    end: ['Hibari stands on the top step of the sky with five sparks in her hands, and does not make a wish.', 'She packs them into a shell, the way her brother taught her, and lights the fuse at a dead sprint.', 'It opens without a sound. She can’t tell what colour it is. Then, below, a whole city gasps, and someone shouts: “RED!”', 'She laughs until she cries. She didn’t need to see it. She only needed to deliver it.'],
  },
  bonta: {
    tag: 'Florist of the spring shrine', weapon: 'Kine, a mallet cut from a living cherry', p1: ['Petal Gale', 'A slow whirl of petals that hits again and again'], p2: ['Rootquake', 'Roots erupt under the opponent. Crouch to block'], sup: ['Full Bloom Burial', '満開御礼'], stats: [2, 2, 5, 4], lost: 'pink',
    bio: 'Two metres tall and cries at weddings, including the weddings of strangers. Arranges flowers with a mallet.', intro: ['My cherry tree is four hundred years old. I talk to her each morning.', 'This spring she bloomed, and to me she was the colour of ash. I told her she looked lovely. She knew I was lying.', 'I don’t like hitting people. I will bring everyone flowers afterwards.'],
    end: ['Bonta carries the sparks home in his sleeves, very carefully, like eggs.', 'He buries them among the old tree’s roots and sits down to wait. He is good at waiting.', 'In the morning there are blossoms on the shrine, the street, the sea floor. Everyone can see them but him.', '“What colour are they?” he asks a small girl. She thinks hard. “Like when you’re warm,” she says. He nods. That’s it. That’s exactly it.'],
  },
  nagi: {
    tag: 'Calligrapher of unsent letters', weapon: 'Ōfude, a brush as tall as a door', p1: ['Ink Koi', 'A living brushstroke that swims a wave'], p2: ['Blot Step', 'Sink into ink, surface behind them'], sup: ['The Last Letter', '終筆一閃'], stats: [3, 4, 3, 5], lost: 'turquoise',
    bio: 'People pay him to write what they can’t say. He has never written one of his own.', intro: ['There was one person I meant to write to. Her eyes were the colour of shallow water.', 'I waited for the right words. The spark did not wait for me. Now when I remember her, her eyes are blank paper.', 'One more line. That is all I am asking the sky for.'],
    end: ['At the summit Nagi dips his brush in five sparks at once. The colours refuse to mix. He finds he likes that.', 'He writes across the whole night sky, one letter, in a hand so large it can only be read from very far away.', 'It says: I should have told you sooner. The weather here is good.', 'Days later a reply comes, folded small. He opens it, and the ink is turquoise. He is almost sure of it.'],
  },
  ume: {
    tag: 'Arcade owner, storm-caller', weapon: 'Raigasa, the storm umbrella', p1: ['Thunder Drum', 'Calls lightning onto the opponent’s head'], p2: ['Static Slide', 'A shielded charge that swats projectiles away'], sup: ['Insert Coin: Raijin', '雷神招来'], stats: [5, 4, 3, 2], lost: 'gold',
    bio: 'Seventy-six. Holds the high score on every cabinet in Kiraboshi Row and will not discuss how.', intro: ['Fifty years I’ve run that arcade. When a kid wins, the whole screen goes gold. Best sight there is.', 'Now it goes grey, and I have to guess from their faces.', 'So! Which of you big strong youngsters wants to lose to a grandmother?'],
    end: ['Ume takes one look at the machinery of heaven and says, “Who has been maintaining this?”', 'She opens the panel with a hairpin. She feeds it five sparks and thumps it, once, on the side.', 'JACKPOT, says the sky.', 'Gold falls on the city till dawn. She can’t see it. She sits on the arcade step instead, and watches every single face. Oh, she thinks. That was always the good part.'],
  },
  amara: {
    tag: 'Smith of moonlight', weapon: 'Tsukigata, the crescent greatblade', p1: ['Tidal Pull', 'Drags the opponent into arm’s reach'], p2: ['Lunar Well', 'Sets a small moon that drags and grinds'], sup: ['Eclipse Forge', '月蝕鍛造'], stats: [3, 3, 5, 3], lost: 'violet',
    bio: 'Forges blades from moonlight caught in water. Arm-wrestles the tide on quiet nights. The tide is ahead, 40 to 38.', intro: ['The best steel turns violet for one breath as it cools. In that breath you know if it will hold.', 'I can’t see that breath any more. I sold a blade last month without knowing. It broke in someone’s hand.', 'I won’t guess with other people’s lives. I’ll take the sparks.'],
    end: ['Amara lays the five sparks on her anvil and hammers till the stars complain.', 'She makes no weapon. She makes a small bell, and rings it. The note is perfectly true.', 'She has been listening for it all along: good steel sings. She had only ever watched.', 'She hangs the moon back up, a little straighter than before, and goes home to arm-wrestle the sea.'],
  },
};
// one scene per pairing; speakers by id, works from either side
const PAIRS = {
  'hibari-bonta': [['bonta', 'Hibari! You’re thin. Have you eaten? I brought rice balls.'], ['hibari', 'Bonta, we’re about to fight for the sky.'], ['bonta', 'Yes. So eat first. It’s rude to win against someone hungry.'], ['hibari', '…Is that plum? Okay. Then I’m going to kick you off a mountain.']],
  'hibari-nagi': [['nagi', 'You delivered a letter for me once. You ran. It arrived singed.'], ['hibari', 'It arrived!'], ['nagi', 'The recipient thought the burns were part of the message. It improved the letter considerably.'], ['hibari', 'You’re welcome. Now get out of the road, I’m on a schedule.']],
  'hibari-ume': [['ume', 'You still owe me for the window, Firecracker.'], ['hibari', 'That was nine years ago, Granny Ume!'], ['ume', 'Nine years of interest. I’ll take it in sparks.'], ['hibari', 'Then I’m not holding back because of your knees!'], ['ume', 'My knees are the last thing you’ll see, dear.']],
  'hibari-amara': [['amara', 'Your standard has a cracked ferrule. It will shear on a hard swing.'], ['hibari', 'It’s been cracked for years. It likes me.'], ['amara', 'After this, bring it to my forge. No charge.'], ['hibari', 'After this you’ll need a rest! But… thanks.']],
  'bonta-nagi': [['bonta', 'Oh, it’s you! You wrote the card for my sister’s wedding. I cried so hard I sat on the cake.'], ['nagi', 'That was the intended reading.'], ['bonta', 'When did you last write something for yourself?'], ['nagi', 'Raise your mallet, please.'], ['bonta', 'All right. But I noticed.']],
  'bonta-ume': [['ume', 'You’re blocking my light, mountain.'], ['bonta', 'Sorry, ma’am. Would you like to stand on my shoulders?'], ['ume', 'I would like to stand on your back. Face down is fine.'], ['bonta', 'You remind me of my grandmother.'], ['ume', 'Did she hit you with an umbrella?'], ['bonta', 'Often.']],
  'bonta-amara': [['amara', 'You could split an anvil with that arm. Why flowers?'], ['bonta', 'An anvil is never happy to see me.'], ['amara', 'Hm. I had not considered the anvil’s side of it.'], ['bonta', 'Loser visits the winner’s garden?'], ['amara', 'Agreed. I hope you have a bench. You’ll need it.']],
  'nagi-ume': [['nagi', 'Madam, I would prefer not to strike an elder.'], ['ume', 'Everyone prefers that. It has never once helped them.'], ['nagi', 'Your storm smudges my ink.'], ['ume', 'Then write faster, handsome.']],
  'nagi-amara': [['amara', 'You hold a brush like a blade.'], ['nagi', 'You hold a blade like a question.'], ['amara', 'Then here is the question. What did it take from you?'], ['nagi', 'The colour of someone’s eyes. And you?'], ['amara', 'The colour that keeps people safe.'], ['nagi', 'Ah. Then I’m sorry for what comes next.']],
  'ume-amara': [['ume', 'Look at you! What do they feed you up there on the moon?'], ['amara', 'Iron. Discipline. Dumplings.'], ['ume', 'I sell dumplings. Two for one on a Thursday.'], ['amara', 'It is Thursday.'], ['ume', 'So it is! Quickly then, before they get cold.']],
};
const MUSAI = {
  pre: ['The last step of the sky is grey. The gate, the clouds, your own two hands.', 'Someone is waiting there with your face. It has no colour at all.'],
  hibari: [['musai', 'You run so nobody sees you looking for him.'], ['hibari', 'You run as fast as I do. So you’ve been looking too.'], ['musai', 'I am everything you couldn’t see. Give me the sparks, and stop.'], ['hibari', 'Not in my job description.']],
  bonta: [['musai', 'You told her she looked lovely. It was a lie.'], ['bonta', 'It was not. I just couldn’t see it that day.'], ['musai', 'What use is a florist without colour?'], ['bonta', 'You look lonely. Come here. I’ll be as gentle as I can.']],
  nagi: [['musai', 'You have written ten thousand letters to avoid one.'], ['nagi', 'Ten thousand and eleven.'], ['musai', 'I am the page you left blank.'], ['nagi', 'Then hold still.']],
  ume: [['musai', 'You are old. The screen goes dark for everyone.'], ['ume', 'And then what does it say, love?'], ['musai', '…CONTINUE?'], ['ume', 'Ha! That’s my cabinet you’re quoting. In you go.']],
  amara: [['musai', 'A smith who cannot see her steel. One blade broke. More will.'], ['amara', 'Yes. I think of it daily.'], ['musai', 'Then put the hammer down.'], ['amara', 'No. I’ll learn to listen instead. You first.']],
};
const WINQ = { hibari: ['Delivered! Sign here.', 'Too slow. Try the stairs next time.'], bonta: ['Good fight. These are for you.', 'Mind the petals, they’re slippery.'], nagi: ['Full stop.', 'I’d call that a strong closing line.'], ume: ['New high score. Next!', 'Insert coin and try again, dear.'], amara: ['You held. For a while.', 'Good metal. Needs more fire.'] };
const LAST = { hibari: 'Hibari', bonta: 'Bonta', nagi: 'Nagi', ume: 'Ume', amara: 'Amara', musai: 'Musai' };
const RUN = { hibari: ['bonta', 'ume', 'nagi', 'amara'], bonta: ['nagi', 'hibari', 'amara', 'ume'], nagi: ['ume', 'amara', 'bonta', 'hibari'], ume: ['hibari', 'nagi', 'amara', 'bonta'], amara: ['bonta', 'nagi', 'hibari', 'ume'] };
const HOME = { hibari: 'shrine', bonta: 'shrine', nagi: 'palace', ume: 'neon', amara: 'palace' };
