'use strict';
global.DATA = require('../js/data.js');
const D = global.DATA;
const SIM = require('../js/sim.js');
let pass=0,fail=0;
const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL:',m)}};
const s=SIM.create();
ok(s.phase==='title','title');
SIM.start(s);ok(s.phase==='play','start');
const NOP={up:false,down:false,left:false,right:false,fire:false,mouseFire:false,weaponKey:false,knife:false,aimX:240,aimY:100};
for(let i=0;i<300;i++)SIM.step(s,NOP,1/60);
ok(s.s.enemies.length>0,'wave 1 spawns');
const x0=s.s.player.x;
for(let i=0;i<30;i++)SIM.step(s,{...NOP,right:true},1/60);
ok(s.s.player.x>x0,'player moves');
// weapon cycle pistol->shotgun
s.s.player.weapon='pistol';
SIM.step(s,{...NOP,weaponKey:true},1/60);
ok(s.s.player.weapon==='shotgun','weapon cycle');
// shotgun consumes ammo
const a0=s.s.player.ammo.shotgun;
for(let i=0;i<60;i++)SIM.step(s,{...NOP,fire:true,aimX:s.s.player.x,aimY:s.s.player.y-100},1/60);
ok(s.s.player.ammo.shotgun<a0,'shotgun consumes ammo');
// knife damages nearby enemy
s.s.player.knifeCd=0;
s.s.enemies=[{type:'compy',x:s.s.player.x,y:s.s.player.y-30,hp:100,maxHp:100,fireCd:99,weave:0,hitT:0,dead:false,strafe:1,r:7}];
const ehp=s.s.enemies[0].hp;
SIM.step(s,{...NOP,knife:true,aimX:s.s.player.x,aimY:s.s.player.y-30},1/60);
ok(s.s.enemies[0].hp<ehp||s.s.enemies[0].dead,'knife damages enemy');
// freezer slows enemies
s.s.player.weapon='freezer';s.s.player.fireCd=0;s.s.player.ammo.freezer=99;
s.s.enemies=[{type:'raptor',x:s.s.player.x,y:s.s.player.y-80,hp:999,maxHp:999,fireCd:99,weave:0,hitT:0,slow:0,dead:false,strafe:1,r:11}];
const ex0=s.s.enemies[0].x;
for(let i=0;i<10;i++)SIM.step(s,{...NOP,fire:true,aimX:s.s.player.x,aimY:s.s.player.y-80},1/60);
ok(s.s.enemies[0].slow>0,'freezer applies slow');
// armor absorbs before hp
const s2=SIM.create();SIM.start(s2);
s2.s.player.iframes=0;s2.s.player.armor=50;s2.s.player.hp=100;
s2.s.bullets.push({x:s2.s.player.x,y:s2.s.player.y,vx:0,vy:0,life:1,dmg:30,friendly:false});
SIM.step(s2,NOP,1/60);
ok(s2.s.player.hp===100&&s2.s.player.armor===20,'armor absorbs damage first');
// full run -> win (god mode)
const s3=SIM.create();SIM.start(s3);
let guard=0;
while(s3.phase!=='win'&&s3.phase!=='lose'&&guard++<300000){
  s3.s.player.hp=1e9;s3.s.player.armor=50;s3.s.player.iframes=0;
  s3.s.player.weapon='rifle';s3.s.player.ammo.rifle=99999;
  const t=s3.s.enemies[0];
  SIM.step(s3,{...NOP,fire:true,aimX:t?t.x:240,aimY:t?t.y:300},1/60);
}
ok(s3.phase==='win','5 waves incl king rex -> win');
// death
const s4=SIM.create();SIM.start(s4);
let g4=0;
while(s4.phase==='play'&&g4++<200000){
  s4.s.player.iframes=0;s4.s.player.armor=0;s4.s.player.hp=10;
  s4.s.enemies=[{type:'raptor',x:s4.s.player.x,y:s4.s.player.y-5,hp:99999,maxHp:99999,fireCd:99,weave:0,hitT:0,slow:0,dead:false,strafe:1,r:11}];
  SIM.step(s4,NOP,1/60);
}
ok(s4.phase==='lose','lethal -> lose');
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail?1:0);
