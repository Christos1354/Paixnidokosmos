/* =========================================================
   engines.js — 12 μηχανές παιχνιδιών
   ========================================================= */
(function () {
  'use strict';
  const PK = window.PK;
  const audio = PK.audio;
  const fx = PK.fx;
  const { $, $$, pick, shuffle, sample, randInt } = PK.util;
  const PRAISE = PK.util.PRAISE, NUDGE = PK.util.NUDGE;

  PK.ENGINES = {};

  const strip = (h) => String(h || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const esc = (t) => String(t == null ? '' : t)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  /* Το wait() ολοκληρώνεται και όταν το παιχνίδι έχει ήδη κλείσει, ώστε να μη
     μένουν αιώνια «κολλημένες» ασύγχρονες ροές όταν το παιδί φύγει. */
  const wait = (s, ms) => new Promise((res) => {
    if (!s || !s._alive) { res(); return; }
    s.after(ms, res);
  });
  const sayBtn = (text) =>
    '<button class="qsay" type="button" data-say="' + esc(text) + '" aria-label="Άκουσε">🔊</button>';

  /* =========================================================
     1. QUIZ — ερωτήσεις πολλαπλής επιλογής με πλούσια εικόνα
     ========================================================= */
  PK.ENGINES.quiz = function (s) {
    const rounds = s.def.rounds(s) || [];
    if (!rounds.length) { s.body.innerHTML = '<p>Δεν υπάρχουν ερωτήσεις.</p>'; return; }
    s.setTotal(rounds.length);
    s.body.innerHTML = '<div class="qwrap" id="qWrap"></div>';
    const wrap = $('#qWrap', s.body);
    let i = 0, correct = 0, locked = false;

    s.on(document, 'keydown', (e) => {
      if (PK.isModalOpen && PK.isModalOpen()) return;
      if (!/^[1-9]$/.test(e.key)) return;
      const btn = wrap.querySelector('.opt[data-i="' + (parseInt(e.key, 10) - 1) + '"]');
      if (btn && !locked) btn.click();
    });

    function render() {
      const r = rounds[i];
      locked = false;
      s.setHint(r.hint || '');
      const n = r.options.length;
      const cols = r.cols || (n === 2 ? 2 : n === 3 ? 3 : 2);
      wrap.innerHTML =
        '<div class="qprompt' + (r.big ? ' qprompt--big' : '') + '"><span>' + r.prompt + '</span>' + sayBtn(r.speak || strip(r.prompt)) + '</div>' +
        (r.visual ? '<div class="qvisual">' + r.visual + '</div>' : '') +
        '<div class="qopts qopts--c' + cols + '" style="--cols:' + cols + '">' +
          r.options.map((o, k) =>
            '<button class="opt" type="button" data-i="' + k + '" aria-label="' + esc(o.aria || strip(o.html)) + '">' +
              '<span class="opt__stack">' + o.html +
                (o.sub ? '<span class="opt__small">' + o.sub + '</span>' : '') +
              '</span>' +
            '</button>').join('') +
        '</div>';

      const opts = $$('.opt', wrap);
      opts.forEach((btn) => {
        btn.addEventListener('click', () => choose(parseInt(btn.dataset.i, 10), opts));
      });
      if (s.def.autoSpeak) s.say(r.speak || strip(r.prompt));
    }

    async function choose(k, opts) {
      if (locked) return;
      locked = true;
      const r = rounds[i];
      const ok = k === r.answer;
      opts.forEach((btn, j) => {
        btn.classList.add('locked');
        if (j === r.answer) btn.classList.add('is-correct');
        else if (j === k && !ok) btn.classList.add('is-wrong');
        else btn.classList.add('is-dim');
      });
      s.setProgress(i, ok);
      if (ok) { correct++; PK.audio.correct(); PK.fx.burstEl(opts[k], 24); }
      else PK.audio.wrong();
      await s.judge(ok, {
        detail: r.explain || ''
      });
      i++;
      if (i >= rounds.length) s.finish({ correct, total: rounds.length });
      else render();
    }

    render();
  };

  /* =========================================================
     2. COUNT — μέτρημα με άγγιγμα (one-to-one correspondence)
     ========================================================= */
  PK.ENGINES.count = function (s) {
    const rounds = s.def.rounds(s) || [];
    s.setTotal(rounds.length);
    s.body.innerHTML = '<div class="qwrap" id="cWrap"></div>';
    const wrap = $('#cWrap', s.body);
    let i = 0, correct = 0, counted = 0, locked = false;

    function render() {
      const r = rounds[i];
      counted = 0;
      locked = false;
      const opts = shuffle(r.options.slice());
      s.setHint(r.hint || 'Άγγιξε ένα-ένα τα αντικείμενα και μέτρα δυνατά: ένα, δύο, τρία…');
      wrap.innerHTML =
        '<div class="qprompt' + (r.big ? ' qprompt--big' : '') + '"><span>' + r.prompt + '</span>' + sayBtn(r.speak || strip(r.prompt)) + '</div>' +
        '<div style="display:flex;flex-direction:column;align-items:center;gap:10px">' +
          '<div class="countarea" id="countArea">' +
            Array.from({ length: r.n }, (_, k) =>
              '<span class="countitem" data-k="' + k + '" role="button" tabindex="0" aria-label="αντικείμενο ' + (k + 1) + '">' + r.emoji + '</span>'
            ).join('') +
          '</div>' +
          '<div class="countbadge" id="countBadge">Μέτρησες: <b>0</b></div>' +
        '</div>' +
        '<div class="qopts qopts--c' + Math.min(opts.length, 4) + '" style="--cols:' + Math.min(opts.length, 4) + '">' +
          opts.map((v) =>
            '<button class="opt" type="button" data-v="' + v + '" aria-label="αριθμός ' + v + '">' + v + '</button>'
          ).join('') +
        '</div>';

      const area = $('#countArea', wrap);
      const badge = $('#countBadge', wrap);
      const items = $$('.countitem', area);

      const tapItem = (el) => {
        if (el.classList.contains('counted')) return;
        el.classList.add('counted');
        counted++;
        badge.innerHTML = 'Μέτρησες: <b>' + counted + '</b>';
        PK.audio.tap();
        PK.say(String(counted));
        if (counted === r.n) {
          badge.innerHTML = 'Μέτρησες: <b>' + counted + '</b> 🎉';
          PK.fx.burstEl(area, 18);
        }
      };
      items.forEach((el) => {
        el.addEventListener('click', () => tapItem(el));
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapItem(el); }
        });
      });

      $$('.opt', wrap).forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (locked) return;
          locked = true;
          const ok = parseInt(btn.dataset.v, 10) === r.n;
          $$('.opt', wrap).forEach((b, j) => {
            b.classList.add('locked');
            if (parseInt(b.dataset.v, 10) === r.n) b.classList.add('is-correct');
            else if (b === btn && !ok) b.classList.add('is-wrong');
            else b.classList.add('is-dim');
          });
          s.setProgress(i, ok);
          if (ok) { correct++; PK.audio.correct(); PK.fx.burstEl(btn, 26); }
          else PK.audio.wrong();
          await s.judge(ok, {
            detail: r.explain || ('Είναι ' + r.n + '. Μέτρα ξανά ένα-ένα.')
          });
          i++;
          if (i >= rounds.length) s.finish({ correct, total: rounds.length });
          else render();
        });
      });

      if (s.def.autoSpeak) s.say(r.speak || strip(r.prompt));
    }
    render();
  };

  /* =========================================================
     3. MEMORY — ζεύγη με κάρτες
     ========================================================= */
  PK.ENGINES.memory = function (s) {
    if (s.def.memoryChoices && !s.memoryPairs) {
      s.setTotal(1);
      s.setHint('Διάλεξε πόσα ζευγάρια θέλεις. Περισσότερα ζευγάρια = πιο δύσκολο.');
      s.body.innerHTML =
        '<div class="chooser">' +
          '<div class="chooser__emoji" aria-hidden="true">🐼</div>' +
          '<p class="qprompt" style="padding-right:0">Πόσα ζευγάρια;</p>' +
          '<div class="chooserbtns">' +
            s.def.memoryChoices.map((n) => '<button class="chooserbtn" type="button" data-pairs="' + n + '">' + n + ' ζευγάρια</button>').join('') +
          '</div>' +
          '<p class="simonstatus">Άγγιξε ένα κουμπί για να ξεκινήσεις.</p>' +
        '</div>';
      $$('[data-pairs]', s.body).forEach((b) => b.addEventListener('click', () => {
        s.memoryPairs = parseInt(b.dataset.pairs, 10);
        s.body.innerHTML = '';
        PK.ENGINES.memory(s);
      }));
      PK.say('Πόσα ζευγάρια θέλεις;', { rate: 0.8, pitch: 1.1 });
      return;
    }
    const cfg = s.def.setup ? s.def.setup(s) : s.def;
    const pairs = cfg.pairs || [];
    const cols = cfg.cols || 4;
    s.setTotal(pairs.length);
    let moves = 0, matched = 0, first = null, lock = false;

    const deck = shuffle(pairs.reduce((acc, html, id) => acc.concat([{ id, html }, { id, html }]), []));
    s.body.innerHTML =
      '<div class="simonstatus" style="margin-bottom:14px">Βρες τα ζευγάρια · <b id="moves">0</b> κινήσεις</div>' +
      '<div class="mgrid" style="--cols:' + cols + '">' +
        deck.map((c, idx) =>
          '<button class="mcard" type="button" data-id="' + c.id + '" data-idx="' + idx + '" aria-label="κρυφή κάρτα">' +
            '<span class="mcard__inner">' +
              '<span class="mcard__face mcard__back"></span>' +
              '<span class="mcard__face mcard__front" aria-hidden="true">' + c.html + '</span>' +
            '</span>' +
          '</button>').join('') +
      '</div>';

    const cards = $$('.mcard', s.body);
    const movesEl = $('#moves', s.body);

    s.on(document, 'keydown', (e) => {
      if (e.key === 'Escape') return;
    });

    cards.forEach((card) => {
      card.addEventListener('click', () => {
        if (lock || card.classList.contains('flipped') || card.classList.contains('matched')) return;
        card.classList.add('flipped');
        PK.audio.tap();
        if (!first) { first = card; return; }
        if (first === card) return;
        moves++;
        movesEl.textContent = String(moves);
        if (first.dataset.id === card.dataset.id) {
          const a = first, b = card;
          first = null;
          a.classList.add('matched'); b.classList.add('matched');
          a.setAttribute('aria-label', 'ζευγάρι'); b.setAttribute('aria-label', 'ζευγάρι');
          matched++;
          s.setProgress(matched - 1, true);
          PK.audio.pop();
          PK.fx.burstEl(b, 18);
          if (matched === pairs.length) {
            s.after(520, () => {
              const stars = moves <= pairs.length * 1.5 ? 3 : moves <= pairs.length * 2.3 ? 2 : 1;
              s.finish({ stars, correct: pairs.length, total: pairs.length });
            });
          }
        } else {
          lock = true;
          PK.audio.bump();
          const a = first, b = card;
          first = null;
          s.after(820, () => {
            a.classList.remove('flipped');
            b.classList.remove('flipped');
            lock = false;
          });
        }
      });
    });
    s.setHint('Άνοιξε δύο κάρτες. Αν είναι ίδιες, μένουν ανοιχτές!');
  };

  /* =========================================================
     4. SORT — ταξινόμηση σε καλάθια (tap ή σύρσιμο)
     ========================================================= */
  PK.ENGINES.sort = function (s) {
    const cfg = s.def.setup ? s.def.setup(s) : s.def;
    const bins = (cfg.bins || []).slice();
    const items = shuffle((cfg.items || []).map((it, idx) => Object.assign({ idx }, it)));
    s.setTotal(items.length);
    let placed = 0, selected = null, attempts = 0;
    let drag = null, suppressClickUntil = 0;

    s.body.innerHTML =
      '<div class="sortwrap">' +
        '<p class="simonstatus" id="sortMsg" aria-live="polite">Άγγιξε ένα στοιχείο και μετά το καλάθι του — ή σύρε το μέσα.</p>' +
        '<div class="tray" id="tray"></div>' +
        '<div class="bins" style="--bins:' + bins.length + '">' +
          bins.map((b) =>
            '<div class="bin" data-bin="' + b.id + '" role="button" tabindex="0" aria-label="καλάθι ' + b.label + '" style="--bc:' + b.color + '">' +
              '<div class="bin__label">' + (b.emoji || '') + ' ' + b.label + '</div>' +
              '<div class="bin__drop" data-drop="' + b.id + '"></div>' +
              '<div class="bin__count" data-count="' + b.id + '">0</div>' +
            '</div>').join('') +
        '</div>' +
      '</div>';

    const tray = $('#tray', s.body);
    const msg = $('#sortMsg', s.body);
    const binEls = bins.map((b) => ({ id: b.id, label: b.label, el: $('.bin[data-bin="' + b.id + '"]', s.body) }));

    /* ---- χρώμα/κατάσταση καλαθιών ---- */
    function clearHot() {
      binEls.forEach((b) => { if (b.el) b.el.classList.remove('hot'); });
    }
    function flashWrong(binEl) {
      if (!binEl) return;
      binEl.classList.remove('hot');
      binEl.classList.add('invalid');
      s.after(480, () => binEl.classList.remove('invalid'));
    }
    /* Το σημείο απελευθέρωσης ελέγχεται πρώτα με τα όρια των καλαθιών (αξιόπιστο
       σε κάθε browser) και μόνο μετά με elementFromPoint ως εφεδρική λύση. */
    function binAtPoint(x, y) {
      for (let k = 0; k < binEls.length; k++) {
        const el = binEls[k].el;
        if (!el || !el.isConnected) continue;
        const r = el.getBoundingClientRect();
        if (r.width && r.height && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return el;
      }
      const node = document.elementFromPoint(x, y);
      const hit = node && node.closest ? node.closest('.bin') : null;
      return hit && s.body.contains(hit) ? hit : null;
    }
    function highlight(x, y) {
      const b = binAtPoint(x, y);
      binEls.forEach((z) => { if (z.el) z.el.classList.toggle('hot', z.el === b); });
    }

    /* ---- επιλογή στοιχείου ---- */
    function clearSelection() {
      selected = null;
      $$('.sitem', s.body).forEach((el) => el.classList.remove('selected'));
    }
    function selectItem(el) {
      if (!el || !el.isConnected || el.dataset.placed === '1') return;
      clearSelection();
      selected = el;
      el.classList.add('selected');
      PK.audio.tap();
    }

    /* ---- τοποθέτηση ---- */
    function tryPlace(el, binEl) {
      if (!el || !binEl || !el.isConnected) return false;
      if (el.dataset.placed === '1') return false;
      const binId = binEl.dataset.bin;
      const bin = bins.find((b) => b.id === binId);
      if (!bin) return false;

      if (el.dataset.bin !== binId) {
        attempts++;
        PK.audio.wrong();
        flashWrong(binEl);
        msg.textContent = 'Αυτό δεν πάει στο «' + bin.label + '». Δοκίμασε άλλο καλάθι!';
        if (attempts % 2 === 0) {
          s.setHint('Κοίταξε το χρώμα/το είδος του στοιχείου και βρες το καλάθι που ταιριάζει.');
        }
        return false;
      }

      el.dataset.placed = '1';
      el.classList.remove('selected');
      if (selected === el) selected = null;

      const drop = $('[data-drop="' + binId + '"]', s.body);
      const counter = $('[data-count="' + binId + '"]', s.body);
      if (drop) {
        const token = document.createElement('span');
        token.className = 'sitem-token';
        token.textContent = el.textContent;
        token.setAttribute('aria-hidden', 'true');
        drop.appendChild(token);
        if (counter) counter.textContent = String(drop.children.length);
      }
      placed++;
      s.setProgress(placed - 1, true);
      PK.audio.pop();
      PK.fx.burstEl(binEl, 16);
      s.setHint('');
      msg.textContent = placed === items.length
        ? 'Τα κατάφερες! 🎉'
        : 'Μπράβο! ' + (items.length - placed) + ' ακόμη.';

      /* Το στοιχείο φεύγει ΑΜΕΣΩΣ από τον δίσκο. Δεν εξαρτόμαστε από timer,
         γιατί ένας timer μπορεί να ακυρωθεί (finish/destroy) και το στοιχείο
         να μείνει «μεγάλο» πάνω στην οθόνη. */
      el.remove();
      clearSelection();

      if (placed === items.length) {
        const stars = attempts <= 1 ? 3 : attempts <= 3 ? 2 : 1;
        s.after(650, () => s.finish({ stars, correct: items.length, total: items.length }));
      }
      return true;
    }

    /* ---- σύρσιμο: όλοι οι δείκτες παρακολουθούνται σε επίπεδο document ----
       Έτσι δεν χάνεται ποτέ το pointerup (π.χ. απελευθέρωση έξω από το
       παράθυρο, απώλεια pointer capture, αλλαγή εστίασης) και δεν μένει
       «φάντασμα» στοιχείου πάνω από τις άλλες οθόνες. */
    function setDragUi(on) {
      document.body.classList.toggle('pk-drag', !!on);
    }
    function removeGhost(d) {
      if (!d || !d.ghost) return;
      if (d.ghost.parentNode) d.ghost.parentNode.removeChild(d.ghost);
      d.ghost = null;
    }
    function restoreSource(d) {
      if (!d || !d.el) return;
      d.el.classList.remove('dragging-src');
      try {
        if (d.el.hasPointerCapture && d.el.hasPointerCapture(d.pointerId)) d.el.releasePointerCapture(d.pointerId);
      } catch (e) { /* αγνοούμε */ }
    }
    function positionGhost(e) {
      const g = drag && drag.ghost;
      if (!g) return;
      const w = g.offsetWidth || 0, h = g.offsetHeight || 0;
      g.style.left = (e.clientX - w / 2) + 'px';
      g.style.top = (e.clientY - h / 2) + 'px';
    }
    function makeGhost(e) {
      const el = drag.el;
      const r = el.getBoundingClientRect();
      const g = el.cloneNode(true);
      g.classList.add('dragging', 'pk-ghost');
      g.classList.remove('selected');
      g.removeAttribute('id');
      g.setAttribute('aria-hidden', 'true');
      g.tabIndex = -1;
      g.style.width = r.width + 'px';
      g.style.height = r.height + 'px';
      document.body.appendChild(g);
      drag.ghost = g;
      el.classList.add('dragging-src');
      positionGhost(e);
    }
    /* cancel=true: απλώς καθάρισε. cancel=false: απελευθέρωση → δοκίμασε καλάθι. */
    function finishDrag(e, cancel) {
      const d = drag;
      if (!d) return;
      drag = null;
      const wasMoved = d.moved;
      removeGhost(d);
      restoreSource(d);
      clearHot();
      setDragUi(false);
      if (wasMoved && !cancel) suppressClickUntil = Date.now() + 350;
      if (wasMoved && !cancel && e) {
        const binEl = binAtPoint(e.clientX, e.clientY);
        if (binEl) tryPlace(d.el, binEl);
      }
    }
    function cancelDrag() { if (drag) finishDrag(null, true); }

    function onPointerMove(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      if (!drag.moved) {
        /* Κατώφλι 12px: μια απλή «ζαβολιά» του δακτύλου/της επιφάνειας αφής
           δεν πρέπει να μετατρέπει το άγγιγμα σε σύρσιμο. */
        if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 12) return;
        drag.moved = true;
        makeGhost(e);
        selectItem(drag.el);
        setDragUi(true);
      }
      /* Δικλείδα: αν το πλήκτρο έχει απελευθερωθεί αλλά το pointerup χάθηκε
         (π.χ. έξω από το παράθυρο), κλείσε αμέσως το σύρσιμο. */
      if (e.pointerType !== 'touch' && e.buttons === 0) { finishDrag(null, true); return; }
      positionGhost(e);
      highlight(e.clientX, e.clientY);
    }
    function onPointerUp(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      finishDrag(e, false);
    }
    function onPointerCancel(e) {
      if (!drag) return;
      if (e && e.pointerId !== drag.pointerId) return;
      finishDrag(null, true);
    }

    s.on(document, 'pointermove', onPointerMove, true);
    s.on(document, 'pointerup', onPointerUp, true);
    s.on(document, 'pointercancel', onPointerCancel, true);
    s.on(document, 'visibilitychange', () => { if (document.hidden) cancelDrag(); });
    s.on(document, 'contextmenu', () => { if (drag) cancelDrag(); }, true);
    s.on(document, 'keydown', (e) => { if (e.key === 'Escape' && drag) cancelDrag(); });
    s.on(window, 'blur', cancelDrag);
    /* Όταν το παιχνίδι κλείσει, καθάρισε οπωσδήποτε το φάντασμα. */
    if (s.onCleanup) s.onCleanup(cancelDrag); else s._cleanups.push(cancelDrag);

    function bindItem(el) {
      el.addEventListener('pointerdown', (e) => {
        if (el.dataset.placed === '1') return;
        if (!e.isPrimary) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        /* Ένα νέο «πρωτεύον» πάτημα σημαίνει ότι το προηγούμενο σύρσιμο έχει
           τελειώσει· αν κάτι είχε μείνει ανοιχτό, κλείσε το πρώτα. */
        if (drag) finishDrag(null, true);
        drag = { el, pointerId: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, ghost: null };
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* προαιρετικό */ }
      });
      el.addEventListener('click', (e) => {
        if (Date.now() < suppressClickUntil) { e.preventDefault(); e.stopPropagation(); return; }
        if (!el.isConnected || el.dataset.placed === '1') return;
        selectItem(el);
      });
    }

    items.forEach((it) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'sitem';
      el.dataset.idx = String(it.idx);
      el.dataset.bin = it.bin;
      el.setAttribute('aria-label', it.name || 'στοιχείο');
      el.textContent = it.emoji;
      tray.appendChild(el);
      bindItem(el);
    });

    binEls.forEach((binEl) => {
      if (!binEl.el) return;
      binEl.el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); binEl.el.click(); }
      });
      binEl.el.addEventListener('click', () => {
        if (drag || Date.now() < suppressClickUntil) return;
        if (!selected) {
          msg.textContent = 'Πρώτα άγγιξε ένα στοιχείο από πάνω.';
          return;
        }
        tryPlace(selected, binEl.el);
      });
    });

    s.setHint('Ταξινόμησε όλα τα στοιχεία στο σωστό καλάθι.');
  };

  /* =========================================================
     5. PATTERN — συνέχισε το μοτίβο
     ========================================================= */
  PK.ENGINES.pattern = function (s) {
    const rounds = s.def.rounds(s) || [];
    s.setTotal(rounds.length);
    s.body.innerHTML = '<div class="qwrap" id="pWrap"></div>';
    const wrap = $('#pWrap', s.body);
    let i = 0, correct = 0, firstTry = true;

    function render() {
      const r = rounds[i];
      firstTry = true;
      let locked = false;
      s.setHint(r.hint || 'Πες το μοτίβο δυνατά: τι επαναλαμβάνεται;');
      wrap.innerHTML =
        '<div class="qprompt"><span>Ποιο συνεχίζει το μοτίβο;</span>' + sayBtn('Ποιο συνεχίζει το μοτίβο;') + '</div>' +
        '<div class="pattern" id="pStrip">' +
          r.seq.map((e, k) => '<div class="ptile" style="animation-delay:' + (k * 60) + 'ms">' + e + '</div>').join('') +
          '<div class="ptile ptile--q" id="pSlot">?</div>' +
        '</div>' +
        '<div class="qopts" style="--cols:3">' +
          r.options.map((e, k) => '<button class="opt" type="button" data-v="' + e + '">' + e + '</button>').join('') +
        '</div>';

      $$('.opt', wrap).forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (locked || btn.disabled) return;
          const ok = btn.dataset.v === r.answer;
          if (!ok) {
            btn.disabled = true;
            btn.classList.add('is-wrong', 'locked');
            PK.audio.wrong();
            s.setHint('Κοίταξε ξανά: ' + r.rule + '.');
            firstTry = false;
            return;
          }
          locked = true;
          $$('.opt', wrap).forEach((b) => { b.disabled = true; b.classList.add('locked'); if (b !== btn) b.classList.add('is-dim'); });
          const slot = $('#pSlot', wrap);
          slot.className = 'ptile ptile--filled';
          slot.textContent = r.answer;
          PK.audio.correct();
          PK.fx.burstEl(slot, 24);
          s.setProgress(i, firstTry);
          if (firstTry) correct++;
          await s.judge(true, { detail: r.explain || r.rule, autoDelay: 900 });
          i++;
          if (i >= rounds.length) s.finish({ correct, total: rounds.length });
          else render();
        });
      });
      s.say('Ποιο συνεχίζει το μοτίβο;');
    }
    render();
  };

  /* =========================================================
     6. ORDER — βάλε τα γεγονότα σε σειρά
     ========================================================= */
  PK.ENGINES.order = function (s) {
    const rounds = s.def.rounds(s) || [];
    s.setTotal(rounds.length);
    s.body.innerHTML = '<div class="orderwrap" id="oWrap"></div>';
    const wrap = $('#oWrap', s.body);
    let i = 0, correct = 0;

    function render() {
      const r = rounds[i];
      let placed = new Array(r.items.length).fill(null), attempts = 0, busy = false;
      s.setHint(r.hint || 'Σκέψου τι γίνεται πρώτο, μετά, στο τέλος.');

      function draw() {
        wrap.innerHTML =
          '<div class="qprompt"><span>' + r.prompt + '</span>' + sayBtn(strip(r.prompt)) + '</div>' +
          '<div class="oslots" id="oSlots">' +
            r.items.map((_, k) => {
              const it = placed[k];
              return '<div class="oslot ' + (it ? 'filled' : '') + '" data-slot="' + k + '" role="button" tabindex="0" aria-label="θέση ' + (k + 1) + '">' +
                '<span class="oslot__n">' + (k + 1) + '</span>' +
                (it ? '<span style="font-size:30px">' + it.emoji + '</span><span class="oslot__label">' + it.label + '</span>'
                    : '<span style="font-size:12px;font-weight:800">άγγιξε</span>') +
              '</div>';
            }).join('') +
          '</div>' +
          '<div class="otray" id="oTray">' +
            r.items.map((it, k) =>
              '<button class="ocard ' + (placed.includes(it) ? 'used' : '') + '" type="button" data-k="' + k + '">' +
                '<span class="oc-emoji">' + it.emoji + '</span><span class="oc-label">' + it.label + '</span>' +
              '</button>').join('') +
          '</div>' +
          '<div style="display:flex;justify-content:center;gap:10px">' +
            '<button class="btn btn--mint" id="oCheck" ' + (placed.every(Boolean) ? '' : 'disabled style="opacity:.5"') + '>Έτοιμο! ✓</button>' +
          '</div>';

        $$('.ocard', wrap).forEach((btn) => {
          btn.addEventListener('click', () => {
            if (busy || placed.every(Boolean)) return;
            const it = r.items[parseInt(btn.dataset.k, 10)];
            if (placed.includes(it)) return;
            placed[placed.indexOf(null)] = it;
            PK.audio.tap();
            PK.say(it.label);
            draw();
          });
        });
        $$('.oslot', wrap).forEach((slot) => {
          slot.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); slot.click(); }
          });
          slot.addEventListener('click', () => {
            if (busy) return;
            const k = parseInt(slot.dataset.slot, 10);
            if (placed[k]) {
              placed[k] = null;
              PK.audio.tap();
              draw();
            }
          });
        });
        const check = $('#oCheck', wrap);
        if (check) check.addEventListener('click', checkOrder);
      }

      async function checkOrder() {
        if (busy) return;
        if (!placed.every(Boolean)) return;
        busy = true;
        attempts++;
        const flags = placed.map((it, k) => it.label === r.items[k].label);
        const allOk = flags.every(Boolean);
        $$('.oslot', wrap).forEach((sl, k) => {
          sl.classList.add(flags[k] ? 'ok' : 'bad');
        });
        if (allOk) {
          PK.audio.correct();
          PK.fx.burstCenter(30);
          const stars = attempts === 1 ? 3 : attempts === 2 ? 2 : 1;
          s.setProgress(i, attempts === 1);
          if (attempts === 1) correct++;
          await s.judge(true, { detail: r.explain || 'Η σωστή σειρά είναι: ' + r.items.map((x) => x.label).join(' → '), autoDelay: 1200 });
          i++;
          if (i >= rounds.length) s.finish({ stars, correct, total: rounds.length });
          else render();
        } else {
          PK.audio.wrong();
          if (attempts >= 3) {
            await s.judge(false, { title: 'Η σωστή σειρά', detail: r.items.map((x) => x.emoji + ' ' + x.label).join(' → ') });
            s.setProgress(i, false);
            i++;
            if (i >= rounds.length) s.finish({ correct, total: rounds.length, stars: 1 });
            else render();
          } else {
            await s.judge(false, { title: 'Κοίταξε τα κόκκινα', detail: 'Τα σωστά έμειναν πράσινα. Δοκίμασε ξανά!' });
            placed = placed.map((it, k) => (flags[k] ? it : null));
            busy = false;
            draw();
          }
        }
      }

      draw();
      s.say(r.prompt);
    }
    render();
  };

  /* =========================================================
     7. SIMON — επανάλαβε τη σειρά (οπτική/ακουστική μνήμη)
     ========================================================= */
  PK.ENGINES.simon = function (s) {
    const cfg = s.def.simon || {};
    const totalRounds = cfg.rounds || 5;
    const startLen = cfg.start || 2;
    const mode = cfg.mode || 'pads';
    const pads = cfg.pads || [
      { emoji: '🐸', color: 0 }, { emoji: '🦊', color: 1 }, { emoji: '🐬', color: 2 }, { emoji: '🦜', color: 3 }
    ];
    let round = 0, seq = [], input = [], playing = false, completed = 0, replayUsed = false, alive = true;
    s.on(window, 'beforeunload', () => { alive = false; });

    s.setTotal(totalRounds);
    s.body.innerHTML = mode === 'digits'
      ? '<div class="simonwrap">' +
          '<div class="seqdots" id="seqDots"></div>' +
          '<div class="digitdisplay" id="digitDisplay">—</div>' +
          '<div class="keypad" id="keypad">' +
            [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => '<button class="key" type="button" data-key="' + n + '">' + n + '</button>').join('') +
          '</div>' +
          '<p class="simonstatus" id="simonStatus">Δες τη σειρά και πάτησε τα ίδια νούμερα.</p>' +
        '</div>'
      : '<div class="simonwrap">' +
          '<div class="seqdots" id="seqDots"></div>' +
          '<div class="pads" id="pads">' +
            pads.map((p, i) => '<button class="pad pad--' + (p.color != null ? p.color : i) + '" type="button" data-pad="' + i + '" aria-label="πλήκτρο ' + (i + 1) + '">' + p.emoji + '</button>').join('') +
          '</div>' +
          '<p class="simonstatus" id="simonStatus">Δες τη σειρά και επανάλαβέ την.</p>' +
        '</div>';

    const status = $('#simonStatus', s.body);
    const dots = $('#seqDots', s.body);

    function paintDots() {
      dots.innerHTML = seq.map((_, k) => '<span class="' + (k < input.length ? 'on' : '') + '"></span>').join('');
    }

    async function playSequence() {
      playing = true;
      input = [];
      paintDots();
      setMsg('Δες προσεκτικά…');
      await wait(s, 500);
      for (let k = 0; k < seq.length; k++) {
        if (!s._alive) return;
        if (mode === 'digits') {
          const disp = $('#digitDisplay', s.body);
          disp.textContent = String(seq[k] + 1);
          PK.audio.seq(seq[k] % 4);
          await wait(s, 560);
          disp.textContent = '—';
          await wait(s, 180);
        } else {
          const pad = $('.pad[data-pad="' + seq[k] + '"]', s.body);
          pad.classList.add('lit');
          PK.audio.seq(seq[k] % 4);
          await wait(s, 380);
          pad.classList.remove('lit');
          await wait(s, 160);
        }
      }
      playing = false;
      setMsg('Η σειρά σου! <b>' + seq.length + '</b> βήματα');
    }

    function setMsg(html) { status.innerHTML = html; }

    function press(i) {
      if (playing || !seq.length || input.length >= seq.length) return;
      const expect = seq[input.length];
      input.push(i);
      paintDots();
      PK.audio.seq(i % 4);
      if (mode === 'pads') {
        const pad = $('.pad[data-pad="' + i + '"]', s.body);
        pad.classList.add('lit');
        s.after(180, () => pad.classList.remove('lit'));
      }
      if (i !== expect) { wrong(); return; }
      if (input.length === seq.length) success();
    }

    function success() {
      /* Κλείδωσε την είσοδο μέχρι να ξεκινήσει ο επόμενος γύρος, ώστε ένα
         διπλό άγγιγμα να μην καλέσει ξανά το wrong()/success(). */
      playing = true;
      completed++;
      s.setProgress(round, true);
      PK.audio.correct();
      PK.fx.burstCenter(26);
      setMsg('Μπράβο! 🎉');
      round++;
      if (round >= totalRounds) {
        const stars = completed >= totalRounds ? 3 : completed >= totalRounds - 2 ? 2 : 1;
        s.after(700, () => s.finish({ stars, correct: completed, total: totalRounds }));
        return;
      }
      replayUsed = false;
      s.after(900, startRound);
    }

    async function wrong() {
      /* Μην επιτρέψεις νέο άγγιγμα όσο τρέχει η επανάληψη/η ανατροφοδότηση. */
      playing = true;
      PK.audio.wrong();
      if (!replayUsed) {
        replayUsed = true;
        setMsg('Σχεδόν! Δες τη σειρά μία ακόμη φορά.');
        await wait(s, 700);
        if (!seq.length) return;
        await playSequence();
        input = [];
        paintDots();
      } else {
        s.setProgress(round, false);
        const stars = completed >= totalRounds ? 3 : completed >= totalRounds - 2 ? 2 : 1;
        await s.judge(false, { title: 'Η σειρά ήταν:', detail: seq.map((n) => (mode === 'digits' ? n + 1 : pads[n].emoji)).join(' → ') });
        s.finish({ stars: Math.max(1, stars - 1), correct: completed, total: totalRounds });
      }
    }

    async function startRound() {
      if (round >= totalRounds) return;
      playing = true;
      seq = Array.from({ length: startLen + round }, () => randInt(0, mode === 'digits' ? 8 : pads.length - 1));
      s.setProgress(round);
      setMsg('Γύρος <b>' + (round + 1) + '</b> από ' + totalRounds);
      await wait(s, 350);
      if (s._alive) playSequence();
    }

    if (mode === 'digits') {
      $$('.key', s.body).forEach((k) => k.addEventListener('click', () => press(parseInt(k.dataset.key, 10) - 1)));
    } else {
      $$('.pad', s.body).forEach((p) => p.addEventListener('click', () => press(parseInt(p.dataset.pad, 10))));
    }

    s.setHint('Μην βιάζεσαι. Πρώτα άκουσε/δες όλη τη σειρά και μετά πάτησε.');
    s.after(400, startRound);
  };

  /* =========================================================
     8. ROTATION — νοητική περιστροφή
     ========================================================= */
  function norm(cells) {
    const minX = Math.min(...cells.map((c) => c[0]));
    const minY = Math.min(...cells.map((c) => c[1]));
    return cells.map(([x, y]) => [x - minX, y - minY]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }
  function rot90(cells) { return norm(cells.map(([x, y]) => [-y, x])); }
  function mirror(cells) { return norm(cells.map(([x, y]) => [-x, y])); }
  const keyOf = (cells) => cells.map((c) => c.join(',')).join(';');

  function randomPolyomino(n) {
    const cells = [[0, 0]];
    const set = new Set(['0,0']);
    let guard = 0;
    while (cells.length < n && guard++ < 200) {
      const [x, y] = cells[randInt(0, cells.length - 1)];
      const dirs = shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]]);
      for (const [dx, dy] of dirs) {
        const k = (x + dx) + ',' + (y + dy);
        if (!set.has(k)) { set.add(k); cells.push([x + dx, y + dy]); break; }
      }
    }
    return norm(cells);
  }

  function isAsymmetric(cells) {
    const m = mirror(cells);
    let r = cells;
    for (let k = 0; k < 4; k++) {
      if (keyOf(r) === keyOf(m)) return false;
      r = rot90(r);
    }
    return true;
  }

  function shapeSVG(cells, angle, mirrored, color) {
    const n = norm(cells);
    const w = Math.max(...n.map((c) => c[0])) + 1;
    const h = Math.max(...n.map((c) => c[1])) + 1;
    const cs = Math.min(78 / Math.max(w, h), 22);
    const ox = 50 - (w * cs) / 2;
    const oy = 50 - (h * cs) / 2;
    const rects = n.map(([x, y]) =>
      '<rect x="' + (ox + x * cs) + '" y="' + (oy + y * cs) + '" width="' + (cs * 0.94) + '" height="' + (cs * 0.94) + '" rx="' + (cs * 0.2) + '"/>'
    ).join('');
    const t = 'rotate(' + angle + ' 50 50)' + (mirrored ? ' translate(100 0) scale(-1 1)' : '');
    return '<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">' +
      '<g fill="' + (color || '#6d28d9') + '" stroke="rgba(255,255,255,.75)" stroke-width="1.4" transform="' + t + '">' + rects + '</g>' +
      '</svg>';
  }

  PK.ENGINES.rotation = function (s) {
    const cfg = s.def.rot || {};
    const count = cfg.count || 8;
    const size = cfg.cells || 5;
    const angles = cfg.angles || [90, 180, 270];
    s.setTotal(count);
    s.body.innerHTML = '<div class="qwrap" id="rWrap"></div>';
    const wrap = $('#rWrap', s.body);
    let i = 0, correct = 0;

    function makeRound() {
      let base = randomPolyomino(size), guard = 0;
      while (!isAsymmetric(base) && guard++ < 60) base = randomPolyomino(size);
      const targetAngle = pick(angles);
      const correctAngle = pick(angles.filter((a) => a !== targetAngle));
      const nOpts = cfg.options || 4;
      const correctIdx = randInt(0, nOpts - 1);
      const opts = [];
      for (let k = 0; k < nOpts; k++) {
        if (k === correctIdx) {
          opts.push({ cells: base, angle: correctAngle, mirrored: false });
        } else {
          opts.push({ cells: base, angle: pick(angles), mirrored: true });
        }
      }
      return { base, targetAngle, correctIdx, opts };
    }

    function render() {
      const r = makeRound();
      s.setHint('Το σχήμα γυρίζει — δεν είναι ο καθρέφτης του. Κοίταξε τις γωνίες.');
      wrap.innerHTML =
        '<div class="qprompt"><span>Ποιο είναι το ίδιο σχήμα, γυρισμένο;</span>' + sayBtn('Ποιο είναι το ίδιο σχήμα, γυρισμένο;') + '</div>' +
        '<div class="rotwrap">' +
          '<div class="rot__target" style="width:clamp(120px,22vw,160px);aspect-ratio:1">' + shapeSVG(r.base, r.targetAngle, false, '#1b1440') + '</div>' +
          '<div class="rot__opts" style="grid-template-columns:repeat(' + r.opts.length + ',1fr)">' +
            r.opts.map((o, k) =>
              '<button class="rotopt" type="button" data-i="' + k + '" aria-label="επιλογή ' + (k + 1) + '" style="aspect-ratio:1">' +
                shapeSVG(o.cells, o.angle, o.mirrored, '#7c3aed') +
              '</button>').join('') +
          '</div>' +
        '</div>';

      $$('.rotopt', wrap).forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (btn.classList.contains('locked')) return;
          $$('.rotopt', wrap).forEach((b) => b.classList.add('locked'));
          const k = parseInt(btn.dataset.i, 10);
          const ok = k === r.correctIdx;
          if (ok) {
            btn.classList.add('is-correct');
            correct++;
            PK.audio.correct();
            PK.fx.burstEl(btn, 22);
          } else {
            btn.classList.add('is-wrong');
            $$('.rotopt', wrap)[r.correctIdx].classList.add('is-correct');
            PK.audio.wrong();
          }
          s.setProgress(i, ok);
          await s.judge(ok, {
            detail: ok ? 'Ίδιο σχήμα, απλώς γυρισμένο!' : 'Το σωστό είναι το ' + (r.correctIdx + 1) + '. Τα άλλα είναι κατοπτρικά (καθρέφτης).'
          });
          i++;
          if (i >= count) s.finish({ correct, total: count });
          else render();
        });
      });
      s.say('Ποιο είναι το ίδιο σχήμα, γυρισμένο;');
    }
    render();
  };

  /* =========================================================
     9. GO / NO-GO — αναστολή παρορμήσεων
     ========================================================= */
  PK.ENGINES.gonogo = function (s) {
    const cfg = s.def.gg || {};
    const trials = cfg.trials || 32;
    const go = cfg.go || { emoji: '🐸', label: 'βάτραχος' };
    const no = cfg.no || { emoji: '🐍', label: 'φίδι' };
    let hits = 0, misses = 0, falseAlarms = 0, cr = 0;
    let current = null, started = false;
    /* Αν το παιδί φύγει στη μέση μιας δοκιμής, η εκκρεμής υπόσχεση κλείνει
       ώστε να μη μείνει αιώνια «κολλημένη» η ροή. */
    s.onCleanup(() => {
      if (!current) return;
      if (current.timer) clearTimeout(current.timer);
      if (current.resolve) current.resolve();
      current = null;
    });

    s.setTotal(trials);
    s.body.innerHTML =
      '<div class="ggwrap">' +
        '<div class="ggrules">' +
          '<div class="ggrule ggrule--go">🐸 Πάτα τον <b>βάτραχο</b>!</div>' +
          '<div class="ggrule ggrule--no">🐍 Μην πατάς το <b>φίδι</b>!</div>' +
        '</div>' +
        '<div class="ggarena" id="ggArena"><div class="ggstim" id="ggStim">👆</div><div class="ggflash" id="ggFlash"></div></div>' +
        '<p class="simonstatus" id="ggMsg">Πάτα ΜΟΝΟ όταν δεις τον βάτραχο. Περίμενε το «Ξεκίνα».</p>' +
        '<button class="btn btn--primary" id="ggStart" type="button">▶️ Ξεκίνα</button>' +
      '</div>';

    const arena = $('#ggArena', s.body);
    const stim = $('#ggStim', s.body);
    const flash = $('#ggFlash', s.body);
    const msg = $('#ggMsg', s.body);

    function blink(kind) {
      flash.className = 'ggflash ' + kind;
      s.after(180, () => { flash.className = 'ggflash'; });
    }

    s.on(arena, 'click', () => {
      const trial = current;
      if (!started || !trial || trial.answered) return;
      trial.answered = true;
      if (trial.timer) clearTimeout(trial.timer);
      if (trial.isTarget) {
        hits++;
        PK.audio.pop();
        blink('ok');
      } else {
        falseAlarms++;
        PK.audio.wrong();
        blink('no');
      }
      if (trial.resolve) trial.resolve();
    });

    async function run() {
      started = true;
      const plan = [];
      for (let t = 0; t < trials; t++) plan.push(Math.random() < 0.68);
      for (let t = 0; t < trials; t++) {
        if (!s._alive) return;
        const isTarget = plan[t];
        s.setProgress(t);
        const trial = { isTarget, answered: false, resolve: null, timer: null };
        current = trial;
        stim.textContent = isTarget ? go.emoji : no.emoji;
        stim.style.animation = 'none';
        void stim.offsetWidth;
        stim.style.animation = '';
        msg.innerHTML = 'Δοκιμή <b>' + (t + 1) + '</b> / ' + trials;
        const win = 900 - (380 * (t / trials));
        await new Promise((resolve) => {
          trial.resolve = resolve;
          trial.timer = s.after(win, () => {
            if (trial.answered) return;
            trial.answered = true;
            if (isTarget) misses++; else cr++;
            resolve();
          });
        });
        if (!s._alive) return;
        stim.textContent = '';
        await wait(s, 260);
      }
      const acc = (hits + cr) / trials;
      const stars = acc >= 0.9 ? 3 : acc >= 0.75 ? 2 : 1;
      s.setHint('');
      s.finish({
        stars,
        correct: Math.round(acc * trials),
        total: trials,
        message: 'Πέτυχες ' + hits + ' από ' + trials + ' φορές και κρατήθηκες ' + cr + ' φορές από το φίδι.',
        extra: { hits, misses, falseAlarms, cr }
      });
    }

    $('#ggStart', s.body).addEventListener('click', (e) => {
      e.currentTarget.remove();
      s.say('Πάτα τον βάτραχο. Μην πατάς το φίδι.');
      run();
    });
    s.setHint('Ο βάτραχος θέλει πάτημα. Το φίδι θέλει υπομονή!');
  };

  /* =========================================================
     10. NUMBER LINE — εκτίμηση θέσης στον άξονα
     ========================================================= */
  PK.ENGINES.numberline = function (s) {
    const rounds = s.def.rounds(s) || [];
    s.setTotal(rounds.length);
    s.body.innerHTML = '<div class="qwrap" id="nlWrap"></div>';
    const wrap = $('#nlWrap', s.body);
    let i = 0, correct = 0, pos = 0.5, locked = false, dragged = false;

    function fmt(v, r) {
      if (r.decimals) return v.toFixed(r.decimals).replace('.', ',');
      return Math.round(v).toLocaleString('el-GR');
    }

    function render() {
      const r = rounds[i];
      pos = r.start != null ? r.start : 0.5;
      locked = false; dragged = false;
      s.setHint(r.hint || 'Σκέψου πού πέφτει η μέση και μετά μοίρασε νοερά σε ίσα κομμάτια.');
      wrap.innerHTML =
        '<div class="qprompt"><span>' + r.prompt + '</span>' + sayBtn(strip(r.prompt)) + '</div>' +
        '<div class="nlwrap">' +
          '<div class="nlvalue" id="nlValue">' + fmt(r.min + pos * (r.max - r.min), r) + '</div>' +
          '<div class="nltrack" id="nlTrack">' +
            '<div class="nlfill" id="nlFill"></div>' +
            '<div class="nltarget" id="nlTarget"></div>' +
            '<div class="nlmarker" id="nlMarker" role="slider" tabindex="0" aria-label="θέση" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"></div>' +
          '</div>' +
          '<div class="nllabels"><span>' + fmt(r.min, r) + '</span><span>' + fmt((r.min + r.max) / 2, r) + '</span><span>' + fmt(r.max, r) + '</span></div>' +
          '<button class="btn btn--primary" id="nlCheck" type="button">Έλεγξε ✓</button>' +
        '</div>';

      const track = $('#nlTrack', wrap);
      const marker = $('#nlMarker', wrap);
      const valueEl = $('#nlValue', wrap);

      const setPos = (p) => {
        pos = Math.max(0, Math.min(1, p));
        marker.style.left = (pos * 100) + '%';
        $('#nlFill', wrap).style.width = (pos * 100) + '%';
        const v = r.min + pos * (r.max - r.min);
        valueEl.textContent = fmt(v, r);
        marker.setAttribute('aria-valuenow', String(Math.round(pos * 100)));
      };

      const fromEvent = (e) => {
        const rect = track.getBoundingClientRect();
        setPos((e.clientX - rect.left) / rect.width);
      };

      let slider = null;
      marker.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        dragged = true;
        const move = (ev) => { if (slider && ev.pointerId === slider.id) fromEvent(ev); };
        const up = (ev) => {
          if (slider && ev.pointerId !== slider.id) return;
          slider = null;
          document.removeEventListener('pointermove', move, true);
          document.removeEventListener('pointerup', up, true);
          document.removeEventListener('pointercancel', up, true);
        };
        slider = { id: e.pointerId };
        try { marker.setPointerCapture(e.pointerId); } catch (err) { /* προαιρετικό */ }
        document.addEventListener('pointermove', move, true);
        document.addEventListener('pointerup', up, true);
        document.addEventListener('pointercancel', up, true);
      });
      track.addEventListener('click', (e) => {
        if (locked) return;
        const rect = track.getBoundingClientRect();
        if (e.clientX >= rect.left && e.clientX <= rect.right) {
          dragged = true;
          setPos((e.clientX - rect.left) / rect.width);
          PK.audio.tap();
        }
      });
      marker.addEventListener('keydown', (e) => {
        const step = e.shiftKey ? 0.05 : 0.01;
        if (e.key === 'ArrowLeft') { setPos(pos - step); e.preventDefault(); dragged = true; }
        if (e.key === 'ArrowRight') { setPos(pos + step); e.preventDefault(); dragged = true; }
      });

      setPos(pos);
      $('#nlCheck', wrap).addEventListener('click', check);
      s.say(r.prompt);
    }

    async function check() {
      if (locked) return;
      locked = true;
      const r = rounds[i];
      const actual = r.min + pos * (r.max - r.min);
      const err = Math.abs(actual - r.value);
      const range = r.max - r.min;
      const tol = r.tolerance != null ? r.tolerance : range * 0.06;
      const ok = err <= tol;
      const targetP = (r.value - r.min) / range;
      const tEl = $('#nlTarget', wrap);
      tEl.style.left = (targetP * 100) + '%';
      tEl.classList.add('show');
      if (ok) {
        correct++;
        PK.audio.correct();
        PK.fx.burstEl($('#nlMarker', wrap), 22);
      } else {
        PK.audio.wrong();
      }
      s.setProgress(i, ok);
      const diff = fmt(err, r);
      await s.judge(ok, {
        detail: 'Το σωστό ήταν ' + fmt(r.value, r) + '. ' + (ok ? 'Πολύ καλή εκτίμηση!' : 'Έπεσες ' + diff + ' μακριά.')
      });
      i++;
      if (i >= rounds.length) s.finish({ correct, total: rounds.length });
      else render();
    }
    render();
  };

  /* =========================================================
     11. PROGRAM — προγραμματισμός ρομπότ σε λαβύρινθο
     ========================================================= */
  const DELTA = [[-1, 0], [0, 1], [1, 0], [0, -1]]; // πάνω, δεξιά, κάτω, αριστερά

  PK.ENGINES.program = function (s) {
    const mazes = s.def.mazes || [];
    s.setTotal(mazes.length);
    s.body.innerHTML = '<div class="qwrap" id="pgWrap"></div>';
    const wrap = $('#pgWrap', s.body);
    let mi = 0, solved = 0;

    function render() {
      const maze = mazes[mi].map((row) => row.split(''));
      const H = maze.length, W = maze[0].length;
      let pos = { r: 0, c: 0 }, dir = 1, program = [], running = false, finished = false;

      for (let r = 0; r < H; r++) {
        for (let c = 0; c < W; c++) {
          if (maze[r][c] === 'S') pos = { r, c };
        }
      }

      wrap.innerHTML =
        '<div class="qprompt"><span>Οδήγησε το ρομπότ στο τέρμα</span>' + sayBtn('Οδήγησε το ρομπότ στο τέρμα.') + '</div>' +
        '<div class="progwrap">' +
          '<div class="mazegrid" id="maze" style="grid-template-columns:repeat(' + W + ',auto)"></div>' +
          '<div class="cmdrow">' +
            '<button class="cmdbtn" data-cmd="F" type="button"><span>↑</span><span>Μπροστά</span></button>' +
            '<button class="cmdbtn" data-cmd="L" type="button"><span>↰</span><span>Αριστερά</span></button>' +
            '<button class="cmdbtn" data-cmd="R" type="button"><span>↱</span><span>Δεξιά</span></button>' +
          '</div>' +
          '<div class="program" id="prog"></div>' +
          '<div class="cmdrow">' +
            '<button class="btn btn--mint btn--sm" id="pgRun" type="button">▶️ Εκτέλεση</button>' +
            '<button class="btn btn--sm" id="pgUndo" type="button" style="background:#eee8ff">↩️ Αναίρεση</button>' +
            '<button class="btn btn--sm" id="pgClear" type="button" style="background:#ffe4ea">🗑️ Καθάρισε</button>' +
          '</div>' +
          '<p class="simonstatus" id="pgMsg">' + mazes[mi].length + '×' + W + ' · Χρησιμοποίησε τις εντολές για να φτάσεις στο 🏁.</p>' +
        '</div>';

      const grid = $('#maze', wrap);
      const progEl = $('#prog', wrap);
      const msg = $('#pgMsg', wrap);

      function draw() {
        grid.innerHTML = '';
        for (let r = 0; r < H; r++) {
          for (let c = 0; c < W; c++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            const ch = maze[r][c];
            if (ch === '#') cell.classList.add('cell--wall');
            if (ch === 'G') cell.classList.add('cell--goal');
            if (r === pos.r && c === pos.c) {
              const rob = document.createElement('div');
              rob.className = 'robot';
              rob.innerHTML = '<span class="robot__arrow" style="transform:rotate(' + (dir * 90) + 'deg)">▲</span>';
              cell.appendChild(rob);
            }
            grid.appendChild(cell);
          }
        }
        progEl.innerHTML = program.map((p, k) =>
          '<span class="pchip" data-k="' + k + '">' + (p === 'F' ? '⬆️' : p === 'L' ? '↰' : '↱') + '<b>' + (k + 1) + '</b></span>'
        ).join('') || '<span style="color:#9b91c4;font-weight:800;font-size:13px;padding:4px">Οι εντολές σου θα εμφανιστούν εδώ…</span>';
      }

      function addCmd(cmd) {
        if (running || finished) return;
        if (program.length >= 16) { msg.textContent = 'Πολλές εντολές! Δοκίμασε πιο σύντομη διαδρομή.'; return; }
        program.push(cmd);
        PK.audio.tap();
        draw();
      }

      $$('.cmdbtn', wrap).forEach((b) => b.addEventListener('click', () => addCmd(b.dataset.cmd)));
      $('#pgUndo', wrap).addEventListener('click', () => { if (!running && program.length) { program.pop(); PK.audio.tap(); draw(); } });
      $('#pgClear', wrap).addEventListener('click', () => { if (!running) { program = []; PK.audio.tap(); draw(); } });

      async function execute() {
        if (running || finished) return;
        if (!program.length) { msg.textContent = 'Πρόσθεσε πρώτα εντολές!'; return; }
        running = true;
        msg.textContent = 'Εκτελώ…';
        const chips = $$('.pchip', progEl);
        for (let k = 0; k < program.length; k++) {
          if (!s._alive) return;
          const cmd = program[k];
          if (chips[k]) chips[k].classList.add('pchip--run');
          await wait(s, 260);
          if (cmd === 'L') dir = (dir + 3) % 4;
          else if (cmd === 'R') dir = (dir + 1) % 4;
          else {
            const [dr, dc] = DELTA[dir];
            const nr = pos.r + dr, nc = pos.c + dc;
            if (nr < 0 || nr >= H || nc < 0 || nc >= W || maze[nr][nc] === '#') {
              PK.audio.bump();
              msg.textContent = 'Αχ! Τοίχος! Δοκίμασε άλλη διαδρομή.';
              draw();
              running = false;
              return;
            }
            pos = { r: nr, c: nc };
          }
          PK.audio.tap();
          draw();
          if (maze[pos.r][pos.c] === 'G') {
            finished = true;
            running = false;
            solved++;
            s.setProgress(mi, true);
            PK.audio.correct();
            PK.fx.burstEl(grid, 30);
            msg.textContent = 'Μπράβο! Το ρομπότ έφτασε στο τέρμα! 🎉';
            await wait(s, 700);
            await s.judge(true, { detail: 'Τα κατάφερες με ' + program.length + ' εντολές!', autoDelay: 900 });
            mi++;
            if (mi >= mazes.length) {
              const stars = solved === mazes.length ? 3 : solved >= mazes.length - 1 ? 2 : 1;
              s.finish({ stars, correct: solved, total: mazes.length });
            } else render();
            return;
          }
        }
        running = false;
        msg.textContent = 'Δεν έφτασες ακόμη. Πρόσθεσε κι άλλες εντολές!';
      }

      $('#pgRun', wrap).addEventListener('click', execute);
      draw();
      s.setHint('Σκέψου πρώτα τη διαδρομή, μετά πρόσθεσε τις εντολές και πάτησε Εκτέλεση.');
      s.say('Οδήγησε το ρομπότ στο τέρμα.');
    }
    render();
  };

  /* =========================================================
     12. SPOT CHANGE — τι άλλαξε; (οπτική μνήμη εργασίας)
     ========================================================= */
  PK.ENGINES.spotchange = function (s) {
    const rounds = s.def.rounds(s) || [];
    s.setTotal(rounds.length);
    s.body.innerHTML = '<div class="qwrap" id="scWrap"></div>';
    const wrap = $('#scWrap', s.body);
    let i = 0, correct = 0;

    async function render() {
      const r = rounds[i];
      const pool = r.pool || ['🍎', '🍌', '🍇', '🍓', '🐸', '🦊', '🚀', '⚽', '🌟', '🎈', '🐬', '🍩'];
      const n = r.n;
      const cols = r.cols || (n <= 4 ? 4 : n <= 6 ? 3 : 4);
      const first = sample(pool, n);
      const changedIdx = randInt(0, n - 1);
      const used = new Set(first);
      const replacement = sample(pool.filter((p) => !used.has(p)), 1)[0] || '❓';

      wrap.innerHTML =
        '<div class="qprompt"><span>Θυμήσου τα σύμβολα…</span>' + sayBtn('Θυμήσου τα σύμβολα.') + '</div>' +
        '<div class="scwrap">' +
          '<div class="scgrid" id="scGrid" style="--cols:' + cols + '">' +
            first.map((e) => '<div class="sccell" role="button" tabindex="0" aria-label="σύμβολο">' + e + '</div>').join('') +
          '</div>' +
          '<p class="sci" id="scMsg">Κοίταξε προσεκτικά!</p>' +
        '</div>';

      const grid = $('#scGrid', wrap);
      const msg = $('#scMsg', wrap);
      s.setHint('Μην προσπαθείς να θυμηθείς όλα μαζί. Πιάσε 3-4 σύμβολα κάθε φορά.');
      s.say('Θυμήσου τα σύμβολα.');

      /* Η φράση ολοκληρώνεται πριν κρυφτούν τα σύμβολα — δεν κόβεται στη μέση. */
      await PK.speechIdle();
      await wait(s, r.showMs || 2600);
      if (!s._alive) return;
      const cells = $$('.sccell', grid);
      cells.forEach((c) => c.classList.add('hidden'));
      msg.textContent = '…';
      await wait(s, 420);
      if (!s._alive) return;
      cells[changedIdx].textContent = replacement;
      cells.forEach((c) => c.classList.remove('hidden'));
      msg.textContent = 'Ποιο σύμβολο άλλαξε; Άγγιξέ το!';
      PK.say('Ποιο σύμβολο άλλαξε;');

      cells.forEach((c, k) => {
        c.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); }
        });
        c.addEventListener('click', async () => {
          if (c.dataset.done) return;
          cells.forEach((x) => x.dataset.done = '1');
          const ok = k === changedIdx;
          if (ok) {
            c.classList.add('ok');
            correct++;
            PK.audio.correct();
            PK.fx.burstEl(c, 22);
          } else {
            c.classList.add('bad');
            cells[changedIdx].classList.add('ok');
            PK.audio.wrong();
          }
          s.setProgress(i, ok);
          await s.judge(ok, {
            detail: ok ? 'Σωστά! Το ' + first[changedIdx] + ' έγινε ' + replacement + '.' : 'Άλλαξε το ' + first[changedIdx] + ' σε ' + replacement + '.'
          });
          i++;
          if (i >= rounds.length) s.finish({ correct, total: rounds.length });
          else render();
        });
      });
    }
    render();
  };

  /* =========================================================
     13. BREATH — καθοδηγούμενη αναπνοή / ηρεμία
     ========================================================= */
  PK.ENGINES.breath = function (s) {
    const cfg = s.def.breath || {};
    const cycles = cfg.cycles || 3;
    const inhale = cfg.inhale || 4000;
    const hold = cfg.hold || 2000;
    const exhale = cfg.exhale || 4000;
    s.setTotal(cycles);
    s.body.innerHTML =
      '<div class="breathwrap">' +
        '<span class="breathcloud breathcloud--1" aria-hidden="true">☁️</span>' +
        '<span class="breathcloud breathcloud--2" aria-hidden="true">☁️</span>' +
        '<span class="breathcloud breathcloud--3" aria-hidden="true">✨</span>' +
        '<div class="breathcircle" id="bCircle" aria-hidden="true"></div>' +
        '<div class="breathphase" id="bPhase">Είμαστε έτοιμοι…</div>' +
        '<div class="breathsub" id="bSub">Κάθισε αναπαυτικά και χαλάρωσε τους ώμους.</div>' +
        '<div class="breathcount" id="bCount">Ανάσα 1 από ' + cycles + '</div>' +
      '</div>';

    const circle = $('#bCircle', s.body);
    const phase = $('#bPhase', s.body);
    const sub = $('#bSub', s.body);
    const counter = $('#bCount', s.body);

    function setPhase(text, subText, cls) {
      phase.textContent = text;
      sub.textContent = subText || '';
      circle.className = 'breathcircle ' + (cls || '');
      circle.textContent = cls === '' ? '🌟' : '';
    }

    async function run() {
      /* Πρώτα ολοκληρώνεται η αρχική οδηγία — δεν κόβεται στη μέση. */
      await PK.say('Κάθισε αναπαυτικά. Θα πάρουμε τρεις ήρεμες ανάσες μαζί.', { rate: 0.78, pitch: 1.06 });
      await wait(s, 700);
      for (let c = 0; c < cycles; c++) {
        if (!s._alive) return;
        s.setProgress(c);
        counter.textContent = 'Ανάσα ' + (c + 1) + ' από ' + cycles;
        setPhase('Πάρε αργά ανάσα…', 'Από τη μύτη. Η κοιλιά φουσκώνει.', 'in');
        PK.say('Πάρε αργά ανάσα', { rate: 0.72, pitch: 1.06 });
        await wait(s, inhale);
        setPhase('Κράτα την ανάσα…', 'Ήσυχα, χωρίς ζόρι.', 'in');
        await wait(s, hold);
        setPhase('Φύσα αργά…', 'Από το στόμα, σαν να σβήνεις κερί.', 'out');
        PK.say('Φύσα αργά', { rate: 0.72, pitch: 1.0 });
        await wait(s, exhale);
        s.setProgress(c, true);
      }
      setPhase('Μπράβο! Ηρέμησες.', 'Πάρε μια ζεστή ανάσα ακόμη.', '');
      /* Περίμενε να ολοκληρωθεί ο έπαινος πριν την οθόνη αποτελεσμάτων. */
      await PK.voice.praise(0, 'Ηρέμησες όμορφα.');
      await wait(s, 500);
      s.finish({ stars: 3, correct: cycles, total: cycles, message: 'Πήρες τρεις ήρεμες ανάσες.' });
    }

    s.setHint('Ακολούθησε τον κύκλο: μεγαλώνει όταν παίρνεις ανάσα, μικραίνει όταν φυσάς.');
    s.after(700, run);
  };

  /* =========================================================
     14. BALANCE — άλγεβρα με ζυγαριά
     ========================================================= */
  PK.ENGINES.balance = function (s) {
    const eqs = s.def.equations || [];
    if (!eqs.length) { s.body.innerHTML = '<p>Δεν υπάρχουν ασκήσεις.</p>'; return; }
    s.setTotal(eqs.length);
    s.body.innerHTML = '<div class="qwrap" id="balWrap"></div>';
    const wrap = $('#balWrap', s.body);
    let idx = 0, mistakes = 0;

    function eqText(a, b, c) {
      let left = (a === 1 ? 'x' : a + 'x');
      if (b > 0) left += ' + ' + b;
      else if (b < 0) left += ' − ' + (-b);
      return left + ' = ' + c;
    }

    function units(n) {
      if (n <= 0) return '<span style="color:#9b91c4;font-weight:800">0</span>';
      return Array.from({ length: n }, () => '<span class="unit"></span>').join('');
    }

    function render() {
      const base = eqs[idx];
      let a = base.a, b = base.b, c = base.c;
      let busy = false, answered = false;
      s.setHint('Κάνε την ίδια πράξη και στις δύο πλευρές. Πρώτα φύγε από τον σταθερό αριθμό, μετά μοίρασε.');

      function panLeft() {
        let h = '';
        for (let i = 0; i < a; i++) h += '<span class="xbox">x</span>';
        if (b > 0) for (let i = 0; i < b; i++) h += '<span class="unit"></span>';
        if (b < 0) h += '<span class="xbox" style="background:#fee2e2;color:#b91c1c;font-size:13px">−' + (-b) + '</span>';
        return h || '<span style="color:#9b91c4;font-weight:800">0</span>';
      }

      function wobble() {
        $$('.balancepan', wrap).forEach((p) => {
          p.classList.remove('wobble');
          void p.offsetWidth;
          p.classList.add('wobble');
        });
      }

      function draw() {
        const isolated = a === 1 && b === 0;
        wrap.innerHTML =
          '<div class="qprompt"><span>Ισορρόπησε τη ζυγαριά</span>' + sayBtn('Ισορρόπησε τη ζυγαριά. Κάνε την ίδια πράξη και στις δύο πλευρές.') + '</div>' +
          '<div class="balancewrap">' +
            '<div class="balanceeq">' + eqText(a, b, c) + '</div>' +
            '<div class="balancescene">' +
              '<div class="balancepan"><div class="panitems">' + panLeft() + '</div></div>' +
              '<div class="eqsign">=</div>' +
              '<div class="balancepan"><div class="panitems">' + units(c) + '</div></div>' +
            '</div>' +
            '<div class="balancebtns">' +
              (b !== 0 ? '<button class="balancebtn" id="balSub">' + (b > 0 ? '− ' + b : '+ ' + (-b)) + ' και από τα δύο μέρη</button>' : '') +
              (a > 1 ? '<button class="balancebtn" id="balDiv" ' + (b !== 0 ? 'disabled' : '') + '>÷ ' + a + ' και στα δύο μέρη</button>' : '') +
            '</div>' +
            (b !== 0 && a > 1 ? '<p class="simonstatus">Πρώτα αφαίρεσε το ' + b + ' για να μείνει μόνο το x.</p>' : '') +
            '<div id="balAsk"></div>' +
          '</div>';

        const subBtn = $('#balSub', wrap);
        if (subBtn) subBtn.addEventListener('click', () => {
          if (busy) return;
          if (b > 0) { c -= b; b = 0; } else { c += -b; b = 0; }
          audio.tap();
          wobble();
          draw();
        });
        const divBtn = $('#balDiv', wrap);
        if (divBtn) divBtn.addEventListener('click', () => {
          if (busy || b !== 0 || a <= 1) return;
          if (c % a !== 0) { audio.wrong(); return; }
          c = c / a; a = 1;
          audio.pop();
          wobble();
          draw();
        });

        if (a === 1 && b === 0 && !answered) askX();
      }

      function askX() {
        const ask = $('#balAsk', wrap);
        if (!ask) return;
        const vals = new Set([c]);
        while (vals.size < 3) vals.add(Math.max(1, c + pick([-2, -1, 1, 2])));
        const opts = shuffle(Array.from(vals));
        ask.innerHTML = '<p class="balanceeq" style="font-size:22px">Πόσο είναι το x;</p>' +
          '<div class="balanceopts">' +
            opts.map((v) => '<button class="opt" type="button" data-x="' + v + '" style="min-height:70px;font-size:26px">' + v + '</button>').join('') +
          '</div>';
        $$('[data-x]', ask).forEach((btn) => {
          btn.addEventListener('click', async () => {
            if (busy || answered) return;
            const v = parseInt(btn.dataset.x, 10);
            answered = true;
            busy = true;
            const correct = v === c;
            $$('[data-x]', ask).forEach((b2) => {
              b2.classList.add('locked');
              if (parseInt(b2.dataset.x, 10) === c) b2.classList.add('is-correct');
              else if (b2 === btn && !correct) b2.classList.add('is-wrong');
              else b2.classList.add('is-dim');
            });
            if (correct) {
              s.setProgress(idx, mistakes === 0);
              audio.correct();
              fx.burstEl(btn, 24);
            } else {
              mistakes++;
              s.setProgress(idx, false);
              audio.wrong();
            }
            const check = base.a + ' × ' + c + (base.b >= 0 ? ' + ' + base.b : ' − ' + (-base.b)) + ' = ' + base.c;
            await s.judge(correct, {
              detail: 'x = ' + c + '. Έλεγχος: ' + check + '.'
            });
            idx++;
            if (idx >= eqs.length) {
              const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
              s.finish({ stars, correct: eqs.length, total: eqs.length });
            } else render();
          });
        });
      }

      draw();
      s.say('Ισορρόπησε τη ζυγαριά. Κάνε την ίδια πράξη και στις δύο πλευρές.');
    }
    render();
  };

  /* =========================================================
     15. HANOI — Πύργος του Ανόι (σχεδιασμός)
     ========================================================= */
  PK.ENGINES.hanoi = function (s) {
    const boards = s.def.hanoi || [3, 4];
    const COLORS = ['', '#ff5d73', '#ffc93c', '#20c4b0', '#3a86ff', '#8338ec'];
    s.setTotal(boards.length);
    s.body.innerHTML = '<div class="qwrap" id="hWrap"></div>';
    const wrap = $('#hWrap', s.body);
    let bi = 0, totalMoves = 0, totalOptimal = 0, finished = false;

    function render() {
      const n = boards[bi];
      const pegs = [[], [], []];
      for (let d = n; d >= 1; d--) pegs[0].push(d);
      const optimal = Math.pow(2, n) - 1;
      let sel = -1, moves = 0, done = false;

      s.setHint('Μετέφερε ένα δισκάκι κάθε φορά. Ποτέ μεγαλύτερο πάνω σε μικρότερο. Σκέψου τη σειρά των κινήσεων πριν πατήσεις.');

      function draw() {
        wrap.innerHTML =
          '<div class="qprompt"><span>Μετέφερε όλα τα δισκάκια στον 3ο πύργο</span>' + sayBtn('Μετέφερε όλα τα δισκάκια στον τρίτο πύργο.') + '</div>' +
          '<div class="hanoistats">' +
            '<span class="chip">Κινήσεις <b>' + moves + '</b></span>' +
            '<span class="chip">Καλύτερο δυνατό <b>' + optimal + '</b></span>' +
            '<span class="chip">Πίνακας <b>' + (bi + 1) + '/' + boards.length + '</b></span>' +
          '</div>' +
          '<div class="hanoi" id="hanoi">' +
            pegs.map((p, i) =>
              '<div class="tower ' + (sel === i ? 'sel' : '') + '" data-tower="' + i + '" role="button" tabindex="0" aria-label="πύργος ' + (i + 1) + '">' +
                p.map((d) => '<span class="disk" style="width:' + (34 + (d / n) * 54) + '%;background:' + COLORS[d % COLORS.length] + '"></span>').join('') +
                '<span class="towerlabel">' + (i === 0 ? 'Αφετηρία' : i === 2 ? 'Στόχος' : 'Βοηθητικός') + '</span>' +
              '</div>').join('') +
          '</div>' +
          '<p class="simonstatus" id="hMsg">' + (sel === -1 ? 'Άγγιξε έναν πύργο για να πάρεις το πάνω δισκάκι.' : 'Διάλεξε πού θα βάλεις το δισκάκι.') + '</p>' +
          '<button class="btn btn--sm" id="hReset" type="button" style="align-self:center;background:#eee8ff">↺ Ξεκίνα ξανά</button>';

        $$('.tower', wrap).forEach((t) => {
          const i = parseInt(t.dataset.tower, 10);
          t.addEventListener('click', () => tap(i));
          t.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i); }
          });
        });
        const reset = $('#hReset', wrap);
        if (reset) reset.addEventListener('click', () => {
          if (done) return;
          pegs[0].length = 0; pegs[1].length = 0; pegs[2].length = 0;
          for (let d = n; d >= 1; d--) pegs[0].push(d);
          sel = -1; moves = 0;
          audio.tap();
          draw();
        });
      }

      async function tap(i) {
        if (done || finished) return;
        if (sel === -1) {
          if (pegs[i].length) { sel = i; audio.tap(); draw(); }
          return;
        }
        if (sel === i) { sel = -1; audio.tap(); draw(); return; }
        const moving = pegs[sel][pegs[sel].length - 1];
        const destTop = pegs[i][pegs[i].length - 1];
        if (!destTop || moving < destTop) {
          pegs[i].push(pegs[sel].pop());
          moves++;
          sel = -1;
          audio.pop();
          draw();
          if (pegs[2].length === n) {
            done = true;
            totalMoves += moves;
            totalOptimal += optimal;
            s.setProgress(bi, true);
            audio.correct();
            fx.burstEl($('.hanoi', wrap), 30);
            await s.judge(true, {
              detail: 'Τα κατάφερες σε ' + moves + ' κινήσεις! Το καλύτερο δυνατό είναι ' + optimal + '.',
              autoDelay: 1200
            });
            bi++;
            if (bi >= boards.length) {
              finished = true;
              const stars = totalMoves <= totalOptimal + 2 ? 3 : totalMoves <= totalOptimal * 1.7 ? 2 : 1;
              s.finish({ stars, correct: boards.length, total: boards.length });
            } else render();
          }
        } else {
          audio.bump();
          const tower = $('.tower[data-tower="' + i + '"]', wrap);
          if (tower) {
            tower.classList.add('invalid');
            s.after(420, () => tower.classList.remove('invalid'));
          }
          const msg = $('#hMsg', wrap);
          if (msg) msg.textContent = 'Δεν γίνεται: μεγαλύτερο δισκάκι πάνω σε μικρότερο!';
          PK.say('Δεν πειράζει. Δοκίμασε άλλον πύργο.');
        }
      }

      draw();
      s.say('Μετέφερε όλα τα δισκάκια στον τρίτο πύργο. Ένα κάθε φορά.');
    }
    render();
  };

  /* =========================================================
     16. PUZZLE — παζλ με 4–8 κομμάτια
     ========================================================= */
  function puzzleScene(kind) {
    const scenes = {
      person: '<rect width="200" height="200" fill="#E8F7FF"/>' +
        '<circle cx="168" cy="36" r="18" fill="#FFD166"/>' +
        '<rect x="0" y="160" width="200" height="40" fill="#9BE37C"/>' +
        '<rect x="86" y="106" width="30" height="62" rx="12" fill="#3A86FF"/>' +
        '<rect x="64" y="160" width="16" height="34" rx="7" fill="#2B2D42"/>' +
        '<rect x="122" y="160" width="16" height="34" rx="7" fill="#2B2D42"/>' +
        '<rect x="86" y="116" width="8" height="44" rx="4" fill="#2563EB"/>' +
        '<circle cx="101" cy="80" r="30" fill="#FFC9A3"/>' +
        '<path d="M71 76 C74 48 128 48 131 76 C120 62 82 62 71 76 Z" fill="#5A3A22"/>' +
        '<circle cx="91" cy="81" r="3.4" fill="#2B2D42"/><circle cx="111" cy="81" r="3.4" fill="#2B2D42"/>' +
        '<path d="M93 92 Q101 99 109 92" fill="none" stroke="#B23A48" stroke-width="3" stroke-linecap="round"/>',
      car: '<rect width="200" height="200" fill="#E8F4FF"/>' +
        '<rect x="0" y="150" width="200" height="50" fill="#C9E4FF"/>' +
        '<rect x="28" y="92" width="144" height="56" rx="14" fill="#FF5D73"/>' +
        '<path d="M60 92 L82 56 L136 56 L158 92 Z" fill="#FF8FA3"/>' +
        '<rect x="74" y="63" width="30" height="22" rx="5" fill="#BFE6FF"/>' +
        '<rect x="112" y="63" width="22" height="22" rx="5" fill="#BFE6FF"/>' +
        '<circle cx="66" cy="150" r="19" fill="#2B2D42"/><circle cx="66" cy="150" r="8" fill="#ADB5BD"/>' +
        '<circle cx="140" cy="150" r="19" fill="#2B2D42"/><circle cx="140" cy="150" r="8" fill="#ADB5BD"/>' +
        '<circle cx="174" cy="34" r="16" fill="#FFD166"/>',
      ship: '<rect width="200" height="200" fill="#DDF4FF"/>' +
        '<circle cx="38" cy="34" r="16" fill="#FFD166"/>' +
        '<rect x="0" y="132" width="200" height="68" fill="#3A86FF"/>' +
        '<path d="M30 132 L170 132 L150 166 L50 166 Z" fill="#FF5D73"/>' +
        '<rect x="96" y="48" width="8" height="86" fill="#8A5A2B"/>' +
        '<path d="M104 54 L152 118 L104 118 Z" fill="#FFFFFF"/>' +
        '<path d="M94 66 L58 118 L94 118 Z" fill="#FFC93C"/>' +
        '<path d="M0 176 Q25 166 50 176 T100 176 T150 176 T200 176 L200 200 L0 200 Z" fill="#2563EB"/>',
      rocket: '<rect width="200" height="200" fill="#1B1440"/>' +
        '<circle cx="34" cy="34" r="3" fill="#fff"/><circle cx="166" cy="50" r="4" fill="#FFD166"/><circle cx="150" cy="26" r="2.5" fill="#fff"/>' +
        '<path d="M100 28 C130 55 140 100 132 150 L68 150 C60 100 70 55 100 28 Z" fill="#F1F5F9"/>' +
        '<circle cx="100" cy="88" r="20" fill="#38BDF8" stroke="#0EA5E9" stroke-width="5"/>' +
        '<path d="M68 128 L40 160 L68 156 Z" fill="#FF5D73"/><path d="M132 128 L160 160 L132 156 Z" fill="#FF5D73"/>' +
        '<path d="M82 150 Q100 190 118 150 Z" fill="#FFC93C"/>' +
        '<path d="M90 150 Q100 176 110 150 Z" fill="#FF6B35"/>',
      house: '<rect width="200" height="200" fill="#DFF3FF"/>' +
        '<circle cx="164" cy="36" r="17" fill="#FFD166"/>' +
        '<rect x="0" y="150" width="200" height="50" fill="#9BE37C"/>' +
        '<rect x="46" y="90" width="108" height="70" fill="#FFF1D6"/>' +
        '<path d="M36 92 L100 40 L164 92 Z" fill="#FF5D73"/>' +
        '<rect x="88" y="120" width="24" height="40" rx="4" fill="#8A5A2B"/>' +
        '<rect x="58" y="104" width="20" height="20" rx="3" fill="#BFE6FF"/><rect x="122" y="104" width="20" height="20" rx="3" fill="#BFE6FF"/>' +
        '<rect x="152" y="140" width="10" height="22" fill="#8A5A2B"/><circle cx="157" cy="132" r="19" fill="#4ADE80"/>',
      fish: '<rect width="200" height="200" fill="#CFF4FF"/>' +
        '<path d="M0 170 Q30 156 60 170 T120 170 T200 168 L200 200 L0 200 Z" fill="#38BDF8" opacity=".5"/>' +
        '<path d="M52 100 C80 66 132 66 156 100 C132 134 80 134 52 100 Z" fill="#FF8C42"/>' +
        '<path d="M156 100 L184 78 L184 122 Z" fill="#FF5D73"/>' +
        '<circle cx="76" cy="94" r="5" fill="#1B1440"/>' +
        '<path d="M84 112 Q100 122 116 112" fill="none" stroke="#B23A48" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="40" cy="46" r="7" fill="#fff" opacity=".8"/><circle cx="60" cy="30" r="5" fill="#fff" opacity=".8"/><circle cx="28" cy="72" r="4" fill="#fff" opacity=".8"/>'
    };
    return scenes[kind] || scenes.car;
  }
  function puzzlePiece(kind, col, row, cols, rows) {
    const w = 200 / cols, h = 200 / rows;
    return '<svg viewBox="' + (col * w) + ' ' + (row * h) + ' ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true">' +
      puzzleScene(kind) + '</svg>';
  }

  PK.ENGINES.puzzle = function (s) {
    const cfg = s.def.puzzle || {};
    const pieceChoices = cfg.pieces || [4, 6, 8];
    const kinds = cfg.kinds || ['person', 'car', 'ship'];
    if (!s.puzzlePieces) {
      s.setTotal(1);
      s.setHint('Διάλεξε πόσα κομμάτια θέλεις. Μετά άγγιξε δύο κομμάτια για να τα αλλάξεις.');
      s.body.innerHTML =
        '<div class="chooser">' +
          '<div class="chooser__emoji" aria-hidden="true">🧩</div>' +
          '<p class="qprompt" style="padding-right:0">Πόσα κομμάτια;</p>' +
          '<div class="chooserbtns">' +
            pieceChoices.map((n) => '<button class="chooserbtn" type="button" data-pieces="' + n + '">' + n + ' κομμάτια</button>').join('') +
          '</div>' +
          '<p class="simonstatus">Άγγιξε ένα κουμπί για να ξεκινήσεις.</p>' +
        '</div>';
      $$('[data-pieces]', s.body).forEach((b) => b.addEventListener('click', () => {
        s.puzzlePieces = parseInt(b.dataset.pieces, 10);
        s.body.innerHTML = '';
        PK.ENGINES.puzzle(s);
      }));
      PK.say('Πόσα κομμάτια θέλεις;', { rate: 0.8, pitch: 1.1 });
      return;
    }

    const n = s.puzzlePieces;
    const cols = n === 4 ? 2 : n === 6 ? 3 : 4;
    const rows = n / cols;
    const kind = pick(kinds);
    let order = shuffle(Array.from({ length: n }, (_, i) => i));
    if (order.every((v, i) => v === i)) order = order.reverse();
    let swaps = 0, sel = -1, done = false;

    s.setTotal(1);
    s.setHint('Άγγιξε ένα κομμάτι και μετά το κομμάτι που θέλεις να πάρει τη θέση του.');
    s.body.innerHTML =
      '<div class="puzzlewrap">' +
        '<div class="puzzletop">' +
          '<div class="puzzleref">' + '<svg viewBox="0 0 200 200" width="86" height="86" aria-hidden="true">' + puzzleScene(kind) + '</svg>' + '<span>Δες την εικόνα</span></div>' +
          '<div><p class="simonstatus" style="text-align:left">Άγγιξε δύο κομμάτια για να τα αλλάξεις.<br><b>' + n + ' κομμάτια</b> · <b id="pzMoves">0</b> αλλαγές</p></div>' +
        '</div>' +
        '<div class="puzzleboard" id="pzBoard" style="grid-template-columns:repeat(' + cols + ',1fr)"></div>' +
        '<p class="simonstatus" id="pzMsg">Ξεκίνα με δύο κομμάτια.</p>' +
      '</div>';

    const board = $('#pzBoard', s.body);
    function draw() {
      board.innerHTML = '';
      order.forEach((piece, slot) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pslot' + (sel === slot ? ' sel' : '');
        b.dataset.slot = String(slot);
        b.style.aspectRatio = rows + ' / ' + cols;
        b.setAttribute('aria-label', 'κομμάτι ' + (slot + 1));
        b.innerHTML = puzzlePiece(kind, piece % cols, Math.floor(piece / cols), cols, rows);
        b.addEventListener('click', () => tap(slot));
        board.appendChild(b);
      });
    }
    function tap(slot) {
      if (done) return;
      if (sel === -1) { sel = slot; audio.tap(); draw(); return; }
      if (sel === slot) { sel = -1; audio.tap(); draw(); return; }
      const a = sel;
      sel = -1;
      const t = order[a]; order[a] = order[slot]; order[slot] = t;
      swaps++;
      audio.pop();
      draw();
      const moves = $('#pzMoves', s.body);
      if (moves) moves.textContent = String(swaps);
      if (order.every((v, i) => v === i)) {
        done = true;
        board.classList.add('solved');
        const msg = $('#pzMsg', s.body);
        if (msg) msg.textContent = 'Μπράβο! Η εικόνα ολοκληρώθηκε! 🎉';
        audio.correct();
        fx.burstEl(board, 36);
        const stars = swaps <= n ? 3 : swaps <= n * 2 ? 2 : 1;
        s.setProgress(0, true);
        s.after(900, () => s.finish({ stars, correct: 1, total: 1 }));
      } else {
        const msg = $('#pzMsg', s.body);
        if (msg) msg.textContent = 'Καλή προσπάθεια! Συνέχισε…';
      }
    }
    draw();
    /* Αν το παιχνίδι έχει δική του εισαγωγή, δεν τη λέμε δύο φορές:
       η εισαγωγή ακούγεται πρώτη και μετά συνεχίζει το παιχνίδι. */
    if (!s.def.voiceIntro) s.say('Άγγιξε δύο κομμάτια για να τα αλλάξεις.');
  };

  /* =========================================================
     17. MISSING — τι λείπει;
     ========================================================= */
  PK.ENGINES.missing = function (s) {
    const cfg = s.def.missing || {};
    const rounds = cfg.rounds || 5;
    const n = cfg.n || 3;
    const pool = cfg.pool || ['🍎', '🍌', '🍇', '🍓', '🐶', '🐱', '🐰', '⭐', '🎈', '🚗'];
    s.setTotal(rounds);
    let i = 0, correct = 0;

    function render() {
      const items = sample(pool, n);
      const hideIdx = randInt(0, n - 1);
      const missing = items[hideIdx];
      s.setHint('Κοίταξε καλά τα αντικείμενα πριν εξαφανιστούν.');
      s.body.innerHTML =
        '<div class="qwrap">' +
          '<div class="qprompt"><span>Θυμήσου…</span></div>' +
          '<div class="scgrid" style="--cols:' + n + '">' +
            items.map((e) => '<div class="sccell">' + e + '</div>').join('') +
          '</div>' +
          '<p class="simonstatus">Κοίταξε προσεκτικά!</p>' +
        '</div>';
      /* Η εισαγωγή του παιχνιδιού (αν υπάρχει) λέει ήδη τις οδηγίες. */
      if (!s.def.voiceIntro) PK.say('Θυμήσου τα αντικείμενα.', { rate: 0.8, pitch: 1.1 });
      const reveal = () => {
        if (!s._alive) return;
        const others = pool.filter((e) => items.indexOf(e) === -1);
        const opts = shuffle([missing].concat(sample(others, 2)));
        s.body.innerHTML =
          '<div class="qwrap">' +
            '<div class="qprompt"><span>Τι λείπει;</span><button class="qsay" type="button" data-say="Τι λείπει;" aria-label="Άκουσε">🔊</button></div>' +
            '<div class="scgrid" style="--cols:' + n + '">' +
              items.map((e, k) => k === hideIdx
                ? '<div class="sccell" style="background:#f3ecff;border-style:dashed;font-weight:900;color:#8338ec">?</div>'
                : '<div class="sccell">' + e + '</div>').join('') +
            '</div>' +
            '<div class="qopts" style="--cols:3">' +
              opts.map((e) => '<button class="opt" type="button" data-v="' + e + '" aria-label="επιλογή">' + e + '</button>').join('') +
            '</div>' +
          '</div>';
        PK.say('Τι λείπει;', { rate: 0.8, pitch: 1.1 });
        $$('.opt', s.body).forEach((btn) => {
          btn.addEventListener('click', async () => {
            if (btn.classList.contains('locked')) return;
            const ok = btn.dataset.v === missing;
            $$('.opt', s.body).forEach((b) => {
              b.classList.add('locked');
              if (b.dataset.v === missing) b.classList.add('is-correct');
              else if (b === btn && !ok) b.classList.add('is-wrong');
              else b.classList.add('is-dim');
            });
            s.setProgress(i, ok);
            if (ok) { correct++; audio.correct(); fx.burstEl(btn, 22); }
            else audio.wrong();
            await s.judge(ok, { detail: 'Έλειπε το ' + missing + '.' });
            i++;
            if (i >= rounds) s.finish({ correct, total: rounds });
            else render();
          });
        });
      };
      /* Μην κρύψεις τα αντικείμενα όσο ακόμη ακούγεται η οδηγία: περίμενε
         να τελειώσει η φράση και μετά δείξε το «Τι λείπει;». */
      s.after(cfg.showMs || 2400, () => {
        if (!s._alive) return;
        PK.speechIdle().then(reveal);
      });
    }
    render();
  };
})();
