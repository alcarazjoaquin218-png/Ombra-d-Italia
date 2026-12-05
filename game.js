(()=>{'use strict';
const $=id=>document.getElementById(id), canvas=$('game'),ctx=canvas.getContext('2d');
const W=960,H=540,GROUND=470;
let mode='menu',last=0,keys={},touch={},camera=0,toastTimer=0,dialogueQueue=[],dialogueActive=false;
let audioOn=true,audioCtx=null,save=JSON.parse(localStorage.getItem('ombra-save')||'null');
let level=0,score=0,player,world,enemies,projectiles,particles,items,checkpoint,boss,shake=0,elapsed=0;
const levels=[
 {name:'LA ALDEA EN SOMBRAS',chapter:'CAPÍTULO I',length:2600,sky:'#252b39',ground:'#34312e',story:'La aldea está en silencio. Demasiado silencio. Elena fue llevada hacia el norte. Marco, no mires atrás.'},
 {name:'EL BOSQUE DE LOS AUSENTES',chapter:'CAPÍTULO II',length:3100,sky:'#172a2b',ground:'#29332e',story:'Entre los árboles, cada sombra parece tener ojos. Una señal de resistencia marca el camino.'},
 {name:'LA FORTALEZA DEL NORTE',chapter:'CAPÍTULO III',length:3400,sky:'#30252b',ground:'#343039',story:'Tras los muros está el cuartel. Y en algún lugar, detrás del hierro, tu hija espera.'}
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rand=(a,b)=>a+Math.random()*(b-a);
function sound(freq=220,dur=.08,type='square',vol=.035){if(!audioOn)return;try{audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();let o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(vol,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+dur);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+dur)}catch(e){}}
function setScreen(id){document.querySelectorAll('.screen').forEach(x=>x.classList.remove('active'));$(id).classList.add('active')}
function notify(t){let el=$('toast');el.textContent=t;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1900)}
function saveGame(){localStorage.setItem('ombra-save',JSON.stringify({level,score,checkpoint:checkpoint||0}))}
function setup(l=0,fromSave=false){
 const carriedScore=score; level=l;const cfg=levels[level];camera=0;elapsed=0;shake=0;score=fromSave&&save?save.score:(l>0?carriedScore:0);checkpoint=fromSave&&save?save.checkpoint:0;
 player={x:checkpoint?checkpoint+30:75,y:GROUND-52,w:28,h:48,vx:0,vy:0,face:1,onGround:false,hp:3,stones:8,inv:0,attack:0,anim:0,dead:false};
 world={length:cfg.length,platforms:[],hazards:[],decor:[],checkpoints:[],exit:cfg.length-100};
 const add=(x,y,w,h)=>world.platforms.push({x,y,w,h});
 // handcrafted traversal rhythm
 add(260,390,145,18);add(500,350,120,18);add(700,405,160,18);add(970,365,150,18);add(1220,325,145,18);add(1470,390,170,18);add(1740,345,145,18);add(2030,390,180,18);add(2310,340,150,18);
 for(let x=390;x<cfg.length-200;x+=rand(300,470)){world.hazards.push({x,y:GROUND-12,w:35,h:12})}
 world.checkpoints=[850,1650,level===2?2600:world.length-450];
 world.decor=[];for(let x=0;x<cfg.length+600;x+=rand(90,180))world.decor.push({x,y:rand(170,340),type:Math.floor(rand(0,5)),s:rand(.6,1.5)});
 enemies=[];projectiles=[];particles=[];items=[];boss=null;
 let count=level===0?7:level===1?9:10;
 for(let i=0;i<count;i++){let x=380+i*(cfg.length-600)/count;enemies.push({x,y:GROUND-43,w:27,h:43,hp:level===2?2:1,dir:i%2?1:-1,min:x-90,max:x+90,speed:rand(.55,.9),alert:0,dead:false})}
 for(let i=0;i<12;i++)items.push({x:240+i*(cfg.length-400)/12,y:rand(285,430),got:false});
 if(level===2)boss={x:cfg.length-430,y:GROUND-80,w:58,h:80,hp:8,max:8,dir:-1,attack:0,flash:0};
 $('chapter').textContent=cfg.chapter;$('levelName').textContent=cfg.name;updateHud();
 if(!fromSave){dialogueQueue=[{who:'MARCO',text:cfg.story}];showDialogue()}
}
function updateHud(){$('hearts').textContent='♥'.repeat(player.hp)+'♡'.repeat(3-player.hp);$('relics').textContent=score;$('stones').textContent=player.stones}
function showDialogue(){if(!dialogueQueue.length){dialogueActive=false;$('dialogue').classList.add('hidden');return}dialogueActive=true;let d=dialogueQueue.shift();$('speaker').textContent=d.who;$('dialogueText').textContent=d.text;$('dialogue').classList.remove('hidden')}
$('dialogueNext').onclick=()=>{showDialogue();if(!dialogueActive)mode='play'};
function start(l=0,fromSave=false){setup(l,fromSave);mode='play';setScreen('gameScreen');last=performance.now();requestAnimationFrame(loop)}
function rect(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function burst(x,y,color,n=8){for(let i=0;i<n;i++)particles.push({x,y,vx:rand(-2.8,2.8),vy:rand(-4,1),life:rand(18,36),max:36,color,size:rand(2,5)})}
function hurt(){if(player.inv>0)return;player.hp--;player.inv=95;player.vx=-player.face*4;player.vy=-5;shake=9;sound(90,.22,'sawtooth',.06);burst(player.x+14,player.y+20,'#b84c43',12);updateHud();if(player.hp<=0){mode='dead';setTimeout(()=>showOverlay('CAÍSTE EN LA NOCHE','La promesa sigue esperando. El refugio más cercano aún te recuerda.',true),500)}}
function showOverlay(title,text,dead=false){$('overlayEyebrow').textContent=dead?'FIN DE LA PARTIDA':'JUEGO EN PAUSA';$('overlayTitle').textContent=title;$('overlayText').textContent=text;$('resumeBtn').textContent=dead?'VOLVER AL REFUGIO':'VOLVER AL JUEGO';$('overlay').classList.remove('hidden');mode=dead?'dead':'pause'}
function resume(){ $('overlay').classList.add('hidden');if(mode==='dead'){setup(level,true)}mode='play';last=performance.now();requestAnimationFrame(loop)}
function jump(){if(mode!=='play'||dialogueActive)return;if(player.onGround){player.vy=-11.8;player.onGround=false;sound(280,.07,'square',.025)}}
function throwStone(){if(mode!=='play'||dialogueActive||player.stones<=0)return;player.stones--;projectiles.push({x:player.x+player.w/2,y:player.y+18,vx:player.face*7.5,vy:-1.3,life:80});sound(500,.06);updateHud()}
function attack(){if(mode!=='play'||dialogueActive||player.attack>0)return;player.attack=18;sound(150,.08,'sawtooth',.035)}
function inputDown(k){if(k==='jump')jump();if(k==='throw')throwStone();if(k==='attack')attack();keys[k]=true}
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if([' ','arrowup','arrowleft','arrowright'].includes(k))e.preventDefault();if(!keys[k]){if(k===' '||k==='w'||k==='arrowup')jump();if(k==='j')throwStone();if(k==='k')attack();if(k==='escape'||k==='p'){if(mode==='play')showOverlay('LA NOCHE ESPERA','La historia no se irá a ninguna parte.');else if(mode==='pause')resume()}}keys[k]=true});
window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.querySelectorAll('.touch button').forEach(b=>{let k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();touch[k]=true;inputDown(k)});['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>{touch[k]=false;keys[k]=false}))});
function update(dt){
 if(mode!=='play'||dialogueActive)return;elapsed+=dt;let p=player,cfg=levels[level],speed=3.1;
 let left=keys.a||keys.arrowleft||touch.left,right=keys.d||keys.arrowright||touch.right;
 p.vx=left?-speed:right?speed:0;if(left)p.face=-1;if(right)p.face=1;p.x=clamp(p.x+p.vx*dt,0,world.length-35);
 p.vy+=.56*dt;p.y+=p.vy*dt;p.onGround=false;
 let oldY=p.y-p.vy*dt;
 if(p.y+p.h>=GROUND){p.y=GROUND-p.h;p.vy=0;p.onGround=true}
 for(let plat of world.platforms){if(p.x+p.w>plat.x&&p.x<plat.x+plat.w&&oldY+p.h<=plat.y+8&&p.y+p.h>=plat.y&&p.vy>=0){p.y=plat.y-p.h;p.vy=0;p.onGround=true}}
 if(p.y>H+80)hurt();
 if(p.inv>0)p.inv--;if(p.attack>0)p.attack--;p.anim+=Math.abs(p.vx)*.15*dt;
 for(let e of enemies){if(e.dead)continue;e.x+=e.dir*e.speed*dt;if(e.x<e.min||e.x>e.max)e.dir*=-1;if(Math.abs(p.x-e.x)<170)e.alert=1;else e.alert=0;
  if(e.alert&&Math.abs(p.x-e.x)<36&&Math.abs(p.y-e.y)<35)hurt();
  if(p.attack>0&&Math.abs((p.x+p.w/2+ p.face*27)-(e.x+e.w/2))<35&&Math.abs(p.y-e.y)<45){e.hp--;e.x+=p.face*22;if(e.hp<=0){e.dead=true;score+=2;burst(e.x,e.y,'#c7a66a',12);sound(110,.1,'triangle')} }
 }
 for(let pr of projectiles){pr.x+=pr.vx*dt;pr.y+=pr.vy*dt;pr.vy+=.15*dt;pr.life-=dt;for(let e of enemies){if(!e.dead&&rect(pr,e)){e.hp--;pr.life=0;if(e.hp<=0){e.dead=true;score+=2;burst(e.x,e.y,'#c7a66a',12)}sound(130,.1,'triangle')}}if(boss&&rect(pr,boss)){boss.hp--;boss.flash=8;pr.life=0;burst(pr.x,pr.y,'#e1bd79',5);sound(95,.1,'sawtooth')}}
 projectiles=projectiles.filter(x=>x.life>0&&x.x>camera-50&&x.x<camera+W+50);
 for(let it of items)if(!it.got&&Math.abs(p.x-it.x)<24&&Math.abs(p.y+20-it.y)<40){it.got=true;score++;sound(740,.12,'sine');burst(it.x,it.y,'#e5c27c',10);notify('RECUERDO RECUPERADO · +1')}
 for(let hz of world.hazards)if(rect(p,hz))hurt();
 for(let cp of world.checkpoints)if(Math.abs(p.x-cp)<18&&checkpoint<cp){checkpoint=cp;saveGame();notify('REFUGIO DESCUBIERTO');sound(420,.3,'sine')}
 if(boss){boss.x+=boss.dir*.55*dt;if(boss.x<world.length-650||boss.x>world.length-300)boss.dir*=-1;boss.attack-=dt;if(boss.attack<=0){boss.attack=100;projectiles.push({x:boss.x,y:boss.y+35,vx:-4.8,vy:-.3,life:150,enemy:true})}if(boss.flash>0)boss.flash-=dt;if(rect(p,boss)&&p.attack>0&&Math.abs(p.x-boss.x)<80){boss.hp-=.12*dt;boss.flash=4}if(boss.hp<=0){boss=null;notify('EL COMANDANTE HA CAÍDO')}}
 for(let pr of projectiles)if(pr.enemy&&rect(pr,p)) {pr.life=0;hurt()}
 for(let q of particles){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=.12*dt;q.life-=dt}particles=particles.filter(q=>q.life>0);
 let target=clamp(p.x-W*.36,0,world.length-W);camera+=(target-camera)*.1;if(shake>0)shake*=.82;
 if(p.x>world.exit&&(!boss||boss.hp<=0)){if(level<2){level++;setup(level);mode='play'}else finish()}
 updateHud();
}
function finish(){mode='end';setScreen('endScreen');$('endTitle').textContent='LA PROMESA';$('endText').textContent='Entre ruinas, miedo y silencio, Marco encontró a Elena. Afuera, la guerra todavía no había terminado. Pero aquella noche, por primera vez en mucho tiempo, volvieron a estar juntos.';$('endStats').textContent='RECUERDOS RECUPERADOS: '+score+'   ·   ITALIA, 1944';localStorage.removeItem('ombra-save')}
function draw(){
 let cfg=levels[level];ctx.save();let sx=shake?rand(-shake,shake):0;ctx.translate(sx,0);
 let grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,cfg.sky);grad.addColorStop(1,'#0a0c12');ctx.fillStyle=grad;ctx.fillRect(-10,0,W+20,H);
 // distant moon and layered hills
 ctx.fillStyle='#e2d2a7';ctx.globalAlpha=.6;ctx.beginPath();ctx.arc(760-camera*.03,100,34,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
 for(let layer=0;layer<3;layer++){ctx.fillStyle=['#202735','#182129','#111820'][layer];ctx.beginPath();ctx.moveTo(0,GROUND);for(let x=0;x<=W+20;x+=20){let wx=x+camera*(.12+layer*.13);let y=300+layer*45+Math.sin(wx*.006+layer)*30+Math.sin(wx*.017)*13;ctx.lineTo(x,y)}ctx.lineTo(W,GROUND);ctx.fill()}
 ctx.save();ctx.translate(-camera,0);
 // silhouettes: village / trunks
 for(let d of world.decor){let x=d.x;if(x<camera-100||x>camera+W+100)continue;ctx.fillStyle=['#171b22','#25252a','#131b1c','#30302e','#1a2028'][d.type];if(level===1){ctx.fillRect(x,160,12,310);ctx.fillRect(x-18,210,48,18);ctx.fillRect(x-10,250,35,15)}else{ctx.fillRect(x,GROUND-150*d.s,18*d.s,150*d.s);ctx.fillRect(x-18*d.s,GROUND-150*d.s,55*d.s,12*d.s);ctx.fillRect(x+8*d.s,GROUND-190*d.s,12*d.s,50*d.s)}}
 // ground
 ctx.fillStyle=cfg.ground;ctx.fillRect(0,GROUND,world.length,H-GROUND);ctx.fillStyle='#6b6253';ctx.fillRect(0,GROUND,world.length,4);
 for(let x=0;x<world.length;x+=80){ctx.fillStyle='#ffffff0a';ctx.fillRect(x+rand(0,15),GROUND+rand(10,55),rand(10,30),2)}
 for(let plat of world.platforms){ctx.fillStyle='#4b4945';ctx.fillRect(plat.x,plat.y,plat.w,plat.h);ctx.fillStyle='#a18d6a';ctx.fillRect(plat.x,plat.y,plat.w,3);ctx.fillStyle='#171a20';ctx.fillRect(plat.x+8,plat.y+plat.h,plat.w-12,7)}
 for(let hz of world.hazards){ctx.fillStyle='#8c403a';for(let x=0;x<hz.w;x+=10){ctx.beginPath();ctx.moveTo(hz.x+x,hz.y+hz.h);ctx.lineTo(hz.x+x+5,hz.y);ctx.lineTo(hz.x+x+10,hz.y+hz.h);ctx.fill()}}
 for(let cp of world.checkpoints){ctx.fillStyle='#8b3934';ctx.fillRect(cp,GROUND-70,5,70);ctx.fillStyle='#c7a66a';ctx.beginPath();ctx.moveTo(cp+5,GROUND-68);ctx.lineTo(cp+38,GROUND-57);ctx.lineTo(cp+5,GROUND-45);ctx.fill()}
 for(let it of items)if(!it.got){ctx.save();ctx.translate(it.x,it.y+Math.sin(elapsed*.08+it.x)*4);ctx.rotate(elapsed*.025);ctx.fillStyle='#d9b66f';ctx.fillRect(-6,-6,12,12);ctx.strokeStyle='#fff0c4';ctx.strokeRect(-6,-6,12,12);ctx.restore()}
 for(let e of enemies)if(!e.dead)drawGuard(e);
 if(boss)drawBoss(boss);
 for(let pr of projectiles){ctx.fillStyle=pr.enemy?'#d85c48':'#b8b2a1';ctx.beginPath();ctx.arc(pr.x,pr.y,pr.enemy?7:4,0,Math.PI*2);ctx.fill()}
 drawMarco(player);
 for(let q of particles){ctx.globalAlpha=q.life/q.max;ctx.fillStyle=q.color;ctx.fillRect(q.x,q.y,q.size,q.size);ctx.globalAlpha=1}
 // exit arch
 ctx.fillStyle='#17191e';ctx.fillRect(world.exit,GROUND-100,62,100);ctx.strokeStyle='#b49b6a';ctx.lineWidth=4;ctx.strokeRect(world.exit,GROUND-100,62,100);ctx.fillStyle='#d4bd87';ctx.fillRect(world.exit+28,GROUND-8,6,8);
 ctx.restore();
 // vignette and film grain
 let vg=ctx.createRadialGradient(W/2,H/2,120,W/2,H/2,580);vg.addColorStop(.55,'transparent');vg.addColorStop(1,'#0009');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
 ctx.fillStyle='#ffffff09';for(let i=0;i<100;i++){let x=(i*97+elapsed*2)%W,y=(i*53+elapsed*3)%H;ctx.fillRect(x,y,1,1)}
 ctx.restore();
}
function drawMarco(p){if(p.inv>0&&Math.floor(p.inv/5)%2===0)return;let x=p.x,y=p.y,walk=Math.sin(p.anim)*4;ctx.save();ctx.translate(x+p.w/2,y);ctx.scale(p.face,1);
 // shadow
 ctx.fillStyle='#0008';ctx.beginPath();ctx.ellipse(0,48,19,4,0,0,Math.PI*2);ctx.fill();
 // legs
 ctx.fillStyle='#25252a';ctx.fillRect(-9,30,8,17+walk);ctx.fillRect(2,30,8,17-walk);ctx.fillStyle='#171719';ctx.fillRect(-11,44+walk,12,5);ctx.fillRect(1,44-walk,13,5);
 // coat
 ctx.fillStyle='#4a4b43';ctx.fillRect(-12,10,24,24);ctx.fillStyle='#77705b';ctx.fillRect(-11,12,22,4);ctx.fillStyle='#393a35';ctx.fillRect(-14,17,5,18);ctx.fillRect(9,17,5,18);
 // scarf
 ctx.fillStyle='#8b3934';ctx.fillRect(-7,8,15,5);ctx.fillRect(4,10,4,14);
 // head and cap
 ctx.fillStyle='#c59c78';ctx.fillRect(-8,-5,16,16);ctx.fillStyle='#292a2b';ctx.fillRect(-10,-8,20,6);ctx.fillRect(-7,-12,15,5);ctx.fillStyle='#17191d';ctx.fillRect(2,0,3,3);
 // backpack
 ctx.fillStyle='#66513c';ctx.fillRect(-16,14,5,17);ctx.fillStyle='#a58a5d';ctx.fillRect(-15,17,3,2);
 if(p.attack>0){ctx.strokeStyle='#e7d5ad';ctx.lineWidth=4;ctx.beginPath();ctx.arc(13,20,25,-.9,.9);ctx.stroke()}
 ctx.restore()}
function drawGuard(e){ctx.fillStyle='#0007';ctx.fillRect(e.x-3,GROUND-2,34,4);ctx.fillStyle='#3b4142';ctx.fillRect(e.x,e.y+10,e.w,e.h-10);ctx.fillStyle='#62675f';ctx.fillRect(e.x+4,e.y+13,18,8);ctx.fillStyle='#b58d6e';ctx.fillRect(e.x+6,e.y,e.w-12,13);ctx.fillStyle='#282a2d';ctx.fillRect(e.x+3,e.y-5,e.w-6,7);ctx.fillStyle='#17191d';ctx.fillRect(e.x+e.w-2,e.y+20,7,24);if(e.alert){ctx.fillStyle='#c75b4f';ctx.fillRect(e.x+10,e.y-14,6,6)}}
function drawBoss(b){ctx.fillStyle='#0008';ctx.fillRect(b.x-6,GROUND-3,b.w+12,6);ctx.fillStyle=b.flash>0?'#d8b77c':'#3b3336';ctx.fillRect(b.x,b.y+15,b.w,b.h-15);ctx.fillStyle='#b18b6e';ctx.fillRect(b.x+12,b.y,b.w-24,20);ctx.fillStyle='#1b1b20';ctx.fillRect(b.x+5,b.y-7,b.w-10,12);ctx.fillStyle='#9e473e';ctx.fillRect(b.x+14,b.y+24,30,7);ctx.fillStyle='#d0b77f';ctx.fillRect(b.x+9,b.y+42,40,5);ctx.fillStyle='#08090c';ctx.fillRect(b.x+5,b.y-24,48,5);ctx.fillStyle='#b8493f';ctx.fillRect(b.x+5,b.y-24,48*b.hp/b.max,5)}
function loop(t){if(mode!=='play')return;let dt=Math.min(2,(t-last)/16.67||1);last=t;update(dt);draw();if(mode==='play')requestAnimationFrame(loop)}
$('startBtn').onclick=()=>{save=null;localStorage.removeItem('ombra-save');start(0)};
$('continueBtn').onclick=()=>{if(save)start(save.level||0,true);else start(0)};
$('continueBtn').style.display=save?'block':'none';
$('pauseBtn').onclick=()=>{if(mode==='play')showOverlay('LA NOCHE ESPERA','La historia no se irá a ninguna parte.')};
$('resumeBtn').onclick=resume;$('restartBtn').onclick=()=>{setup(level,true);$('overlay').classList.add('hidden');mode='play';last=performance.now();requestAnimationFrame(loop)};
$('menuBtn').onclick=()=>{mode='menu';$('overlay').classList.add('hidden');setScreen('titleScreen')};
$('againBtn').onclick=()=>start(0);$('endMenuBtn').onclick=()=>{setScreen('titleScreen');mode='menu'};
$('soundBtn').onclick=()=>{audioOn=!audioOn;$('soundBtn').textContent='♫ SONIDO: '+(audioOn?'ON':'OFF');sound(440,.1)};
if(!save)$('continueBtn').style.display='none';
setScreen('titleScreen');
})();