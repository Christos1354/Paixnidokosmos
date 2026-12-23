/* =========================================================
   extra-l3.js — Επίπεδο 4 (9–10) · 6 επιπλέον παιχνίδια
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
  function frac(a, b) {
    return '<span class="frac"><b>' + a + '</b><i>' + b + '</i></span>';
  }

  const puzzle = {
    id: 'pazl3', title: 'Παζλ', emoji: '🧩', skill: 'Οπτική σύνθεση', engine: 'puzzle',
    voiceIntro: 'Άγγιξε δύο κομμάτια για να τα αλλάξεις και να φτιάξεις την εικόνα.',
    parentTip: 'Ζητήστε από το παιδί να περιγράψει τη στρατηγική του πριν μετακινήσει κομμάτια.',
    puzzle: { pieces: [4, 6, 8], kinds: ['rocket', 'house', 'fish'] }
  };

  function rectSVG(w, h) {
    return '<svg viewBox="0 0 200 160" width="220" height="176" aria-hidden="true">' +
      '<rect x="30" y="30" width="140" height="100" fill="#DBEAFE" stroke="#2563EB" stroke-width="4" rx="4"/>' +
      '<text x="100" y="22" text-anchor="middle" font-size="16" font-weight="700" fill="#1b1440">' + w + ' μ.</text>' +
      '<text x="14" y="85" text-anchor="middle" font-size="16" font-weight="700" fill="#1b1440" transform="rotate(-90 14 85)">' + h + ' μ.</text>' +
      '</svg>';
  }

  const area = {
    id: 'area', title: 'Εμβαδόν & περίμετρος', emoji: '📏', skill: 'Γεωμετρία', engine: 'quiz',
    parentTip: 'Μετρήστε ένα τραπέζι με χάρακα. Εμβαδόν = μήκος × πλάτος, περίμετρος = γύρος.',
    rounds() {
      return [
        choice('Ορθογώνιο 5 μ. × 3 μ. Ποιο είναι το <b>εμβαδόν</b>;', { html: '15 τ.μ.' }, [{ html: '8 τ.μ.' }, { html: '16 τ.μ.' }], 'Εμβαδόν = 5 × 3 = 15 τετραγωνικά μέτρα.', { visual: rectSVG(5, 3) }),
        choice('Ορθογώνιο 5 μ. × 3 μ. Ποια είναι η <b>περίμετρος</b>;', { html: '16 μ.' }, [{ html: '15 μ.' }, { html: '8 μ.' }], 'Περίμετρος = 2 × (5 + 3) = 16 μέτρα.', { visual: rectSVG(5, 3) }),
        choice('Τετράγωνο πλευράς 4 μ. Ποια είναι η <b>περίμετρος</b>;', { html: '16 μ.' }, [{ html: '8 μ.' }, { html: '12 μ.' }], 'Περίμετρος τετραγώνου = 4 × πλευρά = 16 μέτρα.', { visual: rectSVG(4, 4) }),
        choice('Ορθογώνιο 8 μ. × 2 μ. Ποιο είναι το <b>εμβαδόν</b>;', { html: '16 τ.μ.' }, [{ html: '10 τ.μ.' }, { html: '20 τ.μ.' }], 'Εμβαδόν = 8 × 2 = 16 τ.μ.', { visual: rectSVG(8, 2) }),
        num('Ορθογώνιο έχει εμβαδόν 24 τ.μ. και πλάτος 4 μ. Πόσο είναι το μήκος;', 6, [5, 8, 12], 'Μήκος = εμβαδόν ÷ πλάτος = 24 ÷ 4 = 6 μ.')
      ];
    }
  };

  function bars(data) {
    const max = Math.max.apply(null, data.map((d) => d.value));
    return '<div class="barchart">' + data.map((d) =>
      '<div class="barcol"><b>' + d.value + '</b><div class="bar" style="height:' + Math.round((d.value / max) * 150) + 'px;background:' + d.color + '"></div><span>' + d.label + '</span></div>'
    ).join('') + '</div>';
  }
  const DATASET = [
    { label: 'Μήλα', value: 4, color: '#ff5d73' },
    { label: 'Μπανάνες', value: 7, color: '#ffc93c' },
    { label: 'Αχλάδια', value: 3, color: '#84cc16' },
    { label: 'Σταφύλια', value: 6, color: '#8338ec' }
  ];
  const charts = {
    id: 'charts', title: 'Γραφήματα & μέσος όρος', emoji: '📊', skill: 'Δεδομένα', engine: 'quiz',
    parentTip: 'Ρωτήστε «τι δείχνει το γράφημα; ποιο είναι το πιο μεγάλο;». Η ανάγνωση γραφημάτων είναι δεξιότητα του 21ου αιώνα.',
    rounds() {
      return [
        num('Πόσα φρούτα συνολικά δείχνει το γράφημα;', 20, [18, 22, 24], '4 + 7 + 3 + 6 = 20 φρούτα.', { visual: bars(DATASET) }),
        choice('Ποιο φρούτο έχει τη <b>μεγαλύτερη</b> ποσότητα;', { html: 'Μπανάνες' }, [{ html: 'Μήλα' }, { html: 'Σταφύλια' }], 'Οι μπανάνες έχουν 7, η μεγαλύτερη μπάρα.', { visual: bars(DATASET) }),
        num('Πόσα περισσότερα είναι τα σταφύλια από τα αχλάδια;', 3, [2, 4, 5], '6 − 3 = 3.', { visual: bars(DATASET) }),
        num('Ποιος είναι ο μέσος όρος των τεσσάρων ποσοτήτων;', 5, [4, 6, 7], '20 ÷ 4 = 5.', { visual: bars(DATASET) }),
        num('Αν τα μήλα αυξηθούν κατά 2, πόσα θα είναι;', 6, [5, 7, 8], '4 + 2 = 6.', { visual: bars(DATASET) })
      ];
    }
  };

  function plane(x, y) {
    const cx = 100 + x * 18, cy = 100 - y * 18;
    return '<svg viewBox="0 0 200 200" width="220" height="220" aria-hidden="true">' +
      '<rect width="200" height="200" fill="#f7f4ff"/>' +
      '<line x1="10" y1="100" x2="190" y2="100" stroke="#7b74a0" stroke-width="2"/>' +
      '<line x1="100" y1="10" x2="100" y2="190" stroke="#7b74a0" stroke-width="2"/>' +
      '<text x="184" y="94" font-size="10" fill="#7b74a0">x</text><text x="106" y="18" font-size="10" fill="#7b74a0">y</text>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="7" fill="#ff3d5a" stroke="#fff" stroke-width="2"/>' +
      '</svg>';
  }
  const coords = {
    id: 'coords4', title: 'Συντεταγμένες επιπέδου', emoji: '📍', skill: 'Καρτεσιανό επίπεδο', engine: 'quiz',
    parentTip: 'Σχεδιάστε άξονες x και y και παίξτε «βρες το σημείο» με θετικούς και αρνητικούς αριθμούς.',
    rounds() {
      const pts = [[2, 3], [-3, 1], [4, -2], [-2, -4], [1, 3]];
      return pts.map((p) => {
        const correct = '(' + p[0] + ', ' + p[1] + ')';
        const wrongs = ['(' + p[1] + ', ' + p[0] + ')', '(' + (-p[0]) + ', ' + p[1] + ')', '(' + p[0] + ', ' + (-p[1]) + ')'];
        return choice('Ποιες είναι οι συντεταγμένες του κόκκινου σημείου;', { html: correct }, wrongs.map((w) => ({ html: w })), 'Το σημείο είναι στο x = ' + p[0] + ' και y = ' + p[1] + '.', { visual: plane(p[0], p[1]), cols: 2 });
      });
    }
  };

  function clues(list) {
    return '<div style="display:flex;flex-direction:column;gap:6px;max-width:520px">' + list.map((c) =>
      '<div style="display:flex;gap:8px;background:#fff8e6;border:2px solid #ffe0a3;border-radius:12px;padding:8px 12px;font-size:13px;font-weight:750;color:#6b4700;text-align:left"><span>🔎</span><span>' + c + '</span></div>'
    ).join('') + '</div>';
  }
  const logic = {
    id: 'logic4', title: 'Λογικό πλέγμα', emoji: '🕵️', skill: 'Απαγωγή', engine: 'quiz',
    parentTip: 'Δώστε 2-3 στοιχεία και αφήστε το παιδί να αποκλείσει. Ρωτήστε «τι μένει σίγουρα;».',
    rounds() {
      return [
        {
          prompt: 'Ποιος έχει τον σκύλο;',
          visual: clues(['Η Βίκυ έχει ψάρι.', 'Ο Άρης δεν έχει γάτα.', 'Ο Γιώργος δεν έχει ψάρι.']),
          options: [{ html: 'Άρης' }, { html: 'Βίκυ' }, { html: 'Γιώργος' }],
          answer: 0,
          cols: 3,
          explain: 'Η Βίκυ έχει ψάρι. Μένουν σκύλος/γάτα. Ο Άρης δεν έχει γάτα, άρα έχει σκύλο.'
        },
        {
          prompt: 'Ποιο σπίτι είναι της Μαρίας;',
          visual: clues(['Το μπλε σπίτι είναι του Νίκου.', 'Η Μαρία δεν μένει στο κόκκινο.', 'Το πράσινο δεν είναι του Νίκου.']),
          options: [{ html: 'Κόκκινο' }, { html: 'Μπλε' }, { html: 'Πράσινο' }],
          answer: 2,
          cols: 3,
          explain: 'Ο Νίκος μένει στο μπλε. Η Μαρία δεν μένει στο κόκκινο, άρα μένει στο πράσινο.'
        },
        {
          prompt: 'Πόσων χρονών είναι η Βίκυ;',
          visual: clues(['Ο Γιώργος είναι 8.', 'Η Βίκυ δεν είναι 10.', 'Ο Άρης δεν είναι 8.']),
          options: [{ html: '8' }, { html: '9' }, { html: '10' }],
          answer: 1,
          cols: 3,
          explain: 'Ο Γιώργος είναι 8. Μένουν 9 και 10. Η Βίκυ δεν είναι 10, άρα είναι 9.'
        }
      ];
    }
  };

  const probability = {
    id: 'probability4', title: 'Πιθανότητες', emoji: '🎲', skill: 'Πιθανότητες', engine: 'quiz',
    parentTip: 'Παίξτε με ζάρι και κέρμα. Ρωτήστε «είναι δίκαιο; πόσες φορές περιμένεις;».',
    rounds() {
      return [
        choice('Σακούλι με 2 κόκκινα και 3 μπλε. Ποια είναι η πιθανότητα <b>κόκκινο</b>;', { html: frac(2, 5) }, [{ html: frac(3, 5) }, { html: frac(2, 3) }], '2 κόκκινα από 5 συνολικά: 2/5.'),
        choice('Δίκαιο ζάρι. Ποια είναι η πιθανότητα <b>άρτιου</b>;', { html: frac(1, 2) }, [{ html: frac(2, 3) }, { html: frac(1, 6) }], 'Τα άρτια είναι 3 από 6: 1/2.'),
        choice('Τροχός 4 ίσων χρωμάτων. Πιθανότητα <b>κόκκινο</b>;', { html: frac(1, 4) }, [{ html: frac(1, 2) }, { html: frac(1, 8) }], '1 από 4 ίσα μέρη: 1/4.'),
        choice('Νόμισμα. Πιθανότητα <b>κορώνα</b>;', { html: frac(1, 2) }, [{ html: frac(1, 4) }, { html: frac(2, 2) }], 'Δύο ισοπίθανα αποτελέσματα: 1/2.'),
        num('40 περιστροφές σε τροχό 4 χρωμάτων. Πόσες <b>περίπου</b> κόκκινες;', 10, [8, 12, 20], 'Το 1/4 των 40 είναι 10.')
      ];
    }
  };

  PK.GAMES[3] = PK.GAMES[3].concat([puzzle, area, charts, coords, logic, probability]);
})();
