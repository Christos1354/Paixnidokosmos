/* =========================================================
   games-l0.js — Επίπεδο 1 · 3–4 ετών · «Μικρά Αστέρια»
   ========================================================= */
(function () {
  'use strict';
  const PK = window.PK;
  const { pick, randInt, shuffle, sample } = PK.util;
  const C = PK.COLORS;
  const S = PK.SHAPE_NAMES;

  function sayBtn(text) {
    return '<button class="qsay" type="button" data-say="' + text.replace(/"/g, '&quot;') + '" aria-label="Άκουσε">🔊</button>';
  }

  const PALETTE = C.concat([{ id: 'pink', name: 'ροζ', hex: '#FF5D8F' }]);
  const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart', 'diamond'];

  /* =========================================================
     1. Χρώματα (5 επιλογές, 7 χρώματα)
     ========================================================= */
  const colorsGame = {
    id: 'xromata0',
    title: 'Χρώματα',
    emoji: '🎨',
    skill: 'Χρώματα',
    engine: 'quiz',
    autoSpeak: true,
    parentTip: 'Ονομάστε χρώματα στην καθημερινότητα: «Το μπανάκι σου είναι κίτρινο!» Όχι «τι χρώμα είναι;» αλλά «αυτό είναι κόκκινο» — έτσι χτίζεται το λεξιλόγιο.',
    rounds() {
      return Array.from({ length: 6 }, () => {
        const target = pick(PALETTE);
        const opts = shuffle([target].concat(sample(PALETTE.filter((c) => c.id !== target.id), 4)));
        return {
          prompt: 'Άγγιξε το <b>' + target.name + '</b>.',
          speak: 'Άγγιξε το ' + target.name + '.',
          options: opts.map((c) => ({
            html: '<span class="opt__emoji" style="display:block;line-height:0">' + PK.shapeSVG('circle', c.hex, 84) + '</span>',
            aria: c.name
          })),
          answer: opts.findIndex((c) => c.id === target.id),
          cols: 5,
          hint: 'Κοίταξε μόνο το χρώμα.',
          explain: 'Αυτό είναι το ' + target.name + '.'
        };
      });
    }
  };

  /* =========================================================
     2. Σχήματα (5 επιλογές, 6 σχήματα)
     ========================================================= */
  const shapesGame = {
    id: 'sximata0',
    title: 'Σχήματα',
    emoji: '🔺',
    skill: 'Σχήματα',
    engine: 'quiz',
    autoSpeak: true,
    parentTip: 'Βρείτε σχήματα στο σπίτι: «Το πιάτο είναι κύκλος, το βιβλίο είναι τετράγωνο».',
    rounds() {
      return Array.from({ length: 6 }, () => {
        const target = pick(SHAPES);
        const order = shuffle([target].concat(sample(SHAPES.filter((s) => s !== target), 4)));
        const cols = shuffle(PALETTE).slice(0, 5);
        return {
          prompt: 'Άγγιξε ' + (target === 'circle' ? 'τον κύκλο' : target === 'square' ? 'το τετράγωνο' : target === 'triangle' ? 'το τρίγωνο' : target === 'star' ? 'το αστέρι' : target === 'heart' ? 'την καρδιά' : 'τον ρόμβο') + '.',
          speak: 'Άγγιξε ' + (target === 'circle' ? 'τον κύκλο' : target === 'square' ? 'το τετράγωνο' : target === 'triangle' ? 'το τρίγωνο' : target === 'star' ? 'το αστέρι' : target === 'heart' ? 'την καρδιά' : 'τον ρόμβο') + '.',
          options: order.map((s, i) => ({
            html: '<span class="opt__emoji" style="display:block;line-height:0">' + PK.shapeSVG(s, cols[i].hex, 82) + '</span>',
            aria: S[s]
          })),
          answer: order.indexOf(target),
          cols: 5,
          hint: 'Κοίταξε μόνο το σχήμα.',
          explain: 'Αυτό είναι ' + (target === 'circle' ? 'ο κύκλος' : target === 'square' ? 'το τετράγωνο' : target === 'triangle' ? 'το τρίγωνο' : target === 'star' ? 'το αστέρι' : target === 'heart' ? 'η καρδιά' : 'ο ρόμβος') + '.'
        };
      });
    }
  };

  /* =========================================================
     3. Μέτρησε ως το 10
     ========================================================= */
  const COUNT_SETS = [
    { emoji: '🍎', prompt: 'Πόσα μήλα;', name: 'μήλα' },
    { emoji: '🐟', prompt: 'Πόσα ψάρια;', name: 'ψάρια' },
    { emoji: '⭐', prompt: 'Πόσα αστέρια;', name: 'αστέρια' },
    { emoji: '🎈', prompt: 'Πόσα μπαλόνια;', name: 'μπαλόνια' },
    { emoji: '🐣', prompt: 'Πόσα πουλάκια;', name: 'πουλάκια' },
    { emoji: '🍓', prompt: 'Πόσες φράουλες;', name: 'φράουλες' }
  ];

  const countingGame = {
    id: 'metrisi0',
    title: 'Μέτρησε ως το 10',
    emoji: '🖐️',
    skill: 'Αρίθμηση 1–10',
    engine: 'count',
    autoSpeak: true,
    parentTip: 'Μετρήστε δάχτυλα, σκαλοπάτια, κουτάλια. Αγγίζετε ένα-ένα και λέτε δυνατά τον αριθμό. Η επανάληψη είναι το κλειδί.',
    rounds() {
      return shuffle(COUNT_SETS).slice(0, 6).map((set, i) => {
        const n = i < 2 ? randInt(1, 5) : randInt(4, 10);
        const pool = [];
        for (let d = 1; d <= 10 && pool.length < 6; d++) {
          if (n - d >= 1) pool.push(n - d);
          if (n + d <= 10) pool.push(n + d);
        }
        const values = new Set([n].concat(sample(pool, 3)));
        return {
          emoji: set.emoji,
          n,
          prompt: set.prompt,
          speak: set.prompt,
          options: Array.from(values),
          explain: 'Είναι ' + n + '. Μέτρα: ' + Array.from({ length: n }, (_, k) => k + 1).join(', ') + '.',
          hint: 'Άγγιξε κάθε εικόνα μία φορά.'
        };
      });
    }
  };

  /* =========================================================
     4. Μεγάλο ή μικρό; (4 επιλογές)
     ========================================================= */
  const bigSmallGame = {
    id: 'megalo-mikro',
    title: 'Μεγάλο ή μικρό;',
    emoji: '🐘',
    skill: 'Μέγεθος',
    engine: 'quiz',
    autoSpeak: true,
    parentTip: 'Συγκρίνετε καθημερινά: «Ποια κάλτσα είναι μεγαλύτερη; Ποιο κουτάλι είναι μικρότερο;»',
    rounds() {
      const objects = ['🐘', '🐢', '⭐', '🎈', '🐟', '🦋'];
      return Array.from({ length: 5 }, () => {
        const obj = pick(objects);
        const askBig = Math.random() < 0.5;
        const sizes = shuffle([104, 80, 58, 38]);
        const answer = askBig ? sizes.indexOf(Math.max(...sizes)) : sizes.indexOf(Math.min(...sizes));
        return {
          prompt: 'Άγγιξε το <b>' + (askBig ? 'πιο μεγάλο' : 'πιο μικρό') + '</b>.',
          speak: 'Άγγιξε το ' + (askBig ? 'πιο μεγάλο' : 'πιο μικρό') + '.',
          options: sizes.map((s) => ({
            html: '<span style="font-size:' + s + 'px;line-height:1">' + obj + '</span>',
            aria: 'εικόνα'
          })),
          answer,
          cols: 4,
          hint: 'Το πιο μεγάλο πιάνει πιο πολύ χώρο.',
          explain: 'Το ' + (askBig ? 'πιο μεγάλο' : 'πιο μικρό') + ' είναι αυτό που ' + (askBig ? 'πιάνει πιο πολύ χώρο' : 'είναι πιο μικρούλι') + '.'
        };
      });
    }
  };

  /* =========================================================
     5. Πού είναι η μπάλα; (4 επιλογές)
     ========================================================= */
  function spatialSVG(where, mini) {
    const W = 200, H = 180;
    const boxBack = '<rect x="52" y="80" width="96" height="70" rx="10" fill="#E9B872" stroke="#9C6B33" stroke-width="5"/>';
    let ball = '';
    if (where === 'in') ball = '<circle cx="100" cy="114" r="21" fill="#FF5D73" stroke="#C9184A" stroke-width="3"/>';
    if (where === 'on') ball = '<circle cx="100" cy="60" r="21" fill="#FF5D73" stroke="#C9184A" stroke-width="3"/>';
    if (where === 'under') ball = '<circle cx="100" cy="163" r="16" fill="#FF5D73" stroke="#C9184A" stroke-width="3"/>';
    if (where === 'next') ball = '<circle cx="173" cy="118" r="21" fill="#FF5D73" stroke="#C9184A" stroke-width="3"/>';
    const front = where === 'in' ? '<rect x="52" y="118" width="96" height="32" rx="8" fill="#D9A066" stroke="#9C6B33" stroke-width="4"/>' : '';
    const rims = '<rect x="52" y="80" width="96" height="15" rx="7" fill="#C98B4B" stroke="#9C6B33" stroke-width="3"/>';
    const ground = '<line x1="18" y1="152" x2="182" y2="152" stroke="#C9B8F7" stroke-width="3" stroke-linecap="round"/>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + (mini ? 92 : 220) + '" height="' + (mini ? 83 : 198) + '" aria-hidden="true">' +
      ground + boxBack + ball + front + rims + '</svg>';
  }

  const spatialGame = {
    id: 'pou-einai',
    title: 'Πού είναι η μπάλα;',
    emoji: '📦',
    skill: 'Χωρικές έννοιες',
    engine: 'quiz',
    autoSpeak: true,
    parentTip: 'Παίξτε με ένα πραγματικό κουτί και μια μπάλα: «Βάλε την μπάλα μέσα. Τώρα πάνω. Τώρα κάτω».',
    rounds() {
      const places = [
        { id: 'in', word: 'μέσα' },
        { id: 'on', word: 'πάνω' },
        { id: 'under', word: 'κάτω' },
        { id: 'next', word: 'δίπλα' }
      ];
      return Array.from({ length: 5 }, () => {
        const target = pick(places);
        const opts = shuffle(places);
        return {
          prompt: 'Πού είναι η μπάλα;',
          speak: 'Πού είναι η μπάλα;',
          visual: spatialSVG(target.id, false),
          options: opts.map((p) => ({ html: spatialSVG(p.id, true), aria: p.word })),
          answer: opts.findIndex((p) => p.id === target.id),
          cols: 4,
          hint: 'Κοίταξε πού βρίσκεται η μπάλα σε σχέση με το κουτί.',
          explain: 'Η μπάλα είναι ' + target.word + ' στο κουτί.'
        };
      });
    }
  };

  /* =========================================================
     6. Ήχοι ζώων (10 ζώα, 5 επιλογές)
     ========================================================= */
  const ANIMALS = [
    { e: '🐱', name: 'γάτα', sound: 'νιάου' },
    { e: '🐶', name: 'σκύλος', sound: 'γαβ γαβ' },
    { e: '🐄', name: 'αγελάδα', sound: 'μου' },
    { e: '🐑', name: 'πρόβατο', sound: 'μπε' },
    { e: '🦆', name: 'πάπια', sound: 'πα πα' },
    { e: '🐓', name: 'κόκορας', sound: 'κικιρίκου' },
    { e: '🐸', name: 'βάτραχος', sound: 'κουά κουά' },
    { e: '🐷', name: 'γουρούνι', sound: 'γκρουικ' },
    { e: '🐴', name: 'άλογο', sound: 'ιχιχί' },
    { e: '🦁', name: 'λιοντάρι', sound: 'βρυχηθμός' }
  ];

  const animalGame = {
    id: 'ixoi0',
    title: 'Ήχοι ζώων',
    emoji: '🐔',
    skill: 'Ακουστική αντίληψη',
    engine: 'quiz',
    autoSpeak: true,
    parentTip: 'Κάντε τους ήχους μαζί και ρωτήστε «ποιο ζώο το λέει αυτό;». Τα ηχομιμήματα βοηθούν την ακουστική διάκριση.',
    rounds() {
      return sample(ANIMALS, 10).map((a) => {
        /* και τα 10 ζώα ως επιλογές, όπως ζητήθηκε */
        const others = shuffle(ANIMALS.filter((x) => x.e !== a.e));
        const opts = shuffle([a].concat(others));
        return {
          prompt: 'Ποιο ζώο κάνει «' + a.sound + '»;',
          speak: 'Ποιο ζώο κάνει ' + a.sound + ';',
          options: opts.map((o) => ({ html: '<span class="opt__emoji">' + o.e + '</span>', aria: o.name })),
          answer: opts.findIndex((o) => o.e === a.e),
          cols: 5,
          hint: 'Άκουσε ξανά τον ήχο.',
          explain: 'Η ' + a.name + ' κάνει «' + a.sound + '».'
        };
      });
    }
  };

  /* =========================================================
     7. Μνήμη με επιλογή 2–6 ζευγαριών
     ========================================================= */
  const memoryGame = {
    id: 'mnimi0',
    title: 'Βρες τα ζευγάρια',
    emoji: '🐼',
    skill: 'Μνήμη',
    engine: 'memory',
    memoryChoices: [2, 3, 4, 5, 6],
    voiceIntro: 'Βρες τα ίδια ζωάκια. Άνοιξε δύο κάρτες.',
    parentTip: 'Παίξτε με πραγματικά αντικείμενα: δείξτε 3, κρύψτε ένα και ρωτήστε «ποιο λείπει;».',
    setup(s) {
      const n = s.memoryPairs || 3;
      return {
        pairs: sample(['🐶', '🐱', '🐰', '🐸', '🐼', '🦊', '🐷', '🐵', '🐨', '🦁'], n),
        cols: n <= 2 ? 2 : n === 3 ? 3 : 4
      };
    }
  };

  /* =========================================================
     8. Πρόσωπα (6 συναισθήματα, 5 επιλογές)
     ========================================================= */
  const EMO = {
    joy: { face: '😄', name: 'χαρούμενο', word: 'χαρά' },
    sad: { face: '😢', name: 'λυπημένο', word: 'λύπη' },
    angry: { face: '😠', name: 'θυμωμένο', word: 'θυμός' },
    fear: { face: '😨', name: 'φοβισμένο', word: 'φόβος' },
    surprise: { face: '😮', name: 'έκπληκτο', word: 'έκπληξη' },
    calm: { face: '😌', name: 'ήρεμο', word: 'ηρεμία' }
  };

  const emotionGame = {
    id: 'synais0',
    title: 'Πρόσωπα',
    emoji: '😊',
    skill: 'Συναισθήματα',
    engine: 'quiz',
    autoSpeak: true,
    parentTip: 'Ονομάστε συναισθήματα όταν εμφανίζονται: «Φαίνεσαι θυμωμένος. Θέλεις αγκαλιά;» Η ονομασία βοηθάει το παιδί να ηρεμήσει.',
    rounds() {
      const keys = ['joy', 'sad', 'angry', 'fear', 'surprise', 'calm'];
      return sample(keys, 6).map((k) => {
        const others = sample(keys.filter((x) => x !== k), 4);
        const opts = shuffle([k].concat(others));
        return {
          prompt: 'Ποιο πρόσωπο είναι <b>' + EMO[k].name + '</b>;',
          speak: 'Ποιο πρόσωπο είναι ' + EMO[k].name + ';',
          options: opts.map((x) => ({ html: '<span class="opt__emoji">' + EMO[x].face + '</span>', aria: EMO[x].word })),
          answer: opts.indexOf(k),
          cols: 5,
          hint: 'Κοίταξε το στόμα και τα μάτια.',
          explain: 'Αυτό δείχνει ' + EMO[k].word + '.'
        };
      });
    }
  };

  /* =========================================================
     9. Ζώα & φρούτα (10 στοιχεία)
     ========================================================= */
  const sortGame = {
    id: 'taxi0',
    title: 'Ζώα & φρούτα',
    emoji: '🧺',
    skill: 'Κατηγορίες',
    engine: 'sort',
    voiceIntro: 'Βάλε τα ζώα στο μπλε καλάθι και τα φρούτα στο κόκκινο.',
    parentTip: 'Ταξινομήστε μαζί το πλυντήριο: «Τα καλτσάκια εδώ, οι μπλούζες εκεί».',
    setup() {
      return {
        bins: [
          { id: 'animal', label: 'Ζώα', emoji: '🐾', color: '#3a86ff' },
          { id: 'fruit', label: 'Φρούτα', emoji: '🍎', color: '#ff5d73' }
        ],
        items: [
          { emoji: '🐶', bin: 'animal', name: 'σκύλος' },
          { emoji: '🐱', bin: 'animal', name: 'γάτα' },
          { emoji: '🐰', bin: 'animal', name: 'κουνέλι' },
          { emoji: '🐸', bin: 'animal', name: 'βάτραχος' },
          { emoji: '🦊', bin: 'animal', name: 'αλεπού' },
          { emoji: '🍎', bin: 'fruit', name: 'μήλο' },
          { emoji: '🍌', bin: 'fruit', name: 'μπανάνα' },
          { emoji: '🍓', bin: 'fruit', name: 'φράουλα' },
          { emoji: '🍇', bin: 'fruit', name: 'σταφύλι' },
          { emoji: '🍊', bin: 'fruit', name: 'πορτοκάλι' }
        ]
      };
    }
  };

  /* =========================================================
     10. Ανάπνευσε μαζί μου
     ========================================================= */
  const breathGame = {
    id: 'anasa',
    title: 'Ανάπνευσε μαζί μου',
    emoji: '🌬️',
    skill: 'Ηρεμία & αυτορρύθμιση',
    engine: 'breath',
    parentTip: 'Κάντε το μαζί όταν υπάρχει ένταση. Η συναισθηματική ρύθμιση χτίζεται με συρρύθμιση: πρώτα ο ενήλικας ηρεμεί, μετά το παιδί.',
    breath: { cycles: 3, inhale: 4000, hold: 2000, exhale: 4000 }
  };

  /* =========================================================
     11. Παζλ 4–8 κομματιών
     ========================================================= */
  const puzzleGame = {
    id: 'pazl0',
    title: 'Παζλ',
    emoji: '🧩',
    skill: 'Οπτική σύνθεση',
    engine: 'puzzle',
    voiceIntro: 'Άγγιξε δύο κομμάτια για να τα αλλάξεις και να φτιάξεις την εικόνα.',
    parentTip: 'Κόψτε μια φωτογραφία σε 4 κομμάτια και συνθέστε την μαζί. Μετά από 6 και 8.',
    puzzle: { pieces: [4, 6, 8], kinds: ['person', 'car', 'ship'] }
  };

  /* =========================================================
     12. Σώματα
     ========================================================= */
  const BODY = [
    { e: '🖐️', name: 'χέρι', acc: 'το χέρι' },
    { e: '🦶', name: 'πόδι', acc: 'το πόδι' },
    { e: '👁️', name: 'μάτι', acc: 'το μάτι' },
    { e: '👂', name: 'αυτί', acc: 'το αυτί' },
    { e: '👃', name: 'μύτη', acc: 'τη μύτη' },
    { e: '👄', name: 'στόμα', acc: 'το στόμα' }
  ];

  const bodyGame = {
    id: 'soma',
    title: 'Το σώμα μου',
    emoji: '🖐️',
    skill: 'Σώμα & λεξιλόγιο',
    engine: 'quiz',
    autoSpeak: true,
    parentTip: 'Δείχνετε και ονομάζετε: «Αυτό είναι το αυτί. Πού είναι το δικό σου αυτί;»',
    rounds() {
      return sample(BODY, 6).map((b) => {
        const others = sample(BODY.filter((x) => x.e !== b.e), 3);
        const opts = shuffle([b].concat(others));
        return {
          prompt: 'Άγγιξε ' + b.acc + '.',
          speak: 'Άγγιξε ' + b.acc + '.',
          options: opts.map((o) => ({ html: '<span class="opt__emoji">' + o.e + '</span>', aria: o.name })),
          answer: opts.findIndex((o) => o.e === b.e),
          cols: 4,
          hint: 'Κοίταξε το σχήμα της εικόνας.',
          explain: 'Αυτό είναι ' + b.acc + '.'
        };
      });
    }
  };

  /* =========================================================
     13. Ίδιο ζώο
     ========================================================= */
  const sameGame = {
    id: 'idio',
    title: 'Βρες το ίδιο',
    emoji: '🐾',
    skill: 'Οπτική διάκριση',
    engine: 'quiz',
    autoSpeak: true,
    parentTip: 'Παίξτε «βρες το ίδιο» με κουτάλια, κάλτσες ή καπάκια. Η οπτική διάκριση είναι βάση για γράμματα και αριθμούς.',
    rounds() {
      return Array.from({ length: 6 }, () => {
        const pool = ['🐶', '🐱', '🐰', '🐸', '🦊', '🐼', '🐷', '🐵', '🦁', '🐨'];
        const target = pick(pool);
        const others = sample(pool.filter((x) => x !== target), 3);
        const opts = shuffle([target].concat(others));
        return {
          prompt: 'Άγγιξε το <b>ίδιο</b> ζώο.',
          speak: 'Άγγιξε το ίδιο ζώο.',
          visual: '<div style="font-size:84px;line-height:1">' + target + '</div>',
          options: opts.map((e) => ({ html: '<span class="opt__emoji">' + e + '</span>', aria: 'ζώο' })),
          answer: opts.indexOf(target),
          cols: 4,
          hint: 'Κοίταξε προσεκτικά το ζώο πάνω.',
          explain: 'Το ίδιο ζώο είναι αυτό.'
        };
      });
    }
  };

  /* =========================================================
     14. Χρωματικά καλάθια
     ========================================================= */
  const COLOR_ITEMS = [
    { emoji: '🔴', bin: 'red', name: 'κόκκινο' },
    { emoji: '🔴', bin: 'red', name: 'κόκκινο' },
    { emoji: '🔴', bin: 'red', name: 'κόκκινο' },
    { emoji: '🔴', bin: 'red', name: 'κόκκινο' },
    { emoji: '🔴', bin: 'red', name: 'κόκκινο' },
    { emoji: '🔵', bin: 'blue', name: 'μπλε' },
    { emoji: '🔵', bin: 'blue', name: 'μπλε' },
    { emoji: '🔵', bin: 'blue', name: 'μπλε' },
    { emoji: '🔵', bin: 'blue', name: 'μπλε' },
    { emoji: '🔵', bin: 'blue', name: 'μπλε' }
  ];

  const colorSortGame = {
    id: 'xromata-kalathia',
    title: 'Χρωματικά καλάθια',
    emoji: '🟥',
    skill: 'Χρώματα & ταξινόμηση',
    engine: 'sort',
    voiceIntro: 'Βάλε τα κόκκινα στο κόκκινο καλάθι και τα μπλε στο μπλε.',
    parentTip: 'Ταξινομήστε μαζί τα ρούχα ανά χρώμα. Η ταξινόμηση βοηθάει την οργάνωση και τα μαθηματικά.',
    setup() {
      return {
        bins: [
          { id: 'red', label: 'Κόκκινα', emoji: '🔴', color: '#ff3d5a' },
          { id: 'blue', label: 'Μπλε', emoji: '🔵', color: '#3a86ff' }
        ],
        items: COLOR_ITEMS
      };
    }
  };

  /* =========================================================
     15. Ρυθμός
     ========================================================= */
  const rhythmGame = {
    id: 'rythmos0',
    title: 'Ρυθμός',
    emoji: '👏',
    skill: 'Ακουστική μνήμη',
    engine: 'simon',
    voiceIntro: 'Δες τη σειρά και πάτησε τα ίδια. Πρώτα παλαμάκια, μετά αστέρια.',
    parentTip: 'Κάντε ρυθμούς με παλαμάκια: δύο γρήγορα, ένα δυνατό. Ζητήστε από το παιδί να τους επαναλάβει.',
    simon: {
      mode: 'pads',
      rounds: 4,
      start: 2,
      pads: [{ emoji: '👏', color: 0 }, { emoji: '⭐', color: 3 }]
    }
  };

  /* =========================================================
     16. Τι λείπει;
     ========================================================= */
  const missingGame = {
    id: 'ti-leipei0',
    title: 'Τι λείπει;',
    emoji: '❓',
    skill: 'Μνήμη & παρατηρητικότητα',
    engine: 'missing',
    voiceIntro: 'Κοίταξε τα αντικείμενα. Μετά θα κρυφτεί ένα. Θυμήσου ποιο έλειπε.',
    parentTip: 'Δείξτε 3 αντικείμενα, κρύψτε ένα και ρωτήστε «τι λείπει;». Ξεκινήστε με 3 και αυξήστε σταδιακά.',
    missing: { rounds: 5, n: 3, showMs: 2400, pool: ['🍎', '🍌', '🍇', '🍓', '🐶', '🐱', '🐰', '⭐', '🎈', '🚗'] }
  };

  PK.GAMES = PK.GAMES || {};
  PK.GAMES[0] = [colorsGame, shapesGame, countingGame, bigSmallGame, spatialGame, animalGame, memoryGame, emotionGame, sortGame, breathGame, puzzleGame, bodyGame, sameGame, colorSortGame, rhythmGame, missingGame];
})();
