/* =========================================================
   core.js — βοηθητικά, αποθήκευση, ήχος, ομιλία, εφέ, Session
   ========================================================= */
(function () {
  'use strict';
  const PK = (window.PK = window.PK || {});

  /* ---------------- DOM ---------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  function frag(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }
  PK.$ = $; PK.$$ = $$; PK.frag = frag;

  /* ---------------- τυχαία ---------------- */
  const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const sample = (arr, n) => shuffle(arr).slice(0, n);
  PK.randInt = randInt; PK.pick = pick; PK.shuffle = shuffle; PK.sample = sample;

  /* ---------------- αποθήκευση ---------------- */
  const KEY = 'paidokosmos.v1';
  const defaults = () => ({
    settings: { sound: true, speech: true, big: false, calm: false, bigCursor: true },
    progress: {},
    profile: { name: '', call: '', asked: false }
  });
  let state;
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    state = Object.assign(defaults(), parsed || {});
    state.settings = Object.assign(defaults().settings, (parsed && parsed.settings) || {});
    state.progress = (parsed && parsed.progress) || {};
    state.profile = Object.assign(defaults().profile, (parsed && parsed.profile) || {});
  } catch (e) {
    state = defaults();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ιδιωτική περιήγηση */ }
  }
  const gkey = (lvl, id) => lvl + ':' + id;

  function toVocative(name) {
    const n = String(name || '').trim().slice(0, 24);
    if (!n) return '';
    if (/(ος|ης|ας|ής)$/.test(n)) return n.slice(0, -1);
    return n;
  }
  function escHTML(t) {
    return String(t == null ? '' : t)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  PK.esc = escHTML;
  PK.toVocative = toVocative;

  const store = {
    get settings() { return state.settings; },
    get progress() { return state.progress; },
    get profile() { return state.profile; },
    setName(name, call) {
      const n = String(name || '').trim().slice(0, 24);
      state.profile.name = n;
      state.profile.call = String(call || toVocative(n)).trim().slice(0, 24);
      state.profile.asked = true;
      save();
    },
    markNameAsked() { state.profile.asked = true; save(); },
    stars(lvl, id) { return (state.progress[gkey(lvl, id)] || {}).stars || 0; },
    plays(lvl, id) { return (state.progress[gkey(lvl, id)] || {}).plays || 0; },
    setResult(lvl, id, stars) {
      const k = gkey(lvl, id);
      const prev = state.progress[k] || { stars: 0, plays: 0 };
      state.progress[k] = {
        stars: Math.max(prev.stars || 0, stars),
        plays: (prev.plays || 0) + 1,
        last: Date.now()
      };
      save();
    },
    levelStats(lvl) {
      let stars = 0, done = 0, plays = 0;
      Object.keys(state.progress).forEach((k) => {
        if (k.startsWith(lvl + ':')) {
          const p = state.progress[k];
          stars += p.stars || 0;
          plays += p.plays || 0;
          if (p.stars > 0) done++;
        }
      });
      return { stars, done, plays };
    },
    totalStars() {
      let s = 0;
      Object.keys(state.progress).forEach((k) => { s += state.progress[k].stars || 0; });
      return s;
    },
    setSetting(k, v) { state.settings[k] = v; save(); },
    reset() { state = defaults(); save(); },
    save
  };
  PK.store = store;

  /* ---------------- ήχος ---------------- */
  let ac = null;
  function ensureAudio() {
    if (!ac) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ac = new AC();
      } catch (e) { ac = null; }
    }
    if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  function tone(freq, dur, type, vol, delay) {
    if (!state.settings.sound) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.1, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    } catch (e) { /* αγνοούμε */ }
  }
  const audio = {
    unlock: ensureAudio,
    click() { tone(560, 0.06, 'triangle', 0.05); },
    tap() { tone(720, 0.05, 'sine', 0.05); },
    pop() { tone(880, 0.08, 'sine', 0.07); tone(1180, 0.09, 'sine', 0.04, 0.05); },
    correct() { [523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.18, 'sine', 0.11, i * 0.075)); },
    wrong() { tone(240, 0.16, 'triangle', 0.07); tone(196, 0.24, 'triangle', 0.06, 0.11); },
    star() { [784, 988, 1319].forEach((f, i) => tone(f, 0.16, 'sine', 0.08, i * 0.06)); },
    win() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.3, 'sine', 0.1, i * 0.1)); },
    seq(i) { tone([392, 523.25, 659.25, 783.99, 987.77][i % 5], 0.22, 'sine', 0.09); },
    bump() { tone(150, 0.12, 'square', 0.05); }
  };
  PK.audio = audio;

  /* ---------------- ομιλία ---------------- */
  let voices = [], greekVoice = null;
  function loadVoices() {
    if (!('speechSynthesis' in window)) return;
    voices = window.speechSynthesis.getVoices() || [];
    greekVoice = voices.find((v) => /^el/i.test(v.lang)) ||
      voices.find((v) => /greek|ελλην/i.test(v.name)) || null;
  }
  if ('speechSynthesis' in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }
  let clipAudio = null;
  let speechToken = 0;
  let speechSeq = 0;
  let activeSpeech = 0;      /* id της ομιλίας που ακούγεται τώρα (0 = καμία) */
  let heldSpeech = null;     /* ομιλία που περιμένει να τελειώσει η εισαγωγή */
  let speechHold = false;
  const idleWaiters = [];
  const voiceMiss = {};
  function normalizeSpeech(t) {
    return String(t || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function notifyIdle() {
    if (activeSpeech || heldSpeech) return;
    while (idleWaiters.length) {
      const fn = idleWaiters.shift();
      try { fn(); } catch (e) {}
    }
  }
  /* Υπόσχεση που ολοκληρώνεται όταν δεν ακούγεται πια ομιλία.
     Έτσι το παιχνίδι περιμένει να τελειώσει η φράση πριν πει την επόμενη
     αντί να την κόβει στη μέση. */
  function speechIdle() {
    if (!activeSpeech && !heldSpeech) return Promise.resolve();
    return new Promise((resolve) => { idleWaiters.push(resolve); });
  }
  PK.speechIdle = speechIdle;
  function stopTTS() {
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
  }
  function stopClip() {
    if (clipAudio) {
      try { clipAudio.pause(); } catch (e) {}
      clipAudio = null;
    }
  }
  function tts(text, o, onEnd) {
    if (!('speechSynthesis' in window)) { if (onEnd) setTimeout(onEnd, 0); return; }
    const txt = normalizeSpeech(text);
    if (!txt) { if (onEnd) setTimeout(onEnd, 0); return; }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(txt);
      u.lang = 'el-GR';
      if (greekVoice) u.voice = greekVoice;
      u.rate = o.rate || 0.94;
      u.pitch = o.pitch || 1.04;
      u.volume = 1;
      const synth = window.speechSynthesis;
      let done = false;
      const finish = () => { if (done) return; done = true; if (onEnd) onEnd(); };
      u.onend = finish;
      u.onerror = finish;
      synth.speak(u);
      /* Ασφάλεια: μερικοί browsers δεν στέλνουν πάντα onend.
         Δεν βιαζόμαστε όμως: πρώτα περιμένουμε την εκτιμώμενη διάρκεια και
         μετά ελέγχουμε αν η μηχανή μιλάει ακόμη, ώστε να μην κόψουμε φράση. */
      const started = Date.now();
      const estimate = Math.max(1800, txt.length * 110);
      const hardLimit = estimate * 2 + 6000;
      const watch = () => {
        if (done) return;
        const elapsed = Date.now() - started;
        if (elapsed >= estimate && !synth.speaking) { finish(); return; }
        if (elapsed >= hardLimit) { finish(); return; }
        setTimeout(watch, 220);
      };
      setTimeout(watch, estimate);
    } catch (e) {
      if (onEnd) setTimeout(onEnd, 0);
    }
  }
  function playRecorded(text, o, onEnd, token) {
    const clean = normalizeSpeech(text);
    const vid = window.PK && PK.VOICE_INDEX && PK.VOICE_INDEX[clean];
    if (!vid || o.forceTTS) {
      tts(text, o, onEnd);
      return;
    }
    /* Πρώτα η δική σου ηχογράφηση (μέσα από την εφαρμογή), μετά αρχείο στον φάκελο, μετά TTS. */
    const mine = PK.clips && PK.clips.url ? PK.clips.url(vid) : '';
    if (!mine && voiceMiss[vid]) {
      tts(text, o, onEnd);
      return;
    }
    const urls = mine ? [mine] : [];
    if (!mine) urls.push('assets/voice/' + vid + '.m4a', 'assets/voice/' + vid + '.mp3');
    const tryAt = (i) => {
      if (token !== speechToken) return;
      if (i >= urls.length) {
        if (!mine) voiceMiss[vid] = true;
        clipAudio = null;
        tts(text, o, onEnd);
        return;
      }
      let a;
      try { a = new Audio(urls[i]); } catch (e) { tryAt(i + 1); return; }
      clipAudio = a;
      a.volume = 1;
      let failed = false;
      const fail = () => {
        if (failed) return;
        failed = true;
        if (clipAudio === a) tryAt(i + 1);
      };
      a.onerror = fail;
      let clipDone = false;
      const clipFinish = () => {
        if (clipDone) return;
        clipDone = true;
        if (token === speechToken && onEnd) onEnd();
      };
      a.onended = clipFinish;
      try {
        const p = a.play();
        if (p && p.catch) p.catch(fail);
        setTimeout(clipFinish, 12000);
      } catch (e) {
        fail();
      }
    };
    tryAt(0);
  }
  /* Λέει μια ακολουθία φράσεων (η μία μετά την άλλη) και επιστρέφει υπόσχεση
     που ολοκληρώνεται όταν τελειώσει ή όταν κάποια νεότερη ομιλία την κόψει. */
  let currentSpeechResolve = null;
  function endCurrentSpeech() {
    const r = currentSpeechResolve;
    currentSpeechResolve = null;
    if (r) r();
  }
  function playSpeech(texts, opts) {
    const arr = (Array.isArray(texts) ? texts : [texts]).map(normalizeSpeech).filter(Boolean);
    if (!state.settings.speech || !arr.length) return Promise.resolve();
    const token = ++speechToken;
    const id = ++speechSeq;
    /* Η προηγούμενη φράση σταματά· όποιος όμως περιμένει «ησυχία» περιμένει
       τη νέα ομιλία να τελειώσει, όχι να κοπεί. */
    activeSpeech = 0;
    endCurrentSpeech();
    stopClip();
    stopTTS();
    activeSpeech = id;
    return new Promise((resolve) => {
      let i = 0;
      let finished = false;
      currentSpeechResolve = resolve;
      const finish = () => {
        if (finished) return;
        finished = true;
        if (currentSpeechResolve === resolve) currentSpeechResolve = null;
        if (activeSpeech === id) { activeSpeech = 0; notifyIdle(); }
        resolve();
      };
      const next = () => {
        if (token !== speechToken) { finish(); return; }
        if (i >= arr.length) { finish(); return; }
        playRecorded(arr[i++], opts || {}, next, token);
      };
      next();
    });
  }
  function holdSpeech() { if (state.settings.speech) speechHold = true; }
  /* Ξεπαγώνει την ομιλία που περίμενε (π.χ. την πρώτη ερώτηση μετά την
     εισαγωγή του παιχνιδιού) και τη λέει μόλις τελειώσει η εισαγωγή. */
  function releaseSpeech() {
    speechHold = false;
    const h = heldSpeech;
    heldSpeech = null;
    if (!h) { notifyIdle(); return; }
    playSpeech(h.texts, h.opts).then(() => { if (h.resolve) h.resolve(); });
  }
  function holdOne(texts, opts) {
    if (heldSpeech && heldSpeech.resolve) heldSpeech.resolve();
    let resolveHeld;
    const promise = new Promise((res) => { resolveHeld = res; });
    heldSpeech = { texts: texts, opts: opts || {}, resolve: resolveHeld };
    return promise;
  }
  function say(text, opts) {
    if (!text || !state.settings.speech) return Promise.resolve();
    const txt = normalizeSpeech(text);
    if (!txt) return Promise.resolve();
    if (speechHold) return holdOne([txt], opts);
    return playSpeech([txt], opts);
  }
  function sayParts(parts, opts) {
    if (!state.settings.speech) return Promise.resolve();
    const arr = (parts || []).map(normalizeSpeech).filter(Boolean);
    if (!arr.length) return Promise.resolve();
    if (speechHold) return holdOne(arr, opts);
    return playSpeech(arr, opts);
  }
  /* Ομιλία που δεν μπλοκάρεται από το «κράτημα» (η εισαγωγή του παιχνιδιού). */
  function sayForce(text, opts) {
    if (!text) return Promise.resolve();
    return playSpeech([text], opts);
  }
  function stopSpeech() {
    speechToken++;
    stopClip();
    stopTTS();
    activeSpeech = 0;
    endCurrentSpeech();
    speechHold = false;
    const h = heldSpeech;
    heldSpeech = null;
    if (h && h.resolve) h.resolve();
    notifyIdle();
  }
  PK.say = say;
  PK.sayParts = sayParts;
  PK.stopSpeech = stopSpeech;
  PK.holdSpeech = holdSpeech;
  PK.releaseSpeech = releaseSpeech;

  /* ---------------- φωνή ενθάρρυνσης ---------------- */
  const VOICE_BANK = {
    praise: {
      0: ['Μπράβο! Το βρήκες!', 'Τέλεια!', 'Σωστά! Μπράβο σου!', 'Πολύ ωραία!', 'Μπράβο, τα κατάφερες!'],
      1: ['Μπράβο! Το βρήκες!', 'Τέλεια δουλειά!', 'Σωστά! Μπράβο σου!', 'Υπέροχα!', 'Φανταστικά!'],
      2: ['Μπράβο! Το βρήκες γιατί κοίταξες προσεκτικά.', 'Τέλεια! Προσπάθησες και τα κατάφερες.', 'Σωστά! Χρησιμοποίησες ωραία στρατηγική.', 'Υπέροχα! Κάθε προσπάθεια σε δυναμώνει.'],
      3: ['Σωστή σκέψη!', 'Μπράβο! Το εξήγησες σωστά.', 'Ακριβώς! Κράτησες καθαρή σκέψη.', 'Πολύ καλά! Σκέφτηκες σαν επιστήμονας.'],
      4: ['Σωστή σκέψη.', 'Ακριβώς.', 'Ωραία στρατηγική.', 'Σωστά. Το τεκμηρίωσες καλά.', 'Πολύ καλά.']
    },
    encourage: {
      0: ['Δεν πειράζει! Ξαναπροσπάθησε.', 'Ωραία προσπάθεια! Άκουσε ξανά.', 'Σχεδόν! Μπράβο που προσπάθησες.', 'Δεν πειράζει. Ας το δούμε μαζί.'],
      1: ['Σχεδόν! Δοκίμασε ξανά.', 'Δεν πειράζει, κάθε προσπάθεια μετράει.', 'Κοίταξε ξανά προσεκτικά.', 'Μπράβο που προσπάθησες. Ας το δούμε μαζί.'],
      2: ['Δεν πειράζει. Οι καλοί λύτες δοκιμάζουν ξανά.', 'Σχεδόν! Κάθε λάθος δείχνει τον δρόμο.', 'Κοίταξε ξανά με ηρεμία.', 'Μπράβο για την προσπάθεια. Ας το δούμε βήμα-βήμα.'],
      3: ['Δεν πειράζει. Ξανασκέψου το βήμα.', 'Κάθε διόρθωση σε κάνει καλύτερο.', 'Κοίταξε ξανά τα δεδομένα.', 'Σχεδόν. Δοκίμασε άλλη προσέγγιση.'],
      4: ['Δεν πειράζει. Ξανασκέψου το βήμα.', 'Κάθε διόρθωση σε κάνει καλύτερο.', 'Κοίταξε ξανά τα δεδομένα.', 'Σχεδόν. Δοκίμασε άλλη προσέγγιση.']
    }
  };
  const VOICE_PROFILE = {
    0: { rate: 0.8, pitch: 1.18 },
    1: { rate: 0.9, pitch: 1.1 },
    2: { rate: 0.95, pitch: 1.04 },
    3: { rate: 0.98, pitch: 1.0 },
    4: { rate: 1.0, pitch: 0.95 }
  };
  PK.VOICE_BANK = VOICE_BANK;
  /* «Μπράβο!» → «Μπράβο, Ελένη!» — μόνο όταν υπάρχει όνομα. */
  function personalize(text) {
    const call = state.profile.call;
    if (!call || !text) return text;
    /* «Μπράβο! Το βρήκες!» → «Μπράβο, Ελένη! Το βρήκες!»
       «Τέλεια δουλειά!» → «Τέλεια δουλειά, Ελένη!»
       «Πολύ καλά.» → «Πολύ καλά, Ελένη.» */
    const at = text.search(/[!.,;]/);
    if (at > 0) return text.slice(0, at) + ', ' + call + text.slice(at);
    return text + ', ' + call + '.';
  }
  PK.personalize = personalize;
  let lastVoicePhrase = '';
  function voicePhrase(ok, level) {
    const key = ok ? 'praise' : 'encourage';
    const lv = VOICE_BANK[key][level] != null ? level : 1;
    const bank = VOICE_BANK[key][lv];
    let p = bank[Math.floor(Math.random() * bank.length)];
    if (bank.length > 1 && p === lastVoicePhrase) {
      p = bank[(bank.indexOf(p) + 1) % bank.length];
    }
    lastVoicePhrase = p;
    return p;
  }
  PK.voice = {
    phrase: voicePhrase,
    profileFor(level) { return VOICE_PROFILE[level] || VOICE_PROFILE[1]; },
    sayText(text, level) {
      if (!text) return Promise.resolve();
      return say(text, this.profileFor(level));
    },
    /* Η εισαγωγή του παιχνιδιού: μιλάει πρώτη, πριν από την πρώτη ερώτηση. */
    sayIntro(text, level) {
      if (!text) return Promise.resolve();
      return sayForce(text, this.profileFor(level));
    },
    praise(level, detail) {
      const p = voicePhrase(true, level);
      return this.sayText(p + (detail && level === 0 ? ' ' + detail : ''), level);
    },
    encourage(level, detail) {
      const p = voicePhrase(false, level);
      return this.sayText(p + (detail ? ' ' + detail : ''), level);
    },
    results(level, stars) {
      const call = state.profile.call;
      const who = call ? ', ' + call : '';
      const text = level === 0
        ? (stars >= 3 ? 'Μπράβο σου' + who + '! Τα κατάφερες τέλεια!' : 'Μπράβο σου' + who + '! Προσπάθησες πολύ!')
        : stars >= 3
          ? 'Μπράβο σου' + who + '! Εξαιρετική δουλειά.'
          : 'Μπράβο σου' + who + '! Κάθε γύρος σε κάνει καλύτερο.';
      return this.sayText(text, level);
    },
    greet() {
      const call = state.profile.call;
      return this.sayText(call ? 'Γεια σου, ' + call + '! Πάμε να παίξουμε;' : 'Γεια σου! Πάμε να παίξουμε;', 0);
    }
  };

  /* ---------------- κομφετί ---------------- */
  const canvas = document.getElementById('confetti');
  const cctx = canvas ? canvas.getContext('2d') : null;
  let parts = [], running = false, dpr = 1;
  let celebrateTimers = [];
  const COLORS = ['#ff5d73', '#ffc93c', '#20c4b0', '#3a86ff', '#8338ec', '#ff5d8f', '#84cc16', '#ff8c42'];
  function fitCanvas() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  }
  if (canvas) {
    fitCanvas();
    window.addEventListener('resize', fitCanvas);
  }
  function calmOn() {
    return state.settings.calm || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function loop() {
    if (!cctx) return;
    cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.vy += 0.22;
      p.vx *= 0.992;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life -= 0.011;
      if (p.life <= 0 || p.y > window.innerHeight + 40) { parts.splice(i, 1); continue; }
      cctx.save();
      cctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      cctx.translate(p.x, p.y);
      cctx.rotate(p.rot);
      cctx.fillStyle = p.color;
      if (p.shape === 'c') {
        cctx.beginPath();
        cctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        cctx.fill();
      } else {
        cctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      }
      cctx.restore();
    }
    if (parts.length) requestAnimationFrame(loop);
    else running = false;
  }
  function burst(x, y, n) {
    if (!cctx || calmOn()) return;
    const count = n || 34;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, sp = 2.4 + Math.random() * 7;
      parts.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 3.4,
        size: 5 + Math.random() * 8,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rot: Math.random() * 6,
        vr: (Math.random() - 0.5) * 0.34,
        life: 0.85 + Math.random() * 0.5,
        shape: Math.random() < 0.45 ? 'c' : 'r'
      });
    }
    if (!running) { running = true; requestAnimationFrame(loop); }
  }
  const fx = {
    burstEl(el, n) {
      if (!el) return;
      const r = el.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, n);
    },
    burstCenter(n) { burst(window.innerWidth / 2, window.innerHeight * 0.38, n || 50); },
    celebrate() {
      burst(window.innerWidth * 0.5, window.innerHeight * 0.32, 60);
      celebrateTimers.push(setTimeout(() => burst(window.innerWidth * 0.2, window.innerHeight * 0.28, 40), 180));
      celebrateTimers.push(setTimeout(() => burst(window.innerWidth * 0.8, window.innerHeight * 0.28, 40), 320));
    },
    /* Σταμάτα αμέσως τα κομφετί (π.χ. όταν αλλάζει οθόνη). */
    clear() {
      celebrateTimers.forEach((id) => clearTimeout(id));
      celebrateTimers = [];
      parts.length = 0;
      running = false;
      if (cctx) cctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  };
  PK.fx = fx;

  /* ---------------- αστέρια ---------------- */
  PK.starsHTML = function (n, max, dark) {
    const m = max || 3;
    let out = '<span class="stars' + (dark ? ' stars--dark' : '') + '" aria-label="' + n + ' από ' + m + ' αστέρια">';
    for (let i = 0; i < m; i++) out += '<span class="' + (i < n ? 'on' : 'off') + '" aria-hidden="true">★</span>';
    return out + '</span>';
  };

  /* ---------------- σχήματα (SVG) ---------------- */
  const SHAPE_PATHS = {
    circle: '<circle cx="50" cy="50" r="41"/>',
    square: '<rect x="9" y="9" width="82" height="82" rx="12"/>',
    triangle: '<path d="M50 7 L95 89 Q96 93 91 93 L9 93 Q4 93 5 89 Z"/>',
    star: '<path d="M50 5 L61.8 37.6 L96.5 38.2 L68.7 59.3 L78.7 92.3 L50 72.4 L21.3 92.3 L31.3 59.3 L3.5 38.2 L38.2 37.6 Z"/>',
    heart: '<path d="M50 90 C26 73 7 57 7 37 C7 20 20 9 34 9 C42 9 48 13 50 18 C52 13 58 9 66 9 C80 9 93 20 93 37 C93 57 74 73 50 90 Z"/>',
    diamond: '<path d="M50 4 L96 50 L50 96 L4 50 Z"/>',
    hexagon: '<path d="M50 4 L90 27 L90 73 L50 96 L10 73 L10 27 Z"/>'
  };
  PK.shapeSVG = function (kind, color, size, extra) {
    const s = size || 92;
    const path = SHAPE_PATHS[kind] || SHAPE_PATHS.circle;
    return '<svg class="shape-svg" width="' + s + '" height="' + s + '" viewBox="0 0 100 100" role="img" aria-hidden="true" ' +
      (extra || '') + ' style="filter:drop-shadow(0 7px 12px rgba(20,10,60,.24))">' +
      '<g fill="' + color + '" stroke="rgba(255,255,255,.55)" stroke-width="4" stroke-linejoin="round">' + path + '</g>' +
      '</svg>';
  };
  PK.SHAPE_NAMES = { circle: 'κύκλος', square: 'τετράγωνο', triangle: 'τρίγωνο', star: 'αστέρι', heart: 'καρδιά', diamond: 'ρόμβος', hexagon: 'εξάγωνο' };
  PK.COLORS = [
    { id: 'red', name: 'κόκκινο', hex: '#ff3d5a' },
    { id: 'blue', name: 'μπλε', hex: '#3a86ff' },
    { id: 'yellow', name: 'κίτρινο', hex: '#ffc300' },
    { id: 'green', name: 'πράσινο', hex: '#17b26a' },
    { id: 'purple', name: 'μοβ', hex: '#8338ec' },
    { id: 'orange', name: 'πορτοκαλί', hex: '#ff7b00' }
  ];

  /* ---------------- παλάμες επιβράβευσης ---------------- */
  const PRAISE = ['Μπράβο!', 'Τέλεια!', 'Σωστά!', 'Το βρήκες!', 'Υπέροχα!', 'Φανταστικά!', 'Εξαιρετικά!', 'Μπράβο σου!'];
  const NUDGE = ['Σχεδόν!', 'Κοίταξε ξανά…', 'Μικρή παγίδα!', 'Δοκίμασε αλλιώς…'];

  PK.util = { randInt, pick, shuffle, sample, $, $$, frag, PRAISE, NUDGE };

  /* =========================================================
     Καθαρισμός της οθόνης παιχνιδιού
     Ένα παιχνίδι μπορεί να προσθέσει προσωρινά στοιχεία ΕΞΩ από το #app
     (π.χ. το «φάντασμα» που ακολουθεί τον δείκτη στο σύρσιμο). Αν κάτι
     τέτοιο ξεμείνει, φαίνεται πάνω από τις επόμενες οθόνες. Εδώ τα
     μαζεύουμε όλα — καλείται σε κάθε αλλαγή οθόνης και στο destroy().
     ========================================================= */
  function cleanGameDom() {
    try {
      $$('body > .pk-ghost, body > .sitem.dragging, body > .drag-ghost').forEach((n) => n.remove());
      $$('.sitem.dragging-src').forEach((n) => n.classList.remove('dragging-src'));
      document.body.classList.remove('pk-drag');
    } catch (e) { /* αγνοούμε */ }
  }
  PK.cleanGameDom = cleanGameDom;

  /* =========================================================
     Session — ο κορμός ενός παιχνιδιού
     ========================================================= */
  class Session {
    constructor(def, level) {
      this.def = def;
      this.level = level;
      this.correct = 0;
      this.total = 0;
      this.index = 0;
      this.status = [];
      this.hintText = '';
      this.hintsUsed = 0;
      this.finished = false;
      this._timers = [];
      this._cleanups = [];
      this._pendingJudges = [];
      this._paused = false;
      this._deferred = [];
      this._alive = true;
    }

    start() {
      if (PK.current && PK.current !== this) PK.current.destroy();
      PK.current = this;
      cleanGameDom();
      document.body.dataset.level = String(this.level);
      const app = $('#app');
      app.className = 'app screen-game';
      app.innerHTML =
        '<div class="gamebar">' +
          '<button class="icon-btn" id="gBack" aria-label="Πίσω στον χάρτη παιχνιδιών">←</button>' +
          '<div class="gamebar__title">' +
            '<span class="ge" aria-hidden="true">' + (this.def.emoji || '🎮') + '</span>' +
            '<div><h1>' + this.def.title + '</h1><p>' + (this.def.skill || '') + '</p></div>' +
          '</div>' +
          '<div class="gamebar__right">' +
            '<div class="dots" id="gDots" aria-hidden="true"></div>' +
            '<button class="icon-btn" id="gHint" aria-label="Βοήθεια" title="Βοήθεια">💡</button>' +
          '</div>' +
        '</div>' +
        '<div class="gamebody" id="gBody"></div>' +
        '<div class="hintstrip" id="gHintStrip" hidden><span aria-hidden="true">💡</span><span id="gHintText"></span></div>';

      this.root = app;
      this.body = $('#gBody');
      this.dotsEl = $('#gDots');
      this.hintEl = $('#gHintStrip');
      this.hintTextEl = $('#gHintText');

      $('#gBack').addEventListener('click', () => this.quit());
      $('#gHint').addEventListener('click', () => this.toggleHint());

      this.setTotal(this.def.roundCount || 8);
      PK.stopSpeech();
      const engine = PK.ENGINES[this.def.engine];
      if (!engine) {
        this.body.innerHTML = '<p>Το παιχνίδι δεν βρέθηκε.</p>';
        return;
      }
      /* Αν το παιχνίδι έχει εισαγωγή, την ακούμε πρώτα: ό,τι πει η μηχανή
         στην αρχή (π.χ. η πρώτη ερώτηση) περιμένει να τελειώσει η εισαγωγή,
         ώστε να μην κόβεται καμία φράση στη μέση. */
      const hasIntro = !!(this.def.voiceIntro && state.settings.speech);
      if (hasIntro) {
        PK.holdSpeech();
        /* Δικλείδα ασφάλειας: αν για οποιονδήποτε λόγο η εισαγωγή δεν
           ολοκληρωθεί, μην αφήσεις την ομιλία «παγωμένη». */
        this.after(25000, () => PK.releaseSpeech());
      }
      try {
        engine(this);
        if (hasIntro) {
          this.after(600, () => {
            if (!this._alive || this.finished) { PK.stopSpeech(); return; }
            const done = () => PK.releaseSpeech();
            try {
              const p = PK.voice.sayIntro(this.def.voiceIntro, this.level);
              if (p && typeof p.then === 'function') p.then(done, done);
              else done();
            } catch (e) { done(); }
          });
        }
      } catch (e) {
        PK.releaseSpeech();
        console.error(e);
        this.body.innerHTML = '<p style="padding:20px;text-align:center">Κάτι πήγε στραβά. Πάτησε ← και ξαναδοκίμασε.</p>';
      }
    }

    /* ---- βοηθητικά ---- */
    after(ms, fn) {
      const id = setTimeout(() => {
        if (!this._alive) return;
        /* Αν είναι ανοιχτό modal (π.χ. «Για γονείς»), το παιχνίδι «παγώνει»:
           ο χρόνος του δεν τρέχει και δεν τελειώνει πίσω από το modal. */
        if (this._paused) { this._deferred.push(fn); return; }
        fn();
      }, ms);
      this._timers.push(id);
      return id;
    }
    clearTimers() {
      this._timers.forEach((id) => clearTimeout(id));
      this._timers = [];
    }
    pause() {
      if (!this._alive) return;
      this._paused = true;
    }
    resume() {
      if (!this._paused) return;
      this._paused = false;
      const pending = this._deferred;
      this._deferred = [];
      pending.forEach((fn) => { try { if (this._alive) fn(); } catch (e) { /* αγνοούμε */ } });
    }
    on(target, type, fn, opts) {
      target.addEventListener(type, fn, opts);
      this._cleanups.push(() => target.removeEventListener(type, fn, opts));
      return fn;
    }
    onCleanup(fn) {
      this._cleanups.push(fn);
      return fn;
    }
    setTotal(n) {
      this.total = n;
      this.status = new Array(n).fill('');
      this.dotsEl.innerHTML = this.status.map(() => '<span class="dot"></span>').join('');
    }
    setProgress(i, ok) {
      this.index = i;
      if (ok !== undefined) {
        this.status[i] = ok ? 'ok' : 'no';
        const dot = this.dotsEl.children[i];
        if (dot) dot.className = 'dot ' + (ok ? 'ok' : 'no');
      }
      this.dotsEl.setAttribute('aria-label', 'Ερώτηση ' + Math.min(i + 1, this.total) + ' από ' + this.total);
    }
    setHint(text) {
      this.hintText = text || '';
      const btn = $('#gHint');
      if (btn) btn.style.opacity = this.hintText ? '1' : '.4';
      this.hintEl.hidden = true;
    }
    toggleHint() {
      if (!this.hintText) return;
      const showing = !this.hintEl.hidden;
      this.hintEl.hidden = showing;
      if (!showing) {
        this.hintTextEl.innerHTML = this.hintText;
        this.hintsUsed++;
        audio.tap();
        say(this.hintText);
      }
    }
    say(text) {
      if (!this._alive) return Promise.resolve();
      return say(text);
    }

    /* ---- ανατροφοδότηση ---- */
    judge(ok, opts) {
      if (!this._alive) return Promise.resolve();
      const o = opts || {};
      const detail = o.detail || '';
      const young = this.level === 0;
      const title = o.title || (ok ? personalize(PK.voice.phrase(true, this.level)) : PK.voice.phrase(false, this.level));
      const host = $('#sheetHost');
      host.innerHTML = '';
      const card = document.createElement('div');
      card.className = 'feedback ' + (ok ? 'feedback--ok' : 'feedback--no');
      card.setAttribute('role', 'status');
      const mascot = ok ? (young ? '🐻' : '🎉') : (young ? '🐣' : '🦉');
      card.innerHTML =
        '<div class="feedback__mascot" aria-hidden="true">' + mascot + '</div>' +
        '<div class="feedback__txt">' +
          '<p class="feedback__title">' + title + '</p>' +
          (detail ? '<p class="feedback__detail">' + detail + '</p>' : '') +
        '</div>' +
        '<button class="feedback__btn" type="button">' + (young ? '▶ Συνέχεια' : (ok ? 'Συνέχεια' : 'Κατάλαβα')) + '</button>';
      host.appendChild(card);

      const spokenDetail = detail ? detail.replace(/<[^>]*>/g, ' ') : '';
      this.after(180, () => {
        const parts = [title];
        if (!ok || young) { if (spokenDetail) parts.push(spokenDetail); }
        PK.sayParts(parts, PK.voice.profileFor(this.level));
      });

      return new Promise((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          const at = this._pendingJudges.indexOf(done);
          if (at >= 0) this._pendingJudges.splice(at, 1);
          /* Αν μια νεότερη ανατροφοδότηση αντικατέστησε αυτή την κάρτα, μην
             την αφήσεις να «ολοκληρωθεί»: αλλιώς η παλιά ροή του παιχνιδιού
             ξανατρέχει και παρακάμπτει γύρους. */
          if (!card.isConnected) return;
          card.remove();
          resolve();
        };
        this._pendingJudges.push(done);
        const btn = card.querySelector('.feedback__btn');
        btn.addEventListener('click', done);
        card.addEventListener('click', (e) => { if (e.target === card) done(); });
        const autoDelay = o.autoDelay != null ? o.autoDelay : (young ? (ok ? 2600 : 4200) : 1250);
        const auto = young || (ok && autoDelay > 0 && detail.length < 72);
        if (auto) {
          /* Περίμενε να ολοκληρωθεί η φωνή (έπαινος/εξήγηση) και μετά δείξε
             την επόμενη ερώτηση — να μη σταματά η φράση στη μέση. */
          this.after(autoDelay, () => {
            if (settled) return;
            speechIdle().then(() => {
              if (!settled && this._alive) done();
            });
          });
        }
      });
    }

    /* ---- ολοκλήρωση ---- */
    finish(data) {
      if (this.finished || !this._alive) return;
      this.finished = true;
      this.clearTimers();
      cleanGameDom();
      /* Κανένα υπόλειμμα ανατροφοδότησης δεν πρέπει να «επιπλέει» πάνω από
         την οθόνη αποτελεσμάτων. */
      const sheet = $('#sheetHost');
      if (sheet) sheet.innerHTML = '';
      this._pendingJudges = [];
      const d = data || {};
      const correct = d.correct != null ? d.correct : this.correct;
      const total = d.total != null ? d.total : this.total;
      let stars = d.stars;
      if (stars == null) {
        const acc = total ? correct / total : 0;
        stars = acc >= 0.88 ? 3 : acc >= 0.66 ? 2 : 1;
      }
      stars = Math.max(1, Math.min(3, stars));
      const prevStars = store.stars(this.level, this.def.id);
      store.setResult(this.level, this.def.id, stars);
      PK.stopSpeech();
      if (stars >= 3) audio.win(); else audio.star();
      fx.celebrate();
      PK.showResults(this, {
        stars,
        correct,
        total,
        message: d.message,
        extra: d.extra,
        newRecord: stars > prevStars
      });
    }

    quit() {
      this.destroy();
      PK.go('level', { level: this.level });
    }

    destroy() {
      this._alive = false;
      this._paused = false;
      this._deferred = [];
      this.clearTimers();
      this._cleanups.forEach((fn) => { try { fn(); } catch (e) {} });
      this._cleanups = [];
      cleanGameDom();
      /* Τα εκκρεμή «judge» δεν τα ολοκληρώνουμε σκόπιμα: το παιδί έφυγε, οπότε
         καμία ασύγχρονη ροή του παλιού παιχνιδιού δεν πρέπει να ξαναμιλήσει ή
         να ξανασχεδιάσει. Αδειάζουμε απλώς τις αναφορές. */
      this._pendingJudges = [];
      const host = $('#sheetHost');
      if (host) host.innerHTML = '';
      PK.stopSpeech();
      if (PK.current === this) PK.current = null;
    }
  }
  PK.Session = Session;

  /* =========================================================
     Αποτελέσματα
     ========================================================= */
  const GROWTH = [
    'Μπράβο που προσπάθησες! Κάθε γύρος σε κάνει πιο δυνατό. Ξαναπάιξε και θα το δεις.',
    'Πολύ καλά! Οι μικρές προσπάθειες χτίζουν μεγάλες ικανότητες.',
    'Εξαιρετική δουλειά! Δοκίμασε ξανά για να φτάσεις τα 3 αστέρια.'
  ];

  PK.showResults = function (session, data) {
    const def = session.def;
    const level = session.level;
    const app = $('#app');
    app.className = 'app screen-results';
    document.body.dataset.level = String(level);
    const meta = PK.LEVELS && PK.LEVELS[level];
    const levelGames = PK.GAMES[level] || [];
    const at = levelGames.findIndex((g) => g.id === def.id);
    const nextGame = at >= 0 ? levelGames[at + 1] : null;
    const msg = data.message || GROWTH[3 - data.stars];
    const acc = data.total ? Math.round((data.correct / data.total) * 100) : 0;
    const call = PK.store.profile.call;
    const who = call ? ', ' + PK.esc(call) : '';

    app.innerHTML =
      '<div class="gamebody results">' +
        '<div class="results__kicker">' + (meta ? meta.name : 'Επίπεδο ' + (level + 1)) + ' · Ολοκληρώθηκε</div>' +
        '<div class="results__stars" aria-label="' + data.stars + ' από 3 αστέρια">' +
          [0, 1, 2].map((i) => '<span class="bigstar ' + (i < data.stars ? 'on' : '') + '" aria-hidden="true">★</span>').join('') +
        '</div>' +
        '<h1>' + (data.stars === 3 ? 'Τέλεια δουλειά' : data.stars === 2 ? 'Πολύ καλά' : 'Μπράβο που προσπάθησες') + who + '!</h1>' +
        '<p class="lead">' + def.title + ' · ' + (def.skill || '') + '</p>' +
        '<div class="chips">' +
          '<span class="chip">✅ Σωστά <b>' + data.correct + '/' + data.total + '</b></span>' +
          '<span class="chip">🎯 Ακρίβεια <b>' + acc + '%</b></span>' +
          '<span class="chip">⭐ Ρεκόρ <b>' + PK.store.stars(level, def.id) + '/3</b></span>' +
          (data.newRecord ? '<span class="chip" style="border-color:#ffe0a3;background:#fff8e6">🏆 Νέο ρεκόρ!</span>' : '') +
        '</div>' +
        '<div class="resulttip"><b>Στο σπίτι:</b> ' + (def.parentTip || msg) + '</div>' +
        '<div class="results__actions">' +
          '<button class="btn btn--primary" id="againBtn">Παίξε ξανά</button>' +
          (nextGame ? '<button class="btn btn--mint" id="nextBtn">➡️ Επόμενο παιχνίδι</button>' : '') +
          '<button class="btn btn--ghost" id="mapBtn" style="color:#1b1440;background:#fff">Χάρτης</button>' +
        '</div>' +
      '</div>';

    $('#againBtn').addEventListener('click', () => PK.startGame(def, level));
    if (nextGame) {
      $('#nextBtn').addEventListener('click', () => PK.startGame(nextGame, level));
    }
    $('#mapBtn').addEventListener('click', () => PK.go('level', { level }));
    PK.voice.results(level, data.stars);
  };

  /* =========================================================
     Modal
     ========================================================= */
  let lastFocus = null;
  PK.isModalOpen = function () {
    const host = $('#modalHost');
    return !!(host && host.firstElementChild);
  };
  PK.openModal = function (html, opts) {
    const o = opts || {};
    const host = $('#modalHost');
    /* Αν υπάρχει ήδη ανοιχτό modal (π.χ. «πληροφορίες» → «το όνομά μου»),
       κλείσε το πρώτα: αλλιώς ο παλιός listener του Escape μένει για πάντα. */
    if (host.firstElementChild) PK.closeModal();
    lastFocus = document.activeElement;
    /* Όσο το modal είναι ανοιχτό, το παιχνίδι από κάτω δεν δέχεται αγγίγματα
       (inert) και σταματά η φωνή — να μην απαντιούνται ερωτήσεις «πίσω» από αυτό. */
    PK.stopSpeech();
    if (PK.current && PK.current.pause) PK.current.pause();
    const app = $('#app');
    if (app) app.inert = true;
    host.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-label="' + (o.label || 'Πληροφορίες') + '">' +
        '<div class="modal__panel">' +
          '<button class="modal__close" aria-label="Κλείσιμο">✕</button>' +
          html +
        '</div>' +
      '</div>';
    const modal = host.firstElementChild;
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      if (o.onClose) { try { o.onClose(); } catch (e) {} }
      PK.closeModal();
    };
    modal.querySelector('.modal__close').addEventListener('click', close);
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    host._onKey = onKey;
    setTimeout(() => { if (modal.isConnected) modal.querySelector('.modal__close').focus(); }, 30);
    return modal;
  };
  PK.closeModal = function () {
    const host = $('#modalHost');
    if (!host) return null;
    if (host._onKey) { document.removeEventListener('keydown', host._onKey); host._onKey = null; }
    host.innerHTML = '';
    const app = $('#app');
    if (app) app.inert = false;
    if (PK.current && PK.current.resume) PK.current.resume();
    if (lastFocus && lastFocus.isConnected && lastFocus.focus) {
      try { lastFocus.focus(); } catch (e) { /* αγνοούμε */ }
    }
    return null;
  };

  /* ---------------- μεγάλος δείκτης ---------------- */
  const bigCursorEl = document.getElementById('bigCursor');
  let cursorEnabled = !!state.settings.bigCursor;
  let cursorReady = false;
  let cursorX = 0, cursorY = 0;

  function onCursorMove(e) {
    if (!cursorEnabled || !bigCursorEl) return;
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    if (!cursorReady) {
      cursorReady = true;
      document.documentElement.classList.add('big-cursor');
    }
    bigCursorEl.classList.add('on');
    cursorX = e.clientX;
    cursorY = e.clientY;
    bigCursorEl.style.transform = 'translate3d(' + (cursorX - 9) + 'px,' + (cursorY - 4) + 'px,0)';
    const t = e.target;
    const hot = t && t.closest
      ? t.closest('button, a, [role="button"], .opt, .mcard, .sitem, .bin, .pad, .key, .cell, .nltrack, .countitem, .scgrid')
      : null;
    bigCursorEl.classList.toggle('hot', !!hot);
  }

  if (bigCursorEl) {
    document.addEventListener('pointermove', onCursorMove, { passive: true });
    document.addEventListener('pointerdown', () => {
      if (cursorEnabled) bigCursorEl.classList.add('down');
    }, { passive: true });
    document.addEventListener('pointerup', () => bigCursorEl.classList.remove('down'), { passive: true });
    document.addEventListener('pointercancel', () => bigCursorEl.classList.remove('down'), { passive: true });
    window.addEventListener('blur', () => bigCursorEl.classList.remove('down'));
    document.documentElement.addEventListener('mouseleave', () => bigCursorEl.classList.remove('on'));
  }

  const bigCursor = {
    sync() {
      cursorEnabled = !!state.settings.bigCursor;
      if (!cursorEnabled) {
        document.documentElement.classList.remove('big-cursor');
        if (bigCursorEl) bigCursorEl.classList.remove('on', 'hot', 'down');
      } else if (cursorReady) {
        document.documentElement.classList.add('big-cursor');
        if (bigCursorEl) bigCursorEl.classList.add('on');
      }
    },
    set(on) {
      state.settings.bigCursor = !!on;
      save();
      this.sync();
    }
  };
  PK.bigCursor = bigCursor;
  bigCursor.sync();
})();
