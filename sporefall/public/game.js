(() => {
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);
const W=canvas.width,H=canvas.height,T=32,COLS=30,ROWS=18;
let keys={},mouse={x:W/2,y:H/2,down:false},running=false,paused=false,sound=true,ws=null,room='',playerId='local',players={},map=[],enemies=[],drops=[],particles=[],depth=1,spores=0,gel=0,kills=0,level=0,xp=0,xpNeed=5,mutations=[],last=0,attackCd=0,dashCd=0,shake=0;
const player={x:W/2,y:H/2,r:11,hp:100,maxHp:100,speed:155,damage:24,range:55,attackSpeed:.34,invuln:0,dx:1,dy:0};
const mutationPool=[
['CHITINOUS PLATING','Maximum vitality +25.',()=>{player.maxHp+=25;player.hp+=25}],
['ACID GLANDS','Attacks deal 35% more damage.',()=>player.damage*=1.35],
['TENDRIL MUSCLE','Movement speed +18%.',()=>player.speed*=1.18],
['PREDATORY NERVES','Attack cadence improves.',()=>player.attackSpeed*=.78],
['SPORAL SYMBIOSIS','Heal 30 vitality immediately.',()=>player.hp=Math.min(player.maxHp,player.hp+30)],
['BLOOD ROOT','Harvesting a creature restores 4 vitality.',()=>player.lifesteal=true]
];
function rand(a,b){return a+Math.random()*(b-a)} function pick(a){return a[Math.floor(Math.random()*a.length)]}
function log(s){$('log').innerHTML='<b>FIELD LOG</b><p>'+s+'</p>'}
function roomMap(){
 map=Array.from({length:ROWS},(_,y)=>Array.from({length:COLS},(_,x)=>(x===0||y===0||x===COLS-1||y===ROWS-1)?1:0));
 // organic room pockets, connected by broad corridors
 for(let i=0;i<34;i++){let x=2+Math.floor(Math.random()*(COLS-4)),y=2+Math.floor(Math.random()*(ROWS-4));if(Math.hypot(x-COLS/2,y-ROWS/2)>4)map[y][x]=1}
 for(let y=1;y<ROWS-1;y++)for(let x=1;x<COLS-1;x++){if(Math.random()<.025&&Math.hypot(x-COLS/2,y-ROWS/2)>5)map[y][x]=1}
 // clear central chamber and cardinal paths
 for(let y=7;y<=10;y++)for(let x=12;x<=17;x++)map[y][x]=0;
 for(let x=1;x<COLS-1;x++)map[9][x]=0;for(let y=1;y<ROWS-1;y++)map[y][15]=0;
}
function blocked(x,y,r=8){for(let yy=Math.floor((y-r)/T);yy<=Math.floor((y+r)/T);yy++)for(let xx=Math.floor((x-r)/T);xx<=Math.floor((x+r)/T);xx++)if(map[yy]?.[xx]===1)return true;return false}
function spawnEnemy(type){let x,y,tries=0;do{x=rand(50,W-50);y=rand(50,H-50);tries++}while((blocked(x,y,15)||Math.hypot(x-player.x,y-player.y)<180)&&tries<100);
 const defs={mite:[30,45,12,75,'#d58b68'],brute:[95,23,18,48,'#b5a85e'],bloom:[45,30,13,42,'#b97eae']},d=defs[type];enemies.push({x,y,type,hp:d[0]+depth*5,max:d[0]+depth*5,damage:d[1]+depth*2,r:d[2],speed:d[3],color:d[4],cd:rand(.3,1.5),phase:rand(0,6)})}
function spawnFloor(){roomMap();enemies=[];drops=[];player.x=W/2;player.y=H/2;let n=7+depth*2;for(let i=0;i<n;i++)spawnEnemy(i%7===5?'brute':i%5===3?'bloom':'mite');for(let i=0;i<5;i++)drops.push({x:rand(70,W-70),y:rand(70,H-70),type:Math.random()<.72?'spore':'gel',r:7});log('Descent '+String(depth).padStart(2,'0')+': movement detected in the growth chambers.')}
function start(){depth=1;spores=0;gel=0;kills=0;xp=0;level=0;xpNeed=5;mutations=[];Object.assign(player,{hp:100,maxHp:100,speed:155,damage:24,attackSpeed:.34,lifesteal:false});$('overlay').classList.add('hidden');$('dead').classList.add('hidden');running=true;spawnFloor();updateHud();last=performance.now();requestAnimationFrame(loop)}
function updateHud(){$('hpbar').style.width=(100*player.hp/player.maxHp)+'%';$('hptext').textContent=Math.ceil(player.hp)+' / '+player.maxHp;$('xpbar').style.width=(100*xp/xpNeed)+'%';$('xptext').textContent=xp+' SPORES';$('floor').textContent='DESCENT '+String(depth).padStart(2,'0');$('depth').textContent=String(depth).padStart(2,'0');$('spores').textContent=spores;$('gel').textContent=gel;$('mutations').innerHTML=mutations.length?mutations.map(m=>'<span>'+m+'</span>').join(''):'<span class="empty">No grafts yet.</span>'}
function particlesAt(x,y,color,n=8){for(let i=0;i<n;i++)particles.push({x,y,vx:rand(-90,90),vy:rand(-90,90),life:rand(.2,.55),max:.55,color})}
function attack(){if(attackCd>0||!running||paused)return;attackCd=player.attackSpeed;let target=null,dist=player.range+30;for(const e of enemies){let d=Math.hypot(e.x-player.x,e.y-player.y);if(d<dist){dist=d;target=e}}
 if(target){target.hp-=player.damage;particlesAt(target.x,target.y,'#d3f36b',5);shake=3;if(target.hp<=0){enemies.splice(enemies.indexOf(target),1);kills++;xp++;spores+=Math.floor(rand(1,4));if(player.lifesteal)player.hp=Math.min(player.maxHp,player.hp+4);if(Math.random()<.3)drops.push({x:target.x,y:target.y,type:'gel',r:7});if(xp>=xpNeed){xp-=xpNeed;xpNeed=Math.ceil(xpNeed*1.45);levelUp()}}}else{let a=Math.atan2(mouse.y-player.y,mouse.x-player.x);particlesAt(player.x+Math.cos(a)*30,player.y+Math.sin(a)*30,'#8cbf68',3)}}
function levelUp(){paused=true;let picks=[...mutationPool].sort(()=>Math.random()-.5).slice(0,3);$('choices').innerHTML='';picks.forEach(m=>{let b=document.createElement('button');b.innerHTML='<strong>'+m[0]+'</strong><small>'+m[1]+'</small>';b.onclick=()=>{m[2]();mutations.push(m[0]);$('levelup').classList.add('hidden');paused=false;updateHud();log('Mutation grafted: '+m[0]+'. Your body adapts.')};$('choices').appendChild(b)});$('levelup').classList.remove('hidden')}
function move(dt){let ax=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),ay=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0),l=Math.hypot(ax,ay)||1;ax/=l;ay/=l;
 if(keys.shift&&dashCd<=0&&(ax||ay)){player.x+=ax*100;player.y+=ay*100;dashCd=1.1;player.invuln=.25;particlesAt(player.x,player.y,'#9bdc69',10);keys.shift=false}
 let nx=player.x+ax*player.speed*dt,ny=player.y+ay*player.speed*dt;if(!blocked(nx,player.y,player.r))player.x=nx;if(!blocked(player.x,ny,player.r))player.y=ny;
 if(ax||ay){player.dx=ax;player.dy=ay}
}
function enemyAI(dt){for(const e of enemies){e.phase+=dt;let dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1;if(e.type==='bloom'&&d<210){e.cd-=dt;if(e.cd<=0){e.cd=1.7;particles.push({x:e.x,y:e.y,vx:dx/d*155,vy:dy/d*155,life:1.6,max:1.6,color:'#c58cc0',hostile:true,r:5})}}else if(d>e.r+player.r+3){let sp=e.speed*(e.type==='brute'?.78:1);let nx=e.x+dx/d*sp*dt,ny=e.y+dy/d*sp*dt;if(!blocked(nx,e.y,e.r))e.x=nx;if(!blocked(e.x,ny,e.r))e.y=ny}
 if(d<e.r+player.r+3){e.cd-=dt;if(e.cd<=0){e.cd=.8;hurt(e.damage)}}}}
