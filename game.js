'use strict';
const $ = id => document.getElementById(id);
const game = $('game'), bowl = $('bowl'), dish = $('dish'), pieces = $('toppings'), dialog = $('recipes');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v,lo,hi)=>Math.min(Math.max(v,lo),hi);
const flavors = [
  ['招牌酱油拉面','鲜甜酱香','rgba(255,150,36,0)','#ba4205','#f99814'],
  ['赤焰辣味拉面','香辣红油','rgba(229,35,7,.43)','#a91c0f','#f5671a'],
  ['浓汤豚骨拉面','醇厚奶白','rgba(255,243,203,.52)','#c38036','#ffdb91']
];
flavors.push(['黄金蛋炒饭','粒粒鲜香'],['葱香炒蛋','嫩滑多汁']);
const friedArt=new Image();friedArt.src='fried.webp';
let sunny=false;
try{sunny=localStorage.getItem('guluDay')==='yes'}catch{}
const names=['溏心蛋','叉烧','鸣门卷','海苔','玉米','葱花'];
const scale=[.269,.352,.18,.331,.208,.235], flatten=[.92,.73,.82,.9,.78,.75];
const spots=[[.731,.452,2],[.29,.39,28],[.531,.525,8],[.551,.135,6],[.736,.284,0],[.49,.316,-13]];
const positions=names.map((_,i)=> (i%3)*50+'% '+Math.floor(i/3)*100+'%');
const baseArt=new Image(), ingredients=new Image();
baseArt.src='ramen.webp'; ingredients.src='garnishes.webp';
let mode='build',flavor=0,meal=[],history=[],bites=0,seq=0,drag=null,lift=null,busy=false,ready=false,doneness=null,boiling=false,cookStart=0,cookPct=0;
let foodVersion=0,toastTimer, tipText='',activeLift=null,boilMode=null;
const food=(id,x=spots[id][0],y=spots[id][1],turn=spots[id][2],size=scale[id])=>({id,x,y,turn,size,key:++seq});
function defaultMeal(){
  return [food(3,.553,.148,10,.37),food(1,.318,.288,20,.355),food(1,.266,.427,43,.368),food(0,.739,.362,-6,.275),food(0,.655,.488,-4,.276),food(5,.502,.31,4,.257),food(2,.455,.532,23,.193)];
}
function spotOnSoup(x,y,id){
  const nori=id===3, cx=.494,cy=nori?.224:.407;
  const a=.44-scale[id]*.297,b=nori?.12:.305-scale[id]*.38;
  const d=Math.max(1,Math.hypot((x-cx)/a,(y-cy)/b));
  return [cx+(x-cx)/d,cy+(y-cy)/d];
}
function bestPlace(id){
  if(id===3)return [.49+(Math.random()-.5)*.46,.14];
  if(meal.length===0)return spots[id].slice(0,2);
  let best=-Infinity,result;
  for(let k=0;k<88;k++){
    let [x,y]=k?spotOnSoup(Math.random(),Math.random()*.67,id):spots[id].slice(0,2);
    let score=Math.min(...meal.map(t=>Math.hypot(x-t.x,(y-t.y)*.68)-t.size*.34))+(k?0:.028);
    if(score>best){result=[x,y];best=score}
  }
  return result;
}
const soundPaths=['fry','broth','window','drop','slurp','noodle'];
const buffers={}, activeSounds=new Set();
let audioCtx, master,ambient,boilSound,enabled=true;
try{enabled=localStorage.getItem('guluSound')!=='0'}catch{}
function soundIcon(){
 $('sound').querySelector('use').setAttribute('href',enabled?'#on':'#off');
 $('sound').setAttribute('aria-pressed',String(enabled));
 $('sound').setAttribute('aria-label',enabled?'关闭声音':'打开声音');
}
soundIcon();
function unlock(){
 if(!enabled)return;
 try{
  if(!audioCtx){
   audioCtx=new (window.AudioContext||window.webkitAudioContext)();
   master=audioCtx.createGain();master.connect(audioCtx.destination);
   for(const key of soundPaths)fetch(''+key+'.mp3').then(res=>res.arrayBuffer()).then(raw=>audioCtx.decodeAudioData(raw)).then(b=>{
    buffers[key]=b;
    if(key==='window'&&enabled&&!document.hidden)startRain();
    if(key==='broth'&&boiling&&enabled&&!boilSound)boilSound=sfx('broth',.83,1,true);
   }).catch(()=>{});
  }
  if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
 }catch{}
}
function sfx(key,volume=1,speed=1,loop=false){
 if(!enabled||!audioCtx||!buffers[key]||document.hidden)return null;
 const source=audioCtx.createBufferSource(), level=audioCtx.createGain();
 source.buffer=buffers[key];source.loop=loop;source.playbackRate.value=speed;
 level.gain.value=volume;source.connect(level).connect(master);
 source.onended=()=>{activeSounds.delete(source);level.disconnect()};activeSounds.add(source);source.start();return source;
}
function startRain(){if(!sunny&&!ambient)ambient=sfx('window',.24,1,true)}
function muteAll(){
 for(let s of activeSounds){try{s.stop()}catch{}}
 activeSounds.clear();ambient=boilSound=null;
}
document.addEventListener('pointerdown',unlock,{capture:true});
document.addEventListener('keydown',unlock,{capture:true});
$('sound').onclick=()=>{
 enabled=!enabled;soundIcon();
 try{localStorage.setItem('guluSound',enabled?'1':'0')}catch{}
 if(enabled){unlock();startRain();sfx('drop',.5,1.25);if(boiling)boilSound=sfx('broth',.78,1,true)}else muteAll();
};
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){muteAll();if(boiling)cancelCook();abortGesture()}
 else if(enabled)startRain();
});
function ellipse(c,x,y,a,b,fill){
 c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}
}
function rand(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
function sauce(c,f){
 if(!f)return;
 c.save();ellipse(c,756,417,698,324);c.clip();
 c.globalCompositeOperation=f===1?'multiply':'source-over';
 c.fillStyle=flavors[f][2];c.fillRect(0,0,1536,1024);
 c.globalCompositeOperation='source-over';
 const r=rand(37);
 for(let i=0;i<(f===1?135:68);i++){
  const x=36+1425*r(),y=62+704*r(),s=2+15*r()**3;
  ellipse(c,x,y,s,s*.65,f===1?'#c80a099c':'#bc702f70');
  ellipse(c,x-s*.32,y-s*.23,s*.47,s*.15,'#fff6c782');
 }
 c.restore();
}
function paintBroth(c,f,portion){
 const r=rand(132);
 c.save();
 ellipse(c,757,418,706,331);c.clip();
 const glaze=c.createRadialGradient(768,614,60,768,620,780);
 glaze.addColorStop(0,'#fff4de');glaze.addColorStop(.42,'#ffe7c9');glaze.addColorStop(.79,'#ecb990');glaze.addColorStop(1,'#b57659');
 c.fillStyle=glaze;c.fillRect(0,0,1536,1024);
 c.lineWidth=9;c.strokeStyle='#b67d5c4d';ellipse(c,760,465,471,197);c.stroke();
 if(portion<6){
  const n=portion/5,W=699-133*n,H=324-82*n,Y=417+67*n;
  ellipse(c,757,Y,W,H);c.clip();
  const liquid=c.createRadialGradient(748,587,0,750,520,750);
  liquid.addColorStop(0,flavors[f][4]);liquid.addColorStop(.75,flavors[f][3]);liquid.addColorStop(1,'#862603');
  c.fillStyle=liquid;c.fillRect(0,0,1536,1024);
  c.save();c.translate(757,Y);c.scale(W,H);
  const edge=c.createRadialGradient(0,0,.75,0,0,1);
  edge.addColorStop(0,'#ffae1b00');edge.addColorStop(.84,'#7a250826');edge.addColorStop(.97,'#75240765');edge.addColorStop(1,'#ffcd7994');
  c.fillStyle=edge;c.fillRect(-1,-1,2,2);c.restore();
  for(let i=0;i<138;i++){
   let a=r()*Math.PI*2,m=.84+r()*.156,x=757+W*m*Math.cos(a),y=Y+H*m*Math.sin(a),s=3+Math.pow(r(),3)*17;
   ellipse(c,x,y,s,s*.63,'#70260257');ellipse(c,x,y+1,s*.85,s*.56,'#ffb83558');ellipse(c,x-s*.31,y-s*.25,s*.42,s*.128,'#fffddfaf');
  }
  for(let j=0;j<22;j++){
   let a=r()*Math.PI*2;
   c.beginPath();c.ellipse(757,Y,W*(.92+.07*r()),H*.982,0,a,a+.08*r());c.lineWidth=2+4*r();c.strokeStyle='#fffbd8bf';c.stroke();
  }
  for(let i=0;i<390;i++){
   let x=r()*1512,y=r()*860,s=2+28*Math.pow(r(),4);
   ellipse(c,x,y,s,s*.6,'#73310941');ellipse(c,x,y+1,s*.89,s*.54,'#ffbc343c');
   ellipse(c,x-s*.36,y-s*.31,s*.39,s*.11,'#fff2b782');
   if(i%19===0){c.strokeStyle='#526a1ede';c.lineWidth=4;ellipse(c,x+21,y-8,10,6);c.stroke()}
  }
  if(portion<5){
   const t=[1,.844,.719,.552,.354][portion];
   c.beginPath();
   for(let step=0;step<=200;step++){
    let rad=step/200*Math.PI*2,rag=1+.04*Math.sin(rad*13)+.03*Math.cos(rad*8)+.05*Math.sin(rad*4);
    let x=752+643*t*Math.cos(rad)*rag,y=447+68*n+306*t*Math.sin(rad)*rag;
    if(!step)c.moveTo(x,y);else c.lineTo(x,y);
   }
   c.closePath();c.clip();
   const patch=document.createElement('canvas');patch.width=1536;patch.height=1024;
   const p=patch.getContext('2d');p.drawImage(baseArt,0,0);sauce(p,f);
   p.globalCompositeOperation='destination-in';p.translate(752,447+68*n);p.scale(643*t,306*t);
   const feather=p.createRadialGradient(0,0,.59,0,0,.884);
   feather.addColorStop(0,'#000');feather.addColorStop(.55,'#000d');feather.addColorStop(1,'#0000');
   p.fillStyle=feather;p.fillRect(-10,-10,20,20);
   c.drawImage(patch,0,0);patch.width=0;
  }
 }else{
  c.save();c.translate(758,484);c.scale(1,.72);c.strokeStyle='#434265';c.lineJoin='round';c.lineCap='round';c.lineWidth=14;
  c.beginPath();c.moveTo(-121,8);c.lineTo(-110,-79);c.lineTo(-54,-41);c.quadraticCurveTo(0,-53,54,-41);c.lineTo(110,-79);c.lineTo(121,8);
  for(let side of [-1,1]){
    c.moveTo(side*24,12);c.quadraticCurveTo(side*45,-13,side*67,12);
    c.moveTo(side*100,30);c.lineTo(side*151,23);c.moveTo(side*100,50);c.lineTo(side*149,58);
  }
  c.moveTo(-30,47);c.quadraticCurveTo(-16,68,0,44);c.quadraticCurveTo(16,68,30,47);c.stroke();
  ellipse(c,0,34,9,7,'#434265');c.restore();
  for(let i=0;i<27;i++){
   let a=r()*Math.PI*2,s=3+r()*7;
   ellipse(c,757+492*Math.cos(a),468+208*Math.sin(a),s,s*.63,'#c5783782');
  }
 }
 c.restore();
}
function drawBase(target,f,portion=0){
 if(!ready)return;
 const c=target.getContext('2d');c.save();c.clearRect(0,0,target.width,target.height);
 c.scale(target.width/1536,target.height/1024);c.drawImage(baseArt,0,0);
 if(portion)paintBroth(c,f,portion);else sauce(c,f);
 c.restore();
}
function drawItem(c,t,w,h){
 c.save();c.translate(t.x*w,t.y*h);c.scale(1,flatten[t.id]);c.rotate(t.turn*Math.PI/180);
 let a=t.size*w;c.drawImage(ingredients,t.id%3*512,Math.floor(t.id/3)*512,512,512,-a/2,-a/2,a,a);c.restore();
}
function createChoices(){
 names.forEach((name,i)=>{
  let button=document.createElement('button');button.className='add';button.dataset.id=i;button.setAttribute('aria-label','添加'+name);
  button.innerHTML='<span class="saucer"><span class="token"></span><i class="plus"></i></span><span>'+name+'</span>';
  button.style.setProperty('--pos',positions[i]);button.addEventListener('pointerdown',e=>startDrag(e,i));button.onclick=e=>{if(!e.detail)addPiece(i)};
  $('choices').append(button);
 });
 flavors.forEach(([name,sub],i)=>{
  let btn=document.createElement('button');btn.className='soup';btn.innerHTML='<canvas width="480" height="320" aria-hidden="true"></canvas><strong>'+name+'</strong><small>'+sub+'</small>';
  btn.onclick=()=>{dialog.close();reset(i,i>=3?'wok':'cook');sfx('drop',.7,.92)};
  $(i>=3?'fries':'soups').append(btn);
 });
 for(let i=0;i<8;i++){
  let e=document.createElement('i');e.style.cssText='--x:'+(12+i*8.5)+'%;--delay:-'+(i*2.19%4.8)+'s;animation-duration:'+(3.9+i%3*.6)+'s';$('steam').append(e);
 }
 [[1,27,3.6],[5,23,1.75],[92,10,3.45],[95.5,17,1.8],[15,68,1.6],[85,59,2.3],[42,20,1.45]].forEach(([x,y,w],i)=>{
   let e=document.createElement('i');e.className='star';e.style.cssText='--x:'+x+'%;--y:'+y+'%;--w:'+w+'%;--delay:-'+i*.69+'s';$('glints').append(e);
 });
}
function renderMeal(added){
 pieces.replaceChildren();
 for(const t of meal){
  let el=document.createElement('div');el.className='piece'+(t.key===added?' falling':'');el.dataset.key=t.key;el.dataset.id=t.id;
  el.style.cssText='width:'+t.size*100+'%;left:'+t.x*100+'%;top:'+t.y*100+'%;--turn:'+t.turn+'deg;--squash:'+flatten[t.id]+';--pos:'+positions[t.id];
  el.innerHTML='<span></span>';el.title=names[t.id];pieces.append(el);
 }
 $('undoBtn').hidden=!history.length||mode!=='build';
}
function tip(msg,temporary=false){
 clearTimeout(toastTimer);
 $('tip').querySelector('span').textContent=msg;
 if(!temporary)tipText=msg;
 else toastTimer=setTimeout(()=>tip(tipText),1750);
}
function showMode(next){
 mode=next;game.dataset.mode=next;
 for(const [key,id] of Object.entries({build:'tray',cook:'boilPanel',eat:'savor',done:'again',wok:'wokTools'}))$(id).hidden=key!==next;
 $('title').textContent=next==='done'?'吃饱啦！':flavors[flavor][0];
 $('tip').querySelector('use').setAttribute('href','#'+(next==='done'?'heart':next==='cook'?'flame':'finger'));
 let msg={wok:'轻点锅里，打入两颗蛋',build:'点击或拖动配料到碗里',cook:'按住煮面，松手出锅',eat:'上滑嗦面，轻点夹起配料',done:'碗底的小猫也很满足'}[mode];
 if(flavor>=3&&mode==='eat')msg='上滑或轻点，舀一勺尝尝';
 $('bite').querySelector('use').setAttribute('href',flavor>=3?'#spoon':'#sticks');
 tip(msg);bowl.setAttribute('aria-label',flavors[flavor][0]+'，'+{wok:'按回车翻炒',build:'按回车开吃',eat:'按回车吃一口',cook:'按回车煮面或出锅',done:'按回车再来一碗'}[next]);
 if(next==='eat')remaining();
 if(next==='cook'){$('cursor').style.left='0';$('boil').querySelector('span').textContent='按住煮面'}
 renderMeal();
}
function reset(f,next='build'){
 resetWok();
 foodVersion++;abortGesture();cancelCook();busy=false;activeLift=null;game.classList.remove('lifting');
 $('status').textContent='';dish.style.setProperty('--cooked','0');flavor=f;meal=next==='build'?defaultMeal():[];history=[];bites=0;doneness=null;
 $('fx').replaceChildren();if(f<3)drawBase(bowl,flavor);showMode(next);if(next==='wok')showWok();
}
function remaining(){
 let total=flavor>=3?5:6,left=total-bites;
 $('servings').innerHTML=Array.from({length:total},(_,i)=>'<i class="'+(i<left?'':'gone')+'"></i>').join('');
 $('servings').setAttribute('aria-label','还剩'+left+'口');
 if(flavor>=3){$('more').hidden=true;$('bite').querySelector('span').textContent=left===1?'最后一勺':'吃一口';return}
 $('bite').querySelector('span').textContent=bites===5?'喝光汤':'嗦一口';
 $('more').hidden=bites>=5;
 if(bites===5)tip('最后一口汤，咕噜咕噜');
 else if(bites===1&&doneness!==null)tip(['面条劲道，有嚼劲！','弹牙的面，吸溜一大口！','软软糯糯，汤汁都吸进去了！'][doneness],true);
}
function openMenu(){
 if(dialog.open)return;abortGesture();if(boiling)cancelCook();dialog.showModal();
}
$('menu').onclick=openMenu;$('exit').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
$('replay').onclick=openMenu;
$('more').onclick=()=>{if(!busy&&bites<5){abortGesture();showMode('build')}};
$('eat').onclick=()=>{if(mode==='build'&&ready){abortGesture();showMode('eat');sfx('drop',.38,1.38)}};
$('undoBtn').onclick=()=>{
 if(mode!=='build'||!history.length||drag)return;
 meal=history.pop();renderMeal();sfx('drop',.55,1.19);
};
function popup(text,x,y,heart=false){
 const p=document.createElement('div');p.className='pop';p.style.left=x+'px';p.style.top=y+'px';p.textContent=text;
 if(heart)p.insertAdjacentHTML('beforeend','<svg><use href="#heart"/></svg>');
 $('fx').append(p);setTimeout(()=>p.remove(),1150);
}
function splash(x,y){
 let el=document.createElement('div');el.className='ripple';el.style.left=x*100+'%';el.style.top=y*100+'%';dish.append(el);setTimeout(()=>el.remove(),630);
 if(reduced)return;
 for(let i=0;i<7;i++){
  let d=document.createElement('i');d.className='droplet';d.style.left=x*100+'%';d.style.top=y*100+'%';dish.append(d);
  let dX=(i-3)*(1+Math.random())*dish.clientWidth*.029;
  let rise=(.055+.1*Math.random())*dish.clientHeight;
  d.animate([{transform:'translate(0,0)'},{transform:'translate('+dX*.53+'px,'+(-rise)+'px)',offset:.42},{transform:'translate('+dX+'px,4px)',opacity:0}],{duration:310+140*Math.random(),easing:'ease-out'}).onfinish=()=>d.remove();
 }
}
function addPiece(id,x,y,moveKey){
 if(mode!=='build'||!ready)return;
 if(!moveKey&&meal.length>=18){tip('碗装满啦，先吃几口吧！',true);return}
 if(x==null)[x,y]=bestPlace(id);else [x,y]=spotOnSoup(x,y,id);
 history.push(meal.slice());if(history.length>30)history.shift();
 let t=food(id,x,y,spots[id][2]+Math.random()*26-13);
 if(moveKey){t={...meal.find(a=>a.key===moveKey),x,y};meal=meal.filter(a=>a.key!==moveKey)}
 if(id===3)meal.unshift(t);else meal.push(t);
 renderMeal(t.key);sfx('drop',.74,.84+Math.random()*.37);$('status').textContent=(moveKey?'移动':'添加')+names[id];
 const ver=foodVersion;setTimeout(()=>{if(ver===foodVersion)splash(x,id===3?y+.125:y+.034)},135);
}
function toBowl(x,y){let b=dish.getBoundingClientRect();return [(x-b.left)/b.width,(y-b.top)/b.height]}
function startDrag(e,id,key){
 if(!ready||e.button!==0||drag||mode!=='build'||dialog.open)return;
 e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
 drag={pid:e.pointerId,id,key,startX:e.clientX,startY:e.clientY,src:e.target.closest('.piece')};
}
function moveDrag(e){
 if(!drag||e.pointerId!==drag.pid)return;
 if(!drag.ghost&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>6){
  const g=drag.ghost=document.createElement('div');g.className='floating token';g.style.width=scale[drag.id]*dish.clientWidth+'px';g.style.setProperty('--pos',positions[drag.id]);$('fx').append(g);
  if(drag.src)drag.src.style.opacity=.25;
 }
 if(drag.ghost){drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px'}
}
function finishDrag(e){
 if(!drag||e.pointerId!==drag.pid)return;
 let {ghost,id,key}=drag;abortDrag();
 if(!ghost){if(!key)addPiece(id);else tip('按住配料，拖到喜欢的位置',true);return}
 const [x,y]=toBowl(e.clientX,e.clientY);
 if(Math.hypot((x-.5)/.53,(y-.414)/.488)<=1.05)addPiece(id,x,y,key);
 else tip('把配料放进碗里吧',true);
}
function abortDrag(){
 if(drag?.src)drag.src.style.opacity=1;
 drag?.ghost?.remove();drag=null;
}
const action=$('action'),pen=action.getContext('2d');
const weather=$('weather'),rainPen=weather.getContext('2d');
let width=0,height=0,ratio=1;
const drops=Array.from({length:90},()=>[Math.random(),Math.random(),.00013+Math.random()*.00025,6+Math.random()*15]);
function resize(){
 width=game.clientWidth;height=game.clientHeight;ratio=Math.min(2,devicePixelRatio||1);
 for(const c of [action,weather]){
  c.width=width*ratio;c.height=height*ratio;c.getContext('2d').scale(ratio,ratio);
 }
}
window.addEventListener('resize',resize);resize();
function rain(time){
 if(sunny)return;
 if(reduced)return;
 const c=rainPen;c.clearRect(0,0,width,height);
 const phone=width/height<.9;
 c.save();c.beginPath();c.rect(width*(phone?.095:.212),height*(phone?.085:.13),width*(phone?.803:.6),height*(phone?.337:.39));c.clip();
 c.strokeStyle='#ceeaff68';c.lineWidth=.9;
 c.beginPath();
 for(const [x,y,velocity,len] of drops){
  let yy=((y+velocity*time)%1)*height*.46+height*.077;
  let xx=x*width+.016*(height-yy);
  c.moveTo(xx,yy);c.lineTo(xx-.95,yy+len);
 }
 c.stroke();c.restore();
}
function updateCooking(t){
 if(!boiling)return;
 cookPct=clamp((t-cookStart)/4100,0,1);
 $('cursor').style.left=cookPct*100+'%';
 dish.style.setProperty('--cooked',Math.sqrt(cookPct).toFixed(2));
 if(cookPct>=1){finishCook();return}
}
function bubbles(t,b){
 let count=boiling?Math.floor(22+cookPct*47):6;
 const c=pen,r=rand(30);
 c.save();c.translate(b.left,b.top);c.scale(b.width,b.height);
 for(let i=0;i<count;i++){
  let a=r()*Math.PI*2,rr=boiling?.28+.69*r():.88+r()*.084;
  let x=.49+rr*.453*Math.cos(a),y=.409+rr*.317*Math.sin(a);
  let dt=(r()+t/(boiling?580:2300))%1,s=(.003+r()*(boiling?.018:.011))*Math.sqrt(dt);
  c.globalAlpha=(1-dt**4)*(boiling?.75:.5);ellipse(c,x,y-dt*.009,s,s,'#fff2a751');c.lineWidth=.0023;c.strokeStyle='#ffecb9';c.stroke();
  ellipse(c,x-s*.3,y-s*.4,s*.26,s*.24,'#ffffff');
 }
 c.restore();
}
function stick(x,y,length,angle,thick){
 const c=pen;c.save();c.translate(x,y);c.rotate(angle);let a=thick*.5;
 let gradient=c.createLinearGradient(0,-a,0,a);
 ['#6e2a11','#e9953c','#ffdb80','#dc8133','#833110'].forEach((f,i)=>gradient.addColorStop(i/4,f));
 c.beginPath();c.moveTo(0,-a*.59);c.lineTo(length,-a);c.quadraticCurveTo(length+a*.44,0,length,a);c.lineTo(0,a*.59);c.quadraticCurveTo(-a,0,0,-a*.59);
 c.fillStyle=gradient;c.fill();c.strokeStyle='#561908';c.lineWidth=Math.max(1,a*.23);c.stroke();c.clip();
 c.fillStyle='#532020';c.fillRect(length*.61,-a,length*.4,a*2);c.fillStyle='#d44c24';c.fillRect(length*.61,-a*.71,length*.4,a*.85);
 for(let i of [.65,.67,.87,.89,.91]){c.fillStyle='#ffcc63';c.fillRect(length*i,-a,length*.008,a*2)}
 c.restore();
}
function noodleStrands(x,y,bottom,w,t,loss){
 const c=pen;
 for(let i=0;i<13;i++){
  let x0=x+w*(i/13-.34)*.124;
  let len=Math.max(3,bottom-y)*(1-loss);
  let thick=w*(.008+(.001*(doneness??1))+(i%4)*.00085);
  let shade=c.createLinearGradient(0,y,0,bottom);
  shade.addColorStop(0,'#ffdf66');shade.addColorStop(.2,'#ffb12a');shade.addColorStop(.48,'#ffe077');shade.addColorStop(.77,'#ee8e0c');shade.addColorStop(1,'#d76506');
  c.beginPath();c.moveTo(x0,y+thick);
  c.quadraticCurveTo(x0-thick*.35,y-2*thick,x0-thick*1.22,y-thick*.36);
  for(let s=0;s<34;s++){
   let v=s/33;
   const firmness=doneness??1;
   const bend=[.72,1.02,1.23][firmness],motion=[1.28,1,.64][firmness];
   const shift=w*bend*(.008*Math.cos(16*v+4*i+t*.006*motion)+.013*Math.sin(v*9+i*2+t*.003*motion)+.033*Math.sin(v*5+i/5+t*.002*motion));
   c.lineTo(x0-thick+shift*v,y+len*v);
  }
  c.lineJoin='round';c.lineCap='round';c.strokeStyle='#a64f15';c.lineWidth=thick*1.38;c.stroke();
  c.strokeStyle=shade;c.lineWidth=thick;c.stroke();
  c.save();c.translate(-thick*.27,0);c.strokeStyle='#fff6aaaf';c.lineWidth=thick*.25;c.stroke();c.restore();
 }
 if(loss>.38)return;
 for(let i=0;i<4;i++){
  let phase=(i*.28+t*.0018)%1;
  let yy=y+(bottom-y)*(.32+.7*phase**1.4),xx=x+w*(i-2)*.048;
  ellipse(c,xx,yy,w*.005,w*.01,'#ffae1e');ellipse(c,xx-w*.001,yy-w*.004,w*.002,w*.003,'#fffbc3');
 }
}
function drawLift(t,b){
 let w=b.width,h=b.height;
 let anim=activeLift,hold=lift;
 if(!anim&&!hold&&bites===5)return;
 let sx=.52,sy=.44,dist=.17,xx=0,loss=0,chosen=null,opacity=1;
 if(hold){sx=hold.x;sy=hold.y;dist=hold.distance;xx=hold.dx;chosen=hold.chosen}
 if(anim){
  const progress=clamp((t-anim.start)/anim.ms,0,1);
  if(progress===1){endBite(anim);return}
  let ease=1-Math.pow(1-Math.min(1,progress/.62),3);
  sx=anim.x;sy=anim.y;
  dist=anim.distance+(.56-anim.distance)*ease;
  xx=anim.dx*(1-ease);loss=clamp((progress-.43)/.52,0,1);
  chosen=anim.chosen;
  opacity=1-clamp((progress-.8)*5,0,1);
  if(anim.drinking)return;
 }
 let center=b.left+w*(sx+xx),bottom=b.top+h*sy;
 let py=bottom-h*dist;
 if(!hold&&!anim){
  center=b.left+w*.585;
  py=b.top+h*(.246+(reduced?0:.014*Math.sin(t*.0035)));
 }
 let a=chosen?w*.033:w*.02;
 let length=Math.min(w*.61,width*.5);
 pen.save();pen.globalAlpha=opacity;
 stick(center-w*.05,py-a*.39,length,-.45,w*.023);
 if(chosen){
  let size=chosen.size*w*(1+dist*.63);
  pen.save();pen.translate(center,py+a);pen.rotate(-.18);pen.scale(1,.92);
  pen.drawImage(ingredients,chosen.id%3*512,Math.floor(chosen.id/3)*512,512,512,-size*.52,-size*.49,size,size);
  pen.restore();
 }else if((dist>.04&&hold)||anim)noodleStrands(center,py,bottom,w,t,loss);
 stick(center-w*.055,py+a*.48,length,-.353,w*.023);
 pen.restore();
}
function remainingTarget(t){
 let a=t.closest('.piece');return a?meal.find(m=>m.key===Number(a.dataset.key)):undefined;
}
function startLift(e){
 if(boiling||busy||drag||lift||!ready||e.button!==0||e.target.closest('button'))return;
 let chosen=remainingTarget(e.target);
 if(mode==='build'){
  if(chosen)startDrag(e,chosen.id,chosen.key);
  else if(e.target===bowl){let [x,y]=toBowl(e.clientX,e.clientY);[x,y]=spotOnSoup(x,y,2);splash(x,y);sfx('drop',.54,1.4)}
  return;
 }
 if(mode==='done'){openMenu();return}
 if(mode!=='eat')return;
 e.preventDefault();dish.setPointerCapture(e.pointerId);
 let [x,y]=toBowl(e.clientX,e.clientY);
 lift={pid:e.pointerId,x:chosen?.x??clamp(x,.26,.73),y:chosen?.y??clamp(y,.36,.57),startX:e.clientX,startY:e.clientY,dx:0,distance:0,chosen};
}
function moveLift(e){
 if(!lift||e.pointerId!==lift.pid)return;
 lift.distance=clamp((lift.startY-e.clientY)/dish.clientHeight,0,.63);
 lift.dx=clamp((e.clientX-lift.startX)/dish.clientWidth,-.15,.15);
 if(lift.distance>.065){lift.chosen=null;game.classList.add('lifting')}
}
function finishLift(e){
 if(!lift||e.pointerId!==lift.pid)return;
 let a=lift;lift=null;takeBite(a);
}
function abortGesture(){
 abortDrag();lift=null;if(!busy)game.classList.remove("lifting");
}
dish.addEventListener('pointerdown',startLift);
window.addEventListener('pointermove',e=>{moveDrag(e);moveLift(e)});
window.addEventListener('pointerup',e=>{finishDrag(e);finishLift(e)});
window.addEventListener('pointercancel',abortGesture);
function takeBite(options={}){
 if(busy||mode!=='eat'||dialog.open)return;
 if(flavor>=3){spoonBite(options);return}
 busy=true;game.classList.add("lifting");
 const chosen=options.chosen,drinking=bites===5;
 let ms=reduced?260:drinking?870:chosen?700:[990,1110,1230][doneness??1];
 const ver=foodVersion;
 activeLift={x:.52,y:.46,dx:0,distance:.025,...options,ms,start:performance.now(),drinking,ver};
 if(chosen){
  meal=meal.filter(t=>t.key!==chosen.key);renderMeal();
 }else if(!drinking){
  splash(activeLift.x,activeLift.y);
 }
 if(drinking){
  bowl.animate([{transform:'translateY(0)'},{transform:'translateY(-9%) scale(1.13) rotate(-7deg)',offset:.52},{transform:'translateY(0)'}],{duration:ms,easing:'ease-in-out'});
 }
 const b=dish.getBoundingClientRect();
 setTimeout(()=>{
  if(ver!==foodVersion)return;
  sfx(drinking||chosen?'slurp':'noodle',.88,(chosen?1.13:drinking?.89:1.07)+Math.random()*.095);
  popup(drinking?'咕噜咕噜':chosen?['蛋黄好香','焦香软嫩','弹弹的','咔嚓','甜甜的','好香'][chosen.id]:'吸溜～',b.left+b.width*.245,b.top+b.height*.225,!!chosen);
 },reduced?10:drinking?120:250);
}
function endBite(a){
 if(!activeLift||foodVersion!==a.ver)return;
 activeLift=null;busy=false;game.classList.remove("lifting");
 if(!a.chosen){
  bites++;
  const n=clamp(Math.ceil(meal.length/(6-bites||1)),0,meal.length);
  if(n){
   const nearest=meal.slice().sort((l,r)=>Math.hypot(l.x-a.x,l.y-a.y)-Math.hypot(r.x-a.x,r.y-a.y)).slice(0,n);
   meal=meal.filter(t=>!nearest.includes(t));
  }
  drawBase(bowl,flavor,bites);
  renderMeal();remaining();
  if(bites>=6){showMode('done');$('status').textContent='光盘成功';sfx('drop',.42,1.43)}
 }
 history=[];
}
$('bite').onclick=()=>takeBite();
function beginCook(){
 if(mode!=='cook'||boiling||dialog.open)return;
 boiling=true;cookStart=performance.now();cookPct=0;game.classList.add('boiling');
 tip('看准喜欢的口感，松手出锅');
 $('boil').querySelector('span').textContent='松手出锅';
 boilSound=sfx('broth',.85,1,true);
}
function cancelCook(){
 boiling=false;boilMode=null;game.classList.remove('boiling');dish.style.setProperty('--cooked','0');
 if(boilSound){boilSound.stop();boilSound=null}
 if(mode==='cook'){
  $('cursor').style.left='0';$('boil').querySelector('span').textContent='按住煮面';tip('按住煮面，松手出锅');
 }
}
function finishCook(){
 if(mode!=='cook'||!boiling)return;
 let p=clamp((performance.now()-cookStart)/4100,0,1);
 cancelCook();
 doneness=Math.min(2,Math.floor(p*3));showMode('build');
 tip(['劲道有嚼劲','弹牙刚刚好','软糯入味'][doneness]+'，加点料吧！',true);
 sfx('drop',.8,1.13);splash(.48,.44);
 if(!reduced)dish.animate([{translate:'0 0'},{translate:'0 -9px'},{translate:'0 0'}],{duration:370,easing:'ease-out'});
}
$('boil').addEventListener('pointerdown',e=>{
 if(e.button!==0)return;e.preventDefault();$('boil').setPointerCapture(e.pointerId);
 if(boiling)finishCook();else{boilMode=e.pointerId;beginCook()}
});
$('boil').addEventListener('pointerup',e=>{
 if(e.pointerId!==boilMode||!boiling)return;
 if(performance.now()-cookStart<210){boilMode='tap';tip('再点一下就能出锅');$('boil').querySelector('span').textContent='点击出锅'}
 else finishCook();
});
$('boil').addEventListener('pointercancel',cancelCook);
function toggleCook(){
 if(boiling)finishCook();else{beginCook();boilMode='tap';tip('再按一次就能出锅');$('boil').querySelector('span').textContent='点击出锅'}
}
$('boil').onclick=e=>{if(!e.detail)toggleCook()};
bowl.addEventListener('keydown',e=>{
 if(![' ','Enter'].includes(e.key)||e.repeat)return;
 e.preventDefault();
 if(mode==='build')$('eat').click();else if(mode==='eat')takeBite();else if(mode==='cook')toggleCook();else if(mode==='wok')stir();else openMenu();
});
document.addEventListener('keydown',e=>{
 if(dialog.open||e.repeat)return;
 if(e.key==='Escape')abortGesture();
 if(mode==='build'&&/^[1-6]$/.test(e.key))addPiece(+e.key-1);
 if(mode==='build'&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$('undoBtn').click()}
});
let lastFrame=0,lastRain=0;
function loop(t){
 requestAnimationFrame(loop);
 if(document.hidden)return;
 if(t-lastRain>38){rain(t);lastRain=t}
 if(t-lastFrame<(activeLift||lift||boiling?12:33))return;
 lastFrame=t;updateCooking(t);
 const b=dish.getBoundingClientRect();
 pen.clearRect(0,0,width,height);
 if(flavor<3&&mode!=='done'&&(!reduced||boiling))bubbles(t,b);
 if(mode==='wok')wokFrame(t,b);
 if(mode==='eat'){if(flavor>=3)spoonFrame(t,b);else drawLift(t,b)}
}
function init(){
 if(ready)return;
 ready=true;applyWeather();reset(0);
 [...$('fries').children].forEach((btn,i)=>serveFried(btn.querySelector('canvas'),i+3,0));requestAnimationFrame(loop);
 const demo=defaultMeal();demo[0]=food(3,.552,.192,9,.303);
 [...$('soups').children].forEach((btn,i)=>{
  const canvas=btn.querySelector('canvas'), c=canvas.getContext('2d');drawBase(canvas,i);
  let parts=[demo,[demo[0],demo[2],demo[1],food(0,.74,.42),food(5,.57,.29)],[demo[0],demo[2],demo[4],food(4,.677,.268),food(5,.439,.34)]][i];
  for(const t of parts)drawItem(c,t,canvas.width,canvas.height);
 });
}
createChoices();
window.addEventListener('DOMContentLoaded',()=>Promise.all([baseArt,ingredients,friedArt].map(img=>img.decode())).then(init).catch(()=>{
 if(baseArt.naturalWidth&&ingredients.naturalWidth)init();
 else{tip('图片加载失败，轻点碗重试');bowl.addEventListener('click',()=>location.reload(),{once:true})}
}));
