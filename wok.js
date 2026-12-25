'use strict';
function applyWeather(){
 game.classList.toggle('sunny',sunny);
 const title=sunny?'切换到雨夜':'切换到晴天';
 $('sunlight').title=title;$('sunlight').setAttribute('aria-label',title);
 $('sunlight').querySelector('use').setAttribute('href',sunny?'#moon':'#sun');
 if(sunny){rainPen.clearRect(0,0,width,height);if(ambient)ambient.stop();ambient=null}
 else if(enabled&&audioCtx)startRain();
}
$('sunlight').onclick=()=>{
 sunny=!sunny;applyWeather();
 try{localStorage.setItem('guluDay',sunny?'yes':'no')}catch{}
 sfx('drop',.45,sunny?1.45:.87);
};
let step=0,turnStart=0,panDrag=null,spoon=null,frying=null,panBusy=false,panKey=0;
const turns=[
 ['打入鸡蛋','炒散鸡蛋','倒入米饭','翻炒米饭','大火颠锅','装盘开吃'],
 ['打入鸡蛋','划开蛋黄','轻推蛋液','翻炒蛋花','撒葱花','装盘开吃']
];
const instructions=[
 ['点一下锅，打入两颗蛋','在锅里划一下，炒散鸡蛋','加入米饭、胡萝卜和火腿丁','向上滑，让米粒裹上蛋香','再颠一次锅，炒出焦香','粒粒金黄，趁热开吃！'],
 ['点一下锅，打入两颗蛋','在锅里划一下，搅开蛋黄','轻轻推一推，让蛋液凝固','向上滑，翻出一层层嫩蛋','点一下，撒上新鲜葱花','葱香扑鼻，趁热开吃！']
];
function resetWok(){
 step=0;turnStart=0;panDrag=null;spoon=null;panBusy=false;panKey++;game.classList.remove('cold');bowl.getAnimations().forEach(a=>a.cancel());
 if(frying){frying.stop();frying=null}
}
function serveFried(target,type,eaten){
 const c=target.getContext('2d'),w=target.width,h=target.height;
 c.save();c.clearRect(0,0,w,h);c.scale(w/1536,h/1024);
 c.drawImage(baseArt,0,0);paintBroth(c,0,6);
 if(eaten<5){
  ellipse(c,757,417,696,324);c.clip();let size=1450*Math.sqrt(1-eaten/5);
  c.shadowColor='#59211288';c.shadowBlur=24;c.shadowOffsetY=16;
  c.drawImage(friedArt,0,(type-3)*627,1254,627,756-size*.5,420-size*.276,size,size*.523);
  if(eaten>0){
   c.shadowBlur=0;c.shadowOffsetY=0;
   const r=rand(79);
   for(let i=0;i<eaten*7;i++){
    const theta=r()*Math.PI*2,rad=455+r()*115;
    ellipse(c,757+rad*Math.cos(theta),427+rad*.43*Math.sin(theta),5+9*r(),4+5*r(),i%4?'#f4ae24':'#628017');
   }
  }
 }
 c.restore();
}
function showWok(){
 const type=flavor-3;
 game.classList.toggle('cold',step===0);
 $('stir').querySelector('span').textContent=turns[type][step];
 $('turns').textContent=step===5?'炒好啦！':'翻炒进度　'+step+' / 5';
 tip(instructions[type][step]);bowl.setAttribute('aria-label',turns[type][step]+'，按回车');
 drawPan();
}
function panMetal(c,x,y,b,stops){
 let g=c.createLinearGradient(x,y,x,y+b);
 stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g;
}
function drawPan(){
 const c=bowl.getContext('2d');c.clearRect(0,0,1536,1024);c.save();
 const steel=['#e9cda5','#4c4850','#211b25','#958492','#3d2f39'];
 for(let side of [-1,1]){
  c.save();c.translate(768,400);c.scale(side,1);c.translate(539,-11);c.rotate(-.44);
  c.strokeStyle='#281b1b';c.lineWidth=10;c.fillStyle=panMetal(c,0,-33,70,steel);
  c.beginPath();c.roundRect(0,-33,217,66,22);c.fill();c.stroke();
  c.fillStyle=panMetal(c,0,-55,110,['#602817','#ba5624','#eb9950','#913619','#481e14']);
  c.beginPath();c.roundRect(95,-53,151,108,33);c.fill();c.stroke();
  c.restore();
 }
 ellipse(c,768,834,409,146,'#281522');ellipse(c,768,803,417,147,panMetal(c,0,650,300,steel));
 c.shadowColor='#ff681e';c.shadowBlur=36;
 ellipse(c,768,762,421,151,'#f45919');ellipse(c,768,769,390,130,'#ffb728');c.shadowBlur=0;
 ellipse(c,768,462,626,418,panMetal(c,0,58,824,['#4a3541','#867283','#2c202e','#1f1820','#4a3342']));
 ellipse(c,768,393,651,368,'#2a1926');ellipse(c,768,386,648,360,panMetal(c,0,22,722,['#f1d3a3','#b0a0a3','#fbebc7','#655565','#ecc790']));
 const inner=c.createRadialGradient(666,522,64,770,554,692);
 ['#565365','#373341','#201924','#372632','#19161e'].forEach((s,i)=>inner.addColorStop(i/4,s));
 ellipse(c,768,381,624,342,inner);c.clip();
 const r=rand(9);
 for(let i=0;i<1900;i++)ellipse(c,r()*1536,r()*740,1+r()*2,1.6,'#ffdfc92b');
 for(let i=0;i<210;i++){let a=r()*Math.PI*2,b=r()*500;ellipse(c,768+b*Math.cos(a),440+b*.5*Math.sin(a),r()*7+2,r()*4+1,'#ffc8538c')}
 c.save();c.translate(768,427);c.scale(1,.55);
 let oil=c.createRadialGradient(50,150,20,0,0,440);oil.addColorStop(0,'#d6a13438');oil.addColorStop(.88,'#a6642142');oil.addColorStop(1,'#ffdb735e');
 ellipse(c,0,0,430,402,oil);c.lineWidth=5;c.strokeStyle='#ffe89b6e';c.stroke();c.restore();
 if(step===0)for(let x of [546,990]){
  ellipse(c,x,413,143,191,panMetal(c,0,210,397,['#ffeeca','#ffd9a1','#d59057','#874322']));
  ellipse(c,x-42,321,35,19,'#fff8da88');
 }
 if(step===1){
  for(let [x,y] of [[589,385],[950,456]]){
   c.save();c.translate(x,y);c.rotate(.17);
   ellipse(c,0,0,293,181,'#fff5cdea');c.restore();
  }
  for(let [x,y] of [[559,384],[944,443]]){
   const yolk=c.createRadialGradient(x-49,y-45,13,x,y,145);yolk.addColorStop(0,'#ffe571');yolk.addColorStop(.44,'#ffb406');yolk.addColorStop(.82,'#ff7800');yolk.addColorStop(1,'#d74801');
   ellipse(c,x,y,135,108,yolk);ellipse(c,x-48,y-54,27,13,'#fffbd3');ellipse(c,x-9,y-68,9,7,'white');
  }
 }
 if(step===2&&flavor===4){
  ellipse(c,768,407,478,245,panMetal(c,0,164,510,['#ff9914','#ffca20','#f38907']));
  c.lineCap='round';
  for(let i=0;i<62;i++){
   let a=r()*Math.PI*2;c.strokeStyle=i%2?'#ffec7982':'#e562195c';c.lineWidth=5+11*r();c.beginPath();c.ellipse(768,407,428-i*6,217-i*3,0,a,a+.65);c.stroke();
  }
 }
 if(step>=2&&!(step===2&&flavor===4)){
  let rice=flavor===3&&step>=3,size=step===2?806:1080;
  c.save();if(step===3&&rice)c.filter='saturate(.48) brightness(1.25)';
  c.drawImage(friedArt,0,rice?0:627,1254,627,768-size/2,411-size*.299,size,size*.554);
  c.restore();
  if(step===5){
   const g=food(5,.515,.332,-12,.16);drawItem(c,g,1536,1024);
  }
 }
 c.restore();
}
function stir(){
 if(mode!=='wok'||panBusy||dialog.open)return;
 if(step===5){
  resetWok();serveFried(bowl,flavor,0);showMode('eat');sfx('drop',.58,1.28);
  if(!reduced)bowl.animate([{transform:'translateY(-13%)',opacity:.25},{transform:'translateY(0)',opacity:1}],{duration:360});
  return;
 }
 step++;turnStart=performance.now();showWok();panBusy=true;
 const key=++panKey;setTimeout(()=>{if(key===panKey)panBusy=false},reduced?100:390);
 if(frying)frying.stop();frying=sfx('fry',.87,.88+.09*step);
 if(step===1||step===5)sfx('drop',.78,step===5?1.23:.83);
 if(!reduced)bowl.animate([{transform:'translate(0)'},{transform:'translate(-1%,-3%) rotate(-3deg)'},{transform:'translate(1%,1%) rotate(1deg)'},{transform:'translate(0)'}],{duration:430,easing:'ease-out'});
}
function wokFrame(t,b){
 if(step===0||reduced)return;
 const p=clamp((t-turnStart)/590,0,1),c=pen;
 c.save();c.translate(b.left,b.top);c.scale(b.width/1536,b.height/1024);
 const r=rand(431);
 if(p<1&&step>1){
  for(let i=0;i<50;i++){
   let x=440+r()*642+(r()-.5)*p*330,y=440+r()*68-(207+350*r())*4*p*(1-p);
   let s=flavor===3?9+r()*9:13+r()*17;
   c.save();c.translate(x,y);c.rotate(p*6+i);
   ellipse(c,0,0,s,s*.58,i%6===0?'#6daa22':i%4===0?'#ff8512':'#ffd266');ellipse(c,-2,-2,s*.53,s*.19,'#fff6a7');c.restore();
  }
 }
 for(let i=0;i<41;i++){
  let theta=r()*Math.PI*2,rad=460+r()*84,h=(t*.0015+r())%1;
  c.globalAlpha=.85*(1-h);ellipse(c,768+rad*Math.cos(theta),406+rad*.45*Math.sin(theta)-h*50,r()*6+3,5,'#ffdb4f');
 }
 c.globalAlpha=1;
 if(step<5){
  c.translate(849-314*Math.sin(p*Math.PI),396+70*Math.sin(p*6.28));c.rotate(-.66+p*.16);
  c.lineWidth=7;c.strokeStyle='#472117';c.fillStyle=panMetal(c,0,-26,52,['#763217','#f6b668','#853316']);c.beginPath();c.roundRect(-22,-24,692,51,24);c.fill();c.stroke();
  c.fillStyle=panMetal(c,0,-94,190,['#f6c578','#d88437','#f5b367','#a74819']);c.beginPath();c.moveTo(95,-23);c.quadraticCurveTo(37,-92,-148,-91);c.lineTo(-164,77);c.quadraticCurveTo(12,104,95,22);c.fill();c.stroke();
 }
 c.restore();
}
$('stir').onclick=stir;
dish.addEventListener('pointerdown',e=>{
 if(mode==='wok'&&e.button===0&&!panDrag){e.preventDefault();dish.setPointerCapture(e.pointerId);panDrag={x:e.clientX,y:e.clientY,id:e.pointerId}}
});
dish.addEventListener('pointermove',e=>{
 if(e.pointerId!==panDrag?.id||mode!=='wok'||step===5)return;
 if(Math.hypot(e.clientX-panDrag.x,e.clientY-panDrag.y)>dish.clientWidth*.19){
  panDrag.x=e.clientX;panDrag.y=e.clientY;panDrag.moved=true;stir();
 }
});
window.addEventListener('pointerup',e=>{
 if(panDrag?.id!==e.pointerId)return;
 const tap=!panDrag.moved;panDrag=null;if(tap)stir();
});
window.addEventListener('pointercancel',()=>panDrag=null);
function spoonBite(opt){
 busy=true;game.classList.add('lifting');spoon={start:performance.now(),dist:opt.distance||0};
 const ver=foodVersion;setTimeout(()=>{if(ver===foodVersion)sfx('slurp',.83,1.03+.08*Math.random())},280);
}
function spoonFrame(t,b){
 if(!spoon&&!lift)return;
 const p=spoon?clamp((t-spoon.start)/(reduced?260:895),0,1):0;
 if(p>=1){
  bites++;serveFried(bowl,flavor,bites);spoon=null;busy=false;game.classList.remove('lifting');
  if(bites===5){showMode('done');sfx('drop',.53,1.4)}else remaining();
  return;
 }
 const c=pen,w=b.width,dist=lift?lift.distance:spoon.dist+(1-(1-p)**3)*(.59-spoon.dist);
 c.save();c.globalAlpha=1-clamp((p-.7)/.3,0,1);c.translate(b.left+w*(.48+(lift?.dx||0)),b.top+b.height*(.45-dist));c.scale(w/1536,w/1536);c.rotate(-.27);
 c.lineWidth=8;c.strokeStyle='#6a2c17';c.fillStyle=panMetal(c,0,-35,70,['#d29359','#fff0d6','#9f4f29']);
 c.beginPath();c.roundRect(100,-31,648,62,26);c.fill();c.stroke();
 ellipse(c,0,0,238,109,panMetal(c,0,-108,218,['#ebb06e','#fff3d4','#c87238']));c.stroke();
 c.rotate(.27);c.drawImage(friedArt,0,(flavor-3)*627,1254,627,-226,-202,443,253);c.restore();
}
