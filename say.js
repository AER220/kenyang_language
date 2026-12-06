/* ═══════════════════════════════════════════════════════════════════════════
   TAP TO HEAR. audio/manifest.json maps each recorded word, folded the same
   way build_audio_manifest.py folds it, to its file. The page redraws itself
   constantly, so nothing here is attached to a word: one listener on the
   document finds what was tapped, and an observer re-finds the recorded words
   after every redraw. Without the manifest none of this switches on.

   index.html loads this as it is. The chat on Render loads it from nepem.org
   with two settings on the script tag: data-base, where the audio lives, and
   data-scope, the only elements whose words may be marked (Nɛpɛ́m's replies).
   With neither set it behaves as it always did on the main page.

   A second, optional list holds recordings other speakers sent and Ed approved.
   It lives in Supabase's public bucket (data-live overrides where; an empty
   data-live turns it off), is fetched separately, and only ever adds words:
   where both lists have a word, Ed's recording is the one that plays. Ed's
   list never waits for it, and if it cannot be reached nothing else changes.
   Its entries must be bare <24 hex>.wav names, so a bad file in the bucket
   cannot point a tap anywhere else.
   ═══════════════════════════════════════════════════════════════════════════ */
(() => {
  const APOS = /[’‘ʼʻ`´]/g;
  const fold = w => w.normalize("NFC").toLowerCase().replace(APOS, "'")
                     .replace(/\s+/g, " ").trim().replace(/[?.!,;:]+$/, "").trim();
  /* a Kenyang word: letters, their tone marks (category M, which \w misses),
     apostrophes, and hyphens inside it as in ekeré-ékáti */
  const WORD = /[\p{L}\p{M}'’‘ʼʻ]+(?:-[\p{L}\p{M}'’‘ʼʻ]+)*/gu;
  /* places a tap must not speak: typing, and the crossword squares and keys */
  const SKIP = "script,style,noscript,textarea,input,select,[contenteditable],.xgrid,.xkeys,[data-nosay]";
  const me = document.currentScript;
  const BASE = (me && me.dataset.base) || "audio/";
  const SCOPE = (me && me.dataset.scope) || null;
  const LIVE = me && me.dataset.live !== undefined ? me.dataset.live
    : "https://xkrjlihldrrwyeglszyg.supabase.co/storage/v1/object/public/recordings/";
  const LIVE_FILE = /^[0-9a-f]{24}\.wav$/;

  /* manifest is the two lists merged; mine and theirs are each as fetched */
  let manifest = null, mine = null, theirs = null;
  let longest = 1, on = true, hits = [], queued = false;
  const player = new Audio();
  player.preload = "none";
  const btn = document.getElementById("sound");
  /* the line under the builder that says what the underlines are, or that
     sound is off and that this is why there are none */
  const hint = document.getElementById("sayhint");
  const coarse = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  const canHighlight = !!(window.CSS && CSS.highlights && window.Highlight);
  /* without the highlight API the underlines are drawn in a layer of their own,
     laid over the page and taking no taps, so the page's text is still never
     wrapped. It hangs off <html>, outside the body the observer watches, above
     the page's text (z-index 1) and below the floating buttons (55 and up). */
  let marks = null, drawQueued = false;

  try { on = localStorage.getItem("nepem.sound") !== "off"; } catch (e) {}

  /* the key for a run of words, or for the same run with outer quotes taken off */
  const lookup = raw => {
    const k = fold(raw);
    if (manifest[k]) return k;
    const bare = k.replace(/^'+|'+$/g, "");
    return manifest[bare] ? bare : null;
  };

  /* every recorded word or phrase in one text node, longest match first */
  const scanText = node => {
    const t = node.nodeValue, toks = [];
    for (const m of t.matchAll(WORD)) toks.push([m.index, m.index + m[0].length]);
    const out = [];
    for (let i = 0; i < toks.length; i++) {
      for (let n = Math.min(longest, toks.length - i); n >= 1; n--) {
        const j = i + n - 1;
        let joined = true;            /* a phrase only spans plain spaces */
        for (let x = i; x < j; x++)
          if (/\S/.test(t.slice(toks[x][1], toks[x + 1][0]))) { joined = false; break; }
        if (!joined) continue;
        const key = lookup(t.slice(toks[i][0], toks[j][1]));
        if (key) { out.push([toks[i][0], toks[j][1], key]); i = j; break; }
      }
    }
    return out;
  };

  const draw = () => {
    drawQueued = false;
    if (canHighlight) return;
    if (!marks) {
      marks = document.createElement("div");
      marks.setAttribute("aria-hidden", "true");
      marks.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;"
        + "pointer-events:none;z-index:2";
      document.documentElement.appendChild(marks);
    }
    marks.textContent = "";
    for (const h of hits) {
      if (!h.range.startContainer.isConnected) continue;
      for (const r of h.range.getClientRects()) {
        if (!r.width) continue;
        const u = document.createElement("div");
        u.style.cssText = `position:absolute;left:${r.left + scrollX}px;`
          + `top:${r.bottom + scrollY + 1}px;width:${r.width}px;`
          + `border-bottom:${coarse ? 3 : 2}px dotted var(--sound, #9A5D1D)`;
        marks.appendChild(u);
      }
    }
  };
  const redraw = () => {
    if (!canHighlight && !drawQueued) { drawQueued = true; requestAnimationFrame(draw); }
  };

  const clear = () => {
    hits = [];
    if (canHighlight) CSS.highlights.delete("nepem-say");
    else if (marks) marks.textContent = "";
  };

  const scan = () => {
    queued = false;
    clear();
    laterTip();
    if (!manifest || !on) { hearLines(); return; }
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: n => !n.nodeValue.trim() || n.parentElement.closest(SKIP)
          || (SCOPE && !n.parentElement.closest(SCOPE))
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    for (let n; (n = walk.nextNode());) {
      for (const [a, b, key] of scanText(n)) {
        const r = document.createRange();
        r.setStart(n, a); r.setEnd(n, b);
        hits.push({range: r, key});
      }
    }
    if (canHighlight && hits.length)
      CSS.highlights.set("nepem-say", new Highlight(...hits.map(h => h.range)));
    else draw();
    hearLines();
  };

  /* THE CHAT'S "Tap ... to hear it" LINE. The server writes it because it knows a
     recording exists; only this page knows whether the player and the recordings
     arrived. So the line is hidden by the chat's CSS, and shown (class "heard") only
     when every word it names (data-words) is underlined in that same reply, outside
     the line itself. Sound off, a manifest that never came, or this file never
     loading at all: the line stays hidden, and nobody is told to tap what cannot be
     tapped. Only the class changes, which the observer does not watch. */
  const hearLines = () => {
    for (const el of document.querySelectorAll(".hear[data-words]")) {
      let ok = false;
      if (manifest && on) {
        const box = el.parentElement;
        const keys = new Set(hits
          .filter(h => box.contains(h.range.startContainer) && !el.contains(h.range.startContainer))
          .map(h => h.key));
        let want = [];
        try { want = JSON.parse(el.dataset.words); } catch (e) {}
        ok = want.length > 0 && want.every(w => { const k = lookup(w); return k && keys.has(k); });
      }
      el.classList.toggle("heard", ok);
    }
  };
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(scan); } };

  /* which recorded word is under the point, if any. A finger lands less
     exactly than a mouse, often on the underline below the word, so a touch
     is given more room, and the nearest word wins when two are in reach. The
     extra room never reaches into a button or link the word is not part of,
     so a tap meant for a builder chip does not speak the sentence above it. */
  const CONTROL = "button,a,label,summary,[role=button],[onclick]";
  let touch = false;
  const wordAt = (x, y, target) => {
    const ctl = target && target.closest ? target.closest(CONTROL) : null;
    const side = touch ? 8 : 2, above = touch ? 6 : 2, below = touch ? 12 : 2;
    let best = null, bestD = Infinity;
    for (const h of hits) {
      if (!h.range.startContainer.isConnected) continue;
      for (const r of h.range.getClientRects()) {
        if (x < r.left - side || x > r.right + side
            || y < r.top - above || y > r.bottom + below) continue;
        const dx = Math.max(r.left - x, 0, x - r.right),
              dy = Math.max(r.top - y, 0, y - r.bottom),
              d = dx * dx + dy * dy;
        if (d && ctl && !ctl.contains(h.range.startContainer)) continue;
        if (d < bestD) { bestD = d; best = h; }
      }
    }
    return best;
  };
  /* what pressed last, a finger or a mouse. Older iPhones send no pointer
     events, so a touchstart counts too. */
  document.addEventListener("pointerdown", e => { touch = e.pointerType !== "mouse"; }, true);
  document.addEventListener("touchstart", () => { touch = true; }, {capture: true, passive: true});

  /* a recording that will not play says so in the console, so a problem on
     somebody's phone can be found rather than looking like nothing happened.
     AbortError is only a second tap cutting off the first, so it is not one. */
  const failed = (key, why) =>
    console.warn(`Nɛpɛ́m: the recording of "${key}" (${player.src}) did not play: ${why}`);
  let playing = null;
  player.addEventListener("error", () => {
    const e = player.error;
    if (playing && e) failed(playing, `media error ${e.code}${e.message ? ", " + e.message : ""}`);
  });

  /* an entry is a filename, or {file, sounds} when the speaker has written
     how the word is said. A contributor's entry also carries {base}, where
     the approved recordings live. */
  const fileOf = key => typeof manifest[key] === "string" ? manifest[key] : manifest[key].file;
  const soundsOf = key => typeof manifest[key] === "string" ? "" : manifest[key].sounds || "";
  const baseOf = key => typeof manifest[key] === "string" ? BASE : manifest[key].base || BASE;

  const play = key => {
    playing = key;
    player.src = baseOf(key) + encodeURIComponent(fileOf(key));
    player.currentTime = 0;
    player.play().catch(e => { if (e.name !== "AbortError") failed(key, `${e.name}: ${e.message}`); });
  };

  /* capture, so the word is found before a click redraws the builder */
  document.addEventListener("click", e => {
    if (!manifest || !on || !hits.length) return;
    if (e.target.closest && e.target.closest(SKIP + ",#sound,#sayhint")) return;
    const h = wordAt(e.clientX, e.clientY, e.target);
    if (h) { play(h.key); note(h); }
  }, true);

  /* after a tap, the line under the builder carries the speaker's note on how
     that word is said, if he has written one. A word without one puts the line
     back as it was, so an earlier word's note is never left beside it. */
  const note = h => {
    const s = soundsOf(h.key);
    if (!hint) return;
    if (s) hint.textContent = `${h.range.toString()}: ${s}`;
    else show();
  };

  const show = () => {
    if (btn) {
      btn.textContent = on ? "Sound on" : "Sound off";
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    }
    if (hint) {
      hint.hidden = false;
      if (on) hint.textContent = "Tap any underlined word to hear it.";
      else {
        hint.textContent = "Sound is off, so no words are underlined. ";
        const b = document.createElement("button");
        b.type = "button"; b.textContent = "Turn sound on";
        b.addEventListener("click", () => setOn(true));
        hint.appendChild(b);
      }
    }
  };
  const setOn = v => {
    on = v;
    try { localStorage.setItem("nepem.sound", on ? "on" : "off"); } catch (e) {}
    if (!on) player.pause();
    show(); scan();
  };
  if (btn) btn.addEventListener("click", () => setOn(!on));

  /* THE FIRST-VISIT POINTER. On a phone there is no hover and no cursor, so
     an underline alone reads as emphasis. Until a recording has played once
     on this device, a small label sits beside the first recorded word in
     view and says what the underline means. Playing any word retires it for
     good; being shown does not, so someone who scrolls past without trying
     sees it again next visit. It lives in a layer of its own on <html>, like
     the drawn underlines, so no word is wrapped and a redraw cannot strip
     it, and it takes no taps, so the word under it still speaks. */
  const HEARD = "nepem.heard";
  /* while the label is up, <html> carries say-pointing, so a page can hide
     anything that would say the same thing twice (index.html's hint line) */
  const pointing = v => document.documentElement.classList.toggle("say-pointing", v);
  let heard = false, tip = null, tipKey = null, tipQueued = false;
  try { heard = localStorage.getItem(HEARD) === "yes"; } catch (e) {}

  /* a word is in view only if it is what the page shows at that point, so a
     word scrolled under the chat's input bar or clipped by a panel is passed
     over rather than pointed at */
  const visible = h => {
    if (!h.range.startContainer.isConnected) return null;
    const r = h.range.getClientRects()[0];
    if (!r || !r.width || r.top < 0 || r.bottom > innerHeight
        || r.left < 0 || r.right > innerWidth) return null;
    const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const own = h.range.startContainer.parentElement;
    if (!at || !(at === own || at.contains(own) || own.contains(at))) return null;
    /* not a word in a floating card, such as the greeting beside the chat
       button: it never scrolls away, so the label would follow it down the
       whole page. A fixed frame the size of the page, which is how some
       pages scroll their content, is not a card and does not count. */
    for (let e = own; e && e !== document.body; e = e.parentElement)
      if (getComputedStyle(e).position === "fixed"
          && e.offsetWidth * e.offsetHeight < innerWidth * innerHeight / 2) return null;
    return r;
  };

  const placeTip = () => {
    tipQueued = false;
    if (heard || !on || !manifest) { if (tip) tip.hidden = true; pointing(false); return; }
    /* stay on the same word while it is still in view, so the label does not
       jump about on every redraw */
    let pick = null, rect = null;
    for (const h of hits) if (h.key === tipKey && (rect = visible(h))) { pick = h; break; }
    if (!pick) for (const h of hits) if ((rect = visible(h))) { pick = h; break; }
    if (!pick) { if (tip) tip.hidden = true; pointing(false); return; }
    tipKey = pick.key;
    if (!tip) {
      tip = document.createElement("div");
      tip.setAttribute("aria-hidden", "true");
      tip.textContent = "Tap any underlined word to hear it.";
      tip.style.cssText = "position:fixed;z-index:50;pointer-events:none;"
        + "max-width:min(260px,calc(100vw - 32px));padding:7px 11px;border-radius:10px;"
        + "font:500 14px/1.35 var(--sans,system-ui,sans-serif);"
        + "color:var(--sound,#9A5D1D);background:var(--base,var(--paper,#FFFFFF));"
        + "border:1.5px solid var(--sound,#9A5D1D);box-shadow:0 4px 16px rgba(0,0,0,.18)";
      const point = document.createElement("div");
      point.style.cssText = "position:absolute;width:9px;height:9px;transform:rotate(45deg);"
        + "background:inherit;border:inherit;border-width:0 1.5px 1.5px 0";
      tip.appendChild(point);
      document.documentElement.appendChild(tip);
    }
    tip.hidden = false; pointing(true);
    const w = tip.offsetWidth, ht = tip.offsetHeight, gap = 10;
    const above = rect.top - ht - gap >= 8;           /* below only when there is no room */
    const left = Math.max(16, Math.min(rect.left + rect.width / 2 - w / 2, innerWidth - w - 16));
    tip.style.left = left + "px";
    tip.style.top = (above ? rect.top - ht - gap : rect.bottom + gap) + "px";
    const point = tip.firstElementChild;
    point.style.left = Math.max(10, Math.min(rect.left + rect.width / 2 - left - 5, w - 20)) + "px";
    point.style.top = above ? "" : "-5.5px";
    point.style.bottom = above ? "-5.5px" : "";
    point.style.transform = above ? "rotate(45deg)" : "rotate(225deg)";
  };
  const laterTip = () => {
    if (!heard && !tipQueued) { tipQueued = true; requestAnimationFrame(placeTip); }
  };
  if (!heard) {
    addEventListener("scroll", laterTip, {capture: true, passive: true});
    addEventListener("resize", laterTip);
    player.addEventListener("playing", () => {
      heard = true;
      try { localStorage.setItem(HEARD, "yes"); } catch (e) {}
      if (tip) { tip.remove(); tip = null; }
      pointing(false);
      removeEventListener("scroll", laterTip, {capture: true});
      removeEventListener("resize", laterTip);
    }, {once: true});
  }

  /* Put the two lists together and look again. Ed's entries are laid over the
     contributors', so his recording wins wherever both have a word. */
  let started = false;
  const merge = () => {
    const m = Object.assign({}, theirs || {}, mine || {});
    if (!Object.keys(m).length) return;
    manifest = m;
    longest = Math.max(...Object.keys(m).map(k => k.split(" ").length));
    if (!started) start();
    else scan();
  };

  const start = () => {
    started = true;
    if (btn) btn.hidden = false;
    show();
    scan();
    new MutationObserver(later).observe(document.body,
      {childList: true, subtree: true, characterData: true});
    /* the drawn underlines follow the words when anything moves them
       without changing the text: scrolling, resizing, fonts, animations */
    if (!canHighlight) {
      addEventListener("scroll", redraw, {capture: true, passive: true});
      addEventListener("resize", redraw);
      document.addEventListener("animationend", redraw, true);
      document.addEventListener("transitionend", redraw, true);
      if (window.ResizeObserver) new ResizeObserver(redraw).observe(document.body);
      if (document.fonts) document.fonts.ready.then(redraw);
    }
  };

  fetch(BASE + "manifest.json", {cache: "no-cache"})
    .then(r => r.ok ? r.json() : null)
    .then(m => {
      if (!m || typeof m !== "object" || !Object.keys(m).length) return;
      mine = m;
      merge();
    })
    .catch(e => console.warn(`Nɛpɛ́m: could not load ${BASE}manifest.json, so no words are marked: ${e}`));

  /* the contributors' list: separate, and allowed to fail on its own */
  if (LIVE) fetch(LIVE + "manifest.json", {cache: "no-cache"})
    .then(r => r.ok ? r.json() : null)
    .then(m => {
      if (!m || typeof m !== "object") return;
      const t = {};
      for (const [k, f] of Object.entries(m))
        if (typeof f === "string" && LIVE_FILE.test(f) && k === fold(k) && k)
          t[k] = {file: f, base: LIVE};
      if (!Object.keys(t).length) return;
      theirs = t;
      merge();
    })
    .catch(e => console.warn(`Nɛpɛ́m: could not load the speakers' recordings (${LIVE}manifest.json); Ed's still work: ${e}`));
})();
