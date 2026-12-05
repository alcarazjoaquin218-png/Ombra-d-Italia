(() => {
"use strict";
const canvas=document.getElementById("game");
const ctx=canvas.getContext("2d",{alpha:false});
const CW=960,CH=540;
ctx.imageSmoothingEnabled=false;
const $=id=>document.getElementById(id);
const intro=$("intro"),pausePanel=$("pause"),ending=$("ending");
const held={left:false,right:false,jump:false,throw:false};
const keys=Object.create(null);
let mode="intro",lastTime=0,camera=0,score=0,lives=3,shake=0,frame=0;
const WORLD=3520,GRAVITY=.62;
let player,platforms,enemies,medals,projectiles,particles,gate,checkpointList;

function makeLevel(){
  platforms=[
    [0,465,570,75],[610,425,145,22],[790,385,150,22],[975,445,270,30],
    [1290,405,145,22],[1475,355,180,22],[1695,430,245,30],[1985,390,155,22],
    [2180,445,270,30],[2500,400,165,22],[2715,350,180,22],[2960,430,560,110],
    [370,345,105,18],[1055,315,100,18],[1530,260,100,18],[1840,300,95,18],
    [2300,335,100,18],[2810,285,100,18]
  ];
  enemies=[
    enemy(340,430,260,520,1.05,"rifle"),enemy(835,350,800,910,1.15,"patrol"),
    enemy(1080,410,990,1200,1.25,"rifle"),enemy(1510,320,1480,1630,1.1,"patrol"),
    enemy(1770,395,1710,1900,1.35,"rifle"),enemy(2040,355,1990,2130,1.2,"patrol"),
    enemy(2260,395,2200,2410,1.45,"rifle"),enemy(2780,300,2730,2860,1.25,"patrol"),
    enemy(3100,390,3000,3380,1.5,"rifle")
  ];
  medals=[[420,310],[665,385],[850,340],[1100,275],[1350,365],[1560,220],[1810,390],[2030,345],[2310,395],[2550,360],[2770,310],[3180,385]]
    .map(([x,y])=>({x,y,taken:false}));
  projectiles=[];particles=[];
  gate={x:3375,y:350,w:44,h:80};
  checkpointList=[90,1295,2190,2970];
}
function enemy(x,y,min,max,speed,type){return{x,y,min,max,speed,dir:1,type,alive:true,stun:0}}
function reset(){
  makeLevel();score=0;lives=3;camera=0;shake=0;
  player={x:92,y:417,w:28,h:48,vx:0,vy:0,face:1,onGround:false,invuln:0,throwCooldown:0,checkpoint:90,anim:0};
}
function begin(){reset();mode="play";intro.classList.add("is-hidden");pausePanel.classList.add("is-hidden");ending.classList.add("is-hidden");}
$("start").addEventListener("click",begin);
$("restart").addEventListener("click",begin);
$("resume").addEventListener("click",()=>{mode="play";pausePanel.classList.add("is-hidden")});
window.addEventListener("keydown",e=>{
  const k=e.key.toLowerCase();
  if([" ","arrowleft","arrowright","arrowup"].includes(k))e.preventDefault();
  keys[k]=true;
  if((k==="p"||k==="escape")&&mode==="play"){mode="pause";pausePanel.classList.remove("is-hidden")}
  else if((k==="p"||k==="escape")&&mode==="pause"){mode="play";pausePanel.classList.add("is-hidden")}
});
window.addEventListener("keyup",e=>{keys[e.key.toLowerCase()]=false});
window.addEventListener("blur",()=>{for(const k in keys)keys[k]=false;Object.keys(held).forEach(k=>held[k]=false)});
document.querySelectorAll("[data-hold]").forEach(button=>{
  const action=button.dataset.hold;
  const down=e=>{e.preventDefault();held[action]=true};
  const up=e=>{e.preventDefault();held[action]=false};
  button.addEventListener("pointerdown",down);
  ["pointerup","pointercancel","pointerleave"].forEach(type=>button.addEventListener(type,up));
});
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function box(x,y,w,h){return{x,y,w,h}}
function overlaps(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function particleBurst(x,y,color,count=8){
  for(let i=0;i<count;i++)particles.push({x,y,vx:(Math.random()-.5)*4,vy:-Math.random()*4-1,life:24+Math.random()*18,color});
}
function throwRock(){
  if(player.throwCooldown>0)return;
  projectiles.push({x:player.x+(player.face>0?player.w+2:-5),y:player.y+22,vx:player.face*7.2,vy:-1.6,life:75});
  player.throwCooldown=23;
}
function damage(){
  if(player.invuln>0)return;
  lives--;shake=10;player.invuln=105;
  particleBurst(player.x+14,player.y+24,"#b84d3e",13);
  if(lives<=0){finish(false);return}
  player.x=player.checkpoint;player.y=360;player.vx=0;player.vy=0;
}
function finish(won){
  mode="end";ending.classList.remove("is-hidden");
  $("ending-kicker").textContent=won?"CAPÍTULO COMPLETADO":"FIN DE LA PARTIDA";
  $("ending-title").textContent=won?"Lucia está a salvo":"Todavía hay esperanza";
  $("ending-copy").textContent=won
    ?"Después de cruzar el pueblo y superar a la milicia, Marco encuentra a Lucia. La guerra sigue afuera, pero por esta noche vuelven a estar juntos. Medallones: "+medals.filter(m=>m.taken).length+" / "+medals.length+" · Puntuación: "+score+"."
    :"Marco no pudo llegar hasta Lucia esta vez. Pero la promesa sigue en pie. Probá otra vez y encontrá el camino.";
}
function update(){
  if(mode!=="play")return;
  frame++;
  const p=player;
  const left=keys.a||keys.arrowleft||held.left;
  const right=keys.d||keys.arrowright||held.right;
  const jump=keys.w||keys.arrowup||keys[" "]||held.jump;
  const fire=keys.j||held.throw;
  p.vx=left?-3.35:right?3.35:0;
  if(left)p.face=-1;if(right)p.face=1;
  if(jump&&p.onGround){p.vy=-12.3;p.onGround=false;particleBurst(p.x+14,p.y+46,"#b8a47f",4)}
  if(fire)throwRock();
  p.throwCooldown=Math.max(0,p.throwCooldown-1);
  p.invuln=Math.max(0,p.invuln-1);
  p.anim+=Math.abs(p.vx)*.12;
  const previousBottom=p.y+p.h;
  p.vy=Math.min(13,p.vy+GRAVITY);
  p.x=clamp(p.x+p.vx,0,WORLD-p.w);
  p.y+=p.vy;p.onGround=false;
  for(const platform of platforms){
    const [x,y,w,h]=platform;
    if(p.vy>=0&&p.x+p.w>x&&p.x<x+w&&previousBottom<=y+8&&p.y+p.h>=y){
      p.y=y-p.h;p.vy=0;p.onGround=true;
    }
  }
  if(p.y>CH+150){damage()}
  for(const cp of checkpointList){if(p.x>=cp&&cp>p.checkpoint){p.checkpoint=cp;}}
  for(const e of enemies){
    if(!e.alive)continue;
    if(e.stun>0)e.stun--;
    else {e.x+=e.speed*e.dir;if(e.x<e.min||e.x>e.max)e.dir*=-1;}
    const enemyBox=box(e.x,e.y,27,42);
    if(overlaps(p,enemyBox)){
      if(p.vy>1&&p.y+p.h<e.y+23){e.alive=false;p.vy=-7.4;score+=150;particleBurst(e.x+13,e.y+20,"#d7a65a",12)}
      else damage();
    }
  }
  for(const rock of projectiles){
    rock.x+=rock.vx;rock.y+=rock.vy;rock.vy+=.12;rock.life--;
    for(const e of enemies){
      if(e.alive&&overlaps(box(rock.x-5,rock.y-5,10,10),box(e.x,e.y,27,42))){
        e.alive=false;rock.life=0;score+=150;particleBurst(e.x+13,e.y+20,"#d7a65a",10);
      }
    }
  }
  projectiles=projectiles.filter(r=>r.life>0&&r.x>camera-80&&r.x<camera+CW+100);
  for(const medal of medals){
    if(!medal.taken&&overlaps(p,box(medal.x-9,medal.y-10,18,20))){
      medal.taken=true;score+=50;particleBurst(medal.x,medal.y,"#f1c96a",8);
    }
  }
  for(const part of particles){part.x+=part.vx;part.y+=part.vy;part.vy+=.16;part.life--}
  particles=particles.filter(part=>part.life>0);
  if(overlaps(p,gate))finish(true);
  camera=clamp(p.x-CW*.37,0,WORLD-CW);
  shake=Math.max(0,shake-.65);
}
function drawBackground(){
  const sky=ctx.createLinearGradient(0,0,0,CH);
  sky.addColorStop(0,"#25394a");sky.addColorStop(.55,"#69706b");sky.addColorStop(1,"#b27b58");
  ctx.fillStyle=sky;ctx.fillRect(0,0,CW,CH);
  // Moon, distant hills, rooftops
  rect(760,68,42,42,"#e4d6b1");rect(751,78,8,22,"#e4d6b1");
  for(let i=0;i<8;i++){
    const x=i*180-(camera*.16%180);
    ctx.fillStyle=i%2?"#46534f":"#50514b";ctx.beginPath();ctx.moveTo(x-20,370);ctx.lineTo(x+78,190+(i%3)*24);ctx.lineTo(x+190,370);ctx.fill();
  }
  for(let i=0;i<11;i++){
    const x=i*130-(camera*.32%130),base=320+(i%3)*18;
    rect(x,base,74,150,"#4b4842");rect(x+7,base-12,60,15,"#62564b");
    rect(x+17,base+32,13,24,"#b58a62");rect(x+47,base+32,13,24,"#b58a62");
    rect(x+28,base+91,18,32,"#292e2d");
  }
}
function drawGround(){
  for(const [x,y,w,h] of platforms){
    rect(x,y,w,h,"#333d38");rect(x,y,w,6,"#8c8263");
    for(let i=0;i<w;i+=30){rect(x+i,y+13,13,3,"#59604e");rect(x+i+12,y+30,8,3,"#252e2c")}
  }
  for(let x=160;x<WORLD-200;x+=470){
    rect(x,385,67,80,"#51443c");rect(x+7,373,53,14,"#79614d");
    rect(x+15,412,13,29,"#292e2d");rect(x+43,405,11,16,"#292e2d");
    rect(x+5,380,9,10,"#88705a");
  }
}
function drawMedals(){
  for(const m of medals){if(m.taken)continue;const bob=Math.sin(frame*.08+m.x)*3;
    rect(m.x-7,m.y-9+bob,14,18,"#b77b35");rect(m.x-4,m.y-7+bob,8,14,"#f0ca69");
    rect(m.x-2,m.y-4+bob,4,8,"#fff0ad");
  }
}
function drawGuard(e){
  const x=Math.round(e.x),y=Math.round(e.y);
  // boots and uniform
  rect(x+3,y+32,9,9,"#242b2c");rect(x+16,y+32,9,9,"#242b2c");
  rect(x+5,y+15,18,20,"#4c584e");rect(x+2,y+19,6,13,"#39443e");rect(x+21,y+18,6,14,"#39443e");
  rect(x+7,y+5,14,13,"#c18d68");rect(x+5,y+2,18,5,"#303a3a");rect(x+9,y+9,3,2,"#211f1d");rect(x+17,y+9,3,2,"#211f1d");
  rect(x+3,y-2,22,5,"#343c3a");rect(x+9,y-6,11,5,"#343c3a");
  rect(x+(e.dir>0?24:-5),y+22,9,4,"#252c2c");
  if(e.stun>0){rect(x+8,y-17,4,4,"#f0d27c");rect(x+17,y-21,4,4,"#f0d27c")}
}
function drawMarco(){
  const p=player,x=Math.round(p.x),y=Math.round(p.y),step=p.onGround?Math.sin(p.anim)*2:0;
  if(p.invuln>0&&Math.floor(frame/5)%2===0)return;
  // clear silhouette: cap, head, scarf, coat, arms, trousers and boots
  rect(x+3,y+39+step,10,7,"#252a2d");rect(x+16,y+39-step,10,7,"#252a2d");
  rect(x+6,y+29,17,12,"#414b40");rect(x+4,y+16,21,19,"#806344");
  rect(x+1,y+20,7,15,"#6b563f");rect(x+22,y+20,7,14,"#6b563f");
  rect(x+7,y+7,16,14,"#d5a77e");rect(x+5,y+4,20,6,"#504738");
  rect(x+8,y+12,3,2,"#292321");rect(x+18,y+12,3,2,"#292321");
  rect(x+5,y+1,21,6,"#62513b");rect(x+9,y-3,13,5,"#746044");
  rect(x+8,y+22,14,4,"#b04f3c"); // scarf
  rect(x+(p.face>0?25:-4),y+23,7,5,"#d5a77e");
  rect(x+12,y+29,4,11,"#343c34"); // coat seam
}
function drawGate(){
  const x=gate.x,y=gate.y;
  rect(x+5,y,6,80,"#493c32");rect(x+34,y,6,80,"#493c32");
  rect(x,y+5,48,7,"#806448");rect(x+7,y+13,34,4,"#b18a57");
  rect(x+10,y+24,28,47,"#252d2d");rect(x+15,y+30,18,41,"#566052");
  rect(x+16,y+33,16,4,"#d2ad69");rect(x+20,y+44,8,8,"#d2ad69");
}
function drawWorld(){
  ctx.save();
  if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  ctx.translate(-Math.floor(camera),0);
  drawGround();drawGate();drawMedals();
  for(const e of enemies)if(e.alive)drawGuard(e);
  for(const r of projectiles){rect(r.x-5,r.y-5,10,10,"#b8ae98");rect(r.x-2,r.y-4,4,4,"#eee0bd")}
  drawMarco();
  for(const p of particles)rect(p.x,p.y,4,4,p.color);
  ctx.restore();
}
function drawHUD(){
  rect(0,0,CW,51,"#111923");rect(0,49,CW,2,"#a77d49");
  ctx.font="11px 'Press Start 2P'";ctx.fillStyle="#efe1c3";ctx.fillText("MARCO BELLINI",20,21);
  ctx.font="9px 'Roboto Mono'";ctx.fillStyle="#c6b995";ctx.fillText("VIDAS",22,40);
  for(let i=0;i<3;i++){rect(82+i*19,29,13,10,i<lives?"#b64f3c":"#454443");rect(85+i*19,26,7,4,i<lives?"#e18a60":"#454443")}
  ctx.font="10px 'Press Start 2P'";ctx.fillStyle="#e4bd79";ctx.fillText("PUNTOS "+String(score).padStart(5,"0"),365,26);
  ctx.font="10px 'Roboto Mono'";ctx.fillStyle="#f1d48b";ctx.fillText("✦ "+medals.filter(m=>m.taken).length+" / "+medals.length,825,27);
}
function render(){
  ctx.clearRect(0,0,CW,CH);drawBackground();drawWorld();drawHUD();
  // very subtle CRT scanlines, never obscure the character
  for(let y=2;y<CH;y+=5)rect(0,y,CW,1,"rgba(0,0,0,.07)");
}
function loop(time){
  lastTime=time;
  if(mode==="play")update();
  render();
  requestAnimationFrame(loop);
}
reset();
requestAnimationFrame(loop);
})();