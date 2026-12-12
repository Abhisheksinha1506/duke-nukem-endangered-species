'use strict';
const SIM = (() => {
  const D = DATA, W = D.WORLD;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;

  function create() { return { phase: 'title', score: 0, msg: '', msgT: 0 }; }
  function start(s) {
    s.s = {
      time: 0, wave: 0, waveT: 1.2, score: 0, kills: 0,
      player: { x: W.w / 2, y: W.h - 90, hp: D.PLAYER.maxHp, armor: D.PLAYER.maxArmor,
        weapon: 'pistol', ammo: { pistol: Infinity, shotgun: 40, rifle: 120, sniper: 20, freezer: 150 },
        fireCd: 0, knifeCd: 0, hurtT: 0, dead: false, iframes: 0 },
      enemies: [], bullets: [], parts: [], powerups: [], shake: 0,
    };
    s.score = 0; s.phase = 'play';
    s.msg = 'THE JUNGLE IS HUNTING YOU'; s.msgT = 3;
  }
  function toast(s, m) { s.msg = m; s.msgT = 2; }
  function burst(s, x, y, color, n) {
    for (let i = 0; i < n; i++) s.s.parts.push({ x, y, vx: rand(-90, 90), vy: rand(-90, 90), t: rand(0.3, 0.6), color });
  }
  function blocked(x, y, r) { return x < r || x > W.w - r || y < r + 30 || y > W.h - r; }
  function moveE(e, dx, dy) {
    const r = e.r ?? 10;
    if (!blocked(e.x + dx, e.y, r)) e.x += dx;
    if (!blocked(e.x, e.y + dy, r)) e.y += dy;
  }

  function spawnWave(s) {
    const st = s.s; st.wave++;
    const isBoss = st.wave === D.MISSION.waves;
    const n = isBoss ? 1 : 2 + Math.floor(st.wave * 1.2);
    const pool = isBoss ? ['rex'] : (st.wave >= 3 ? ['compy', 'raptor', 'gunner'] : ['compy', 'raptor']);
    for (let i = 0; i < n; i++) {
      const type = pool[Math.floor(Math.random() * pool.length)];
      const edge = Math.floor(rand(0, 4));
      const x = edge < 2 ? rand(40, W.w - 40) : edge === 2 ? 25 : W.w - 25;
      const y = edge < 2 ? (edge === 0 ? 50 : W.h - 20) : rand(80, W.h - 80);
      const t = D.ENEMIES[type];
      st.enemies.push({ type, x, y, hp: t.hp, maxHp: t.hp, fireCd: rand(0.6, 1.6),
        hitT: 0, slow: 0, dead: false, weave: rand(0, TAU), strafe: Math.random() < 0.5 ? 1 : -1,
        volley: rand(1, 2), chargeT: 0 });
      burst(s, x, y, t.color, 8);
    }
    toast(s, isBoss ? '⚠ THE KING REX ⚠' : `WAVE ${st.wave}/${D.MISSION.waves}`);
  }

  function hurtPlayer(s, dmg) {
    const p = s.s.player;
    if (p.dead || p.iframes > 0) return;
    if (p.armor > 0) { const ab = Math.min(p.armor, dmg); p.armor -= ab; dmg -= ab; }
    p.hp -= dmg; p.hurtT = 0.25; p.iframes = 0.4;
    burst(s, p.x, p.y, '#ef5350', 8); s.s.shake = 4;
    if (p.hp <= 0) { p.hp = 0; p.dead = true; s.phase = 'lose'; toast(s, 'EXTINCT'); s.msgT = 999; }
  }
  function killEnemy(s, e) {
    const t = D.ENEMIES[e.type];
    e.dead = true; s.s.score += t.score; s.s.kills++; s.score += t.score;
    burst(s, e.x, e.y, t.color, 22); burst(s, e.x, e.y, '#ff7043', 12);
    s.s.shake = 6;
    if (Math.random() < 0.35) {
      const pu = D.POWERUPS[Math.floor(Math.random() * D.POWERUPS.length)];
      s.s.powerups.push({ x: e.x, y: e.y, type: pu.type, label: pu.label, color: pu.color, t: 10 });
    }
    toast(s, `${e.type.toUpperCase()} DOWN +${t.score}`);
  }

  function updatePlayer(s, inp, dt) {
    const p = s.s.player, P = D.PLAYER;
    if (p.dead) return;
    if (p.iframes > 0) p.iframes -= dt;
    if (p.hurtT > 0) p.hurtT -= dt;
    if (p.fireCd > 0) p.fireCd -= dt;
    if (p.knifeCd > 0) p.knifeCd -= dt;
    let mx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0), my = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
    const ml = Math.hypot(mx, my) || 1;
    moveE(p, (mx / ml) * P.speed * dt, (my / ml) * P.speed * dt);
    p.aimX = inp.aimX ?? p.x; p.aimY = inp.aimY ?? p.y - 60;
    const order = ['pistol', 'shotgun', 'rifle', 'sniper', 'freezer'];
    if (inp.weaponKey) {
      p.weapon = order[(order.indexOf(p.weapon) + 1) % order.length];
      toast(s, `WEAPON: ${D.PLAYER.guns[p.weapon].name}`);
      inp.weaponKey = false;
    }
    if ((inp.fire || inp.mouseFire) && p.fireCd <= 0) {
      const w = D.PLAYER.guns[p.weapon];
      const ammo = p.ammo[p.weapon];
      if (ammo <= 0) { toast(s, 'OUT OF AMMO'); p.weapon = 'pistol'; return; }
      if (p.weapon !== 'pistol') p.ammo[p.weapon]--;
      p.fireCd = 1 / w.rate;
      const pellets = w.pellets || 1;
      const a0 = Math.atan2(p.aimY - p.y, p.aimX - p.x);
      for (let k = 0; k < pellets; k++) {
        const a = a0 + (k - (pellets - 1) / 2) * w.spread * 0.5 + rand(-w.spread, w.spread);
        s.s.bullets.push({ x: p.x + Math.cos(a) * 16, y: p.y + Math.sin(a) * 16,
          vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed, life: 1.2, dmg: w.dmg, friendly: true, slow: w.slow || 0 });
      }
    }
    if (inp.knife && p.knifeCd <= 0) {
      p.knifeCd = P.knifeCd;
      const a = Math.atan2(p.aimY - p.y, p.aimX - p.x);
      const kx = p.x + Math.cos(a) * P.knifeRange, ky = p.y + Math.sin(a) * P.knifeRange;
      burst(s, kx, ky, '#eceff1', 8);
      for (const e of s.s.enemies) {
        if (!e.dead && Math.hypot(e.x - kx, e.y - ky) < e.r + 12) { e.hp -= P.knifeDmg; e.hitT = 0.1; if (e.hp <= 0) killEnemy(s, e); }
      }
    }
  }

  function updateEnemies(s, dt) {
    const st = s.s, p = st.player;
    for (const e of st.enemies) {
      if (e.dead) continue;
      const t = D.ENEMIES[e.type];
      if (e.hitT > 0) e.hitT -= dt;
      if (e.slow > 0) e.slow -= dt;
      const spd = t.speed * (e.slow > 0 ? 0.35 : 1);
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
      e.weave += dt * 2;
      let mx = 0, my = 0;
      if (e.type === 'rex') {
        if (d > 150) { mx = (dx / d) * spd; my = (dy / d) * spd; }
        else { mx = (-dy / d) * spd * e.strafe; my = (dx / d) * spd * e.strafe; }
        e.chargeT -= dt;
        if (e.chargeT <= 0) { e.chargeT = 4; e.strafe *= -1; toast(s, 'KING REX CHARGES!'); }
        e.volley -= dt;
        if (e.volley <= 0 && !p.dead) {
          e.volley = 3.4;
          for (let k = 0; k < 10; k++) {
            const a = k * TAU / 10 + st.time;
            st.bullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 180, vy: Math.sin(a) * 180, life: 2.4, dmg: t.dmg, friendly: false });
          }
        }
      } else if (e.type === 'raptor' || e.type === 'compy') {
        // pure melee — chase and bite
        if (d > t.range) { mx = (dx / d) * spd; my = (dy / d) * spd; }
      } else { // gunner: keep range, strafe, shoot
        if (d > t.range * 0.65) { mx = (dx / d) * spd; my = (dy / d) * spd; }
        else { mx = Math.sin(e.weave) * spd * 0.7 + (-dy / d) * spd * 0.4 * e.strafe; my = Math.cos(e.weave) * spd * 0.4 * e.strafe; }
        e.fireCd -= dt;
        if (e.fireCd <= 0 && d < t.range && !p.dead) {
          e.fireCd = rand(0.9, 1.7);
          const a = Math.atan2(p.y - e.y, p.x - e.x) + rand(-0.09, 0.09);
          st.bullets.push({ x: e.x + Math.cos(a) * t.r, y: e.y + Math.sin(a) * t.r,
            vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, life: 1.5, dmg: t.dmg, friendly: false });
        }
      }
      moveE(e, mx * dt, my * dt);
      // soft separation from player: prevents exact stacking (unhittable)
      {
        const pdx = e.x - p.x, pdy = e.y - p.y, pd = Math.hypot(pdx, pdy) || 1;
        const minD = (t.r ?? 10) + D.PLAYER.radius + 2;
        if (pd < minD) { e.x += (pdx / pd) * (minD - pd); e.y += (pdy / pd) * (minD - pd); }
      }
      if (!p.dead && d < t.r + D.PLAYER.radius + 6) hurtPlayer(s, t.dmg);
      for (const o of st.enemies) {
        if (o === e || o.dead) continue;
        const ox = e.x - o.x, oy = e.y - o.y, od = Math.hypot(ox, oy);
        const min = (e.r ?? 10) + (o.r ?? 10) + 4;
        if (od > 0 && od < min) { e.x += (ox / od) * 20 * dt; e.y += (oy / od) * 20 * dt; }
      }
    }
    st.enemies = st.enemies.filter(e => !e.dead);
  }

  function updateBullets(s, dt) {
    const st = s.s, p = st.player;
    for (let i = st.bullets.length - 1; i >= 0; i--) {
      const b = st.bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      let dead = b.life <= 0 || b.x < -10 || b.x > W.w + 10 || b.y < 30 || b.y > W.h + 10;
      if (!dead && b.friendly) {
        for (const e of st.enemies) {
          const t = D.ENEMIES[e.type];
          if (Math.hypot(b.x - e.x, b.y - e.y) < t.r + 4) {
            e.hp -= b.dmg; e.hitT = 0.08;
            if (b.slow) e.slow = Math.max(e.slow, b.slow);
            if (e.hp <= 0) killEnemy(s, e);
            dead = true; break;
          }
        }
      } else if (!dead && !b.friendly && !p.dead) {
        if (Math.hypot(b.x - p.x, b.y - p.y) < D.PLAYER.radius + 3) { hurtPlayer(s, b.dmg); dead = true; }
      }
      if (dead) st.bullets.splice(i, 1);
    }
  }
  function updatePowerups(s, dt) {
    const st = s.s, p = st.player;
    for (let i = st.powerups.length - 1; i >= 0; i--) {
      const u = st.powerups[i];
      u.t -= dt; u.y += 40 * dt;
      if (u.t <= 0) { st.powerups.splice(i, 1); continue; }
      if (!p.dead && Math.hypot(u.x - p.x, u.y - p.y) < 20) {
        if (u.type === 'hp') { p.hp = Math.min(D.PLAYER.maxHp, p.hp + 30); toast(s, 'MEDKIT +30'); }
        if (u.type === 'armor') { p.armor = Math.min(D.PLAYER.maxArmor, p.armor + 25); toast(s, 'ARMOR +25'); }
        if (u.type === 'ammo') { p.ammo.shotgun += 15; p.ammo.rifle += 40; p.ammo.sniper += 5; p.ammo.freezer += 50; toast(s, 'AMMO RESTOCK'); }
        burst(s, u.x, u.y, u.color, 10);
        st.powerups.splice(i, 1);
      }
    }
  }

  function step(s, inp, dt) {
    dt = Math.min(dt, 0.05);
    const st = s.s; if (!st) return;
    if (s.phase === 'title') return;
    if (['win', 'lose'].includes(s.phase)) {
      for (const pt of st.parts) { pt.t -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; }
      st.parts = st.parts.filter(p => p.t > 0);
      if (s.msgT > 0 && s.msgT < 900) s.msgT -= dt;
      return;
    }
    st.time += dt;
    updatePlayer(s, inp, dt);
    if (s.phase === 'play') {
      updateEnemies(s, dt); updateBullets(s, dt); updatePowerups(s, dt);
      st.waveT -= dt;
      if (st.waveT <= 0) {
        if (st.enemies.length === 0) {
          if (st.wave < D.MISSION.waves) { spawnWave(s); st.waveT = D.MISSION.waveGap; }
          else { s.phase = 'win'; toast(s, `THE JUNGLE IS YOURS — SCORE ${s.score}`); s.msgT = 999; }
        } else st.waveT = 0.4;
      }
    }
    for (const pt of st.parts) { pt.t -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; }
    st.parts = st.parts.filter(p => p.t > 0);
    if (s.msgT > 0 && s.msgT < 900) s.msgT -= dt;
    if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 20);
  }
  return { create, start, step };
})();
if (typeof module !== 'undefined') module.exports = SIM;
