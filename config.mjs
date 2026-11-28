export const C = {
  size:480, viewW:96, viewH:54, maxPlayers:20, minPlayers:2, tick:30, send:10,
  levels:[0,100,250,450,700,1000,1400,1850,2400,3000], winSeconds:120, resultsSeconds:15,
  initial:3, cap:4, upgrades:[12,.5,3,3,.2], radius:1.5, protection:5, spawnGap:35,
  regenDelay:5, combatLog:10, afk:45, attack:{cooldown:1.6,windup:.3,dashTime:.25,dash:2,reach:1.5,angle:80,trigger:7,missTime:.5,missFactor:.5},
  score:{survivalEvery:10,survival:10,explore:90,exploreCooldown:360,food:20,killBase:80,killRate:.08,killMax:300,repeatWindow:120,bonus:1.5},
  food:{every:10,grass:12,meat:10}, colors:{field:'#C4DFA1',forest:'#83B579',river:'#91C9E8',desert:'#E8CF98'},
  caps:{field:{grass:70,meat:40},forest:{grass:60,meat:35},river:{grass:10,meat:30},desert:{grass:20,meat:15}},
  animals:{
    lion:{name:'사자',icon:'🦁',diet:'meat',type:'hunt',base:[115,1.5,27,6,5.1],skill:'포효',desc:'주변 적 감속',cd:18},
    bear:{name:'곰',icon:'🐻',diet:'both',type:'hunt',base:[145,1.4,22,10,4.8],skill:'휴식',desc:'정지 중 추가 회복',cd:20},
    rabbit:{name:'토끼',icon:'🐇',diet:'grass',type:'survive',base:[85,2.5,10,2,5.4],skill:'도약',desc:'방향으로 짧게 도약',cd:14},
    sparrow:{name:'참새',icon:'🐦',diet:'grass',type:'survive',base:[65,2,8,0,5],skill:'비행',desc:'짧고 빈번한 비행',cd:14},
    pigeon:{name:'비둘기',icon:'🕊️',diet:'both',type:'explore',base:[80,1.5,10,2,5],skill:'비행',desc:'오래 지속되는 비행',cd:22},
    croc:{name:'악어',icon:'🐊',diet:'meat',type:'hunt',base:[120,1.2,32,8,4.6],skill:'강력한 턱',desc:'다음 기본 공격 강화 · 강에서 이동 보너스',cd:18},
    deer:{name:'사슴',icon:'🦌',diet:'grass',type:'gather',base:[100,2.2,14,4,5.2],skill:'탐색',desc:'가까운 풀 3개 위치 탐지',cd:15},
    fox:{name:'여우',icon:'🦊',diet:'both',type:'explore',base:[95,1.8,17,3,5.2],skill:'경계',desc:'가장 가까운 동물의 종류와 방향 표시 (3초 + 1초/P)',cd:25},
    turtle:{name:'거북이',icon:'🐢',diet:'both',type:'survive',base:[130,1.8,10,18,4.6],skill:'등껍질',desc:'2.5초 + 0.5초/P 동안 이속 절반, 피해 80% 감소. 첫 피격 시 반동 4m·경직 0.8초. SPACE로 해제 가능',cd:12},
    raccoon:{name:'너구리',icon:'🦝',diet:'both',type:'gather',base:[80,1.6,11,2,5],skill:'싹쓸이',desc:'4초 + 0.5초/P 동안 채집 점수 2배 (특화와 중첩)',cd:20},
    goat:{name:'염소',icon:'🐐',diet:'grass',type:'gather',base:[110,1.8,18,6,5],skill:'박치기',desc:'4초 이내 다음 기본 공격 적중 시 추가 피해 6 + 2/P 및 1초 기절',cd:15},
    eagle:{name:'독수리',icon:'🦅',diet:'meat',type:'hunt',base:[85,1.2,25,2,5.1],skill:'비행',desc:'4초 + 0.5초/P 동안 비행 상태 전환',cd:18}
  }
};
export const biomeNames={field:'들',forest:'숲',river:'강',desert:'사막'};
export const typeNames={hunt:'사냥',survive:'생존',explore:'탐험',gather:'채집'};
// Fixed grid layout: each cell represents 10m. River overrides forest/desert.
export const cell=10;
export function biomeAt(x,y){
  const rx=240+55*Math.sin(y/95)+22*Math.sin(y/38);
  if(Math.abs(x-rx)<36)return 'river';
  if(x<225 && y<365-0.45*x)return 'forest';
  if(x>272 && y>220+(480-x)*.35)return 'desert';
  return 'field';
}
export const tiles=Array.from({length:48},(_,j)=>Array.from({length:48},(_,i)=>biomeAt(i*10+5,j*10+5)));
export function biome(x,y){return tiles[Math.max(0,Math.min(47,Math.floor(y/10)))][Math.max(0,Math.min(47,Math.floor(x/10)))];}
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const stats=(animal,p)=>C.animals[animal].base.map((v,i)=>v+C.upgrades[i]*p[i]);
export const levelFor=s=>C.levels.reduce((n,v,i)=>s>=v?i+1:n,1);
