'use strict';
// SFV manifest reveals areas (island, ruins, alienship, drug lab,
// final/mrak), sectors (uh-60, valkyr, plane), weapon models
// (knife3, m16, long scope=scoped rifle, pt02, sh_6 shotgun, freezer)
// and tagline "man-eating animals... top of the dino canyon gunner list".
const DATA = (() => {
  const WORLD = { w: 480, h: 640 };
  const PLAYER = {
    x: 240, y: 560, speed: 175, radius: 11,
    hp: 100, armor: 50, maxHp: 100, maxArmor: 50,
    weapon: 'pistol',
    guns: {
      pistol:   { dmg: 10, rate: 6,  spread: 0.04, speed: 420, ammo: Infinity, name: 'Pistol' },
      shotgun:  { dmg: 7,  rate: 2.2,spread: 0.16, speed: 360, ammo: 40,      name: 'Shotgun', pellets: 6 },
      rifle:    { dmg: 16, rate: 4,  spread: 0.02, speed: 520, ammo: 120,     name: 'M16 Rifle' },
      sniper:   { dmg: 60, rate: 1.2,spread: 0.005,speed: 700,ammo: 20,       name: 'Long scope Scope' },
      freezer:  { dmg: 4,  rate: 8,  spread: 0.05, speed: 380, ammo: 150,     name: 'Freezer', slow: 3 },
    },
    knifeDmg: 25, knifeRange: 38, knifeCd: 0.45,
  };
  const ENEMIES = {
    compy:  { hp: 12, speed: 140, dmg: 5,  score: 50,  color: '#8d6e63', r: 7,  range: 0,    ranged: false },
    raptor: { hp: 45, speed: 105, dmg: 12, score: 200, color: '#66bb6a', r: 11, range: 60,   ranged: false },
    gunner: { hp: 60, speed: 70,  dmg: 10, score: 250, color: '#5d4037', r: 11, range: 250,  ranged: true },
    rex:    { hp: 900, speed: 55, dmg: 20, score: 3000, color: '#33691e', r: 30, range: 999, ranged: true },
  };
  const MISSION = { waves: 5, waveGap: 2.2 };
  const POWERUPS = [
    { type: 'hp', label: 'MEDKIT', color: '#66bb6a' },
    { type: 'armor', label: 'ARMOR', color: '#42a5f5' },
    { type: 'ammo', label: 'AMMO', color: '#ffd54f' },
  ];
  return { WORLD, PLAYER, ENEMIES, MISSION, POWERUPS };
})();
if (typeof module !== 'undefined') module.exports = DATA;