function hurt(n){if(player.invuln>0)return;player.hp-=n;player.invuln=.55;shake=7;particlesAt(player.x,player.y,'#e66e5d',9);if(player.hp<=0)die()}
function die(){running=false;$('runstats').textContent='You reached depth '+depth+', harvested '+spores+' spores and defeated '+kills+' organisms.';$('dead').classList.remove('hidden')}
function update(dt){attackCd=Math.max(0,attackCd-dt);dashCd=Math.max(0,dashCd-dt);player.invuln=Math.max(0,player.invuln-dt);move(dt);enemyAI(dt);
 for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.hostile){let d=Math.hypot(player.x-p.x,player.y-p.y);if(d<player.r+p.r){hurt(12);particles.splice(i,1);continue}}p.life-=dt;if(p.life<=0)particles.splice(i,1)}
 for(let i=drops.length-1;i>=0;i--){let d=drops[i],dist=Math.hypot(d.x-player.x,d.y-player.y);if(dist<player.r+16){if(d.type==='spore'){spores+=2;xp++}else gel++;drops.splice(i,1);if(xp>=xpNeed){xp-=xpNeed;xpNeed=Math.ceil(xpNeed*1.45);levelUp()}updateHud()}}
 if(enemies.length===0){depth++;player.hp=Math.min(player.maxHp,player.hp+18);spawnFloor();updateHud();log('Chamber cleared. The roots open a deeper passage.')}
 if(ws&&ws.readyState===1){ws.send(JSON.stringify({t:'state',id:playerId,name:$('name').value,x:player.x,y:player.y,hp:player.hp,depth}))}
 updateHud()}
