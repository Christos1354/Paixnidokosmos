/* =========================================================
   extra-l1.js — Επίπεδο 2 (5–6) · 6 επιπλέον παιχνίδια
   ========================================================= */
(function () {
  'use strict';
  const PK = window.PK;
  const { pick, shuffle, sample } = PK.util;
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

  const puzzle = {
    id: 'pazl1', title: 'Παζλ', emoji: '🧩', skill: 'Οπτική σύνθεση', engine: 'puzzle',
    voiceIntro: 'Άγγιξε δύο κομμάτια για να τα αλλάξεις και να φτιάξεις την εικόνα.',
    parentTip: 'Κόψτε μια φωτογραφία σε 4, 6 και 8 κομμάτια. Αρχίστε από 4 και αυξήστε.',
    puzzle: { pieces: [4, 6, 8], kinds: ['rocket', 'house', 'fish'] }
  };

  const RHYMES = [
    { w: 'γάτα', r: 'πάτα', bad: ['σκύλος', 'μήλο'] },
    { w: 'μήλο', r: 'φύλλο', bad: ['ψωμί', 'καρέκλα'] },
    { w: 'λουλούδι', r: 'τραγούδι', bad: ['νερό', 'σπίτι'] },
    { w: 'ψωμί', r: 'φιλί', bad: ['γάτα', 'βουνό'] },
    { w: 'καρδιά', r: 'φωτιά', bad: ['μήλο', 'παιδί'] }
  ];
  const rhyme = {
    id: 'rimes', title: 'Ρίμες', emoji: '🎵', skill: 'Φωνολογική επίγνωση', engine: 'quiz', autoSpeak: true,
    parentTip: 'Παίξτε «βρες τη ρίμα»: «γάτα-πάτα», «μήλο-φύλλο». Οι ρίμες βοηθούν την ανάγνωση.',
    rounds() {
      return sample(RHYMES, 5).map((r) => {
        const opts = shuffle([r.r].concat(r.bad));
        return {
          prompt: 'Ποια λέξη κάνει ρίμα με «' + r.w + '»;',
          speak: 'Ποια λέξη κάνει ρίμα με ' + r.w + ';',
          options: opts.map((o) => ({ html: o, aria: o })),
          answer: opts.indexOf(r.r),
          cols: 3,
          hint: 'Πες τις λέξεις δυνατά. Ακούγονται ίδιες στο τέλος;',
          explain: 'Το «' + r.w + '» κάνει ρίμα με το «' + r.r + '».'
        };
      });
    }
  };

  const SYL = [
    { w: 'πατάτα', n: 3 }, { w: 'μήλο', n: 2 }, { w: 'ελέφαντας', n: 4 },
    { w: 'νερό', n: 2 }, { w: 'σχολείο', n: 3 }, { w: 'παιχνίδι', n: 3 },
    { w: 'καραμέλα', n: 4 }, { w: 'θάλασσα', n: 3 }
  ];
  const syllables = {
    id: 'syllables', title: 'Συλλαβές', emoji: '👏', skill: 'Φωνολογική επίγνωση', engine: 'quiz', autoSpeak: true,
    parentTip: 'Χτυπάτε παλαμάκια μία φορά για κάθε συλλαβή: πα-τά-τα (3).',
    rounds() {
      return sample(SYL, 5).map((s) => {
        const opts = shuffle([s.n, s.n + 1, Math.max(1, s.n - 1)]);
        return {
          prompt: 'Πόσες συλλαβές έχει «' + s.w + '»;',
          speak: 'Πόσες συλλαβές έχει ' + s.w.split('').join('') + ';',
          options: opts.map((n) => ({ html: String(n), aria: 'αριθμός ' + n })),
          answer: opts.indexOf(s.n),
          cols: 3,
          hint: 'Χτύπα παλαμάκια: ' + s.w + '.',
          explain: 'Το «' + s.w + '» έχει ' + s.n + ' συλλαβές.'
        };
      });
    }
  };

  function clockSVG(h, m) {
    let ticks = '';
    for (let i = 0; i < 12; i++) {
      const a = (i * 30) * Math.PI / 180;
      const x1 = 50 + 38 * Math.sin(a), y1 = 50 - 38 * Math.cos(a);
      const x2 = 50 + 43 * Math.sin(a), y2 = 50 - 43 * Math.cos(a);
      ticks += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#7b74a0" stroke-width="2.5" stroke-linecap="round"/>';
    }
    const ha = ((h % 12) + m / 60) * 30 * Math.PI / 180;
    const ma = (m * 6) * Math.PI / 180;
    const hx = 50 + 23 * Math.sin(ha), hy = 50 - 23 * Math.cos(ha);
    const mx = 50 + 34 * Math.sin(ma), my = 50 - 34 * Math.cos(ma);
    return '<svg viewBox="0 0 100 100" width="160" height="160" aria-hidden="true">' +
      '<circle cx="50" cy="50" r="47" fill="#fff" stroke="#1b1440" stroke-width="4"/>' + ticks +
      '<line x1="50" y1="50" x2="' + hx + '" y2="' + hy + '" stroke="#1b1440" stroke-width="6" stroke-linecap="round"/>' +
      '<line x1="50" y1="50" x2="' + mx + '" y2="' + my + '" stroke="#ff5d73" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="50" cy="50" r="4.5" fill="#1b1440"/></svg>';
  }
  const CLOCK = [
    { h: 3, m: 0, s: '3:00' }, { h: 6, m: 30, s: '6:30' }, { h: 9, m: 15, s: '9:15' },
    { h: 12, m: 0, s: '12:00' }, { h: 4, m: 45, s: '4:45' }
  ];
  const clock = {
    id: 'clock', title: 'Τι ώρα είναι;', emoji: '🕒', skill: 'Ώρα', engine: 'quiz', autoSpeak: true,
    parentTip: 'Δείξτε την ώρα στο ρολόι του σπιτιού: «Η ώρα είναι 6:30. Πού είναι ο μεγάλος δείκτης;»'
  };
  clock.rounds = function () {
    return sample(CLOCK, 5).map((c) => {
      const wrongs = sample(['1:00', '2:30', '5:15', '8:45', '11:00', '7:30'].filter((x) => x !== c.s), 2);
      const opts = shuffle([c.s].concat(wrongs));
      return {
        prompt: 'Τι ώρα είναι;',
        speak: 'Τι ώρα είναι;',
        visual: clockSVG(c.h, c.m),
        options: opts.map((x) => ({ html: x, aria: x })),
        answer: opts.indexOf(c.s),
        cols: 3,
        hint: 'Ο κοντούλης δείχνει την ώρα, ο μακρύς τα λεπτά.',
        explain: 'Το ρολόι δείχνει ' + c.s + '.'
      };
    });
  };

  const patterns = {
    id: 'patterns', title: 'Μοτίβα αριθμών', emoji: '🔢', skill: 'Αριθμητικά μοτίβα', engine: 'quiz',
    parentTip: 'Ρωτήστε «τι αλλάζει από τον έναν αριθμό στον άλλον;». Η διαφορά είναι το κλειδί.',
    rounds() {
      const sets = [
        { seq: [2, 4, 6], ans: 8, rule: '+2' },
        { seq: [5, 10, 15], ans: 20, rule: '+5' },
        { seq: [1, 2, 4, 8], ans: 16, rule: '×2' },
        { seq: [20, 18, 16], ans: 14, rule: '−2' },
        { seq: [3, 6, 9], ans: 12, rule: '+3' }
      ];
      return sets.map((s) => {
        const wrongs = [s.ans + 1, s.ans - 1, s.ans + 2].filter((v) => v !== s.ans && v > 0).slice(0, 3);
        const opts = shuffle([s.ans].concat(wrongs));
        return {
          prompt: 'Ποιος αριθμός συνεχίζει;',
          visual: '<div style="font-size:clamp(30px,5vw,44px);font-weight:900">' + s.seq.join(', ') + ', ?</div>',
          options: opts.map((n) => ({ html: String(n), aria: 'αριθμός ' + n })),
          answer: opts.indexOf(s.ans),
          cols: 4,
          hint: 'Κοίταξε τη διαφορά: ' + s.rule + '.',
          explain: 'Το μοτίβο είναι ' + s.rule + ', άρα μετά το ' + s.seq[s.seq.length - 1] + ' έρχεται το ' + s.ans + '.'
        };
      });
    }
  };

  const days = {
    id: 'days', title: 'Ημέρες & εποχές', emoji: '📅', skill: 'Χρόνος', engine: 'quiz', autoSpeak: true,
    parentTip: 'Ρωτήστε «τι μέρα είναι σήμερα; τι έρχεται αύριο;». Το ημερολόγιο είναι το καλύτερο εργαλείο.',
    rounds() {
      const qs = [
        { q: 'Ποια μέρα έρχεται μετά τη Δευτέρα;', a: 'Τρίτη', w: ['Τετάρτη', 'Κυριακή'] },
        { q: 'Ποια μέρα έρχεται πριν την Παρασκευή;', a: 'Πέμπτη', w: ['Σάββατο', 'Τρίτη'] },
        { q: 'Πόσες μέρες έχει η εβδομάδα;', a: '7', w: ['5', '10'] },
        { q: 'Ποια εποχή έχει χιόνι;', a: 'Χειμώνας', w: ['Καλοκαίρι', 'Άνοιξη'] },
        { q: 'Ποια εποχή έρχεται μετά το καλοκαίρι;', a: 'Φθινόπωρο', w: ['Χειμώνας', 'Άνοιξη'] }
      ];
      return qs.map((x) => {
        const opts = shuffle([x.a].concat(x.w));
        return {
          prompt: x.q,
          options: opts.map((o) => ({ html: o, aria: o })),
          answer: opts.indexOf(x.a),
          cols: 3,
          hint: 'Σκέψου τη σειρά της εβδομάδας ή των εποχών.',
          explain: 'Η σωστή απάντηση είναι: ' + x.a + '.'
        };
      });
    }
  };

  PK.GAMES[1] = PK.GAMES[1].concat([puzzle, rhyme, syllables, clock, patterns, days]);
})();
