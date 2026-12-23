/* =========================================================
   games-l2.js — Επίπεδο 2 · 7–8 ετών · «Εξερευνητές του Κόσμου»
   ========================================================= */
(function () {
  'use strict';
  const PK = window.PK;
  const { pick, randInt, shuffle, sample } = PK.util;

  const strip = (h) => String(h).replace(/<[^>]*>/g, '').trim();

  function numOptions(correct, distractors) {
    const list = shuffle([{ v: correct, ok: true }].concat(distractors.map((v) => ({ v, ok: false }))));
    return {
      options: list.map((o) => ({ html: String(o.v), aria: 'αριθμός ' + o.v })),
      answer: list.findIndex((o) => o.ok)
    };
  }

  function frac(a, b) {
    return '<span class="frac"><b>' + a + '</b><i>' + b + '</i></span>';
  }

  function pie(n, k, shade) {
    const cx = 50, cy = 50, r = 44;
    let out = '';
    if (n === 1) {
      out = '<circle cx="50" cy="50" r="' + r + '" fill="' + (shade || '#ff5d73') + '" stroke="#fff" stroke-width="2"/>';
    } else {
      for (let i = 0; i < n; i++) {
        const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const a1 = -Math.PI / 2 + ((i + 1) * 2 * Math.PI) / n;
        const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
        const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
        const large = 2 * Math.PI / n > Math.PI ? 1 : 0;
        out += '<path d="M' + cx + ' ' + cy + ' L' + x0 + ' ' + y0 +
          ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x1 + ' ' + y1 +
          ' Z" fill="' + (i < k ? (shade || '#ff5d73') : '#ffe3e8') + '" stroke="#fff" stroke-width="2"/>';
      }
    }
    return '<svg viewBox="0 0 100 100" width="170" height="170" role="img" aria-label="πίτσα σε ' + n + ' κομμάτια, ' + k + ' χρωματισμένα" style="filter:drop-shadow(0 8px 14px rgba(20,10,60,.18))">' + out + '</svg>';
  }

  function dots(rows, cols) {
    let cells = '';
    for (let i = 0; i < rows * cols; i++) {
      cells += '<span style="width:13px;height:13px;border-radius:50%;background:#3a86ff;display:block"></span>';
    }
    return '<div style="display:grid;grid-template-columns:repeat(' + cols + ',13px);gap:7px;justify-content:center;background:#eef5ff;padding:16px;border-radius:18px;border:2px solid #d6e6ff">' + cells + '</div>';
  }

  /* =========================================================
     1. Νοερά μαθηματικά
     ========================================================= */
  const mathGame = {
    id: 'math',
    title: 'Νοερά μαθηματικά',
    emoji: '🧮',
    skill: 'Πρόσθεση & αφαίρεση',
    blurb: 'Λογισμός στο μυαλό',
    engine: 'quiz',
    parentTip: 'Ρωτήστε «πόσο κάνει 8+5;» και ζητήστε να εξηγήσει ΠΩΣ το βρήκε. Η στρατηγική («κάνω 10») αξίζει περισσότερο από την απάντηση.',
    rounds() {
      const out = [];
      for (let i = 0; i < 10; i++) {
        let a, b, ans, expr, explain;
        if (i < 3) {
          a = randInt(3, 9); b = randInt(2, 9);
          ans = a + b;
          expr = a + ' + ' + b + ' = ?';
          explain = a + ' + ' + b + ' = ' + ans + '. ' + (a + b > 10
            ? ('Κάνε 10: ' + a + ' + ' + (10 - a) + ' = 10 και μετά 10 + ' + (b - (10 - a)) + ' = ' + ans + '.')
            : ('Μέτρα από το ' + a + ': ' + a + ' + 1 = ' + (a + 1) + ', ' + a + ' + 2 = ' + (a + 2) + '…'));
        } else if (i < 5) {
          a = randInt(11, 18); b = randInt(2, 8);
          ans = a - b;
          expr = a + ' − ' + b + ' = ?';
          explain = a + ' − ' + b + ' = ' + ans + '. Μέτρα πίσω ' + b + ' βήματα από το ' + a + '.';
        } else if (i < 7) {
          a = randInt(20, 48); b = randInt(10, 30);
          if ((a % 10) + (b % 10) >= 10) b = b - ((a % 10) + (b % 10) - 9);
          ans = a + b;
          expr = a + ' + ' + b + ' = ?';
          explain = a + ' + ' + b + ' = ' + ans + '. Πρόσθεσε πρώτα τις δεκάδες και μετά τις μονάδες.';
        } else if (i < 8) {
          a = randInt(3, 9);
          const sum = randInt(11, 18);
          b = sum - a;
          ans = b;
          expr = a + ' + ▢ = ' + sum;
          explain = 'Αφού ' + sum + ' − ' + a + ' = ' + b + ', τότε ' + a + ' + ' + b + ' = ' + sum + '.';
        } else if (i < 9) {
          a = randInt(4, 9) * 10; b = randInt(1, 3) * 10;
          ans = a - b;
          expr = a + ' − ' + b + ' = ?';
          explain = a + ' − ' + b + ' = ' + ans + '. Σκέψου: ' + (a / 10) + ' δεκάδες μείον ' + (b / 10) + ' δεκάδα.';
        } else {
          a = randInt(6, 12);
          ans = a + a;
          expr = a + ' + ' + a + ' = ?';
          explain = 'Το διπλάσιο του ' + a + ' είναι ' + ans + '.';
        }
        const wrongs = new Set();
        while (wrongs.size < 3) {
          const d = ans + pick([-10, -2, -1, 1, 2, 10, 9, 11]);
          if (d > 0 && d !== ans) wrongs.add(d);
        }
        const o = numOptions(ans, Array.from(wrongs));
        out.push({
          prompt: expr,
          big: true,
          speak: expr.replace('−', 'μείον').replace('+', 'συν').replace('=', 'ίσον').replace('?', 'πόσο;').replace('▢', 'τι;'),
          options: o.options,
          answer: o.answer,
          hint: 'Χώρισε τον αριθμό σε δεκάδες και μονάδες. Ή κάνε πρώτα 10.',
          explain
        });
      }
      return out;
    }
  };

  /* =========================================================
     2. Προπαίδεια με πίνακες
     ========================================================= */
  const timesGame = {
    id: 'propaideia',
    title: 'Προπαίδεια με πίνακες',
    emoji: '✖️',
    skill: 'Πολλαπλασιασμός',
    blurb: 'Δες τις σειρές και βρες',
    engine: 'quiz',
    parentTip: 'Δείξτε ότι 4×6 είναι 4 σειρές με 6. Ρωτήστε «αν το γυρίσω, αλλάζει;» — η αντιμεταθετική ιδιότητα χτίζει ευελιξία.',
    rounds() {
      return Array.from({ length: 9 }, (_, i) => {
        const max = i < 3 ? 5 : i < 6 ? 7 : 9;
        const a = randInt(2, max), b = randInt(2, max);
        const ans = a * b;
        const wrongs = new Set();
        while (wrongs.size < 3) {
          const d = ans + pick([-a, a, -2, 2, -1, 1, -b, b]);
          if (d > 0 && d !== ans) wrongs.add(d);
        }
        const o = numOptions(ans, Array.from(wrongs));
        return {
          prompt: 'Πόσες κουκκίδες είναι;',
          speak: 'Πόσες κουκκίδες είναι; ' + a + ' επί ' + b + ';',
          visual: '<div style="display:flex;flex-direction:column;gap:10px;align-items:center">' + dots(a, b) +
            '<div style="font-size:clamp(22px,4vw,32px);font-weight:900;color:#1b1440">' + a + ' × ' + b + ' = ?</div></div>',
          options: o.options,
          answer: o.answer,
          hint: 'Μέτρησε ανά ' + b + ': ' + b + ', ' + b * 2 + ', ' + b * 3 + '…',
          explain: a + ' σειρές × ' + b + ' = ' + ans + '. Δηλαδή ' + b + ' + ' + b + (a > 2 ? ' + … ' : ' ') + ' (' + a + ' φορές) = ' + ans + '.'
        };
      });
    }
  };

  /* =========================================================
     3. Ιστορίες με αριθμούς
     ========================================================= */
  const WORDPROBS = [
    { text: 'Η Άννα έχει 3 σακουλάκια. Κάθε σακουλάκι έχει 4 καραμέλες. Πόσες καραμέλες έχει συνολικά;', emoji: '🍬', ans: 12, wrong: [7, 9, 16], explain: '3 × 4 = 12 καραμέλες.' },
    { text: '24 μπισκότα μοιράζονται εξίσου σε 6 παιδιά. Πόσα παίρνει κάθε παιδί;', emoji: '🍪', ans: 4, wrong: [6, 3, 18], explain: '24 ÷ 6 = 4 μπισκότα στο καθένα.' },
    { text: 'Το τετράδιο κοστίζει 2 €. Πόσο κάνουν 5 τετράδια;', emoji: '📒', ans: 10, wrong: [7, 12, 25], explain: '5 × 2 € = 10 €.' },
    { text: 'Ο Νίκος είχε 50 €. Ξόδεψε 18 €. Πόσα του έμειναν;', emoji: '💶', ans: 32, wrong: [68, 42, 28], explain: '50 − 18 = 32 €.' },
    { text: 'Στο λεωφορείο υπάρχουν 32 παιδιά. Κατεβαίνουν 9. Πόσα μένουν;', emoji: '🚌', ans: 23, wrong: [41, 27, 21], explain: '32 − 9 = 23 παιδιά.' },
    { text: 'Ένα κουτί χωράει 8 μολύβια. Πόσα κουτιά χρειάζονται για 24 μολύβια;', emoji: '✏️', ans: 3, wrong: [4, 16, 32], explain: '24 ÷ 8 = 3 κουτιά.' },
    { text: 'Η ταινία ξεκινά στις 7:30 και διαρκεί 45 λεπτά. Τι ώρα τελειώνει;', emoji: '🎬', ans: '8:15', wrong: ['8:05', '8:45', '7:45'], explain: '7:30 + 30 λεπτά = 8:00 και + 15 = 8:15.' },
    { text: 'Ο κήπος έχει 5 σειρές με 6 φυτά. Πόσα φυτά έχει;', emoji: '🌱', ans: 30, wrong: [11, 25, 36], explain: '5 × 6 = 30 φυτά.' },
    { text: 'Αγόρασα 4 πακέτα με 5 αυτοκόλλητα. Έδωσα 2 στον φίλο μου. Πόσα έχω τώρα;', emoji: '⭐', ans: 18, wrong: [20, 22, 14], explain: '4 × 5 = 20, μετά 20 − 2 = 18.' }
  ];

  const wordGame = {
    id: 'istories',
    title: 'Ιστορίες με αριθμούς',
    emoji: '📖',
    skill: 'Προβλήματα',
    blurb: 'Διάβασε και λύσε',
    engine: 'quiz',
    parentTip: 'Όταν λύνετε πρόβλημα, ζητήστε πρώτα «τι ψάχνουμε;» και μετά «τι ξέρουμε;». Η κατανόηση προηγείται της πράξης.',
    rounds() {
      return sample(WORDPROBS, 7).map((p) => {
        const list = shuffle([{ v: p.ans, ok: true }].concat(p.wrong.map((v) => ({ v, ok: false }))));
        return {
          prompt: p.text,
          visual: '<div style="font-size:clamp(40px,8vw,60px)">' + p.emoji + '</div>',
          options: list.map((o) => ({ html: String(o.v), aria: 'απάντηση ' + o.v })),
          answer: list.findIndex((o) => o.ok),
          hint: 'Τι ψάχνουμε; Θα προσθέσουμε, θα αφαιρέσουμε, θα μοιράσουμε ή θα πολλαπλασιάσουμε;',
          explain: p.explain
        };
      });
    }
  };

  /* =========================================================
     4. Κλάσματα με πίτσα
     ========================================================= */
  const fractionGame = {
    id: 'klasmata',
    title: 'Κλάσματα με πίτσα',
    emoji: '🍕',
    skill: 'Κλάσματα',
    blurb: 'Μέρη ενός όλου',
    engine: 'quiz',
    parentTip: 'Κόψτε ένα μήλο ή μια πίτσα σε ίσα μέρη και ονομάστε τα: «ένα δεύτερο, ένα τέταρτο». Το «ίσα μέρη» είναι το κλειδί.',
    rounds() {
      const r = [];
      r.push({
        prompt: 'Τι μέρος της πίτσας είναι κόκκινο;',
        visual: pie(2, 1),
        options: [
          { html: frac(1, 2), aria: 'ένα δεύτερο' },
          { html: frac(1, 3), aria: 'ένα τρίτο' },
          { html: frac(1, 4), aria: 'ένα τέταρτο' },
          { html: frac(2, 3), aria: 'δύο τρίτα' }
        ],
        answer: 0,
        hint: 'Η πίτσα έχει 2 ίσα κομμάτια. Πόσα είναι κόκκινα;',
        explain: 'Χρωματισμένο 1 από τα 2 ίσα μέρη = ένα δεύτερο (1/2).'
      });
      r.push({
        prompt: 'Τι μέρος της πίτσας είναι κόκκινο;',
        visual: pie(4, 1),
        options: [
          { html: frac(1, 2), aria: 'ένα δεύτερο' },
          { html: frac(1, 4), aria: 'ένα τέταρτο' },
          { html: frac(3, 4), aria: 'τρία τέταρτα' },
          { html: frac(1, 8), aria: 'ένα όγδοο' }
        ],
        answer: 1,
        hint: 'Μέτρα σε πόσα ίσα κομμάτια κόπηκε.',
        explain: '1 από 4 ίσα μέρη = 1/4.'
      });
      r.push({
        prompt: 'Τι μέρος της πίτσας είναι κόκκινο;',
        visual: pie(4, 3),
        options: [
          { html: frac(1, 4), aria: 'ένα τέταρτο' },
          { html: frac(2, 4), aria: 'δύο τέταρτα' },
          { html: frac(3, 4), aria: 'τρία τέταρτα' },
          { html: frac(4, 3), aria: 'τέσσερα τρίτα' }
        ],
        answer: 2,
        hint: 'Πόσα είναι κόκκινα από τα 4;',
        explain: '3 από 4 ίσα μέρη = 3/4.'
      });
      r.push({
        prompt: 'Τι μέρος της πίτσας είναι κόκκινο;',
        visual: pie(3, 2),
        options: [
          { html: frac(1, 3), aria: 'ένα τρίτο' },
          { html: frac(2, 3), aria: 'δύο τρίτα' },
          { html: frac(3, 2), aria: 'τρία δεύτερα' },
          { html: frac(1, 2), aria: 'ένα δεύτερο' }
        ],
        answer: 1,
        hint: 'Η πίτσα έχει 3 ίσα κομμάτια.',
        explain: '2 από 3 ίσα μέρη = 2/3.'
      });
      r.push({
        prompt: 'Τι μέρος της πίτσας είναι κόκκινο;',
        visual: pie(6, 1),
        options: [
          { html: frac(1, 5), aria: 'ένα πέμπτο' },
          { html: frac(1, 6), aria: 'ένα έκτο' },
          { html: frac(1, 4), aria: 'ένα τέταρτο' },
          { html: frac(1, 3), aria: 'ένα τρίτο' }
        ],
        answer: 1,
        hint: 'Πόσα κομμάτια έχει συνολικά;',
        explain: '1 από 6 ίσα μέρη = 1/6. Όσο πιο πολλά κομμάτια, τόσο πιο μικρό το καθένα.'
      });
      const o6 = numOptions(3, [4, 6, 2]);
      r.push({
        prompt: 'Πόσο είναι το <b>1/4</b> των 12 μπισκότων;',
        visual: '<div style="display:flex;flex-wrap:wrap;gap:4px;justify-content:center;max-width:300px;font-size:30px">' +
          Array.from({ length: 12 }, () => '<span>🍪</span>').join('') + '</div>',
        options: o6.options,
        answer: o6.answer,
        hint: 'Χώρισε τα 12 σε 4 ίσες ομάδες.',
        explain: '12 ÷ 4 = 3. Το 1/4 των 12 είναι 3.'
      });
      r.push({
        prompt: 'Ποιο κλάσμα είναι <b>μεγαλύτερο</b>;',
        options: [
          { html: frac(1, 2), aria: 'ένα δεύτερο' },
          { html: frac(1, 4), aria: 'ένα τέταρτο' },
          { html: frac(1, 8), aria: 'ένα όγδοο' }
        ],
        answer: 0,
        hint: 'Όσο πιο πολλά κομμάτια, τόσο πιο μικρό κάθε κομμάτι.',
        explain: 'Όσο μικρότερος ο παρονομαστής, τόσο μεγαλύτερο το κλάσμα: 1/2 > 1/4 > 1/8.'
      });
      const o8 = numOptions(6, [2, 4, 8]);
      r.push({
        prompt: 'Πόσο είναι τα <b>3/4</b> των 8 μπαλονιών;',
        visual: '<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:240px;font-size:32px">' +
          Array.from({ length: 8 }, () => '<span>🎈</span>').join('') + '</div>',
        options: o8.options,
        answer: o8.answer,
        hint: 'Πρώτα βρες το 1/4 των 8 και μετά πάρε 3 τέτοια.',
        explain: '8 ÷ 4 = 2, και 3 × 2 = 6. Τα 3/4 των 8 είναι 6.'
      });
      return r;
    }
  };

  /* =========================================================
     5. Ορθογραφία
     ========================================================= */
  const SPELLING = [
    { word: 'θάλασσα', wrong: ['θάλασα', 'θάλασσηα'], emoji: '🌊', rule: 'Δύο σίγμα: θά-λασ-σα.' },
    { word: 'μπάλα', wrong: ['μπάλλα', 'μπάλαα'], emoji: '⚽', rule: 'Η μπάλα γράφεται με ένα λ.' },
    { word: 'μέλισσα', wrong: ['μέλισα', 'μέλησσα'], emoji: '🐝', rule: 'Δύο σίγμα: μέ-λισ-σα.' },
    { word: 'γλώσσα', wrong: ['γλώσα', 'γλόσσα'], emoji: '👅', rule: 'Δύο σίγμα και ώμεγα: γλώσ-σα.' },
    { word: 'μήλο', wrong: ['μίλο', 'μήλω'], emoji: '🍎', rule: 'Το μήλο θέλει ήτα (η).' },
    { word: 'ψωμί', wrong: ['ψομί', 'ψωμή'], emoji: '🍞', rule: 'Το ψωμί τελειώνει σε -ί (γιώτα).' },
    { word: 'σπίτι', wrong: ['σπήτι', 'σπίτη'], emoji: '🏠', rule: 'Το σπίτι θέλει γιώτα.' },
    { word: 'νερό', wrong: ['ναιρό', 'νηρό'], emoji: '💧', rule: 'Το νερό θέλει έψιλον.' },
    { word: 'αύριο', wrong: ['άβριο', 'αύρηο'], emoji: '🌅', rule: 'Το αύριο θέλει ύψιλον.' },
    { word: 'ευχαριστώ', wrong: ['ευχαριτώ', 'εφχαριστώ'], emoji: '🙏', rule: 'Ευ- και -ώ με ωμέγα.' },
    { word: 'κήπος', wrong: ['κίπος', 'κήππος'], emoji: '🌷', rule: 'Ο κήπος θέλει ήτα και ένα π.' },
    { word: 'φίλος', wrong: ['φήλος', 'φύλος'], emoji: '🧑‍🤝‍🧑', rule: 'Ο φίλος θέλει γιώτα.' }
  ];

  const spellingGame = {
    id: 'orthografia',
    title: 'Ορθογραφία',
    emoji: '✍️',
    skill: 'Ορθογραφία',
    blurb: 'Ποια γραφή είναι σωστή;',
    engine: 'quiz',
    parentTip: 'Μη διορθώνετε κάθε λάθος την ώρα που γράφει. Μαζέψτε 2-3 λέξεις και δουλέψτε τες με παιχνίδι («ποια είναι η σωστή;»).',
    rounds() {
      return sample(SPELLING, 8).map((w) => {
        const opts = shuffle([{ w: w.word, ok: true }].concat(w.wrong.map((x) => ({ w: x, ok: false }))));
        return {
          prompt: 'Ποια λέξη είναι σωστά γραμμένη;',
          visual: '<div style="font-size:clamp(38px,7vw,56px)">' + w.emoji + '</div>',
          options: opts.map((o) => ({ html: o.w, aria: o.w })),
          answer: opts.findIndex((o) => o.ok),
          hint: 'Πες τη λέξη δυνατά και κοίταξε ένα-ένα τα γράμματά της.',
          explain: w.rule
        };
      });
    }
  };

  /* =========================================================
     6. Λέξεις & σημασίες
     ========================================================= */
  const VOCAB = [
    { q: 'Ο Γιώργος είναι πολύ <b>χαρούμενος</b> σήμερα.', ask: 'Ποια λέξη σημαίνει το ίδιο;', ans: 'ευτυχισμένος', wrong: ['λυπημένος', 'θυμωμένος'], emoji: '😄' },
    { q: 'Το ποτάμι είναι <b>γρήγορο</b>.', ask: 'Ποια λέξη σημαίνει το ίδιο;', ans: 'γοργό', wrong: ['ήσυχο', 'βαθύ'], emoji: '🌊' },
    { q: 'Το σπίτι είναι <b>μεγάλο</b>.', ask: 'Ποια λέξη σημαίνει το αντίθετο;', ans: 'μικρό', wrong: ['τεράστιο', 'ψηλό'], emoji: '🏠' },
    { q: 'Το νερό είναι <b>κρύο</b>.', ask: 'Ποια λέξη σημαίνει το αντίθετο;', ans: 'ζεστό', wrong: ['παγωμένο', 'καθαρό'], emoji: '🧊' },
    { q: 'Ο αγώνας <b>ξεκίνησε</b> στις πέντε.', ask: 'Ποια λέξη σημαίνει το ίδιο;', ans: 'άρχισε', wrong: ['τελείωσε', 'σταμάτησε'], emoji: '🏁' },
    { q: 'Ο δρόμος είναι <b>ανοιχτός</b>.', ask: 'Ποια λέξη σημαίνει το αντίθετο;', ans: 'κλειστός', wrong: ['φαρδύς', 'καθαρός'], emoji: '🛣️' },
    { q: 'Η Μαρία είναι <b>ψηλή</b>.', ask: 'Ποια λέξη σημαίνει το αντίθετο;', ans: 'κοντή', wrong: ['λεπτή', 'δυνατή'], emoji: '📏' },
    { q: 'Το βιβλίο είναι <b>βαρύ</b>.', ask: 'Ποια λέξη σημαίνει το αντίθετο;', ans: 'ελαφρύ', wrong: ['μεγάλο', 'παλιό'], emoji: '📚' },
    { q: 'Ο φίλος μου είναι <b>έξυπνος</b>.', ask: 'Ποια λέξη σημαίνει το ίδιο;', ans: 'ευφυής', wrong: ['δυνατός', 'ήσυχος'], emoji: '🧠' },
    { q: 'Ήρθε <b>νωρίς</b> στο σχολείο.', ask: 'Ποια λέξη σημαίνει το αντίθετο;', ans: 'αργά', wrong: ['γρήγορα', 'πρώτα'], emoji: '⏰' },
    { q: 'Το φαγητό είναι <b>νόστιμο</b>.', ask: 'Ποια λέξη σημαίνει το ίδιο;', ans: 'γευστικό', wrong: ['άγριο', 'κρύο'], emoji: '🍲' },
    { q: 'Η θάλασσα είναι <b>ήρεμη</b>.', ask: 'Ποια λέξη σημαίνει το αντίθετο;', ans: 'ταραγμένη', wrong: ['γαλάζια', 'βαθιά'], emoji: '🌊' }
  ];

  const vocabGame = {
    id: 'lexeis',
    title: 'Λέξεις & σημασίες',
    emoji: '💬',
    skill: 'Λεξιλόγιο',
    blurb: 'Συνώνυμα & αντίθετα',
    engine: 'quiz',
    parentTip: 'Στα παραμύθια σταματήστε και ρωτήστε «τι σημαίνει αυτή η λέξη;». Τα συνώνυμα και τα αντίθετα χτίζουν πλούσιο λεξιλόγιο.',
    rounds() {
      return sample(VOCAB, 8).map((v) => {
        const opts = shuffle([{ w: v.ans, ok: true }].concat(v.wrong.map((x) => ({ w: x, ok: false }))));
        return {
          prompt: v.q + '<br><span style="font-size:.72em;color:#544c7a">' + v.ask + '</span>',
          visual: '<div style="font-size:clamp(34px,6vw,48px)">' + v.emoji + '</div>',
          options: opts.map((o) => ({ html: o.w, aria: o.w })),
          answer: opts.findIndex((o) => o.ok),
          hint: 'Δοκίμασε να βάλεις την κάθε λέξη στην πρόταση. Βγάζει νόημα;',
          explain: 'Η σωστή λέξη είναι «' + v.ans + '».'
        };
      });
    }
  };

  /* =========================================================
     7. Μνήμη αριθμών
     ========================================================= */
  const digitGame = {
    id: 'mnimi-arithmon',
    title: 'Μνήμη αριθμών',
    emoji: '🔢',
    skill: 'Μνήμη εργασίας',
    blurb: 'Θυμήσου τη σειρά',
    engine: 'simon',
    parentTip: 'Πείτε ένα τηλεφωνικό νούμερο ή μια σειρά αριθμών και ζητήστε να την επαναλάβει. Μεγαλώστε σταδιακά.',
    simon: { mode: 'digits', rounds: 5, start: 3 }
  };

  /* =========================================================
     8. Σταμάτα & Πήγαινε
     ========================================================= */
  const goNoGo = {
    id: 'stopgo',
    title: 'Σταμάτα & Πήγαινε',
    emoji: '🚦',
    skill: 'Αυτοέλεγχος',
    blurb: 'Πάτα μόνο τον βάτραχο',
    engine: 'gonogo',
    parentTip: 'Το «σταμάτα και σκέψου» είναι δεξιότητα, όχι ταλέντο. Παίξτε «σιωπή 10 δευτερολέπτων» και επαινέστε την αναμονή.',
    gg: { trials: 30, go: { emoji: '🐸' }, no: { emoji: '🐍' } }
  };

  /* =========================================================
     9. Το περίεργο ένα
     ========================================================= */
  const ODD = [
    { opts: ['🍎', '🍌', '🍇', '🥕'], ans: 3, why: 'Το καρότο είναι λαχανικό. Τα άλλα είναι φρούτα.' },
    { opts: ['🐶', '🐱', '🐰', '🚗'], ans: 3, why: 'Το αυτοκίνητο δεν είναι ζώο.' },
    { opts: ['⚽', '🏀', '🎾', '📚'], ans: 3, why: 'Το βιβλίο δεν είναι άθλημα.' },
    { opts: ['2', '4', '6', '7'], ans: 3, why: 'Το 7 είναι μονός. Τα άλλα είναι ζυγοί.' },
    { opts: ['5', '10', '15', '22'], ans: 3, why: 'Το 22 δεν είναι πολλαπλάσιο του 5.' },
    { opts: ['🔴', '🔵', '🟢', '🔺'], ans: 3, why: 'Το τρίγωνο δεν είναι κύκλος.' },
    { opts: ['🚗', '🚌', '🚲', '🐟'], ans: 3, why: 'Το ψάρι δεν είναι όχημα.' },
    { opts: ['4', '8', '12', '15'], ans: 3, why: 'Το 15 δεν είναι πολλαπλάσιο του 4.' }
  ];

  const oddGame = {
    id: 'periergo',
    title: 'Το περίεργο ένα',
    emoji: '🔍',
    skill: 'Λογική ταξινόμηση',
    blurb: 'Ποιο δεν ταιριάζει;',
    engine: 'quiz',
    parentTip: 'Ρωτήστε «γιατί δεν ταιριάζει;» και δεχτείτε κάθε λογική εξήγηση. Η αιτιολόγηση μετράει περισσότερο από τη σωστή απάντηση.',
    rounds() {
      return shuffle(ODD).map((o) => ({
        prompt: 'Ποιο <b>δεν ταιριάζει</b> με τα άλλα;',
        options: o.opts.map((x, k) => ({ html: x, aria: 'επιλογή ' + (k + 1) })),
        answer: o.ans,
        hint: 'Σκέψου σε ποια κατηγορία ανήκει το καθένα.',
        explain: o.why
      }));
    }
  };

  /* =========================================================
     10. Γύρνα το σχήμα
     ========================================================= */
  const rotationGame = {
    id: 'gyrna',
    title: 'Γύρνα το σχήμα',
    emoji: '🔄',
    skill: 'Χωρική σκέψη',
    blurb: 'Ίδιο σχήμα, γυρισμένο',
    engine: 'rotation',
    parentTip: 'Παίξτε με τουβλάκια: γυρίστε ένα σχήμα και ρωτήστε «είναι το ίδιο ή ο καθρέφτης του;».',
    rot: { cells: 4, count: 8, angles: [90, 180, 270], options: 4 }
  };

  PK.GAMES = PK.GAMES || {};
  PK.GAMES[2] = [mathGame, timesGame, wordGame, fractionGame, spellingGame, vocabGame, digitGame, goNoGo, oddGame, rotationGame];
})();
