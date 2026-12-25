/* curriculum.js — what is taught and in which order.
   Follows the English systematic synthetic phonics progression (Letters and Sounds Phases 2–5),
   then the Year 1 spelling rules and common exception words, ending Year-2 ready.
   Pure data plus the sound-button segmenter. */
(function (root) {
  'use strict';

  const STAGES = [
    { name: 'Reception · Phase 2', he: 'Reception (כיתת קבלה, גיל 4–5) · שלב 2 – צלילים ראשונים ומילות CVC' },
    { name: 'Reception · Phase 3', he: 'Reception · שלב 3 – דיגרפים ותנועות ארוכות' },
    { name: 'Reception · Phase 4', he: 'סוף Reception · שלב 4 – צרורות עיצורים, מוכנות ל-Year 1' },
    { name: 'Year 1 · Phase 5', he: 'Year 1 · שלב 5 – איותים חלופיים ו-split digraphs' },
    { name: 'Year 1 → Year 2', he: 'סוף Year 1 – סיומות, מילים חריגות ומשפטים. מוכנות ל-Year 2' }
  ];

  /* grapheme id → keyword + picture. l = the letters when the id is not the spelling. */
  const GR = {
    s: ['sun', '☀️'], a: ['ant', '🐜'], t: ['tap', '🚰'], p: ['pig', '🐷'], i: ['insect', '🐞'], n: ['net', '🥅'], m: ['map', '🗺️'], d: ['dog', '🐶'],
    g: ['goat', '🐐'], o: ['octopus', '🐙'], c: ['cat', '🐱'], k: ['kite', '🪁'], ck: ['duck', '🦆'], e: ['egg', '🥚'], u: ['umbrella', '☂️'], r: ['rat', '🐀'],
    h: ['hat', '🎩'], b: ['bus', '🚌'], f: ['fox', '🦊'], l: ['leg', '🦵'], ff: ['puff', '💨'], ll: ['bell', '🔔'], ss: ['kiss', '💋'],
    j: ['jam', '🍓'], v: ['van', '🚐'], w: ['web', '🕸️'], x: ['box', '📦'], y: ['yo-yo', '🪀'], z: ['zip', '🤐'], zz: ['buzz', '🐝'], qu: ['queen', '👑'],
    ch: ['chips', '🍟'], sh: ['ship', '🚢'], th: ['thumb', '👍'], ng: ['ring', '💍'],
    ai: ['rain', '🌧️'], ee: ['bee', '🐝'], igh: ['night', '🌙'], oa: ['boat', '⛵'], oo: ['moon', '🌕'], ar: ['car', '🚗'], or: ['fork', '🍴'],
    ur: ['surf', '🏄'], ow: ['cow', '🐮'], oi: ['coin', '🪙'], ear: ['ear', '👂'], air: ['chair', '🪑'], er: ['ladder', '🪜'],
    ay: ['tray', '🍽️'], ou: ['cloud', '☁️'], ie: ['pie', '🥧'], ea: ['sea', '🌊'], oy: ['toy', '🧸'], ir: ['bird', '🐦'], ue: ['glue', '🧴'], aw: ['paw', '🐾'],
    wh: ['wheel', '🛞'], ph: ['phone', '📱'], ew: ['screw', '🔩'], oe: ['toe', '🦶'], au: ['launch', '🚀'], ey: ['key', '🔑'],
    a_e: ['cake', '🎂'], e_e: ['these', '👉'], i_e: ['kite', '🪁'], o_e: ['bone', '🦴'], u_e: ['cube', '🧊'], tch: ['catch', '🤾'],
    tt: ['letter', '✉️'], dd: ['ladder', '🪜'], mm: ['hammer', '🔨'], nn: ['dinner', '🍽️'], pp: ['puppy', '🐶'], bb: ['rabbit', '🐰'], gg: ['egg', '🥚'], rr: ['berry', '🫐']
  };
  const VOWEL_GR = new Set(['a', 'e', 'i', 'o', 'u', 'ai', 'ee', 'igh', 'oa', 'oo', 'ar', 'or', 'ur', 'ow', 'oi', 'ear', 'air', 'er', 'ay', 'ou', 'ie', 'ea', 'oy', 'ir', 'ue', 'aw', 'ew', 'oe', 'au', 'ey', 'a_e', 'e_e', 'i_e', 'o_e', 'u_e']);

  const W = s => s.trim().split(/\s+/);
  const UNITS = [
    { stage: 0, title: 's a t p', gr: W('s a t p'), words: W('at sat pat tap sap'), tricky: [], sent: [], alien: W('tas pab') },
    { stage: 0, title: 'i n m d', gr: W('i n m d'), words: W('it in is an am and pin tin sit pit nip pan nap tan man mat map dad sad dim dip did mad'), tricky: W('I the'),
      sent: ['I am Sam.', 'Dad is sad.', 'A man sat.', 'It is a pin.', 'Tap it.', 'I sit in a tin.'], alien: W('nid dap mip pim') },
    { stage: 0, title: 'g o c k', gr: W('g o c k'), words: W('got on not dog pot top cot cap cat can cod kid kit dig pig gap tag nod dot mop pop'), tricky: W('to no'),
      sent: ['A dog can dig.', 'I pat a cat.', 'Sam got a pot.', 'The kid sat on a mat.', 'A pig is not a dog.', 'No, not a cod.'], alien: W('gop cag dok pog mig') },
    { stage: 0, title: 'ck e u r', gr: W('ck e u r'), words: W('kick sock sack duck pick pack neck get pet ten net pen peg men up mum run mug cup sun mud rat rip red rug rock'), tricky: W('go into'),
      sent: ['Mum can run.', 'The duck is in the mud.', 'Get a red pen.', 'A rat sat on a rock.', 'I go up.', 'Ten men ran.', 'Pick up the sock.', 'The sun is up.'], alien: W('teck rud sep nuck') },
    { stage: 0, title: 'h b f l · ff ll ss', gr: W('h b f l ff ll ss'), caps: 'SATPIN',
      words: W('had him hit hot hat hug hen but big bed bus bag bat bug if off fit fun fog fan puff huff leg lap lot let bell fill doll tell hill less hiss mess boss fuss kiss'), tricky: W('of'),
      sent: ['A big red bus.', 'The hen sat on a hill.', 'I had a hot bun.', 'Ben has a bat.', 'Tell him to get up.', 'The doll is in the bag.', 'A bug bit his leg.', 'Dad fell off the bed.'], alien: W('fub hib boff luss heff') },

    { stage: 1, title: 'j v w x', gr: W('j v w x'), caps: 'MDGOCK', words: W('jam jet jog jug van vet win wet web wig will mix fix box fox six wax'), tricky: W('he she'),
      sent: ['The fox is in a box.', 'She will win.', 'He got wet.', 'Jam on a bun.', 'Six men in a van.', 'Mix it up.', 'He can fix the jet.'], alien: W('jix vop wem jub vux') },
    { stage: 1, title: 'y z zz qu', gr: W('y z zz qu'), caps: 'EURHBFL', words: W('yes yet yell yum zip zap buzz fizz quiz quit quick quack'), tricky: W('we me be'),
      sent: ['Yes, we can.', 'The duck will quack.', 'A bug can buzz.', 'Zip it up.', 'Be quick!', 'Let me zip the bag.', 'We will not quit.'], alien: W('yab zeck quab zim yox quep') },
    { stage: 1, title: 'ch sh th ng', gr: W('ch sh th ng'), caps: 'JVWXYZQ',
      words: W('chip chop chin chat much rich such ship shop shed shell fish wish dish cash rush this that them then with thin thick moth ring king long song sing wing bang hang pink sink think'), tricky: W('was you'),
      sent: ['This is a fish.', 'The king has a ring.', 'I wish I had a ship.', 'Sing a long song.', 'She was in the shop.', 'Fish and chips!', 'That moth is big.', 'You can sing with me.', 'I think it is pink.'], alien: W('chab shup thim zong chog sheck quing') },
    { stage: 1, title: 'ai ee igh oa', gr: W('ai ee igh oa'),
      words: W('rain wait tail mail pain sail main see feet bee week deep keep seed sheep queen high night light right sight might fight boat coat goat road soap toad loaf coach'), tricky: W('they all'),
      sent: ['The queen has a coat.', 'I see a sheep.', 'Wait in the rain.', 'A goat on the road.', 'It is night.', 'They all got wet.', 'The light is high up.', 'A toad sat in a boat.', 'Keep to the right.'], alien: W('vaim feeb thoat chaip weeg shoam jigh naip') },
    { stage: 1, title: 'oo ar or', gr: W('oo ar or'),
      words: W('moon zoo food boot room pool cool soon roof book look foot cook good wood hook took car park farm dark hard card shark arm jar for fork corn born torn short sort horn'), tricky: W('are my'),
      sent: ['Look at the moon.', 'My car is in the car park.', 'A shark is in the pool.', 'We are at the zoo.', 'I took a good book.', 'It is dark at night.', 'A fork is for food.', 'Cook the food soon.'], alien: W('zoop jark vorn choop tharn gorp foon yark') },
    { stage: 1, title: 'ur ow oi ear air er', gr: W('ur ow oi ear air er'),
      words: W('fur burn turn hurt surf curl church cow now how down town owl coin oil boil soil join foil ear hear near dear year fear beard air hair fair pair chair hammer letter ladder dinner summer river boxer better'), tricky: W('her'),
      sent: ['The cow is in the town.', 'I can hear an owl.', 'Sit down on the chair.', 'Her hair is long.', 'It is hot in summer.', 'Turn the coin.', 'We had fish for dinner.', 'How are you now?', 'A letter for you.'], alien: W('murb voip zair thurp fow shoin quair') },

    { stage: 2, title: 'Blends at the end', gr: [],
      words: W('went tent hand land sand band milk help jump lamp camp bump nest best rest vest west just must dust lost cost gift lift soft left belt melt felt wind pond bend desk tusk shelf chest toast paint roast'), tricky: W('said have like so'),
      sent: ['We went to the pond.', 'I can jump on the sand.', 'Help me lift the tent.', 'I like toast and milk.', 'The best gift is a hug.', 'She said yes.', 'I have lost my belt.', 'It is so soft.', 'A lamp is on the desk.'], alien: W('jelt fimp hend zomp ruft yilk') },
    { stage: 2, title: 'Blends at the start', gr: [],
      words: W('stop spot step swim frog from flag flat clap club crab drum drop drip grab grin plan plum sled slip slug smell snap snip trip trap twin glad pram skip spin spoon green train sleep sweet start brush crash fresh tree star snail'), tricky: W('do some come were'),
      sent: ['The frog can swim.', 'Stop the train!', 'A green crab.', 'Clap and spin.', 'Come and see the star.', 'Do not step on the slug.', 'I am glad to see you.', 'We were on a trip.', 'Some plums are sweet.', 'A flag is on the ship.'], alien: W('blon stib crem flug trob snep glat prip') },
    { stage: 2, title: 'Longer words', gr: [],
      words: W('stamp crisp drink trunk frost blend stand twist grunt spend crust slept print string spring strong street lunchbox windmill sandpit handstand starlight treetop helper thunder monster printer jumper sister winter'), tricky: W('there little one when out what'),
      sent: ['I slept in a tent.', 'A monster is in the street!', 'My sister is strong.', 'Drink the milk.', 'What is in the lunchbox?', 'There is frost in winter.', 'One little frog.', 'When can we go out?', 'Stand on the step.', 'Crisps for lunch.'], alien: W('strom clund glimp brank splet frund skarp') },

    { stage: 3, title: 'ay ou ie ea', gr: W('ay ou ie ea'),
      words: W('day play say may stay way tray spray crayon out cloud loud found sound round about mouth shout pie tie lie cried tried fried sea eat read seat treat meat team dream beach clean tea'), tricky: W('oh their people'),
      sent: ['We play on the beach.', 'I found a round shell.', 'Eat the pie.', 'A cup of tea.', 'Stay and play with me.', 'A loud sound!', 'I tried to read.', 'Oh, I can see the sea.', 'People shout out loud.', 'Their team is the best.', 'It may rain all day.'], alien: W('zay floud spie bleam jound chay theap') },
    { stage: 3, title: 'oy ir ue aw', gr: W('oy ir ue aw'),
      words: W('boy toy joy enjoy royal girl bird shirt first third dirt skirt stir blue clue glue true rescue argue saw paw raw claw jaw draw yawn lawn crawl straw'), tricky: W('Mr Mrs looked'),
      sent: ['The girl saw a bird.', 'A boy and his toy.', 'Draw a blue bird.', 'I enjoy tea on the lawn.', 'The first clue is true.', 'Mr Fox has a red shirt.', 'Mrs Hill looked at the dog.', 'The cat has a sharp claw.', 'Stir it with a straw.'], alien: W('floy thirb splue vaw zirt gloy snue thawp') },
    { stage: 3, title: 'wh ph ew oe au ey', gr: W('wh ph ew oe au ey'),
      words: W('when which wheel whisper whip phonics dolphin elephant alphabet new few blew chew grew drew flew screw stew toe hoe goes haul launch author key donkey monkey honey chimney valley'), tricky: W('called asked could'),
      sent: ['The dolphin swam in the sea.', 'Which wheel is new?', 'A monkey has the key.', 'The wind blew.', 'He asked for a few chips.', 'I can say the alphabet.', 'The donkey goes up the hill.', 'She called the elephant.', 'Could you whisper?', 'I hurt my toe.'], alien: W('whib phog zew phark gloe yaunt blewt') },
    { stage: 3, title: 'Split digraphs · a-e i-e o-e u-e e-e', gr: W('a_e i_e o_e u_e e_e'),
      words: W('came made make take game same cake name late gate snake plate shape time bike kite five nine ride slide smile white prize bone home nose rope note hope stone those woke phone cube tube huge cute June rule flute tune these theme complete'), tricky: W('here where love once'),
      sent: ['I like to ride my bike.', 'Make a cake at home.', 'The snake came late.', 'Five white kites.', 'I hope you smile.', 'What is the time?', 'These bones are huge.', 'Take the phone home.', 'Where is my flute?', 'I love this game.', 'Here is a note for you.'], alien: W('thrape zome blide phope vute snade twime') },

    { stage: 4, title: 'y at the end · tch · ve', gr: W('tch'),
      words: W('happy funny party family v.e.r.y sunny mummy daddy jelly teddy puppy catch fetch kitchen match hutch stitch witch l.i.ve g.i.ve sketch skin'), tricky: W('says today your by friend school'),
      sent: ['My family is happy.', 'It is very sunny today.', 'Catch the ball.', 'The puppy can fetch.', 'Mummy is in the kitchen.', 'Give it to your friend.', 'I go to school by bus.', 'Daddy says it is funny.', 'A witch at the party!', 'We live by the sea.'], alien: W('snetch blunny gratch voddy quitch') },
    { stage: 4, title: 'Endings · -s -es -ing -ed -er -est · un-', gr: [],
      words: W('cats dogs rocks thanks catches boxes wishes foxes buses kisses hunting hunted hunter buzzing jumping jumped quicker quickest fresher freshest unhappy undo unload unfair unlock football playground farmyard bedroom blackberry'), tricky: W('put push pull full house our'),
      sent: ['The foxes are hunting.', 'We play football in the playground.', 'She jumped on the bed.', 'Unlock the boxes.', 'He is the quickest.', 'Our house is full of toys.', 'Push and pull.', 'It is unfair!', 'I put the dishes in the sink.', 'Thanks for helping me.'], alien: W('blanded frimping snoxes unglip quesher') },
    { stage: 4, title: 'Days of the week', gr: [],
      words: W('Monday Tuesday Wednesday Thursday Friday Saturday Sunday'), whole: true, tricky: W('ask'),
      sent: ['On Monday I go to school.', 'We play football on Saturday.', 'Today is Friday.', 'It is Tuesday today.', 'See you on Wednesday.', 'I swim on Thursday.', 'Ask a friend to come on Sunday.'], alien: W('snetch thrape floy glimp') },
    { stage: 4, title: 'Year 2 ready · sentences', gr: [],
      words: W('playing played helped looking rained friends teacher children morning birthday garden market'), tricky: W('because'),
      sent: ['Can you see the moon?', 'I like jam and toast.', 'What day is it today?', 'My friend has a blue kite.', 'We went to the beach.', 'Is your house near the park?', 'The queen lives in a big house.', 'I love my mum and dad.', 'Shall we play a game?', 'It rained all day on Sunday.'], alien: W('strom phope blunny quesher zirt') }
  ];
  UNITS.forEach((u, i) => { u.i = i; u.id = 'u' + String(i + 1).padStart(2, '0'); });

  /* Tricky / common exception words are read and spelled whole: no sound buttons. */
  const TRICKY = new Set();
  UNITS.forEach(u => u.tricky.forEach(w => TRICKY.add(w.toLowerCase())));
  /* Days of the week and similar are learnt whole too. */
  const WHOLE = new Set();
  UNITS.forEach(u => { if (u.whole) u.words.forEach(w => WHOLE.add(w.toLowerCase())); });

  const EMOJI = {
    tap: '🚰', pin: '📌', tin: '🥫', man: '👨', map: '🗺️', dad: '👨‍👧', sad: '😢', dog: '🐶', pot: '🍲', cot: '🛏️', cap: '🧢', cat: '🐱', can: '🥫', kid: '🧒', dig: '⛏️', pig: '🐷', mop: '🧹',
    sock: '🧦', duck: '🦆', neck: '🦒', pet: '🐹', ten: '🔟', net: '🥅', pen: '🖊️', mum: '👩', run: '🏃', mug: '☕', cup: '🥤', sun: '☀️', rat: '🐀', red: '🔴', rock: '🪨',
    hot: '🔥', hat: '🎩', hug: '🤗', hen: '🐔', bed: '🛏️', bus: '🚌', bag: '👜', bat: '🦇', bug: '🐛', fog: '🌫️', leg: '🦵', bell: '🔔', doll: '🪆', hill: '⛰️', kiss: '💋',
    jam: '🍓', jet: '✈️', van: '🚐', web: '🕸️', box: '📦', fox: '🦊', six: '6️⃣', zip: '🤐', quack: '🦆', quiz: '❓',
    chip: '🍟', chin: '🧔', ship: '🚢', shop: '🏪', shell: '🐚', fish: '🐟', dish: '🍽️', moth: '🦋', ring: '💍', king: '🤴', song: '🎵', sing: '🎤', sink: '🚰',
    rain: '🌧️', mail: '📬', sail: '⛵', feet: '🦶', bee: '🐝', seed: '🌱', sheep: '🐑', queen: '👑', night: '🌙', light: '💡', boat: '⛵', coat: '🧥', goat: '🐐', road: '🛣️', soap: '🧼', toad: '🐸', loaf: '🍞', coach: '🚌',
    moon: '🌕', zoo: '🦁', food: '🍲', boot: '🥾', pool: '🏊', roof: '🏠', book: '📖', foot: '🦶', cook: '👩‍🍳', wood: '🪵', hook: '🪝', car: '🚗', park: '🏞️', farm: '🚜', card: '🃏', shark: '🦈', arm: '💪', jar: '🫙', fork: '🍴', corn: '🌽', horn: '📯',
    burn: '🔥', surf: '🏄', church: '⛪', cow: '🐮', town: '🏘️', owl: '🦉', coin: '🪙', oil: '🛢️', ear: '👂', beard: '🧔', hair: '💇', chair: '🪑', hammer: '🔨', letter: '✉️', ladder: '🪜', dinner: '🍽️', summer: '🏖️', river: '🏞️', boxer: '🥊',
    tent: '⛺', hand: '✋', sand: '🏖️', band: '🎸', milk: '🥛', jump: '🤸', lamp: '💡', camp: '🏕️', nest: '🪺', vest: '🦺', gift: '🎁', belt: '🥋', wind: '🌬️', pond: '🦆', chest: '🧰', toast: '🍞', paint: '🎨',
    stop: '🛑', swim: '🏊', frog: '🐸', flag: '🚩', clap: '👏', crab: '🦀', drum: '🥁', drop: '💧', plum: '🍑', sled: '🛷', slug: '🐌', smell: '👃', twin: '👯', pram: '👶', spoon: '🥄', green: '🟢', train: '🚂', sleep: '😴', sweet: '🍬', brush: '🪥', tree: '🌳', star: '⭐', snail: '🐌',
    stamp: '📮', crisp: '🥔', drink: '🥤', trunk: '🐘', frost: '❄️', string: '🧵', spring: '🌷', strong: '💪', street: '🏙️', lunchbox: '🍱', windmill: '🌬️', thunder: '⛈️', monster: '👹', printer: '🖨️', jumper: '🧶', sister: '👧', winter: '⛄',
    day: '🌞', play: '🛝', tray: '🍽️', spray: '💦', crayon: '🖍️', cloud: '☁️', loud: '🔊', round: '⭕', mouth: '👄', shout: '📣', pie: '🥧', tie: '👔', sea: '🌊', eat: '🍽️', read: '📖', meat: '🍖', team: '👥', dream: '💭', beach: '🏖️', tea: '🫖',
    boy: '👦', toy: '🧸', royal: '👑', girl: '👧', bird: '🐦', shirt: '👕', first: '🥇', third: '🥉', skirt: '👗', blue: '🔵', glue: '🧴', rescue: '🚑', saw: '🪚', paw: '🐾', claw: '🦞', draw: '✏️', yawn: '🥱', straw: '🥤',
    wheel: '🛞', whisper: '🤫', dolphin: '🐬', elephant: '🐘', alphabet: '🔤', chew: '🦷', screw: '🔩', stew: '🍲', toe: '🦶', launch: '🚀', author: '✍️', key: '🔑', monkey: '🐒', honey: '🍯', chimney: '🏠',
    game: '🎲', cake: '🎂', gate: '🚪', snake: '🐍', plate: '🍽️', time: '⏰', bike: '🚲', kite: '🪁', five: '5️⃣', nine: '9️⃣', slide: '🛝', smile: '😊', white: '⚪', prize: '🏆', bone: '🦴', home: '🏠', nose: '👃', rope: '🪢', note: '🎵', stone: '🪨', phone: '📱', cube: '🧊',
    happy: '😀', funny: '🤣', party: '🎉', family: '👨‍👩‍👧', sunny: '☀️', mummy: '👩', daddy: '👨', jelly: '🍮', teddy: '🧸', puppy: '🐶', catch: '🤾', kitchen: '🍳', match: '🔥', witch: '🧙‍♀️',
    cats: '🐱', dogs: '🐶', boxes: '📦', foxes: '🦊', buses: '🚌', football: '⚽', playground: '🛝', bedroom: '🛏️', blackberry: '🫐', unhappy: '😞', unlock: '🔓',
    nap: '😴', pan: '🍳', mad: '😠', pit: '🕳️', tag: '🏷️', men: '👬', up: '⬆️', pack: '🎒', puff: '💨', vet: '👩‍⚕️', win: '🏆', mix: '🥣', fix: '🔧', wax: '🕯️', yes: '✅', yum: '😋',
    chop: '🪓', chat: '💬', rich: '💰', cash: '💵', wish: '🌠', bang: '💥', think: '🤔', see: '👀', week: '📅', wait: '⏳', pain: '🤕', right: '➡️', cool: '😎', good: '👍', look: '🔍', dark: '🌑', down: '⬇️',
    teacher: '👩‍🏫', children: '🧒', morning: '🌅', birthday: '🎂', garden: '🌻', market: '🛒', friends: '👭'
  };

  /* ---------- sound buttons ---------- */
  const MULTI = ['igh', 'ear', 'air', 'tch', 'ch', 'sh', 'th', 'ng', 'ck', 'ff', 'll', 'ss', 'zz', 'qu', 'ai', 'ee', 'oa', 'oo', 'ar', 'or', 'ur', 'ow', 'oi', 'er',
    'ay', 'ou', 'ie', 'ea', 'oy', 'ir', 'ue', 'aw', 'wh', 'ph', 'ew', 'oe', 'au', 'ey', 'tt', 'dd', 'mm', 'nn', 'pp', 'bb', 'gg', 'rr'];
  const RCTRL = new Set(['ar', 'or', 'ur', 'ir', 'er']);
  /* Split a word into graphemes. Returns [{g, at:[letter indexes]}]. A word written with dots (v.e.r.y) is taken as given. */
  function segment(word) {
    const plain = word.replace(/\./g, ''), low = plain.toLowerCase();
    if (TRICKY.has(low) || WHOLE.has(low)) return null;
    const out = [];
    if (word.includes('.')) { let i = 0; word.toLowerCase().split('.').forEach(p => { out.push({ g: p, at: [...p].map((_, k) => i + k) }); i += p.length; }); return out; }
    let i = 0;
    while (i < low.length) {
      let hit = null;
      for (const m of MULTI) {
        if (!low.startsWith(m, i)) continue;
        const next = low[i + m.length] || '';
        if (RCTRL.has(m) && next && 'aeiouyr'.includes(next)) continue;
        hit = m; break;
      }
      const g = hit || low[i];
      out.push({ g, at: [...g].map((_, k) => i + k) }); i += g.length;
    }
    // split digraph: single vowel, one consonant sound, final e
    const n = out.length;
    if (n >= 3 && out[n - 1].g === 'e' && 'aeiou'.includes(out[n - 3].g) && !VOWEL_GR.has(out[n - 2].g)) {
      const v = out[n - 3]; v.g = v.g + '_e'; v.at.push(out[n - 1].at[0]); out.pop();
    }
    return out;
  }
  const plain = w => w.replace(/\./g, '');

  /* Speech recognition hears these as the same word. */
  const HOMOPHONES = {
    i: ['eye', 'aye'], to: ['two', 'too', '2'], no: ['know'], be: ['bee', 'b'], bee: ['be', 'b'], see: ['sea', 'c'], sea: ['see', 'c'], for: ['four', '4'], you: ['u', 'ewe'], are: ['r', 'our'], our: ['hour', 'are'],
    one: ['won', '1'], there: ['their'], their: ['there'], here: ['hear'], hear: ['here'], by: ['buy', 'bye'], so: ['sew', 'sow'], oh: ['o', 'owe'], we: ['wee'], he: ['hee'], me: ['mi'], the: ['thee', 'da', 'duh'],
    ten: ['10'], six: ['6', 'sicks'], five: ['5'], nine: ['9'], in: ['inn'], not: ['knot'], but: ['butt'], an: ['anne', 'ann'], and: ['an', 'end'], sun: ['son'], red: ['read'], read: ['red', 'reed'], tail: ['tale'],
    mail: ['male'], pain: ['pane'], sail: ['sale'], main: ['mane'], week: ['weak'], night: ['knight'], right: ['write'], sight: ['site'], might: ['mite'], road: ['rode'], wood: ['would'], could: ['cud'], new: ['knew'],
    blue: ['blew'], blew: ['blue'], toe: ['tow'], made: ['maid'], meat: ['meet'], dear: ['deer'], fur: ['fir'], pair: ['pear'], hair: ['hare'], fair: ['fare'], air: ['heir'], hi: ['high'], high: ['hi'], said: ['sed'],
    was: ['wuz'], pat: ['pet'], mum: ['mom'], mummy: ['mommy'], tea: ['t', 'tee'], which: ['witch'], witch: ['which'], whip: ['wip'], flew: ['flu'], grew: ['groo'], hoe: ['ho'], tie: ['thai'], lie: ['lye'], pie: ['pi'],
    way: ['weigh'], may: ['mae'], oil: ['oyl'], owl: ['al'], ear: ['year', 'here'], year: ['ear'], mr: ['mister'], mrs: ['missus', 'misses'], rose: ['rows'], these: ['thiss'], theme: ['theem'], cute: ['qt'], tune: ['toon'],
    or: ['oar'], its: ["it's"], zap: ['sap'], buzz: ['bus'], quiz: ['kwiz'], jam: ['jamb'], wax: ['whacks'], yum: ['young'], nap: ['knap'], nip: ['nipp'], sap: ['zap'], cod: ['cot']
  };

  const api = { STAGES, GR, VOWEL_GR, UNITS, TRICKY, WHOLE, EMOJI, HOMOPHONES, segment, plain };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Curriculum = api;
})(typeof window !== 'undefined' ? window : globalThis);
