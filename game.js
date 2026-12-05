(() => {
'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
ctx.imageSmoothingEnabled=false;
const W=960,H=540,keys={};
const intro=document.getElementById('intro'),pauseLayer=document.getElementById('pause'),endLayer=document.getElementById('end');
let state='intro',last=0,camera=0,score=0,lives=3,level=0,shake=0,toast='',toastTimer=0;
const worldW=3000,gravity=.55;
let player,platforms,enemies,coins,stones,particles,exit,checkpoints;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
function reset(){
 score=0;lives=3;camera=0;level=0;buildLevel();player={x:70,y:390,w:24,h:36,vx:0,vy:0,ground:false,face:1,inv:0,throwCd:0,anim:0,checkpoint:70};
}
function buildLevel(){
 platforms=[
 [0,470,500,70],[540,430,130,24],[710,390,150,24],[900,445,250,25],[1210,400,130,24],[1400,350,180,24],[1630,430,230,25],[1920,385,150,24],[2130,440,250,25],[2450,390,170,24],[2700,460,300,80],
 [360,350,90,18],[1020,315,100,18],[1510,250,90,18],[1850,300,90,18],[2290,330,100,18]
 ];
 enemies=[
 {x:330,y:432,min:270,max:460,v:1.0,alive:true,type:0},
 {x:780,y:354,min:720,max:840,v:1.15,alive:true,type:1},
 {x:1050,y:409,min:930,max:1120,v:1.25,alive:true,type:0},
 {x:1470,y:314,min:1410,max:1550,v:1.2,alive:true,type:1},
 {x:1740,y:394,min:1650,max:1820,v:1.35,alive:true,type:0},
 {x:2190,y:404,min:2150,max:2350,v:1.4,alive:true,type:1},
 {x:2570,y:354,min:2470,max:2600,v:1.4,alive:true,type:0}
 ];
 coins=[[390,315],[585,390],[760,345],[1045,275],[1280,365],[1545,210],[1775,395],[1960,350],[2220,390],[2340,295],[2520,355]].map(([x,y])=>({x,y,taken:false}));
 stones=[];particles=[];exit={x:2820,y:390,w:38,h:70};checkpoints=[70,1215,2140];
}
function start(){reset();state='play';intro.classList.add('hidden');pauseLayer.classList.add('hidden');endLayer.classList.add('hidden');}
document.getElementById('startBtn').onclick=start;
document.getElementById('againBtn').onclick=start;
document.getElementById('resumeBtn').onclick=()=>{state='play';pauseLayer.classList.add('hidden')};
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();keys[k]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();if((k==='p'||k==='escape')&&state==='play'){state='pause';pauseLayer.classList.remove('hidden')}else if((k==='p'||k==='escape')&&state==='pause'){state='play';pauseLayer.classList.add('hidden')}});
window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
function hit(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function puff(x,y,color,n=7){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*4,vy:-Math.random()*4-1,life:25+Math.random()*15,color})}
function throwStone(){if(player.throwCd>0)return;stones.push({x:player.x+(player.face>0?player.w:0),y:player.y+15,vx:player.face*6,vy:-1.3,life:70});player.throwCd=28}
function update(dt){
 if(state!=='play')return;
 const p=player;p.anim+=dt;p.inv=Math.max(0,p.inv-dt);p.throwCd=Math.max(0,p.throwCd-dt);
 const left=keys.a||keys.arrowleft,right=keys.d||keys.arrowright;
 p.vx=left?-3.2:right?3.2:0;if(left)p.face=-1;if(right)p.face=1;
 if((keys.w||keys.arrowup||keys[' '])&&p.ground){p.vy=-11.2;p.ground=false;puff(p.x+12,p.y+35,'#c6ad83',4)}
 if(keys.j)throwStone();
 p.vy=Math.min(12,p.vy+gravity);p.x=clamp(p.x+p.vx,0,worldW-p.w);p.y+=p.vy;p.ground=false;
 for(const pl of platforms){let [x,y,w,h]=pl;if(p.vy>=0&&p.x+p.w>x&&p.x<x+w&&p.y+p.h>=y&&p.y+p.h-p.vy<=y+8){p.y=y-p.h;p.vy=0;p.ground=true}}
 if(p.y>H+100)hurt();
 for(const cp of checkpoints)if(p.x>cp&&p.checkpoint<cp)p.checkpoint=cp;
 enemies.forEach(e=>{if(!e.alive)return;e.x+=e.v;if(e.x<e.min||e.x>e.max)e.v*=-1;if(hit(p,{x:e.x,y:e.y,w:24,h:35})){if(p.vy>1&&p.y+p.h<e.y+18){e.alive=false;p.vy=-7;score+=100;puff(e.x+12,e.y+15,'#d7a65a',12)}else if(p.inv<=0)hurt()}});
 stones.forEach(s=>{s.x+=s.vx;s.y+=s.vy;s.vy+=.12;s.life--;enemies.forEach(e=>{if(e.alive&&hit({x:s.x-5,y:s.y-5,w:10,h:10},{x:e.x,y:e.y,w:24,h:35})){e.alive=false;s.life=0;score+=100;puff(e.x+12,e.y+15,'#d7a65a',10)}})});stones=stones.filter(s=>s.life>0&&s.x>camera-50&&s.x<camera+W+100);
 coins.forEach(c=>{if(!c.taken&&hit(p,{x:c.x-9,y:c.y-9,w:18,h:18})){c.taken=true;score+=50;puff(c.x,c.y,'#f2c65f',8)}});
 particles.forEach(a=>{a.x+=a.vx;a.y+=a.vy;a.vy+=.15;a.life--});particles=particles.filter(a=>a.life>0);
 if(p.x>exit.x&&p.y+p.h>exit.y-5){finish(true)}
 camera=clamp(p.x-W*.38,0,worldW-W);shake=Math.max(0,shake-.7);toastTimer=Math.max(0,toastTimer-dt);
}
function hurt(){if(player.inv>0)return;lives--;player.inv=100;shake=12;puff(player.x+12,player.y+18,'#b84d3e',14);if(lives<=0){finish(false);return}player.x=player.checkpoint;player.y=360;player.vx=0;player.vy=0}
function finish(win){state='end';endLayer.classList.remove('hidden');document.getElementById('endEyebrow').textContent=win?'FINE DEL CAPITOLO':'LA NOCHE SE CIERRA';document.getElementById('endTitle').textContent=win?'Un abrazo en la oscuridad':'Todavía hay esperanza';document.getElementById('endText').textContent=win?'Encontraste a Lucia. Entre ruinas y miedo, padre e hija vuelven a estar juntos. La guerra no pudo apagar esa promesa. Medallones reunidos: '+coins.filter(c=>c.taken).length+' · Puntuación: '+score+'.':'Marco cae, pero la historia no termina aquí. Volvé a intentarlo: Lucia todavía espera. Puntuación: '+score+'.'}
function drawSky(){
 let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#283747');g.addColorStop(.58,'#6a5a55');g.addColorStop(1,'#c08b61');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // moon and distant hills
 rect(760-camera*.08,72,48,48,'#d8c6a1');rect(770-camera*.08,62,28,10,'#d8c6a1');
 for(let i=0;i<7;i++){let x=i*190-(camera*.18%190);ctx.fillStyle=i%2?'#4a4b4b':'#55504b';ctx.beginPath();ctx.moveTo(x,365);ctx.lineTo(x+95,180+(i%3)*22);ctx.lineTo(x+210,365);ctx.fill()}
 for(let i=0;i<9;i++){let x=i*145-(camera*.35%145);rect(x,290+(i%3)*22,72,120,'#494342');rect(x+9,280+(i%3)*22,54,15,'#625248');rect(x+20,315+(i%3)*22,12,25,'#b28b62');rect(x+47,315+(i%3)*22,12,25,'#b28b62')}
}
function drawWorld(){
 ctx.save();if(shake)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);ctx.translate(-Math.floor(camera),0);
 // ground
 platforms.forEach(([x,y,w,h],i)=>{rect(x,y,w,h,'#343c37');rect(x,y,w,6,'#7c795d');for(let j=0;j<w;j+=28){rect(x+j,y+10,13,3,'#4e5547');rect(x+j+8,y+26,7,3,'#242b29')}});
 // ruins and props
 for(let x=180;x<worldW;x+=430){rect(x,380,64,90,'#51433c');rect(x+9,366,46,16,'#75604c');rect(x+18,410,14,30,'#252b2a');rect(x+42,400,10,15,'#262a29')}
 // exit marker
 rect(exit.x+12,exit.y-45,4,45,'#493a31');rect(exit.x+16,exit.y-42,48,25,'#a74e39');rect(exit.x+16,exit.y-42,48,4,'#e1bd7b');rect(exit.x+24,exit.y-31,5,5,'#f1d59b');
 // checkpoints
 checkpoints.slice(1).forEach(x=>{rect(x,400,3,70,'#4a3c31');rect(x+3,402,30,17,'#b18c56')});
 // collectibles
 coins.forEach(c=>{if(c.taken)return;let bob=Math.sin(performance.now()/180+c.x)*3;rect(c.x-6,c.y-8+bob,12,16,'#d9aa50');rect(c.x-3,c.y-5+bob,6,10,'#f5d98d');rect(c.x-2,c.y-2+bob,3,4,'#94673d')});
 // enemies
 enemies.forEach(e=>{if(!e.alive)return;drawGuard(e.x,e.y,e.v>0?1:-1)});
 stones.forEach(s=>{rect(s.x-4,s.y-4,8,8,'#c4b59a');rect(s.x-2,s.y-3,3,3,'#e8d8b5')});
 drawMarco(player.x,player.y,player.face,player.anim,player.inv);
 particles.forEach(a=>rect(a.x,a.y,4,4,a.color));
 ctx.restore();
}
function drawMarco(x,y,face,t,inv){
 if(inv>0&&Math.floor(t/5)%2)return;
 let step=Math.sin(t*.22)*2,xx=Math.round(x),yy=Math.round(y);
 // boots, trousers, coat, face, cap; all crisp pixel shapes
 rect(xx+3,yy+29+step,8,6,'#292d31');rect(xx+14,yy+29-step,8,6,'#292d31');
 rect(xx+5,yy+19,14,13,'#485044');rect(xx+3,yy+10,18,16,'#6c5945');rect(xx+1,yy+15,5,11,'#594a3c');rect(xx+19,yy+14,5,11,'#594a3c');
 rect(xx+6,yy+2,14,12,'#d3a77c');rect(xx+4,yy,17,5,'#4b4539');rect(xx+8,yy+5,3,2,'#282a2b');rect(xx+17,yy+5,3,2,'#282a2b');
 rect(xx+4,yy-2,18,5,'#574b3c');rect(xx+7,yy-5,13,4,'#665642');
 if(face>0){rect(xx+22,yy+17,5,5,'#d3a77c')}else{rect(xx-3,yy+17,5,5,'#d3a77c')}
}
function drawGuard(x,y,face){
 rect(x+3,y+26,8,8,'#292c2e');rect(x+14,y+26,8,8,'#292c2e');rect(x+4,y+12,17,17,'#4d5148');rect(x+2,y+15,5,12,'#394039');rect(x+19,y+15,5,12,'#394039');rect(x+6,y+3,14,11,'#c2946c');rect(x+4,y,18,5,'#303a3a');rect(x+8,y+6,3,2,'#241f1d');rect(x+16,y+6,3,2,'#241f1d');rect(x+3,y-3,20,5,'#353a37');rect(x+10,y-7,8,5,'#353a37');rect(x+(face>0?22:-5),y+17,8,3,'#292c2b');
}
function drawHUD(){
 rect(0,0,W,48,'#111923c9');rect(0,46,W,2,'#b28a52');
 ctx.fillStyle='#e8d8b5';ctx.font='12px "Press Start 2P"';ctx.fillText('MARCO BELLINI',22,21);
 ctx.font='9px "Roboto Mono"';ctx.fillStyle='#c9b894';ctx.fillText('VITE',24,39);
 for(let i=0;i<3;i++){rect(75+i*19,29,13,9,i<lives?'#b84e3c':'#494443');rect(78+i*19,26,7,3,i<lives?'#e08a61':'#494443')}
 ctx.fillStyle='#e3bd78';ctx.font='10px "Press Start 2P"';ctx.fillText('PUNTOS '+String(score).padStart(5,'0'),350,25);
 ctx.fillStyle='#d5c6a7';ctx.font='10px "Roboto Mono"';ctx.fillText('✦ '+coins.filter(c=>c.taken).length+' / '+coins.length,790,26);
 rect(0,49,W,2,'#3b3d3b');
}
function draw(){
 ctx.clearRect(0,0,W,H);drawSky();drawWorld();drawHUD();
 // subtle scanlines
 for(let y=0;y<H;y+=4)rect(0,y,W,1,'#11151a18');
}
function loop(ts){let dt=Math.min(2,(ts-last)/16.67||1);last=ts;if(state==='play')update(dt);draw();requestAnimationFrame(loop)}
requestAnimationFrame(loop);
})();