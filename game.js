(() => {
  const canvas = document.getElementById('world'), ctx = canvas.getContext('2d');
  const mini = document.getElementById('mini-map'), mctx = mini.getContext('2d');
  const big = document.getElementById('big-map-canvas'), bctx = big.getContext('2d');
  const $ = id => document.getElementById(id);
  let W=innerWidth,H=innerHeight,dpr=Math.min(devicePixelRatio||1,2),last=0,clock=0,heat=0,toastTimer, mapOpen=false, wheelOpen=false, gameStarted=false;
  const keys=new Set();
  const people=[
    {name:'MARCUS REED',role:'Wheelman',initials:'MR',quote:'“The city tells you where to go. You just have to listen.”',driving:92,focus:68,color:'#dca15c',jacket:'#253b39',pants:'#252b2a',x:0,y:0,home:'Hell’s Kitchen',routine:'Cruising the avenues',ability:'Clean getaway',car:'VAPOR GT',speed:0,heading:0,vehicle:true,cash:12450},
    {name:'IMANI ALEXANDER',role:'Tactical',initials:'IA',quote:'“Plan for the part nobody else sees coming.”',driving:61,focus:94,color:'#815a42',jacket:'#58433d',pants:'#282929',x:-.22,y:.1,home:'Bed-Stuy',routine:'Checking in with her crew',ability:'Steady focus',car:'SABLE SEDAN',speed:0,heading:.1,vehicle:false,cash:8600},
    {name:'LUCA VARGAS',role:'Fixer',initials:'LV',quote:'“Everybody has a number. The trick is knowing when to ask.”',driving:72,focus:83,color:'#b97c5d',jacket:'#414c50',pants:'#282c2e',x:.23,y:.08,home:'Long Island City',routine:'Making a midnight call',ability:'Talk your way out',car:'NORTHSTAR',speed:0,heading:-.1,vehicle:false,cash:19300}
  ];
  let active=0, player=people[0], camera={x:0,y:0}, mission={x:.38,y:.52,done:false}, carX=0,carY=0, carHeading=0;
  const buildings=[]; const palette=['#384443','#46504c','#555a52','#34434a','#625e52','#3b4848','#504b47','#59635c'];
  // The hand-authored procedural blocks describe a dense, navigable Manhattan core and its borough edges.
  for(let y=-13;y<14;y++) for(let x=-11;x<12;x++) {
    if((x===0||x===1||x===-1) && y%3!==0) continue;
    if(y===-2||y===3) continue;
    if(Math.abs(x)<2&&Math.abs(y)<3) continue;
    let seed=Math.abs(Math.sin(x*127.1+y*311.7)*43758.5453)%1;
    buildings.push({x:x*.115,y:y*.115,w:.082+seed*.025,d:.08+((seed*7)%1)*.025,h:.05+seed*.20,color:palette[Math.floor(seed*palette.length)],seed});
  }
  function resize(){W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,2);canvas.width=W*dpr;canvas.height=H*dpr;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0);drawMap(mini,mctx,180,180);drawMap(big,bctx,780,520)}
  addEventListener('resize',resize); resize();
  function seeded(n){let v=Math.sin(n*78.233+4.21)*43758.5453;return v-Math.floor(v)}
  function project(x,y,z=0){const scale=Math.min(W,H)*.8;return {x:W/2+(x-camera.x)*scale,y:H*.53+(y-camera.y)*scale*.67-z*scale*.72}}
  function rectPoly(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}}
  function line(a,b,color,width=1){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
  function drawBuilding(b){const {x,y,w,d,h,color,seed}=b;let p=project(x,y),q=project(x+w,y),r=project(x+w,y+d),s=project(x,y+d),top=project(x,y,h),top2=project(x+w,y,h),top3=project(x+w,y+d,h),top4=project(x,y+d,h);rectPoly([s,r,top3,top4],shade(color,.74));rectPoly([r,q,top2,top3],shade(color,.56));rectPoly([top4,top3,top2,top],shade(color,1.22));
    const floors=Math.max(2,Math.floor(h*80)), cols=Math.max(2,Math.floor(w*80)); for(let f=0;f<floors;f++)for(let c=0;c<cols;c++){let glow=seeded(Math.round((x*41+y*17+f*7+c)*100));let z=h*(f+.5)/floors;let wx=x+w*(c+.5)/cols;let a=project(wx,y-.001,z),b2=project(wx,y,z); if(a.x>0&&a.x<W&&a.y>0&&a.y<H) {ctx.fillStyle=glow>.68?'rgba(246,199,112,.82)':'rgba(126,171,166,.48)';ctx.fillRect(a.x-1,a.y-2,Math.max(1,w*W*.018),Math.max(2,h*H*.022));}}
    if(seed>.72&&h>.12){let t=project(x+w*.5,y+d*.5,h+.025);ctx.fillStyle='#b8a875';ctx.fillRect(t.x-2,t.y-3,4,4)}
  }
  function shade(hex,k){const v=parseInt(hex.slice(1),16),r=Math.min(255,((v>>16)&255)*k)|0,g=Math.min(255,((v>>8)&255)*k)|0,b=Math.min(255,(v&255)*k)|0;return `rgb(${r},${g},${b})`}
  function drawWorld(dt){clock+=dt;ctx.fillStyle='#263536';ctx.fillRect(0,0,W,H);
    const horizon=H*.28;let sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#18292d');sky.addColorStop(.54,'#52615b');sky.addColorStop(1,'#182223');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    // distant skyline
    for(let i=0;i<42;i++){let x=i/42*W,hh=40+seeded(i+44)*160,y=horizon+90-hh;ctx.fillStyle= i%6===0?'#344344':'#29383a';ctx.fillRect(x,y,W/42+2,hh);for(let wy=y+8;wy<y+hh-5;wy+=12){ctx.fillStyle=seeded(i*13+wy)>.72?'#d3ae6b':'#9eb1a8';ctx.globalAlpha=.5;ctx.fillRect(x+4,wy,2,3)}ctx.globalAlpha=1}
    // street grid floor
    let tl=project(-1.5,-1.7),tr=project(1.5,-1.7),br=project(1.5,1.7),bl=project(-1.5,1.7);rectPoly([tl,tr,br,bl],'#303936');
    // water edge / harbor beyond right-side blocks
    let wa=project(.98,-1.5),wb=project(1.65,-1.5),wc=project(1.65,1.5),wd=project(.98,1.5);rectPoly([wa,wb,wc,wd],'#162e36');
    for(let i=0;i<38;i++){let a=project(1.04,-1.35+i*.07);line(a,{x:a.x+42,y:a.y+Math.sin(clock*1.1+i)*1.5},'rgba(100,164,168,.17)',1)}
    // streets and avenues
    for(let i=-13;i<=13;i++){let x=i*.115;let a=project(x,-1.7),b=project(x,1.7);line(a,b,Math.abs(i)%3===0?'#9a967f':'#77786b',Math.abs(i)%3===0?8:4);line(a,b,'rgba(226,205,147,.2)',1)}
    for(let j=-13;j<=13;j++){let y=j*.115;let a=project(-1.5,y),b=project(1.5,y);line(a,b,j%5===0?'#9a967f':'#77786b',j%5===0?7:4);line(a,b,'rgba(226,205,147,.2)',1)}
    // blocks in painter order
    buildings.slice().sort((a,b)=>a.y-b.y).forEach(drawBuilding);
    drawLandmarks();
    // Ambient traffic and pedestrians
    for(let i=0;i<23;i++){let route=Math.floor(seeded(i+300)*5),t=(clock*(.018+seeded(i+70)*.012)+seeded(i+23))%1;let x,y;if(route<3){x=(route-1)*.345;y=-1.25+t*2.5}else{x=-1.22+t*2.44;y=(route-3)*.46-.2}let p=project(x,y,.006);if(p.x<0||p.x>W||p.y<0||p.y>H)continue;let car= i%3!==1;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(route<3?0:Math.PI/2);if(car){ctx.fillStyle=['#7b5544','#52706b','#b89c6a','#60707a'][i%4];ctx.fillRect(-6,-3,12,6);ctx.fillStyle='#e7d6a5';ctx.fillRect(-6,-3,2,1)}else{ctx.fillStyle=['#d7ad82','#96b69d','#c28c76'][i%3];ctx.beginPath();ctx.arc(0,0,2.4,0,7);ctx.fill()}ctx.restore()}
    drawMission();drawPlayer();
    // Rain sheen and atmospheric haze
    let fog=ctx.createLinearGradient(0,H*.48,0,H);fog.addColorStop(0,'rgba(170,186,170,0)');fog.addColorStop(1,'rgba(14,22,22,.24)');ctx.fillStyle=fog;ctx.fillRect(0,H*.45,W,H*.55);
  }
  function drawLandmarks(){// Central Park and iconic bridge in the explorable grid
    let a=project(-.28,-.48),b=project(.08,-.48),c=project(.08,-.05),d=project(-.28,-.05);rectPoly([a,b,c,d],'#34513f');for(let i=0;i<16;i++){let p=project(-.26+seeded(i+11)*.31,-.44+seeded(i+99)*.35);ctx.fillStyle='#59704b';ctx.beginPath();ctx.arc(p.x,p.y,2+seeded(i)*2,0,7);ctx.fill()}
    let bridgeY=.57, l=project(-.55,bridgeY),r=project(.55,bridgeY);line(l,r,'#c7a96d',4);for(let x=-.48;x<=.5;x+=.16){let p=project(x,bridgeY);line(p,{x:p.x,y:p.y-31},'#d1b979',1.5)}line({x:l.x,y:l.y-26},{x:r.x,y:r.y-26},'#d1b979',2);
    // Times Square luminous billboard cluster
    for(let i=0;i<6;i++){let p=project(-.17+i*.067,-.12,.08+seeded(i+52)*.1);ctx.fillStyle=['#bd4354','#47a9a0','#d3a94a'][i%3];ctx.fillRect(p.x-5,p.y-7,10,14);ctx.fillStyle='#f0d7a1';ctx.fillRect(p.x-3,p.y-5,6,2)}
  }
  function drawPlayer(){let p=project(player.x,player.y,.02);if(player.vehicle){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(player.heading);let g=ctx.createLinearGradient(-14,-10,14,10);g.addColorStop(0,'#bd9b58');g.addColorStop(1,'#3e504b');ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(-15,-8,30,16,4);ctx.fill();ctx.fillStyle='#182a2c';ctx.beginPath();ctx.roundRect(-8,-6,15,12,3);ctx.fill();ctx.fillStyle='#e8ca85';ctx.fillRect(11,-5,3,3);ctx.fillRect(11,2,3,3);ctx.fillStyle='#cf6354';ctx.fillRect(-14,-5,2,3);ctx.fillRect(-14,2,2,3);ctx.restore();ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(p.x,p.y+13,12,3,0,0,7);ctx.fill();}else{ctx.fillStyle=player.color;ctx.beginPath();ctx.arc(p.x,p.y-3,5,0,7);ctx.fill();ctx.fillStyle=player.jacket;ctx.beginPath();ctx.ellipse(p.x,p.y+5,5,8,0,0,7);ctx.fill();ctx.strokeStyle='#e4b85c';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(p.x,p.y,15,0,7);ctx.stroke();} }
  function drawMission(){let p=project(mission.x,mission.y);let pulse=8+Math.sin(clock*4)*2;ctx.strokeStyle='rgba(228,184,92,.7)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,pulse,0,7);ctx.stroke();ctx.fillStyle='#e4b85c';ctx.beginPath();ctx.arc(p.x,p.y,3,0,7);ctx.fill();ctx.beginPath();ctx.moveTo(p.x,p.y-22);ctx.lineTo(p.x,p.y-13);ctx.stroke();ctx.fillStyle='#e4b85c';ctx.font='9px DM Mono';ctx.fillText('HANDOFF',p.x+12,p.y-14)}
  function drawMap(target,c,w,h){c.clearRect(0,0,w,h);c.fillStyle='#172423';c.fillRect(0,0,w,h);c.save();let scale=Math.min(w/2.5,h/2.5);c.translate(w/2,h/2);c.scale(scale,scale);c.translate(-player.x,-player.y);c.fillStyle='#30473a';c.fillRect(-.28,-.48,.36,.43);for(const b of buildings){c.fillStyle=b.color;c.fillRect(b.x,b.y,b.w,b.d)}c.strokeStyle='#a39a7d';c.lineWidth=.014;for(let i=-13;i<=13;i++){c.beginPath();c.moveTo(i*.115,-1.5);c.lineTo(i*.115,1.5);c.stroke();c.beginPath();c.moveTo(-1.5,i*.115);c.lineTo(1.5,i*.115);c.stroke()}c.fillStyle='#e4b85c';c.beginPath();c.arc(mission.x,mission.y,.026,0,7);c.fill();c.fillStyle='#77d5a1';c.beginPath();c.arc(player.x,player.y,.022,0,7);c.fill();c.restore()}
  function setCharacter(i){if(i===active)return;people[active].x=player.x;people[active].y=player.y;people[active].speed=player.speed;active=i;player=people[i];camera.x=player.x;camera.y=player.y;updateUI();$('crew-count').textContent=`0${i+1} / 03`;showToast(`${player.name} · ${player.routine}`);document.querySelectorAll('.wheel-option').forEach((el,j)=>el.classList.toggle('active',j===i));drawMap(mini,mctx,180,180)}
  function updateUI(){ $('char-name').textContent=player.name;$('char-role').innerHTML=`${player.role} <span>◆</span>`;$('char-avatar').textContent=player.initials;$('char-quote').textContent=player.quote;$('stat-driving').style.width=player.driving+'%';$('stat-driving-num').textContent=player.driving;$('stat-focus').style.width=player.focus+'%';$('stat-focus-num').textContent=player.focus;$('vehicle-name').textContent=player.car;$('cash-value').textContent=player.cash.toLocaleString();$('speed-card').classList.toggle('visible',player.vehicle);$('crew-count').textContent=`0${active+1} / 03`;}
  function showToast(text){const t=$('toast');t.textContent=text;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2500)}
  function switchOpen(v){wheelOpen=v;$('switch-wheel').classList.toggle('open',v)}
  function interact(){if(player.vehicle){player.vehicle=false;player.speed=0;showToast('Vehicle parked · E to take the wheel');return}let d=Math.hypot(player.x-mission.x,player.y-mission.y);if(!mission.done&&d<.15){mission.done=true;$('mission-title').textContent='The handoff';$('mission-copy').textContent='Frankie owes you one. Your next lead is waiting.';$('objective-text').textContent='Opportunity complete';player.cash+=1250;$('cash-value').textContent=player.cash.toLocaleString();showToast('JOB COMPLETE · +$1,250');$('mission-progress').firstElementChild.style.width='100%'}else{player.vehicle=true;player.car=player.car||'VAPOR GT';showToast(`${player.car} · Your ride is ready`)}}
  function update(dt){let moveX=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),moveY=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);let moving=!!(moveX||moveY);if(player.vehicle){let accel=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0);if(keys.has(' '))player.speed*=Math.pow(.08,dt);else player.speed+=accel*dt*53;player.speed*=Math.pow(.38,dt);player.speed=Math.max(-20,Math.min(126,player.speed));if(Math.abs(player.speed)>.5){player.heading+=moveX*dt*(player.speed>0?1:-1)*1.5;player.x+=Math.sin(player.heading)*player.speed*dt*.0017;player.y-=Math.cos(player.heading)*player.speed*dt*.0017}}else if(moving){let mag=Math.hypot(moveX,moveY)||1;player.x+=moveX/mag*dt*.32;player.y+=moveY/mag*dt*.32;player.heading=Math.atan2(moveX,-moveY)}player.x=Math.max(-1.34,Math.min(1.34,player.x));player.y=Math.max(-1.57,Math.min(1.57,player.y));camera.x+=(player.x-camera.x)*Math.min(1,dt*4);camera.y+=(player.y-camera.y)*Math.min(1,dt*4);
    let mph=Math.round(Math.abs(player.speed));$('speed-value').textContent=String(mph).padStart(3,'0');$('gear-value').textContent=player.speed>2?'D':player.speed< -2?'R':'P';$('speed-meter-fill').style.width=Math.min(mph/130*100,100)+'%';$('grip-value').textContent=clock%80>68?'WET':'DRY';let dist=Math.hypot(player.x-mission.x,player.y-mission.y)*2.1;$('objective-distance').textContent=dist.toFixed(1)+' mi';if(!mission.done&&dist<.12){$('objective-text').textContent='Press E to meet Frankie';$('mission-progress').firstElementChild.style.width='85%'}else if(!mission.done){$('objective-text').textContent='Reach the gold marker'}
    if(heat>0){heat=Math.max(0,heat-dt*.012);let stars=Math.min(5,Math.ceil(heat));$('stars').textContent='★'.repeat(stars)+'☆'.repeat(5-stars);$('wanted-level').textContent=stars?'SEARCHING':'CLEAR';$('wanted-level').style.color=stars?'#e4b85c':'#8bd5a7';$('wanted-note').textContent=stars?'Units responding · Break line of sight':'Keep it that way.'} }
  function frame(t){let dt=Math.min(.05,(t-last)/1000||.016);last=t;update(dt);drawWorld(dt);requestAnimationFrame(frame)}requestAnimationFrame(frame);
  addEventListener('keydown',e=>{let k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();keys.add(k);if(k==='q')switchOpen(true);if(k==='e'&&!e.repeat)interact();if(k==='m'&&!e.repeat)toggleMap();if(['1','2','3'].includes(k)&&!e.repeat)setCharacter(Number(k)-1);if(k==='escape'){switchOpen(false);if(mapOpen)toggleMap(false)}});addEventListener('keyup',e=>{let k=e.key.toLowerCase();keys.delete(k);if(k==='q'&&wheelOpen)switchOpen(false)});
  document.querySelectorAll('.wheel-option').forEach(el=>el.addEventListener('click',()=>{setCharacter(Number(el.dataset.char));switchOpen(false)}));
  function toggleMap(force){mapOpen=typeof force==='boolean'?force:!mapOpen;$('map-overlay').classList.toggle('open',mapOpen);if(mapOpen)drawMap(big,bctx,780,520)}$('map-toggle').onclick=()=>toggleMap();$('close-map').onclick=()=>toggleMap(false);$('map-overlay').addEventListener('click',e=>{if(e.target===$('map-overlay'))toggleMap(false)});
  $('start-button').onclick=()=>{gameStarted=true;$('start-screen').classList.add('dismiss');showToast('MIDTOWN · Find a ride and make your own way.')};
  // Touch controls: compact thumb pads keep the world and mission HUD visible on phones.
  if(matchMedia('(pointer:coarse)').matches){let pad=document.createElement('div');pad.className='touch-pad';pad.innerHTML='<button data-k="w">▲</button><button data-k="a">◀</button><button data-k="s">▼</button><button data-k="d">▶</button><button data-k="e" class="touch-action">E</button>';document.body.appendChild(pad);pad.addEventListener('pointerdown',e=>{let k=e.target.dataset.k;if(!k)return;e.preventDefault();keys.add(k);if(k==='e')interact()});for(const ev of ['pointerup','pointercancel','pointerleave'])pad.addEventListener(ev,()=>['w','a','s','d'].forEach(k=>keys.delete(k)));}
  // Initial HUD and city wayfinding.
  updateUI();
})();
