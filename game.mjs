import {C,tiles,biome,dist,clamp,stats,levelFor} from './config.mjs';
const flyers=new Set(['sparrow','pigeon','eagle']);
const flightDuration={sparrow:3,pigeon:5,eagle:4};
const rand=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)], angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x), delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export class Game{
 constructor({send=()=>{},record=()=>{},now=()=>Date.now()/1000}={}){this.send=send;this.record=record;this.now=now;this.players=new Map();this.open=true;this.round=0;this.reset();}
 reset(){this.round++;this.players.clear();this.obstacles=[];this.foods=new Map();this.points=[];this.seq=0;this.leader=null;this.since=0;this.result=null;this.lastFood=this.now();this.lastRank=0;
  for(const [b,count,r,type] of [['field',18,[2,4],'rock'],['forest',105,[2.5,5],'tree'],['forest',30,[4,7],'bush'],['desert',28,[5,10],'rock'],['river',7,[1.5,3],'rock']])for(let i=0;i<count;i++){const p=this.place(b,r[1]+2,q=>this.obstacles.every(o=>dist(q,o)>o.r+r[1]+2));if(p)this.obstacles.push({...p,r:rand(...r),type});}
  for(const b of Object.keys(C.caps))for(let i=0;i<2;i++){const p=this.place(b,5,q=>this.points.every(o=>dist(q,o)>65)&&!this.blocked(q.x,q.y,5));if(p)this.points.push({...p,id:`${b}${i}`,b,r:4});}
  for(const b of Object.keys(C.caps))for(const kind of ['grass','meat'])for(let i=0;i<C.caps[b][kind];i++)this.addFood(b,kind);
 }
 place(b,pad=2,ok=()=>true){for(let i=0;i<1200;i++){const p={x:rand(pad,C.size-pad),y:rand(pad,C.size-pad)};if((!b||biome(p.x,p.y)===b)&&ok(p))return p;}return null;}
 blocked(x,y,r=C.radius){return x<r||y<r||x>C.size-r||y>C.size-r||this.obstacles.some(o=>o.type!=='bush'&&Math.hypot(x-o.x,y-o.y)<o.r+r);}
 addFood(b,kind){const p=this.place(b,2,q=>!this.blocked(q.x,q.y,1)&&[...this.players.values()].every(a=>dist(a,q)>3)&&[...this.foods.values()].every(a=>dist(a,q)>1.5));if(!p)return;const id=++this.seq;this.foods.set(id,{...p,id,b,kind});}
 refill(){for(const kind of ['grass','meat']){const counts={};for(const b of Object.keys(C.caps))counts[b]=0;for(const f of this.foods.values())if(f.kind===kind)counts[f.b]++;for(let i=0;i<C.food[kind];i++){const bs=Object.keys(counts).filter(b=>counts[b]<C.caps[b][kind]);if(!bs.length)break;const b=pick(bs);this.addFood(b,kind);counts[b]++;}}}
 world(){return {t:'world',round:this.round,tiles,obstacles:this.obstacles,points:this.points,open:this.open};}
 spawn(id,animal,p){if(!this.open||this.result||this.players.has(id)||this.players.size>=C.maxPlayers||!Object.hasOwn(C.animals,animal)||!Array.isArray(p)||p.length!==6||p.some(v=>!Number.isInteger(v)||v<0||v>C.cap)||p.reduce((a,b)=>a+b,0)!==3)return false;
  const pos=this.place(null,3,q=>biome(q.x,q.y)!=='river'&&!this.blocked(q.x,q.y)&&[...this.players.values()].every(a=>dist(a,q)>=C.spawnGap));if(!pos)return false;const t=this.now();const a={...pos,id,animal,p:[...p],hp:stats(animal,p)[0],score:0,level:1,free:0,aim:0,mx:0,my:0,attack:false,skill:false,air:false,spawn:t,lastActive:t,lastDamage:-Infinity,lastCombat:-Infinity,nextSurv:t+C.protection+C.score.survivalEvery,protect:t+C.protection,cd:0,skillCd:0,slow:0,slowFactor:1,points:{},kills:0,gather:0,explored:0,killHistory:{},connected:true,earned:{hunt:0,survive:0,explore:0,gather:0}};this.players.set(id,a);this.record(id,{spawns:1});return true;}
 input(id,m){const a=this.players.get(id);if(!a||!a.connected||this.result||!this.open)return;const t=this.now();if(m.t==='input'){const x=Number(m.x),y=Number(m.y),d=Number(m.aim);if(![x,y,d].every(Number.isFinite))return;a.mx=clamp(x,-1,1);a.my=clamp(y,-1,1);a.aim=delta(d,0);if(a.mx||a.my)a.lastActive=t;}else if(m.t==='attack'||m.t==='skill'){a[m.t]=true;a.lastActive=t;a.protect=0;}else if(m.t==='upgrade'){const i=m.i;if(Number.isInteger(i)&&i>=0&&i<6&&a.free>0&&a.p[i]<C.cap){a.p[i]++;a.free--;}}}
 score(a,type,base){if(!a||!a.connected||a.protect>this.now()||!this.players.has(a.id))return;const n=Math.round(base*(C.animals[a.animal].type===type?C.score.bonus:1)*(type==='gather'&&a.sweepUntil>this.now()?2:1));a.score+=n;a.earned[type]+=n;const l=levelFor(a.score);if(l>a.level){a.free+=l-a.level;a.level=l;} }
 move(a,dx,dy){const step=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.35));for(let i=0;i<step;i++){const valid=(x,y)=>!this.blocked(x,y)&&[...this.players.values()].every(b=>b===a||b.air!==a.air||Math.hypot(x-b.x,y-b.y)>=C.radius*2-0.001||Math.hypot(x-b.x,y-b.y)>dist(a,b));if(valid(a.x+dx/step,a.y))a.x+=dx/step;if(valid(a.x,a.y+dy/step))a.y+=dy/step;}}
 lineClear(a,b){const d=dist(a,b);for(let k=1;k<Math.ceil(d/.6);k++){const f=k/Math.ceil(d/.6);if(this.blocked(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f,.05))return false;}return true;}
 targets(a,range,arc=360,dir=a.aim){const t=this.now();return [...this.players.values()].filter(b=>b!==a&&b.air===a.air&&b.protect<=t&&dist(a,b)<=range&&Math.abs(delta(angle(a,b),dir))<=arc*Math.PI/360&&this.lineClear(a,b));}
 hit(a,b,amount){const t=this.now();if(!this.players.has(a.id)||!this.players.has(b.id)||a.air!==b.air||b.protect>t)return;const armor=stats(b.animal,b.p)[3];const shell=b.shellUntil>t;b.hp-=amount*(1-armor/100)*(shell?.2:1);b.lastDamage=t;b.lastCombat=t;a.lastCombat=t;b.rest=0;if(b.takeoff){b.takeoff=0;b.skillCd=t+3;}this.send(b.id,{t:'hit',by:a.id});if(shell&&!b.shellReflected){b.shellReflected=true;const dir=angle(b,a);this.move(a,Math.cos(dir)*4,Math.sin(dir)*4);this.stun(a,t,.8);}if(b.hp<=0){let base=Math.min(C.score.killMax,C.score.killBase+b.score*C.score.killRate);if(b.score<100)base*=.25;if((a.killHistory[b.id]??-Infinity)+C.score.repeatWindow>t)base*=.2;a.killHistory[b.id]=t;this.score(a,'hunt',base);a.kills++;this.record(a.id,{kills:1});this.remove(b.id,'death');}}
 stun(a,t,duration){a.stunUntil=Math.max(a.stunUntil||0,t+duration);a.wind=null;a.dash=null;a.attack=false;a.skill=false;if(a.takeoff){a.takeoff=0;a.skillCd=t+3;}}
 endShell(a,t){a.shellUntil=0;a.skillCd=t+C.animals.turtle.cd;}
 remove(id,reason='leave'){const a=this.players.get(id);if(!a)return;this.players.delete(id);this.record(id,{best:a.score,seconds:Math.max(0,Math.floor(this.now()-a.spawn)),deaths:reason==='death'?1:0});if(this.leader===id){this.leader=null;this.since=0;}this.send(id,{t:'removed',reason,score:a.score,kills:a.kills});}
 disconnect(id){const a=this.players.get(id);if(a){a.connected=false;a.mx=a.my=0;a.attack=a.skill=false;a.until=this.now()+C.combatLog;}}
 reconnect(id){const a=this.players.get(id);if(a){a.connected=true;a.until=0;return true;}return false;}
 leave(id){const a=this.players.get(id);if(!a)return;if(this.now()-a.lastCombat<C.combatLog){this.disconnect(id);this.send(id,{t:'removed',reason:'combatLeave',score:a.score});}else this.remove(id);}
 special(a,t){if(a.stunUntil>t)return;if(a.animal==='turtle'&&a.shellUntil>t){this.endShell(a,t);return;}if(a.skillCd>t||a.wind||a.dash||a.takeoff)return;const p=a.p[5],animal=a.animal;a.lastCombat=t;
  if(flyers.has(animal)){if(a.air){a.air=false;a.airUntil=0;a.skillCd=t+C.animals[animal].cd;return;}a.takeoff=t+.3;return;}
  if(animal==='fox'){a.trackId=[...this.players.values()].filter(b=>b!==a).sort((x,y)=>dist(a,x)-dist(a,y))[0]?.id;a.trackUntil=t+3+p;a.skillCd=a.trackUntil+C.animals[animal].cd;return;}
  if(animal==='turtle'){a.shellUntil=t+2.5+.5*p;a.shellReflected=false;return;}
  if(animal==='raccoon'){a.sweepUntil=t+4+.5*p;a.skillCd=a.sweepUntil+C.animals[animal].cd;return;}
  a.skillCd=t+C.animals[animal].cd;
  if(animal==='goat'){a.headbuttUntil=t+4;}
  if(animal==='lion'){for(const b of this.targets(a,8)){b.slow=t+2;b.slowFactor=1-(.12+.02*p);}}
  if(animal==='bear'){a.rest=t+5;}
  if(animal==='rabbit'){a.dash={dir:a.aim,left:.3,speed:(4+.5*p)/.3,attack:false};}
  if(animal==='croc'){a.jaw=t+4;}
  if(animal==='deer'){a.scan=[...this.foods.values()].filter(f=>f.kind==='grass'&&dist(a,f)<=60+10*p).sort((x,y)=>dist(a,x)-dist(a,y)).slice(0,3).map(f=>({x:f.x,y:f.y,id:f.id}));a.scanUntil=t+5;}
 }
 step(dt=1/C.tick){const t=this.now();if(!this.open)return;if(this.result){if(t>=this.result.until){this.reset();this.send(null,this.world());}return;}
  if(t-this.lastFood>=C.food.every){this.lastFood=t;this.refill();}
  for(const a of [...this.players.values()]){if(!this.players.has(a.id))continue;if(!a.connected&&t>=a.until){this.remove(a.id,'disconnect');continue;}const [hp,regen,atk,armor,speed]=stats(a.animal,a.p);if(a.air&&t>=a.airUntil){a.air=false;a.skillCd=t+C.animals[a.animal].cd;}if(a.takeoff&&t>=a.takeoff){a.takeoff=0;a.air=true;a.airUntil=t+flightDuration[a.animal]+a.p[5]*.5;}
   if(a.shellUntil&&t>=a.shellUntil)this.endShell(a,t);
   if(a.skill){a.skill=false;this.special(a,t);}
   if(a.attack){a.attack=false;if(t>=a.cd&&!a.wind&&!a.dash&&!a.takeoff&&!(a.stunUntil>t)){a.cd=t+C.attack.cooldown;a.lastCombat=t;a.wind={until:t+C.attack.windup,dir:a.aim,dash:this.targets(a,C.attack.trigger,C.attack.angle).length>0};}}
   if(a.wind&&t>=a.wind.until){const w=a.wind;a.wind=null;a.dash={dir:w.dir,left:C.attack.dashTime,speed:w.dash?C.attack.dash/C.attack.dashTime:0,attack:true};}
   const shellFactor=a.shellUntil>t?.5:1;
   let v=speed*(a.air?1:biome(a.x,a.y)==='river'?(a.animal==='croc'?1.15:.8):1)*(a.slow>t?a.slowFactor:1)*(a.missUntil>t?C.attack.missFactor:1)*shellFactor;
   const norm=Math.max(1,Math.hypot(a.mx,a.my));if(a.mx||a.my)a.rest=0;
   if(!(a.stunUntil>t)){
    if(a.dash){const d=a.dash,step=Math.min(dt,d.left);if(d.attack){this.move(a,a.mx/norm*v*step,a.my/norm*v*step);this.move(a,Math.cos(d.dir)*d.speed*step*shellFactor,Math.sin(d.dir)*d.speed*step*shellFactor);}else this.move(a,Math.cos(d.dir)*d.speed*step,Math.sin(d.dir)*d.speed*step);d.left-=dt;
     if(d.left<=.00001){a.dash=null;if(d.attack){const targets=this.targets(a,C.radius*2+C.attack.reach,C.attack.angle,d.dir).sort((x,y)=>dist(a,x)-dist(a,y));const bonus=a.jaw>t?1.25+.05*a.p[5]:1;const goat=a.headbuttUntil>t;if(targets.length){a.jaw=0;a.headbuttUntil=0;}else a.missUntil=t+C.attack.missTime;for(let i=0;i<targets.length;i++){const b=targets[i];this.hit(a,b,atk*bonus+(goat&&i===0?6+2*a.p[5]:0));if(goat&&i===0&&this.players.has(b.id))this.stun(b,t,1);}}}}
    else this.move(a,a.mx/norm*v*dt,a.my/norm*v*dt);
   }
   if(!a.air&&t-a.lastDamage>=C.regenDelay)a.hp=Math.min(hp,a.hp+(regen+(a.rest>t?1+.25*a.p[5]:0))*dt);
   if(t>=a.nextSurv){a.nextSurv=t+C.score.survivalEvery;if(t-a.lastActive<C.afk)this.score(a,'survive',C.score.survival);}
   if(a.connected&&a.protect<=t){if(!a.air){const diet=C.animals[a.animal].diet;for(const f of this.foods.values())if((diet==='both'||f.kind===diet)&&dist(a,f)<=C.radius+0.7){this.foods.delete(f.id);a.gather++;this.score(a,'gather',C.score.food);}}
    for(const p of this.points){if(dist(a,p)<=p.r&&(a.points[p.id]??-Infinity)<=t){a.points[p.id]=t+C.score.exploreCooldown;a.explored++;this.score(a,'explore',C.score.explore);}}}
  }
  const ranks=this.rank();const first=ranks[0];const active=[...this.players.values()].filter(a=>a.connected).length;
  if(first&&first.level===10&&first.connected&&active>=C.minPlayers&&t-first.lastActive<C.afk){if(this.leader!==first.id){this.leader=first.id;this.since=t;}if(t-this.since>=C.winSeconds){this.result={id:first.id,animal:first.animal,score:first.score,kills:first.kills,gather:first.gather,seconds:Math.floor(t-first.spawn),until:t+C.resultsSeconds};for(const a of this.players.values())this.record(a.id,{best:a.score,seconds:Math.floor(t-a.spawn),wins:a===first?1:0,animalWin:a===first?a.animal:null});this.send(null,{t:'result',...this.result});}}
  else{this.leader=null;this.since=0;}
 }
 rank(){return [...this.players.values()].sort((a,b)=>b.score-a.score||a.spawn-b.spawn||a.id.localeCompare(b.id,'ko'));}
 visible(a,b){if(!a)return false;if(Math.abs(a.x-b.x)>C.viewW/2+8||Math.abs(a.y-b.y)>C.viewH/2+8)return false;return dist(a,b)<10||!this.obstacles.some(o=>o.type==='bush'&&dist(o,b)<o.r);}
 snapshot(id){const a=this.players.get(id),t=this.now();const pub=b=>({id:b.id,animal:b.animal,x:+b.x.toFixed(2),y:+b.y.toFixed(2),aim:+b.aim.toFixed(2),hp:Math.ceil(b.hp),max:stats(b.animal,b.p)[0],level:b.level,air:b.air,protect:b.protect>t,wind:!!b.wind,windAim:b.wind?.dir??b.aim,dash:!!b.dash,slow:b.slow>t||b.missUntil>t,stun:b.stunUntil>t,shell:b.shellUntil>t,sweep:b.sweepUntil>t,headbutt:b.headbuttUntil>t});const l=this.players.get(this.leader),tracked=a?.trackUntil>t?this.players.get(a.trackId):null;return {t:'state',round:this.round,open:this.open,rank:this.rank().map(b=>({id:b.id,animal:b.animal,score:b.score,level:b.level})),leader:l?{id:l.id,x:Math.round(l.x),y:Math.round(l.y),remaining:Math.max(0,Math.ceil(C.winSeconds-(t-this.since)))}:null,result:this.result?{...this.result,left:Math.max(0,Math.ceil(this.result.until-t))}:null,me:a&&a.connected?{...pub(a),score:a.score,p:a.p,free:a.free,cd:Math.max(0,a.air?a.airUntil-t:a.shellUntil>t?a.shellUntil-t:a.skillCd-t),effect:Math.max(0,(a.shellUntil||0)-t,(a.sweepUntil||0)-t,(a.trackUntil||0)-t,(a.headbuttUntil||0)-t),track:tracked?{animal:tracked.animal,angle:angle(a,tracked)}:null,attackCd:Math.max(0,a.cd-t),points:Object.fromEntries(Object.entries(a.points).map(([k,v])=>[k,Math.max(0,Math.ceil(v-t))])),scan:a.scanUntil>t?a.scan.filter(f=>this.foods.has(f.id)):[],earned:a.earned,stats:stats(a.animal,a.p),biome:biome(a.x,a.y)}:null,others:a?[...this.players.values()].filter(b=>b!==a&&this.visible(a,b)).map(pub):[],food:a?[...this.foods.values()].filter(f=>Math.abs(a.x-f.x)<C.viewW/2+8&&Math.abs(a.y-f.y)<C.viewH/2+8).map(f=>[f.id,Math.round(f.x*10)/10,Math.round(f.y*10)/10,f.kind==='grass'?0:1]):[]};}
 setOpen(open){if(this.open===open)return;this.open=open;if(!open){if(!this.result)for(const a of [...this.players.values()])this.remove(a.id,'shutdown');this.players.clear();this.result=null;this.leader=null;this.since=0;this.send(null,{t:'closed'});}else{this.reset();this.send(null,this.world());}}
}
