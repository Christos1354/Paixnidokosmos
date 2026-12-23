/* =========================================================
   extra-l2.js — Επίπεδο 3 (7–8) · 6 επιπλέον παιχνίδια
   ========================================================= */
(function () {
  'use strict';
  const PK = window.PK;
  const { pick, randInt, shuffle, sample } = PK.util;
  const strip = (h) => String(h).replace(/<[^>]*>/g, '').trim();

  function choice(prompt, correct, wrongs, explain, extra) {
    const norm = (x) => (x && typeof x === 'object' && x.html != null)
      ? { html: x.html, aria: x.aria || strip(x.html) }
      : { html: String(x), aria: strip(x) };
    const arr = shuffle([Object.assign({ ok: true }, norm(correct))]
      .concat(wrongs.map((w) => Object.assign({ ok: false }, norm(w)))));
    return Object.assign({
      prompt,
      options: arr.map((o) => ({ html: o.html, aria: o.aria })),
      answer: arr.findIndex((o) => o.ok),
      explain
    }, extra || {});
  }
  function num(prompt, correct, wrongs, explain, extra) {
    return choice(prompt, String(correct), wrongs.map(String), explain, extra);
  }
  function frac(a, b) {
    return '<span class="frac"><b>' + a + '</b><i>' + b + '</i></span>';
  }

  const puzzle = {
    id: 'pazl2', title: 'Παζλ', emoji: '🧩', skill: 'Οπτική σύνθεση', engine: 'puzzle',
    voiceIntro: 'Άγγιξε δύο κομμάτια για να τα αλλάξεις και να φτιάξεις την εικόνα.',
    parentTip: 'Δοκιμάστε 8 κομμάτια και μετά ζητήστε από το παιδί να εξηγήσει τη στρατηγική του.',
    puzzle: { pieces: [4, 6, 8], kinds: ['rocket', 'house', 'fish'] }
  };

  const grammar = {
    id: 'grammar', title: 'Γραμματική', emoji: '✍️', skill: 'Γραμματική', engine: 'quiz',
    parentTip: 'Διαβάστε μαζί και ρωτήστε «ποια λέξη ταιριάζει εδώ;». Η γραμματική χτίζεται με χρήση, όχι με κανόνες.',
    rounds() {
      const qs = [
        { q: 'Το ___ είναι κόκκινο.', a: 'μήλο', w: ['μήλα', 'μήλων'] },
        { q: 'Τα παιδιά ___ στο πάρκο.', a: 'παίζουν', w: ['παίζει', 'παίζουμε'] },
        { q: 'Η ___ γάτα κοιμάται.', a: 'μικρή', w: ['μικρός', 'μικρό'] },
        { q: 'Ο ___ τρέχει.', a: 'σκύλος', w: ['σκύλο', 'σκύλε'] },
        { q: 'Εγώ ___ νερό.', a: 'πίνω', w: ['πίνεις', 'πίνει'] },
        { q: 'Χθες ___ στο σχολείο.', a: 'πήγα', w: ['πηγαίνω', 'θα πάω'] }
      ];
      return qs.map((x) => {
        const opts = shuffle([x.a].concat(x.w));
        return {
          prompt: x.q,
          options: opts.map((o) => ({ html: o, aria: o })),
          answer: opts.indexOf(x.a),
          cols: 3,
          hint: 'Πες την πρόταση δυνατά. Ποια λέξη ακούγεται σωστή;',
          explain: 'Σωστό: «' + x.q.replace('___', x.a) + '»'
        };
      });
    }
  };

  const division = {
    id: 'division', title: 'Διαίρεση', emoji: '➗', skill: 'Διαίρεση', engine: 'quiz',
    parentTip: 'Συνδέστε τη διαίρεση με το μοίρασμα: «32 καραμέλες σε 4 παιδιά — πόσες στον καθένα;»',
    rounds() {
      const qs = [
        { q: '24 ÷ 6 = ?', a: 4, d: 6, w: [3, 5, 8] },
        { q: '35 ÷ 5 = ?', a: 7, d: 5, w: [6, 8, 9] },
        { q: '18 ÷ 3 = ?', a: 6, d: 3, w: [5, 7, 9] },
        { q: '42 ÷ 7 = ?', a: 6, d: 7, w: [5, 7, 8] },
        { q: 'Μοιράζουμε 32 καραμέλες σε 4 παιδιά. Πόσες παίρνει το καθένα;', a: 8, d: 4, w: [6, 7, 9] }
      ];
      return qs.map((x) => num(x.q, x.a, x.w, 'Έλεγξε με πολλαπλασιασμό: ' + x.a + ' × ' + x.d + ' = ' + (x.a * x.d) + '.', { hint: 'Σκέψου: πόσες φορές χωράει ο διαιρέτης;' }));
    }
  };

  const fractions = {
    id: 'fractions', title: 'Ποιο κλάσμα είναι μεγαλύτερο;', emoji: '🍕', skill: 'Σύγκριση κλασμάτων', engine: 'quiz',
    parentTip: 'Σχεδιάστε δύο πίτσες με ίδια κομμάτια και συγκρίνετε. Όταν οι παρονομαστές είναι ίδιοι, κερδίζει ο μεγαλύτερος αριθμητής.',
    rounds() {
      const pairs = [
        { a: [1, 2], b: [1, 4], c: [1, 3] },
        { a: [2, 3], b: [1, 3], c: [1, 2] },
        { a: [3, 4], b: [2, 4], c: [1, 4] },
        { a: [5, 8], b: [3, 8], c: [1, 2] },
        { a: [4, 6], b: [5, 6], c: [1, 6] }
      ];
      return pairs.map((p) => {
        const correct = p.a[0] / p.a[1] > p.b[0] / p.b[1] ? p.a : p.b;
        const opts = shuffle([p.a, p.b, p.c]);
        return {
          prompt: 'Ποιο κλάσμα είναι <b>μεγαλύτερο</b>;',
          options: opts.map((f) => ({ html: frac(f[0], f[1]), aria: f[0] + ' προς ' + f[1] })),
          answer: opts.findIndex((f) => f[0] === correct[0] && f[1] === correct[1]),
          cols: 3,
          hint: 'Με ίδιο παρονομαστή, μεγαλύτερος αριθμητής = μεγαλύτερο κλάσμα.',
          explain: 'Το ' + frac(correct[0], correct[1]) + ' είναι μεγαλύτερο.'
        };
      });
    }
  };

  const duration = {
    id: 'duration', title: 'Ώρα & διάρκεια', emoji: '⏱️', skill: 'Χρόνος', engine: 'quiz',
    parentTip: 'Υπολογίστε μαζί πόση ώρα κάνει μια διαδρομή ή μια ταινία. Η ώρα είναι δεξιότητα ζωής.',
    rounds() {
      const qs = [
        { q: 'Η ταινία ξεκινά στις 7:30 και διαρκεί 45 λεπτά. Τι ώρα τελειώνει;', a: '8:15', w: ['8:00', '8:45', '7:45'] },
        { q: 'Το μάθημα αρχίζει στις 8:15 και τελειώνει στις 9:00. Πόσο διαρκεί;', a: '45 λεπτά', w: ['30 λεπτά', '60 λεπτά', '15 λεπτά'] },
        { q: 'Το λεωφορείο φεύγει στις 6:45 και φτάνει στις 7:15. Πόσο διαρκεί το ταξίδι;', a: '30 λεπτά', w: ['15 λεπτά', '45 λεπτά', '60 λεπτά'] },
        { q: 'Από τις 10:20 έως τις 11:05 πόσα λεπτά περνούν;', a: '45', w: ['35', '55', '40'] },
        { q: 'Ξεκινάμε στις 9:50 και φτάνουμε στις 10:35. Πόσο διαρκεί;', a: '45 λεπτά', w: ['35 λεπτά', '55 λεπτά', '30 λεπτά'] }
      ];
      return qs.map((x) => {
        const opts = shuffle([x.a].concat(x.w));
        return {
          prompt: x.q,
          options: opts.map((o) => ({ html: o, aria: o })),
          answer: opts.indexOf(x.a),
          cols: 4,
          hint: 'Μέτρα τα λεπτά μέχρι την επόμενη ώρα και μετά συνέχισε.',
          explain: 'Η σωστή απάντηση είναι ' + x.a + '.'
        };
      });
    }
  };

  const LETTERS = ['Α', 'Β', 'Γ', 'Δ'];
  function coordGrid(animals) {
    let html = '<div class="coordgrid">';
    for (let row = 4; row >= 1; row--) {
      html += '<div class="coordlabel">' + row + '</div>';
      for (let c = 0; c < 4; c++) {
        const key = LETTERS[c] + row;
        html += '<div class="coordcell">' + (animals[key] || '') + '</div>';
      }
    }
    html += '<div class="coordlabel"></div>' + LETTERS.map((l) => '<div class="coordlabel">' + l + '</div>').join('');
    html += '</div>';
    return html;
  }
  const coordinates = {
    id: 'coordinates', title: 'Συντεταγμένες', emoji: '🗺️', skill: 'Χάρτης & συντεταγμένες', engine: 'quiz',
    parentTip: 'Παίξτε «θήκες»: γράμματα κάθετα, αριθμοί οριζόντια. Βρείτε μαζί ένα κελί.',
    rounds() {
      const pool = ['🐶', '🐱', '🐰', '🐸', '🦊', '🐼', '🐷', '🦁', '🐨', '🐵'];
      return Array.from({ length: 5 }, () => {
        const chosen = sample(pool, 6);
        const animals = {};
        const keys = [];
        LETTERS.forEach((l) => { for (let r = 1; r <= 4; r++) keys.push(l + r); });
        const cells = sample(keys, 6);
        cells.forEach((k, i) => { animals[k] = chosen[i]; });
        const targetKey = pick(cells);
        const target = animals[targetKey];
        const opts = shuffle([target].concat(sample(chosen.filter((x) => x !== target), 2)));
        return {
          prompt: 'Ποιο ζωάκι είναι στο <b>' + targetKey + '</b>;',
          visual: coordGrid(animals),
          options: opts.map((e) => ({ html: '<span class="opt__emoji">' + e + '</span>', aria: 'ζώο' })),
          answer: opts.indexOf(target),
          cols: 3,
          hint: 'Βρες τη στήλη (γράμμα) και μετά τη γραμμή (αριθμός).',
          explain: 'Στο ' + targetKey + ' είναι ' + target + '.'
        };
      });
    }
  };

  PK.GAMES[2] = PK.GAMES[2].concat([puzzle, grammar, division, fractions, duration, coordinates]);
})();