function draw(){ctx.save();if(shake>0){ctx.translate(rand(-shake,shake),rand(-shake,shake));shake=Math.max(0,shake-.5)}ctx.fillStyle='#0a100d';ctx.fillRect(0,0,W,H);
 // floor cells
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){let px=x*T,py=y*T;if(map[y][x]){ctx.fillStyle='#26332a';ctx.fillRect(px,py,T,T);ctx.fillStyle='#354637';ctx.fillRect(px+2,py+2,T-4,T-4);ctx.fillStyle='#1b281f';ctx.fillRect(px+5,py+5,T-10,T-10)}else{ctx.fillStyle=(x+y)%2?'#111a14':'#121c16';ctx.fillRect(px,py,T,T);if((x*13+y*7)%19===0){ctx.fillStyle='#26372a';ctx.fillRect(px+rand(5,24),py+rand(5,24),2,2)}}}
 // organic roots
 ctx.strokeStyle='#2d4931';ctx.lineWidth=3;for(let i=0;i<15;i++){let x=(i*173)%W,y=(i*97)%H;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+30,y-20,x-20,y+30,x+rand(-25,25),y+rand(20,50));ctx.stroke()}
 for(const d of drops){ctx.save();ctx.translate(d.x,d.y);ctx.rotate(Math.PI/4);ctx.fillStyle=d.type==='gel'?'#7bb9b0':'#d2e76a';ctx.fillRect(-5,-5,10,10);ctx.restore();ctx.strokeStyle='#d3f36b55';ctx.beginPath();ctx.arc(d.x,d.y,12,0,Math.PI*2);ctx.stroke()}
 for(const e of enemies){ctx.fillStyle='#0008';ctx.beginPath();ctx.ellipse(e.x,e.y+8,e.r+3,5,0,0,7);ctx.fill();ctx.fillStyle=e.color;ctx.beginPath();ctx.arc(e.x,e.y,e.r+Math.sin(e.phase*4)*1.5,0,Math.PI*2);ctx.fill();ctx.fillStyle='#1b2018';ctx.beginPath();ctx.arc(e.x-4,e.y-2,2,0,7);ctx.arc(e.x+4,e.y-2,2,0,7);ctx.fill();ctx.fillStyle='#e0d8b1';ctx.fillRect(e.x-e.r,e.y-e.r-8,(2*e.r)*(e.hp/e.max),3)}
 for(const p of particles){ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r||3,0,7);ctx.fill();ctx.globalAlpha=1}
 // player
 ctx.fillStyle='#0009';ctx.beginPath();ctx.ellipse(player.x,player.y+10,13,6,0,0,7);ctx.fill();ctx.fillStyle=player.invuln>0?'#e9f5c1':'#a9d76d';ctx.beginPath();ctx.arc(player.x,player.y,player.r,0,7);ctx.fill();ctx.strokeStyle='#e5f3c1';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(player.x,player.y);ctx.lineTo(player.x+player.dx*17,player.y+player.dy*17);ctx.stroke();
 // mouse reticle
 ctx.strokeStyle='#d5ee9b';ctx.lineWidth=1;ctx.beginPath();ctx.arc(mouse.x,mouse.y,7,0,7);ctx.moveTo(mouse.x-11,mouse.y);ctx.lineTo(mouse.x-5,mouse.y);ctx.moveTo(mouse.x+5,mouse.y);ctx.lineTo(mouse.x+11,mouse.y);ctx.moveTo(mouse.x,mouse.y-11);ctx.lineTo(mouse.x,mouse.y-5);ctx.moveTo(mouse.x,mouse.y+5);ctx.lineTo(mouse.x,mouse.y+11);ctx.stroke();
 // vignette
 let g=ctx.createRadialGradient(W/2,H/2,150,W/2,H/2,570);g.addColorStop(0,'#0000');g.addColorStop(1,'#0009');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore()}
