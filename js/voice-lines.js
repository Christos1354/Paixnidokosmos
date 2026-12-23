/* =========================================================
   voice-lines.js — οι σταθερές εκφωνήσεις + αντιστοίχιση αρχείων
   Ηχογράφησε κάθε φράση ως assets/voice/<id>.m4a (ή .mp3).
   ========================================================= */
(function () {
  'use strict';
  const PK = window.PK;
  const lines = [];
  const index = {};
  const norm = (t) => String(t || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  /* σταθερό, σύντομο id από το κείμενο — δεν αλλάζει αν προστεθούν/αφαιρεθούν φράσεις */
  const hash = (t) => {
    let h = 2166136261;
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36).slice(0, 6);
  };
  /* Παράγουμε τις ερωτήσεις με σταθερή «τύχη»: ίδιο seed → ίδιο αποτέλεσμα
     σε κάθε φόρτωση, ώστε η λίστα ηχογράφησης να μη μετακινείται. */
  function seeded(seed, fn) {
    const orig = Math.random;
    let a = seed >>> 0;
    Math.random = function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    try { return fn(); } finally { Math.random = orig; }
  }

  function add(cat, text, id) {
    const t = norm(text);
    if (!t || t.length < 2) return;
    if (index[t]) return;
    index[t] = id;
    lines.push({ id: id, cat: cat, text: t });
  }

  /* 1. Επιβράβευση & ενθάρρυνση */
  const bank = PK.VOICE_BANK || { praise: {}, encourage: {} };
  [0, 1, 2, 3, 4].forEach((lvl) => {
    (bank.praise[lvl] || []).forEach((p, i) => add('Επιβράβευση', p, 'praise-' + lvl + '-' + i));
    (bank.encourage[lvl] || []).forEach((p, i) => add('Ενθάρρυνση', p, 'encourage-' + lvl + '-' + i));
  });

  /* 2. Αποτελέσματα */
  add('Αποτελέσματα', 'Μπράβο σου! Τα κατάφερες τέλεια!', 'result-0-3');
  add('Αποτελέσματα', 'Μπράβο σου! Προσπάθησες πολύ!', 'result-0-1');
  add('Αποτελέσματα', 'Μπράβο σου! Εξαιρετική δουλειά.', 'result-1-3');
  add('Αποτελέσματα', 'Μπράβο σου! Κάθε γύρος σε κάνει καλύτερο.', 'result-1-1');

  /* 3. Χαιρετισμοί & γενικές οδηγίες */
  add('Γενικά', 'Γεια σου! Πάμε να παίξουμε;', 'ui-hello');
  add('Γενικά', 'Πάμε να παίξουμε!', 'ui-play');
  add('Γενικά', 'Διάλεξε την ηλικία σου.', 'ui-age');
  add('Γενικά', 'Διάλεξε ένα παιχνίδι.', 'ui-pick');
  add('Γενικά', 'Μπράβο σου!', 'ui-bravo');
  add('Γενικά', 'Δεν πειράζει. Ας το δούμε μαζί.', 'ui-ok');

  /* 4. Εισαγωγές παιχνιδιών */
  Object.keys(PK.GAMES || {}).forEach((lvl) => {
    (PK.GAMES[lvl] || []).forEach((g) => {
      if (g.voiceIntro) add('Οδηγίες παιχνιδιών', g.voiceIntro, 'intro-' + g.id);
    });
  });

  /* 5. Σταθερές ερωτήσεις (όσες δεν αλλάζουν από παιχνίδι σε παιχνίδι) */
  const seen = new Set(Object.keys(index));
  Object.keys(PK.GAMES || {}).forEach((lvl) => {
    (PK.GAMES[lvl] || []).forEach((g) => {
      if (typeof g.rounds !== 'function') return;
      /* Δύο σταθερές «λήψεις» με διαφορετικό seed: κρατάμε μόνο τις φράσεις
         που βγαίνουν ίδιες και στις δύο. Έτσι οι ερωτήσεις με τυχαίους
         αριθμούς μένουν έξω, και η λίστα δεν αλλάζει από επίσκεψη σε επίσκεψη. */
      const sets = [];
      for (const seed of [12345, 987654]) {
        let rs = [];
        try { rs = seeded(seed, () => g.rounds({ level: parseInt(lvl, 10) })) || []; } catch (e) { return; }
        sets.push(new Set(rs.map((r) => norm(r.speak || r.prompt || '')).filter(Boolean)));
      }
      const stable = Array.from(sets[0]).filter((t) => sets[1].has(t));
      stable.forEach((t) => {
        if (seen.has(t)) return;
        seen.add(t);
        add('Ερωτήσεις · ' + g.title, t, 'q-' + g.id + '-' + hash(t));
      });
    });
  });

  /* Οι φράσεις επιβράβευσης λέγονται με το όνομα του παιδιού
     («Μπράβο, Ελένη!»). Δίνουμε στο index και τις προσωποποιημένες
     μορφές, ώστε να παίζει η δική σου ηχογράφηση και με το όνομα. */
  function addNameVariants() {
    if (!PK.personalize || !PK.VOICE_BANK || !PK.VOICE_BANK.praise) return;
    Object.keys(PK.VOICE_BANK.praise).forEach((lvl) => {
      (PK.VOICE_BANK.praise[lvl] || []).forEach((text, i) => {
        const t = norm(PK.personalize(text));
        if (t && !index[t]) index[t] = 'praise-' + lvl + '-' + i;
      });
    });
  }
  addNameVariants();
  PK.refreshVoiceIndex = addNameVariants;

  PK.VOICE_INDEX = index;
  PK.VOICE_LINES = lines;
})();
