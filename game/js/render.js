'use strict';
const RENDER = (() => {
  const D = DATA, W = D.WORLD.w, H = D.WORLD.h;
  let ctx;
  function init(cv) { ctx = cv.getContext('2d'); }
  let scroll = 0;
  const TREES = [];
  for (let i = 0; i < 14; i++) TREES.push({ x: (i * 137) % W, y: 60 + ((i * 211) % (H - 160)), s: 0.8 + (i % 3) * 0.25 });
  function terrain(dt) {
    scroll += dt * 15;
    // jungle floor — layered greens
    ctx.fillStyle = '#1b3a1b'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#224d22';
    for (let i = 0; i < 40; i++) {
      const x = (i * 173 + scroll * 0.3) % W, y = (i * 97) % H;
      ctx.beginPath(); ctx.ellipse(x, y, 14, 6, i, 0, 7); ctx.fill();
    }
    // vines / underbrush
    ctx.strokeStyle = '#2e6b2e'; ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const x = (i * 89 + scroll * 0.5) % W;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + 20, H / 2, x - 10, H); ctx.stroke();
    }
    // trees
    for (const t of TREES) {
      ctx.fillStyle = '#4e342e'; ctx.fillRect(t.x - 3 * t.s, t.y - 6, 6 * t.s, 20 * t.s);
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath(); ctx.arc(t.x, t.y - 14 * t.s, 16 * t.s, 0, 7); ctx.fill();
      ctx.fillStyle = '#388e3c';
      ctx.beginPath(); ctx.arc(t.x - 5 * t.s, t.y - 20 * t.s, 10 * t.s, 0, 7); ctx.fill();
    }
    // top HUD strip
    ctx.fillStyle = 'rgba(8,14,8,0.85)'; ctx.fillRect(0, 0, W, 30);
  }
  function draw(s, dt) {
    terrain(dt);
    const st = s.s; if (!st) return;
    const shx = st.shake ? (Math.random() - 0.5) * st.shake : 0;
    const shy = st.shake ? (Math.random() - 0.5) * st.shake : 0;
    ctx.save(); ctx.translate(shx, shy);
    for (const u of st.powerups) {
      ctx.globalAlpha = Math.min(1, u.t / 2);
      ctx.fillStyle = u.color; ctx.beginPath(); ctx.arc(u.x, u.y, 8, 0, 7); ctx.fill();
      ctx.fillStyle = '#000'; ctx.font = '8px monospace'; ctx.textAlign = 'center';
      ctx.fillText(u.label, u.x, u.y + 3); ctx.globalAlpha = 1;
    }
    for (const b of st.bullets) {
      ctx.strokeStyle = b.friendly ? (b.slow ? '#80d8ff' : '#ffd54f') : '#ff5252'; ctx.lineWidth = b.friendly ? 2 : 2.5;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025); ctx.stroke();
    }
    for (const e of st.enemies) {
      if (e.dead) continue;
      const t = D.ENEMIES[e.type];
      const blink = e.hitT > 0 && Math.floor(e.hitT * 18) % 2 === 0;
      const frozen = e.slow > 0;
      ctx.fillStyle = blink ? '#fff' : frozen ? '#b3e5fc' : t.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2;
      if (e.type === 'rex') {
        // T-rex: big body + head
        ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(st.time);
        ctx.beginPath(); ctx.ellipse(0, 0, t.r * 1.2, t.r * 0.7, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(t.r * 0.8, -t.r * 0.3, t.r * 0.4, 0, 7); ctx.fill(); ctx.stroke();
        ctx.restore();
        // tiny arms
        ctx.fillStyle = blink ? '#fff' : frozen ? '#b3e5fc' : t.color;
        ctx.fillRect(e.x - 6, e.y - 8, 5, 12); ctx.fillRect(e.x + 2, e.y - 8, 5, 12);
      } else if (e.type === 'raptor') {
        // raptor: elongated body + tail
        const a = Math.atan2(st.player.y - e.y, st.player.x - e.x);
        ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a);
        ctx.beginPath(); ctx.ellipse(0, 0, t.r * 1.3, t.r * 0.6, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-t.r * 1.3, 0); ctx.lineTo(-t.r * 2.0, -t.r * 0.5); ctx.lineTo(-t.r * 2.0, t.r * 0.5); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (e.type === 'gunner') {
        ctx.beginPath(); ctx.arc(e.x, e.y, t.r, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#263238'; ctx.fillRect(e.x - 6, e.y - t.r - 6, 12, 4); // hat
      } else { // compy — tiny
        ctx.beginPath(); ctx.arc(e.x, e.y, t.r, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#4e342e'; ctx.fillRect(e.x - 2, e.y - 4, 4, 3);
      }
      ctx.fillStyle = '#000'; ctx.fillRect(e.x - 14, e.y - t.r - 10, 28, 4);
      ctx.fillStyle = e.hp / e.maxHp > 0.35 ? '#66bb6a' : '#ef5350';
      ctx.fillRect(e.x - 14, e.y - t.r - 10, 28 * (e.hp / e.maxHp), 4);
    }
    const p = st.player;
    if (!p.dead) {
      const blink = p.iframes > 0 && Math.floor(p.iframes * 15) % 2 === 0;
      ctx.fillStyle = blink ? '#fff' : '#42a5f5';
      ctx.beginPath(); ctx.arc(p.x, p.y, D.PLAYER.radius, 0, 7); ctx.fill();
      ctx.strokeStyle = '#0d47a1'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#0d47a1'; ctx.fillRect(p.x - 8, p.y - 9, 16, 4);
      const a = Math.atan2(p.aimY - p.y, p.aimX - p.x);
      ctx.strokeStyle = 'rgba(255,213,79,0.35)'; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * 15, p.y + Math.sin(a) * 15);
      ctx.lineTo(p.x + Math.cos(a) * 46, p.y + Math.sin(a) * 46); ctx.stroke(); ctx.setLineDash([]);
    }
    for (const pt of st.parts) {
      ctx.globalAlpha = Math.max(0, pt.t * 2); ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - 1.5, pt.y - 1.5, 3, 3);
    }
    ctx.globalAlpha = 1; ctx.restore();
    hud(s);
    if (s.msg && s.msgT > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(0, H - 40, W, 26);
      ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
      ctx.fillText(s.msg, W / 2, H - 22);
    }
  }
  function hud(s) {
    const st = s.s, p = st.player;
    ctx.fillStyle = 'rgba(8,10,16,0.85)'; ctx.fillRect(0, 0, W, 30);
    ctx.fillStyle = '#66bb6a'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'left';
    ctx.fillText(`BROCK  WAVE ${st.wave}/${D.MISSION.waves}`, 8, 12);
    ctx.fillText(`KILLS ${st.kills}`, 8, 25);
    ctx.fillStyle = '#ffd54f'; ctx.textAlign = 'center';
    ctx.fillText(`SCORE ${s.score}`, W / 2, 19);
    ctx.fillStyle = '#b0bec5'; ctx.textAlign = 'right';
    ctx.fillText(`${D.PLAYER.guns[p.weapon].name} ${p.weapon === 'pistol' ? '∞' : p.ammo[p.weapon]}`, W - 8, 19);
    ctx.fillStyle = '#263238'; ctx.fillRect(W - 160, 5, 70, 7); ctx.fillRect(W - 160, 15, 70, 7);
    ctx.fillStyle = '#66bb6a'; ctx.fillRect(W - 160, 5, 70 * (p.hp / D.PLAYER.maxHp), 7);
    ctx.fillStyle = '#42a5f5'; ctx.fillRect(W - 160, 15, 70 * (p.armor / D.PLAYER.maxArmor), 7);
    ctx.fillStyle = '#78909c'; ctx.font = '8px monospace'; ctx.textAlign = 'left';
    ctx.fillText('HP', W - 168, 12); ctx.fillText('AR', W - 168, 22);
  }
  return { init, draw };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
