/* =========================================================
   games-l1.js — Επίπεδο 1 · 5–6 ετών · «Μικροί Εξερευνητές»
   ========================================================= */
(function () {
  'use strict';
  const PK = window.PK;
  const { pick, randInt, shuffle, sample } = PK.util;
  const C = PK.COLORS;
  const S = PK.SHAPE_NAMES;

  /* ---------- βοηθητικά ---------- */
  const shapeOpt = (kind, color, aria) => ({
    html: '<span class="opt__emoji" style="display:block;line-height:0">' + PK.shapeSVG(kind, color.hex, 84) + '</span>',
    aria: aria || (color.name + ' ' + S[kind])
  });

  function groupHTML(emoji, n) {
    return '<div style="display:flex;flex-wrap:wrap;gap:2px;justify-content:center;max-width:190px;font-size:clamp(22px,4vw,30px);line-height:1.1">' +
      Array.from({ length: n }, () => '<span>' + emoji + '</span>').join('') + '</div>';
  }

  /* =========================================================
     1. Χρωματο-σχήματα
     ========================================================= */
  const colorGame = {
    id: 'xromata',
    title: 'Χρωματο-σχήματα',
    emoji: '🔺',
    skill: 'Χρώματα & σχήματα',
    blurb: 'Βρες το σχήμα που ταιριάζει',
    engine: 'quiz',
    autoSpeak: true,
    parentTip: 'Παίξτε «κυνήγι χρώματος» στο σπίτι: «Βρες 3 κόκκινα πράγματα». Ονομάζετε μαζί χρώμα και σχήμα.',
    rounds() {
      const shapes = ['circle', 'square', 'triangle', 'star', 'heart', 'diamond'];
      return Array.from({ length: 8 }, (_, i) => {
        const mode = i < 3 ? 'color' : i < 6 ? 'shape' : 'both';
        const targetShape = pick(shapes);
        const targetColor = pick(C);
        const opts = [{ s: targetShape, c: targetColor }];
        let guard = 0;
        while (opts.length < 4 && guard++ < 80) {
          const s = pick(shapes), c = pick(C);
          if (mode === 'color' && c.id === targetColor.id) continue;
          if (mode === 'shape' && s === targetShape) continue;
          if (mode === 'both' && s === targetShape && c.id === targetColor.id) continue;
          if (opts.some((o) => o.s === s && o.c.id === c.id)) continue;
          opts.push({ s, c });
        }
        const shuffled = shuffle(opts);
        const answer = shuffled.findIndex((o) => o.s === targetShape && o.c.id === targetColor.id);
        const prompt =
          mode === 'color' ? 'Βρες το <b>' + targetColor.name + '</b> σχήμα.' :
          mode === 'shape' ? 'Βρες τον/το <b>' + S[targetShape] + '</b>.' :
          'Βρες το <b>' + targetColor.name + ' ' + S[targetShape] + '</b>.';
        return {
          prompt,
          speak: stripHtml(prompt),
          options: shuffled.map((o) => shapeOpt(o.s, o.c)),
          answer,
          hint: mode === 'color' ? 'Κοίταξε μόνο το χρώμα, όχι το σχήμα.' : mode === 'shape' ? 'Κοίταξε μόνο το σχήμα, όχι το χρώμα.' : 'Πρέπει να ταιριάζουν και τα δύο: χρώμα ΚΑΙ σχήμα.',
          explain: 'Το σωστό είναι το ' + targetColor.name + ' ' + S[targetShape] + '.'
        };
      });
    }
  };

  function stripHtml(h) { return String(h).replace(/<[^>]*>/g, ''); }

  /* =========================================================
     2. Μέτρησε μαζί μου
     ========================================================= */
  const COUNT_SETS = [
    { emoji: '🍎', prompt: 'Πόσα μήλα;', name: 'μήλα' },
    { emoji: '🐟', prompt: 'Πόσα ψάρια;', name: 'ψάρια' },
    { emoji: '🦋', prompt: 'Πόσες πεταλούδες;', name: 'πεταλούδες' },
    { emoji: '⭐', prompt: 'Πόσα αστέρια;', name: 'αστέρια' },
    { emoji: '🍓', prompt: 'Πόσες φράουλες;', name: 'φράουλες' },
    { emoji: '🐞', prompt: 'Πόσες πασχαλίτσες;', name: 'πασχαλίτσες' },
    { emoji: '🌸', prompt: 'Πόσα λουλούδια;', name: 'λουλούδια' },
    { emoji: '🎈', prompt: 'Πόσα μπαλόνια;', name: 'μπαλόνια' },
    { emoji: '🍪', prompt: 'Πόσα μπισκότα;', name: 'μπισκότα' },
    { emoji: '🐣', prompt: 'Πόσα πουλάκια;', name: 'πουλάκια' }
  ];

  const countGame = {
    id: 'metrisi',
    title: 'Μέτρησε μαζί μου',
    emoji: '🖐️',
    skill: 'Αρίθμηση 1–10',
    blurb: 'Άγγιξε και μέτρησε',
    engine: 'count',
    autoSpeak: true,
    parentTip: 'Μετρήστε σκαλοπάτια, κουτάλια ή παιχνίδια αγγίζοντας ένα-ένα. Η αντιστοιχία «ένα άγγιγμα – ένας αριθμός» είναι το θεμέλιο των μαθηματικών.',
    rounds() {
      const sets = shuffle(COUNT_SETS).slice(0, 8);
      return sets.map((set, i) => {
        const n = i < 3 ? randInt(3, 5) : i < 6 ? randInt(5, 8) : randInt(7, 10);
        const values = new Set([n]);
        while (values.size < 4) {
          const v = n + pick([-2, -1, 1, 2, 3]);
          if (v > 0 && v <= 12) values.add(v);
        }
        return {
          emoji: set.emoji,
          n,
          prompt: set.prompt,
          options: Array.from(values),
          explain: 'Είναι ' + n + '. Μέτρα: ' + Array.from({ length: n }, (_, k) => k + 1).join(', ') + '.',
          hint: 'Άγγιξε κάθε εικόνα μία φορά. Μέτρα δυνατά.'
        };
      });
    }
  };

  /* =========================================================
     3. Περισσότερα ή λιγότερα;
     ========================================================= */
  const compareGame = {
    id: 'perissotera',
    title: 'Περισσότερα ή λιγότερα;',
    emoji: '⚖️',
    skill: 'Σύγκριση ποσοτήτων',
    blurb: 'Ποια ομάδα έχει πιο πολλά;',
    engine: 'quiz',
    autoSpeak: true,
    parentTip: 'Στο τραπέζι συγκρίνετε πιάτα και ποτήρια: «Ποια ομάδα έχει περισσότερα; Πόσα παραπάνω;»',
    rounds() {
      const emojis = ['🍎', '🐟', '⭐', '🍓', '🐞', '🎈'];
      return Array.from({ length: 8 }, (_, i) => {
        const base = randInt(3, 8);
        const diff = randInt(1, 3);
        const more = Math.random() < 0.5;
        const a = base + (more ? 0 : diff);
        const b = base + (more ? diff : 0);
        const askMore = i % 2 === 0;
        const emoji = pick(emojis);
        const answer = (askMore ? a > b : a < b) ? 0 : 1;
        return {
          prompt: askMore ? 'Ποια ομάδα έχει <b>περισσότερα</b>;' : 'Ποια ομάδα έχει <b>λιγότερα</b>;',
          speak: askMore ? 'Ποια ομάδα έχει περισσότερα;' : 'Ποια ομάδα έχει λιγότερα;',
          visual:
            '<div class="cmp-visual">' +
              '<div class="cmp-side" aria-label="αριστερά ' + a + '"><div style="font-size:11px;font-weight:900;color:#7b74a0;margin-bottom:2px">Α</div>' + groupHTML(emoji, a) + '</div>' +
              '<div class="cmp-vs">ή</div>' +
              '<div class="cmp-side" aria-label="δεξιά ' + b + '"><div style="font-size:11px;font-weight:900;color:#7b74a0;margin-bottom:2px">Β</div>' + groupHTML(emoji, b) + '</div>' +
            '</div>',
          options: [
            { html: '⬅️ Αριστερά', aria: 'αριστερά' },
            { html: '➡️ Δεξιά', aria: 'δεξιά' }
          ],
          answer,
          hint: 'Μέτρα και τις δύο ομάδες. Θυμήσου: περισσότερα = πιο πολλά.',
          explain: 'Αριστερά ' + a + ', δεξιά ' + b + '. ' + (a > b ? 'Αριστερά έχει περισσότερα.' : a < b ? 'Δεξιά έχει περισσότερα.' : 'Ίσα είναι!')
        };
      });
    }
  };

  /* =========================================================
     4. Μνήμη ζώων
     ========================================================= */
  const memoryGame = {
    id: 'mnimi',
    title: 'Μνήμη ζώων',
    emoji: '🐼',
    skill: 'Μνήμη & προσοχή',
    blurb: 'Βρες τα ζευγάρια',
    engine: 'memory',
    parentTip: 'Παίξτε «θυμάμαι τι είδα»: δείξτε 4 αντικείμενα, κρύψτε ένα και ρωτήστε ποιο λείπει.',
    setup() {
      const pool = ['🐶', '🐱', '🐸', '🦊', '🐼', '🦁', '🐰', '🐨', '🐷', '🐵'];
      return { pairs: sample(pool, 6), cols: 4 };
    }
  };

  /* =========================================================
     5. Ταξινόμησε τα καλάθια
     ========================================================= */
  const sortGame = {
    id: 'taxinomisi',
    title: 'Ταξινόμησε τα καλάθια',
    emoji: '🧺',
    skill: 'Κατηγοριοποίηση',
    blurb: 'Φρούτα, ζώα, οχήματα',
    engine: 'sort',
    parentTip: 'Στο συρτάρι ή στο πλυντήριο πιάτων ταξινομήστε μαζί: «Πού πάνε τα κουτάλια; Πού τα πιάτα;»',
    setup() {
      return {
        bins: [
          { id: 'fruit', label: 'Φρούτα', emoji: '🍎', color: '#ff5d73' },
          { id: 'animal', label: 'Ζώα', emoji: '🐾', color: '#3a86ff' },
          { id: 'car', label: 'Οχήματα', emoji: '🚗', color: '#20c4b0' }
        ],
        items: [
          { emoji: '🍌', bin: 'fruit', name: 'μπανάνα' },
          { emoji: '🍇', bin: 'fruit', name: 'σταφύλι' },
          { emoji: '🍓', bin: 'fruit', name: 'φράουλα' },
          { emoji: '🍊', bin: 'fruit', name: 'πορτοκάλι' },
          { emoji: '🐶', bin: 'animal', name: 'σκύλος' },
          { emoji: '🐱', bin: 'animal', name: 'γάτα' },
          { emoji: '🦊', bin: 'animal', name: 'αλεπού' },
          { emoji: '🐸', bin: 'animal', name: 'βάτραχος' },
          { emoji: '🚗', bin: 'car', name: 'αυτοκίνητο' },
          { emoji: '🚌', bin: 'car', name: 'λεωφορείο' },
          { emoji: '🚲', bin: 'car', name: 'ποδήλατο' },
          { emoji: '🚂', bin: 'car', name: 'τρένο' }
        ]
      };
    }
  };

  /* =========================================================
     6. Συνέχισε το μοτίβο
     ========================================================= */
  const PATTERNS = [
    { base: ['🔴', '🔵'], hint: 'κόκκινο, μπλε, κόκκινο, μπλε' },
    { base: ['🍎', '🍌'], hint: 'μήλο, μπανάνα, μήλο, μπανάνα' },
    { base: ['🔴', '🔴', '🔵'], hint: 'δύο κόκκινα, ένα μπλε' },
    { base: ['⭐', '🌙'], hint: 'αστέρι, φεγγάρι, αστέρι, φεγγάρι' },
    { base: ['🔴', '🔵', '🔵'], hint: 'ένα κόκκινο, δύο μπλε' },
    { base: ['🔴', '🔵', '🟡'], hint: 'κόκκινο, μπλε, κίτρινο' },
    { base: ['🟩', '🟩', '🟪', '🟪'], hint: 'δύο πράσινα, δύο μοβ' }
  ];

  const patternGame = {
    id: 'motivo',
    title: 'Συνέχισε το μοτίβο',
    emoji: '🔁',
    skill: 'Μοτίβα & πρόβλεψη',
    blurb: 'Τι έρχεται μετά;',
    engine: 'pattern',
    parentTip: 'Φτιάξτε μοτίβα με κουτάλια και πιρούνια: «κουτάλι, πιρούνι, κουτάλι… τι βάζω μετά;»',
    rounds() {
      return sample(PATTERNS, 6).map((p) => {
        const visible = 5;
        const seq = Array.from({ length: visible }, (_, k) => p.base[k % p.base.length]);
        const answer = p.base[visible % p.base.length];
        const pool = Array.from(new Set(p.base));
        const distractors = ['🟠', '🔺', '🟦', '🍇', '🐟', '💜'].filter((x) => !pool.includes(x) && x !== answer);
        const options = shuffle([answer, ...sample(distractors, 2)]);
        return {
          seq,
          answer,
          options,
          rule: 'Το μοτίβο επαναλαμβάνεται: ' + p.base.join(' ') + ' …',
          hint: 'Πες δυνατά τη σειρά: ' + p.hint + '.',
          explain: 'Μετά το ' + seq[seq.length - 1] + ' έρχεται το ' + answer + '.'
        };
      });
    }
  };

  /* =========================================================
     7. Πρώτοι ήχοι
     ========================================================= */
  const SOUND_GROUPS = [
    { sound: 'μ', words: [{ w: 'μήλο', e: '🍎' }, { w: 'μαϊμού', e: '🐒' }, { w: 'μολύβι', e: '✏️' }, { w: 'μάσκα', e: '🎭' }] },
    { sound: 'κ', words: [{ w: 'κότα', e: '🐔' }, { w: 'κλειδί', e: '🔑' }, { w: 'καράβι', e: '🚢' }, { w: 'καπέλο', e: '🧢' }] },
    { sound: 'σ', words: [{ w: 'σπίτι', e: '🏠' }, { w: 'σαλιγκάρι', e: '🐌' }, { w: 'σκύλος', e: '🐶' }, { w: 'σοκολάτα', e: '🍫' }] },
    { sound: 'π', words: [{ w: 'πίτσα', e: '🍕' }, { w: 'παπάκι', e: '🐥' }, { w: 'ποδήλατο', e: '🚲' }, { w: 'πιρούνι', e: '🍴' }] },
    { sound: 'λ', words: [{ w: 'λουλούδι', e: '🌸' }, { w: 'λιοντάρι', e: '🦁' }, { w: 'λάμπα', e: '💡' }, { w: 'λεμόνι', e: '🍋' }] },
    { sound: 'ν', words: [{ w: 'νερό', e: '💧' }, { w: 'νησί', e: '🏝️' }, { w: 'νεφέλη', e: '☁️' }, { w: 'νότα', e: '🎵' }] },
    { sound: 'τ', words: [{ w: 'τρένο', e: '🚂' }, { w: 'τίγρης', e: '🐯' }, { w: 'τύμπανο', e: '🥁' }, { w: 'τηλέφωνο', e: '📱' }] }
  ];

  const soundsGame = {
    id: 'protoi-ixoi',
    title: 'Πρώτοι ήχοι',
    emoji: '👂',
    skill: 'Φωνολογική επίγνωση',
    blurb: 'Ποια λέξη αρχίζει ίδια;',
    engine: 'quiz',
    autoSpeak: true,
    parentTip: 'Παίξτε «αρχίζει από…»: «Μήλο αρχίζει από μμμ. Βρες κάτι που αρχίζει από μμμ.»',
    rounds() {
      const groups = shuffle(SOUND_GROUPS).slice(0, 8);
      return groups.map((g) => {
        const target = pick(g.words);
        const correct = pick(g.words.filter((w) => w !== target));
        const others = shuffle(SOUND_GROUPS.filter((x) => x.sound !== g.sound))
          .slice(0, 2)
          .map((x) => pick(x.words));
        const opts = shuffle([
          { ...correct, ok: true },
          ...others.map((w) => ({ ...w, ok: false }))
        ]);
        return {
          prompt: 'Ποια λέξη αρχίζει με τον ίδιο ήχο με «' + target.w + '»;',
          speak: 'Ποια λέξη αρχίζει με τον ίδιο ήχο με ' + target.w + ';',
          visual: '<div style="display:flex;align-items:center;gap:12px;background:#f7f4ff;padding:10px 20px;border-radius:18px;font-size:clamp(28px,5vw,40px)">' +
            '<span>' + target.e + '</span><span style="font-size:clamp(18px,3vw,24px);font-weight:900">' + target.w + '</span>' +
            '<span style="font-size:20px;color:#8338ec">🔊</span></div>',
          options: opts.map((o) => ({
            html: '<span class="opt__emoji">' + o.e + '</span>' +
              '<span style="font-size:clamp(14px,2.2vw,18px)">' + o.w + '</span>' +
              '<span class="mini-spk" data-say="' + o.w + '" role="button" tabindex="0" aria-label="άκουσε ' + o.w + '">🔊</span>',
            aria: o.w
          })),
          answer: opts.findIndex((o) => o.ok),
          hint: 'Πες δυνατά την πρώτη συλλαβή: «' + target.w.slice(0, 2) + '…». Ποια άλλη λέξη ξεκινά έτσι;',
          explain: 'Το «' + correct.w + '» αρχίζει από «' + g.sound + '», όπως το «' + target.w + '».'
        };
      });
    }
  };

  /* =========================================================
     8. Η σειρά της ιστορίας
     ========================================================= */
  const orderGame = {
    id: 'seira',
    title: 'Η σειρά της ιστορίας',
    emoji: '📖',
    skill: 'Χρονική σειρά',
    blurb: 'Τι γίνεται πρώτο;',
    engine: 'order',
    parentTip: 'Διηγηθείτε τη μέρα σας με σειρά: «Πρώτα ξυπνήσαμε, μετά…». Ρωτήστε «τι έγινε πριν; τι μετά;»',
    rounds() {
      return [
        {
          prompt: 'Πώς μεγαλώνει ένα λουλούδι;',
          items: [
            { emoji: '🌰', label: 'σπόρος' },
            { emoji: '🌱', label: 'βλαστάρι' },
            { emoji: '🪴', label: 'φυτό' },
            { emoji: '🌻', label: 'λουλούδι' }
          ],
          explain: 'Ο σπόρος φυτρώνει, γίνεται βλαστάρι, μεγαλώνει σε φυτό και ανθίζει.'
        },
        {
          prompt: 'Πώς μεγαλώνει ένας άνθρωπος;',
          items: [
            { emoji: '👶', label: 'μωρό' },
            { emoji: '🧒', label: 'παιδί' },
            { emoji: '🧑', label: 'ενήλικας' },
            { emoji: '👴', label: 'παππούς' }
          ],
          explain: 'Μωρό → παιδί → ενήλικας → παππούς.'
        },
        {
          prompt: 'Τι κάνουμε το πρωί;',
          items: [
            { emoji: '⏰', label: 'ξυπνάμε' },
            { emoji: '🚿', label: 'πλενόμαστε' },
            { emoji: '🥣', label: 'τρώμε' },
            { emoji: '🎒', label: 'πάμε σχολείο' }
          ],
          explain: 'Ξυπνάμε, πλενόμαστε, τρώμε και μετά πάμε σχολείο.'
        },
        {
          prompt: 'Από το αυγό στην πεταλούδα',
          items: [
            { emoji: '🥚', label: 'αυγό' },
            { emoji: '🐛', label: 'κάμπια' },
            { emoji: '🦋', label: 'πεταλούδα' }
          ],
          explain: 'Από το αυγό βγαίνει η κάμπια και μετά γίνεται πεταλούδα.'
        }
      ];
    }
  };

  /* =========================================================
     9. Πρόσωπα & συναισθήματα
     ========================================================= */
  const EMOTIONS = {
    joy: { face: '😄', name: 'χαρά', why: 'χαμογελάει και έχει φωτεινά μάτια' },
    sad: { face: '😢', name: 'λύπη', why: 'έχει κατεβασμένο στόμα και δάκρυα' },
    angry: { face: '😠', name: 'θυμός', why: 'έχει σφιγμένα φρύδια' },
    fear: { face: '😨', name: 'φόβος', why: 'έχει ορθάνοιχτα μάτια' },
    surprise: { face: '😮', name: 'έκπληξη', why: 'έχει ανοιχτό στόμα και μάτια' },
    calm: { face: '😌', name: 'ηρεμία', why: 'έχει χαλαρό πρόσωπο' }
  };

  const emotionGame = {
    id: 'synais8imata',
    title: 'Πρόσωπα & συναισθήματα',
    emoji: '😊',
    skill: 'Κοινωνική νοημοσύνη',
    blurb: 'Πώς νιώθει;',
    engine: 'quiz',
    autoSpeak: true,
    parentTip: 'Ονομάστε συναισθήματα στην καθημερινότητα: «Φαίνεσαι ενθουσιασμένος! Τι έγινε;» Η ονομασία του συναισθήματος βοηθάει το παιδί να το διαχειριστεί.',
    rounds() {
      const base = [
        { ask: 'Βρες το πρόσωπο που δείχνει <b>χαρά</b>.', key: 'joy', opts: ['joy', 'sad', 'angry'] },
        { ask: 'Βρες το πρόσωπο που δείχνει <b>λύπη</b>.', key: 'sad', opts: ['joy', 'sad', 'surprise'] },
        { ask: 'Βρες το πρόσωπο που δείχνει <b>θυμό</b>.', key: 'angry', opts: ['fear', 'angry', 'calm'] },
        { ask: 'Βρες το πρόσωπο που δείχνει <b>έκπληξη</b>.', key: 'surprise', opts: ['surprise', 'joy', 'sad'] }
      ];
      const scenes = [
        { text: 'Ο Γιάννης έχασε το παιχνίδι του.', key: 'sad', emoji: '🎈', opts: ['sad', 'joy', 'angry'] },
        { text: 'Η Άννα παίρνει το δώρο που περίμενε.', key: 'joy', emoji: '🎁', opts: ['joy', 'fear', 'sad'] },
        { text: 'Κάποιος πήρε το μολύβι του χωρίς να ρωτήσει.', key: 'angry', emoji: '✏️', opts: ['angry', 'calm', 'surprise'] },
        { text: 'Ακούει έναν δυνατό θόρυβο τη νύχτα.', key: 'fear', emoji: '🌙', opts: ['fear', 'joy', 'calm'] }
      ];
      const rounds = [];
      base.forEach((b) => {
        const opts = shuffle(b.opts);
        rounds.push({
          prompt: b.ask,
          speak: stripHtml(b.ask),
          options: opts.map((k) => ({ html: '<span class="opt__emoji">' + EMOTIONS[k].face + '</span>', aria: EMOTIONS[k].name })),
          answer: opts.indexOf(b.key),
          hint: 'Κοίταξε το στόμα και τα μάτια της φατσούλας.',
          explain: 'Η ' + EMOTIONS[b.key].name + ' φαίνεται επειδή ' + EMOTIONS[b.key].why + '.'
        });
      });
      scenes.forEach((sc) => {
        const opts = shuffle(sc.opts);
        rounds.push({
          prompt: sc.text + ' <b>Πώς νιώθει;</b>',
          speak: sc.text + ' Πώς νιώθει;',
          visual: '<div style="font-size:clamp(40px,8vw,64px)">' + sc.emoji + '</div>',
          options: opts.map((k) => ({ html: '<span class="opt__emoji">' + EMOTIONS[k].face + '</span>', aria: EMOTIONS[k].name })),
          answer: opts.indexOf(sc.key),
          hint: 'Φαντάσου την κατάσταση. Πώς θα ένιωθες εσύ;',
          explain: 'Νιώθει ' + EMOTIONS[sc.key].name + '.'
        });
      });
      return shuffle(rounds);
    }
  };

  /* =========================================================
     10. Ρυθμός & μνήμη
     ========================================================= */
  const simonGame = {
    id: 'rythmos',
    title: 'Ρυθμός & μνήμη',
    emoji: '🎵',
    skill: 'Ακουστική μνήμη',
    blurb: 'Επανάλαβε τη σειρά',
    engine: 'simon',
    parentTip: 'Παίξτε «Σάιμον» με παλαμάκια: κάντε 2-3 ρυθμούς και ζητήστε από το παιδί να τους επαναλάβει.',
    simon: {
      mode: 'pads',
      rounds: 5,
      start: 2,
      pads: [{ emoji: '🐸', color: 0 }, { emoji: '🦊', color: 1 }, { emoji: '🐬', color: 2 }, { emoji: '🦜', color: 3 }]
    }
  };

  PK.GAMES = PK.GAMES || {};
  PK.GAMES[1] = [colorGame, countGame, compareGame, memoryGame, sortGame, patternGame, soundsGame, orderGame, emotionGame, simonGame];
})();
