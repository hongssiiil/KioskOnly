/**
 * Movement/body/collision adapted from Matias Beckerle's SnakeGame v1.1.
 * Copyright Matias Beckerle. MIT License; see LICENSE.txt and vendor/.
 * Modifications: grid coordinates, queued direction, safe spawning, tail-vacating
 * collision, queue-based growth, order state machine and separate scene clocks.
 */
(function (root) {
  'use strict';
  const C = { cols:9, rows:11, tick:0.12, limit:180, arrival:3, firstArrival:1, growth:3, maxLength:57, patience:3, lossDuration:1.2 };
  const menus = {
    coffee: {americano:'아메리카노', latte:'카페라떼', vanilla:'바닐라라떼', mocha:'카페모카', cappuccino:'카푸치노', cream:'크림커피'},
    smoothie: {berry:'딸기스무디', mango:'망고스무디', yogurt:'요거트스무디'},
    beverage: {chocolate:'초코라떼', matcha:'말차라떼', milk:'딸기우유', ade:'레몬에이드'},
    tea: {earl:'얼그레이', mint:'페퍼민트', citron:'유자차'},
    dessert: {cookie:'초코쿠키', cake:'치즈케이크', scone:'버터스콘'}
  };
  const drinks = Object.assign({}, ...Object.values(menus));
  const requested = [
    {category:'coffee',drink:'americano',temp:'ICE',qty:2},
    {category:'beverage',drink:'chocolate',temp:'HOT',qty:1}
  ];
  const categories = {coffee:'커피', smoothie:'스무디', beverage:'베버리지', tea:'티', dessert:'디저트'};
  const menuOptions = menu => Object.entries(menu).map(([value,label]) => ({value,label}));
  function serving(drink) {
    if (drink in menus.dessert) return '단품';
    if (drink in menus.smoothie || ['milk','ade'].includes(drink)) return 'ICE';
    return null;
  }
  // Head to tail. Even the longest body leaves a connected route to every menu slot.
  const spawnTrail = [
    [4,10], [3,10], [2,10], [1,10], [0,10], [0,9], [0,8], [0,7],
    [0,6], [0,5], [0,4], [0,3], [0,2], [0,1], [0,0], [1,0],
    [2,0], [3,0], [4,0], [5,0], [6,0], [7,0], [8,0], [8,1],
    [8,2], [8,3], [8,4], [8,5], [8,6], [8,7], [8,8], [8,9],
    [8,10], [7,10], [6,10], [6,9], [7,9], [7,8], [7,7], [7,6],
    [6,6], [5,6], [5,5], [6,5], [7,5], [7,4], [7,3], [7,2],
    [7,1], [6,1], [5,1], [4,1], [3,1], [2,1], [1,1], [1,2],
    [1,3]
  ];
  // The first two slots span the board. Additional choices fill the gaps.
  // The last two slots are reserved for exit and back.
  const menuLayouts = [
    [[6,2], [1,8], [5,7], [4,3], [3,6], [1,5], [6,4], [6,8]],
    [[6,3], [1,9], [2,7], [6,8], [1,5], [4,2], [2,3], [5,7]],
    [[6,3], [1,9], [2,2], [6,8], [3,8], [2,6], [3,5], [1,4]],
    [[6,2], [1,9], [5,8], [3,2], [2,5], [3,7], [5,4], [2,8]],
    [[6,2], [1,8], [6,7], [2,2], [3,6], [1,5], [3,4], [4,2]],
    [[1,9], [6,3], [3,5], [4,2], [2,3], [6,7], [1,6], [5,8]],
    [[1,9], [6,2], [1,5], [4,3], [3,6], [6,8], [3,9], [2,2]],
    [[1,8], [6,2], [3,9], [5,4], [3,3], [2,6], [6,8], [2,2]],
    [[6,2], [1,9], [2,2], [2,5], [5,7], [3,8], [5,4], [3,3]],
    [[6,3], [1,9], [2,3], [6,7], [2,6], [4,2], [3,8], [5,4]]
  ];
  function layoutShape(layout,count){
    return layout.slice(0,count).map(([x,y])=>y*C.cols+x).sort((a,b)=>a-b).join(',');
  }
  const clone = x => JSON.parse(JSON.stringify(x));
  const option = (value,label) => ({value,label});
  class Game {
    constructor(random=Math.random){
      this.random=random;this.lastLayouts=new Map();this.reset();
    }
    reset(){
      this.phase='title'; this.stage=0; this.order={mode:'takeout',category:'coffee',secondCategory:'coffee',items:[{},{}]};
      this.elapsed=0; this.queue=0; this.length=3; this.collisions=0; this.patience=C.patience; this.history=[];
      this.editing=null; this.started=false; this.sceneTime=0;
      this.event=''; this.result=null; this.lastChoice=''; this.hidden=false;
      this.metrics={moves:0,choices:0,corrections:0,hintSeconds:0,cardSeconds:0};
      this.furthestStage=0;
      this.visit=null;this.reaction=null; this.lossTimers=Array(C.patience).fill(0);
      this.spawn();
    }
    spawn(){
      this.body=spawnTrail.slice(0,this.length).reverse();
      this.motionTail=null;
      const [x,y]=spawnTrail[0];this.position={x,y}; this.direction='up'; this.nextDirection='up'; this.moveTime=0;
      this.followDirection=null;
    }
    start(mode){
      this.visit=null;this.order.mode=mode; this.started=true; this.spawn(); this.phase='play';
      this.lastChoice=mode==='takeout'?'포장':'매장';
    }
    preview(reason='next'){ if(reason==='next')this.visit=null;this.spawn(); this.phase='preview'; this.sceneTime=reason==='collision'?.75:.34;this.previewReason=reason; }
    definition(){
      const a=this.order.items;
      const defs=[
        ['무엇을 주문하시겠어요?', '첫 번째 음료 · 범주', menuOptions(categories), 'category','음료 이름을 고르기 전에 종류부터 골라 보세요.'],
        ['첫 번째 음료를 골라주세요', '첫 번째 음료 · 메뉴', menuOptions(menus[this.order.category]), 'drink','같은 종류끼리 모여 있어요.'],
        ['따뜻하게, 차갑게?', (drinks[a[0].drink]||'첫 번째 음료')+' · 온도', [option('HOT','HOT'),option('ICE','ICE')], 'temp','따뜻한 잔에는 HOT이라고 써 있어요.'],
        ['몇 잔 필요하세요?', '첫 번째 음료 · 수량', [1,2,3].map(v=>option(v,v+'잔')), 'qty','숫자 있는 쪽으로 가시면 돼요.'],
        ['두 번째 음료는 어느 분류인가요?', '두 번째 · 분류', menuOptions(categories), 'category','다른 음료도 분류부터 고르세요.'],
        ['두 번째 음료를 골라주세요', '두 번째 음료 · 메뉴', menuOptions(menus[this.order.secondCategory]), 'drink','초콜릿도 음료 메뉴에 있어요.'],
        ['따뜻하게, 차갑게?', (drinks[a[1].drink]||'두 번째 음료')+' · 온도', [option('HOT','HOT'),option('ICE','ICE')], 'temp','차가운 잔은 ICE래요.'],
        ['몇 잔 필요하세요?', '두 번째 음료 · 수량', [1,2,3].map(v=>option(v,v+'잔')), 'qty','필요한 만큼 고르시면 돼요.'],
        ['주문이 맞는지 확인해주세요', '주문 내역 확인', [option('confirm','결제하기'),option('edit0','첫 음료 수정'),option('edit1','둘째 음료 수정'),option('mode','포장 변경')], 'review','내역을 먼저 보시면 돼요.'],
        ['어떤 카드로 결제하세요?', '결제수단', [option('credit','신용카드'),option('debit','체크카드')], 'payment','카드 종류를 고르시면 돼요.'],
        ['영수증이 필요하세요?', '마지막 선택', [option(true,'받기'),option(false,'안 받기')], 'receipt','필요 없으시면 안 받으셔도 돼요.'],
        ['어디에서 드시나요?', '이용 방법 수정', [option('takeout','포장'),option('store','매장')], 'mode','가져가시면 포장이죠.']
      ];
      const d=defs[this.stage]; return {title:d[0],subtitle:d[1],options:d[2],kind:d[3],hint:d[4]};
    }
    board(){
      const d=this.definition();
      const count=d.options.length;
      const menu=d.kind+'/'+d.options.map(o=>o.value).join('|');
      const showBack=count>=3 || this.history.length>0;
      const key=this.stage+'/'+menu+'/'+showBack;
      if(this.visit?.key===key)return this.visit.board;
      const previous=this.lastLayouts.get(menu);
      const available=menuLayouts.filter(layout=>layoutShape(layout,count)!==previous);
      const layout=available[Math.floor(this.random()*available.length)];
      this.lastLayouts.set(menu,layoutShape(layout,count));
      const spots=layout.slice(0,count);
      for(let i=count-1;i>0;i--){
        const j=Math.floor(this.random()*(i+1));
        [spots[i],spots[j]]=[spots[j],spots[i]];
      }
      const targets=d.options.map((o,i)=>({...o,x:spots[i][0],y:spots[i][1],type:'choice'}));
      if(count>=3)targets.push({value:'exit',label:'나가기',x:layout[6][0],y:layout[6][1],type:'exit'});
      if(showBack)targets.push({value:'back',label:'뒤로',x:layout[7][0],y:layout[7][1],type:'back'});
      this.visit={key,board:{targets}};
      return this.visit.board;
    }
    segmentPosition(index,progress){
      const here=this.body[index];
      if(!this.motionTail)return here;
      const from=index===0?this.motionTail:this.body[index-1];
      return [from[0]+(here[0]-from[0])*progress,from[1]+(here[1]-from[1])*progress];
    }
    steer(direction, isRepeat=false){
      const opposite={left:'right',right:'left',up:'down',down:'up'};
      if(this.phase!=='play' || isRepeat || this.followDirection)return;
      const queued=this.nextDirection;
      if(direction===queued || direction===opposite[queued])return;
      if(queued!==this.direction)this.followDirection=direction;
      else this.nextDirection=direction;
    }
    snapshot(){return clone({order:this.order,stage:this.stage,editing:this.editing,lastChoice:this.lastChoice});}
    back(){
      if(!this.history.length){this.phase='mode';return;}
      const previous=this.history.pop(); Object.assign(this,previous);
      this.metrics.corrections++; this.event='수정 중 · 기다리는 시간은 돌아가지 않습니다.'; this.preview();
    }
    resolveExit(cancel){
      if(this.phase!=='exitConfirm') return;
      if(cancel){this.reset();this.phase='mode';}else this.preview('resume');
    }
    menuPath(){
      if(this.phase==='card')return ['결제','카드 투입'];
      if(this.stage>=8)return [['주문 확인'],['결제','결제수단'],['결제','영수증'],['주문 수정','이용 방법']][this.stage-8];
      const slot=this.stage<4?0:1,step=this.stage%4;
      const path=[slot?'둘째 음료':'첫째 음료'];
      if(!step)return [...path,'전체 메뉴'];
      path.push(categories[slot?this.order.secondCategory:this.order.category]);
      if(step>=2)path.push(drinks[this.order.items[slot].drink]);
      return path;
    }
    choose(value){
      if(this.phase!=='play')return;
      if(value==='back'){this.back();return;}
      if(value==='exit'){this.phase='exitConfirm';return;}
      const d=this.definition(); this.history.push(this.snapshot()); this.metrics.choices++;
      const selected=d.options.find(o=>o.value===value); if(!selected)throw Error('Invalid choice');
      this.lastChoice=selected.label;
      let next=this.stage+1;
      switch(this.stage){
        case 0:this.order.category=value;this.order.items[0]={};break;
        case 1:this.order.items[0]={drink:value};if(serving(value)){this.order.items[0].temp=serving(value);next=3;}break;
        case 2:this.order.items[0].temp=value;break;
        case 3:this.order.items[0].qty=value;if(this.editing===0){next=8;this.editing=null;}break;
        case 4:this.order.secondCategory=value;this.order.items[1]={};break;
        case 5:this.order.items[1]={drink:value};if(serving(value)){this.order.items[1].temp=serving(value);next=7;}break;
        case 6:this.order.items[1].temp=value;break;
        case 7:this.order.items[1].qty=value;this.editing=null;break;
        case 8:
          if(value==='edit0'){next=0;this.editing=0;this.metrics.corrections++;}
          else if(value==='edit1'){next=4;this.editing=1;this.metrics.corrections++;}
          else if(value==='mode')next=11;
          else next=9;
          break;
        case 9:this.order.payment=value;next='card';break;
        case 10:this.order.receipt=value;next='end';break;
        case 11:this.order.mode=value;next=8;break;
      }
      this.event='select';
      if(next==='end')this.finish();
      else if(next==='card')this.phase='card';
      else {this.stage=next;this.furthestStage=Math.max(this.furthestStage,next===11?8:next);this.preview();}
    }
    insertCard(){if(this.phase==='card'){this.stage=10;this.event='card';this.preview();}}
    hint(){if(this.phase==='play'){this.phase='hint';this.event='hint';}}
    closeHint(){if(this.phase==='hint'){this.phase='play';}}
    isCorrect(){
      const items=this.order.items;
      return this.order.mode==='takeout' && items.length===2 &&
        requested.every(want=>items.some(i=>i.drink===want.drink && i.temp===want.temp && i.qty===want.qty));
    }
    finish(reason){this.result=reason|| (this.isCorrect()?'success':'wrong');this.phase='end';this.event='end';}
    customerMood(){
      if(this.queue>=6 || this.furthestStage>=8 || this.patience===0) return 2;
      if(this.queue>=3 || this.furthestStage>=4 || this.patience<=1) return 1;
      return 0;
    }
    customerWords(onCollision=false){
      const lines=onCollision ? [
        ['괜찮아요. 천천히 하세요.','처음엔 헷갈려요. 기다릴게요.'],
        ['저기… 주문 중이신 거죠?','아직 고르고 계세요?'],
        ['또 처음부터예요? 뒤에 사람들 기다려요.','죄송한데 조금만 서둘러 주세요.']
      ] : [
        ['천천히 고르세요. 저희는 괜찮아요.','편하게 하세요. 여기서 기다릴게요.'],
        ['아직 주문 중이세요?','저… 얼마나 더 걸릴까요?'],
        ['줄이 여기까지 길어졌어요.','저희도 주문해야 하는데요.']
      ];
      return lines[this.customerMood()][(onCollision?this.collisions-1:this.queue-1)%2];
    }
    collision(){
      this.collisions++;
      this.patience=Math.max(0,this.patience-1);
      this.lossTimers[this.patience]=C.lossDuration;
      this.event='collision';
      if(!this.queue){this.queue=1;this.length=3+C.growth;}
      if(!this.patience){this.phase='handover';this.sceneTime=2.5;}
      this.reaction={text:this.customerWords(true),mood:this.customerMood(),until:this.elapsed+2.5};
      if(this.phase!=='handover')this.preview('collision');
    }
    move(){
      // Adapted from original Snake.move's direction switch and draw's push/shift.
      this.direction=this.nextDirection;
      this.nextDirection=this.followDirection||this.direction;
      this.followDirection=null;
      const p={...this.position};
      switch(this.direction){case 'left':p.x--;break;case 'up':p.y--;break;case 'right':p.x++;break;case 'down':p.y++;break;}
      if(p.x<0||p.x>=C.cols||p.y<0||p.y>=C.rows){this.collision();return;}
      const occupied=this.body.length>=this.length?this.body.slice(1):this.body;
      if(occupied.some(v=>v[0]===p.x&&v[1]===p.y)){this.collision();return;}
      this.motionTail=this.body[0];
      this.position=p;this.body.push([p.x,p.y]);if(this.body.length>this.length)this.body.shift();this.metrics.moves++;
      const hit=this.board().targets.find(o=>o.x===p.x&&o.y===p.y);
      if(hit)this.choose(hit.value);
    }
    update(dt){
      if(this.hidden)return;
      for(let i=this.patience;i<C.patience;i++)this.lossTimers[i]=Math.max(0,this.lossTimers[i]-dt);
      if(['play','hint','card','exitConfirm'].includes(this.phase)){
        this.elapsed=Math.min(C.limit,this.elapsed+dt);
        if(this.phase==='hint')this.metrics.hintSeconds+=dt;
        if(this.phase==='card')this.metrics.cardSeconds+=dt;
        const count=Math.max(0,1+Math.floor((this.elapsed-C.firstArrival+1e-8)/C.arrival));
        if(count>this.queue){this.queue=count;this.length=Math.min(C.maxLength,3+C.growth*count);this.event='arrival';}
        if(this.elapsed>=C.limit){this.finish('timeout');return;}
      }
      if(this.phase==='handover'){
        this.sceneTime-=dt;
        if(this.sceneTime<=0)this.finish('collision');
      } else if(this.phase==='preview'){
        this.sceneTime-=dt;
        if(this.sceneTime<=0){this.phase='play';this.moveTime=0;}
      } else if(this.phase==='play'){
        this.moveTime+=dt;
        while(this.moveTime+1e-8>=C.tick&&this.phase==='play'){this.moveTime-=C.tick;this.move();}
      }
    }
  }
  const api={Game,C,drinks}; if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.KioskCore=api;
})(typeof window!=='undefined'?window:globalThis);
