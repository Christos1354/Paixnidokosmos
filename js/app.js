/* =========================================================
   app.js — πλοήγηση, αρχική, χάρτης, ρυθμίσεις, τεκμηρίωση
   ========================================================= */
(function () {
  'use strict';
  const PK = window.PK;
  const { $, $$, pick } = PK.util;

  PK.LEVELS = {
    0: {
      name: 'Μικρά Αστέρια', age: '3–4 ετών', emoji: '🌈',
      desc: 'Χρώματα, σχήματα, πρώτα μαθηματικά, ηρεμία',
      a: '#FFD166', b: '#FB8500', accent: '#EA580C', ink: '#3B1D00'
    },
    1: {
      name: 'Μικροί Εξερευνητές', age: '5–6 ετών', emoji: '🧸',
      desc: 'Χρώματα, μέτρημα, πρώτοι ήχοι, συναισθήματα',
      a: '#ff9a5b', b: '#ff3d8b', accent: '#ff5d73'
    },
    2: {
      name: 'Εξερευνητές του Κόσμου', age: '7–8 ετών', emoji: '🚀',
      desc: 'Μαθηματικά, ορθογραφία, μνήμη, αυτοέλεγχος',
      a: '#3ddc97', b: '#0ea5e9', accent: '#20c4b0'
    },
    3: {
      name: 'Μικροί Επιστήμονες', age: '9–10 ετών', emoji: '🔬',
      desc: 'Κλάσματα, λογική, στρατηγική, επιστημονική σκέψη',
      a: '#8b5cf6', b: '#ff5d8f', accent: '#8338ec'
    },
    4: {
      name: 'Στοχαστές', age: '11–12 ετών', emoji: '🧠',
      desc: 'Άλγεβρα, πιθανότητες, κριτική σκέψη, αποφάσεις',
      a: '#22D3EE', b: '#4338CA', accent: '#0891B2'
    }
  };
  const LEVEL_ORDER = [0, 1, 2, 3, 4];
  /* Χρονομέτρηση για το «Πώς σε λένε;» στην πρώτη επίσκεψη. Κρατιέται ώστε να
     ακυρώνεται αν το παιδί ανοίξει παιχνίδι πριν εμφανιστεί το modal. */
  let nameTimer = null;
  function cancelNameTimer() {
    if (nameTimer) { clearTimeout(nameTimer); nameTimer = null; }
  }

  /* ---------------- αρχική ---------------- */
  function renderHome() {
    const app = $('#app');
    document.body.dataset.level = 'home';
    app.className = 'app screen-home';
    const total = PK.store.totalStars();
    const totalGames = LEVEL_ORDER.reduce((n, l) => n + (PK.GAMES[l] || []).length, 0);
    const maxStars = totalGames * 3;

    const cards = LEVEL_ORDER.map((n) => {
      const m = PK.LEVELS[n];
      const st = PK.store.levelStats(n);
      const count = (PK.GAMES[n] || []).length;
      const max = count * 3;
      const pct = Math.round((st.stars / max) * 100);
      return '<button class="levelcard" data-level="' + n + '" style="--a:' + m.a + ';--b:' + m.b + ';--card-ink:' + (m.ink || '#fff') + '" aria-label="Επίπεδο ' + (n + 1) + ': ' + m.name + ', ' + m.age + '">' +
        '<span class="levelcard__shine" aria-hidden="true"></span>' +
        '<span class="levelcard__inner">' +
          '<span class="levelcard__age">Επίπεδο ' + (n + 1) + ' · ' + m.age + '</span>' +
          '<span class="levelcard__emoji" aria-hidden="true">' + m.emoji + '</span>' +
          '<span class="levelcard__title">' + m.name + '</span>' +
          '<span class="levelcard__desc">' + m.desc + '</span>' +
          '<span class="levelcard__foot">' +
            '<span class="levelcard__prog">' +
              '<span style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;font-size:12px;font-weight:800">' +
                '<span>' + st.done + '/' + count + ' παιχνίδια</span><span>' + st.stars + '/' + max + ' ★</span>' +
              '</span>' +
              '<span class="progress"><span class="progress__fill" style="width:' + pct + '%"></span></span>' +
            '</span>' +
            '<span class="levelcard__go" aria-hidden="true">→</span>' +
          '</span>' +
        '</span>' +
      '</button>';
    }).join('');

    app.innerHTML =
      '<section class="hero">' +
        '<span class="hero__float hero__float--1" aria-hidden="true">🎨</span>' +
        '<span class="hero__float hero__float--2" aria-hidden="true">🎲</span>' +
        '<span class="hero__float hero__float--3" aria-hidden="true">🧩</span>' +
        '<span class="hero__float hero__float--4" aria-hidden="true">🚀</span>' +
        '<span class="hero__badge">' + totalGames + ' παιχνίδια · 5 ηλικίες · ' + maxStars + ' αστέρια</span>' +
        '<button class="hero__hello hero__hello--btn" id="homeName" type="button">' +
          (PK.store.profile.call
            ? 'Γεια σου, <b>' + PK.esc(PK.store.profile.call) + '</b>! <span class="heropen">✏️</span>'
            : 'Πες μου το όνομά σου ✏️') +
        '</button>' +
        '<a class="hero__voicelink" href="voice-record.html">🎙️ Η φωνή μου — ηχογράφησε εσύ</a>' +
        '<h1>Παιχνιδόκοσμος</h1>' +
        '<p class="hero__sub">Παίξε, σκέψου, νιώσε. Παιχνίδια για <b>μυαλό</b>, <b>καρδιά</b> και <b>φαντασία</b> — για παιδιά <b>3–12 ετών</b>, με βάση την αναπτυξιακή ψυχολογία και διεθνή εκπαιδευτικά πρότυπα.</p>' +
      '</section>' +
      '<section class="levels" aria-label="Επίπεδα ηλικίας">' + cards + '</section>' +
      '<section class="infogrid">' +
        '<article class="infocard">' +
          '<h3>🎮 Πώς παίζεται</h3>' +
          '<p><b>1.</b> Διάλεξε την ηλικία. <b>2.</b> Άνοιξε όποιο παιχνίδι θέλεις — δεν υπάρχει «λάθος» σειρά.</p>' +
          '<p><b>3.</b> Κάθε σωστή απάντηση δίνει αστέρια. Με λάθος, το παιχνίδι εξηγεί τη λύση και συνεχίζει χωρίς τιμωρία.</p>' +
          '<p>Ιδανικά: <b>5–10 λεπτά</b> για τα 3–4, <b>10–15</b> για μεγαλύτερα — μαζί με έναν ενήλικα που ρωτά «πώς το σκέφτηκες;».</p>' +
          '<div class="tagrow"><span class="tag">Χωρίς χρονόμετρα πίεσης</span><span class="tag">Χωρίς διαφημίσεις</span><span class="tag">Λειτουργεί offline</span></div>' +
        '</article>' +
        '<article class="infocard infocard--accent">' +
          '<h3>🧠 Η επιστήμη πίσω από το παιχνίδι</h3>' +
          '<p>Κάθε δραστηριότητα αντιστοιχεί σε αναπτυξιακή δεξιότητα: εκτελεστικές λειτουργίες, πρώιμα μαθηματικά, φωνολογική επίγνωση, κοινωνική νόηση.</p>' +
          '<p>Δες τη μεθοδολογία, τα πρότυπα και τις πηγές.</p>' +
          '<button class="btn btn--sm" id="homeInfo" style="background:#1b1440;color:#fff;margin-top:6px">Άνοιξε τον οδηγό →</button>' +
          '<p class="privacy">Όλα τα δεδομένα προόδου μένουν στη συσκευή σου. Δεν συλλέγουμε τίποτα.</p>' +
        '</article>' +
      '</section>';

    $$('.levelcard', app).forEach((c) => {
      c.addEventListener('click', () => { PK.audio.click(); PK.go('level', { level: parseInt(c.dataset.level, 10) }); });
    });
    $('#homeInfo').addEventListener('click', openInfo);
    const hn = $('#homeName');
    if (hn) hn.addEventListener('click', () => openNameModal(false));
    const call = PK.store.profile.call;
    PK.say(call ? 'Γεια σου, ' + call + '! Διάλεξε την ηλικία σου.' : 'Παιχνιδόκοσμος. Διάλεξε την ηλικία σου για να ξεκινήσεις.');
  }

  /* ---------------- χάρτης επιπέδου ---------------- */
  function renderLevel(level) {
    const m = PK.LEVELS[level];
    const games = PK.GAMES[level] || [];
    const count = games.length;
    const max = count * 3;
    const st = PK.store.levelStats(level);
    const app = $('#app');
    document.body.dataset.level = String(level);
    app.className = 'app screen-level';

    app.innerHTML =
      '<button class="backbtn" id="toHome">← Αρχική</button>' +
      '<header class="levelhead" style="--lvl:' + m.a + ';--lvl-2:' + m.b + ';color:' + (m.ink || '#fff') + '">' +
        '<span class="levelhead__emoji" aria-hidden="true">' + m.emoji + '</span>' +
        '<div class="levelhead__txt">' +
          '<div class="levelhead__kicker">Επίπεδο ' + (level + 1) + ' · ' + m.age + '</div>' +
          '<h1>' + m.name + '</h1>' +
          '<span class="levelcard__desc">' + m.desc + '</span>' +
        '</div>' +
        '<div class="levelhead__stats">' +
          '<span class="statpill">⭐ ' + st.stars + ' / ' + max + '</span>' +
          '<span class="statpill">🎮 ' + st.done + ' / ' + count + '</span>' +
        '</div>' +
      '</header>' +
      '<div class="mapbar">' +
        '<div><h2>Τα ' + count + ' παιχνίδια</h2><p>Διάλεξε όποιο θέλεις — ή πάτα «Τυχαίο» για έκπληξη.</p></div>' +
        '<button class="btn btn--ghost btn--sm" id="randomBtn">🎲 Τυχαίο παιχνίδι</button>' +
      '</div>' +
      '<div class="games">' +
        games.map((g, i) => {
          const stars = PK.store.stars(level, g.id);
          return '<button class="gtile ' + (stars > 0 ? 'gtile--done' : '') + '" data-id="' + g.id + '" aria-label="' + g.title + ': ' + g.skill + '">' +
            '<span class="gtile__top">' +
              '<span class="gtile__emoji" aria-hidden="true">' + g.emoji + '</span>' +
              '<span class="gtile__num">' + String(i + 1).padStart(2, '0') + (stars > 0 ? ' <span style="color:#12a150">✓</span>' : '') + '</span>' +
            '</span>' +
            '<span class="gtile__title">' + g.title + '</span>' +
            '<span class="gtile__skill">' + g.skill + '</span>' +
            '<span class="gtile__foot">' + PK.starsHTML(stars) +
              '<span class="gtile__play">' + (stars > 0 ? 'Ξανά' : 'Παίξε') + '</span>' +
            '</span>' +
          '</button>';
        }).join('') +
      '</div>';

    $('#toHome').addEventListener('click', () => PK.go('home'));
    $('#randomBtn').addEventListener('click', () => {
      const g = pick(games);
      PK.startGame(g, level);
    });
    $$('.gtile', app).forEach((tile) => {
      tile.addEventListener('click', () => {
        const g = games.find((x) => x.id === tile.dataset.id);
        if (g) PK.startGame(g, level);
      });
    });
    PK.say('Επίπεδο ' + (level + 1) + '. ' + m.name + '. Διάλεξε ένα παιχνίδι.');
  }

  /* ---------------- πλοήγηση ---------------- */
  PK.go = function (screen, params) {
    cancelNameTimer();
    if (PK.current) { PK.current.destroy(); PK.current = null; }
    if (PK.cleanGameDom) PK.cleanGameDom();
    const modalHost = $('#modalHost');
    if (modalHost && modalHost.firstElementChild && PK.closeModal) PK.closeModal();
    PK.stopSpeech();
    if (PK.fx && PK.fx.clear) PK.fx.clear();
    const host = $('#sheetHost');
    if (host) host.innerHTML = '';
    if (screen === 'home') renderHome();
    else if (screen === 'level') renderLevel(params.level);
    window.scrollTo(0, 0);
    const app = $('#app');
    if (app) app.focus({ preventScroll: true });
  };

  PK.startGame = function (def, level) {
    cancelNameTimer();
    if (PK.isModalOpen && PK.isModalOpen() && PK.closeModal) PK.closeModal();
    if (PK.fx && PK.fx.clear) PK.fx.clear();
    PK.audio.unlock();
    PK.audio.click();
    window.scrollTo(0, 0);
    const s = new PK.Session(def, level);
    s.start();
  };

  /* ---------------- ρυθμίσεις ---------------- */
  function syncToolButtons() {
    const s = PK.store.settings;
    const map = [
      ['soundBtn', s.sound, 'i-sound', 'i-mute'],
      ['speechBtn', s.speech, 'i-voice', 'i-voice-off'],
      ['textBtn', s.big, 'i-text', 'i-text'],
      ['calmBtn', s.calm, 'i-leaf', 'i-leaf']
    ];
    map.forEach(([id, on, onIco, offIco]) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.setAttribute('aria-pressed', String(!!on));
      const use = btn.querySelector('use');
      if (use) use.setAttribute('href', '#' + (on ? onIco : offIco));
    });
    document.documentElement.classList.toggle('big', !!s.big);
    document.documentElement.classList.toggle('calm', !!s.calm);
  }

  function toggleSetting(key) {
    const v = !PK.store.settings[key];
    PK.store.setSetting(key, v);
    syncToolButtons();
    if (key === 'sound' && v) PK.audio.click();
    if (key === 'speech' && !v) PK.stopSpeech();
    if (key === 'speech' && v) PK.say('Η εκφώνηση ενεργοποιήθηκε.');
  }

  /* ---------------- όνομα ---------------- */
  function openNameModal(first) {
    const p = PK.store.profile;
    PK.openModal(
      '<h2>' + (first ? 'Πώς σε λένε;' : 'Το όνομά μου') + '</h2>' +
      '<p style="margin-bottom:14px">Για να σου μιλάει το παιχνίδι με το όνομά σου. Μένει μόνο σε αυτή τη συσκευή.</p>' +
      '<label class="namelabel" for="nameInput">Όνομα</label>' +
      '<input id="nameInput" class="nameinput" maxlength="24" autocomplete="off" placeholder="π.χ. Γιώργος" value="' + PK.esc(p.name || '') + '">' +
      '<label class="namelabel" for="callInput">Πώς να σε φωνάζω;</label>' +
      '<input id="callInput" class="nameinput" maxlength="24" autocomplete="off" placeholder="π.χ. Γιώργο" value="' + PK.esc(p.call || '') + '">' +
      '<p class="settingrow__d" style="margin:4px 0 16px">Συνήθως είναι το όνομα σε κλητική: Γιώργος → Γιώργο, Νίκος → Νίκο.</p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
        '<button class="btn btn--primary" id="saveName" type="button">Έτοιμο! ✓</button>' +
        '<button class="btn btn--sm" id="skipName" type="button" style="background:#eee8ff">Αργότερα</button>' +
      '</div>',
      {
        label: 'Όνομα',
        onClose: () => { if (first) PK.store.markNameAsked(); }
      }
    );
    const nameEl = $('#nameInput');
    const callEl = $('#callInput');
    let callTouched = !!p.call;
    setTimeout(() => { if (nameEl) nameEl.focus(); }, 40);
    if (nameEl) nameEl.addEventListener('input', () => {
      if (!callTouched) callEl.value = PK.toVocative(nameEl.value);
    });
    if (callEl) callEl.addEventListener('input', () => { callTouched = true; });
    const save = () => {
      const n = nameEl.value.trim();
      if (!n) { nameEl.focus(); nameEl.classList.add('shake'); setTimeout(() => nameEl.classList.remove('shake'), 500); return; }
      PK.store.setName(n, callEl.value.trim() || PK.toVocative(n));
      PK.closeModal();
      const hello = $('.hero__hello');
      if (hello) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'hero__hello hero__hello--btn';
        btn.id = 'homeName';
        btn.innerHTML = 'Γεια σου, <b>' + PK.esc(PK.store.profile.call) + '</b>! <span class="heropen">✏️</span>';
        btn.addEventListener('click', () => openNameModal(false));
        hello.replaceWith(btn);
      }
      if (PK.refreshVoiceIndex) PK.refreshVoiceIndex();
      setTimeout(() => PK.voice.greet(), 280);
    };
    $('#saveName').addEventListener('click', save);
    $('#skipName').addEventListener('click', () => { PK.store.markNameAsked(); PK.closeModal(); });
    if (nameEl) nameEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
    if (callEl) callEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
  }

  /* ---------------- πληροφορίες ---------------- */
  function openInfo() {
    const s = PK.store.settings;
    const sw = (key, label, desc) =>
      '<div class="settingrow"><div><div class="settingrow__t">' + label + '</div><div class="settingrow__d">' + desc + '</div></div>' +
      '<button class="switch" data-set="' + key + '" aria-pressed="' + (!!s[key]) + '" aria-label="' + label + '"></button></div>';

    PK.openModal(
      '<h2>Για γονείς & εκπαιδευτικούς</h2>' +
      '<p style="margin-bottom:16px">Ο <b>Παιχνιδόκοσμος</b> είναι μια συλλογή 80 παιχνιδιών για παιδιά 3–12 ετών. Δεν είναι απλώς ψυχαγωγία: κάθε παιχνίδι στοχεύει μια συγκεκριμένη αναπτυξιακή δεξιότητα και σχεδιάστηκε με αναφορά σε τεκμηριωμένα παιδαγωγικά πλαίσια.</p>' +

      '<h3>1. Ανάπτυξη & μάθηση</h3>' +
      '<p>Τα πέντε επίπεδα ακολουθούν τη γνωστική πορεία του <b>Piaget</b>: από τη συμβολική, εμπειρική σκέψη (3–4), στη συγκεκριμένη σκέψη (5–8), στις πρώτες αφηρημένες αναπαραστάσεις (9–10) και στη <b>τυπική-αφηρημένη σκέψη</b> (11–12).</p>' +
      '<p><b>3–4 ετών:</b> μάθηση μέσα από το παιχνίδι, τις αισθήσεις και την επανάληψη. Τα παιχνίδια δεν απαιτούν ανάγνωση, έχουν 5 γύρους, μεγάλους στόχους, αργή εκφώνηση και αυτόματη συνέχεια μετά την ανατροφοδότηση. Η αναπνοή λειτουργεί ως εργαλείο <b>συρρύθμισης</b>: πρώτα ηρεμεί ο ενήλικας, μετά το παιδί.</p>' +
      '<p><b>11–12 ετών:</b> αφηρημένη σκέψη, μεταγνώση, ηθική κρίση και ταυτότητα. Τα παιχνίδια ζητούν αιτιολόγηση, εκτίμηση πηγών, σχεδιασμό και λήψη αποφάσεων — με σεβασμό, χωρίς παιδιάστικο τόνο.</p>' +
      '<p>Η υποστήριξη ακολουθεί τη <b>Ζώνη Επικείμενης Ανάπτυξης</b> του <b>Vygotsky</b>: βοήθεια όταν χρειάζεται, εξήγηση μετά το λάθος, σταδιακή απόσυρση της βοήθειας. Τα οπτικά μοντέλα (κουκκίδες, πίτσες, άξονες, ζυγαριά) λειτουργούν ως <b>σκαλωσιά</b> από το απτό στο συμβολικό, όπως περιγράφει ο <b>Bruner</b>.</p>' +

      '<h3>2. Εκτελεστικές λειτουργίες</h3>' +
      '<p>Η μνήμη εργασίας, η αναστολή παρορμήσεων και η γνωστική ευελιξία προβλέπουν τη σχολική επιτυχία όσο και η νοημοσύνη (<b>Diamond, 2013</b>· <b>Center on the Developing Child, Harvard</b>). Τα παιχνίδια «Μνήμη ζώων», «Μνήμη αριθμών», «Τι άλλαξε;», «Σταμάτα & Πήγαινε» και ο «Πύργος του Ανόι» ασκούν ακριβώς αυτές τις λειτουργίες — με μορφή παιχνιδιού, χωρίς πίεση χρόνου στα μικρότερα παιδιά.</p>' +

      '<h3>3. Μαθηματικά</h3>' +
      '<p>Ακολουθούν τις αρχές του <b>NCTM</b> και των <b>Common Core State Standards</b>: αίσθηση του αριθμού, μέτρηση με αντιστοιχία ένα-προς-ένα, οπτικές αναπαραστάσεις, στρατηγικές νοερής αριθμητικής, κλάσματα ως μέρη όλου, εκτίμηση. Η προσέγγιση «βλέπω–σχεδιάζω–συμβολίζω» βασίζεται στο έργο της <b>Jo Boaler</b> (youcubed) για οπτικά μαθηματικά και νοοτροπία ανάπτυξης.</p>' +

      '<h3>4. Γλώσσα & ανάγνωση</h3>' +
      '<p>Οι «Πρώτοι ήχοι» ασκούν <b>φωνολογική επίγνωση</b>, η «Ορθογραφία» την κωδικοποίηση και το «Διάβασε και σκέψου» την κατανόηση με συμπερασμό — τρεις από τις πέντε βασικές περιοχές του <b>National Reading Panel</b> (2000) και του μοντέλου <b>Scarborough\'s Reading Rope</b>.</p>' +

      '<h3>5. Κοινωνική & συναισθηματική μάθηση</h3>' +
      '<p>Τα «Πρόσωπα» (3–4), «Πρόσωπα & συναισθήματα» (5–6) και «Προοπτική & ενσυναίσθηση» (11–12) ασκούν αναγνώριση συναισθημάτων, αλλαγή οπτικής και ενσυναίσθηση, στο πλαίσιο των πέντε ικανοτήτων <b>CASEL</b>: αυτοεπίγνωση, αυτοδιαχείριση, κοινωνική επίγνωση, σχέσεις, υπεύθυνη απόφαση. Η «Ανάπνευσε μαζί μου» προσθέτει μια πρακτική δεξιότητα ρύθμισης.</p>' +

      '<h3>6. Επιστήμη & υπολογιστική σκέψη</h3>' +
      '<p>Ο «Μικρός επιστήμονας» δουλεύει με μεταβλητές, υποθέσεις και δίκαιες δοκιμές, σύμφωνα με τις πρακτικές των <b>NGSS</b>. Το «Ρομπότ σε λαβύρινθο» εισάγει αλγοριθμικό σχεδιασμό και αποσφαλμάτωση.</p>' +

      '<h3>7. Σχεδίαση για όλα τα παιδιά</h3>' +
      '<p>Μεγάλοι στόχοι αφής, καθαρή γλώσσα, εκφώνηση κειμένου, ρυθμίσεις για μεγάλα γράμματα και ήπια κίνηση. Η σχεδίαση ακολουθεί τις αρχές <b>Universal Design for Learning</b> (CAST) και <b>WCAG 2.2 AA</b>. Η ανατροφοδότηση είναι άμεση και εξηγητική (<b>Hattie &amp; Timperley, 2007</b>) και η επανάληψη ενισχύει τη μάθηση (<b>Roediger &amp; Karpicke, 2006</b>).</p>' +
      '<p>Δεν υπάρχουν τιμωρίες, μετρητές αποτυχίας ή πίεση χρόνου. Τα αστέρια επιβραβεύουν την προσπάθεια, όχι την τελειότητα — σύμφωνα με την έρευνα για νοοτροπία ανάπτυξης.</p>' +

      '<h3>8. Απόρρητο & ασφάλεια</h3>' +
      '<p>Χωρίς λογαριασμούς, διαφημίσεις, εξωτερικούς συνδέσμους ή αποστολή δεδομένων. Η πρόοδος αποθηκεύεται <b>μόνο τοπικά</b> στον περιηγητή. Μπορείτε να τη σβήσετε οποιαδήποτε στιγμή.</p>' +

      '<h3>9. Ρυθμίσεις</h3>' +
      sw('sound', 'Ήχοι', 'Απαλοί ήχοι επιβράβευσης και ανατροφοδότησης') +
      sw('speech', 'Εκφώνηση', 'Διαβάζει δυνατά οδηγίες — χρήσιμο για παιδιά που δεν διαβάζουν ακόμη') +
      sw('big', 'Μεγάλα γράμματα', 'Αυξάνει το μέγεθος κειμένου σε όλη την εφαρμογή') +
      sw('calm', 'Ήπια κίνηση', 'Λιγότερα εφέ και κομφετί, για ευαισθησία στην κίνηση') +
      sw('bigCursor', 'Μεγάλος δείκτης', 'Τριπλάσιο βελάκι για να βλέπει εύκολα το παιδί πού βρίσκεται') +
      '<div style="margin-top:16px"><button class="btn btn--sm" id="resetBtn" style="background:#ffe4ea;color:#9f1239">Επαναφορά προόδου</button></div>' +

      '<div class="settingrow"><div><div class="settingrow__t">Το όνομά μου</div><div class="settingrow__d">' +
        (PK.store.profile.call ? 'Τώρα: ' + PK.esc(PK.store.profile.call) : 'Δεν έχει οριστεί ακόμη') +
      '</div></div><button class="btn btn--sm" id="nameBtn" type="button" style="background:#eee8ff">Αλλαγή</button></div>' +
      '<p class="privacy">Για καλύτερη ελληνική εκφώνηση, εγκατέστησε ελληνική φωνή στις ρυθμίσεις του λειτουργικού (macOS: Ρυθμίσεις → Προσβασιμότητα → Εκφώνηση περιεχομένου → Φωνή συστήματος → Ελληνικά).</p>' +
      '<p style="display:flex;gap:10px;flex-wrap:wrap">' +
        '<a class="btn btn--sm" href="voice-record.html" style="background:#ff5d73;color:#fff">🎙️ Ηχογράφησε τη φωνή σου</a>' +
        '<a class="btn btn--sm" href="voice-script.html" target="_blank" rel="noopener" style="background:#1b1440;color:#fff">📋 Λίστα φράσεων (για εκτύπωση)</a>' +
      '</p>' +
      '<h3>Πηγές & περαιτέρω ανάγνωση</h3>' +
      '<ul class="refs">' +
        '<li>Piaget, J. (1952). <i>The Origins of Intelligence in Children</i>.</li>' +
        '<li>Vygotsky, L. S. (1978). <i>Mind in Society</i>.</li>' +
        '<li>Diamond, A. (2013). Executive Functions. <i>Annual Review of Psychology</i>, 64, 135–168.</li>' +
        '<li>Center on the Developing Child, Harvard University (2011). <i>Building the Brain\'s “Air Traffic Control” System</i>.</li>' +
        '<li>National Reading Panel (2000). <i>Teaching Children to Read</i>.</li>' +
        '<li>National Council of Teachers of Mathematics (2000). <i>Principles and Standards for School Mathematics</i>.</li>' +
        '<li>NGA &amp; CCSSO (2010). <i>Common Core State Standards for Mathematics</i>.</li>' +
        '<li>NGSS Lead States (2013). <i>Next Generation Science Standards</i>.</li>' +
        '<li>CASEL (2020). <i>CASEL\'s SEL Framework</i>.</li>' +
        '<li>Erikson, E. H. (1968). <i>Identity: Youth and Crisis</i>.</li>' +
        '<li>Flavell, J. H. (1979). Metacognition and cognitive monitoring. <i>American Psychologist</i>, 34(10), 906–911.</li>' +
        '<li>Dunlosky, J., et al. (2013). Improving students’ learning with effective learning techniques. <i>Psychological Science in the Public Interest</i>, 14(1), 4–58.</li>' +
        '<li>Bjork, E. L., &amp; Bjork, R. A. (2011). Making things hard on yourself, but in a good way. In <i>Psychology and the Real World</i>.</li>' +
        '<li>AAP Council on Communications and Media (2016). Media and Young Minds. <i>Pediatrics</i>, 138(5).</li>' +
        '<li>CAST (2024). <i>Universal Design for Learning Guidelines 3.0</i>.</li>' +
        '<li>W3C (2023). <i>Web Content Accessibility Guidelines (WCAG) 2.2</i>.</li>' +
        '<li>Sweller, J., Ayres, P., &amp; Kalyuga, S. (2011). <i>Cognitive Load Theory</i>.</li>' +
        '<li>Hattie, J., &amp; Timperley, H. (2007). The Power of Feedback. <i>Review of Educational Research</i>, 77(1), 81–112.</li>' +
        '<li>Roediger, H. L., &amp; Karpicke, J. D. (2006). Test-enhanced learning. <i>Psychological Science</i>, 17(3), 249–255.</li>' +
        '<li>Hirsh-Pasek, K., et al. (2009). <i>A Mandate for Playful Learning in Preschool</i>.</li>' +
        '<li>Boaler, J. (2016). <i>Mathematical Mindsets</i>.</li>' +
        '<li>Gelman, R., &amp; Gallistel, C. R. (1978). <i>The Child\'s Understanding of Number</i>.</li>' +
        '<li>UN Committee on the Rights of the Child (2013). <i>General Comment No. 17</i> (άρθρο 31, δικαίωμα στο παιχνίδι).</li>' +
      '</ul>' +
      '<p class="refs" style="margin-top:12px">Σημείωση: οι αναφορές είναι πλαίσια σχεδιασμού. Η εφαρμογή δεν αποτελεί πιστοποίηση ή έγκριση από τους παραπάνω οργανισμούς.</p>',

      { label: 'Για γονείς και εκπαιδευτικούς' }
    );

    $$('.switch', $('#modalHost')).forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.set;
        PK.store.setSetting(key, !PK.store.settings[key]);
        btn.setAttribute('aria-pressed', String(!!PK.store.settings[key]));
        syncToolButtons();
        if (key === 'sound' && PK.store.settings.sound) PK.audio.click();
        if (key === 'speech') {
          if (PK.store.settings.speech) PK.say('Η εκφώνηση ενεργοποιήθηκε.');
          else PK.stopSpeech();
        }
        if (PK.bigCursor) PK.bigCursor.sync();
      });
    });
    const nameBtn = $('#nameBtn');
    if (nameBtn) nameBtn.addEventListener('click', () => openNameModal(false));
    const reset = $('#resetBtn');
    if (reset) {
      reset.addEventListener('click', () => {
        if (window.confirm('Να σβηστεί όλη η πρόοδος και τα αστέρια;')) {
          PK.store.reset();
          syncToolButtons();
          PK.closeModal();
          if (PK.clips && PK.clips.init) PK.clips.init();
    PK.go('home');
        }
      });
    }
  }

  /* ---------------- εκκίνηση ---------------- */
  function boot() {
    syncToolButtons();
    if (PK.bigCursor) PK.bigCursor.sync();

    $('#brandBtn').addEventListener('click', () => PK.go('home'));
    $('#soundBtn').addEventListener('click', () => toggleSetting('sound'));
    $('#speechBtn').addEventListener('click', () => toggleSetting('speech'));
    $('#textBtn').addEventListener('click', () => toggleSetting('big'));
    $('#calmBtn').addEventListener('click', () => toggleSetting('calm'));
    $('#infoBtn').addEventListener('click', openInfo);

    // Άκουσε-κουμπιά μέσα σε επιλογές: μην επιλέγουν την απάντηση.
    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-say]');
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      PK.audio.tap();
      PK.say(t.getAttribute('data-say'));
    }, true);

    // Πρώτο άγγιγμα: ξεκλείδωμα ήχου (πολιτική περιηγητών).
    const unlock = () => { PK.audio.unlock(); document.removeEventListener('pointerdown', unlock); };
    document.addEventListener('pointerdown', unlock);

    if (PK.clips && PK.clips.init) PK.clips.init();
    PK.go('home');
    if (!PK.store.profile.name && !PK.store.profile.asked) {
      cancelNameTimer();
      nameTimer = setTimeout(() => { nameTimer = null; openNameModal(true); }, 900);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
