// The 2D HUD: instruments, compass, fuel and throttle, mission status, and
// every screen (title, pause, crash, mission complete). All text is drawn
// on one canvas so screenshots capture the whole game.
import { PALETTE, FONT, MISSIONS } from './config.js';

export function createHud(canvas) {
  const ctx = canvas.getContext('2d');
  let w = 1280;
  let h = 720;
  let scale = 1;
  const buttons = [];

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = Math.min(w / 1280, h / 720);
  }
  resize();
  window.addEventListener('resize', resize);

  function text(str, x, y, size, color, align = 'left', weight = 600) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${Math.round(size * scale)}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function panel(x, y, pw, ph, radius = 12) {
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(x, y, pw, ph, radius);
    ctx.fill();
  }

  function bar(x, y, bw, bh, frac, color, bg = 'rgba(255,255,255,0.18)') {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(x, y, bw, bh, 4);
    ctx.fill();
    ctx.fillStyle = color;
    const fw = Math.max(0, Math.min(1, frac)) * bw;
    if (fw > 0) {
      ctx.beginPath();
      ctx.roundRect(x, y, fw, bh, 4);
      ctx.fill();
    }
  }

  function compass(heading, cx, cy, width) {
    panel(cx - width / 2 - 8, cy - 26 * scale, width + 16, 52 * scale, 10);
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - width / 2, cy - 26 * scale, width, 52 * scale);
    ctx.clip();
    const deg = ((heading * 180) / Math.PI % 360 + 360) % 360;
    const pxPerDeg = (width / 120) * scale;
    for (let d = -60; d <= 60; d += 5) {
      const a = ((Math.round(deg) + d) % 360 + 360) % 360;
      const x = cx + d * pxPerDeg;
      const major = a % 30 === 0;
      const label =
        a === 0 ? 'U' : a === 90 ? 'T' : a === 180 ? 'S' : a === 270 ? 'B' : major ? String(a) : '';
      ctx.strokeStyle = major ? PALETTE.hud : 'rgba(238,246,248,0.4)';
      ctx.lineWidth = major ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(x, cy - 12 * scale);
      ctx.lineTo(x, cy + (major ? 2 : -4) * scale);
      ctx.stroke();
      if (label) text(label, x, cy + 14 * scale, 13, major ? PALETTE.hud : PALETTE.hudDim, 'center');
    }
    ctx.restore();
    // Centre marker and digital heading.
    ctx.fillStyle = PALETTE.ring;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 26 * scale);
    ctx.lineTo(cx - 6 * scale, cy - 34 * scale);
    ctx.lineTo(cx + 6 * scale, cy - 34 * scale);
    ctx.closePath();
    ctx.fill();
    text(`${String(Math.round(deg)).padStart(3, '0')}°`, cx, cy - 40 * scale, 15, PALETTE.hud, 'center', 700);
  }

  function horizon(cx, cy, r, pitch, roll) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(cx, cy);
    ctx.rotate(-roll);
    const offset = Math.max(-r, Math.min(r, pitch * r * 1.4));
    ctx.fillStyle = '#79b8d8';
    ctx.fillRect(-r, -r + offset, r * 2, r);
    ctx.fillStyle = '#7a5a34';
    ctx.fillRect(-r, offset, r * 2, r + 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.5;
    for (let i = -2; i <= 2; i++) {
      const y = offset + i * r * 0.28;
      const half = (i === 0 ? r * 0.55 : r * 0.3) * (1 - Math.abs(i) * 0.18);
      ctx.beginPath();
      ctx.moveTo(-half, y);
      ctx.lineTo(half, y);
      ctx.stroke();
    }
    ctx.restore();
    // Fixed aircraft symbol.
    ctx.strokeStyle = PALETTE.ring;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.45, cy);
    ctx.lineTo(cx - r * 0.14, cy);
    ctx.moveTo(cx + r * 0.14, cy);
    ctx.lineTo(cx + r * 0.45, cy);
    ctx.moveTo(cx, cy - r * 0.12);
    ctx.lineTo(cx, cy + r * 0.12);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(238,246,248,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawFlight(s) {
    const f = s.flight;
    const m = s.mission;
    const knots = Math.round(f.speed * 1.9);
    const alt = Math.max(0, Math.round(f.pos.y));
    const cx = w / 2;
    const cy = h / 2 + 10 * scale;

    // Artificial horizon, left of centre so the view ahead stays clear.
    horizon(w * 0.3, h * 0.42, 78 * scale, f.pitch, f.roll);

    // Speed (left) and altitude (right).
    panel(18, 18, 168 * scale, 92 * scale);
    text('KECEPATAN', 30, 40, 12, PALETTE.hudDim);
    text(`${knots}`, 30, 72, 34, PALETTE.hud, 'left', 800);
    text('knot', 30 + ctx.measureText(`${knots}`).width * 0 + 118 * scale, 76, 13, PALETTE.hudDim);
    text(`V/S ${f.vspeed >= 0 ? '+' : ''}${Math.round(f.vspeed)} m/s`, 30, 96, 12, f.vspeed < -8 ? PALETTE.hudBad : PALETTE.hudDim);
    panel(w - 186, 18, 168 * scale, 92 * scale);
    text('KETINGGIAN', w - 174, 40, 12, PALETTE.hudDim);
    text(`${alt}`, w - 174, 72, 34, PALETTE.hud, 'left', 800);
    text('m', w - 174 + 118 * scale, 76, 13, PALETTE.hudDim);
    text(f.onGround ? 'DI DARAT' : 'TERBANG', w - 174, 96, 12, f.onGround ? PALETTE.hudWarn : PALETTE.hudDim);

    // Compass, top centre.
    compass(f.heading, cx, 62 * scale, 340 * scale);

    // Score, rings and timer, top right below altitude.
    panel(w - 186, 122, 168 * scale, 118 * scale);
    text('SKOR', w - 174, 142, 12, PALETTE.hudDim);
    text(`${m.score}`, w - 174, 168, 26, PALETTE.hud, 'left', 800);
    text(`Cincin ${m.ringIndex}/${m.rings.length}`, w - 174, 196, 13, PALETTE.hud);
    const t = Math.max(0, Math.ceil(m.timeLeft));
    const mm = String(Math.floor(t / 60)).padStart(1, '0');
    const ss = String(t % 60).padStart(2, '0');
    text(`${mm}:${ss}`, w - 174, 220, 15, m.timeLeft < 30 ? PALETTE.hudBad : PALETTE.hud, 'left', 700);
    if (m.landingsRequired.length > 0) {
      text(`Mendarat ${m.landedCount}/${m.landingsRequired.length}`, w - 174, 240 - 14 * scale, 12, PALETTE.hudDim);
    }

    // Throttle and fuel, bottom corners.
    panel(18, h - 96, 200 * scale, 78 * scale);
    text('THROTTLE', 30, h - 78, 12, PALETTE.hudDim);
    bar(30, h - 62, 176 * scale, 12, f.throttle, '#4fc3f7');
    text(`${Math.round(f.throttle * 100)}%`, 30, h - 38, 13, PALETTE.hud);
    const fuelColor = f.fuel > 30 ? '#58c96b' : f.fuel > 15 ? PALETTE.hudWarn : PALETTE.hudBad;
    panel(w - 218, h - 96, 200 * scale, 78 * scale);
    text('BAHAN BAKAR', w - 206, h - 78, 12, PALETTE.hudDim);
    bar(w - 206, h - 62, 176 * scale, 12, f.fuel / 100, fuelColor);
    text(`${Math.round(f.fuel)}%`, w - 206, h - 38, 13, fuelColor);

    // Mission name, bottom centre, and the hint line early in a flight.
    text(m.def.name, cx, h - 30, 15, PALETTE.hudDim, 'center', 700);
    if (s.hintUntil > s.now) {
      text('↑↓ hidung  •  ←→ belok  •  W/S gas  •  Spasi rem udara  •  P jeda  •  M suara', cx, h - 56, 13, PALETTE.hudDim, 'center');
    }

    // Message banner.
    if (s.message) {
      const alpha = Math.min(1, (s.messageUntil - s.now) / 0.5);
      ctx.globalAlpha = Math.max(0, alpha);
      const tw = ctx.measureText(s.message).width;
      panel(cx - tw / 2 - 90 * scale, 92 * scale, tw + 180 * scale, 40 * scale, 20);
      text(s.message, cx, 112 * scale, 17, s.messageBad ? PALETTE.hudBad : PALETTE.hud, 'center', 700);
      ctx.globalAlpha = 1;
    }
    if (f.outOfFuel && !f.onGround) {
      text('BAHAN BAKAR HABIS — MELUNCUR!', cx, 150 * scale, 18, PALETTE.hudBad, 'center', 800);
    }
    if (s.outOfBoundsWarn) {
      text('← KEMBALI KE KEPULAUAN →', cx, 176 * scale, 16, PALETTE.hudWarn, 'center', 700);
    }
  }

  function drawTitle(s) {
    buttons.length = 0;
    ctx.fillStyle = 'rgba(6, 20, 30, 0.55)';
    ctx.fillRect(0, 0, w, h);
    text('LANGIT NUSANTARA', w / 2, 108 * scale, 54, PALETTE.hud, 'center', 800);
    text('Game penerbangan 3D di atas kepulauan Indonesia', w / 2, 152 * scale, 18, PALETTE.hudDim, 'center');
    text(`Skor terbaik: ${s.best}`, w / 2, 184 * scale, 15, PALETTE.ring, 'center', 700);

    const cardW = 320 * scale;
    const cardH = 168 * scale;
    const gap = 24 * scale;
    const total = cardW * 3 + gap * 2;
    const x0 = (w - total) / 2;
    const y0 = 218 * scale;
    MISSIONS.forEach((mission, i) => {
      const x = x0 + i * (cardW + gap);
      const selected = s.selectedMission === i;
      ctx.fillStyle = selected ? 'rgba(255, 210, 63, 0.16)' : PALETTE.panel;
      ctx.strokeStyle = selected ? PALETTE.ring : 'rgba(238,246,248,0.25)';
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y0, cardW, cardH, 14);
      ctx.fill();
      ctx.stroke();
      text(`${i + 1}. ${mission.name}`, x + 18 * scale, y0 + 30 * scale, 19, PALETTE.hud, 'left', 800);
      // Wrap the brief into lines.
      const words = mission.brief.split(' ');
      let line = '';
      let ly = y0 + 62 * scale;
      ctx.font = `${Math.round(13.5 * scale)}px ${FONT}`;
      for (const word of words) {
        if (ctx.measureText(line + word).width > cardW - 36 * scale) {
          ctx.fillStyle = PALETTE.hudDim;
          ctx.textAlign = 'left';
          ctx.fillText(line.trim(), x + 18 * scale, ly);
          line = '';
          ly += 20 * scale;
        }
        line += `${word} `;
      }
      ctx.fillStyle = PALETTE.hudDim;
      ctx.textAlign = 'left';
      ctx.fillText(line.trim(), x + 18 * scale, ly);
      text(
        `${mission.rings} cincin  •  ${Math.floor(mission.timeLimit / 60)}:${String(mission.timeLimit % 60).padStart(2, '0')}  •  ${mission.landings.length ? mission.landings.length + ' pendaratan' : 'tanpa pendaratan'}`,
        x + 18 * scale,
        y0 + cardH - 22 * scale,
        13,
        PALETTE.ring,
        'left',
        700,
      );
      buttons.push({ id: `mission-${i}`, x, y: y0, w: cardW, h: cardH });
    });

    text('Klik misi atau tekan 1 / 2 / 3, lalu Enter untuk terbang', w / 2, y0 + cardH + 44 * scale, 16, PALETTE.hud, 'center', 700);
    text('↑↓ hidung  •  ←→ belok  •  W/S gas  •  Shift gas penuh  •  Spasi rem udara  •  P jeda  •  M suara', w / 2, y0 + cardH + 74 * scale, 13, PALETTE.hudDim, 'center');
    text('Mendaratlah di landasan untuk mengisi bahan bakar. Lewati cincin emas untuk poin dan waktu bonus.', w / 2, y0 + cardH + 100 * scale, 13, PALETTE.hudDim, 'center');
  }

  function drawOverlay(title, lines, accent = PALETTE.hud) {
    ctx.fillStyle = 'rgba(6, 20, 30, 0.6)';
    ctx.fillRect(0, 0, w, h);
    text(title, w / 2, h / 2 - 70 * scale, 44, accent, 'center', 800);
    lines.forEach((line, i) => {
      text(line, w / 2, h / 2 - 14 * scale + i * 30 * scale, 17, PALETTE.hud, 'center');
    });
  }

  function draw(s) {
    ctx.clearRect(0, 0, w, h);
    if (s.screen === 'title') {
      drawTitle(s);
      return;
    }
    drawFlight(s);
    if (s.screen === 'paused') {
      drawOverlay('JEDA', ['P untuk lanjut', 'R untuk mengulang dari awal', 'M untuk suara'], PALETTE.hud);
    } else if (s.screen === 'over') {
      drawOverlay('PESAWAT JATUH', [
        s.crashCause || 'Elang-7 menghantam tanah.',
        `Skor: ${s.mission.score}   •   Skor terbaik: ${s.best}`,
        'R untuk terbang lagi  •  Enter kembali ke menu',
      ], PALETTE.hudBad);
    } else if (s.screen === 'complete') {
      drawOverlay('MISI SELESAI!', [
        `${s.mission.def.name} — semua cincin dan pendaratan tuntas.`,
        `Skor: ${s.mission.score}   •   Skor terbaik: ${s.best}`,
        'R untuk terbang lagi  •  Enter kembali ke menu',
      ], PALETTE.ring);
    } else if (s.screen === 'failed') {
      drawOverlay('WAKTU HABIS', [
        'Misi belum selesai sebelum waktu habis.',
        `Skor: ${s.mission.score}   •   Skor terbaik: ${s.best}`,
        'R untuk mencoba lagi  •  Enter kembali ke menu',
      ], PALETTE.hudWarn);
    }
  }

  return { draw, resize, buttons };
}
