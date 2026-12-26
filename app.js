/* Holiday Price Is Right — TV host + phone players over MQTT/WebSocket */
(function () {
  "use strict";

  var BASE_URL = "https://dhpa69.github.io/holiday-price-is-right/";
  var TOPIC = "dhpa69/holiday-price-is-right/v1/";
  var BROKERS = [
    { name: "EMQX", url: "wss://broker.emqx.io:8084/mqtt" },
    { name: "HiveMQ", url: "wss://broker.hivemq.com:8884/mqtt" }
  ];
  var AVATARS = ["🎅", "🦌", "⛄", "🎄", "🎁", "🍪", "🤶", "🧝", "🐧", "❄️", "🔔", "🕯️"];
  var CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  var ITEMS = [
    { id: "cocoa", title: "Hot Cocoa Bomb Gift Set", cat: "Stocking Stuffer", desc: "Box of gourmet chocolate cocoa bombs that melt into hot chocolate with marshmallows.", price: 15, img: "images/cocoa.svg" },
    { id: "kiss", title: "Giant 1-lb Hershey's Kiss", cat: "Stocking Stuffer", desc: "Hershey's \"World's Largest\" milk chocolate Kiss — a full 1 pound of chocolate.", price: 25, img: "images/kiss.svg" },
    { id: "elf", title: "Elf on the Shelf", cat: "Holiday Tradition", desc: "The original scout elf doll with its storybook, ready to report back to Santa.", price: 30, img: "images/elf.svg" },
    { id: "vinyl", title: "Mariah Carey \"Merry Christmas\" Vinyl", cat: "Holiday Music", desc: "The classic 1994 holiday album on vinyl, featuring \"All I Want for Christmas Is You.\"", price: 30, img: "images/vinyl.svg" },
    { id: "sweater", title: "Ugly Christmas Sweater", cat: "Holiday Fashion", desc: "A knit holiday party sweater with a festive tree-and-lights pattern.", price: 40, img: "images/sweater.svg" },
    { id: "stanley", title: "Stanley 40 oz Holiday Quencher", cat: "Kitchen Gift", desc: "Stanley Quencher H2.0 FlowState tumbler, 40 oz, limited holiday color.", price: 45, img: "images/stanley.svg" },
    { id: "lego-sleigh", title: "LEGO Santa's Sleigh", cat: "Building Toy", desc: "LEGO Christmas set 40499: Santa's sleigh with presents and a Santa minifigure.", price: 30, img: "images/lego-sleigh.svg" },
    { id: "creami", title: "Ninja CREAMi Ice Cream Maker", cat: "Kitchen Gift", desc: "Ninja CREAMi 7-in-1 frozen treat maker for ice cream, sorbet, and milkshakes.", price: 200, img: "images/creami.svg" },
    { id: "tree-prelit", title: "7.5 ft Pre-Lit Artificial Christmas Tree", cat: "Holiday Decor", desc: "Full-size 7.5-foot artificial tree with built-in warm white LED lights.", price: 180, img: "images/tree-prelit.svg" },
    { id: "home-alone", title: "LEGO Ideas Home Alone House", cat: "Building Toy", desc: "LEGO Ideas set 21330: the McCallister house from Home Alone, 3,955 pieces, with minifigures.", price: 300, img: "images/home-alone.svg" },
    { id: "kitchenaid", title: "KitchenAid Artisan Stand Mixer", cat: "Kitchen Gift", desc: "KitchenAid Artisan Series 5-quart tilt-head stand mixer.", price: 450, img: "images/kitchenaid.svg" },
    { id: "ps5", title: "PlayStation 5 Console", cat: "Big-Ticket Toy", desc: "Sony PlayStation 5 console with a DualSense wireless controller.", price: 550, img: "images/ps5.svg" },
    { id: "airpods-max", title: "Apple AirPods Max", cat: "Big-Ticket Gift", desc: "Apple's over-ear wireless headphones with active noise cancellation.", price: 549, img: "images/airpods-max.svg" },
    { id: "airwrap", title: "Dyson Airwrap Multi-Styler", cat: "Big-Ticket Gift", desc: "Dyson Airwrap multi-styler Complete set with barrels, brushes, and case.", price: 600, img: "images/airwrap.svg" },
    { id: "balsam", title: "Balsam Hill 7.5 ft Luxury Christmas Tree", cat: "Holiday Decor", desc: "Balsam Hill premium 7.5-foot artificial tree with thousands of realistic tips.", price: 1200, img: "images/balsam.svg" }
  ];

  // ---------- helpers ----------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function money(n) { return "$" + Number(n).toLocaleString("en-US"); }
  function rand(n) { return Math.floor(Math.random() * n); }
  function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rand(i + 1); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function makeCode() { var s = ""; for (var i = 0; i < 4; i++) s += CODE_CHARS[rand(CODE_CHARS.length)]; return s; }
  function cleanCode(s) { return String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4); }
  function joinUrl(room) {
    var base = location.protocol === "file:" ? BASE_URL : location.origin + location.pathname;
    return base + "?room=" + room;
  }
  function qrSvg(text, cell) {
    try {
      var q = qrcode(0, "M");
      q.addData(text);
      q.make();
      return q.createSvgTag({ cellSize: cell || 6, margin: 2, scalable: true });
    } catch (e) { return "<div>QR error</div>"; }
  }

  // snow
  (function snow() {
    var box = document.getElementById("snow");
    var chars = ["❄", "❅", "❆", "•"];
    var n = window.innerWidth < 700 ? 18 : 40;
    for (var i = 0; i < n; i++) {
      var f = document.createElement("span");
      f.className = "flake";
      f.textContent = chars[rand(chars.length)];
      f.style.left = Math.random() * 100 + "vw";
      f.style.fontSize = 8 + Math.random() * 16 + "px";
      f.style.animationDuration = 7 + Math.random() * 10 + "s";
      f.style.animationDelay = -Math.random() * 15 + "s";
      f.style.opacity = 0.3 + Math.random() * 0.5;
      box.appendChild(f);
    }
  })();

  // ---------- sound ----------
  var Sound = {
    on: false, ctx: null,
    init: function () { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (this.ctx && this.ctx.state === "suspended") this.ctx.resume(); },
    tone: function (freq, start, dur, type, vol) {
      if (!this.on || !this.ctx) return;
      var t = this.ctx.currentTime + start;
      var o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.25, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(t); o.stop(t + dur + 0.05);
    },
    tick: function () { this.tone(1200, 0, 0.06, "square", 0.08); },
    lock: function () { this.tone(880, 0, 0.12, "triangle", 0.2); this.tone(1320, 0.1, 0.18, "triangle", 0.2); },
    join: function () { this.tone(660, 0, 0.1, "sine", 0.2); this.tone(990, 0.08, 0.15, "sine", 0.2); },
    drumroll: function (secs) { var n = Math.floor(secs / 0.06); for (var i = 0; i < n; i++) this.tone(140 + (i % 2) * 30, i * 0.06, 0.05, "triangle", 0.05 + 0.15 * (i / n)); },
    ding: function () { this.tone(1568, 0, 0.9, "sine", 0.3); this.tone(2093, 0, 0.6, "sine", 0.15); this.tone(3136, 0, 0.4, "sine", 0.08); },
    fanfare: function () { var seq = [523, 659, 784, 1047, 784, 1047]; for (var i = 0; i < seq.length; i++) { this.tone(seq[i], i * 0.16, 0.35, "triangle", 0.25); this.tone(seq[i] / 2, i * 0.16, 0.35, "sine", 0.12); } this.tone(1319, 1.0, 1.2, "triangle", 0.25); this.tone(1047, 1.0, 1.2, "sine", 0.15); }
  };

  // ---------- confetti ----------
  var Confetti = {
    parts: [], raf: null,
    start: function (dur) {
      var c = document.getElementById("confetti");
      c.width = window.innerWidth; c.height = window.innerHeight;
      var cols = ["#f2c14e", "#c8202f", "#ffffff", "#4ade80", "#ffe9a8", "#6fb7ff"];
      this.parts = [];
      for (var i = 0; i < 220; i++) this.parts.push({ x: Math.random() * c.width, y: -20 - Math.random() * c.height, w: 6 + Math.random() * 8, h: 8 + Math.random() * 10, vy: 2 + Math.random() * 3.5, vx: -1.5 + Math.random() * 3, r: Math.random() * 6, vr: -0.2 + Math.random() * 0.4, col: cols[rand(cols.length)] });
      var end = Date.now() + (dur || 8000), self = this;
      cancelAnimationFrame(this.raf);
      (function frame() {
        var ctx = c.getContext("2d");
        ctx.clearRect(0, 0, c.width, c.height);
        self.parts.forEach(function (p) {
          p.y += p.vy; p.x += p.vx + Math.sin(p.y / 30); p.r += p.vr;
          if (p.y > c.height + 20 && Date.now() < end - 2500) { p.y = -20; p.x = Math.random() * c.width; }
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.col; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
        });
        if (Date.now() < end) self.raf = requestAnimationFrame(frame); else ctx.clearRect(0, 0, c.width, c.height);
      })();
    }
  };

  function uniqueClientId(role) {
    var s = "";
    try {
      var a = new Uint8Array(10);
      (window.crypto || window.msCrypto).getRandomValues(a);
      for (var i = 0; i < a.length; i++) s += ("0" + a[i].toString(16)).slice(-2);
    } catch (e) { s = uid() + uid(); }
    return ("hpir_" + role.charAt(0) + "_" + s + "_" + Date.now().toString(36).slice(-4)).slice(0, 40);
  }

  // ---------- MQTT link (connects to both public brokers, dedupes) ----------
  function Link(room, role, onMsg, onStatus) {
    var self = this;
    this.clients = [];
    this.seen = {};
    this.connected = 0;
    this.room = room;
    BROKERS.forEach(function (b, i) {
      var c;
      try {
        c = mqtt.connect(b.url, { clientId: uniqueClientId(role), clean: true, keepalive: 30, reconnectPeriod: 3000, connectTimeout: 8000, protocolVersion: 4 });
      } catch (e) { return; }
      var entry = { b: b, c: c, ok: false };
      self.clients.push(entry);
      c.on("connect", function () {
        entry.ok = true;
        c.subscribe(TOPIC + room + (role === "host" ? "/up" : "/state"), { qos: 0 });
        self.status();
      });
      c.on("close", function () { entry.ok = false; self.status(); });
      c.on("offline", function () { entry.ok = false; self.status(); });
      c.on("error", function () {});
      c.on("message", function (topic, payload) {
        var m;
        try { m = JSON.parse(payload.toString()); } catch (e) { return; }
        if (!m || typeof m !== "object") return;
        if (m._id) { if (self.seen[m._id]) return; self.seen[m._id] = Date.now(); }
        onMsg(topic.slice((TOPIC + room + "/").length), m);
      });
    });
    setInterval(function () { var cut = Date.now() - 60000; for (var k in self.seen) if (self.seen[k] < cut) delete self.seen[k]; }, 30000);
    this.onStatus = onStatus;
  }
  Link.prototype.status = function () {
    var names = this.clients.filter(function (e) { return e.ok; }).map(function (e) { return e.b.name; });
    if (this.onStatus) this.onStatus(names);
  };
  Link.prototype.send = function (chan, msg, retain) {
    msg._id = uid();
    var s = JSON.stringify(msg), room = this.room;
    this.clients.forEach(function (e) { if (e.ok) { try { e.c.publish(TOPIC + room + "/" + chan, s, { qos: 0, retain: !!retain }); } catch (x) {} } });
  };

  // =========================================================
  // HOST
  // =========================================================
  function Host() {
    var app = document.getElementById("app");
    document.body.className = "host";
    if (new URLSearchParams(location.search).get("new") === "1") {
      try { localStorage.removeItem("hpir_host"); } catch (e) {}
      try { history.replaceState(null, "", location.pathname); } catch (e) {}
    }
    var saved = lsGet("hpir_host");
    var fresh = !saved || !saved.room || Date.now() - (saved.savedAt || 0) > 12 * 3600 * 1000;
    var S = fresh ? null : saved;
    if (!S) {
      S = { room: makeCode(), phase: "lobby", settings: { mode: "closest", timer: 30, rounds: 12 }, order: [], round: -1, players: {}, guesses: {}, results: null, endsAt: 0, seq: 0 };
    }
    var link = null, brokersUp = [], lastTickSec = null, revealTimer = null;

    function save() { S.savedAt = Date.now(); lsSet("hpir_host", S); }
    function players() { return Object.keys(S.players).map(function (k) { return S.players[k]; }).sort(function (a, b) { return a.joined - b.joined; }); }
    function item() { return S.round >= 0 ? ITEMS[S.order[S.round]] : null; }
    function totalRounds() { return Math.min(S.settings.rounds, S.order.length); }

    function publicState() {
      var it = item();
      var showPrice = S.phase === "reveal" || S.phase === "board" || S.phase === "final";
      return {
        t: "state", seq: ++S.seq, room: S.room, phase: S.phase, settings: S.settings,
        round: S.round, total: totalRounds(),
        item: it ? { id: it.id, title: it.title, cat: it.cat, desc: it.desc, img: it.img, price: showPrice ? it.price : undefined } : null,
        endsAt: S.endsAt, now: Date.now(),
        players: players().map(function (p) { var o = { id: p.id, name: p.name, avatar: p.avatar, score: p.score, wins: p.wins, last: p.last || 0 }; if (S.phase === "guess") o.g = S.guesses[p.id] != null ? 1 : 0; return o; }),
        results: showPrice ? S.results : null
      };
    }
    function publish() { save(); if (link) link.send("state", publicState(), true); }
    // Batch rapid join/guess updates: at most one broadcast per 400 ms in lobby/guess.
    var pubTimer = null, lastPub = 0, renderTimer = null, lastRender = 0;
    function publishSoon() {
      var wait = 400 - (Date.now() - lastPub);
      if (wait <= 0) { lastPub = Date.now(); publish(); }
      else if (!pubTimer) pubTimer = setTimeout(function () { pubTimer = null; lastPub = Date.now(); publish(); }, wait);
    }
    function publishNow() {
      if (pubTimer) { clearTimeout(pubTimer); pubTimer = null; }
      if (renderTimer) { clearTimeout(renderTimer); renderTimer = null; }
      lastPub = Date.now(); lastRender = Date.now();
      publish();
    }
    function renderSoon() {
      var wait = 400 - (Date.now() - lastRender);
      if (wait <= 0) { lastRender = Date.now(); render(); }
      else if (!renderTimer) renderTimer = setTimeout(function () { renderTimer = null; lastRender = Date.now(); render(); }, wait);
    }

    function onUp(m) {
      if (m.t === "hello") { return; }
      if (m.t === "join" && m.id) {
        var name = String(m.name || "").trim().slice(0, 16) || "Player";
        var p = S.players[m.id];
        if (!p) {
          S.players[m.id] = { id: m.id, name: name, avatar: AVATARS.indexOf(m.avatar) >= 0 ? m.avatar : "🎁", score: 0, wins: 0, last: 0, joined: Date.now() };
          Sound.join();
        } else {
          var av = AVATARS.indexOf(m.avatar) >= 0 ? m.avatar : p.avatar;
          if (p.name === name && p.avatar === av) return; // duplicate rejoin, nothing changed
          p.name = name; p.avatar = av;
        }
        publishSoon(); renderSoon();
        return;
      }
      if (m.t === "guess" && m.id && S.phase === "guess" && m.round === S.round && S.players[m.id]) {
        var g = Math.round(Number(m.amount));
        if (!isFinite(g) || g < 0 || g > 1000000) return;
        if (S.guesses[m.id] != null) return; // duplicate
        S.guesses[m.id] = g; Sound.lock();
        publishSoon(); renderSoon();
        var ps = players();
        if (ps.length && ps.every(function (p) { return S.guesses[p.id] != null; })) setTimeout(function () { if (S.phase === "guess") reveal(); }, 900);
        return;
      }
    }

    function startGame() {
      S.order = shuffle(ITEMS.map(function (_, i) { return i; }));
      S.round = -1;
      players().forEach(function (p) { p.score = 0; p.wins = 0; p.last = 0; });
      nextRound();
    }
    function nextRound() {
      S.round++;
      if (S.round >= totalRounds()) { S.phase = "final"; S.results = S.results; publishNow(); render(); Sound.fanfare(); Confetti.start(12000); return; }
      S.phase = "guess"; S.guesses = {}; S.results = null;
      S.endsAt = Date.now() + S.settings.timer * 1000;
      lastTickSec = null;
      publishNow(); render();
    }
    function reveal() {
      if (S.phase !== "guess") return;
      var it = item(), price = it.price, classic = S.settings.mode === "classic";
      var rows = players().map(function (p) {
        var g = S.guesses[p.id];
        var has = g != null;
        var over = has && g > price;
        var eligible = has && (!classic || !over);
        return { id: p.id, name: p.name, avatar: p.avatar, guess: has ? g : null, diff: has ? Math.abs(g - price) : null, over: over, eligible: eligible, points: 0, rank: null, exact: has && g === price, winner: false };
      });
      var el = rows.filter(function (r) { return r.eligible; }).sort(function (a, b) { return a.diff - b.diff; });
      var tiers = [100, 75, 50];
      var rank = 0, prev = null;
      el.forEach(function (r) {
        if (prev === null || r.diff !== prev) { rank++; prev = r.diff; }
        r.rank = rank;
        r.points = rank <= 3 ? tiers[rank - 1] : (r.diff <= price * 0.25 ? 25 : 0);
        if (rank === 1) r.winner = true;
        if (r.exact) r.points += 50;
      });
      rows.forEach(function (r) { var p = S.players[r.id]; p.last = r.points; p.score += r.points; if (r.winner) p.wins++; });
      rows.sort(function (a, b) {
        if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
        if (a.guess == null) return 1; if (b.guess == null) return -1;
        return a.diff - b.diff;
      });
      S.results = rows;
      S.phase = "reveal";
      publishNow(); render();
      Sound.drumroll(1.6);
      setTimeout(function () { Sound.ding(); }, 1650);
    }
    function showBoard() { S.phase = "board"; publishNow(); render(); }
    function playAgain() {
      S.phase = "lobby"; S.round = -1; S.guesses = {}; S.results = null; S.order = [];
      players().forEach(function (p) { p.score = 0; p.wins = 0; p.last = 0; });
      publishNow(); render();
    }
    function newRoom() {
      if (!confirm("Start a brand-new room? Current players will need to scan the new QR code.")) return;
      if (link) link.send("state", { t: "closed" }, true);
      lsSet("hpir_host", null);
      location.reload();
    }

    // timer loop
    setInterval(function () {
      if (S.phase !== "guess") return;
      var left = Math.max(0, Math.ceil((S.endsAt - Date.now()) / 1000));
      var el = document.getElementById("tnum");
      if (el) el.textContent = left;
      var ring = document.getElementById("tring");
      if (ring) { var frac = Math.max(0, Math.min(1, (S.endsAt - Date.now()) / (S.settings.timer * 1000))); ring.style.strokeDashoffset = (2 * Math.PI * 54 * (1 - frac)).toFixed(2); }
      var tw = document.getElementById("timer");
      if (tw) tw.classList.toggle("low", left <= 5);
      if (left !== lastTickSec) { if (left <= 5 && left > 0 && lastTickSec !== null) Sound.tick(); lastTickSec = left; }
      if (left <= 0) reveal();
    }, 200);
    // periodic state rebroadcast so phones that missed a message catch up
    setInterval(function () { if (link && Date.now() - lastPub > 3500) { lastPub = Date.now(); link.send("state", publicState(), true); } }, 4000);

    function connHtml() {
      return '<span class="conn"><span class="dot ' + (brokersUp.length ? "ok" : "") + '"></span>' + (brokersUp.length ? "Live · " + brokersUp.join(" + ") : "Connecting…") + "</span>";
    }
    function cornerHtml() {
      return '<div class="corner"><div class="qr-mini">' + qrSvg(joinUrl(S.room), 3) + '</div><div><div class="lbl">SCAN TO JOIN</div><div class="rc">' + esc(S.room) + "</div></div>" +
        '<button class="iconbtn" id="mute" title="Sound on/off">' + (Sound.on ? "🔊" : "🔇") + "</button></div>";
    }
    function bindCommon() {
      var nr = document.getElementById("newroom");
      if (nr) nr.onclick = newRoom;
      var m = document.getElementById("mute");
      if (m) m.onclick = function () { Sound.on = !Sound.on; Sound.init(); if (Sound.on) Sound.lock(); render(); };
    }

    function render() {
      if (S.phase === "lobby") return renderLobby();
      if (S.phase === "guess") return renderGuess();
      if (S.phase === "reveal") return renderReveal();
      if (S.phase === "board") return renderBoard();
      if (S.phase === "final") return renderFinal();
    }

    function seg(name, opts, cur) {
      return '<div class="seg" data-setting="' + name + '">' + opts.map(function (o) { return '<button data-v="' + o.v + '" class="' + (String(cur) === String(o.v) ? "on" : "") + '">' + o.l + "</button>"; }).join("") + "</div>";
    }

    function renderLobby() {
      var ps = players();
      app.innerHTML = '<div class="tv"><div class="lights"></div>' +
        '<div class="marquee"><h1 class="title">Holiday Price Is Right<small>🎄 SCAN · GUESS · WIN 🎁</small></h1><p class="subtitle">Guess the price of holiday gifts — closest to the price wins!</p></div>' +
        '<div class="lobby">' +
        '<div class="panel qr-panel"><div class="qr-box" id="qr">' + qrSvg(joinUrl(S.room), 8) + '</div><div class="scan">📱 Scan with your phone camera</div><div class="roomlabel">ROOM CODE</div><div class="roomcode" id="roomcode">' + esc(S.room) + '</div><div class="url">' + esc(joinUrl(S.room).replace(/^https?:\/\//, "")) + "</div></div>" +
        '<div class="panel players-panel"><h2 id="pcount">🎅 ' + ps.length + (ps.length === 1 ? ' player joined' : ' players joined') + '</h2><div class="plist" id="plist">' + (ps.length ? ps.map(function (p) { return '<div class="pchip"><span class="av">' + p.avatar + "</span>" + esc(p.name) + "</div>"; }).join("") : '<div class="empty">Waiting for players to scan and join<span class="wait-dots"></span></div>') + "</div>" +
        '<div class="settings">' +
        '<div class="setting"><label>SCORING</label>' + seg("mode", [{ v: "closest", l: "Closest to Price" }, { v: "classic", l: "Classic: No Going Over" }], S.settings.mode) + "</div>" +
        '<div class="setting"><label>TIMER</label>' + seg("timer", [{ v: 20, l: "20s" }, { v: 30, l: "30s" }, { v: 45, l: "45s" }], S.settings.timer) + "</div>" +
        '<div class="setting"><label>ROUNDS</label>' + seg("rounds", [{ v: 8, l: "8" }, { v: 12, l: "12" }, { v: 15, l: "15" }], S.settings.rounds) + "</div>" +
        "</div>" +
        '<div class="lobby-actions"><button class="btn big" id="start" ' + (ps.length ? "" : "disabled") + ">Start Game ▶</button>" +
        '<button class="btn ghost" id="mute">' + (Sound.on ? "🔊 Sound On" : "🔇 Sound Off") + '</button><button class="btn ghost" id="newroom">New Room</button>' + connHtml() + "</div>" +
        "</div></div>" +
        '<div class="footer-note">Prices are approximate U.S. retail prices for party fun.</div></div>';
      bindCommon();
      document.getElementById("start").onclick = function () { Sound.init(); if (players().length) startGame(); };
      document.getElementById("newroom").onclick = newRoom;
      app.querySelectorAll(".seg button").forEach(function (b) {
        b.onclick = function () {
          var k = b.parentNode.getAttribute("data-setting"), v = b.getAttribute("data-v");
          S.settings[k] = k === "mode" ? v : Number(v);
          publishNow(); render();
        };
      });
    }

    function topbar(label) {
      return '<div class="lights"></div><div class="topbar"><div class="brand">🎄 Holiday Price Is Right</div><div class="roundpill">' + label + '</div><button class="btn ghost" id="newroom" style="padding:.45em .9em;font-size:.95rem">New Room</button>' + cornerHtml() + "</div>";
    }
    function itemCard(it) {
      return '<div class="item-card"><img src="' + it.img + '" alt="' + esc(it.title) + '"><div class="item-info"><span class="badge">' + esc(it.cat) + '</span><h2 class="item-title">' + esc(it.title) + '</h2><p class="item-desc">' + esc(it.desc) + "</p></div></div>";
    }

    function renderGuess() {
      var it = item(), ps = players();
      var n = ps.filter(function (p) { return S.guesses[p.id] != null; }).length;
      var left = Math.max(0, Math.ceil((S.endsAt - Date.now()) / 1000));
      var C = 2 * Math.PI * 54;
      app.innerHTML = '<div class="tv">' + topbar("Round " + (S.round + 1) + " of " + totalRounds()) +
        '<div class="stage">' + itemCard(it) +
        '<div class="side"><div class="prompt">What\'s the price? Guess on your phone!</div>' +
        '<div class="timer" id="timer"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" stroke="rgba(255,255,255,.12)" stroke-width="9" fill="none"/><circle id="tring" cx="60" cy="60" r="54" stroke="#f2c14e" stroke-width="9" fill="none" stroke-linecap="round" stroke-dasharray="' + C.toFixed(2) + '" stroke-dashoffset="0"/></svg><div class="num" id="tnum">' + left + "</div></div>" +
        '<div class="counter" id="counter">' + n + " of " + ps.length + " locked in</div>" +
        '<div class="locked-grid' + (ps.length > 24 ? ' dense' : '') + '">' + ps.map(function (p) { return '<div class="lk ' + (S.guesses[p.id] != null ? "yes" : "") + '"><span>' + p.avatar + "</span>" + esc(p.name) + "</div>"; }).join("") + "</div>" +
        '<div class="host-actions"><button class="btn red" id="reveal">Reveal Now 🎁</button></div>' +
        "</div></div></div>";
      bindCommon();
      document.getElementById("reveal").onclick = reveal;
    }

    function renderReveal() {
      var it = item(), rows = S.results || [];
      var winners = rows.filter(function (r) { return r.winner; });
      var wnames = winners.slice(0, 3).map(function (w) { return w.avatar + " " + esc(w.name); }).join(" & ") + (winners.length > 3 ? " & " + (winners.length - 3) + " more" : "");
      var banner = winners.length ? (winners.some(function (w) { return w.exact; }) ? "🎉 EXACT PRICE! " : "🏆 ") + wnames + (winners.length > 1 ? " tie for the win!" : " wins the round!") : (S.settings.mode === "classic" ? "😬 Everyone went over — no winner this round!" : "No guesses this round!");
      app.innerHTML = '<div class="tv">' + topbar("Round " + (S.round + 1) + " of " + totalRounds() + " · Reveal") +
        '<div class="reveal"><div class="price-box"><img src="' + it.img + '" alt=""><div class="item-title" style="color:var(--gold2);font-size:clamp(1.2rem,2vw,2rem);margin:.2em 0 0">' + esc(it.title) + '</div><div class="price-label">ACTUAL RETAIL PRICE</div><div class="price" id="actual">' + money(it.price) + '</div><div class="winner-banner" id="winner">' + banner + "</div></div>" +
        '<div class="guesses"><h2>' + (S.settings.mode === "classic" ? "Guesses · closest without going over" : "Guesses · closest to the price") + "</h2>" +
        (rows.length ? rows.slice(0, 10).map(function (r, i) {
          var d = r.guess == null ? "No guess" : r.exact ? "EXACT!" : money(r.diff) + (r.guess > it.price ? " over" : " under");
          return '<div class="grow ' + (r.winner ? "win" : "") + (r.over ? " over" : "") + '" style="animation-delay:' + (i * 0.08) + 's"><div>' + (r.winner ? "🏆" : r.rank ? "#" + r.rank : "–") + '</div><div>' + r.avatar + '</div><div>' + esc(r.name) + (r.exact ? '<span class="tag">🎉 EXACT PRICE!</span>' : "") + (S.settings.mode === "classic" && r.over ? '<span class="tag" style="background:#ff9b9b">OVER</span>' : "") + '</div><div class="g">' + (r.guess == null ? "—" : money(r.guess)) + '</div><div class="d">' + d + '</div><div class="pts">+' + r.points + "</div></div>";
        }).join("") + (rows.length > 10 ? '<div class="more-note">+ ' + (rows.length - 10) + ' more guess' + (rows.length - 10 === 1 ? '' : 'es') + ' · everyone sees their own result on their phone</div>' : '') : '<div class="empty">No players</div>') +
        '<div class="board-actions pinned"><button class="btn big" id="board">Leaderboard →</button></div></div></div></div>';
      bindCommon();
      document.getElementById("board").onclick = showBoard;
    }

    function sortedPlayers() { return players().sort(function (a, b) { return b.score - a.score || b.wins - a.wins || a.joined - b.joined; }); }
    var showAll = false;
    function boardRows(showDelta, limit) {
      var sp = sortedPlayers(), prevScore = null, rank = 0;
      var ranks = sp.map(function (p, i) { if (prevScore === null || p.score !== prevScore) { rank = i + 1; prevScore = p.score; } return rank; });
      var idx = sp.map(function (_, i) { return i; });
      if (limit && sp.length > limit) idx = idx.slice(0, limit);
      return idx.map(function (i) { var p = sp[i]; rank = ranks[i];
        return '<div class="brow ' + (rank === 1 && p.score > 0 ? "r1" : "") + '"><div>' + (rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : rank) + '</div><div>' + p.avatar + '</div><div>' + esc(p.name) + '</div>' + (showDelta ? '<div class="delta">' + (p.last ? "+" + p.last : "+0") + "</div>" : "") + '<div class="wins">🏆 ' + p.wins + '</div><div class="tot">' + p.score.toLocaleString("en-US") + "</div></div>";
      }).join("");
    }
    function showAllBtn(n) {
      return n > 10 ? '<button class="btn ghost" id="showall">' + (showAll ? "Show Top 10" : "Show All (" + n + ")") + '</button>' : '';
    }
    function bindShowAll() { var b = document.getElementById("showall"); if (b) b.onclick = function () { showAll = !showAll; render(); }; }
    function boardRowsOld(showDelta) {
      var sp = sortedPlayers(), prevScore = null, rank = 0;
      return sp.map(function (p, i) {
        if (prevScore === null || p.score !== prevScore) { rank = i + 1; prevScore = p.score; }
        return '<div class="brow ' + (rank === 1 && p.score > 0 ? "r1" : "") + '"><div>' + (rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : rank) + '</div><div>' + p.avatar + '</div><div>' + esc(p.name) + '</div>' + (showDelta ? '<div class="delta">' + (p.last ? "+" + p.last : "+0") + "</div>" : "") + '<div class="wins">🏆 ' + p.wins + '</div><div class="tot">' + p.score.toLocaleString("en-US") + "</div></div>";
      }).join("");
    }

    function renderBoard() {
      var last = S.round + 1 >= totalRounds();
      app.innerHTML = '<div class="tv">' + topbar("Leaderboard · after round " + (S.round + 1) + " of " + totalRounds()) +
        '<div class="board"><div class="board-head"><h2 style="text-align:center;font-family:var(--display);color:var(--gold);font-size:clamp(1.8rem,3.4vw,3.2rem);margin:.2em 0">🏆 Leaderboard' + (sortedPlayers().length > 10 && !showAll ? ' · Top 10' : '') + '</h2><div class="board-actions pinned"><button class="btn big" id="next">' + (last ? "Final Results 🎉" : "Next Item →") + '</button>' + showAllBtn(sortedPlayers().length) + '</div></div>' +
        '<div class="board-list' + (showAll ? ' scroll' : ' compact') + '">' + (sortedPlayers().length ? boardRows(true, showAll ? 0 : 10) : '<div class="empty">No players</div>') + '</div>' +
        '</div></div>';
      bindCommon(); bindShowAll();
      document.getElementById("next").onclick = function () { showAll = false; nextRound(); };
    }

    function renderFinal() {
      var sp = sortedPlayers();
      var podium = [sp[1], sp[0], sp[2]].map(function (p, idx) {
        var place = idx === 1 ? 1 : idx === 0 ? 2 : 3;
        if (!p) return '<div class="pod p' + place + '"></div>';
        return '<div class="pod p' + place + '"><div class="av">' + p.avatar + '</div><div class="nm">' + esc(p.name) + '</div><div class="sc">' + p.score.toLocaleString("en-US") + ' pts</div><div class="step">' + (place === 1 ? "👑" : place) + "</div></div>";
      }).join("");
      app.innerHTML = '<div class="tv">' + topbar("Final Results") +
        '<div class="final"><h2 style="font-family:var(--display);color:var(--gold);font-size:clamp(2rem,4.5vw,4rem);margin:.2em 0;text-shadow:0 4px 0 #5c0b13">🎉 ' + (sp[0] ? esc(sp[0].name) + " wins!" : "Game Over") + ' 🎉</h2>' +
        '<div class="podium">' + podium + "</div>" +
        '<div class="board-actions pinned final-actions"><button class="btn big" id="again">Play Again 🔄</button><button class="btn ghost" id="newroom">New Room</button>' + showAllBtn(sp.length) + "</div>" +
        '<div class="standings' + (showAll ? ' scroll' : '') + '">' + boardRows(false, showAll ? 0 : 10) + "</div>" +
        '</div></div>';
      bindCommon(); bindShowAll();
      document.getElementById("again").onclick = function () { showAll = false; playAgain(); };
      document.getElementById("newroom").onclick = newRoom;
    }

    link = new Link(S.room, "host", function (chan, m) { if (chan === "up") onUp(m); }, function (names) {
      brokersUp = names;
      var c = document.querySelector(".conn");
      if (c) c.outerHTML = connHtml();
      if (names.length) publish();
    });
    window.__hpir = { state: function () { return S; }, reveal: reveal };
    render();
    if (S.phase === "final") Confetti.start(8000);
  }

  // =========================================================
  // PHONE PLAYER
  // =========================================================
  function Player(roomParam) {
    var app = document.getElementById("app");
    document.body.className = "phone";
    var me = lsGet("hpir_player") || {};
    if (!me.id) me.id = uid();
    var room = cleanCode(roomParam) || "";
    var st = null, offset = 0, view = "join", draft = "", err = "", link = null, brokersUp = [], joined = false, pendingGuess = null, lastPhaseKey = "";

    function saveMe() { lsSet("hpir_player", me); }
    function myInfo() { return st && st.players ? st.players.filter(function (p) { return p.id === me.id; })[0] : null; }

    function connect() {
      if (link || !room) return;
      link = new Link(room, "player", function (chan, m) {
        if (chan !== "state") return;
        if (m.t === "closed") { st = null; err = "That room was closed. Ask the host for the new code."; joined = false; render(); return; }
        if (m.t !== "state") return;
        st = m; offset = m.now - Date.now();
        if (joined && !myInfo()) sendJoin();
        render();
      }, function (names) {
        brokersUp = names;
        var c = document.getElementById("pconn");
        if (c) c.innerHTML = names.length ? '<span class="dot ok"></span>' : '<span class="dot"></span>';
        if (names.length) { link.send("up", { t: "hello" }); if (joined) sendJoin(); }
      });
    }
    function sendJoin() { if (link) link.send("up", { t: "join", id: me.id, name: me.name, avatar: me.avatar }); }
    function sendGuess(amount) { pendingGuess = { round: st.round, amount: amount }; if (link) link.send("up", { t: "guess", id: me.id, round: st.round, amount: amount }); }
    setInterval(function () {
      if (!link) return;
      if (joined && st && !myInfo()) sendJoin();
      if (pendingGuess && st && st.phase === "guess" && st.round === pendingGuess.round && !((st.locked && st.locked[me.id]) || (myInfo() && myInfo().g))) link.send("up", { t: "guess", id: me.id, round: pendingGuess.round, amount: pendingGuess.amount });
      if (!st && joined) link.send("up", { t: "hello" });
    }, 2500);

    function timeLeft() { if (!st) return 0; return Math.max(0, (st.endsAt - (Date.now() + offset)) / 1000); }
    setInterval(function () {
      if (!st || st.phase !== "guess") return;
      var left = Math.ceil(timeLeft());
      var s = document.getElementById("ps"); if (s) s.textContent = left;
      var bar = document.getElementById("pbar"); if (bar) bar.style.width = Math.max(0, Math.min(100, timeLeft() / st.settings.timer * 100)) + "%";
    }, 250);

    function head() {
      return '<div class="ph-head"><div class="ph-brand">🎄 Holiday Price Is Right</div><div style="display:flex;gap:8px;align-items:center"><span id="pconn"><span class="dot ' + (brokersUp.length ? "ok" : "") + '"></span></span>' + (room ? '<div class="ph-room">' + esc(room) + "</div>" : "") + "</div></div>";
    }
    function itemHtml(it) {
      return '<div class="ph-item"><img src="' + it.img + '" alt=""><div><div class="t">' + esc(it.title) + '</div><div class="d">' + esc(it.desc) + "</div></div></div>";
    }

    function renderJoin() {
      if (!me.avatar) me.avatar = AVATARS[rand(6)];
      app.innerHTML = '<div class="ph">' + head() + "<h1>Join the Game</h1><p class=\"lead\">Guess holiday prices — closest wins! 🎁</p>" +
        (room ? "" : '<div class="field"><label>ROOM CODE (ON THE TV)</label><input class="code" id="code" maxlength="4" autocapitalize="characters" autocomplete="off" placeholder="XMAS" value=""></div>') +
        '<div class="field"><label>YOUR NAME</label><input id="name" maxlength="16" autocomplete="given-name" placeholder="Enter your name" value="' + esc(me.name || "") + '"></div>' +
        '<div class="field"><label>PICK YOUR AVATAR</label><div class="avatars">' + AVATARS.map(function (a) { return '<button data-a="' + a + '" class="' + (me.avatar === a ? "on" : "") + '">' + a + "</button>"; }).join("") + "</div></div>" +
        '<button class="btn full" id="join">Join Game 🎅</button><div class="err" id="err">' + esc(err) + "</div></div>";
      app.querySelectorAll(".avatars button").forEach(function (b) { b.onclick = function () { me.avatar = b.getAttribute("data-a"); var n = $("#name"); if (n) me.name = n.value; var c = $("#code"); var cv = c ? c.value : ""; renderJoin(); if (c) $("#code").value = cv; }; });
      var nameEl = $("#name");
      nameEl.onkeydown = function (e) { if (e.key === "Enter") $("#join").click(); };
      $("#join").onclick = function () {
        var nm = nameEl.value.trim().slice(0, 16);
        var c = $("#code");
        if (c) room = cleanCode(c.value);
        if (!room || room.length !== 4) { $("#err").textContent = "Enter the 4-character room code from the TV."; return; }
        if (!nm) { $("#err").textContent = "Please enter your name."; nameEl.focus(); return; }
        me.name = nm; me.room = room; saveMe();
        joined = true; err = "";
        connect(); sendJoin();
        render();
      };
    }

    function sortedPlayers() { return (st.players || []).slice().sort(function (a, b) { return b.score - a.score || b.wins - a.wins; }); }
    function myRank() {
      var sp = sortedPlayers(), prev = null, rank = 0, out = null;
      sp.forEach(function (p, i) { if (prev === null || p.score !== prev) { rank = i + 1; prev = p.score; } if (p.id === me.id) out = { rank: rank, score: p.score, n: sp.length }; });
      return out;
    }
    function rankBanner() {
      var r = myRank();
      return r ? '<div class="myrank" id="myrank">You\'re #' + r.rank + ' of ' + r.n + ' · ' + r.score.toLocaleString("en-US") + ' pts</div>' : '';
    }
    function miniBoard() {
      var sp = sortedPlayers(), prev = null, rank = 0;
      var ranks = sp.map(function (p, i) { if (prev === null || p.score !== prev) { rank = i + 1; prev = p.score; } return rank; });
      var myIdx = -1; sp.forEach(function (p, i) { if (p.id === me.id) myIdx = i; });
      var idx = sp.map(function (_, i) { return i; });
      var extra = '';
      if (sp.length > 5) {
        idx = idx.slice(0, 5);
        if (myIdx >= 5) { extra = '<div class="more-note small">···</div>'; idx.push(myIdx); }
      }
      return '<div class="mini-board">' + extra0(idx, sp, ranks, myIdx) + "</div>";
    }
    function extra0(idx, sp, ranks, myIdx) {
      var html = '';
      idx.forEach(function (i, k) {
        if (k === 5 && myIdx >= 5) html += '<div class="more-note small">···</div>';
        var p = sp[i], rank = ranks[i];
        html += '<div class="brow ' + (p.id === me.id ? "me" : "") + '"><div>' + (rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : rank) + "</div><div>" + p.avatar + "</div><div>" + esc(p.name) + (p.id === me.id ? ' <span class="tag">YOU</span>' : '') + '</div><div class="delta">' + (p.last ? "+" + p.last : "") + '</div><div class="tot">' + p.score + "</div></div>";
      });
      return html;
    }
    function miniBoardOld() {
      var sp = sortedPlayers(), prev = null, rank = 0;
      return '<div class="mini-board">' + sp.map(function (p, i) {
        if (prev === null || p.score !== prev) { rank = i + 1; prev = p.score; }
        return '<div class="brow ' + (p.id === me.id ? "me" : "") + '"><div>' + (rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : rank) + "</div><div>" + p.avatar + "</div><div>" + esc(p.name) + '</div><div class="delta">' + (p.last ? "+" + p.last : "") + '</div><div class="tot">' + p.score + "</div></div>";
      }).join("") + "</div>";
    }

    function render() {
      if (!joined) return renderJoin();
      if (!st) {
        app.innerHTML = '<div class="ph">' + head() + '<div class="center-card"><div class="big-av">📡</div><h2 class="wait-dots">Connecting to the TV</h2><p class="lead">Make sure the room code ' + esc(room) + ' matches the TV.</p><button class="linkbtn" id="chg">Wrong room? Change code</button></div></div>';
        $("#chg").onclick = function () { joined = false; room = ""; link = null; render(); };
        setTimeout(function () { if (!st && joined && $("#chg")) $(".lead").textContent = "Still waiting… check that the TV host screen is open with room " + room + "."; }, 12000);
        return;
      }
      var key = st.phase + ":" + st.round;
      if (key !== lastPhaseKey) { if (st.phase === "guess") draft = ""; lastPhaseKey = key; }
      var mine = myInfo();
      if (st.phase === "lobby") {
        app.innerHTML = '<div class="ph">' + head() + '<div class="center-card"><div class="big-av">' + (mine ? mine.avatar : me.avatar) + '</div><h2>You are in, ' + esc(me.name) + '!</h2><p class="lead wait-dots">Look at the TV, waiting for the host to start</p><p>' + (st.players ? st.players.length : 0) + ' player(s) joined</p><div style="font-size:3rem">📺</div></div></div>';
        return;
      }
      if (st.phase === "guess") {
        var locked = (st.locked && st.locked[me.id]) || (mine && mine.g);
        var rnd = "Round " + (st.round + 1) + " of " + st.total;
        if (locked) {
          var g = pendingGuess && pendingGuess.round === st.round ? pendingGuess.amount : null;
          app.innerHTML = '<div class="ph">' + head() + itemHtml(st.item) + '<div class="locked-card"><div class="chk">🔒✅</div><h2>Guess locked in!</h2>' + (g != null ? '<div class="g">' + money(g) + "</div>" : "") + '<p class="lead wait-dots">' + rnd + " · waiting for everyone else</p><p>Watch the TV for the reveal 📺</p></div></div>";
          return;
        }
        app.innerHTML = '<div class="ph">' + head() + itemHtml(st.item) +
          '<div class="ph-timer"><span style="font-weight:800;opacity:.85">' + rnd + '</span><div class="bar"><i id="pbar" style="width:100%"></i></div><span class="s" id="ps">' + Math.ceil(timeLeft()) + "</span></div>" +
          '<div class="guess-display ' + (draft ? "" : "placeholder") + '" id="gd"><span class="dollar">$</span>' + (draft || "0") + "</div>" +
          '<div class="keypad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button data-k="' + n + '">' + n + "</button>"; }).join("") + '<button data-k="C">C</button><button data-k="0">0</button><button data-k="B">⌫</button></div>' +
          '<button class="btn red lock" id="lock" ' + (draft ? "" : "disabled") + ">Lock In Guess 🔒</button></div>";
        app.querySelectorAll(".keypad button").forEach(function (b) {
          b.onclick = function () {
            var k = b.getAttribute("data-k");
            if (k === "C") draft = "";
            else if (k === "B") draft = draft.slice(0, -1);
            else if (draft.length < 6) draft = (draft + k).replace(/^0+(?=\d)/, "");
            var gd = $("#gd"); gd.innerHTML = '<span class="dollar">$</span>' + (draft || "0"); gd.classList.toggle("placeholder", !draft);
            $("#lock").disabled = !draft;
            if (navigator.vibrate) try { navigator.vibrate(10); } catch (e) {}
          };
        });
        $("#lock").onclick = function () { if (!draft) return; sendGuess(Number(draft)); render(); };
        return;
      }
      if (st.phase === "reveal" || st.phase === "board") {
        var r = (st.results || []).filter(function (x) { return x.id === me.id; })[0];
        var price = st.item && st.item.price;
        var html = '<div class="ph">' + head() + '<div class="result"><div class="lbl">ROUND ' + (st.round + 1) + ' · ACTUAL PRICE</div><div class="price">' + money(price) + "</div>";
        if (r) {
          html += '<div class="mine">Your guess: <b>' + (r.guess == null ? "none" : money(r.guess)) + "</b>" + (r.guess != null && !r.exact ? " (" + money(r.diff) + (r.guess > price ? " over" : " under") + ")" : "") + "</div>";
          html += '<div class="rankline">' + (r.exact ? "🎉 EXACT PRICE! " : "") + (r.winner ? "🏆 You won this round!" : r.rank ? "You were #" + r.rank + " closest" : st.settings.mode === "classic" && r.over ? "😬 Over the price — no points" : "") + "</div>";
          html += '<div class="pts">+' + r.points + " pts</div>";
        } else html += '<div class="mine">You joined after this round started.</div>';
        if (mine) html += '<div class="mine">Total: <b>' + mine.score + " pts</b></div>";
        html += rankBanner() + '<p class="lead wait-dots">' + (st.phase === "board" ? "Leaderboard is on the TV" : "Watch the TV for the reveal") + "</p>" + miniBoard() + "</div></div>";
        app.innerHTML = html;
        return;
      }
      if (st.phase === "final") {
        var sp = sortedPlayers(), idx = -1;
        sp.forEach(function (p, i) { if (p.id === me.id) idx = i; });
        app.innerHTML = '<div class="ph">' + head() + '<div class="result"><div style="font-size:4rem">' + (idx === 0 ? "👑" : "🎄") + '</div><h2 style="margin:0">' + (idx === 0 ? "You won!" : "Game over!") + "</h2>" +
          (idx >= 0 ? '<div class="mine">You finished <b>#' + (idx + 1) + "</b> of " + sp.length + " with <b>" + sp[idx].score + " pts</b></div>" : "") +
          rankBanner() + '<p class="lead wait-dots">Waiting for the host to play again</p>' + miniBoard() + "</div></div>";
        return;
      }
    }

    // auto-rejoin if this phone already joined this room
    if (room && me.room === room && me.name) { joined = true; connect(); }
    else if (room) { connect(); }
    render();
  }

  var params = new URLSearchParams(location.search);
  if (params.has("room")) Player(params.get("room"));
  else Host();
})();
