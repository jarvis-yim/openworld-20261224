'use strict';
/* Emberfall Vale — game state, input, movement, driving, tasks and sound.
   Cross the valley on foot or by trail cart, following the gold road route
   through five tasks that end at the Ember Shrine. */
(function () {
  var OW = window.OW;
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');

  var QUESTS = [
    {
      name: 'Gather the Sun Shards', reward: 60,
      text: function (g) {
        return 'Three sun shards fell across the vale. Gather them all (' +
          g.shardsHeld + ' / 3) — follow the gold star.';
      },
      target: function () {
        var best = null, bd = 1e18;
        OW.shards.forEach(function (s) {
          if (s.taken) return;
          var d = OW.dist(G.player.x, G.player.y, s.x, s.y);
          if (d < bd) { bd = d; best = s; }
        });
        return best ? { x: best.x, y: best.y, label: best.name, radius: 52 } : null;
      }
    },
    {
      name: "Deliver the Keeper's Parcel", reward: 80,
      text: function () {
        return 'Carry the parcel east along the coast road to Gullcry Lighthouse. ' +
          'The trail cart is quicker.';
      },
      target: function () {
        var l = OW.landmark('lighthouse');
        return { x: l.x, y: l.y + 30, label: 'Gullcry Lighthouse', radius: 130 };
      }
    },
    {
      name: 'Star Chart for the Observatory', reward: 100,
      text: function () {
        return "Take the keeper's star chart north past Ember Keep to the " +
          'Starfall Observatory in the snow.';
      },
      target: function () {
        var l = OW.landmark('observatory');
        return { x: l.x, y: l.y + 40, label: 'Starfall Observatory', radius: 140 };
      }
    },
    {
      name: 'Drive to Mirror Lake Harbor', reward: 120,
      text: function () {
        return 'Press E beside the trail cart, drive the south road to Mirror ' +
          'Lake Harbor, and arrive in the cart.';
      },
      target: function () {
        var l = OW.landmark('harbor');
        return { x: l.x, y: l.y - 20, label: 'Mirror Lake Harbor', radius: 165, requireCart: true };
      }
    },
    {
      name: 'Light the Ember Shrine', reward: 150,
      text: function () {
        return 'Carry the harbor ember east to the Ember Shrine and set its ' +
          'crystal burning again.';
      },
      target: function () {
        var l = OW.landmark('shrine');
        return { x: l.x, y: l.y + 20, label: 'Ember Shrine', radius: 125 };
      }
    }
  ];

  var G = {
    screen: 'title',           /* title | play | win */
    paused: false, help: false, showMap: false,
    time: 0, elapsed: 0, clock: 9.6,
    cam: { x: 510, y: 920 },
    player: {
      x: OW.spawn.x, y: OW.spawn.y, vx: 0, vy: 0,
      angle: -Math.PI / 2, flip: 1, walkPhase: 0, moving: false
    },
    cart: { x: OW.cartSpawn.x, y: OW.cartSpawn.y, vx: 0, vy: 0, angle: -0.35, wheelRot: 0 },
    inCart: false,
    questIdx: 0, questTitle: '', questText: '', questNames: QUESTS.map(function (q) { return q.name; }),
    target: null, route: [], routeDist: 0, routeTimer: 0,
    coins: 0, score: 0, shardsHeld: 0,
    hearts: 5, maxHearts: 5, stamina: 100, staminaDelay: 0,
    hurtFlash: 0, invuln: 0, speedKmh: 0,
    zone: 'Emberbrook Village', zoneTimer: 0,
    waypoint: null, toast: null, banner: null,
    particles: [], floaters: [],
    shrineLit: false, muted: false, shotMode: false, dustTimer: 0
  };

  /* --------------------------------------------------------------- audio */
  var audioCtx = null, masterGain = null;
  function initAudio() {
    if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.16;
      masterGain.connect(audioCtx.destination);
    } catch (e) { audioCtx = null; }
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!audioCtx || G.muted) return;
    var t0 = audioCtx.currentTime + (delay || 0);
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.5, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(masterGain);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  function sfx(name) {
    if (name === 'coin') tone(1180 + Math.random() * 240, 0.14, 'triangle', 0.35, 1760);
    else if (name === 'shard') { tone(880, 0.3, 'sine', 0.5, 1320); tone(1320, 0.4, 'sine', 0.4, 1760, 0.1); }
    else if (name === 'quest') {
      [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.34, 'triangle', 0.5, null, i * 0.11); });
    } else if (name === 'hurt') tone(220, 0.22, 'sawtooth', 0.32, 110);
    else if (name === 'cart') { tone(392, 0.16, 'triangle', 0.45); tone(587, 0.2, 'triangle', 0.45, null, 0.1); }
    else if (name === 'click') tone(740, 0.08, 'triangle', 0.3);
    else if (name === 'heart') { tone(659, 0.2, 'sine', 0.45, 988); }
    else if (name === 'win') {
      [523, 659, 784, 1046, 784, 1046, 1318].forEach(function (f, i) {
        tone(f, 0.42, 'triangle', 0.5, null, i * 0.14);
      });
    }
  }

  /* ------------------------------------------------------------- helpers */
  function toast(text, dur) { G.toast = { text: text, t: dur || 3.4 }; }
  function banner(title, sub, dur) {
    G.banner = { title: title, sub: sub, t: dur || 3.6, max: dur || 3.6 };
  }
  function burst(x, y, color, n, speed) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = (0.3 + Math.random() * 0.7) * (speed || 130);
      G.particles.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 46,
        r: 3 + Math.random() * 4.5, life: 0.75, maxLife: 0.75,
        color: color, grow: false
      });
    }
  }
  function floater(x, y, text, color) {
    G.floaters.push({ x: x, y: y, text: text, color: color || '#ffd76a', t: 1.25 });
  }
  function blocked(x, y, r) {
    if (x < 46 + r || x > OW.W - 46 - r || y < 46 + r || y > OW.H - 46 - r) return true;
    if (OW.isWater(x, y)) return true;
    for (var i = 0; i < OW.colliders.length; i++) {
      var c = OW.colliders[i];
      if (Math.abs(c.x - x) > c.r + r || Math.abs(c.y - y) > c.r + r) continue;
      if (OW.dist(x, y, c.x, c.y) < c.r + r) return true;
    }
    return false;
  }
  function moveEntity(e, vx, vy, dt, r) {
    var nx = e.x + vx * dt;
    if (!blocked(nx, e.y, r)) e.x = nx; else vx = 0;
    var ny = e.y + vy * dt;
    if (!blocked(e.x, ny, r)) e.y = ny; else vy = 0;
    /* push out of any collider we still overlap, so nothing can wedge
       the hero or the cart in place against a tree or a house corner */
    for (var i = 0; i < OW.colliders.length; i++) {
      var c = OW.colliders[i];
      var dx = e.x - c.x, dy = e.y - c.y;
      var d = Math.hypot(dx, dy), min = c.r + r;
      if (d > 0.01 && d < min) {
        var px = c.x + dx / d * min, py = c.y + dy / d * min;
        if (!OW.isWater(px, py) && px > 50 && px < OW.W - 50 && py > 50 && py < OW.H - 50) {
          e.x = px; e.y = py;
        }
      }
    }
    return { vx: vx, vy: vy };
  }

  function refreshQuest() {
    if (G.questIdx >= QUESTS.length) {
      G.questTitle = 'Free Roam';
      G.questText = 'Every task is done. Explore the vale, gather the remaining coins, visit old friends.';
      G.target = null;
      G.route = [];
      G.routeDist = 0;
      return;
    }
    var q = QUESTS[G.questIdx];
    G.questTitle = q.name;
    G.questText = q.text(G);
    G.target = q.target();
    updateRoute();
  }
  function updateRoute() {
    if (!G.target) { G.route = []; G.routeDist = 0; return; }
    G.route = OW.routeTo(G.player.x, G.player.y, G.target.x, G.target.y);
    G.routeDist = OW.routeLength(G.route);
  }

  function completeQuest() {
    var q = QUESTS[G.questIdx];
    G.score += q.reward;
    burst(G.player.x, G.player.y - 40, 'rgba(255,205,80,A)', 34, 190);
    burst(G.player.x, G.player.y - 40, 'rgba(127,208,160,A)', 18, 140);
    floater(G.player.x, G.player.y - 96, '+' + q.reward + '  TASK COMPLETE', '#ffd76a');
    G.questIdx++;
    if (G.questIdx >= QUESTS.length) {
      G.shrineLit = true;
      banner('TASK COMPLETE  +' + q.reward, 'The Ember Shrine burns bright again!', 4.2);
      sfx('win');
      refreshQuest();
      setTimeout(function () { if (G.screen === 'play') G.screen = 'win'; }, 1500);
    } else {
      banner('TASK COMPLETE  +' + q.reward, 'Next: ' + QUESTS[G.questIdx].name, 3.8);
      sfx('quest');
      refreshQuest();
      toast('New task: ' + QUESTS[G.questIdx].name, 4);
    }
  }

  /* ---------------------------------------------------------------- input */
  var keys = {};
  function isDown() {
    for (var i = 0; i < arguments.length; i++) if (keys[arguments[i]]) return true;
    return false;
  }
  function startGame() {
    initAudio();
    if (G.screen === 'title') {
      G.screen = 'play';
      sfx('quest');
      banner('EMBERFALL VALE', 'Task 1: ' + QUESTS[0].name, 3.4);
      toast('Follow the gold route. Press M for the world map.', 4.2);
      refreshQuest();
    } else if (G.screen === 'win') {
      G.screen = 'play';
      toast('Free roam — the vale is yours.', 3.4);
    }
  }
  function resetGame() {
    OW.coins.forEach(function (c) { c.taken = false; });
    OW.shards.forEach(function (s) { s.taken = false; });
    OW.heartPickups.forEach(function (h) { h.taken = false; });
    G.player.x = OW.spawn.x; G.player.y = OW.spawn.y;
    G.player.vx = 0; G.player.vy = 0;
    G.cart.x = OW.cartSpawn.x; G.cart.y = OW.cartSpawn.y;
    G.cart.vx = 0; G.cart.vy = 0; G.cart.angle = -0.35;
    G.inCart = false;
    G.questIdx = 0; G.coins = 0; G.score = 0; G.shardsHeld = 0;
    G.hearts = G.maxHearts; G.stamina = 100; G.elapsed = 0; G.clock = 9.6;
    G.shrineLit = false; G.waypoint = null; G.particles = []; G.floaters = [];
    G.screen = 'play'; G.showMap = false; G.paused = false; G.help = false;
    snapCamera();
    refreshQuest();
    banner('EMBERFALL VALE', 'Task 1: ' + QUESTS[0].name, 3.4);
  }
  function toggleCart() {
    if (G.screen !== 'play' || G.paused || G.help || G.showMap) return;
    if (G.inCart) {
      var side = G.cart.angle + Math.PI / 2;
      var spots = [side, side + Math.PI, G.cart.angle + Math.PI];
      for (var i = 0; i < spots.length; i++) {
        var nx = G.cart.x + Math.cos(spots[i]) * 62;
        var ny = G.cart.y + Math.sin(spots[i]) * 62;
        if (!blocked(nx, ny, 14)) {
          G.player.x = nx; G.player.y = ny;
          break;
        }
      }
      G.inCart = false;
      G.cart.vx = 0; G.cart.vy = 0;
      G.player.vx = 0; G.player.vy = 0;
      sfx('cart');
      toast('You hop out of the trail cart.', 2.2);
    } else if (OW.dist(G.player.x, G.player.y, G.cart.x, G.cart.y) < 105) {
      G.inCart = true;
      G.player.x = G.cart.x; G.player.y = G.cart.y;
      sfx('cart');
      toast('Driving the trail cart — WASD to drive, E to hop out.', 3.2);
      burst(G.cart.x, G.cart.y - 10, 'rgba(220,200,160,A)', 10, 70);
    } else {
      toast('The trail cart is marked by a brown square on the map (M).', 3);
    }
    updateRoute();
  }

  window.addEventListener('keydown', function (ev) {
    var k = ev.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) ev.preventDefault();
    if (ev.repeat) { keys[k] = true; return; }
    keys[k] = true;
    initAudio();
    if (k === 'enter') { startGame(); return; }
    if (G.screen === 'win' && k === 'r') { resetGame(); return; }
    if (G.screen !== 'play') return;
    if (k === 'e') toggleCart();
    else if (k === 'm') {
      G.showMap = !G.showMap;
      if (G.showMap) updateRoute();
      sfx('click');
    } else if (k === 'h') { G.help = !G.help; sfx('click'); }
    else if (k === 'p') { G.paused = !G.paused; if (G.paused) G.help = false; }
    else if (k === 'escape') {
      if (G.showMap) G.showMap = false;
      else if (G.help) G.help = false;
      else G.paused = !G.paused;
    } else if (k === 'n') {
      G.muted = !G.muted;
      toast(G.muted ? 'Sound off.' : 'Sound on.', 1.8);
    }
  });
  window.addEventListener('keyup', function (ev) {
    keys[ev.key.toLowerCase()] = false;
  });
  canvas.addEventListener('pointerdown', function (ev) {
    initAudio();
    if (G.screen === 'title' || G.screen === 'win') { startGame(); return; }
    if (G.screen !== 'play' || G.paused || G.help) return;
    var rect = canvas.getBoundingClientRect();
    var sx = (ev.clientX - rect.left) / rect.width * OW.VW;
    var sy = (ev.clientY - rect.top) / rect.height * OW.VH;
    var wx, wy;
    /* clicking the minimap plants the flag there instead */
    if (!G.showMap && sx > OW.VW - 252 && sx < OW.VW - 26 && sy > 48 && sy < 200) {
      wx = (sx - (OW.VW - 252)) / 226 * OW.W;
      wy = (sy - 48) / 152 * OW.H;
    } else if (G.showMap) {
      if (sx < 92 || sx > 856 || sy < 132 || sy > 654) return;
      wx = (sx - 92) / 764 * OW.W;
      wy = (sy - 132) / 522 * OW.H;
    } else {
      wx = G.cam.x + sx;
      wy = G.cam.y + sy;
    }
    G.waypoint = {
      x: OW.clamp(wx, 60, OW.W - 60),
      y: OW.clamp(wy, 60, OW.H - 60)
    };
    sfx('click');
    toast('Waypoint planted — ' +
      Math.round(OW.dist(G.player.x, G.player.y, G.waypoint.x, G.waypoint.y) / 10) +
      ' m away. ' + OW.zoneAt(G.waypoint.x, G.waypoint.y) + '.', 2.8);
  });

  /* --------------------------------------------------------------- update */
  function inputVector() {
    var x = 0, y = 0;
    if (isDown('a', 'arrowleft')) x -= 1;
    if (isDown('d', 'arrowright')) x += 1;
    if (isDown('w', 'arrowup')) y -= 1;
    if (isDown('s', 'arrowdown')) y += 1;
    if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    return { x: x, y: y };
  }

  function updatePlayer(dt) {
    var input = inputVector();
    var p = G.player;
    if (G.inCart) {
      var c = G.cart;
      var maxSpeed = 468;
      var tx = input.x * maxSpeed, ty = input.y * maxSpeed;
      var grip = 1 - Math.exp(-dt * (input.x || input.y ? 2.6 : 3.4));
      c.vx += (tx - c.vx) * grip;
      c.vy += (ty - c.vy) * grip;
      var moved = moveEntity(c, c.vx, c.vy, dt, 26);
      c.vx = moved.vx; c.vy = moved.vy;
      var speed = Math.hypot(c.vx, c.vy);
      if (speed > 24) {
        var want = Math.atan2(c.vy, c.vx);
        var diff = want - c.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        c.angle += diff * Math.min(1, dt * 7);
      }
      c.wheelRot += speed * dt / 19;
      p.x = c.x; p.y = c.y;
      p.angle = c.angle;
      p.flip = Math.cos(c.angle) < 0 ? -1 : 1;
      p.moving = speed > 24;
      G.speedKmh = speed / 14;
      G.dustTimer -= dt;
      if (speed > 170 && G.dustTimer <= 0) {
        G.dustTimer = 0.045;
        G.particles.push({
          x: c.x - Math.cos(c.angle) * 44 + (Math.random() - 0.5) * 34,
          y: c.y - Math.sin(c.angle) * 44 + 14 + (Math.random() - 0.5) * 16,
          vx: -c.vx * 0.14 + (Math.random() - 0.5) * 30,
          vy: -14 - Math.random() * 22,
          r: 6 + Math.random() * 7, life: 0.8, maxLife: 0.8,
          color: 'rgba(216,196,158,A)', grow: true
        });
      }
      G.stamina = Math.min(100, G.stamina + dt * 14);
      return;
    }
    var sprinting = isDown('shift') && (input.x || input.y) && G.stamina > 1;
    var speedCap = sprinting ? 322 : 218;
    if (sprinting) {
      G.stamina = Math.max(0, G.stamina - dt * 27);
      G.staminaDelay = 0.7;
    } else {
      G.staminaDelay -= dt;
      if (G.staminaDelay <= 0) G.stamina = Math.min(100, G.stamina + dt * 19);
    }
    var ease = 1 - Math.exp(-dt * 11);
    p.vx += (input.x * speedCap - p.vx) * ease;
    p.vy += (input.y * speedCap - p.vy) * ease;
    var res = moveEntity(p, p.vx, p.vy, dt, 14);
    p.vx = res.vx; p.vy = res.vy;
    var spd = Math.hypot(p.vx, p.vy);
    p.moving = spd > 22;
    if (p.moving) {
      p.walkPhase += dt * (sprinting ? 13.5 : 10);
      p.angle = Math.atan2(p.vy, p.vx);
      if (Math.abs(p.vx) > 18) p.flip = p.vx < 0 ? -1 : 1;
    }
    G.speedKmh = spd / 14;
  }

  function updateWanderers(dt) {
    function wander(e, speed, radius) {
      e.wait -= dt;
      var d = OW.dist(e.x, e.y, e.tx, e.ty);
      if (d < 14 || e.wait < -7) {
        e.moving = false;
        if (e.wait <= 0) {
          var a = Math.random() * Math.PI * 2;
          var r = Math.random() * radius;
          var nx = e.hx + Math.cos(a) * r, ny = e.hy + Math.sin(a) * r * 0.72;
          if (!blocked(nx, ny, 12)) { e.tx = nx; e.ty = ny; }
          e.wait = 1.6 + Math.random() * 3.4;
        }
        return;
      }
      var ux = (e.tx - e.x) / d, uy = (e.ty - e.y) / d;
      var res = moveEntity(e, ux * speed, uy * speed, dt, 12);
      e.moving = Math.hypot(res.vx, res.vy) > 4;
      if (e.moving) {
        e.phase += dt * 8.5;
        if (Math.abs(ux) > 0.25) e.flip = ux < 0 ? -1 : 1;
      }
    }
    OW.npcs.forEach(function (n) { wander(n, 56, 210); });
    OW.animals.forEach(function (a) { wander(a, a.kind === 'deer' ? 74 : 34, a.kind === 'deer' ? 260 : 150); });
    OW.birds.forEach(function (b) {
      b.x += b.speed * dt;
      b.y += Math.sin(G.time * 0.7 + b.phase) * 9 * dt;
      if (b.x > OW.W + 80) { b.x = -80; b.y = 140 + Math.random() * 1900; }
    });
  }

  function updatePickupsAndHazards() {
    var p = G.player;
    var reach = G.inCart ? 56 : 38;
    OW.coins.forEach(function (coin) {
      if (coin.taken) return;
      if (OW.dist(p.x, p.y, coin.x, coin.y) < reach) {
        coin.taken = true;
        G.coins++;
        G.score += 5;
        floater(coin.x, coin.y - 26, '+5', '#ffd76a');
        burst(coin.x, coin.y - 8, 'rgba(255,215,106,A)', 7, 80);
        sfx('coin');
      }
    });
    OW.shards.forEach(function (shard) {
      if (shard.taken) return;
      if (OW.dist(p.x, p.y, shard.x, shard.y) < reach + 14) {
        shard.taken = true;
        G.shardsHeld++;
        G.score += 25;
        burst(shard.x, shard.y - 18, 'rgba(255,184,77,A)', 26, 160);
        floater(shard.x, shard.y - 64, shard.name + '  +25', '#ffb84d');
        sfx('shard');
        if (G.questIdx === 0) {
          if (G.shardsHeld >= 3) completeQuest();
          else {
            toast('Sun shard gathered (' + G.shardsHeld + ' / 3). The route now points to the next.', 3.6);
            refreshQuest();
          }
        }
      }
    });
    OW.heartPickups.forEach(function (hp) {
      if (hp.taken || G.hearts >= G.maxHearts) return;
      if (OW.dist(p.x, p.y, hp.x, hp.y) < reach + 6) {
        hp.taken = true;
        G.hearts++;
        floater(hp.x, hp.y - 40, '+1 heart', '#ff8fa3');
        burst(hp.x, hp.y - 14, 'rgba(255,143,163,A)', 14, 100);
        sfx('heart');
      }
    });
    if (!G.inCart && G.invuln <= 0) {
      for (var i = 0; i < OW.brambles.length; i++) {
        var b = OW.brambles[i];
        if (OW.dist(p.x, p.y, b.x, b.y) < b.r * 0.82) {
          G.hearts--;
          G.invuln = 1.7;
          G.hurtFlash = 1;
          var a = Math.atan2(p.y - b.y, p.x - b.x);
          p.vx = Math.cos(a) * 330;
          p.vy = Math.sin(a) * 330;
          burst(p.x, p.y - 30, 'rgba(122,61,138,A)', 16, 130);
          sfx('hurt');
          if (G.hearts <= 0) {
            G.hearts = G.maxHearts;
            G.coins = Math.max(0, G.coins - 20);
            p.x = OW.spawn.x; p.y = OW.spawn.y;
            p.vx = 0; p.vy = 0;
            snapCamera();
            banner('YOU WAKE AT EMBERBROOK', 'The brambles got you — 20 coins lighter, but alive.', 3.8);
            refreshQuest();
          } else {
            toast('Ouch — bramble thicket! ' + G.hearts + ' hearts left.', 2.6);
            floater(p.x, p.y - 88, '-1 heart', '#ff8fa3');
          }
          break;
        }
      }
    }
    if (G.waypoint && OW.dist(p.x, p.y, G.waypoint.x, G.waypoint.y) < 46) {
      floater(G.waypoint.x, G.waypoint.y - 70, 'Waypoint reached', '#7fd0c9');
      burst(G.waypoint.x, G.waypoint.y - 20, 'rgba(127,208,201,A)', 16, 110);
      G.waypoint = null;
      sfx('click');
    }
    /* task arrival */
    if (G.target && G.questIdx > 0 && G.questIdx < QUESTS.length) {
      var d = OW.dist(p.x, p.y, G.target.x, G.target.y);
      if (d < G.target.radius && (!G.target.requireCart || G.inCart)) {
        completeQuest();
      } else if (d < G.target.radius && G.target.requireCart && !G.inCart) {
        if (!G.toast || G.toast.t <= 0) {
          toast('You are at the harbor — but the task says arrive in the trail cart!', 3);
        }
      }
    }
  }

  function snapCamera() {
    G.cam.x = OW.clamp(G.player.x - OW.VW / 2, 0, OW.W - OW.VW);
    G.cam.y = OW.clamp(G.player.y - OW.VH / 2, 0, OW.H - OW.VH);
  }
  function updateCamera(dt) {
    var lookX = (G.inCart ? G.cart.vx : G.player.vx) * 0.34;
    var lookY = (G.inCart ? G.cart.vy : G.player.vy) * 0.34;
    var tx = OW.clamp(G.player.x + lookX - OW.VW / 2, 0, OW.W - OW.VW);
    var ty = OW.clamp(G.player.y + lookY - OW.VH / 2, 0, OW.H - OW.VH);
    var ease = 1 - Math.exp(-dt * 4.2);
    G.cam.x += (tx - G.cam.x) * ease;
    G.cam.y += (ty - G.cam.y) * ease;
  }

  function update(dt) {
    G.time += dt;
    if (G.toast) { G.toast.t -= dt; if (G.toast.t <= 0) G.toast = null; }
    if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
    G.hurtFlash = Math.max(0, G.hurtFlash - dt * 2.2);
    G.invuln = Math.max(0, G.invuln - dt);
    G.particles = G.particles.filter(function (p) {
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += (p.grow ? -12 : 190) * dt;
      p.vx *= (1 - dt * 1.6);
      return p.life > 0;
    });
    G.floaters = G.floaters.filter(function (f) {
      f.t -= dt; f.y -= dt * 42;
      return f.t > 0;
    });

    if (G.screen === 'title') {
      updateWanderers(dt);
      G.cam.x = OW.clamp(1150 - OW.VW / 2 + Math.sin(G.time * 0.07) * 130, 0, OW.W - OW.VW);
      G.cam.y = OW.clamp(1280 - OW.VH / 2 + Math.cos(G.time * 0.05) * 70, 0, OW.H - OW.VH);
      G.routeTimer -= dt;
      if (G.routeTimer <= 0) { G.routeTimer = 0.6; updateRoute(); }
      return;
    }
    if (G.screen !== 'play' || G.paused || G.help || G.showMap) return;

    G.elapsed += dt;
    G.clock += dt / 90;   /* one vale hour every ninety seconds */
    if (!G.shotMode) {
      updatePlayer(dt);
      updateWanderers(dt);
      updatePickupsAndHazards();
      updateCamera(dt);
    }
    G.routeTimer -= dt;
    if (G.routeTimer <= 0) {
      G.routeTimer = 0.35;
      if (G.questIdx === 0) refreshQuest(); else updateRoute();
    }
    var zone = OW.zoneAt(G.player.x, G.player.y);
    G.zoneTimer -= dt;
    if (zone !== G.zone) {
      G.zone = zone;
      if (G.elapsed > 3 && G.zoneTimer <= 0 && !G.shotMode) {
        toast('— ' + zone + ' —', 2.4);
        G.zoneTimer = 7;
      }
    }
  }

  function draw() {
    OW.renderWorld(ctx, G);
    if (G.screen === 'title') {
      OW.drawStart(ctx, G);
    } else {
      OW.drawHud(ctx, G);
      if (G.showMap) OW.drawFullMap(ctx, G);
      else if (G.help || G.paused) OW.drawHelp(ctx, G);
      if (G.screen === 'win') OW.drawWin(ctx, G);
    }
  }

  var lastTs = 0;
  function frame(ts) {
    var dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------- shot staging */
  function placeNpcs() {
    var spots = [[1062, 1338], [1248, 1218], [1256, 1512], [990, 1288], [1448, 1318], [1108, 1172]];
    spots.forEach(function (s, i) {
      var n = OW.npcs[i];
      n.x = s[0]; n.y = s[1]; n.tx = s[0]; n.ty = s[1];
      n.hx = s[0]; n.hy = s[1]; n.wait = 99; n.moving = i % 2 === 0;
      n.flip = i % 3 === 0 ? -1 : 1;
    });
  }
  function stageShot(n) {
    G.shotMode = true;
    G.screen = 'play';
    G.paused = false; G.help = false; G.showMap = false;
    G.hearts = 5; G.stamina = 88; G.hurtFlash = 0;
    G.particles = []; G.floaters = []; G.banner = null; G.waypoint = null;
    OW.coins.forEach(function (c, i) { c.taken = i % 3 === 0; });
    OW.heartPickups.forEach(function (h) { h.taken = false; });
    placeNpcs();
    if (n === 1) {
      G.questIdx = 0; G.shardsHeld = 1;
      OW.shards[0].taken = true; OW.shards[1].taken = false; OW.shards[2].taken = false;
      G.coins = 128; G.score = 640; G.elapsed = 754; G.clock = 10.4;
      G.inCart = false; G.speedKmh = 0;
      G.player.x = 1122; G.player.y = 1448; G.player.flip = 1;
      G.player.angle = -0.5; G.player.moving = true; G.player.walkPhase = 2.2;
      G.cart.x = OW.cartSpawn.x; G.cart.y = OW.cartSpawn.y; G.cart.angle = -0.35;
      G.cam.x = 545; G.cam.y = 935;
      toast('Mira: The sun shards fell across the whole vale!', 30);
    } else if (n === 2) {
      G.questIdx = 1; G.shardsHeld = 3;
      OW.shards.forEach(function (s) { s.taken = true; });
      G.coins = 214; G.score = 1180; G.elapsed = 1246; G.clock = 11.8;
      G.inCart = false; G.speedKmh = 13;
      G.player.x = 1746; G.player.y = 1306; G.player.flip = 1;
      G.player.angle = 0.08; G.player.moving = true; G.player.walkPhase = 4.1;
      G.cart.x = OW.cartSpawn.x; G.cart.y = OW.cartSpawn.y; G.cart.angle = -0.35;
      G.cam.x = 1106; G.cam.y = 934;
      var deer = OW.animals[9];
      deer.x = 2012; deer.y = 1152; deer.tx = deer.x; deer.ty = deer.y; deer.flip = -1; deer.moving = false;
      var deer2 = OW.animals[10];
      deer2.x = 2182; deer2.y = 1212; deer2.tx = deer2.x; deer2.ty = deer2.y; deer2.flip = -1;
      toast('Parcel secured — east over the river bridge to the lighthouse.', 30);
    } else if (n === 3) {
      G.questIdx = 1; G.shardsHeld = 3;
      OW.shards.forEach(function (s) { s.taken = true; });
      G.coins = 246; G.score = 1320; G.elapsed = 1492; G.clock = 14.6;
      G.inCart = true; G.speedKmh = 33;
      G.cart.x = 2968; G.cart.y = 1948; G.cart.angle = 0.16; G.cart.wheelRot = 2.4;
      G.player.x = G.cart.x; G.player.y = G.cart.y;
      G.player.angle = 0.16; G.player.flip = 1; G.player.moving = true;
      G.cam.x = 2380; G.cam.y = 1545;
      for (var i = 0; i < 16; i++) {
        G.particles.push({
          x: G.cart.x - 52 - i * 13, y: G.cart.y + 16 + Math.sin(i * 1.7) * 13,
          vx: -30, vy: -10, r: 7 + i * 0.8, life: 0.85, maxLife: 0.85,
          color: 'rgba(216,196,158,A)', grow: true
        });
      }
      toast('Trail cart at full trot — Gullcry Lighthouse ahead!', 30);
    } else if (n === 4) {
      G.questIdx = 4; G.shardsHeld = 3;
      OW.shards.forEach(function (s) { s.taken = true; });
      G.coins = 312; G.score = 1890; G.elapsed = 2318; G.clock = 15.3;
      G.inCart = false; G.speedKmh = 0;
      G.player.x = 1900; G.player.y = 2032; G.player.flip = 1; G.player.moving = false;
      G.cart.x = 1808; G.cart.y = 2002; G.cart.angle = 0.5;
      G.cam.x = 1260; G.cam.y = 1680;
      G.showMap = true;
      G.toast = null;
    }
    G.zone = OW.zoneAt(G.player.x, G.player.y);
    refreshQuest();
    G.routeTimer = 99;
  }

  /* ----------------------------------------------------------------- boot */
  refreshQuest();
  var params = new URLSearchParams(window.location.search);
  var shot = parseInt(params.get('shot') || '0', 10);
  if (shot >= 1 && shot <= 4) stageShot(shot);
  window.__ow = {
    G: G, stageShot: stageShot, startGame: startGame, resetGame: resetGame,
    quests: QUESTS, refreshQuest: refreshQuest
  };
  requestAnimationFrame(frame);
})();
