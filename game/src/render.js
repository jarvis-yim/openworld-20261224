'use strict';
/* Emberfall Vale — canvas rendering of the living valley.
   Everything is drawn with paths: terrain zones, river and lake, roads and
   bridges, houses, six hand-drawn landmarks, villagers, animals, the hero
   and the trail cart. Entities are y-sorted so the world has real depth. */
(function () {
  var OW = window.OW;
  var VW = 1280, VH = 720;
  OW.VW = VW; OW.VH = VH;

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  OW.rr = rr;

  function label(ctx, text, x, y, size, fg, bg) {
    ctx.font = '700 ' + size + 'px "Trebuchet MS", Verdana, sans-serif';
    var w = ctx.measureText(text).width + 18;
    ctx.fillStyle = bg || 'rgba(24,36,30,0.78)';
    rr(ctx, x - w / 2, y - size - 6, w, size + 13, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,106,0.55)'; ctx.lineWidth = 1.5;
    rr(ctx, x - w / 2, y - size - 6, w, size + 13, 8); ctx.stroke();
    ctx.fillStyle = fg || '#fff6df';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y - size / 2 + 1);
  }
  OW.label = label;

  function heartPath(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.85);
    ctx.bezierCurveTo(x - s * 1.25, y + s * 0.1, x - s * 0.72, y - s * 0.95, x, y - s * 0.32);
    ctx.bezierCurveTo(x + s * 0.72, y - s * 0.95, x + s * 1.25, y + s * 0.1, x, y + s * 0.85);
    ctx.closePath();
  }
  OW.heartPath = heartPath;

  function starPath(ctx, x, y, r, rot) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var rad = i % 2 === 0 ? r : r * 0.45;
      var a = rot + i * Math.PI / 5 - Math.PI / 2;
      var px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  OW.starPath = starPath;

  /* ------------------------------------------------------------- terrain */
  function drawGround(ctx, G) {
    var cam = G.cam;
    var grad = ctx.createLinearGradient(0, -cam.y, 0, OW.H - cam.y);
    grad.addColorStop(0, '#dfe9ee');
    grad.addColorStop(0.20, '#a8c69a');
    grad.addColorStop(0.45, '#79b06a');
    grad.addColorStop(0.78, '#6da55f');
    grad.addColorStop(1, '#5d9a63');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VW, VH);

    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    /* snowfield north */
    ctx.fillStyle = '#e8f0f2';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(OW.W, 0); ctx.lineTo(OW.W, 470);
    for (var x = OW.W; x >= 0; x -= 190) {
      ctx.quadraticCurveTo(x - 95, 470 + Math.sin(x * 0.011) * 90 + 60, x - 190, 470 + Math.cos(x * 0.009) * 70);
    }
    ctx.closePath(); ctx.fill();
    /* pinewood floor west */
    ctx.fillStyle = 'rgba(46,94,62,0.55)';
    ctx.beginPath(); ctx.ellipse(430, 980, 560, 760, 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(38,80,54,0.45)';
    ctx.beginPath(); ctx.ellipse(300, 620, 420, 480, 0, 0, Math.PI * 2); ctx.fill();
    /* amber flats south-east */
    ctx.fillStyle = '#dcb877';
    ctx.beginPath(); ctx.ellipse(3320, 2050, 820, 640, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(201,160,90,0.65)';
    ctx.beginPath(); ctx.ellipse(3050, 1750, 560, 420, 0.3, 0, Math.PI * 2); ctx.fill();
    /* east meadow warmth */
    ctx.fillStyle = 'rgba(150,190,96,0.5)';
    ctx.beginPath(); ctx.ellipse(2620, 1020, 720, 520, 0, 0, Math.PI * 2); ctx.fill();
    /* soft ground patches for texture */
    for (var i = 0; i < OW.groundPatches.length; i++) {
      var p = OW.groundPatches[i];
      if (p.x < cam.x - 260 || p.x > cam.x + VW + 260 || p.y < cam.y - 260 || p.y > cam.y + VH + 260) continue;
      var snowy = p.y < 560, sandy = p.x > 2620 && p.y > 1480;
      ctx.fillStyle = snowy ? 'rgba(255,255,255,0.35)'
        : sandy ? 'rgba(240,205,140,0.35)'
        : (p.seed % 2 < 1 ? 'rgba(255,246,190,0.10)' : 'rgba(30,80,40,0.10)');
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.55, p.seed, 0, Math.PI * 2); ctx.fill();
    }
    /* farm crop rows */
    ctx.save();
    ctx.translate(650, 1965); ctx.rotate(0.02);
    for (var row = 0; row < 7; row++) {
      ctx.fillStyle = row % 2 ? '#c9a84c' : '#b8943e';
      ctx.fillRect(-165, -78 + row * 24, 330, 15);
    }
    ctx.restore();
    /* wheat field by the windmill */
    ctx.save();
    ctx.translate(800, 640); ctx.rotate(-0.25);
    for (var wr = 0; wr < 6; wr++) {
      ctx.fillStyle = wr % 2 ? 'rgba(226,190,92,0.85)' : 'rgba(205,168,70,0.85)';
      ctx.fillRect(-170, -66 + wr * 24, 340, 15);
    }
    ctx.restore();
    /* village market square */
    ctx.fillStyle = '#c9b18a';
    ctx.beginPath(); ctx.ellipse(1150, 1305, 215, 150, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(140,110,70,0.5)'; ctx.lineWidth = 3;
    for (var ring = 1; ring <= 3; ring++) {
      ctx.beginPath(); ctx.ellipse(1150, 1305, 215 * ring / 3, 150 * ring / 3, 0, 0, Math.PI * 2); ctx.stroke();
    }
    /* world edge: a ring of dark pines is implied by a soft border */
    ctx.strokeStyle = 'rgba(24,52,38,0.85)'; ctx.lineWidth = 26;
    ctx.strokeRect(6, 6, OW.W - 12, OW.H - 12);
    ctx.restore();
  }

  function drawWater(ctx, G) {
    var cam = G.cam, t = G.time;
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    /* sandy shore under lake and river */
    ctx.strokeStyle = '#e3cd9c'; ctx.lineWidth = 118;
    ctx.beginPath();
    OW.river.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
    ctx.stroke();
    ctx.fillStyle = '#e3cd9c';
    ctx.beginPath(); ctx.ellipse(OW.lake.x, OW.lake.y, OW.lake.rx + 34, OW.lake.ry + 30, 0, 0, Math.PI * 2); ctx.fill();
    /* water bodies */
    var wg = ctx.createLinearGradient(0, 0, 0, OW.H);
    wg.addColorStop(0, '#5fb6c9'); wg.addColorStop(0.6, '#3f96b8'); wg.addColorStop(1, '#2f7fa8');
    ctx.strokeStyle = wg; ctx.lineWidth = 88;
    ctx.beginPath();
    OW.river.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
    ctx.stroke();
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.ellipse(OW.lake.x, OW.lake.y, OW.lake.rx, OW.lake.ry, 0, 0, Math.PI * 2); ctx.fill();
    /* animated sparkle arcs, deterministic from position and time */
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
    for (var i = 0; i < 90; i++) {
      var sx = 1300 + ((i * 613) % 1700), sy = 120 + ((i * 389) % 2250);
      if (!OW.isWater(sx, sy)) continue;
      if (sx < cam.x - 60 || sx > cam.x + VW + 60 || sy < cam.y - 60 || sy > cam.y + VH + 60) continue;
      var wob = Math.sin(t * 1.7 + i * 1.31) * 7;
      ctx.beginPath();
      ctx.arc(sx + wob, sy, 13 + (i % 4) * 4, Math.PI * 1.12, Math.PI * 1.72);
      ctx.stroke();
    }
    /* lily pads on the lake */
    for (var li = 0; li < 16; li++) {
      var lx = OW.lake.x - 640 + ((li * 271) % 1280);
      var ly = OW.lake.y - 120 + ((li * 97) % 210);
      if (!OW.inLake(lx, ly)) continue;
      ctx.fillStyle = '#4e9a5f';
      ctx.beginPath(); ctx.ellipse(lx, ly, 17, 11, li, 0.4, Math.PI * 2 - 0.4); ctx.fill();
      if (li % 4 === 0) {
        ctx.fillStyle = '#ff9db0';
        ctx.beginPath(); ctx.arc(lx + 4, ly - 4, 5.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawRoads(ctx, G) {
    var cam = G.cam;
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    OW.roads.forEach(function (road) {
      ctx.strokeStyle = 'rgba(146,112,66,0.9)'; ctx.lineWidth = 54;
      ctx.beginPath();
      road.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
      ctx.stroke();
      ctx.strokeStyle = '#d9bd8a'; ctx.lineWidth = 44;
      ctx.beginPath();
      road.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,244,205,0.75)'; ctx.lineWidth = 4;
      ctx.setLineDash([26, 30]);
      ctx.beginPath();
      road.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
      ctx.stroke();
      ctx.setLineDash([]);
    });
    /* plank bridges over the river */
    OW.bridges.forEach(function (b) {
      ctx.save();
      ctx.translate(b.x, b.y); ctx.rotate(b.angle);
      ctx.fillStyle = 'rgba(60,40,20,0.35)';
      rr(ctx, -104, -26, 208, 62, 10); ctx.fill();
      for (var i = 0; i < 9; i++) {
        ctx.fillStyle = i % 2 ? '#9a6b40' : '#a97a4a';
        ctx.fillRect(-100 + i * 23, -30, 20, 60);
      }
      ctx.fillStyle = '#7c5430';
      ctx.fillRect(-104, -38, 208, 9); ctx.fillRect(-104, 29, 208, 9);
      for (var p = -3; p <= 3; p++) {
        ctx.fillRect(p * 30 - 4, -46, 8, 18);
        ctx.fillRect(p * 30 - 4, 28, 8, 18);
      }
      ctx.restore();
    });
    ctx.restore();
  }

  /* ------------------------------------------------------- small scenery */
  function drawTree(ctx, t, time) {
    ctx.fillStyle = 'rgba(20,50,30,0.28)';
    ctx.beginPath(); ctx.ellipse(t.x + 7, t.y + 9, t.r * 0.95, t.r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6d4a2f';
    ctx.fillRect(t.x - 4.5, t.y - 8, 9, 20);
    var sway = Math.sin(time * 0.9 + t.seed) * 1.6;
    if (t.pine) {
      var greens = t.snow ? ['#3d6b57', '#477a63', '#548a70'] : ['#2e6b45', '#378052', '#41945f'];
      for (var i = 0; i < 3; i++) {
        var w = t.r * (1.25 - i * 0.3), topY = t.y - 22 - i * t.r * 0.62, botY = topY + t.r * 1.05;
        ctx.fillStyle = greens[i];
        ctx.beginPath();
        ctx.moveTo(t.x + sway * (i + 1) * 0.5, topY - t.r * 0.55);
        ctx.lineTo(t.x - w / 2, botY);
        ctx.lineTo(t.x + w / 2, botY);
        ctx.closePath(); ctx.fill();
        if (t.snow) {
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.beginPath();
          ctx.moveTo(t.x + sway * (i + 1) * 0.5, topY - t.r * 0.55);
          ctx.lineTo(t.x - w * 0.22, topY + t.r * 0.12);
          ctx.lineTo(t.x + w * 0.22, topY + t.r * 0.12);
          ctx.closePath(); ctx.fill();
        }
      }
    } else {
      var base = t.seed % 3;
      var cols = base < 1 ? ['#4d9448', '#5da653', '#74bb63']
        : base < 2 ? ['#5c9a3f', '#6cab4b', '#86c25e']
        : ['#7fae3f', '#93bd4c', '#a9cb66'];
      var blobs = [[0, -t.r * 0.95, t.r * 0.78], [-t.r * 0.55, -t.r * 0.5, t.r * 0.58], [t.r * 0.55, -t.r * 0.5, t.r * 0.58]];
      blobs.forEach(function (b, i) {
        ctx.fillStyle = cols[i];
        ctx.beginPath(); ctx.arc(t.x + b[0] + sway, t.y + b[1], b[2], 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = 'rgba(255,255,220,0.35)';
      ctx.beginPath(); ctx.arc(t.x - t.r * 0.25 + sway, t.y - t.r * 1.15, t.r * 0.3, 0, Math.PI * 2); ctx.fill();
      if (t.seed % 4 < 1) {
        ctx.fillStyle = '#e2543e';
        for (var a = 0; a < 5; a++) {
          ctx.beginPath();
          ctx.arc(t.x + Math.sin(t.seed + a * 2.4) * t.r * 0.55, t.y - t.r * 0.75 + Math.cos(t.seed + a * 1.9) * t.r * 0.4, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawRock(ctx, r) {
    ctx.fillStyle = 'rgba(30,40,40,0.25)';
    ctx.beginPath(); ctx.ellipse(r.x + 4, r.y + r.r * 0.4, r.r, r.r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = r.snow ? '#aebfc6' : '#8d979c';
    ctx.beginPath();
    ctx.moveTo(r.x - r.r, r.y + r.r * 0.45);
    ctx.lineTo(r.x - r.r * 0.45, r.y - r.r * 0.7);
    ctx.lineTo(r.x + r.r * 0.25, r.y - r.r);
    ctx.lineTo(r.x + r.r, r.y + r.r * 0.45);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = r.snow ? '#e8f2f4' : '#a9b4b8';
    ctx.beginPath();
    ctx.moveTo(r.x - r.r * 0.45, r.y - r.r * 0.7);
    ctx.lineTo(r.x + r.r * 0.25, r.y - r.r);
    ctx.lineTo(r.x + r.r * 0.35, r.y - r.r * 0.1);
    ctx.lineTo(r.x - r.r * 0.1, r.y);
    ctx.closePath(); ctx.fill();
  }

  function drawHouse(ctx, h, time) {
    var x = h.x, y = h.y, w = h.w, hh = h.h;
    ctx.fillStyle = 'rgba(30,50,35,0.3)';
    ctx.beginPath(); ctx.ellipse(x + 8, y + hh * 0.52, w * 0.58, 17, 0, 0, Math.PI * 2); ctx.fill();
    if (h.chimney) {
      ctx.fillStyle = '#8a6a55';
      ctx.fillRect(x + w * 0.24, y - hh * 0.98, 15, 30);
      for (var s = 0; s < 3; s++) {
        var ph = (time * 0.24 + h.seed * 0.13 + s / 3) % 1;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.5 * (1 - ph)).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(x + w * 0.24 + 8 + ph * 17, y - hh * 0.98 - 8 - ph * 40, 6 + ph * 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = h.wall;
    rr(ctx, x - w / 2, y - hh * 0.28, w, hh * 0.78, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(120,86,50,0.55)'; ctx.lineWidth = 2;
    rr(ctx, x - w / 2, y - hh * 0.28, w, hh * 0.78, 5); ctx.stroke();
    /* timber beams */
    ctx.strokeStyle = 'rgba(122,84,48,0.7)'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + 3, y + hh * 0.1); ctx.lineTo(x + w / 2 - 3, y + hh * 0.1);
    ctx.moveTo(x - w / 2 + 12, y - hh * 0.26); ctx.lineTo(x - w / 2 + 12, y + hh * 0.48);
    ctx.moveTo(x + w / 2 - 12, y - hh * 0.26); ctx.lineTo(x + w / 2 - 12, y + hh * 0.48);
    ctx.stroke();
    /* roof */
    ctx.fillStyle = h.roof;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.62, y - hh * 0.24);
    ctx.lineTo(x, y - hh * 1.02);
    ctx.lineTo(x + w * 0.62, y - hh * 0.24);
    ctx.lineTo(x + w * 0.46, y - hh * 0.1);
    ctx.lineTo(x - w * 0.46, y - hh * 0.1);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(60,30,20,0.35)'; ctx.lineWidth = 2;
    for (var t = 1; t <= 3; t++) {
      var ty = y - hh * 0.24 - (hh * 0.78) * t / 4;
      var tw = w * 0.62 * (1 - t / 4.6);
      ctx.beginPath(); ctx.moveTo(x - tw, ty); ctx.lineTo(x + tw, ty); ctx.stroke();
    }
    /* door and glowing windows */
    ctx.fillStyle = '#6d4a2f';
    rr(ctx, x - 11, y + hh * 0.08, 22, hh * 0.42, 8); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(x + 6, y + hh * 0.3, 2.6, 0, Math.PI * 2); ctx.fill();
    [-w * 0.32, w * 0.32].forEach(function (off) {
      ctx.fillStyle = '#ffe9a8';
      rr(ctx, x + off - 10, y - hh * 0.05, 20, 20, 3); ctx.fill();
      ctx.strokeStyle = '#7c5a36'; ctx.lineWidth = 2.5;
      rr(ctx, x + off - 10, y - hh * 0.05, 20, 20, 3); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + off, y - hh * 0.05); ctx.lineTo(x + off, y - hh * 0.05 + 20);
      ctx.moveTo(x + off - 10, y - hh * 0.05 + 10); ctx.lineTo(x + off + 10, y - hh * 0.05 + 10);
      ctx.stroke();
    });
    if (h.label) label(ctx, h.label, x, y - hh * 1.08, 14);
  }

  function drawStall(ctx, s) {
    ctx.fillStyle = 'rgba(30,50,35,0.3)';
    ctx.beginPath(); ctx.ellipse(s.x + 5, s.y + 26, 52, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(s.x - 44, s.y - 2, 88, 30);
    ctx.fillStyle = '#a97a4a';
    ctx.fillRect(s.x - 44, s.y - 2, 88, 8);
    for (var i = 0; i < 6; i++) {
      ctx.fillStyle = ['#e2543e', '#f2a541', '#7fbf4d', '#c95c8a'][i % 4];
      ctx.beginPath(); ctx.arc(s.x - 32 + i * 13, s.y - 8, 6.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#6d4a2f'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(s.x - 46, s.y + 26); ctx.lineTo(s.x - 46, s.y - 44);
    ctx.moveTo(s.x + 46, s.y + 26); ctx.lineTo(s.x + 46, s.y - 44);
    ctx.stroke();
    for (var k = 0; k < 6; k++) {
      ctx.fillStyle = k % 2 ? '#fff6df' : s.color;
      ctx.beginPath();
      ctx.moveTo(s.x - 56 + k * 19, s.y - 44);
      ctx.lineTo(s.x - 37 + k * 19, s.y - 44);
      ctx.lineTo(s.x - 47 + k * 19, s.y - 72);
      ctx.closePath(); ctx.fill();
    }
    label(ctx, s.label, s.x, s.y - 78, 13);
  }

  function drawSignpost(ctx, s) {
    ctx.fillStyle = 'rgba(30,50,35,0.3)';
    ctx.beginPath(); ctx.ellipse(s.x + 4, s.y + 4, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6d4a2f';
    ctx.fillRect(s.x - 4, s.y - 58, 8, 62);
    s.lines.forEach(function (line, i) {
      var w = 26 + line.length * 7.4;
      ctx.fillStyle = '#a97a4a';
      rr(ctx, s.x - w / 2, s.y - 84 + i * 24, w, 21, 4); ctx.fill();
      ctx.strokeStyle = '#6d4a2f'; ctx.lineWidth = 2;
      rr(ctx, s.x - w / 2, s.y - 84 + i * 24, w, 21, 4); ctx.stroke();
      ctx.fillStyle = '#fff6df';
      ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(line, s.x, s.y - 73 + i * 24);
    });
  }

  /* ---------------------------------------------------------- landmarks */
  function drawWindmill(ctx, l, time) {
    ctx.fillStyle = 'rgba(30,50,35,0.3)';
    ctx.beginPath(); ctx.ellipse(l.x + 10, l.y + 46, 62, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath();
    ctx.moveTo(l.x - 38, l.y + 48); ctx.lineTo(l.x - 24, l.y - 92);
    ctx.lineTo(l.x + 24, l.y - 92); ctx.lineTo(l.x + 38, l.y + 48);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(130,100,60,0.6)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#b5523c';
    ctx.beginPath();
    ctx.moveTo(l.x - 34, l.y - 90); ctx.lineTo(l.x, l.y - 138); ctx.lineTo(l.x + 34, l.y - 90);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6d4a2f';
    rr(ctx, l.x - 12, l.y + 8, 24, 40, 9); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    rr(ctx, l.x - 9, l.y - 58, 18, 18, 3); ctx.fill();
    var hubX = l.x, hubY = l.y - 96, rot = time * 0.55;
    for (var i = 0; i < 4; i++) {
      var a = rot + i * Math.PI / 2;
      var ex = hubX + Math.cos(a) * 96, ey = hubY + Math.sin(a) * 96;
      ctx.strokeStyle = '#7c5a36'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hubX, hubY); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.save();
      ctx.translate(ex, ey); ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = 'rgba(255,248,228,0.95)';
      ctx.fillRect(-4, -52, 30, 52);
      ctx.strokeStyle = 'rgba(124,90,54,0.8)'; ctx.lineWidth = 2;
      ctx.strokeRect(-4, -52, 30, 52);
      ctx.restore();
    }
    ctx.fillStyle = '#8a5a30';
    ctx.beginPath(); ctx.arc(hubX, hubY, 10, 0, Math.PI * 2); ctx.fill();
    label(ctx, l.name, l.x, l.y - 196, 17);
  }

  function drawKeep(ctx, l, time) {
    ctx.fillStyle = 'rgba(30,45,55,0.35)';
    ctx.beginPath(); ctx.ellipse(l.x + 12, l.y + 66, 128, 24, 0, 0, Math.PI * 2); ctx.fill();
    function tower(x, y, w, h, roof) {
      ctx.fillStyle = '#9fb0c0';
      ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.strokeStyle = 'rgba(70,90,110,0.7)'; ctx.lineWidth = 2;
      for (var yy = y - h + 18; yy < y; yy += 20) {
        ctx.beginPath(); ctx.moveTo(x - w / 2, yy); ctx.lineTo(x + w / 2, yy); ctx.stroke();
      }
      ctx.fillStyle = '#7e93a8';
      for (var b = 0; b < 4; b++) ctx.fillRect(x - w / 2 + b * (w / 4) + 2, y - h - 14, w / 4 - 5, 16);
      if (roof) {
        ctx.fillStyle = '#4f6d96';
        ctx.beginPath();
        ctx.moveTo(x - w * 0.68, y - h - 12); ctx.lineTo(x, y - h - 66); ctx.lineTo(x + w * 0.68, y - h - 12);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#ffe9a8';
      rr(ctx, x - 7, y - h + 26, 14, 20, 6); ctx.fill();
    }
    ctx.fillStyle = '#aebfcf';
    ctx.fillRect(l.x - 96, l.y - 78, 192, 140);
    ctx.strokeStyle = 'rgba(70,90,110,0.6)'; ctx.lineWidth = 2;
    for (var yy = l.y - 56; yy < l.y + 60; yy += 22) {
      ctx.beginPath(); ctx.moveTo(l.x - 96, yy); ctx.lineTo(l.x + 96, yy); ctx.stroke();
    }
    ctx.fillStyle = '#8aa2b8';
    for (var b = 0; b < 8; b++) ctx.fillRect(l.x - 96 + b * 24 + 3, l.y - 94, 17, 18);
    tower(l.x - 108, l.y + 62, 54, 196, true);
    tower(l.x + 108, l.y + 62, 54, 168, true);
    tower(l.x, l.y - 30, 66, 150, true);
    /* banners and gate */
    [-58, 58].forEach(function (off) {
      ctx.fillStyle = '#c94f4f';
      ctx.beginPath();
      ctx.moveTo(l.x + off - 13, l.y - 70); ctx.lineTo(l.x + off + 13, l.y - 70);
      ctx.lineTo(l.x + off + 13, l.y - 8); ctx.lineTo(l.x + off, l.y - 22); ctx.lineTo(l.x + off - 13, l.y - 8);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd76a';
      starPath(ctx, l.x + off, l.y - 46, 9, 0); ctx.fill();
    });
    ctx.fillStyle = '#4a3826';
    ctx.beginPath();
    ctx.moveTo(l.x - 26, l.y + 62); ctx.lineTo(l.x - 26, l.y + 6);
    ctx.quadraticCurveTo(l.x, l.y - 22, l.x + 26, l.y + 6);
    ctx.lineTo(l.x + 26, l.y + 62); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,106,0.8)'; ctx.lineWidth = 3; ctx.stroke();
    /* pennant */
    var wave = Math.sin(time * 3.2) * 5;
    ctx.strokeStyle = '#5a4630'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(l.x, l.y - 244); ctx.lineTo(l.x, l.y - 282); ctx.stroke();
    ctx.fillStyle = '#f2a541';
    ctx.beginPath();
    ctx.moveTo(l.x, l.y - 282); ctx.lineTo(l.x + 40, l.y - 274 + wave); ctx.lineTo(l.x, l.y - 264);
    ctx.closePath(); ctx.fill();
    label(ctx, l.name, l.x, l.y - 292, 17);
  }

  function drawObservatory(ctx, l, time) {
    ctx.fillStyle = 'rgba(30,45,55,0.35)';
    ctx.beginPath(); ctx.ellipse(l.x + 10, l.y + 54, 92, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8e2ea';
    rr(ctx, l.x - 74, l.y - 34, 148, 88, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(90,115,140,0.7)'; ctx.lineWidth = 2.5;
    rr(ctx, l.x - 74, l.y - 34, 148, 88, 8); ctx.stroke();
    [-46, 0, 46].forEach(function (off) {
      ctx.fillStyle = '#ffe9a8';
      rr(ctx, l.x + off - 11, l.y + 4, 22, 26, 4); ctx.fill();
      ctx.strokeStyle = '#7c8a99'; ctx.strokeRect(l.x + off - 11, l.y + 4, 22, 26);
    });
    ctx.fillStyle = '#5a4630';
    rr(ctx, l.x - 13, l.y + 18, 26, 36, 8); ctx.fill();
    /* dome with open slit and telescope */
    var domeGrad = ctx.createLinearGradient(l.x - 70, l.y - 130, l.x + 70, l.y - 30);
    domeGrad.addColorStop(0, '#b8d4e2'); domeGrad.addColorStop(1, '#6f9ab5');
    ctx.fillStyle = domeGrad;
    ctx.beginPath(); ctx.arc(l.x, l.y - 34, 72, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(70,100,125,0.8)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    [-44, -16, 16, 44].forEach(function (off) {
      ctx.beginPath();
      ctx.moveTo(l.x + off, l.y - 34);
      ctx.quadraticCurveTo(l.x + off * 0.8, l.y - 92, l.x + off * 0.25, l.y - 102);
      ctx.stroke();
    });
    ctx.fillStyle = '#22384a';
    ctx.save();
    ctx.translate(l.x, l.y - 34); ctx.rotate(-0.5);
    ctx.fillRect(-13, -104, 26, 76);
    ctx.restore();
    ctx.save();
    ctx.translate(l.x + 30, l.y - 92); ctx.rotate(-0.85);
    ctx.fillStyle = '#c9a44c';
    rr(ctx, -13, -96, 26, 108, 8); ctx.fill();
    ctx.fillStyle = '#8a6d2a'; ctx.fillRect(-16, -104, 32, 16);
    ctx.fillStyle = '#bfe8f5';
    ctx.beginPath(); ctx.ellipse(0, -104, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    for (var i = 0; i < 7; i++) {
      var sx = l.x - 110 + ((i * 53) % 220), sy = l.y - 150 - ((i * 37) % 60);
      var tw = 0.55 + 0.45 * Math.sin(time * 2.4 + i * 1.7);
      ctx.fillStyle = 'rgba(255,240,170,' + tw.toFixed(3) + ')';
      starPath(ctx, sx, sy, 7, time * 0.4 + i); ctx.fill();
    }
    label(ctx, l.name, l.x, l.y - 196, 17);
  }

  function drawShrine(ctx, l, time, lit) {
    ctx.fillStyle = 'rgba(30,50,35,0.32)';
    ctx.beginPath(); ctx.ellipse(l.x, l.y + 40, 104, 26, 0, 0, Math.PI * 2); ctx.fill();
    /* stone circle */
    for (var i = 0; i < 9; i++) {
      var a = i / 9 * Math.PI * 2;
      var sx = l.x + Math.cos(a) * 88, sy = l.y + 14 + Math.sin(a) * 40;
      ctx.fillStyle = '#9aa5a0';
      rr(ctx, sx - 10, sy - 30 - (i % 3) * 7, 20, 34 + (i % 3) * 7, 6); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(sx - 10, sy - 30 - (i % 3) * 7, 6, 30);
    }
    /* gate pillars and lintel */
    ctx.fillStyle = '#a03d2e';
    rr(ctx, l.x - 64, l.y - 96, 20, 132, 5); ctx.fill();
    rr(ctx, l.x + 44, l.y - 96, 20, 132, 5); ctx.fill();
    ctx.fillStyle = '#b84a36';
    ctx.beginPath();
    ctx.moveTo(l.x - 92, l.y - 118);
    ctx.quadraticCurveTo(l.x, l.y - 140, l.x + 92, l.y - 118);
    ctx.lineTo(l.x + 84, l.y - 94);
    ctx.quadraticCurveTo(l.x, l.y - 112, l.x - 84, l.y - 94);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(l.x - 66, l.y - 76, 132, 13);
    /* floating ember crystal */
    var bob = Math.sin(time * 1.6) * 7;
    var glow = ctx.createRadialGradient(l.x, l.y - 38 + bob, 4, l.x, l.y - 38 + bob, lit ? 96 : 58);
    glow.addColorStop(0, lit ? 'rgba(255,190,80,0.85)' : 'rgba(255,150,70,0.5)');
    glow.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(l.x, l.y - 38 + bob, lit ? 96 : 58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff9d5c';
    ctx.beginPath();
    ctx.moveTo(l.x, l.y - 78 + bob);
    ctx.lineTo(l.x + 24, l.y - 38 + bob);
    ctx.lineTo(l.x, l.y + 2 + bob);
    ctx.lineTo(l.x - 24, l.y - 38 + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(l.x, l.y - 78 + bob);
    ctx.lineTo(l.x + 24, l.y - 38 + bob);
    ctx.lineTo(l.x, l.y - 38 + bob);
    ctx.closePath(); ctx.fill();
    /* lanterns */
    [-96, 96].forEach(function (off) {
      ctx.fillStyle = '#6d4a2f'; ctx.fillRect(l.x + off - 3, l.y - 34, 6, 52);
      ctx.fillStyle = '#ffe9a8';
      rr(ctx, l.x + off - 11, l.y - 56, 22, 26, 5); ctx.fill();
      ctx.strokeStyle = '#8a3b2a'; ctx.lineWidth = 2.5;
      rr(ctx, l.x + off - 11, l.y - 56, 22, 26, 5); ctx.stroke();
    });
    label(ctx, l.name + (lit ? ' — LIT' : ''), l.x, l.y - 150, 17);
  }

  function drawHarbor(ctx, l, time) {
    /* dock into the lake */
    ctx.fillStyle = 'rgba(20,60,80,0.3)';
    ctx.fillRect(l.x - 34, l.y - 8, 84, 150);
    for (var i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? '#9a6b40' : '#a97a4a';
      ctx.fillRect(l.x - 40, l.y - 16 + i * 20, 80, 17);
    }
    ctx.fillStyle = '#6d4a2f';
    [-44, 36].forEach(function (off) {
      for (var p = 0; p < 4; p++) ctx.fillRect(l.x + off, l.y + p * 42, 9, 26);
    });
    /* boats */
    function boat(x, y, sail, flip) {
      var bob = Math.sin(time * 1.4 + x * 0.01) * 3;
      ctx.save(); ctx.translate(x, y + bob); ctx.scale(flip, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.ellipse(0, 22, 56, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a5a30';
      ctx.beginPath();
      ctx.moveTo(-52, 0); ctx.lineTo(52, 0); ctx.lineTo(34, 24); ctx.lineTo(-34, 24);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c94f4f'; ctx.fillRect(-52, -6, 104, 8);
      ctx.strokeStyle = '#5a4630'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -74); ctx.stroke();
      ctx.fillStyle = sail;
      ctx.beginPath();
      ctx.moveTo(3, -72); ctx.quadraticCurveTo(40, -38, 4, -8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,246,223,0.9)';
      ctx.beginPath();
      ctx.moveTo(-3, -66); ctx.quadraticCurveTo(-32, -38, -4, -10); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    boat(l.x - 190, l.y + 108, '#f2a541', 1);
    boat(l.x + 210, l.y + 128, '#4f7dc9', -1);
    boat(l.x + 60, l.y + 168, '#58a05c', 1);
    /* crates, barrels, lantern posts on the quay */
    [[-110, -38], [-78, -30], [92, -36], [124, -28]].forEach(function (o, i) {
      ctx.fillStyle = i % 2 ? '#a97a4a' : '#96703e';
      ctx.fillRect(l.x + o[0], l.y + o[1], 34, 30);
      ctx.strokeStyle = '#6d4a2f'; ctx.lineWidth = 2.5;
      ctx.strokeRect(l.x + o[0], l.y + o[1], 34, 30);
      ctx.beginPath();
      ctx.moveTo(l.x + o[0], l.y + o[1]); ctx.lineTo(l.x + o[0] + 34, l.y + o[1] + 30);
      ctx.moveTo(l.x + o[0] + 34, l.y + o[1]); ctx.lineTo(l.x + o[0], l.y + o[1] + 30);
      ctx.stroke();
    });
    [-150, 160].forEach(function (off) {
      ctx.fillStyle = '#7c5430';
      ctx.beginPath(); ctx.ellipse(l.x + off, l.y - 18, 15, 19, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(l.x + off, l.y - 26, 15, 6, 0, 0, Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(l.x + off, l.y - 10, 15, 6, 0, 0, Math.PI); ctx.stroke();
    });
    label(ctx, l.name, l.x, l.y - 86, 17);
  }

  function drawLighthouse(ctx, l, time) {
    /* rotating light beam */
    var beamA = time * 0.45;
    var beam = ctx.createRadialGradient(l.x, l.y - 168, 6, l.x, l.y - 168, 330);
    beam.addColorStop(0, 'rgba(255,236,160,0.5)');
    beam.addColorStop(1, 'rgba(255,236,160,0)');
    ctx.fillStyle = beam;
    [beamA, beamA + Math.PI].forEach(function (a) {
      ctx.beginPath();
      ctx.moveTo(l.x, l.y - 168);
      ctx.arc(l.x, l.y - 168, 330, a - 0.16, a + 0.16);
      ctx.closePath(); ctx.fill();
    });
    ctx.fillStyle = 'rgba(60,50,40,0.35)';
    ctx.beginPath(); ctx.ellipse(l.x + 12, l.y + 52, 74, 18, 0, 0, Math.PI * 2); ctx.fill();
    /* striped tapered tower */
    var stripes = ['#f6f0e2', '#c94f4f', '#f6f0e2', '#c94f4f', '#f6f0e2'];
    for (var i = 0; i < 5; i++) {
      var yTop = l.y - 140 + i * 38, yBot = yTop + 38;
      var wTop = 27 + i * 4.5, wBot = 27 + (i + 1) * 4.5;
      ctx.fillStyle = stripes[i];
      ctx.beginPath();
      ctx.moveTo(l.x - wTop, yTop); ctx.lineTo(l.x + wTop, yTop);
      ctx.lineTo(l.x + wBot, yBot); ctx.lineTo(l.x - wBot, yBot);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(90,60,50,0.55)'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(l.x - 27, l.y - 140); ctx.lineTo(l.x - 49, l.y + 50);
    ctx.moveTo(l.x + 27, l.y - 140); ctx.lineTo(l.x + 49, l.y + 50);
    ctx.stroke();
    ctx.fillStyle = '#4a3826';
    rr(ctx, l.x - 12, l.y + 10, 24, 40, 10); ctx.fill();
    [-92, -30].forEach(function (off) {
      ctx.fillStyle = '#ffe9a8';
      rr(ctx, l.x - 8, l.y + off, 16, 20, 7); ctx.fill();
    });
    /* gallery and lamp */
    ctx.fillStyle = '#3d4a56';
    ctx.fillRect(l.x - 40, l.y - 152, 80, 12);
    for (var rI = 0; rI < 7; rI++) ctx.fillRect(l.x - 38 + rI * 12, l.y - 166, 4, 15);
    ctx.fillStyle = '#ffe98a';
    rr(ctx, l.x - 24, l.y - 190, 48, 40, 6); ctx.fill();
    ctx.strokeStyle = '#3d4a56'; ctx.lineWidth = 4;
    rr(ctx, l.x - 24, l.y - 190, 48, 40, 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(l.x, l.y - 190); ctx.lineTo(l.x, l.y - 150); ctx.stroke();
    ctx.fillStyle = '#c94f4f';
    ctx.beginPath();
    ctx.moveTo(l.x - 34, l.y - 190); ctx.lineTo(l.x, l.y - 228); ctx.lineTo(l.x + 34, l.y - 190);
    ctx.closePath(); ctx.fill();
    /* gulls */
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (var g = 0; g < 4; g++) {
      var ga = time * 0.5 + g * 1.7;
      var gx = l.x + Math.cos(ga) * (95 + g * 22);
      var gy = l.y - 190 + Math.sin(ga) * 26 - g * 9;
      var flap = Math.sin(time * 7 + g * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(gx - 11, gy + flap); ctx.quadraticCurveTo(gx - 3, gy - 4, gx, gy);
      ctx.quadraticCurveTo(gx + 3, gy - 4, gx + 11, gy + flap);
      ctx.stroke();
    }
    label(ctx, l.name, l.x, l.y - 244, 17);
  }

  function drawVillageCenter(ctx, l, time) {
    /* well */
    ctx.fillStyle = 'rgba(30,50,35,0.3)';
    ctx.beginPath(); ctx.ellipse(1150, 1232, 40, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9aa5a0';
    ctx.beginPath(); ctx.ellipse(1150, 1218, 34, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2f7fa8';
    ctx.beginPath(); ctx.ellipse(1150, 1215, 24, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6d4a2f'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(1122, 1224); ctx.lineTo(1122, 1168);
    ctx.moveTo(1178, 1224); ctx.lineTo(1178, 1168);
    ctx.stroke();
    ctx.fillStyle = '#b5523c';
    ctx.beginPath();
    ctx.moveTo(1110, 1172); ctx.lineTo(1150, 1144); ctx.lineTo(1190, 1172);
    ctx.closePath(); ctx.fill();
    /* bunting across the square */
    var cols = ['#c94f4f', '#f2a541', '#ffd76a', '#58a05c', '#4f7dc9', '#c95c8a'];
    [[1010, 1080, 1290, 1062], [1040, 1330, 1270, 1348]].forEach(function (line, li) {
      ctx.strokeStyle = 'rgba(90,70,45,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(line[0], line[1]);
      ctx.quadraticCurveTo((line[0] + line[2]) / 2, Math.max(line[1], line[3]) + 44, line[2], line[3]);
      ctx.stroke();
      for (var i = 1; i < 10; i++) {
        var t = i / 10;
        var bx = (1 - t) * (1 - t) * line[0] + 2 * (1 - t) * t * (line[0] + line[2]) / 2 + t * t * line[2];
        var by = (1 - t) * (1 - t) * line[1] + 2 * (1 - t) * t * (Math.max(line[1], line[3]) + 44) + t * t * line[3];
        ctx.fillStyle = cols[(i + li * 3) % cols.length];
        ctx.beginPath();
        ctx.moveTo(bx - 9, by); ctx.lineTo(bx + 9, by); ctx.lineTo(bx, by + 20);
        ctx.closePath(); ctx.fill();
      }
    });
    label(ctx, l.name, 1150, 1108, 18);
  }

  function drawFarm(ctx, l, time) {
    /* hay bales */
    [[560, 1985], [735, 1955], [650, 2055]].forEach(function (p) {
      ctx.fillStyle = '#e2be5c';
      ctx.beginPath(); ctx.ellipse(p[0], p[1], 26, 19, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b8943e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(p[0], p[1], 15, 10, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(p[0], p[1], 6, 4, 0, 0, Math.PI * 2); ctx.stroke();
    });
    label(ctx, l.name, l.x, l.y - 118, 16);
  }

  /* ------------------------------------------------------------- people */
  function drawPerson(ctx, x, y, opts) {
    var scale = opts.scale || 1;
    var phase = opts.phase || 0;
    var moving = opts.moving;
    var flip = opts.flip || 1;
    var bob = moving ? Math.abs(Math.sin(phase)) * 3.4 : Math.sin(phase * 0.4) * 0.8;
    ctx.fillStyle = 'rgba(20,45,30,0.32)';
    ctx.beginPath(); ctx.ellipse(x, y + 4 * scale, 17 * scale, 6.5 * scale, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(x, y - bob * scale);
    ctx.scale(flip * scale, scale);
    /* legs */
    var swing = moving ? Math.sin(phase) * 10 : 0;
    ctx.strokeStyle = '#4a3a2c'; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -16); ctx.lineTo(-4 + swing, -1);
    ctx.moveTo(5, -16); ctx.lineTo(5 - swing, -1);
    ctx.stroke();
    ctx.fillStyle = '#3a2c20';
    ctx.beginPath(); ctx.ellipse(-3 + swing, 0, 6, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6 - swing, 0, 6, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    /* cloak / robe */
    ctx.fillStyle = opts.color;
    ctx.beginPath();
    ctx.moveTo(-13, -14);
    ctx.quadraticCurveTo(-15, -44, -8, -52);
    ctx.lineTo(9, -52);
    ctx.quadraticCurveTo(15, -42, 13, -14);
    ctx.quadraticCurveTo(0, -8, -13, -14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.moveTo(2, -52); ctx.lineTo(9, -52);
    ctx.quadraticCurveTo(15, -42, 13, -14);
    ctx.quadraticCurveTo(7, -11, 2, -12);
    ctx.closePath(); ctx.fill();
    /* belt and satchel */
    ctx.fillStyle = '#5a4630'; ctx.fillRect(-11, -30, 23, 5);
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(-2, -30, 6, 5);
    if (opts.pack) {
      ctx.fillStyle = '#a97a4a';
      rr(ctx, -19, -50, 11, 24, 4); ctx.fill();
      ctx.fillStyle = '#c94f4f'; ctx.fillRect(-19, -50, 11, 6);
    }
    /* arms */
    ctx.strokeStyle = opts.color; ctx.lineWidth = 6;
    var armSwing = moving ? Math.sin(phase) * 7 : 2;
    ctx.beginPath();
    ctx.moveTo(-9, -48); ctx.lineTo(-14, -30 + armSwing * 0.5);
    ctx.moveTo(10, -48); ctx.lineTo(15, -30 - armSwing * 0.5);
    ctx.stroke();
    ctx.fillStyle = opts.skin || '#f0c297';
    ctx.beginPath(); ctx.arc(-14, -29 + armSwing * 0.5, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(15, -29 - armSwing * 0.5, 4, 0, Math.PI * 2); ctx.fill();
    /* head */
    ctx.fillStyle = opts.skin || '#f0c297';
    ctx.beginPath(); ctx.arc(0, -63, 12.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#33302c';
    ctx.beginPath(); ctx.arc(4.5, -64, 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-3.5, -64, 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a8703f'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(1, -58, 4.5, 0.25, Math.PI - 0.7); ctx.stroke();
    ctx.fillStyle = 'rgba(240,130,110,0.55)';
    ctx.beginPath(); ctx.arc(8, -59, 3.2, 0, Math.PI * 2); ctx.fill();
    /* hair or hat */
    if (opts.hat) {
      ctx.fillStyle = opts.hat;
      ctx.beginPath(); ctx.ellipse(0, -71, 19, 6, -0.06, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-11, -71); ctx.quadraticCurveTo(-9, -88, 0, -88);
      ctx.quadraticCurveTo(10, -88, 11, -71);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd76a'; ctx.fillRect(-11, -74, 22, 4);
    } else {
      ctx.fillStyle = opts.hair || '#5a4030';
      ctx.beginPath();
      ctx.arc(0, -66, 12.5, Math.PI * 0.95, Math.PI * 2.05);
      ctx.quadraticCurveTo(0, -76, -12, -62);
      ctx.closePath(); ctx.fill();
    }
    if (opts.scarf) {
      ctx.fillStyle = opts.scarf;
      rr(ctx, -10, -54, 21, 7, 3); ctx.fill();
      var flutter = moving ? Math.sin(phase * 1.4) * 3 : 0;
      ctx.beginPath();
      ctx.moveTo(-9, -50); ctx.lineTo(-20, -38 + flutter); ctx.lineTo(-13, -34 + flutter); ctx.lineTo(-5, -46);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  OW.drawPerson = drawPerson;

  function drawAnimal(ctx, a, time) {
    var moving = a.moving;
    var bob = moving ? Math.abs(Math.sin(time * 7 + a.phase)) * 2.4 : 0;
    ctx.fillStyle = 'rgba(20,45,30,0.28)';
    ctx.beginPath(); ctx.ellipse(a.x, a.y + 3, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(a.x, a.y - bob);
    ctx.scale(a.flip || 1, 1);
    if (a.kind === 'sheep') {
      ctx.strokeStyle = '#5a4a3c'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      var sw = moving ? Math.sin(time * 8 + a.phase) * 5 : 0;
      ctx.beginPath();
      ctx.moveTo(-11, -10); ctx.lineTo(-11 + sw, 0);
      ctx.moveTo(11, -10); ctx.lineTo(11 - sw, 0);
      ctx.stroke();
      ctx.fillStyle = '#f6f1e4';
      [[-13, -20, 13], [0, -26, 16], [13, -20, 13], [-6, -14, 13], [7, -14, 13]].forEach(function (b) {
        ctx.beginPath(); ctx.arc(b[0], b[1], b[2], 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#4a3c34';
      ctx.beginPath(); ctx.ellipse(24, -22, 8.5, 7, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(27, -24, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a3c34';
      ctx.beginPath(); ctx.ellipse(18, -29, 5, 3, -0.7, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = '#7a5a3c'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      var sw2 = moving ? Math.sin(time * 8.5 + a.phase) * 6 : 0;
      ctx.beginPath();
      ctx.moveTo(-14, -16); ctx.lineTo(-14 + sw2, 0);
      ctx.moveTo(-7, -16); ctx.lineTo(-7 - sw2, 0);
      ctx.moveTo(12, -16); ctx.lineTo(12 - sw2, 0);
      ctx.moveTo(18, -16); ctx.lineTo(18 + sw2, 0);
      ctx.stroke();
      ctx.fillStyle = '#a97a4e';
      ctx.beginPath(); ctx.ellipse(1, -26, 25, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f3e3c2';
      ctx.beginPath(); ctx.ellipse(3, -20, 18, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff6df';
      [[-10, -32], [2, -36], [12, -30]].forEach(function (p) {
        ctx.beginPath(); ctx.arc(p[0], p[1], 3.4, 0, Math.PI * 2); ctx.fill();
      });
      ctx.strokeStyle = '#a97a4e'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(20, -32); ctx.lineTo(30, -48); ctx.stroke();
      ctx.fillStyle = '#b98a58';
      ctx.beginPath(); ctx.ellipse(35, -50, 10, 7.5, 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#33302c';
      ctx.beginPath(); ctx.arc(38, -52, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(44, -47, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(30, -56); ctx.lineTo(24, -72); ctx.moveTo(27, -64); ctx.lineTo(18, -68);
      ctx.moveTo(35, -57); ctx.lineTo(33, -74); ctx.moveTo(34, -66); ctx.lineTo(27, -72);
      ctx.stroke();
      ctx.fillStyle = '#fff6df';
      ctx.beginPath(); ctx.ellipse(-25, -30, 6, 4.5, 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------------------------------------------------------------- cart */
  function drawCart(ctx, G) {
    var c = G.cart;
    ctx.fillStyle = 'rgba(30,45,35,0.35)';
    ctx.beginPath(); ctx.ellipse(c.x + 6, c.y + 16, 58, 19, c.angle, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);
    /* wheels */
    function wheel(x, y, r) {
      ctx.fillStyle = '#4a3826';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c9a86a';
      ctx.beginPath(); ctx.arc(x, y, r * 0.78, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7c5a36'; ctx.lineWidth = 3.4;
      for (var i = 0; i < 4; i++) {
        var a = c.wheelRot + i * Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74);
        ctx.stroke();
      }
      ctx.fillStyle = '#5a4630';
      ctx.beginPath(); ctx.arc(x, y, r * 0.24, 0, Math.PI * 2); ctx.fill();
    }
    wheel(-26, 30, 21); wheel(-26, -30, 21);
    wheel(40, 24, 14); wheel(40, -24, 14);
    /* bed */
    ctx.fillStyle = '#9a6b40';
    rr(ctx, -52, -34, 104, 68, 9); ctx.fill();
    ctx.strokeStyle = '#6d4a2f'; ctx.lineWidth = 3;
    rr(ctx, -52, -34, 104, 68, 9); ctx.stroke();
    ctx.strokeStyle = 'rgba(90,60,35,0.65)'; ctx.lineWidth = 2;
    [-20, -7, 7, 20].forEach(function (off) {
      ctx.beginPath(); ctx.moveTo(-50, off); ctx.lineTo(50, off); ctx.stroke();
    });
    /* side rails */
    ctx.strokeStyle = '#7c5430'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-52, -34); ctx.lineTo(52, -34);
    ctx.moveTo(-52, 34); ctx.lineTo(52, 34);
    ctx.stroke();
    /* cargo: crates, sacks, a rolled map */
    ctx.fillStyle = '#b98a58';
    ctx.fillRect(-46, -28, 34, 26);
    ctx.strokeStyle = '#7c5a36'; ctx.lineWidth = 2.5;
    ctx.strokeRect(-46, -28, 34, 26);
    ctx.beginPath();
    ctx.moveTo(-46, -28); ctx.lineTo(-12, -2);
    ctx.moveTo(-12, -28); ctx.lineTo(-46, -2);
    ctx.stroke();
    ctx.fillStyle = '#d8c9a3';
    ctx.beginPath(); ctx.ellipse(-28, 16, 17, 13, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a08a5c'; ctx.stroke();
    ctx.fillStyle = '#f3e3c2';
    rr(ctx, -44, 24, 40, 9, 4); ctx.fill();
    ctx.fillStyle = '#c94f4f'; ctx.fillRect(-30, 24, 6, 9);
    /* striped canopy over the cargo, bench clear at the front */
    ctx.fillStyle = '#c95c4a';
    rr(ctx, -52, -35, 46, 70, 9); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,223,0.92)';
    rr(ctx, -52, -35, 46, 12, 6); ctx.fill();
    rr(ctx, -52, -6, 46, 12, 4); ctx.fill();
    rr(ctx, -52, 23, 46, 12, 6); ctx.fill();
    ctx.strokeStyle = '#8a3b2a'; ctx.lineWidth = 2.5;
    rr(ctx, -52, -35, 46, 70, 9); ctx.stroke();
    ctx.fillStyle = '#7c5430';
    rr(ctx, 10, -30, 18, 60, 5); ctx.fill();
    ctx.fillStyle = '#a97a4a';
    rr(ctx, 13, -27, 12, 54, 4); ctx.fill();
    /* driver */
    if (G.inCart) {
      ctx.strokeStyle = '#2e6f5e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(24, -12); ctx.lineTo(46, -18);
      ctx.moveTo(24, 12); ctx.lineTo(46, 18);
      ctx.stroke();
      ctx.fillStyle = '#2e6f5e';
      ctx.beginPath(); ctx.ellipse(18, 0, 18, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e2543e';
      ctx.beginPath(); ctx.ellipse(10, 0, 7, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f0c297';
      ctx.beginPath(); ctx.arc(23, 0, 12.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d98a3d';
      ctx.beginPath(); ctx.ellipse(21, 0, 13, 14.5, 0, Math.PI * 0.72, Math.PI * 1.72); ctx.fill();
      ctx.fillStyle = '#ffd76a'; ctx.fillRect(9, -3.5, 5, 7);
      ctx.fillStyle = '#33302c';
      ctx.beginPath(); ctx.arc(29, -4.5, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(29, 4.5, 2, 0, Math.PI * 2); ctx.fill();
    }
    /* handlebar and lantern */
    ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(34, 0); ctx.lineTo(52, 0);
    ctx.moveTo(52, -19); ctx.lineTo(52, 19);
    ctx.stroke();
    var flicker = 0.75 + Math.sin(G.time * 11) * 0.25;
    ctx.fillStyle = 'rgba(255,217,106,' + flicker.toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(58, 0, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(58, 0, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    if (!G.inCart && G.screen === 'play') {
      var near = OW.dist(G.player.x, G.player.y, c.x, c.y) < 110;
      label(ctx, near ? 'Trail Cart — press E to drive' : 'Trail Cart', c.x, c.y - 58, near ? 16 : 14,
        near ? '#22301f' : '#fff6df', near ? 'rgba(255,215,106,0.95)' : 'rgba(24,36,30,0.72)');
    }
  }

  /* ------------------------------------------------------- pickups etc. */
  function drawPickups(ctx, G) {
    var cam = G.cam, t = G.time;
    function vis(x, y) { return x > cam.x - 70 && x < cam.x + VW + 70 && y > cam.y - 70 && y < cam.y + VH + 70; }
    OW.coins.forEach(function (coin) {
      if (coin.taken || !vis(coin.x, coin.y)) return;
      var bob = Math.sin(t * 2.6 + coin.seed) * 3;
      var squash = Math.abs(Math.cos(t * 2.2 + coin.seed));
      ctx.fillStyle = 'rgba(90,70,20,0.3)';
      ctx.beginPath(); ctx.ellipse(coin.x, coin.y + 9, 9, 3.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.ellipse(coin.x, coin.y + bob, 4 + squash * 7, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c9962e'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(coin.x, coin.y + bob, 4 + squash * 7, 11, 0, 0, Math.PI * 2); ctx.stroke();
      if (squash > 0.55) {
        ctx.fillStyle = '#c9962e';
        ctx.font = '900 11px Verdana, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('c', coin.x, coin.y + bob + 0.5);
      }
    });
    OW.shards.forEach(function (shard) {
      if (shard.taken || !vis(shard.x, shard.y)) return;
      var bob = Math.sin(t * 2 + shard.x * 0.01) * 6;
      var glow = ctx.createRadialGradient(shard.x, shard.y - 16 + bob, 3, shard.x, shard.y - 16 + bob, 54);
      glow.addColorStop(0, 'rgba(255,215,106,0.75)');
      glow.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(shard.x, shard.y - 16 + bob, 54, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffb84d';
      ctx.beginPath();
      ctx.moveTo(shard.x, shard.y - 46 + bob);
      ctx.lineTo(shard.x + 17, shard.y - 16 + bob);
      ctx.lineTo(shard.x, shard.y + 12 + bob);
      ctx.lineTo(shard.x - 17, shard.y - 16 + bob);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe98a';
      ctx.beginPath();
      ctx.moveTo(shard.x, shard.y - 46 + bob);
      ctx.lineTo(shard.x + 17, shard.y - 16 + bob);
      ctx.lineTo(shard.x, shard.y - 16 + bob);
      ctx.closePath(); ctx.fill();
      label(ctx, 'Sun Shard', shard.x, shard.y - 56 + bob, 13);
    });
    OW.heartPickups.forEach(function (hp) {
      if (hp.taken || !vis(hp.x, hp.y)) return;
      var bob = Math.sin(t * 2.4 + hp.x) * 4;
      ctx.fillStyle = 'rgba(255,120,140,0.35)';
      ctx.beginPath(); ctx.arc(hp.x, hp.y - 12 + bob, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e2546a';
      heartPath(ctx, hp.x, hp.y - 12 + bob, 13); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(hp.x - 4.5, hp.y - 17 + bob, 3.6, 0, Math.PI * 2); ctx.fill();
    });
    OW.brambles.forEach(function (b) {
      if (!vis(b.x, b.y)) return;
      ctx.fillStyle = 'rgba(35,60,35,0.35)';
      ctx.beginPath(); ctx.ellipse(b.x, b.y + 10, b.r, b.r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      for (var i = 0; i < 9; i++) {
        var a = b.seed + i * 2.4;
        var bx = b.x + Math.cos(a) * b.r * 0.55, by = b.y + Math.sin(a) * b.r * 0.3 - 8;
        ctx.fillStyle = i % 2 ? '#3d6b3a' : '#4a7d42';
        ctx.beginPath(); ctx.arc(bx, by, 17, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = '#5a4630'; ctx.lineWidth = 2.4;
      for (var s = 0; s < 7; s++) {
        var sa = b.seed * 2 + s * 0.95;
        ctx.beginPath();
        ctx.moveTo(b.x + Math.cos(sa) * 12, b.y - 12 + Math.sin(sa) * 8);
        ctx.lineTo(b.x + Math.cos(sa) * (b.r + 6), b.y - 26 + Math.sin(sa) * 16);
        ctx.stroke();
      }
      ctx.fillStyle = '#7a3d8a';
      for (var bb = 0; bb < 8; bb++) {
        ctx.beginPath();
        ctx.arc(b.x + Math.sin(b.seed + bb * 2.1) * b.r * 0.7, b.y - 14 + Math.cos(b.seed + bb * 1.7) * 15, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  /* phase 'route' draws under the entities; phase 'target' draws the quest
     marker over them so its label is never hidden behind a landmark. */
  function drawRouteAndTarget(ctx, G, phase) {
    var cam = G.cam, t = G.time;
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    if (phase === 'route' && G.route && G.route.length > 1 && G.screen === 'play') {
      /* gold dotted route along the roads */
      var travelled = (t * 46) % 34;
      ctx.fillStyle = 'rgba(255,205,80,0.95)';
      ctx.strokeStyle = 'rgba(120,80,10,0.55)';
      for (var i = 0; i + 1 < G.route.length; i++) {
        var a = G.route[i], b = G.route[i + 1];
        var len = OW.dist(a.x, a.y, b.x, b.y);
        if (len < 1) continue;
        var ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
        for (var d = travelled; d < len; d += 34) {
          var px = a.x + ux * d, py = a.y + uy * d;
          if (px < cam.x - 30 || px > cam.x + VW + 30 || py < cam.y - 30 || py > cam.y + VH + 30) continue;
          ctx.beginPath(); ctx.arc(px, py, 6.2, 0, Math.PI * 2); ctx.fill();
          ctx.lineWidth = 1.6; ctx.stroke();
        }
      }
    }
    if (phase === 'route' && G.waypoint) {
      var wp = G.waypoint;
      ctx.strokeStyle = 'rgba(127,208,201,0.95)'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(wp.x, wp.y, 24 + Math.sin(t * 4) * 4, 11, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#7fd0c9';
      ctx.fillRect(wp.x - 2, wp.y - 52, 4, 52);
      ctx.beginPath();
      ctx.moveTo(wp.x + 2, wp.y - 52); ctx.lineTo(wp.x + 30, wp.y - 44); ctx.lineTo(wp.x + 2, wp.y - 36);
      ctx.closePath(); ctx.fill();
      label(ctx, 'Waypoint', wp.x, wp.y - 60, 13);
    }
    if (phase === 'target' && G.target && G.screen === 'play') {
      var tg = G.target;
      var onScreen = tg.x > cam.x - 40 && tg.x < cam.x + VW + 40 && tg.y > cam.y - 40 && tg.y < cam.y + VH + 40;
      if (onScreen) {
        var beam = ctx.createLinearGradient(0, tg.y - 260, 0, tg.y);
        beam.addColorStop(0, 'rgba(255,215,106,0)');
        beam.addColorStop(1, 'rgba(255,215,106,0.5)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(tg.x - 15, tg.y); ctx.lineTo(tg.x - 6, tg.y - 260);
        ctx.lineTo(tg.x + 6, tg.y - 260); ctx.lineTo(tg.x + 15, tg.y);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,205,80,0.95)'; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(tg.x, tg.y + 4, 42 + Math.sin(t * 3.4) * 7, 17, 0, 0, Math.PI * 2);
        ctx.stroke();
        var bounce = Math.abs(Math.sin(t * 2.8)) * 16;
        ctx.fillStyle = '#ffd76a';
        ctx.strokeStyle = '#9a6d10'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(tg.x, tg.y - 74 - bounce);
        ctx.lineTo(tg.x + 19, tg.y - 102 - bounce);
        ctx.lineTo(tg.x, tg.y - 130 - bounce);
        ctx.lineTo(tg.x - 19, tg.y - 102 - bounce);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#7a5205';
        ctx.font = '900 24px Verdana, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('!', tg.x, tg.y - 101 - bounce);
        label(ctx, tg.label, tg.x, tg.y - 140 - bounce, 15, '#22301f', 'rgba(255,215,106,0.96)');
      }
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------ main draw */
  OW.renderWorld = function (ctx, G) {
    var cam = G.cam, t = G.time;
    drawGround(ctx, G);
    drawWater(ctx, G);
    drawRoads(ctx, G);

    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    /* flowers, grass, fences (flat, under entities) */
    OW.flowers.forEach(function (f) {
      if (f.x < cam.x - 30 || f.x > cam.x + VW + 30 || f.y < cam.y - 30 || f.y > cam.y + VH + 30) return;
      ctx.fillStyle = f.c;
      for (var p = 0; p < 4; p++) {
        ctx.beginPath();
        ctx.arc(f.x + Math.cos(p * 1.57 + f.seed) * 4.4, f.y + Math.sin(p * 1.57 + f.seed) * 4.4, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.arc(f.x, f.y, 2.6, 0, Math.PI * 2); ctx.fill();
    });
    ctx.lineCap = 'round';
    OW.grassTufts.forEach(function (g) {
      if (g.x < cam.x - 30 || g.x > cam.x + VW + 30 || g.y < cam.y - 30 || g.y > cam.y + VH + 30) return;
      ctx.strokeStyle = g.dry ? 'rgba(190,155,80,0.85)' : 'rgba(52,120,62,0.75)';
      ctx.lineWidth = 2.2;
      var sway = Math.sin(t * 1.8 + g.seed) * 2.2;
      ctx.beginPath();
      ctx.moveTo(g.x - 5, g.y); ctx.quadraticCurveTo(g.x - 6 + sway, g.y - 9, g.x - 8 + sway, g.y - 14);
      ctx.moveTo(g.x, g.y); ctx.quadraticCurveTo(g.x + sway, g.y - 10, g.x + sway, g.y - 17);
      ctx.moveTo(g.x + 5, g.y); ctx.quadraticCurveTo(g.x + 6 + sway, g.y - 9, g.x + 8 + sway, g.y - 14);
      ctx.stroke();
    });
    OW.fences.forEach(function (f) {
      if (f.x < cam.x - 40 || f.x > cam.x + VW + 40 || f.y < cam.y - 40 || f.y > cam.y + VH + 40) return;
      ctx.fillStyle = '#8a6238';
      ctx.fillRect(f.x - 3.5, f.y - 26, 7, 28);
      ctx.fillStyle = '#a97a4a';
      ctx.fillRect(f.x - 24, f.y - 21, 48, 5.5);
      ctx.fillRect(f.x - 24, f.y - 10, 48, 5.5);
    });
    ctx.restore();

    drawPickups(ctx, G);
    drawRouteAndTarget(ctx, G, 'route');

    /* y-sorted entity pass */
    var items = [];
    function vis(x, y, pad) {
      return x > cam.x - pad && x < cam.x + VW + pad && y > cam.y - pad && y < cam.y + VH + pad;
    }
    OW.trees.forEach(function (tree) {
      if (vis(tree.x, tree.y, 130)) items.push({ y: tree.y, draw: function () { drawTree(ctx, tree, t); } });
    });
    OW.rocks.forEach(function (rock) {
      if (vis(rock.x, rock.y, 80)) items.push({ y: rock.y, draw: function () { drawRock(ctx, rock); } });
    });
    OW.houses.forEach(function (h) {
      if (vis(h.x, h.y, 190)) items.push({ y: h.y + h.h * 0.4, draw: function () { drawHouse(ctx, h, t); } });
    });
    OW.stalls.forEach(function (s) {
      if (vis(s.x, s.y, 130)) items.push({ y: s.y + 24, draw: function () { drawStall(ctx, s); } });
    });
    OW.signposts.forEach(function (s) {
      if (vis(s.x, s.y, 150)) items.push({ y: s.y, draw: function () { drawSignpost(ctx, s); } });
    });
    OW.landmarks.forEach(function (l) {
      if (!vis(l.x, l.y, 420)) return;
      var fn = null;
      if (l.id === 'windmill') fn = function () { drawWindmill(ctx, l, t); };
      else if (l.id === 'keep') fn = function () { drawKeep(ctx, l, t); };
      else if (l.id === 'observatory') fn = function () { drawObservatory(ctx, l, t); };
      else if (l.id === 'shrine') fn = function () { drawShrine(ctx, l, t, G.shrineLit); };
      else if (l.id === 'harbor') fn = function () { drawHarbor(ctx, l, t); };
      else if (l.id === 'lighthouse') fn = function () { drawLighthouse(ctx, l, t); };
      else if (l.id === 'village') fn = function () { drawVillageCenter(ctx, l, t); };
      else if (l.id === 'farm') fn = function () { drawFarm(ctx, l, t); };
      if (fn) items.push({ y: l.y + (l.id === 'harbor' ? -30 : 44), draw: fn });
    });
    OW.animals.forEach(function (a) {
      if (vis(a.x, a.y, 90)) items.push({ y: a.y, draw: function () { drawAnimal(ctx, a, t); } });
    });
    OW.npcs.forEach(function (n) {
      if (!vis(n.x, n.y, 90)) return;
      items.push({
        y: n.y,
        draw: function () {
          drawPerson(ctx, n.x, n.y, {
            color: n.color, phase: n.phase, moving: n.moving, flip: n.flip,
            hair: ['#5a4030', '#2e2a26', '#8a6d4a', '#c9c2b8'][n.name.length % 4]
          });
          if (OW.dist(G.player.x, G.player.y, n.x, n.y) < 150 && G.screen === 'play') {
            label(ctx, n.name, n.x, n.y - 88, 13);
          }
        }
      });
    });
    if (vis(G.cart.x, G.cart.y, 150)) {
      items.push({ y: G.cart.y + 8, draw: function () { drawCart(ctx, G); } });
    }
    if (!G.inCart) {
      items.push({
        y: G.player.y,
        draw: function () {
          drawPerson(ctx, G.player.x, G.player.y, {
            color: '#2e6f5e', phase: G.player.walkPhase, moving: G.player.moving,
            flip: G.player.flip, hat: '#d98a3d', scarf: '#e2543e', pack: true, scale: 1.08
          });
          if (G.hurtFlash > 0) {
            ctx.fillStyle = 'rgba(226,84,62,' + (G.hurtFlash * 0.55).toFixed(3) + ')';
            ctx.beginPath(); ctx.arc(G.player.x, G.player.y - 38, 34, 0, Math.PI * 2); ctx.fill();
          }
        }
      });
    }
    items.sort(function (a, b) { return a.y - b.y; });
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    items.forEach(function (item) { item.draw(); });
    /* particles */
    G.particles.forEach(function (p) {
      var a = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color.replace('A', a.toFixed(3));
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (p.grow ? (2 - a) : 1), 0, Math.PI * 2); ctx.fill();
    });
    /* floating score text */
    G.floaters.forEach(function (f) {
      ctx.font = '900 21px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(30,40,25,0.85)'; ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    });
    /* birds overhead */
    OW.birds.forEach(function (b) {
      if (!vis(b.x, b.y, 80)) return;
      ctx.fillStyle = 'rgba(25,45,35,0.22)';
      ctx.beginPath(); ctx.ellipse(b.x + 26, b.y + 66, 13 * b.size, 4.5 * b.size, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(40,55,70,0.9)'; ctx.lineWidth = 2.8 * b.size; ctx.lineCap = 'round';
      var flap = Math.sin(t * 8 + b.phase) * 6 * b.size;
      ctx.beginPath();
      ctx.moveTo(b.x - 14 * b.size, b.y + flap);
      ctx.quadraticCurveTo(b.x - 4 * b.size, b.y - 5 * b.size, b.x, b.y);
      ctx.quadraticCurveTo(b.x + 4 * b.size, b.y - 5 * b.size, b.x + 14 * b.size, b.y + flap);
      ctx.stroke();
    });
    ctx.restore();
    drawRouteAndTarget(ctx, G, 'target');

    /* day-cycle tint and vignette */
    var hour = G.clock % 24;
    var night = 0;
    if (hour < 5.5 || hour > 20) night = 0.34;
    else if (hour < 7.5) night = 0.34 * (7.5 - hour) / 2;
    else if (hour > 18) night = 0.34 * (hour - 18) / 2;
    if (night > 0.01) {
      ctx.fillStyle = 'rgba(18,28,64,' + night.toFixed(3) + ')';
      ctx.fillRect(0, 0, VW, VH);
    }
    if ((hour > 17.4 && hour < 19.6) || (hour > 5.8 && hour < 7.6)) {
      ctx.fillStyle = 'rgba(255,150,70,0.13)';
      ctx.fillRect(0, 0, VW, VH);
    }
    var vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.52, VW / 2, VH / 2, VH * 0.98);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(10,25,18,0.30)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VW, VH);
  };
})();
