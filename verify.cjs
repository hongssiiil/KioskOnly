const assert=require('node:assert/strict');
const {Game,C}=require('./core.js');
let passed=0;const test=(name,fn)=>{fn();console.log('PASS '+name);passed++;};
function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function fresh(random){const g=new Game(random);g.start('takeout');return g;}
function pick(g,v){g.choose(v);if(g.phase==='preview')g.update(1);}
function order(g,wrong=false){for(const v of ['coffee','americano',wrong?'HOT':'ICE',2,'beverage','chocolate','HOT',1,'confirm','credit'])pick(g,v);g.insertCard();g.update(1);pick(g,true);}
test('three endings and exact order aggregate',()=>{let g=fresh();order(g);assert.equal(g.result,'success');g=fresh();order(g,true);assert.equal(g.result,'wrong');g=fresh();g.hint();g.update(180);assert.equal(g.result,'timeout');g=fresh();for(let i=0;i<3;i++)g.collision();assert.equal(g.phase,'handover');g.update(2.5);assert.equal(g.result,'collision');});
test('navigation tiles replace option traps',()=>{const g=fresh();for(let stage=0;stage<=11;stage++){g.stage=stage;const tiles=g.board().targets;assert(tiles.every(t=>['back','exit','choice'].includes(t.type)));assert.equal(tiles.some(t=>t.type==='exit'),g.definition().options.length>=3);}});
test('clock freezes in preview/hidden, runs in hint/card',()=>{const g=new Game();g.start('takeout');g.preview();g.update(.2);assert.equal(g.elapsed,0);g.update(.15);pick(g,'coffee');assert.equal(g.elapsed,0);g.hint();g.update(C.arrival);assert.equal(g.elapsed,C.arrival);assert.equal(g.queue,1);assert.equal(g.length,6);g.hidden=true;g.update(70);assert.equal(g.elapsed,C.arrival);g.hidden=false;g.phase='card';g.update(5);assert.equal(g.elapsed,C.arrival+5);});
test('history restores selection but never queue/time; edited first item returns to review',()=>{const g=fresh();pick(g,'coffee');pick(g,'americano');pick(g,'HOT');g.hint();g.update(C.arrival);g.closeHint();g.back();assert.equal(g.stage,2);assert.equal(g.order.items[0].temp,undefined);assert.equal(g.elapsed,C.arrival);assert.equal(g.length,6);g.update(1);pick(g,'ICE');pick(g,2);pick(g,'beverage');pick(g,'chocolate');pick(g,'HOT');pick(g,1);pick(g,'edit0');for(const v of ['coffee','americano','ICE',2])pick(g,v);assert.equal(g.stage,8);assert.equal(g.order.items[1].drink,'chocolate');});
test('changing takeout at review returns to review and can be undone',()=>{const g=fresh();g.stage=8;pick(g,'mode');assert.equal(g.stage,11);pick(g,'store');assert.equal(g.stage,8);assert.equal(g.order.mode,'store');g.back();assert.equal(g.stage,11);assert.equal(g.order.mode,'takeout');});
test('hitting exit, continuing or cancelling',()=>{const g=fresh();pick(g,'coffee');const tile=g.board().targets.find(t=>t.type==='exit');g.direction=g.nextDirection='right';g.position={x:tile.x-1,y:tile.y};g.move();assert.equal(g.phase,'exitConfirm');const before=g.snapshot();g.resolveExit(false);assert.deepEqual(g.snapshot(),before);g.update(1);g.choose('exit');g.resolveExit(true);assert.equal(g.phase,'mode');assert.deepEqual(g.order.items,[{},{}]);});
test('back on first board returns to kiosk welcome',()=>{const g=fresh();g.choose('back');assert.equal(g.phase,'mode');});
test('wall and body collision preserve order and queue',()=>{const g=fresh();g.length=15;g.queue=6;g.elapsed=90;g.order.items[0]={drink:'latte'};g.direction=g.nextDirection='right';g.position={x:C.cols-1,y:5};g.body=[[C.cols-3,5],[C.cols-2,5],[C.cols-1,5]];g.move();assert.equal(g.collisions,1);assert.equal(g.length,15);assert.equal(g.order.items[0].drink,'latte');assert.equal(g.elapsed,90);g.phase='play';g.position={x:5,y:5};g.body=[[3,5],[4,5],[4,4],[5,4],[5,5]];g.direction='up';g.nextDirection='up';g.move();assert.equal(g.collisions,2);});
test('no reverse through rapid input; departing tail is safe',()=>{const g=fresh();g.steer('right');g.steer('left');assert.equal(g.nextDirection,'right');g.body=[[5,4],[4,4],[4,5],[5,5]];g.length=4;g.position={x:5,y:5};g.direction='right';g.nextDirection='up';g.move();assert.equal(g.collisions,0);});
test('maximum queue spawn is unique, in bounds, clear of choices and safe to move',()=>{for(let len=3;len<=C.maxLength;len++){const g=fresh();g.length=len;g.spawn();assert.equal(g.body.length,len);assert.equal(new Set(g.body.map(String)).size,len);for(let s=0;s<=11;s++){g.stage=s;const b=g.board();assert.equal(new Set(b.targets.map(t=>[t.x,t.y].toString())).size,b.targets.length);for(const t of b.targets)assert(!g.body.some(p=>p[0]===t.x&&p[1]===t.y));}g.stage=0;for(let i=0;i<5;i++)g.move();assert.equal(g.collisions,0);}});
test('restart clears every play state',()=>{const g=fresh();order(g);g.reset();assert.equal(g.elapsed,0);assert.equal(g.length,3);assert.equal(g.queue,0);assert.equal(g.history.length,0);assert.equal(g.result,null);assert.equal(g.phase,'title');});
// Conservative spatial BFS: other choices and current body are blocked. Paths
// found are executed through the actual direction/tick/choice engine below.
const dirs=[['up',0,-1],['right',1,0],['down',0,1],['left',-1,0]];
function path(g,target){const blocked=new Set(g.body.slice(0,-1).map(String));for(const t of g.board().targets)if(t!==target)blocked.add([t.x,t.y].toString());blocked.delete([target.x,target.y].toString());const q=[{x:g.position.x,y:g.position.y,p:[],dir:g.direction}],seen=new Set();for(let k=0;k<q.length;k++){const n=q[k];if(n.x===target.x&&n.y===target.y)return n.p;for(const [dir,dx,dy]of dirs){if({up:'down',down:'up',left:'right',right:'left'}[n.dir]===dir)continue;const x=n.x+dx,y=n.y+dy,key=x+','+y;if(x<0||x>=C.cols||y<0||y>=C.rows||blocked.has(key)||seen.has(key))continue;seen.add(key);q.push({x,y,dir,p:n.p.concat(dir)});}}throw Error('Unreachable target');}
const route=[];
test('all menu/back targets reachable at every growth length',()=>{for(let len=3;len<=C.maxLength;len++)for(let stage=0;stage<=11;stage++){const g=fresh();g.length=len;g.spawn();g.stage=stage;g.history.push(g.snapshot());for(const t of g.board().targets)assert(path(g,t).length>0);}});
test('normal route succeeds through actual movement, not direct choice calls',()=>{const g=fresh(seeded(19));const values=['coffee','americano','ICE',2,'beverage','chocolate','HOT',1,'confirm','credit',true];for(const value of values){if(g.phase==='card'){g.update(2);g.insertCard();g.update(1);}const target=g.board().targets.find(t=>t.value===value);const steps=path(g,target);route.push({stage:g.stage+1,choice:target.label,cells:steps.length,seconds:steps.length*C.tick});for(const dir of steps){g.steer(dir);g.update(C.tick);}assert(['preview','card','end'].includes(g.phase));if(g.phase==='preview')g.update(1);}assert.equal(g.result,'success');assert.equal(g.collisions,0);console.log('ROUTE '+JSON.stringify(route));console.log('ACTIVE_SECONDS '+g.elapsed.toFixed(1));});
test('every department opens its own items and all can be reached',()=>{
  for(const category of ['coffee','smoothie','beverage','tea','dessert']){
    const g=fresh();assert.equal(g.phase,'play');pick(g,category);
    const board=g.board();assert(board.targets.length>=4);
    for(const target of board.targets)assert(path(g,target).length);
    const item=board.targets[0];pick(g,item.value);
    assert.equal(g.stage,['dessert','smoothie'].includes(category)?3:2);
  }
});
test('second department, undo and review edit preserve first order',()=>{
  const g=fresh();for(const value of ['coffee','americano','ICE',2,'beverage','chocolate'])pick(g,value);
  g.back();g.update(1);g.back();g.update(1);assert.equal(g.stage,4);
  for(const value of ['beverage','chocolate','HOT',1,'edit1','dessert','cookie',2])pick(g,value);
  assert.equal(g.stage,8);assert.deepEqual(g.order.items[1],{drink:'cookie',temp:'단품',qty:2});
  assert.equal(g.order.items[0].drink,'americano');
});
test('customer reaction is friendly early, concerned mid-order and impatient late',()=>{
  const g=fresh();g.collision();assert.equal(g.customerMood(),0);assert.equal(g.queue,1);
  assert.equal(g.reaction.text,'괜찮아요. 천천히 하세요.');
  g.update(1);g.furthestStage=5;g.collision();assert.equal(g.reaction.mood,1);
  g.update(1);g.queue=7;g.collision();assert.equal(g.reaction.mood,2);
  assert.equal(g.phase,'handover');g.update(2.5);assert.equal(g.result,'collision');
});
test('scattered targets stay fixed while a new guest joins',()=>{
  const g=fresh();g.stage=1;g.length=17;g.spawn();const original=g.board();
  g.hint();g.update(60);assert.deepEqual(g.board(),original);
  assert(new Set(original.targets.filter(t=>t.type==='choice').map(t=>t.y)).size>3);
});
test('requested drinks can be ordered in either order without losing a clock',()=>{
  const g=fresh();
  for(const v of ['beverage','chocolate','HOT',1,'coffee','americano','ICE',2,'confirm','debit'])pick(g,v);
  g.insertCard();g.update(1);pick(g,false);
  assert.equal(g.patience,3);assert.equal(g.result,'success');
});
test('menu choices never spend a clock; current menu and selection follow undo',()=>{
  const g=new Game();g.start('store');
  pick(g,'coffee');assert.deepEqual(g.menuPath(),['첫째 음료','커피']);
  pick(g,'latte');assert.deepEqual(g.menuPath(),['첫째 음료','커피','카페라떼']);
  g.back();g.update(1);assert.equal(g.lastChoice,'커피');assert.deepEqual(g.menuPath(),['첫째 음료','커피']);
  for(const v of ['latte','HOT',3,'dessert','cookie',3,'confirm','debit'])pick(g,v);
  assert.deepEqual(g.menuPath(),['결제','카드 투입']);g.insertCard();g.update(1);pick(g,false);
  assert.equal(g.result,'wrong');assert.equal(g.patience,3);assert.deepEqual(g.lossTimers,[0,0,0]);
});
test('only the lost clock pulses; hidden tab freezes it and the final collision still pulses',()=>{
  const g=fresh();g.collision();assert.equal(g.patience,2);assert.deepEqual(g.lossTimers,[0,0,C.lossDuration]);
  g.hidden=true;g.update(3);assert.equal(g.lossTimers[2],C.lossDuration);
  g.hidden=false;g.update(.8);g.hint();g.update(.6);assert.equal(g.lossTimers[2],0);g.closeHint();
  g.collision();g.update(.8);g.collision();assert.equal(g.phase,'handover');assert.equal(g.lossTimers[0],C.lossDuration);
  g.update(1.3);assert.equal(g.lossTimers[0],0);g.update(1.3);assert.equal(g.result,'collision');
  g.reset();assert.deepEqual(g.lossTimers,[0,0,0]);
});
test('two quick turns follow consecutive cells and spawn clears queued turns',()=>{
  const g=fresh();g.steer('right');g.steer('up');g.steer('left');
  g.move();assert.equal(g.direction,'right');assert.deepEqual(g.position,{x:5,y:10});
  g.move();assert.equal(g.direction,'up');assert.deepEqual(g.position,{x:5,y:9});
  assert.deepEqual(g.body.at(-2),[5,10]);g.spawn();assert.equal(g.followDirection,null);
  assert.deepEqual(g.body.at(-1),[4,10]);assert.equal(g.nextDirection,'up');
});
test('arrivals accelerate growth while preserving a safe spawn throughout the three-minute wait',()=>{
  const g=fresh();g.hint();g.update(.99);assert.equal(g.queue,0);g.update(.01);
  assert.equal(g.queue,1);assert.equal(g.length,6);g.update(3);assert.equal(g.queue,2);assert.equal(g.length,9);
  g.update(175);assert.equal(g.queue,60);assert.equal(g.length,C.maxLength);g.spawn();
  assert.equal(g.body.length,C.maxLength);for(const tile of g.board().targets)assert(path(g,tile).length>0);
});
test('coffee has six reachable drinks on both orders; early and late inputs turn on the very next cell at every length',()=>{
  const g=fresh();
  for(const stage of [1,5]){
    g.stage=stage;assert.equal(g.definition().options.length,6);
    for(const target of g.board().targets)assert(path(g,target).length>0);
  }
  for(const len of [3,36,C.maxLength])for(const fraction of [0,.5,.99]){
    const snake=fresh();snake.stage=2;snake.length=len;snake.spawn();
    snake.update(C.tick*fraction);
    const before=snake.body.slice();
    snake.steer('right');assert.equal(snake.nextDirection,'right');assert.deepEqual(snake.body,before);
    snake.update(C.tick*(1-fraction));
    assert.deepEqual(snake.position,{x:5,y:10});
    assert.deepEqual(snake.body.slice(0,-1),before.slice(1));assert.equal(snake.collisions,0);
  }
});
test('menus stay put during a visit, but revisiting changes the footprint',()=>{
  const g=fresh(seeded(7));
  const footprint=()=>g.board().targets.filter(t=>t.type==='choice').map(t=>[t.x,t.y].join(',')).sort().join('|');
  const first=footprint();g.hint();g.update(4);g.closeHint();g.collision();g.update(1);
  assert.equal(footprint(),first);
  g.choose('exit');g.resolveExit(false);g.update(1);assert.equal(footprint(),first);
  pick(g,'coffee');const coffee=footprint();g.back();g.update(1);assert.notEqual(footprint(),first);
  pick(g,'coffee');assert.notEqual(footprint(),coffee);
  const beforeExit=footprint();g.choose('exit');g.resolveExit(true);g.start('takeout');pick(g,'coffee');
  assert.notEqual(footprint(),beforeExit);
});
test('every layout spreads choices across the board and leaves each reachable at maximum length',()=>{
  for(let variant=0;variant<10;variant++)for(const stage of [0,1,2,3,8]){
    const g=fresh(()=>(variant+.5)/10);g.stage=stage;g.length=C.maxLength;g.spawn();g.history.push(g.snapshot());
    const targets=g.board().targets,choices=targets.filter(t=>t.type==='choice');
    const xs=choices.map(t=>t.x),ys=choices.map(t=>t.y);
    assert(Math.max(...xs)-Math.min(...xs)>=5);assert(Math.max(...ys)-Math.min(...ys)>=6);
    for(const t of targets){assert(path(g,t).length);assert(!g.body.some(([x,y])=>x===t.x&&y===t.y));}
    for(let i=0;i<choices.length;i++)for(const q of choices.slice(i+1)){
      assert(Math.abs(q.x-choices[i].x)+Math.abs(q.y-choices[i].y)>=3);
    }
  }
});
test('square segments slide continuously along recorded corners while the head faces input immediately',()=>{
  const g=fresh();g.stage=2;g.body=[[2,4],[3,4],[3,3],[4,3]];g.position={x:4,y:3};g.length=4;
  g.direction=g.nextDirection='right';g.board=()=>({targets:[]});
  const start=g.body.slice();g.steer('up');assert.equal(g.nextDirection,'up');
  assert.deepEqual(g.segmentPosition(3,.5),[4,3]);g.move();
  for(let i=0;i<start.length;i++)assert.deepEqual(g.segmentPosition(i,0),start[i]);
  assert.deepEqual(g.segmentPosition(0,.5),[2.5,4]);assert.deepEqual(g.segmentPosition(1,.5),[3,3.5]);
  assert.deepEqual(g.segmentPosition(3,.5),[4,2.5]);g.steer('right');assert.equal(g.nextDirection,'right');
  const end=g.body.map((_,i)=>g.segmentPosition(i,1));g.move();
  for(let i=0;i<end.length;i++)assert.deepEqual(g.segmentPosition(i,0),end[i]);
  g.length=6;const tail=g.body[0];g.move();assert.deepEqual(g.segmentPosition(0,.5),tail);
});
test('every board starts below all menu tiles with a clear runway, including retries',()=>{
  for(let variant=0;variant<10;variant++){
  const g=fresh(()=>(variant+.5)/10);
  for(const len of [3,18,C.maxLength]){
    g.length=len;
    for(const reason of ['next','collision','resume']){
      g.preview(reason);
      assert.deepEqual(g.position,{x:Math.floor(C.cols/2),y:C.rows-1});
      assert.equal(g.direction,'up');assert.equal(g.nextDirection,'up');assert.deepEqual(g.body.at(-1),[g.position.x,g.position.y]);
      assert(g.board().targets.every(t=>t.y<g.position.y));
      g.update(1);
      for(let step=1;step<=6;step++){
        g.update(C.tick);assert.equal(g.phase,'play');assert.deepEqual(g.position,{x:4,y:C.rows-1-step});
      }
    }
  }
  }
});
test('held arrows and preview input never steer a new or recovered board',()=>{
  for(const entry of ['start','selection','collision','resume']){
    const g=fresh();
    if(entry!=='start'){
      g.steer('right');g.steer('down');
      if(entry==='selection')g.choose('coffee');
      if(entry==='collision')g.collision();
      if(entry==='resume'){g.choose('exit');g.resolveExit(false);}
      g.steer('left');g.steer('down');
      assert.equal(g.nextDirection,'up');assert.equal(g.followDirection,null);
      g.update(1);
    }
    const patience=g.patience;
    for(let step=1;step<=3;step++){
      g.steer('left',true);g.steer('down',true);
      assert.equal(g.nextDirection,'up');g.update(C.tick);
      assert.deepEqual(g.position,{x:4,y:C.rows-1-step});assert.equal(g.patience,patience);
    }
    g.steer('left',false);assert.equal(g.nextDirection,'left');
  }
});
console.log('TOTAL '+passed+' checks passed; minimum movement '+route.reduce((s,r)=>s+r.seconds,0).toFixed(1)+' sec');
