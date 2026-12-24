// HUD: minimap that matches the real terrain, compass strip, quest
// tracker, stamina, prompts, dialogue, toasts, the parchment world map
// and the quest journal. Drawn on a 2D canvas above the WebGL view.

import { heightAt, terrainColor } from './terrain.js';
import { BRAZIERS, LANDMARKS, DOCKS, ISLANDS } from './world-data.js';
import { formatClock } from './quests.js';

const INK = '#f7ecd2';
const GOLD = '#ffc95e';
const PANEL = 'rgba(14, 22, 36, 0.72)';
const PANEL_EDGE = 'rgba(255, 201, 94, 0.55)';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, r = 12) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
  return cy + lineHeight;
}

export class Hud {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.terrainImage = this.renderTerrainImage(560);
    this.toast = null;
    this.toastUntil = 0;
  }

  // Pre-render the archipelago from the same heightfield the game uses,
  // so the map always matches the world.
  renderTerrainImage(size) {
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const ctx = off.getContext('2d');
    const img = ctx.createImageData(size, size);
    const extent = 380;
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        const x = -extent + (i / size) * extent * 2;
        const z = -extent + (j / size) * extent * 2;
        const h = heightAt(x, z);
        let c;
        if (h < -1.5) c = [0.10, 0.38, 0.50];
        else if (h < 0.4) c = [0.35, 0.72, 0.70];
        else c = terrainColor(x, z, h, 0.2);
        const idx = (j * size + i) * 4;
        img.data[idx] = Math.min(255, c[0] * 255);
        img.data[idx + 1] = Math.min(255, c[1] * 255);
        img.data[idx + 2] = Math.min(255, c[2] * 255);
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return off;
  }

  showToast(title, body, seconds = 4.5) {
    this.toast = { title, body };
    this.toastUntil = performance.now() / 1000 + seconds;
  }

  draw(s) {
    const canvas = this.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (s.screen !== 'playing') return;

    this.drawMinimap(ctx, s);
    this.drawCompass(ctx, s, w);
    this.drawQuestTracker(ctx, s, w);
    this.drawStatus(ctx, s, h);
    this.drawObjectiveMarker(ctx, s, w, h);
    if (s.prompt) this.drawPrompt(ctx, s.prompt, w, h);
    if (s.dialogue) this.drawDialogue(ctx, s.dialogue, w, h);
    if (this.toast && performance.now() / 1000 < this.toastUntil) {
      this.drawToast(ctx, w);
    }
    if (s.mapOpen) this.drawWorldMap(ctx, s, w, h);
    if (s.journalOpen) this.drawJournal(ctx, s, w, h);
    // Soft vignette to seat the HUD in the scene.
    const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(10,10,24,0.28)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  drawMinimap(ctx, s) {
    const cx = 104, cy = 104, r = 82;
    const view = 300; // metres across
    const scale = (r * 2) / view;
    const toMap = (x, z) => [cx + (x - s.focus.x) * scale, cy + (z - s.focus.z) * scale];
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    // Terrain image, windowed on the player.
    const img = this.terrainImage;
    const extent = 380;
    const srcScale = img.width / (extent * 2);
    const sx = (s.focus.x - view / 2 + extent) * srcScale;
    const sy = (s.focus.z - view / 2 + extent) * srcScale;
    ctx.drawImage(img, sx, sy, view * srcScale, view * srcScale, cx - r, cy - r, r * 2, r * 2);
    // Route dashes.
    if (s.route && s.route.length > 1) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      s.route.forEach((p, i) => {
        const [mx, my] = toMap(p.x, p.z);
        if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Braziers, docks, landmarks.
    for (const b of BRAZIERS) {
      const [mx, my] = toMap(b.x, b.z);
      if (Math.hypot(mx - cx, my - cy) > r - 6) continue;
      const lit = s.quest.lit.has(b.id);
      ctx.fillStyle = lit ? '#ff8c2e' : 'rgba(30,30,40,0.85)';
      ctx.strokeStyle = lit ? GOLD : '#cfd8e6';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(mx, my, 6, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = lit ? '#fff3d6' : '#cfd8e6';
      ctx.font = 'bold 8px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('F', mx, my + 3);
    }
    ctx.fillStyle = '#bfe8ff';
    for (const d of DOCKS) {
      const [mx, my] = toMap(d.x, d.z);
      if (Math.hypot(mx - cx, my - cy) > r - 5) continue;
      ctx.beginPath();
      ctx.arc(mx, my, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Player arrow.
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.atan2(Math.sin(s.focus.yaw), -Math.cos(s.focus.yaw)));
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(20,30,50,0.8)';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(6.5, 7);
    ctx.lineTo(0, 3.4);
    ctx.lineTo(-6.5, 7);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.restore();
    // Rim, north tick and region label.
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', cx, cy - r - 7);
    panel(ctx, cx - 76, cy + r + 10, 152, 30, 9);
    ctx.fillStyle = INK;
    ctx.font = '600 13.5px Georgia, serif';
    ctx.fillText(s.regionName || 'Nusara', cx, cy + r + 30);
  }

  drawCompass(ctx, s, w) {
    const cw = 430, cx = w / 2, cy = 34;
    panel(ctx, cx - cw / 2, cy - 17, cw, 34, 17);
    // Forward is (sin yaw, cos yaw) with north at -z, so the compass
    // bearing is 180 degrees minus the yaw.
    const heading = ((180 - (s.cameraYaw * 180) / Math.PI) % 360 + 360) % 360;
    const points = [
      [0, 'N'], [45, 'NE'], [90, 'E'], [135, 'SE'],
      [180, 'S'], [225, 'SW'], [270, 'W'], [315, 'NW'],
    ];
    ctx.textAlign = 'center';
    for (const [deg, label] of points) {
      let diff = deg - heading;
      while (diff > 180) diff -= 360;
      while (diff < -180) diff += 360;
      if (Math.abs(diff) > 62) continue;
      const x = cx + (diff / 62) * (cw / 2 - 24);
      ctx.fillStyle = label === 'N' ? GOLD : INK;
      ctx.font = label.length === 1 ? 'bold 16px Georgia, serif' : '600 12px Georgia, serif';
      ctx.fillText(label, x, cy + 6);
      ctx.fillRect(x - 0.75, cy + 10, 1.5, 5);
    }
    // Objective tick on the compass.
    const objBearing = ((Math.atan2(s.objective.x - s.focus.x, -(s.objective.z - s.focus.z)) * 180) / Math.PI + 360) % 360;
    let diff = objBearing - heading;
    while (diff > 180) diff -= 360;
    while (diff < -180) diff += 360;
    if (Math.abs(diff) <= 62) {
      const x = cx + (diff / 62) * (cw / 2 - 24);
      ctx.fillStyle = '#ff8c2e';
      ctx.beginPath();
      ctx.moveTo(x, cy - 13);
      ctx.lineTo(x + 6, cy - 5);
      ctx.lineTo(x, cy + 3);
      ctx.lineTo(x - 6, cy - 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 19);
    ctx.lineTo(cx + 6, cy - 19);
    ctx.lineTo(cx, cy - 11);
    ctx.closePath();
    ctx.fill();
  }

  drawQuestTracker(ctx, s, w) {
    const tw = 318;
    const x = w - tw - 22;
    const y = 22;
    panel(ctx, x, y, tw, 132, 14);
    ctx.textAlign = 'left';
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText(s.quest.allLit ? '✦ FESTIVAL COMPLETE' : '✦ EMBER FESTIVAL', x + 16, y + 24);
    ctx.fillStyle = INK;
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(s.objective.title, x + 16, y + 48);
    ctx.font = '13.5px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(247,236,210,0.92)';
    wrapText(ctx, s.objective.task, x + 16, y + 70, tw - 32, 18);
    const dist = Math.round(Math.hypot(s.objective.x - s.focus.x, s.objective.z - s.focus.z));
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`◆ ${dist} m · ${s.objective.place}`, x + 16, y + 118);
    // Brazier pips.
    BRAZIERS.forEach((b, i) => {
      const px = x + tw - 22 - (BRAZIERS.length - 1 - i) * 22;
      const lit = s.quest.lit.has(b.id);
      ctx.beginPath();
      ctx.arc(px, y + 22, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = lit ? '#ff8c2e' : 'rgba(255,255,255,0.14)';
      ctx.fill();
      ctx.strokeStyle = lit ? GOLD : 'rgba(247,236,210,0.5)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });
    if (s.mode === 'rush') {
      panel(ctx, x, y + 142, tw, 40, 11);
      ctx.fillStyle = s.rushLeft < 120 ? '#ff7a5c' : INK;
      ctx.font = 'bold 19px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`⏳ ${formatClock(s.rushLeft)}`, x + tw / 2, y + 169);
      ctx.textAlign = 'left';
    }
  }

  drawStatus(ctx, s, h) {
    const x = 22;
    const y = h - 96;
    panel(ctx, x, y, 248, 74, 13);
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(s.sailing ? '⛵ Jukung' : `🏮 ${s.courierName}`, x + 14, y + 24);
    // Stamina / sail bar.
    const frac = s.sailing ? Math.min(1, Math.abs(s.boatSpeed) / 15) : s.stamina;
    roundRect(ctx, x + 14, y + 34, 220, 11, 5.5);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fill();
    roundRect(ctx, x + 14, y + 34, Math.max(8, 220 * frac), 11, 5.5);
    ctx.fillStyle = s.sailing ? '#5ec8d8' : frac < 0.25 ? '#ff7a5c' : '#8fd45e';
    ctx.fill();
    ctx.fillStyle = 'rgba(247,236,210,0.9)';
    ctx.font = '12.5px system-ui, sans-serif';
    const line = s.sailing
      ? `${Math.abs(s.boatSpeed * 1.94).toFixed(1)} knots · W sail · A/D steer · E step ashore`
      : `🪙 ${s.quest.tokens} tokens · 🌶 ${s.quest.spice.size}/6 spice · 🐚 ${s.quest.shells.size}/12 shells`;
    ctx.fillText(line, x + 14, y + 64);
    // Controls reminder, bottom-right.
    ctx.textAlign = 'right';
    ctx.font = '12.5px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(247,236,210,0.85)';
    ctx.fillText('WASD move · Shift sprint · Space jump · E interact · M map · J journal · Esc pause',
      this.canvas.clientWidth - 22, h - 20);
    ctx.textAlign = 'left';
  }

  drawObjectiveMarker(ctx, s, w, h) {
    if (!s.projectObjective) return;
    const p = s.projectObjective;
    const x = Math.max(70, Math.min(w - 70, p.x));
    const y = Math.max(80, Math.min(h - 130, p.y));
    const dist = Math.round(Math.hypot(s.objective.x - s.focus.x, s.objective.z - s.focus.z));
    const pulse = 1 + Math.sin(performance.now() / 280) * 0.14;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ff8c2e';
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 15);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('F', 0, 4);
    ctx.restore();
    ctx.fillStyle = 'rgba(14,22,36,0.75)';
    const label = `${s.objective.title} · ${dist} m`;
    ctx.font = '600 13px system-ui, sans-serif';
    const tw = ctx.measureText(label).width + 18;
    roundRect(ctx, x - tw / 2, y + 20, tw, 24, 8);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + 36);
    ctx.textAlign = 'left';
  }

  drawPrompt(ctx, prompt, w, h) {
    ctx.font = '600 15px system-ui, sans-serif';
    const tw = ctx.measureText(prompt).width + 34;
    const x = w / 2 - tw / 2;
    const y = h - 158;
    panel(ctx, x, y, tw, 40, 11);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.fillText(prompt, w / 2, y + 26);
    ctx.textAlign = 'left';
  }

  drawDialogue(ctx, dialogue, w, h) {
    const dw = Math.min(640, w - 80);
    const x = w / 2 - dw / 2;
    const y = h - 238;
    panel(ctx, x, y, dw, 104, 14);
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(`${dialogue.name} · ${dialogue.role}`, x + 20, y + 30);
    ctx.fillStyle = INK;
    ctx.font = 'italic 15.5px Georgia, serif';
    wrapText(ctx, `“${dialogue.line}”`, x + 20, y + 58, dw - 40, 21);
  }

  drawToast(ctx, w) {
    const tw = 460;
    const x = w / 2 - tw / 2;
    const y = 76;
    panel(ctx, x, y, tw, 78, 14);
    ctx.textAlign = 'center';
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(this.toast.title, w / 2, y + 32);
    ctx.fillStyle = INK;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(this.toast.body, w / 2, y + 57);
    ctx.textAlign = 'left';
  }

  drawWorldMap(ctx, s, w, h) {
    ctx.fillStyle = 'rgba(8, 12, 22, 0.62)';
    ctx.fillRect(0, 0, w, h);
    const mw = Math.min(w - 90, 1020);
    const mh = Math.min(h - 70, 720);
    const x = w / 2 - mw / 2;
    const y = h / 2 - mh / 2;
    // Parchment.
    roundRect(ctx, x, y, mw, mh, 18);
    const grad = ctx.createLinearGradient(x, y, x + mw, y + mh);
    grad.addColorStop(0, '#f3e2b8');
    grad.addColorStop(0.55, '#ecd7a4');
    grad.addColorStop(1, '#e2c78d');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#8a6a35';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.save();
    roundRect(ctx, x + 14, y + 14, mw - 28, mh - 28, 12);
    ctx.clip();
    const mapSize = Math.min(mw - 330, mh - 110);
    const mx = x + 34;
    const my = y + (mh - mapSize) / 2 + 16;
    ctx.drawImage(this.terrainImage, mx, my, mapSize, mapSize);
    ctx.strokeStyle = 'rgba(90,64,30,0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(mx, my, mapSize, mapSize);
    const extent = 380;
    const toMap = (wx, wz) => [
      mx + ((wx + extent) / (extent * 2)) * mapSize,
      my + ((wz + extent) / (extent * 2)) * mapSize,
    ];
    // Dashed golden route.
    if (s.route && s.route.length > 1) {
      ctx.strokeStyle = '#c33d12';
      ctx.lineWidth = 3.4;
      ctx.setLineDash([9, 7]);
      ctx.beginPath();
      s.route.forEach((p, i) => {
        const [px, py] = toMap(p.x, p.z);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Island and landmark labels.
    ctx.textAlign = 'center';
    for (const isle of ISLANDS) {
      const [px, py] = toMap(isle.x, isle.z);
      ctx.font = 'italic 600 13px Georgia, serif';
      ctx.fillStyle = 'rgba(70,48,20,0.9)';
      ctx.fillText(isle.name, px, py - 14);
    }
    for (const lm of LANDMARKS) {
      const [px, py] = toMap(lm.x, lm.z);
      const found = s.quest.discovered.has(lm.id);
      ctx.fillStyle = found ? '#8a5a14' : 'rgba(90,64,30,0.45)';
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fill();
      if (found) {
        ctx.font = '600 11.5px Georgia, serif';
        ctx.fillStyle = '#5a3d16';
        ctx.fillText(lm.name, px, py + 16);
      }
    }
    // Braziers with flame pips.
    for (const b of BRAZIERS) {
      const [px, py] = toMap(b.x, b.z);
      const lit = s.quest.lit.has(b.id);
      const isCurrent = s.objective.title === b.name;
      ctx.beginPath();
      ctx.arc(px, py, isCurrent ? 11 : 8.5, 0, Math.PI * 2);
      ctx.fillStyle = lit ? '#ff8c2e' : isCurrent ? '#ffd166' : '#5a4a38';
      ctx.fill();
      ctx.strokeStyle = '#fff7e0';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#3a2a12';
      ctx.font = 'bold 10px Georgia, serif';
      ctx.fillText('F', px, py + 3.5);
    }
    // Player marker.
    const [px, py] = toMap(s.focus.x, s.focus.z);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.atan2(Math.sin(s.focus.yaw), -Math.cos(s.focus.yaw)));
    ctx.fillStyle = '#b3241c';
    ctx.strokeStyle = '#fff7e0';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(7.5, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-7.5, 8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.restore();

    // Title, compass rose, quest panel, legend.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#5a3d16';
    ctx.font = 'bold 27px Georgia, serif';
    ctx.fillText('Nusara — Ember Archipelago', x + 34, y + 48);
    ctx.font = 'italic 14px Georgia, serif';
    ctx.fillText('Charted by the lantern couriers · M to close', x + 34, y + 72);
    const roseX = x + mw - 64, roseY = y + 64;
    ctx.strokeStyle = '#8a6a35';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(roseX, roseY, 30, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const len = i % 2 === 0 ? 28 : 17;
      ctx.beginPath();
      ctx.moveTo(roseX, roseY);
      ctx.lineTo(roseX + Math.sin(a) * len, roseY - Math.cos(a) * len);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a3b12';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', roseX, roseY - 36);
    ctx.textAlign = 'left';

    const panelX = x + mw - 292;
    const panelY = y + 118;
    roundRect(ctx, panelX, panelY, 258, 330, 13);
    ctx.fillStyle = 'rgba(255, 248, 226, 0.88)';
    ctx.fill();
    ctx.strokeStyle = '#8a6a35';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#8a3b12';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText('✦ CURRENT TASK', panelX + 16, panelY + 28);
    ctx.fillStyle = '#3a2a12';
    ctx.font = 'bold 18px Georgia, serif';
    wrapText(ctx, s.objective.title, panelX + 16, panelY + 54, 226, 22);
    ctx.font = '14px system-ui, sans-serif';
    let cy = wrapText(ctx, s.objective.task, panelX + 16, panelY + 92, 226, 19);
    if (s.objective.hint) {
      ctx.font = 'italic 13.5px Georgia, serif';
      ctx.fillStyle = '#6a4d20';
      cy = wrapText(ctx, s.objective.hint, panelX + 16, cy + 8, 226, 18);
    }
    ctx.fillStyle = '#3a2a12';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('BRAZIERS', panelX + 16, cy + 16);
    cy += 38;
    for (const b of BRAZIERS) {
      const lit = s.quest.lit.has(b.id);
      ctx.fillStyle = lit ? '#c85a10' : '#7a6440';
      ctx.font = '13.5px system-ui, sans-serif';
      ctx.fillText(`${lit ? '🔥' : '○'} ${b.name}`, panelX + 16, cy);
      cy += 21;
    }
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#5a3d16';
    ctx.fillText(`🌶 Spice ${s.quest.spice.size}/6 · 🐚 Shells ${s.quest.shells.size}/12`, panelX + 16, cy + 8);
    ctx.fillText(`✦ Landmarks ${s.quest.discovered.size}/${LANDMARKS.length} · 🪙 ${s.quest.tokens}`, panelX + 16, cy + 30);
  }

  drawJournal(ctx, s, w, h) {
    ctx.fillStyle = 'rgba(8, 12, 22, 0.62)';
    ctx.fillRect(0, 0, w, h);
    const jw = Math.min(620, w - 80);
    const jh = Math.min(560, h - 80);
    const x = w / 2 - jw / 2;
    const y = h / 2 - jh / 2;
    roundRect(ctx, x, y, jw, jh, 16);
    ctx.fillStyle = '#f3e2b8';
    ctx.fill();
    ctx.strokeStyle = '#8a6a35';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.fillStyle = '#5a3d16';
    ctx.font = 'bold 25px Georgia, serif';
    ctx.fillText('Courier Journal', x + 30, y + 46);
    ctx.font = 'italic 13.5px Georgia, serif';
    ctx.fillText('J to close · the festival drums wait for the crater flame', x + 30, y + 70);
    let cy = y + 108;
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillStyle = '#8a3b12';
    ctx.fillText('THE FIVE BRAZIERS', x + 30, cy);
    cy += 26;
    for (const b of BRAZIERS) {
      const lit = s.quest.lit.has(b.id);
      ctx.fillStyle = lit ? '#c85a10' : '#4a3a22';
      ctx.font = 'bold 15.5px Georgia, serif';
      ctx.fillText(`${lit ? '🔥' : '○'} ${b.name}`, x + 30, cy);
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillStyle = '#6a4d20';
      ctx.fillText(`${b.place} · ${b.travel}`, x + 52, cy + 19);
      cy += 46;
    }
    cy += 8;
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillStyle = '#8a3b12';
    ctx.fillText('SIDE ERRANDS & DISCOVERIES', x + 30, cy);
    cy += 26;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = '#4a3a22';
    const rows = [
      `🌶 Pak Darto's spice bundles — ${s.quest.spice.size} of 6 returned`,
      `🐚 Sun shells for the Mother Banyan — ${s.quest.shells.size} of 12 gathered`,
      `✦ Landmarks discovered — ${s.quest.discovered.size} of ${LANDMARKS.length}`,
      `💬 Villagers met — ${s.quest.talked.size} of 8`,
      `🪙 Festival tokens — ${s.quest.tokens}`,
      `⏱ Time on the route — ${formatClock(s.elapsed)}`,
    ];
    for (const row of rows) {
      ctx.fillText(row, x + 30, cy);
      cy += 25;
    }
  }
}
