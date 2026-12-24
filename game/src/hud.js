'use strict';
/* Emberfall Vale — HUD, minimap, full world map and overlay screens.
   The task panel, hearts, coins, stamina, zone and clock stay readable at
   a glance; the minimap and the M-key map both draw the gold road route. */
(function () {
  var OW = window.OW;
  var VW = OW.VW, VH = OW.VH;
  var FONT = '"Trebuchet MS", Verdana, sans-serif';

  function panel(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill || 'rgba(22,38,31,0.86)';
    OW.rr(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,106,0.65)'; ctx.lineWidth = 2;
    OW.rr(ctx, x, y, w, h, 14); ctx.stroke();
  }
  function text(ctx, str, x, y, size, color, align, weight) {
    ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT;
    ctx.fillStyle = color || '#fff6df';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }
  function wrap(ctx, str, x, y, maxW, size, color, lineH) {
    ctx.font = '600 ' + size + 'px ' + FONT;
    var words = str.split(' '), line = '', lines = [];
    words.forEach(function (word) {
      var trial = line ? line + ' ' + word : word;
      if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = word; }
      else line = trial;
    });
    if (line) lines.push(line);
    lines.forEach(function (l, i) { text(ctx, l, x, y + i * lineH, size, color, 'left', 600); });
    return lines.length;
  }
  function clockText(clock) {
    var h = Math.floor(clock % 24), m = Math.floor((clock % 1) * 60);
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }
  function timeText(sec) {
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  OW.clockText = clockText;
  OW.timeText = timeText;

  /* ------------------------------------------------------------ map core */
  function drawMap(ctx, G, x, y, w, h, full) {
    var sx = w / OW.W, sy = h / OW.H;
    function mx(wx) { return x + wx * sx; }
    function my(wy) { return y + wy * sy; }
    ctx.save();
    OW.rr(ctx, x, y, w, h, full ? 12 : 10);
    ctx.clip();
    ctx.fillStyle = '#7fb069';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#e8f0f2';
    ctx.fillRect(x, y, w, 560 * sy);
    ctx.fillStyle = 'rgba(46,94,62,0.75)';
    ctx.beginPath(); ctx.ellipse(mx(430), my(980), 560 * sx, 760 * sy, 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dcb877';
    ctx.beginPath(); ctx.ellipse(mx(3320), my(2050), 820 * sx, 640 * sy, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(150,190,96,0.7)';
    ctx.beginPath(); ctx.ellipse(mx(2620), my(1020), 720 * sx, 520 * sy, 0, 0, Math.PI * 2); ctx.fill();
    /* river and lake */
    ctx.strokeStyle = '#3f96b8';
    ctx.lineWidth = Math.max(3, 88 * sx);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    OW.river.forEach(function (p, i) {
      if (i === 0) ctx.moveTo(mx(p[0]), my(p[1])); else ctx.lineTo(mx(p[0]), my(p[1]));
    });
    ctx.stroke();
    ctx.fillStyle = '#3f96b8';
    ctx.beginPath(); ctx.ellipse(mx(OW.lake.x), my(OW.lake.y), OW.lake.rx * sx, OW.lake.ry * sy, 0, 0, Math.PI * 2); ctx.fill();
    /* roads */
    ctx.strokeStyle = '#e6cf9e';
    ctx.lineWidth = full ? 5 : 3;
    OW.roads.forEach(function (road) {
      ctx.beginPath();
      road.forEach(function (p, i) {
        if (i === 0) ctx.moveTo(mx(p[0]), my(p[1])); else ctx.lineTo(mx(p[0]), my(p[1]));
      });
      ctx.stroke();
    });
    /* gold route */
    if (G.route && G.route.length > 1) {
      ctx.strokeStyle = '#ffb81e';
      ctx.lineWidth = full ? 6 : 4;
      ctx.setLineDash(full ? [13, 9] : [7, 5]);
      ctx.lineDashOffset = -G.time * 26;
      ctx.beginPath();
      G.route.forEach(function (p, i) {
        if (i === 0) ctx.moveTo(mx(p.x), my(p.y)); else ctx.lineTo(mx(p.x), my(p.y));
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }
    /* landmarks */
    OW.landmarks.forEach(function (l) {
      var lx = mx(l.x), ly = my(l.y);
      ctx.fillStyle = 'rgba(24,36,30,0.9)';
      ctx.beginPath(); ctx.arc(lx, ly, full ? 13 : 8.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = l.color;
      ctx.beginPath(); ctx.arc(lx, ly, full ? 10.5 : 6.5, 0, Math.PI * 2); ctx.fill();
      text(ctx, l.short.charAt(0), lx, ly + 0.5, full ? 13 : 9, '#22301f', 'center', 900);
      if (full) {
        ctx.font = '700 15px ' + FONT;
        var tw = ctx.measureText(l.short).width + 12;
        var labelX = Math.min(Math.max(lx, x + tw / 2 + 3), x + w - tw / 2 - 3);
        if (l.id === 'harbor') labelX -= 54;
        var labelY = ly - 24 < y + 14 ? ly + 26 : ly - 24;
        ctx.fillStyle = 'rgba(24,36,30,0.85)';
        OW.rr(ctx, labelX - tw / 2, labelY - 11, tw, 22, 6); ctx.fill();
        text(ctx, l.short, labelX, labelY + 0.5, 15, '#fff6df', 'center', 700);
      }
    });
    /* cart */
    ctx.fillStyle = '#8a5a30';
    ctx.strokeStyle = '#fff6df'; ctx.lineWidth = 1.8;
    var cartS = full ? 13 : 9;
    ctx.fillRect(mx(G.cart.x) - cartS / 2, my(G.cart.y) - cartS / 2, cartS, cartS);
    ctx.strokeRect(mx(G.cart.x) - cartS / 2, my(G.cart.y) - cartS / 2, cartS, cartS);
    /* waypoint */
    if (G.waypoint) {
      ctx.fillStyle = '#7fd0c9';
      ctx.beginPath(); ctx.arc(mx(G.waypoint.x), my(G.waypoint.y), full ? 8 : 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#17454a'; ctx.lineWidth = 2; ctx.stroke();
    }
    /* quest target star */
    if (G.target) {
      var pulse = 1 + Math.sin(G.time * 4.2) * 0.18;
      ctx.fillStyle = '#ffd76a';
      ctx.strokeStyle = '#9a6d10'; ctx.lineWidth = 2;
      OW.starPath(ctx, mx(G.target.x), my(G.target.y), (full ? 17 : 12) * pulse, G.time * 0.8);
      ctx.fill(); ctx.stroke();
    }
    /* player arrow */
    var px = mx(G.player.x), py = my(G.player.y);
    var ang = G.inCart ? G.cart.angle : G.player.angle;
    ctx.save();
    ctx.translate(px, py); ctx.rotate(ang);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#17402f'; ctx.lineWidth = 2.4;
    var ps = full ? 15 : 11;
    ctx.beginPath();
    ctx.moveTo(ps, 0); ctx.lineTo(-ps * 0.75, -ps * 0.62);
    ctx.lineTo(-ps * 0.35, 0); ctx.lineTo(-ps * 0.75, ps * 0.62);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,215,106,0.8)'; ctx.lineWidth = 2.5;
    OW.rr(ctx, x, y, w, h, full ? 12 : 10); ctx.stroke();
  }
  OW.drawMap = drawMap;

  /* ----------------------------------------------------------------- HUD */
  function drawHud(ctx, G) {
    /* task + status panel, top-left */
    panel(ctx, 16, 14, 462, 216);
    text(ctx, 'TASK ' + Math.min(G.questIdx + 1, 5) + ' / 5', 36, 40, 16, '#ffd76a', 'left', 900);
    text(ctx, G.zone, 458, 40, 16, '#a8d8b9', 'right', 700);
    text(ctx, G.questTitle, 36, 72, 29, '#fff6df', 'left', 900);
    wrap(ctx, G.questText, 36, 102, 422, 18, '#e8f2e4', 23);
    var distLine = G.target
      ? 'Follow the gold route — ' + Math.round(G.routeDist / 10) + ' m to ' + G.target.label
      : 'Free roam: the whole vale is yours.';
    text(ctx, distLine, 36, 172, 16.5, '#ffd76a', 'left', 700);
    /* hearts */
    for (var i = 0; i < G.maxHearts; i++) {
      ctx.fillStyle = i < G.hearts ? '#e2546a' : 'rgba(255,255,255,0.22)';
      OW.heartPath(ctx, 48 + i * 34, 204, 13); ctx.fill();
      if (i < G.hearts) {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath(); ctx.arc(44 + i * 34, 199, 3.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    /* coins and score */
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(238, 204, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c9962e'; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, 'c', 238, 205, 13, '#9a6d10', 'center', 900);
    text(ctx, String(G.coins), 258, 205, 22, '#fff6df', 'left', 900);
    text(ctx, 'SCORE ' + G.score, 458, 205, 20, '#ffd76a', 'right', 900);
    /* stamina + clock row under the panel */
    panel(ctx, 16, 240, 462, 46, 'rgba(22,38,31,0.78)');
    text(ctx, 'STAMINA', 36, 264, 14, '#a8d8b9', 'left', 900);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    OW.rr(ctx, 122, 255, 148, 17, 8); ctx.fill();
    ctx.fillStyle = G.stamina > 26 ? '#7fbf4d' : '#e2543e';
    if (G.stamina > 1) { OW.rr(ctx, 122, 255, 148 * G.stamina / 100, 17, 8); ctx.fill(); }
    /* sun shards */
    for (var s = 0; s < 3; s++) {
      var held = OW.shards[s].taken;
      ctx.fillStyle = held ? '#ffb84d' : 'rgba(255,255,255,0.22)';
      var shx = 292 + s * 27;
      ctx.beginPath();
      ctx.moveTo(shx, 250); ctx.lineTo(shx + 9, 263); ctx.lineTo(shx, 276); ctx.lineTo(shx - 9, 263);
      ctx.closePath(); ctx.fill();
    }
    text(ctx, clockText(G.clock) + '  ·  ' + timeText(G.elapsed), 458, 264, 15.5, '#fff6df', 'right', 700);

    /* minimap, top-right */
    panel(ctx, VW - 262, 14, 246, 196);
    text(ctx, 'EMBERFALL VALE', VW - 246, 34, 15, '#ffd76a', 'left', 900);
    text(ctx, 'N ↑', VW - 32, 34, 15, '#fff6df', 'right', 900);
    drawMap(ctx, G, VW - 252, 48, 226, 152, false);

    /* controls hint, bottom-left */
    panel(ctx, 16, VH - 52, 560, 38, 'rgba(22,38,31,0.78)');
    text(ctx, 'WASD move · Shift sprint · E cart · M map · H help · click = waypoint',
      32, VH - 32, 15.5, '#e8f2e4', 'left', 600);
    /* movement mode + speed, bottom-right */
    var mode = G.inCart ? 'DRIVING TRAIL CART' : 'ON FOOT';
    panel(ctx, VW - 322, VH - 64, 306, 50, G.inCart ? 'rgba(90,58,20,0.88)' : 'rgba(22,38,31,0.78)');
    text(ctx, mode, VW - 302, VH - 46, 16, '#ffd76a', 'left', 900);
    text(ctx, Math.round(G.speedKmh) + ' km/h', VW - 36, VH - 46, 21, '#fff6df', 'right', 900);
    if (G.inCart) text(ctx, 'E to hop out', VW - 302, VH - 24, 13.5, '#e8f2e4', 'left', 600);

    /* off-screen quest arrow */
    if (G.target) {
      var tx = G.target.x - G.cam.x, ty = G.target.y - G.cam.y;
      if (tx < 30 || tx > VW - 30 || ty < 30 || ty > VH - 30) {
        var cx = VW / 2, cy = VH / 2;
        var ang = Math.atan2(ty - cy, tx - cx);
        var ex = OW.clamp(tx, 64, VW - 64), ey = OW.clamp(ty, 120, VH - 110);
        /* keep the arrow clear of the HUD panels */
        if (ey < 300 && ex < 510) ey = 322;
        if (ey < 240 && ex > VW - 300) ex = VW - 330;
        ctx.save();
        ctx.translate(ex, ey); ctx.rotate(ang);
        ctx.fillStyle = '#ffd76a';
        ctx.strokeStyle = '#9a6d10'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(26, 0); ctx.lineTo(-14, -17); ctx.lineTo(-6, 0); ctx.lineTo(-14, 17);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
        var dText = Math.round(OW.dist(G.player.x, G.player.y, G.target.x, G.target.y) / 10) + ' m';
        ctx.font = '900 16px ' + FONT;
        var dw = ctx.measureText(dText).width + 18;
        ctx.fillStyle = 'rgba(24,36,30,0.88)';
        OW.rr(ctx, ex - dw / 2, ey + 24, dw, 26, 8); ctx.fill();
        text(ctx, dText, ex, ey + 38, 16, '#ffd76a', 'center', 900);
      }
    }

    /* toast */
    if (G.toast && G.toast.t > 0) {
      var alpha = Math.min(1, G.toast.t / 0.5);
      ctx.globalAlpha = alpha;
      ctx.font = '700 20px ' + FONT;
      var tw = ctx.measureText(G.toast.text).width + 44;
      panel(ctx, VW / 2 - tw / 2, VH - 118, tw, 46, 'rgba(24,44,34,0.92)');
      text(ctx, G.toast.text, VW / 2, VH - 94, 20, '#fff6df', 'center', 700);
      ctx.globalAlpha = 1;
    }
    /* big center banner (quest complete / new zone) */
    if (G.banner && G.banner.t > 0) {
      var ba = Math.min(1, G.banner.t / 0.6, (G.banner.max - G.banner.t) / 0.4 + 0.2);
      ctx.globalAlpha = Math.max(0, Math.min(1, ba));
      panel(ctx, VW / 2 - 330, 118, 660, 104, 'rgba(30,52,38,0.92)');
      text(ctx, G.banner.title, VW / 2, 152, 34, '#ffd76a', 'center', 900);
      text(ctx, G.banner.sub, VW / 2, 192, 19, '#fff6df', 'center', 600);
      ctx.globalAlpha = 1;
    }
  }
  OW.drawHud = drawHud;

  /* ----------------------------------------------------------- full map */
  function drawFullMap(ctx, G) {
    ctx.fillStyle = 'rgba(10,22,17,0.72)';
    ctx.fillRect(0, 0, VW, VH);
    panel(ctx, 56, 34, 1168, 652, 'rgba(26,44,35,0.97)');
    text(ctx, 'EMBERFALL VALE — WORLD MAP', 92, 78, 34, '#ffd76a', 'left', 900);
    text(ctx, 'Gold dashes: your road route · Star: current task · Arrow: you · Square: trail cart',
      92, 112, 17, '#cfe6d8', 'left', 600);
    drawMap(ctx, G, 92, 132, 764, 522, true);
    /* landmark list */
    var lx = 892;
    text(ctx, 'LANDMARKS', lx, 150, 19, '#ffd76a', 'left', 900);
    OW.landmarks.forEach(function (l, i) {
      var ly = 184 + i * 40;
      ctx.fillStyle = l.color;
      ctx.beginPath(); ctx.arc(lx + 11, ly, 11, 0, Math.PI * 2); ctx.fill();
      text(ctx, l.short.charAt(0), lx + 11, ly + 0.5, 12, '#22301f', 'center', 900);
      text(ctx, l.name, lx + 32, ly, 17.5, '#fff6df', 'left', 700);
      var d = Math.round(OW.dist(G.player.x, G.player.y, l.x, l.y) / 10);
      text(ctx, d + ' m', 1188, ly, 15, '#a8d8b9', 'right', 600);
    });
    /* current task box */
    panel(ctx, lx - 6, 506, 308, 122, 'rgba(52,40,16,0.92)');
    text(ctx, 'CURRENT TASK', lx + 12, 530, 14, '#ffd76a', 'left', 900);
    text(ctx, G.questTitle, lx + 12, 558, 21, '#fff6df', 'left', 900);
    wrap(ctx, G.questText, lx + 12, 582, 282, 15, '#e8f2e4', 18);
    text(ctx, 'Press M or Esc to close the map', VW / 2, 668, 16, '#cfe6d8', 'center', 600);
  }
  OW.drawFullMap = drawFullMap;

  /* ------------------------------------------------------------ overlays */
  function drawStart(ctx, G) {
    var grad = ctx.createLinearGradient(0, 0, VW * 0.72, 0);
    grad.addColorStop(0, 'rgba(14,30,23,0.94)');
    grad.addColorStop(0.72, 'rgba(14,30,23,0.78)');
    grad.addColorStop(1, 'rgba(14,30,23,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VW, VH);
    text(ctx, 'EMBERFALL', 64, 108, 76, '#ffd76a', 'left', 900);
    text(ctx, 'VALE', 64, 182, 76, '#fff6df', 'left', 900);
    text(ctx, 'An open-world adventure across one big living valley.', 68, 232, 21, '#cfe6d8', 'left', 600);
    var features = [
      'Cross the whole vale on foot — or drive the trail cart',
      '8 named landmarks: mill, keep, observatory, shrine,',
      'harbor and lighthouse, joined by real roads',
      'Follow the gold route on the minimap (M for world map)',
      '5 tasks, sun shards, coins, villagers, sheep and deer'
    ];
    features.forEach(function (line, i) {
      if (i !== 1) {
        ctx.fillStyle = '#ffb84d';
        OW.starPath(ctx, 78, 282 + i * 32, 8, 0.3); ctx.fill();
      }
      text(ctx, line, 98, 282 + i * 32, 19, '#fff6df', 'left', 600);
    });
    panel(ctx, 64, 462, 520, 108, 'rgba(22,38,31,0.9)');
    text(ctx, 'WASD / arrows — move        Shift — sprint', 88, 492, 18, '#e8f2e4', 'left', 700);
    text(ctx, 'E — enter / leave cart      M — world map', 88, 524, 18, '#e8f2e4', 'left', 700);
    text(ctx, 'H — help        Click — set a waypoint flag', 88, 556, 18, '#e8f2e4', 'left', 700);
    var pulse = 0.82 + Math.sin(G.time * 3.2) * 0.18;
    ctx.globalAlpha = pulse;
    panel(ctx, 64, 596, 520, 62, 'rgba(201,111,36,0.96)');
    text(ctx, 'Click or press Enter to explore', 324, 628, 25, '#fff6df', 'center', 900);
    ctx.globalAlpha = 1;
    /* minimap preview, bottom-right of the title */
    panel(ctx, VW - 322, VH - 262, 286, 232, 'rgba(22,38,31,0.9)');
    text(ctx, 'THE WHOLE VALE', VW - 302, VH - 238, 16, '#ffd76a', 'left', 900);
    drawMap(ctx, G, VW - 310, VH - 222, 262, 180, false);
  }
  OW.drawStart = drawStart;

  function drawHelp(ctx, G) {
    ctx.fillStyle = 'rgba(10,22,17,0.68)';
    ctx.fillRect(0, 0, VW, VH);
    panel(ctx, VW / 2 - 360, 74, 720, 572, 'rgba(26,44,35,0.97)');
    text(ctx, G.paused && !G.help ? 'PAUSED' : 'HOW TO PLAY', VW / 2, 124, 38, '#ffd76a', 'center', 900);
    var rows = [
      ['Move', 'WASD or arrow keys'],
      ['Sprint', 'Hold Shift (drains stamina)'],
      ['Trail cart', 'Stand beside it and press E; E again to hop out'],
      ['World map', 'M — landmarks, roads and your gold route'],
      ['Waypoint', 'Click anywhere in the world to plant a flag'],
      ['Sound', 'N toggles sound'],
      ['Pause / help', 'P or Esc pauses, H shows this panel']
    ];
    rows.forEach(function (row, i) {
      var y = 182 + i * 40;
      text(ctx, row[0], VW / 2 - 318, y, 19, '#ffd76a', 'left', 900);
      text(ctx, row[1], VW / 2 - 140, y, 18, '#fff6df', 'left', 600);
    });
    text(ctx, 'THE FIVE TASKS', VW / 2 - 318, 482, 17, '#ffd76a', 'left', 900);
    G.questNames.forEach(function (name, i) {
      var y = 514 + i * 28;
      var done = i < G.questIdx;
      var current = i === G.questIdx;
      text(ctx, done ? '✓' : (current ? '›' : '·'), VW / 2 - 312, y, 19,
        done ? '#7fbf4d' : '#ffd76a', 'center', 900);
      text(ctx, (i + 1) + '. ' + name, VW / 2 - 288, y, 17.5,
        done ? '#9fc4a8' : (current ? '#fff6df' : '#c9d8cc'), 'left', current ? 900 : 600);
    });
    text(ctx, 'Bramble thickets bite. Hearts and coins are scattered along the roads.',
      VW / 2, 672 - 52, 15.5, '#cfe6d8', 'center', 600);
  }
  OW.drawHelp = drawHelp;

  function drawWin(ctx, G) {
    ctx.fillStyle = 'rgba(12,24,18,0.55)';
    ctx.fillRect(0, 0, VW, VH);
    panel(ctx, VW / 2 - 380, 96, 760, 528, 'rgba(30,48,36,0.97)');
    ctx.fillStyle = '#ffb84d';
    OW.starPath(ctx, VW / 2, 168, 34, G.time * 0.6); ctx.fill();
    ctx.strokeStyle = '#9a6d10'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, 'THE EMBER SHRINE BURNS BRIGHT', VW / 2, 238, 36, '#ffd76a', 'center', 900);
    text(ctx, 'All five tasks complete — the vale is safe, and entirely yours to roam.',
      VW / 2, 282, 18.5, '#e8f2e4', 'center', 600);
    var stats = [
      ['FINAL SCORE', String(G.score)],
      ['COINS GATHERED', String(G.coins)],
      ['SUN SHARDS', '3 / 3'],
      ['TIME IN THE VALE', timeText(G.elapsed)],
      ['HEARTS LEFT', G.hearts + ' / ' + G.maxHearts]
    ];
    stats.forEach(function (row, i) {
      var y = 340 + i * 44;
      text(ctx, row[0], VW / 2 - 250, y, 18, '#a8d8b9', 'left', 900);
      text(ctx, row[1], VW / 2 + 250, y, 26, '#fff6df', 'right', 900);
    });
    panel(ctx, VW / 2 - 320, 548, 300, 54, 'rgba(201,111,36,0.96)');
    text(ctx, 'Enter — keep exploring', VW / 2 - 170, 576, 19, '#fff6df', 'center', 900);
    panel(ctx, VW / 2 + 20, 548, 300, 54, 'rgba(22,38,31,0.95)');
    text(ctx, 'R — play again', VW / 2 + 170, 576, 19, '#fff6df', 'center', 900);
  }
  OW.drawWin = drawWin;
})();
