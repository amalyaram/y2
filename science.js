/* science.js — Year 1 science as English primary schools teach it: plants, animals including humans,
   everyday materials, seasonal changes. Each topic has a short spoken film, picture questions made fresh
   each time from tables of facts, and a few key words to write with the pencil.
   A film is a list of steps {say, draw(stage)}; a question is plain data {ask, pic, name, plant, opts:[{e,t}], right, yes}. */
(function (root) {
  'use strict';

  const shuffle = (rnd, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const some = (rnd, a, n) => shuffle(rnd, a).slice(0, n);
  const one = (rnd, a) => a[Math.floor(rnd() * a.length)];
  const an = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const many = w => w === 'fish' ? 'fish' : w + 's';
  const T = t => ({ t });
  /* Build a question: the right answer is mixed in among the wrong ones. */
  function Q(rnd, ask, right, wrong, more) {
    const opts = shuffle(rnd, [right].concat(wrong));
    return Object.assign({ ask, opts, right: opts.indexOf(right) }, more);
  }
  const fact = (id, make) => ({ id, make });

  /* ---------- tables ---------- */
  const A = (e, t, g) => ({ e, t, g });
  const BEASTS = [A('🐶', 'dog', 'mammal'), A('🐱', 'cat', 'mammal'), A('🐮', 'cow', 'mammal'), A('🐘', 'elephant', 'mammal'), A('🐒', 'monkey', 'mammal'), A('🐰', 'rabbit', 'mammal'), A('🐴', 'horse', 'mammal'), A('🐋', 'whale', 'mammal'),
    A('🦆', 'duck', 'bird'), A('🦉', 'owl', 'bird'), A('🐧', 'penguin', 'bird'), A('🐔', 'hen', 'bird'), A('🦅', 'eagle', 'bird'), A('🦜', 'parrot', 'bird'),
    A('🐠', 'clownfish', 'fish'), A('🦈', 'shark', 'fish'), A('🐟', 'trout', 'fish'),
    A('🐍', 'snake', 'reptile'), A('🐢', 'tortoise', 'reptile'), A('🦎', 'lizard', 'reptile'), A('🐊', 'crocodile', 'reptile'),
    A('🐸', 'frog', 'amphibian')];
  const GROUPS = ['mammal', 'bird', 'fish', 'reptile', 'amphibian'];
  const GROUP_SIGN = { mammal: ['have fur or hair, and feed their babies milk', 'Mammals have fur or hair, and feed their babies milk.'], bird: ['have feathers, wings and a beak', 'Birds have feathers, wings and a beak.'],
    fish: ['live in water and breathe with gills', 'Fish live in water and breathe with gills.'], reptile: ['have dry, scaly skin', 'Reptiles have dry, scaly skin.'], amphibian: ['live in water and on land, with smooth wet skin', 'Amphibians live in water and on land.'] };
  const EATERS = [A('🦁', 'lion', 'carnivore'), A('🐯', 'tiger', 'carnivore'), A('🦈', 'shark', 'carnivore'), A('🦅', 'eagle', 'carnivore'), A('🐊', 'crocodile', 'carnivore'), A('🐺', 'wolf', 'carnivore'),
    A('🐮', 'cow', 'herbivore'), A('🐰', 'rabbit', 'herbivore'), A('🐑', 'sheep', 'herbivore'), A('🐴', 'horse', 'herbivore'), A('🐘', 'elephant', 'herbivore'), A('🦒', 'giraffe', 'herbivore'),
    A('🐻', 'bear', 'omnivore'), A('🐷', 'pig', 'omnivore'), A('🐔', 'hen', 'omnivore'), A('🦡', 'badger', 'omnivore')];
  const DIETS = ['carnivore', 'herbivore', 'omnivore'], FOOD = { carnivore: 'meat', herbivore: 'plants', omnivore: 'plants and meat' };
  const PARTS = [A('👁️', 'eye'), A('👂', 'ear'), A('👃', 'nose'), A('👄', 'mouth'), A('👅', 'tongue'), A('✋', 'hand'), A('🦶', 'foot'), A('🦵', 'leg'), A('💪', 'arm'), A('🦷', 'tooth')];
  const SENSES = [{ part: 'eye', many: 'eyes', verb: 'see', e: '🌈', thing: 'a rainbow' }, { part: 'ear', many: 'ears', verb: 'hear', e: '🎵', thing: 'music' }, { part: 'nose', many: 'nose', verb: 'smell', e: '🌹', thing: 'a rose' },
    { part: 'tongue', many: 'tongue', verb: 'taste', e: '🍓', thing: 'a strawberry' }, { part: 'hand', many: 'hands', verb: 'feel', e: '🧸', thing: 'a soft teddy' }];
  const THINGS = [A('🪑', 'chair', 'wood'), A('🚪', 'door', 'wood'), A('✏️', 'pencil', 'wood'), A('🪵', 'log', 'wood'),
    A('🔑', 'key', 'metal'), A('🥄', 'spoon', 'metal'), A('🔧', 'spanner', 'metal'), A('🪙', 'coin', 'metal'),
    A('🪟', 'window', 'glass'), A('💡', 'light bulb', 'glass'), A('🔍', 'magnifying glass', 'glass'),
    A('🧴', 'shampoo bottle', 'plastic'), A('🪣', 'bucket', 'plastic'), A('🪥', 'toothbrush', 'plastic'),
    A('🧦', 'sock', 'fabric'), A('👕', 'T-shirt', 'fabric'), A('🧣', 'scarf', 'fabric'),
    A('📖', 'book', 'paper'), A('📰', 'newspaper', 'paper'), A('📦', 'cardboard box', 'paper')];
  const STUFF = ['wood', 'metal', 'glass', 'plastic', 'fabric', 'paper'];
  const P = (e, t) => ({ e, t });
  const PROPS = [
    { id: 'soft', ask: 'Which one is soft?', yes: 'Yes. That one is soft.', right: [P('🧸', 'teddy'), P('🧣', 'scarf')], wrong: [P('🪨', 'rock'), P('🔑', 'key'), P('🧱', 'brick'), P('🥄', 'spoon')] },
    { id: 'hard', ask: 'Which one is hard?', yes: 'Yes. That one is hard.', right: [P('🪨', 'rock'), P('🧱', 'brick')], wrong: [P('🧸', 'teddy'), P('🧦', 'sock'), P('🧽', 'sponge'), P('🧣', 'scarf')] },
    { id: 'clear', ask: 'Which one can you see through?', yes: 'Glass is see-through. We say it is transparent.', right: [P('🪟', 'window')], wrong: [P('🚪', 'door'), P('📖', 'book'), P('🧱', 'brick'), P('🪵', 'log')] },
    { id: 'dry', ask: 'Which one is waterproof?', yes: 'It keeps the water out. It is waterproof.', right: [P('☂️', 'umbrella'), P('🥾', 'welly boot')], wrong: [P('🧦', 'sock'), P('📰', 'newspaper'), P('🧻', 'tissue'), P('🧽', 'sponge')] },
    { id: 'soak', ask: 'Which one soaks up water?', yes: 'It soaks up water. It is absorbent.', right: [P('🧽', 'sponge'), P('🧻', 'tissue')], wrong: [P('☂️', 'umbrella'), P('🔑', 'key'), P('🪟', 'window'), P('🥄', 'spoon')] },
    { id: 'shiny', ask: 'Which one is shiny?', yes: 'Metal is shiny.', right: [P('🥄', 'spoon'), P('🔑', 'key'), P('🪙', 'coin')], wrong: [P('🪵', 'log'), P('🧦', 'sock'), P('📦', 'cardboard box'), P('🧱', 'brick')] },
    { id: 'stretch', ask: 'Which one is stretchy?', yes: 'Yes. A balloon stretches.', right: [P('🎈', 'balloon')], wrong: [P('🪨', 'rock'), P('🔑', 'key'), P('🧱', 'brick'), P('🪑', 'chair')] },
    { id: 'bend', ask: 'Which one can you bend?', yes: 'Yes. That one bends easily.', right: [P('📰', 'newspaper'), P('🧣', 'scarf')], wrong: [P('🧱', 'brick'), P('🪨', 'rock'), P('🔧', 'spanner'), P('🪟', 'window')] }
  ];
  const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
  const SEASON_PIC = { spring: ['🌷 🐣', '🌱 🐑', '🌸 🐥'], summer: ['☀️ 🏖️', '🍦 😎', '🌻 🍉'], autumn: ['🍂 🎃', '🍁 🌰', '🍄 🍂'], winter: ['❄️ ⛄', '🧤 🧣', '🌨️ 🛷'] };
  const SKY = [A('☀️', 'sunny'), A('🌧️', 'rainy'), A('🌬️', 'windy'), A('🌨️', 'snowy'), A('☁️', 'cloudy'), A('⛈️', 'stormy'), A('🌫️', 'foggy')];

  /* ---------- drawing shared by films and questions ---------- */
  const PLANT_PARTS = ['roots', 'stem', 'leaf', 'flower'];
  const ARROW = { roots: [382, 405, '👉'], stem: [566, 318, '👈'], leaf: [366, 272, '👉'], flower: [408, 160, '👉'] };
  /* A flowering plant in its soil. show: which parts are drawn; hi: one part to point at (the rest fade). */
  function plant(s, show, hi) {
    const on = p => show.includes(p), cls = p => 'pl ' + p + (hi ? (hi === p ? ' hi' : ' dim') : '');
    s.el('rect', { x: 330, y: 340, width: 340, height: 124, rx: 14, class: 'pl soil' });
    if (on('roots')) { const g = s.pop(s.el('g', { class: cls('roots') })); ['M500 340C490 380 450 390 436 432', 'M500 340C505 390 498 420 506 452', 'M500 340C515 375 555 390 566 428', 'M492 370C480 385 470 392 462 402', 'M508 372C525 388 532 396 540 410'].forEach(d => s.el('path', { d }, g)); }
    if (on('stem')) s.pop(s.el('path', { d: 'M500 340C496 290 504 240 500 190', class: cls('stem') }));
    if (on('leaf')) { const g = s.pop(s.el('g', { class: cls('leaf') })); s.el('ellipse', { cx: 452, cy: 272, rx: 48, ry: 20, transform: 'rotate(24 452 272)' }, g); s.el('ellipse', { cx: 548, cy: 240, rx: 48, ry: 20, transform: 'rotate(-24 548 240)' }, g); }
    if (on('flower')) { const g = s.pop(s.el('g', { class: cls('flower') })); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; s.el('circle', { cx: 500 + Math.cos(a) * 34, cy: 160 + Math.sin(a) * 34, r: 24, class: 'petal' }, g); } s.el('circle', { cx: 500, cy: 160, r: 22, class: 'eye' }, g); }
    if (hi) s.pic('arrow', ARROW[hi][0], ARROW[hi][1], ARROW[hi][2], 46);
  }
  /* n columns across the stage: a heading and pictures under it. */
  const colX = (i, n) => 500 + (i - (n - 1) / 2) * (900 / n);
  function stack(s, i, n, title, pics) {
    const x = colX(i, n);
    s.text('h' + i, x, 150, title, n > 4 ? 'mv-cap small' : 'mv-cap');
    pics.forEach((e, k) => s.pic('p' + i + '_' + k, x, 225 + k * 86, e, 62));
  }
  const head = (s, str) => s.text('head', 500, 74, str, 'mv-head');

  /* ---------- topics ---------- */
  const TOPICS = [
    { id: 'plants', title: 'Parts of a plant', he: 'חלקי הצמח – שורשים, גבעול, עלים, פרח', pic: '🌱',
      words: [['root', ''], ['stem', ''], ['leaf', '🍃'], ['flower', '🌼'], ['tree', '🌳'], ['seed', '🌰']],
      film: () => [
        { say: 'This is a plant. Let\'s meet its parts.', draw: s => { head(s, 'Parts of a plant'); plant(s, ['stem', 'leaf', 'flower', 'roots']); } },
        { say: 'The roots grow down into the soil. They hold the plant still, and they drink up water.', draw: s => { s.clear(); head(s, 'Parts of a plant'); plant(s, PLANT_PARTS, 'roots'); s.text('l', 780, 410, 'roots'); } },
        { say: 'The stem holds the plant up. It carries water to the leaves.', draw: s => { s.clear(); head(s, 'Parts of a plant'); plant(s, PLANT_PARTS, 'stem'); s.text('l', 780, 320, 'stem'); } },
        { say: 'The leaves catch the sunlight. They make food for the plant.', draw: s => { s.clear(); head(s, 'Parts of a plant'); plant(s, PLANT_PARTS, 'leaf'); s.text('l', 780, 260, 'leaf'); } },
        { say: 'The flower makes seeds. Its bright petals bring the bees.', draw: s => { s.clear(); head(s, 'Parts of a plant'); plant(s, PLANT_PARTS, 'flower'); s.text('l', 780, 165, 'flower'); s.pic('bee', 610, 130, '🐝', 44); } },
        { say: 'A tree is a plant too. Its thick, woody stem is called a trunk.', draw: s => { s.clear(); head(s, 'Trees'); s.pic('t1', 500, 270, '🌳', 190); s.text('l', 500, 440, 'trunk'); } },
        { say: 'Some trees lose their leaves in autumn. They are deciduous. Some stay green all year. They are evergreen.', draw: s => { s.clear(); head(s, 'Trees'); s.pic('t1', 320, 250, '🌳', 150); s.pic('t2', 680, 250, '🌲', 150); s.text('a', 320, 400, 'deciduous'); s.text('b', 680, 400, 'evergreen'); } },
        { say: 'Roots, stem, leaves, flower. Now you know the parts of a plant.', draw: s => { s.clear(); head(s, 'Parts of a plant'); plant(s, PLANT_PARTS); s.text('a', 790, 165, 'flower'); s.text('b', 790, 260, 'leaf'); s.text('c', 790, 320, 'stem'); s.text('d', 790, 410, 'roots'); } }
      ],
      facts: [].concat(
        PLANT_PARTS.map(p => fact('is_' + p, r => Q(r, 'Which part of the plant is this?', T(p), PLANT_PARTS.filter(x => x !== p).map(T), { plant: p, yes: 'Yes. That is the ' + p + '.' }))),
        [['roots', 'Which part drinks up water from the soil?', 'The roots drink up water from the soil.'], ['stem', 'Which part holds the plant up?', 'The stem holds the plant up.'], ['leaf', 'Which part catches the sunlight to make food?', 'The leaves catch the sunlight.'], ['flower', 'Which part makes the seeds?', 'The flower makes the seeds.']]
          .map(([p, ask, yes]) => fact('job_' + p, r => Q(r, ask, T(p), some(r, PLANT_PARTS.filter(x => x !== p), 2).map(T), { yes }))),
        [fact('tree', r => Q(r, 'Tap the tree.', P('🌳', 'tree'), [P('🌷', 'tulip'), P('🌻', 'sunflower'), P('🌿', 'herb')], { yes: 'A tree is a big plant with a trunk.' })),
          fact('trunk', r => Q(r, 'What do we call the thick stem of a tree?', T('trunk'), [T('petal'), T('root')], { pic: '🌳', yes: 'The stem of a tree is called the trunk.' })),
          fact('evergreen', r => Q(r, 'Which tree stays green all year?', P('🌲', 'evergreen'), [P('🌳', 'deciduous')], { yes: 'An evergreen tree keeps its leaves all year.' })),
          fact('deciduous', r => Q(r, 'What do we call a tree that loses its leaves in autumn?', T('deciduous'), [T('evergreen')], { pic: '🍂', yes: 'A deciduous tree loses its leaves in autumn.' })),
          fact('needs', r => Q(r, 'What does a plant need to grow?', T('water and light'), [T('sweets'), T('a blanket')], { pic: '🌱', yes: 'Plants need water and light to grow.' }))]) },

    { id: 'groups', title: 'Animal groups', he: 'קבוצות בעלי חיים – יונקים, עופות, דגים, זוחלים, דו-חיים', pic: '🐾',
      words: [['bird', '🐦'], ['fish', '🐟'], ['frog', '🐸'], ['mammal', '🐶'], ['reptile', '🦎']],
      film: () => [
        { say: 'Scientists sort animals into groups. Let\'s meet five of them.', draw: s => head(s, 'Animal groups') },
        { say: 'Mammals have fur or hair, and feed their babies milk. A dog, a cow, and you!', draw: s => stack(s, 0, 5, 'mammals', ['🐶', '🐮', '🧒']) },
        { say: 'Birds have feathers, wings and a beak. They lay eggs.', draw: s => stack(s, 1, 5, 'birds', ['🦆', '🦉', '🐧']) },
        { say: 'Fish live in water. They have fins and scales, and they breathe with gills.', draw: s => stack(s, 2, 5, 'fish', ['🐠', '🦈', '🐟']) },
        { say: 'Reptiles have dry, scaly skin. Snakes, lizards and tortoises are reptiles.', draw: s => stack(s, 3, 5, 'reptiles', ['🐍', '🦎', '🐢']) },
        { say: 'Amphibians, like frogs, live in water and on land. Their skin is smooth and wet.', draw: s => { stack(s, 4, 5, 'amphibians', ['🐸']); s.text('f4', colX(4, 5), 300, 'water 💧', 'mv-cap small'); s.text('f5', colX(4, 5), 345, 'and land 🌿', 'mv-cap small'); } },
        { say: 'Mammals, birds, fish, reptiles, amphibians. Which group is your favourite?', draw: s => [0, 1, 2, 3, 4].forEach(i => s.bump('h' + i)) }
      ],
      facts: BEASTS.map(b => fact('grp_' + b.t, r => r() < 0.5
        ? Q(r, `Tap the ${b.g}.`, b, some(r, BEASTS.filter(x => x.g !== b.g), 3), { yes: `${cap(an(b.t))} is ${an(b.g)}.` })
        : Q(r, `${cap(an(b.t))} is…`, T(an(b.g)), some(r, GROUPS.filter(g => g !== b.g), 2).map(g => T(an(g))), { pic: b.e, name: b.t, yes: `${cap(an(b.t))} is ${an(b.g)}.` })))
        .concat(GROUPS.map(g => fact('sign_' + g, r => Q(r, `Which animals ${GROUP_SIGN[g][0]}?`, T(many(g)), some(r, GROUPS.filter(x => x !== g), 2).map(x => T(many(x))), { yes: GROUP_SIGN[g][1] })))) },

    { id: 'diets', title: 'What animals eat', he: 'מה אוכלים בעלי חיים – טורפים, צמחונים ואוכלי כל', pic: '🍽️',
      words: [['meat', '🍖'], ['plant', '🌿'], ['food', '🍽️'], ['teeth', '🦷']],
      film: () => [
        { say: 'All animals need food. But they do not all eat the same things.', draw: s => head(s, 'What animals eat') },
        { say: 'A carnivore eats meat. Lions, sharks and eagles are carnivores. They have sharp teeth or beaks.', draw: s => { stack(s, 0, 3, 'carnivores', ['🦁', '🦈', '🦅']); s.text('f0', colX(0, 3), 462, 'meat 🍖', 'mv-cap small'); } },
        { say: 'A herbivore eats plants. Cows, rabbits and giraffes are herbivores.', draw: s => { stack(s, 1, 3, 'herbivores', ['🐮', '🐰', '🦒']); s.text('f1', colX(1, 3), 462, 'plants 🌿', 'mv-cap small'); } },
        { say: 'An omnivore eats plants and meat. Bears and pigs are omnivores. And so are most people!', draw: s => { stack(s, 2, 3, 'omnivores', ['🐻', '🐷', '🧒']); s.text('f2', colX(2, 3), 462, 'both 🍖 🌿', 'mv-cap small'); } },
        { say: 'Carnivore, meat. Herbivore, plants. Omnivore, both.', draw: s => [0, 1, 2].forEach(i => s.bump('h' + i)) }
      ],
      facts: EATERS.map(b => fact('eat_' + b.t, r => r() < 0.5
        ? Q(r, `Tap the ${b.g}.`, b, some(r, EATERS.filter(x => x.g !== b.g), 3), { yes: `${cap(an(b.t))} is ${an(b.g)}. It eats ${FOOD[b.g]}.` })
        : Q(r, `What does ${an(b.t)} eat?`, T(FOOD[b.g]), DIETS.filter(g => g !== b.g).map(g => T(FOOD[g])), { pic: b.e, name: b.t, yes: `${cap(an(b.t))} eats ${FOOD[b.g]}. It is ${an(b.g)}.` })))
        .concat(DIETS.map(g => fact('diet_' + g, r => Q(r, `What do we call an animal that eats ${g === 'omnivore' ? 'plants and meat' : 'only ' + FOOD[g]}?`, T(g), DIETS.filter(x => x !== g).map(T), { yes: `${cap(an(g))} eats ${FOOD[g]}.` })))) },

    { id: 'body', title: 'My body and my senses', he: 'הגוף שלי וחמשת החושים', pic: '👃',
      words: [['eye', '👁️'], ['ear', '👂'], ['nose', '👃'], ['hand', '✋'], ['foot', '🦶'], ['mouth', '👄']],
      film: () => [
        { say: 'You have five senses. They tell you about the world.', draw: s => head(s, 'My five senses') },
        { say: 'You see with your eyes.', draw: s => stack(s, 0, 5, 'see', ['👁️', '🌈']) },
        { say: 'You hear with your ears.', draw: s => stack(s, 1, 5, 'hear', ['👂', '🎵']) },
        { say: 'You smell with your nose.', draw: s => stack(s, 2, 5, 'smell', ['👃', '🌹']) },
        { say: 'You taste with your tongue.', draw: s => stack(s, 3, 5, 'taste', ['👅', '🍓']) },
        { say: 'And you feel with your skin, most of all with your hands.', draw: s => stack(s, 4, 5, 'touch', ['✋', '🧸']) },
        { say: 'See, hear, smell, taste, touch. Five senses.', draw: s => [0, 1, 2, 3, 4].forEach(i => s.bump('h' + i)) }
      ],
      facts: PARTS.map(p => fact('part_' + p.t, r => Q(r, `Tap the ${p.t}.`, p, some(r, PARTS.filter(x => x !== p), 3), { yes: `That is ${an(p.t)}.` })))
        .concat(SENSES.map(z => fact('sense_' + z.verb, r => { const right = PARTS.find(p => p.t === z.part), wrong = some(r, PARTS.filter(p => p !== right && !(z.part === 'tongue' && p.t === 'mouth')), 3);
          return r() < 0.5 ? Q(r, `Which part do you ${z.verb} with?`, right, wrong, { yes: `You ${z.verb} with your ${z.many}.` }) : Q(r, `You ${z.verb} ${z.thing} with your…`, right, wrong, { pic: z.e, yes: `You ${z.verb} with your ${z.many}.` }); })))
        .concat([fact('five', r => Q(r, 'How many senses do you have?', T('five'), [T('two'), T('ten')], { pic: '🖐️', yes: 'You have five senses.' }))]) },

    { id: 'made', title: 'What things are made of', he: 'חומרים – ממה עשויים חפצים: עץ, מתכת, זכוכית, פלסטיק, בד, נייר', pic: '🪵',
      words: [['wood', '🪵'], ['metal', '🔑'], ['glass', '🪟'], ['paper', '📰'], ['plastic', '🪣']],
      film: () => [
        { say: 'A chair is an object. Wood is the material it is made of.', draw: s => { head(s, 'Objects and materials'); s.pic('o', 380, 260, '🪑', 150); s.pic('m', 640, 260, '🪵', 150); s.text('a', 380, 400, 'object'); s.text('b', 640, 400, 'material'); } },
        { say: 'Wood comes from trees. Chairs, doors and pencils are made of wood.', draw: s => { s.clear(); head(s, 'Materials'); stack(s, 0, 5, 'wood', ['🪑', '🚪', '✏️']); } },
        { say: 'Metal is hard and shiny. Keys, spoons and coins are made of metal.', draw: s => stack(s, 1, 5, 'metal', ['🔑', '🥄', '🪙']) },
        { say: 'Glass is hard, and you can see through it. Windows are made of glass.', draw: s => stack(s, 2, 5, 'glass', ['🪟', '💡', '🔍']) },
        { say: 'Plastic is light and can be any colour. Buckets and bottles are often plastic.', draw: s => stack(s, 3, 5, 'plastic', ['🪣', '🧴', '🪥']) },
        { say: 'Fabric is soft. Our clothes are made of fabric.', draw: s => stack(s, 4, 5, 'fabric', ['🧦', '👕', '🧣']) },
        { say: 'Look around you. What is each thing made of?', draw: s => [0, 1, 2, 3, 4].forEach(i => s.bump('h' + i)) }
      ],
      facts: THINGS.map(b => fact('made_' + b.t.replace(/ /g, ''), r => r() < 0.5
        ? Q(r, `Tap the one made of ${b.g}.`, b, some(r, THINGS.filter(x => x.g !== b.g), 3), { yes: `The ${b.t} is made of ${b.g}.` })
        : Q(r, `What is the ${b.t} made of?`, T(b.g), some(r, STUFF.filter(g => g !== b.g), 2).map(T), { pic: b.e, name: b.t, yes: `The ${b.t} is made of ${b.g}.` })))
        .concat([fact('material', r => Q(r, 'Which word is a material?', T(one(r, ['wood', 'metal', 'glass'])), [T('chair'), T('spoon')], { yes: 'A material is what a thing is made of.' })),
          fact('object', r => Q(r, 'Which word is an object?', T(one(r, ['chair', 'spoon', 'window'])), [T('wood'), T('metal')], { yes: 'An object is the thing itself.' }))]) },

    { id: 'props', title: 'Hard, soft, shiny, stretchy', he: 'תכונות של חומרים – קשה, רך, מבריק, שקוף, עמיד במים', pic: '🧸',
      words: [['hard', '🪨'], ['soft', '🧸'], ['shiny', '🥄'], ['smooth', ''], ['rough', '']],
      film: () => [
        { say: 'Materials feel and look different. We call that their properties.', draw: s => head(s, 'Properties of materials') },
        { say: 'A rock is hard. A teddy is soft.', draw: s => { s.pic('a', 160, 220, '🪨', 96); s.pic('b', 320, 220, '🧸', 96); s.text('ta', 160, 310, 'hard', 'mv-cap'); s.text('tb', 320, 310, 'soft', 'mv-cap'); } },
        { say: 'A spoon is shiny. A log is dull.', draw: s => { s.pic('c', 560, 220, '🥄', 96); s.pic('d', 720, 220, '🪵', 96); s.text('tc', 560, 310, 'shiny', 'mv-cap'); s.text('td', 720, 310, 'dull', 'mv-cap'); } },
        { say: 'You can see through a window. It is transparent. You cannot see through a door.', draw: s => { s.clear(); head(s, 'Properties of materials'); s.pic('a', 160, 220, '🪟', 96); s.pic('b', 320, 220, '🚪', 96); s.text('ta', 160, 310, 'see-through', 'mv-cap small'); s.text('tb', 320, 310, 'not see-through', 'mv-cap small'); } },
        { say: 'An umbrella is waterproof. It keeps the rain out. A sponge soaks water up.', draw: s => { s.pic('c', 560, 220, '☂️', 96); s.pic('d', 720, 220, '🧽', 96); s.text('tc', 560, 310, 'waterproof', 'mv-cap small'); s.text('td', 720, 310, 'soaks up', 'mv-cap small'); } },
        { say: 'We pick a material for its job. Glass for a window. Soft fabric for a teddy.', draw: s => s.text('n', 500, 420, 'the right material for the job') }
      ],
      facts: PROPS.map(p => fact('prop_' + p.id, r => Q(r, p.ask, one(r, p.right), some(r, p.wrong, 3), { yes: p.yes })))
        .concat([fact('why_glass', r => Q(r, 'Why are windows made of glass?', T('so we can see through'), [T('because glass is soft'), T('because glass is stretchy')], { pic: '🪟', yes: 'Glass is see-through, so light comes in.' })),
          fact('why_coat', r => Q(r, 'Why is a raincoat waterproof?', T('to keep us dry'), [T('to keep us hungry'), T('to make it heavy')], { pic: '🧥', yes: 'A waterproof coat keeps us dry.' })),
          fact('rock_teddy', r => Q(r, 'Would a teddy made of rock be good to cuddle?', T('no, rock is hard'), [T('yes, rock is soft')], { pic: '🪨', yes: 'Rock is hard. A teddy should be soft.' })),
          fact('opp_hard', r => Q(r, 'What is the opposite of hard?', T('soft'), [T('shiny'), T('wet')], { yes: 'Hard and soft are opposites.' })),
          fact('opp_rough', r => Q(r, 'What is the opposite of rough?', T('smooth'), [T('hard'), T('dull')], { yes: 'Rough and smooth are opposites.' }))]) },

    { id: 'seasons', title: 'The four seasons', he: 'ארבע עונות השנה – אביב, קיץ, סתיו, חורף', pic: '🍂',
      words: [['spring', '🌷'], ['summer', '☀️'], ['autumn', '🍂'], ['winter', '❄️']],
      film: () => [
        { say: 'A year has four seasons. They come round again and again.', draw: s => head(s, 'The four seasons') },
        { say: 'In spring it gets warmer. Flowers grow, and lambs and chicks are born.', draw: s => stack(s, 0, 4, 'spring', ['🌷', '🐣', '🐑']) },
        { say: 'Summer is the hottest season. The days are long and light.', draw: s => stack(s, 1, 4, 'summer', ['☀️', '🏖️', '🍦']) },
        { say: 'In autumn it gets cooler. Leaves turn orange and fall from the trees.', draw: s => stack(s, 2, 4, 'autumn', ['🍂', '🎃', '🌰']) },
        { say: 'Winter is the coldest season. The days are short and dark. Sometimes it snows.', draw: s => stack(s, 3, 4, 'winter', ['❄️', '⛄', '🧤']) },
        { say: 'Spring, summer, autumn, winter. Then spring comes again.', draw: s => [0, 1, 2, 3].forEach(i => s.bump('h' + i)) }
      ],
      facts: SEASONS.map(z => fact('pic_' + z, r => Q(r, 'Which season is this?', T(z), some(r, SEASONS.filter(x => x !== z), 2).map(T), { pic: one(r, SEASON_PIC[z]), yes: `That is ${z}.` })))
        .concat([['leaves', 'In which season do leaves fall from the trees?', 'autumn', 'Leaves fall in autumn.'], ['hot', 'Which season is the hottest?', 'summer', 'Summer is the hottest season.'], ['cold', 'Which season is the coldest?', 'winter', 'Winter is the coldest season.'],
          ['lambs', 'In which season are lambs and chicks born?', 'spring', 'Lambs and chicks are born in spring.'], ['long', 'When are the days longest?', 'summer', 'The days are longest in summer.'], ['short', 'When are the days shortest?', 'winter', 'The days are shortest in winter.'],
          ['snow', 'When might it snow?', 'winter', 'It might snow in winter.']].map(([id, ask, z, yes]) => fact('s_' + id, r => Q(r, ask, T(z), some(r, SEASONS.filter(x => x !== z), 2).map(T), { yes }))))
        .concat(SEASONS.map((z, i) => fact('after_' + z, r => { const nx = SEASONS[(i + 1) % 4]; return Q(r, `Which season comes after ${z}?`, T(nx), some(r, SEASONS.filter(x => x !== nx && x !== z), 2).map(T), { yes: `After ${z} comes ${nx}.` }); })))
        .concat([fact('four', r => Q(r, 'How many seasons are there in a year?', T('four'), [T('two'), T('seven')], { pic: '📅', yes: 'There are four seasons in a year.' }))]) },

    { id: 'weather', title: 'The weather', he: 'מזג האוויר – שמש, גשם, רוח, שלג, עננים', pic: '🌦️',
      words: [['sun', '☀️'], ['rain', '🌧️'], ['wind', '🌬️'], ['snow', '❄️'], ['cloud', '☁️']],
      film: () => [
        { say: 'Look out of the window. What is the weather like today?', draw: s => head(s, 'The weather') },
        { say: 'It can be sunny.', draw: s => stack(s, 0, 6, 'sunny', ['☀️', '🕶️']) },
        { say: 'It can be rainy. Take an umbrella!', draw: s => stack(s, 1, 6, 'rainy', ['🌧️', '☂️']) },
        { say: 'It can be windy. A good day to fly a kite.', draw: s => stack(s, 2, 6, 'windy', ['🌬️', '🪁']) },
        { say: 'It can be snowy. Wear your gloves and scarf.', draw: s => stack(s, 3, 6, 'snowy', ['🌨️', '🧤']) },
        { say: 'It can be cloudy, or foggy, when it is hard to see far.', draw: s => { stack(s, 4, 6, 'cloudy', ['☁️']); stack(s, 5, 6, 'foggy', ['🌫️']); } },
        { say: 'And when the sun shines through the rain, you might see a rainbow.', draw: s => s.pic('rb', 500, 410, '🌈', 96) }
      ],
      facts: SKY.map(w => fact('sky_' + w.t, r => r() < 0.5
        ? Q(r, 'What is the weather like?', T(w.t), some(r, SKY.filter(x => x !== w && !(w.t === 'rainy' && x.t === 'stormy') && !(w.t === 'stormy' && x.t === 'rainy') && !(w.t === 'cloudy' && x.t === 'foggy') && !(w.t === 'foggy' && x.t === 'cloudy')), 2).map(x => T(x.t)), { pic: w.e, yes: `It is ${w.t}.` })
        : Q(r, `Tap the ${w.t} weather.`, w, some(r, SKY.filter(x => x !== w && !(['rainy', 'stormy'].includes(w.t) && ['rainy', 'stormy'].includes(x.t)) && !(['cloudy', 'foggy'].includes(w.t) && ['cloudy', 'foggy'].includes(x.t))), 3), { yes: `That is ${w.t} weather.` })))
        .concat([fact('take_rain', r => Q(r, 'It is raining. What do you take?', P('☂️', 'umbrella'), [P('🕶️', 'sunglasses'), P('🍦', 'ice cream')], { pic: '🌧️', yes: 'An umbrella keeps you dry in the rain.' })),
          fact('wear_snow', r => Q(r, 'It is snowing. What do you wear?', P('🧤', 'gloves'), [P('🩳', 'shorts'), P('🕶️', 'sunglasses')], { pic: '🌨️', yes: 'Gloves keep your hands warm in the snow.' })),
          fact('wear_sun', r => Q(r, 'It is hot and sunny. What do you wear?', P('👒', 'sun hat'), [P('🧤', 'gloves'), P('🧣', 'scarf')], { pic: '☀️', yes: 'A sun hat keeps the sun off your head.' })),
          fact('rainbow', r => Q(r, 'What can you see when the sun shines through rain?', P('🌈', 'rainbow'), [P('⛄', 'snowman'), P('🌙', 'moon')], { yes: 'Sun and rain together can make a rainbow.' })),
          fact('snow_cold', r => Q(r, 'What falls from the clouds when it is very cold?', T('snow'), [T('leaves'), T('sand')], { pic: '☁️', yes: 'When it is very cold, snow falls.' }))]) }
  ];
  const byId = {}; TOPICS.forEach((t, i) => { t.i = i; byId[t.id] = t; t.facts.forEach(f => { f.key = 'sc_' + t.id + '_' + f.id; }); });
  const scene = id => byId[id].film();

  /* ---------- progress and today's science lesson ---------- */
  const box = (S, key) => (S.items[key] || [0])[0];
  const su = S => Math.max(0, Math.min(TOPICS.length - 1, S.su || 0));
  const wordKey = w => 'scw_' + w;
  function progress(S, i) {
    const t = TOPICS[i], known = t.facts.filter(f => box(S, f.key) >= 2).length, need = Math.min(12, Math.ceil(t.facts.length * 0.8));
    const words = t.words.filter(w => box(S, wordKey(w[0])) >= 1).length, wNeed = Math.min(3, t.words.length);
    return { known, need, words, wNeed, pct: (Math.min(1, known / need) * 3 + Math.min(1, words / wNeed)) / 4, done: known >= need && words >= wNeed };
  }
  function advance(S) {
    if (su(S) < TOPICS.length - 1 && progress(S, su(S)).done) { S.su = su(S) + 1; return true; }
    return false;
  }
  const roadPct = S => Math.min(1, (su(S) + progress(S, su(S)).pct) / TOPICS.length);
  const ask = (t, f, rnd) => ({ k: 'sq', topic: t.id, q: f.make(rnd), key: f.key });
  /* Facts she has not met come first, then the shaky ones, then the rest. */
  function pickFacts(S, t, n, rnd) {
    return shuffle(rnd, t.facts).map(f => ({ f, p: S.items[f.key] ? (box(S, f.key) < 2 ? 1 : 2) : 0 })).sort((a, b) => a.p - b.p).slice(0, n).map(x => ask(t, x.f, rnd));
  }
  const film = t => ({ k: 'sfilm', topic: t.id, key: 'sf_' + t.id });
  const word = (t, w) => ({ k: 'sword', topic: t.id, word: w[0], pic: w[1], key: wordKey(w[0]) });
  function plan(S, rnd) {
    rnd = rnd || Math.random;
    const i = su(S), t = TOPICS[i], out = [];
    if (!t.facts.some(f => S.items[f.key])) out.push(film(t));
    out.push(...pickFacts(S, t, 5, rnd));
    if (i > 0) out.push(...pickFacts(S, TOPICS[Math.floor(rnd() * i)], 1, rnd));
    shuffle(rnd, t.words).sort((a, b) => box(S, wordKey(a[0])) - box(S, wordKey(b[0]))).slice(0, 2).forEach(w => out.push(word(t, w)));
    return out;
  }
  /* Free play from a film card: watch it, then four questions and a word. */
  function round(id, rnd) { rnd = rnd || Math.random; const t = byId[id]; return [film(t)].concat(shuffle(rnd, t.facts).slice(0, 4).map(f => ask(t, f, rnd)), [word(t, one(rnd, t.words))]); }
  function label(key) {
    if (key.startsWith('scw_')) return key.slice(4);
    const part = key.split('_'), t = byId[part[1]]; return t ? t.title + ': ' + part[part.length - 1] : key;
  }

  const api = { TOPICS, byId, scene, plant, PLANT_PARTS, plan, round, progress, advance, roadPct, label, su };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Science = api;
})(typeof window !== 'undefined' ? window : globalThis);
