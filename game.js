'use strict';
(() => {
  const {Game, C, drinks} = KioskCore;
  const game = new Game();
  const world = document.querySelector('#world');
  const scenery = document.querySelector('#scenery');
  const app = document.querySelector('#app');
  const request = [
    '할아버지!',
    '엄마가 <span class="sms-item"><strong>아이스 아메리카노&nbsp;2잔</strong>이랑</span> 내 <span class="sms-item"><strong>따뜻한 초코라떼&nbsp;1잔</strong></span> 사오래!',
    '포장해서 가져와 줘!'
  ];
  const dialogue = [
    ['할아버지','저기….'],
    ['직원','네, 손님. 주문은 옆에 있는 키오스크 이용해주세요.'],
    ['할아버지','……']
  ];
  let line = 0, opening = 0, popup = '', muted = false, context;
  let cafeTime=0, lastKitchenFrame=-1;
  let crowdTime=0, lastCount=0, joinedAt=-10;
  function crowdState(){
    return {time:crowdTime, mood:game.customerMood(), gaze:!!game.reaction && game.elapsed<game.reaction.until,
      sigh:game.lossTimers[game.patience]>0?1-game.lossTimers[game.patience]/C.lossDuration:-1, arrivalAge:crowdTime-joinedAt};
  }
  let nextSpeech = 0, spokenReaction = null, previousLine = '';
  const crowdLines = [
    ['라떼 마실까?', '메뉴 먼저 봐 두자.', '천천히 하세요.', '여기 커피 맛있대요.'],
    ['우리 차례는 언제지?', '줄이 또 늘었네.', '주문 중이신 거죠?', '시간이 좀 걸리네.'],
    ['조금만 서둘러 주세요.', '아직도 기다려야 해?', '줄이 여기까지 왔어요.', '벌써 몇 분째야?']
  ];
  let lastView = '', lastFrame = 0, lastBoard = '';
  const byId = id => document.getElementById(id);
  function tone(frequency,duration=.09,delay=0,type='square') {
    if (muted) return;
    try {
      context ||= new AudioContext();
      if(context.state==='suspended') context.resume().catch(()=>{});
      const at=context.currentTime+delay;
      const osc=context.createOscillator(), gain=context.createGain();
      osc.type=type;osc.frequency.value=frequency;gain.gain.setValueAtTime(.035,at);
      gain.gain.exponentialRampToValueAtTime(.001,at+duration);
      osc.connect(gain);gain.connect(context.destination);osc.start(at);osc.stop(at+duration);
    } catch { /* Audio is optional. */ }
  }
  function sighSound(){
    if(muted||!context)return;
    const seconds=.44,buffer=context.createBuffer(1,Math.ceil(context.sampleRate*seconds),context.sampleRate);
    const samples=buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    const breath=context.createBufferSource(),filter=context.createBiquadFilter(),volume=context.createGain();
    breath.buffer=buffer;filter.type='bandpass';filter.Q.value=.8;
    const at=context.currentTime;filter.frequency.setValueAtTime(1200,at);filter.frequency.exponentialRampToValueAtTime(420,at+seconds);
    volume.gain.setValueAtTime(.001,at);volume.gain.linearRampToValueAtTime(.12,at+.08);volume.gain.exponentialRampToValueAtTime(.001,at+seconds);
    breath.connect(filter);filter.connect(volume);volume.connect(context.destination);breath.start(at);
  }
  function chime(){tone(880,.16,0,'sine');tone(1318,.35,.12,'sine');}
  function setPhase(p){game.phase=p;render();}
  function cafe(){
    scenery.width=360;scenery.height=220;
    PixelArt.scene(scenery,world.classList.contains('kiosk-mode')?'terminal':'cafe',game.queue,cafeTime,crowdState());
  }
  function talk(who,words,button=true,extra=''){
    const tag=button?'button':'div';
    return '<'+tag+' class="talk pixel-dialog" '+(button?'data-act="next" aria-label="대화 계속"':'')+'><canvas class="face" width="20" height="20" aria-hidden="true"></canvas><strong>'+who+'</strong><p>'+words+'</p>'+extra+(button?'<span class="next">▼</span>':'')+'</'+tag+'>';
  }
  function handset(action,label){
    return '<section class="phone" aria-label="손자의 문자"><div class="phone-screen">'
      +'<div class="phone-status"><small>14:17</small><i class="signal" aria-hidden="true"></i><i class="battery" aria-hidden="true"></i></div>'
      +'<div class="phone-head"><canvas class="grandson" width="16" height="16" aria-hidden="true"></canvas><b>손자</b></div>'
      +'<div class="message-thread"><div class="bubble">'+request.map(line=>'<p>'+line+'</p>').join('')+'</div></div>'
      +'<button class="pixel-button" data-act="'+action+'">'+label+'</button></div></section>';
  }
  function paintGrandson(canvas){
    const c=canvas.getContext('2d');
    const colors={'.':'#b9cfa2',h:'#403636',l:'#72513c',s:'#efbf94',e:'#463c39',j:'#567e6b',w:'#ffe6b4'};
    const rows=['................','.....hhhhhh.....','...hhlllllhhh...','...hlllhhhhhhh..',
      '..hhhhhhshhshh..','..hhssssssssh...','...hssssssssh...','...ssessessss...',
      '...ssessessss...','....ssssssss....','.....ssesss.....','......ssss......',
      '....jjwsswjj....','...jjjjwwjjjj...','..jjjjjjjjjjjj..','..jjjjjjjjjjjj..'];
    rows.forEach((row,y)=>[...row].forEach((p,x)=>{c.fillStyle=colors[p];c.fillRect(x,y,1,1);}));
  }
  function clockClass(i){
    if(i<game.patience)return 'full';
    const remaining=game.lossTimers[i];
    if(remaining<=0)return 'spent';
    return Math.floor((C.lossDuration-remaining)*5)%2?'fading':'flashing';
  }
  function selectionStrip(){
    const clocks=Array.from({length:C.patience},(_,i)=>'<svg class="patience-clock '+clockClass(i)+'" viewBox="0 0 16 16" aria-hidden="true"><path class="rim" d="M5 1h6v1h2v2h2v8h-2v2h-2v1H5v-1H3v-2H1V4h2V2h2z"/><path class="dial" d="M5 3h6v1h2v8h-2v1H5v-1H3V4h2z"/><path class="hands" d="M7 4h2v4h3v2H7z"/></svg>').join('');
    const trail=game.menuPath().map((part,i,parts)=>i===parts.length-1?'<strong>'+part+'</strong>':part).join(' <i aria-hidden="true">›</i> ');
    return '<div class="order-strip"><nav class="menu-trail" aria-label="현재 메뉴"><b>현재 메뉴</b><div>'+trail+'</div></nav><div class="order-status"><span id="hud"></span><span class="patience" role="img" aria-label="손님 인내심 '+game.patience+'칸 남음"><b>손님 인내심</b>'+clocks+'</span></div><div class="selection" role="status"><b>방금 선택</b> '+game.lastChoice+'</div><div class="current-order"><b>담은 주문</b> '+orderText()+'</div>'+packingShelf()+'</div>';
  }
  function cabinet(inner,extra=''){
    const thought='<aside class="thought" aria-label="기억할 주문"><b>손자 부탁</b><div><i class="cup-icon iced" aria-hidden="true"></i><span>아이스<br><strong>아메리카노</strong></span><em>2잔</em></div><div><i class="cup-icon hot" aria-hidden="true"></i><span>따뜻한<br><strong>초코라떼</strong></span><em>1잔</em></div><small>포장해 가야지…</small></aside>';
    return thought+'<button class="worker-hit" data-act="help" aria-label="카운터의 알바생에게 물어보기" hidden></button><aside class="staff-speech" id="staff-speech" hidden><b>알바생</b><span></span><button class="pixel-button" data-act="resume">계속 주문하기</button></aside><section class="cabinet '+extra+'"><div class="shell"><div class="kiosk-head"><b>틈 커피</b><small>주문 전용</small></div>'+(game.started&&game.phase!=='mode'?selectionStrip():'')+inner+'</div><div class="slot"></div><div class="crowd-voices"></div></section>';
  }
  function artAd(){
    const c=byId('ad').getContext('2d');
    const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
    rect(9,62,67,3,'#b08b62');rect(16,57,54,4,'#845a43');rect(11,55,65,3,'#edd9ac');
    rect(62,31,12,4,'#754b39');rect(70,34,6,13,'#754b39');rect(62,45,12,4,'#754b39');
    rect(19,28,45,22,'#664739');rect(22,48,39,6,'#664739');rect(25,53,32,3,'#664739');
    rect(22,30,39,16,'#f6dfb2');rect(25,46,33,5,'#d4b38d');rect(20,27,43,3,'#f9e6c3');rect(25,26,33,3,'#704a37');
    [[31,19],[33,16],[32,13],[44,19],[46,16],[44,12],[45,9]].forEach(([x,y])=>rect(x,y,2,3,'#fff1ce'));
  }
  function menuHome(){
    return cabinet('<div class="ad"><div><small>TEUM COFFEE</small><strong>오늘의 커피<br>아메리카노</strong></div><canvas id="ad" width="86" height="74"></canvas></div><div class="mode-buttons"><button data-act="takeout">포장하기</button><button data-act="store">먹고 가기</button></div>','welcome');
  }
  let packedSlot=-1, packedAt=0;
  function packingShelf(){
    const cups=[];
    game.order.items.forEach((item,slot)=>{
      for(let i=0;i<(item.qty||0);i++){
        const delay=packedAt+i*180-performance.now();
        const arriving=slot===packedSlot && delay>-280;
        cups.push('<i aria-hidden="true" class="packed-cup '+(item.temp==='ICE'?'iced':'hot')+
          (arriving?' landing':'')+'" style="animation-delay:'+delay+'ms"></i>');
      }
    });
    return '<div class="packing-shelf" aria-label="포장대 '+cups.length+'잔"><b>포장대</b>'+cups.join('')+'</div>';
  }
  function orderText(){
    const entries=game.order.items.filter(i=>i.drink).map(i=>[drinks[i.drink],i.temp,i.qty&&'×'+i.qty].filter(Boolean).join(' '));
    return [game.order.mode==='takeout'?'포장':'매장', ...entries].join('　·　');
  }
  function terminal(){
    return cabinet('<div class="toolbar"><span><small class="round-label">'+game.definition().subtitle+'</small>'+game.definition().title+'</span></div><div class="board"><canvas id="board" width="540" height="660" aria-label="방향키로 메뉴 칸을 선택하는 주문판"></canvas><div id="cover"></div></div><div class="actions"><button data-act="help" aria-label="알바생에게 물어보기"><span class="help-full">알바생에게 물어보기</span><span class="help-short">도움</span></button><button data-act="message">문자</button><button data-act="sound">'+(muted?'소리 끔':'소리 켬')+'</button><span>방향키 ↑ ↓ ← →</span></div>');
  }
  function drawBoard(){
    const canvas=byId('board');
    if (!canvas) return;
    const progress=Math.max(0,Math.min(1,game.moveTime/game.stepInterval));
    const key=JSON.stringify([game.body,game.nextDirection,progress,game.stage,game.phase,canvas.clientWidth]);
    if(key===lastBoard)return;
    lastBoard=key;
    const c=canvas.getContext('2d'), size=30;
    const width=C.cols*size, height=C.rows*size;
    c.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    c.fillStyle='#214738';c.fillRect(0,0,width,height);
    c.fillStyle='#365745';
    for(let x=0;x<C.cols;x++)for(let y=0;y<C.rows;y++)c.fillRect(x*size+14,y*size+14,2,2);
    const {targets}=game.board();
    for(const t of targets){
      const x=t.x*size+15,y=t.y*size+15, control=t.type==='exit'||t.type==='back';
      c.fillStyle=control?'#efb17d':'#d0e6a2';
      c.fillRect(x-14,y-13,28,27);c.fillStyle='#33513e';
      c.save();c.translate(x,y-6);c.scale(.8,.8);c.translate(-x,-y);
      if(control){
        c.fillRect(x-7,y-1,14,3);
        const side=t.type==='exit'?1:-1;
        for(let j=0;j<5;j++)c.fillRect(x+side*(6-j),y-j,2,2*j+1);
      } else{
        const symbol = t.type==='back'?'↶':game.definition().kind==='qty'?String(t.value):game.definition().kind==='temp'?(t.value==='HOT'?'♨':'❄'):null;
        if(symbol){c.font='bold 15px monospace';c.textAlign='center';c.fillText(symbol,x,y+6);}
        else{c.fillRect(x-7,y-5,12,10);c.fillRect(x+5,y-4,4,2);c.fillRect(x+7,y-3,2,5);c.fillRect(x+5,y+2,3,2);c.fillRect(x-8,y+7,17,2);}
      }
      c.restore();
      const label=t.label;
      c.font=''+Math.max(12,12*width/canvas.clientWidth)+'px Galmuri, monospace';
      const labelWidth=Math.min(86,c.measureText(label).width+9);
      const labelY=y+1;
      const cx=Math.max(labelWidth/2+1,Math.min(C.cols*size-1-labelWidth/2,x));
      c.fillStyle=control?'#61412e':'#17372c';c.fillRect(cx-labelWidth/2,labelY,labelWidth,14);
      c.textAlign='center';c.fillStyle=control?'#ffca8c':'#f2edcb';c.fillText(label,cx,labelY+12,labelWidth-5);
    }
    drawSnake(c,size,progress);
  }
  function drawSnake(c,size,progress){
    game.body.forEach((_,i)=>{
      const [x,y]=game.segmentPosition(i,progress);
      const sx=Math.round(x*size),sy=Math.round(y*size);
      const head=i===game.body.length-1;
      c.fillStyle='#294733';c.fillRect(sx,sy,size,size);
      c.fillStyle=head?'#ffdf99':i%2?'#a9d881':'#88be70';c.fillRect(sx+1,sy+1,size-2,size-2);
      c.fillStyle=head?'#fff1c7':'#c2e398';c.fillRect(sx+2,sy+2,25,4);
      c.fillStyle=head?'#c18c55':'#5a9159';c.fillRect(sx+2,sy+25,26,4);
      if(head){
        c.save();c.translate(sx+15,sy+15);
        c.rotate({right:0,down:Math.PI/2,left:Math.PI,up:-Math.PI/2}[game.nextDirection]);
        for(const eye of [-10,4]){
          c.fillStyle='#fff9e3';c.fillRect(1,eye,10,7);
          c.fillStyle='#293f36';c.fillRect(6,eye+1,4,5);
        }
        c.fillStyle='#ec9c7e';c.fillRect(-5,-10,4,3);c.fillRect(-5,7,4,3);c.restore();
      }
    });
  }
  function drawFace(canvas,worker){
    if(!canvas)return;
    const c=canvas.getContext('2d');
    const palette={'.':worker?'#a9c8a6':'#dec69c',h:worker?'#354e40':'#c2c2ad',s:'#eabe97',d:'#513f37',l:'#fff0bc',j:worker?'#36624e':'#77898a'};
    const rows=[
      '....................','.......hhhhhh.......','.....hhhhhhhhh......',
      '....hhhhhhhhhhh.....',worker?'...jjjjjjjjjjjjj....':'...hhhhssshhhhhh....',
      '....hhssssssshh.....','....hsssssssssh.....',
      worker?'....ssdsssssdss.....':'...sdddddssddddds...',
      worker?'....ssdsssssdss.....':'...sdlsdddsdlsdds...',
      '....ssssssdssss.....','.....sssssssss......','.....sssddssss......',
      '......sssssss.......','.......sssss........','.....jjsssssjj......',
      '...jjjjjsssjjjjj....','..jjjjjjjsjjjjjjj...','.jjjjjjjjjjjjjjjjj..',
      '.jjjjjjjjjjjjjjjjj..','jjjjjjjjjjjjjjjjjjj.'
    ];
    rows.forEach((row,y)=>[...row].forEach((p,x)=>{c.fillStyle=palette[p];c.fillRect(x,y,1,1);}));
  }
  function kitchen(dt){
    if(!world.classList.contains('kiosk-mode')||document.hidden)return;
    if(!(game.phase==='hint'&&popup==='help')) cafeTime+=dt;
    crowdTime+=dt;
    if(game.queue!==lastCount){joinedAt=game.queue>lastCount?crowdTime:-10;lastCount=game.queue;}
    const frame=Math.floor(crowdTime*12);
    if(lastKitchenFrame===frame && game.phase!=='hint')return;
    lastKitchenFrame=frame;
    PixelArt.scene(scenery,'terminal',game.queue,cafeTime,crowdState());
    const worker=document.querySelector('.worker-hit');
    const help=byId('staff-speech');
    if(worker){
      worker.hidden=game.phase!=='play';
      const left=PixelArt.workerX(cafeTime)/360*100;
      worker.style.left=left+'%';
      if(help&&!help.hidden)help.style.left=Math.max(1,left-5)+'%';
    }
    const voices=app.querySelector('.crowd-voices');
    if(!voices || !game.queue){nextSpeech=crowdTime+0.5;return;}
    for(const bubble of [...voices.children]){
      if(crowdTime>=Number(bubble.dataset.until))bubble.remove();
    }
    const reaction=game.reaction;
    const hit=reaction && reaction!==spokenReaction && game.elapsed<reaction.until;
    if(!hit && crowdTime<nextSpeech)return;
    const pressure=Math.min(1,game.elapsed/100 + game.furthestStage/15);
    nextSpeech=crowdTime+(3.8-2.7*pressure)*(0.85+Math.random()*0.3);
    const mood=hit?reaction.mood:Math.random()<pressure?2:Math.random()<pressure+0.2?1:0;
    const lines=crowdLines[mood].filter(line=>line!==previousLine);
    const words=hit?reaction.text:lines[Math.floor(Math.random()*lines.length)];
    if(hit)spokenReaction=reaction;
    previousLine=words;
    const occupied=new Set([...voices.children].map(b=>Number(b.dataset.spot)));
    const open=[0,1,2,3,4,5].filter(spot=>!occupied.has(spot));
    if(!open.length)return;
    const spot=open[Math.floor(Math.random()*open.length)];
    const bubble=document.createElement('aside');
    bubble.className='overheard';
    bubble.dataset.spot=String(spot);
    bubble.dataset.side=spot<3?'left':'right';
    bubble.dataset.mood=String(mood);
    bubble.dataset.until=String(crowdTime+2.7+Math.random()*0.6);
    bubble.style.bottom=(12+(spot%3)*26+Math.random()*7)+'%';
    bubble.style.setProperty('--voice-gap',(5+Math.random()*10)+'px');
    bubble.textContent='“'+words+'”';
    voices.append(bubble);
  }
  function clock(){const t=Math.ceil(C.limit-game.elapsed);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');}
  function ending(){
    const ok=game.result==='success', wrong=game.result==='wrong';
    const kind=ok?'success':wrong?'wrong':'handover';
    const title=ok?'세 잔을 내 손으로':wrong?'봉투 안에 든 건…':'내 차례였는데';
    const detail=ok?'포장 봉투 속엔 차가운 두 잔과 따뜻한 한 잔.':
      wrong?orderText():(game.result==='timeout'?'3분이 지났다.':'손님 인내심 시계가 모두 비었다.')+' 뒤 손님이 손을 뻗어 주문을 마친다.';
    const voice=ok?'손자　“할아버지! 내 거 아직 따뜻해!”':wrong?'할아버지　“잠깐, 문자에는 뭐라고 했더라.”':'뒤 손님　“제가 할게요. 잠깐만 비켜 주세요.”';
    const caption=ok?'포장 완료':wrong?'오주문 영수증':'대신 주문';
    return '<section class="finale '+kind+'"><canvas id="final-scene" width="160" height="60" aria-hidden="true"></canvas><article><small>'+caption+'</small><h2>'+title+'</h2><p>'+detail+'</p>'+(wrong?'<p class="wanted">손자 부탁　포장 · 아이스 아메리카노 2잔 · 따뜻한 초코라떼 1잔</p>':'')+'<blockquote>'+voice+'</blockquote>'+(ok||wrong?'<p class="final-choice">영수증 · '+game.lastChoice+'</p>':'')+'<button class="pixel-button" data-act="restart">다시 시작</button></article></section>';
  }
  function render(){
    const p=game.phase;
    const board=['play','preview','hint','exitConfirm','handover'].includes(p);
    const key=[p,line,game.stage,popup,muted,game.history.length].join('/');
    if(key!==lastView){
      world.scrollTop=0;
      lastView=key;lastBoard='';
      world.className=p==='title'?'street':p==='opening'?'opening':p==='phone'?'phone-mode':board||['mode','card'].includes(p)?'kiosk-mode':'inside';
      if(p==='title'||p==='opening')Street.paint(scenery,0);
      else cafe();
      if(p==='title')app.innerHTML='<div class="title-screen"><div class="title-heading"><h1>키오스크<br>이용해주세요</h1></div><button class="start" data-act="start">START</button></div><small class="title-credit">2025-11043 홍채영</small>';
      else if(p==='opening')app.replaceChildren();
      else if(p==='intro'){app.innerHTML=talk(...dialogue[line]);drawFace(app.querySelector('.face'),line===1);}
      else if(p==='ring')app.innerHTML='<div class="notification"><div class="sms-alert"><i class="mail-icon" aria-hidden="true"></i><div><b>띠링!</b><strong>문자가 왔어요</strong></div></div><button class="pixel-button" data-act="open-phone">핸드폰 확인하기</button></div>';
      else if(p==='phone'){app.innerHTML=handset('approach','키오스크 앞으로 가기');paintGrandson(app.querySelector('.grandson'));}
      else if(p==='mode'){
        app.innerHTML=menuHome();artAd();
        if(popup==='order-note'){
          app.insertAdjacentHTML('beforeend','<dialog class="order-note" aria-labelledby="note-title"><h2 id="note-title">손자 부탁</h2><p>아이스 아메리카노 2잔<br>핫 초코라떼 1잔</p><button class="pixel-button" data-act="dismiss-note">확인</button></dialog>');
          const note=app.querySelector('.order-note');
          note.addEventListener('cancel',event=>{event.preventDefault();note.querySelector('button').click();});
          note.showModal();
        }
      }
      else if(board){
        app.innerHTML=terminal();
        const cover=byId('cover');
        if(p==='hint'&&popup==='message'){app.insertAdjacentHTML('beforeend','<div class="phone-overlay">'+handset('resume','주문으로 돌아가기')+'</div>');paintGrandson(app.querySelector('.grandson'));}
        else if(p==='hint'){
          const bubble=byId('staff-speech');bubble.hidden=false;
          bubble.querySelector('span').textContent=game.definition().hint;
          bubble.style.left=Math.max(1,PixelArt.workerX(cafeTime)/360*100-5)+'%';
        }
        else if(p==='exitConfirm'){
          cover.className='screen-note';
          cover.innerHTML='<b>주문을 취소하고 나갈까요?</b><button class="pixel-button" data-act="stay">계속 주문하기</button><button class="pixel-button" data-act="leave">주문 취소하고 나가기</button>';
        }
        else if(p==='preview' && game.previewReason!=='collision'){cover.className='screen-note';cover.textContent=game.definition().title;}
      }
      else if(p==='card')app.innerHTML=cabinet('<div class="card-area"><h2>카드를 넣어주세요</h2><button class="payment-card" data-act="card">▥　카드 투입</button></div>','welcome');
      else if(p==='end'){
        app.innerHTML=ending();PixelArt.finale(byId('final-scene'),game.result);
        const notes=game.result==='success'?[523,659,784,1047]:game.result==='wrong'?[523,554,440]:[294,247,196];
        notes.forEach((n,i)=>tone(n,.18,i*.14,'triangle'));
      }
    }
    if(board)drawBoard();
    if(board||p==='card'){
      const status=clock()+'　대기 '+game.queue+'명';
      app.querySelectorAll('.patience-clock').forEach((icon,i)=>{
        const name='patience-clock '+clockClass(i);
        if(icon.getAttribute('class')!==name)icon.setAttribute('class',name);
      });
      const hud=byId('hud');if(hud.textContent!==status)hud.textContent=status;
    }
  }
  app.addEventListener('click',event=>{
    const action=event.target.closest('button')?.dataset.act;
    if(!action)return;
    switch(action){
      case 'start':opening=0;tone(523,.28,0,'sine');tone(784,.36,.1,'sine');setPhase('opening');break;
      case 'next':if(line<2){line++;tone(280,.035);render();}else{chime();setPhase('ring');}break;
      case 'open-phone':setPhase('phone');break;
      case 'approach':popup='order-note';setPhase('mode');break;
      case 'dismiss-note':popup='';render();app.querySelector('[data-act=takeout]').focus();break;
      case 'takeout':case 'store':game.start(action);tone(720);render();break;
      case 'message':case 'help':if(game.phase==='play'){popup=action;game.hint();render();}break;
      case 'resume':popup='';game.closeHint();render();break;
      case 'stay':case 'leave':game.resolveExit(action==='leave');popup='';render();break;
      case 'sound':muted=!muted;if(!muted)tone(660);render();break;
      case 'card':game.insertCard();tone(800);render();break;
      case 'restart':game.reset();line=0;popup='';render();break;
    }
  });
  const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
  document.addEventListener('keydown',e=>{if(keys[e.key]&&['preview','play'].includes(game.phase)){e.preventDefault();game.steer(keys[e.key],e.repeat);drawBoard();}
    if((e.key==='Enter'||e.key===' ')&&!e.repeat&&['title','intro','ring'].includes(game.phase)&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();app.querySelector('button')?.click();}});
  document.addEventListener('visibilitychange',()=>{game.hidden=document.hidden;lastFrame=performance.now();});
  function frame(now){
    const dt=lastFrame?Math.min((now-lastFrame)/1000,.1):0;lastFrame=now;
    if(game.phase==='opening'&&!document.hidden){opening+=dt;Street.paint(scenery,Math.min(1,opening/.75));if(opening>=.95)setPhase('intro');}
    else game.update(dt);
    if(game.event==='packed'){
      packedSlot=game.history.at(-1).stage===3?0:1;
      packedAt=performance.now();
      for(let i=0;i<game.order.items[packedSlot].qty;i++)tone(230,.055,i*.18,'triangle');
    }
    if(game.event==='arrival'){tone(148,.07,0,'triangle');tone(112,.09,.16,'triangle');}
    if(game.event){const frequency={select:640,collision:120,arrival:340}[game.event];if(frequency)tone(frequency);if(game.event==='collision')sighSound();game.event='';}
    render();kitchen(dt);requestAnimationFrame(frame);
  }
  document.fonts.ready.then(()=>{lastBoard='';render();});
  render();requestAnimationFrame(frame);
})();