function loop(t){if(!running)return;let dt=Math.min((t-last)/1000,.04);last=t;if(!paused)update(dt);draw();requestAnimationFrame(loop)}
function connect(mode){let name=$('name').value.trim()||'WANDERER';if(mode==='solo'){room='';start();return}
 const proto=location.protocol==='https:'?'wss':'ws',url=proto+'://'+location.host;try{ws=new WebSocket(url)}catch(e){log('Could not connect to server.');return}
 $('net').textContent='CONNECTING…';ws.onopen=()=>{ws.send(JSON.stringify({t:mode,name,code:$('roomcode').value.trim().toUpperCase()}));start()};ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.t==='joined'){room=m.code;playerId=m.id;$('net').textContent='CO-OP // '+room;log('Room '+room+' connected. Share the code with a friend.')}if(m.t==='players'){players=m.players||{}}if(m.t==='error')log(m.message)};ws.onclose=()=>{$('net').textContent='CONNECTION LOST';ws=null};ws.onerror=()=>log('Online server unavailable. Start the Node server to host co-op.')}
$('solo').onclick=()=>connect('solo');$('host').onclick=()=>connect('host');$('join').onclick=()=>connect('join');$('again').onclick=()=>{if(ws){ws.close();ws=null}$('net').textContent='OFFLINE RUN';start()};$('soundBtn').onclick=()=>{sound=!sound;$('soundBtn').textContent='SOUND: '+(sound?'ON':'OFF')};
window.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.code==='Space'){e.preventDefault();attack()}if(e.key.toLowerCase()==='e'){}});
window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
canvas.addEventListener('mousemove',e=>{let r=canvas.getBoundingClientRect();mouse.x=(e.clientX-r.left)*W/r.width;mouse.y=(e.clientY-r.top)*H/r.height});
canvas.addEventListener('mousedown',()=>{mouse.down=true;attack()});window.addEventListener('mouseup',()=>mouse.down=false);
setInterval(()=>{if(mouse.down&&running&&!paused)attack()},80);
function drawOthers(){for(const p of Object.values(players)){if(p.id===playerId)continue;ctx.fillStyle='#7bd5c9';ctx.beginPath();ctx.arc(p.x,p.y,10,0,7);ctx.fill();ctx.fillStyle='#d9eee2';ctx.font='10px monospace';ctx.fillText(p.name||'ALLY',p.x-20,p.y-18)}}
const oldDraw=draw;draw=()=>{oldDraw();drawOthers()};
draw();
})();