/* Original procedural pixel artwork. No external image assets. */
(function(){
  const palette=['#495c47','#758568','#bbad85','#d8c49a','#8e7159','#9a8261'];
  function person(c,x,y,color='#778c70',grey=false,pose=0){
    c.fillStyle='#142924';c.fillRect(x-3,y+35,19,3);
    c.fillStyle=grey?'#bab9a6':'#323a30';c.fillRect(x+1,y,10,6);c.fillRect(x-1,y+3,13,5);
    c.fillStyle='#c6a583';c.fillRect(x+1,y+6,10,8);c.fillStyle='#263d32';c.fillRect(x+8,y+8,2,2);
    c.fillStyle=color;c.fillRect(x-1,y+14,14,15);c.fillRect(x-4,y+16,4,12);c.fillRect(x+13,y+16,4,12);
    if(pose===1){c.fillStyle='#c6a583';c.fillRect(x+8,y+20,10,3);c.fillStyle='#d5d9bd';c.fillRect(x+10,y+20,3,3);}
    if(pose===2){c.fillStyle='#c6a583';c.fillRect(x+13,y+11,3,10);c.fillStyle='#172b25';c.fillRect(x+13,y+8,4,6);}
    c.fillStyle='#283e34';c.fillRect(x,y+29,5,8);c.fillRect(x+8,y+29,5,8);c.fillStyle='#142722';c.fillRect(x-2,y+36,7,3);c.fillRect(x+8,y+36,7,3);
  }
  function plant(c,x,y,s=1){c.fillStyle='#8d7355';c.fillRect(x,y,12*s,13*s);c.fillStyle='#b8976a';c.fillRect(x-2*s,y,16*s,3*s);c.fillStyle='#6f8a52';c.fillRect(x+4*s,y-24*s,4*s,25*s);c.fillRect(x-6*s,y-19*s,12*s,5*s);c.fillRect(x+8*s,y-28*s,11*s,5*s);c.fillStyle='#9cad69';c.fillRect(x-3*s,y-28*s,9*s,4*s);c.fillRect(x+8*s,y-15*s,9*s,4*s);}
  function scene(canvas,kind='cafe',count=0,time=0,crowd={}){
    if(!canvas)return;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.save();c.scale(canvas.width/360,canvas.height/220);
    c.fillStyle='#273e35';c.fillRect(0,0,360,220);c.fillStyle='#a1a27c';c.fillRect(0,0,360,145);
    for(let y=6;y<145;y+=13){c.fillStyle='#8f9671';c.fillRect(0,y,360,1);for(let x=(y%2)*8;x<360;x+=32)c.fillRect(x,y-12,1,12);}
    c.fillStyle='#655f47';c.fillRect(0,145,360,75);for(let y=150;y<220;y+=14){c.fillStyle='#81735a';c.fillRect(0,y,360,1);}for(let x=0;x<360;x+=38){c.fillStyle='#4d5140';c.fillRect(x,145,1,75);}
    if(kind==='terminal'){
      serviceCounter(c,time,count,crowd);
      c.restore();
      return;
    }
    if(kind==='rear'){
      c.fillStyle='#364e40';c.fillRect(124,12,94,134);c.fillStyle='#bed0ae';c.fillRect(131,20,80,110);c.fillStyle='#759183';c.fillRect(131,77,80,53);
      c.fillStyle='#4c6654';c.fillRect(164,20,5,111);c.fillRect(130,90,81,4);c.fillStyle='#e3d8ab';c.fillRect(198,91,3,14);
      plant(c,26,139,2);plant(c,305,145,2);
      c.fillStyle='#273f32';c.fillRect(242,73,57,34);c.fillStyle='#cfccaa';c.fillRect(246,77,49,26);
      for(let i=count-1;i>=0;i--){const col=i%4,row=Math.floor(i/4);const x=92+col*53+(row%2)*8;const y=160-row*27;person(c,x,y,palette[i%palette.length],i%4===2,i%3);}
      if(count===0){c.fillStyle='#c5b896';c.fillRect(162,134,18,3);}
    } else {
      // Street-facing window, shelves and warm hanging lamps.
      c.fillStyle='#344e41';c.fillRect(14,24,103,101);c.fillStyle='#bfd0a5';c.fillRect(20,30,91,88);c.fillStyle='#819b80';c.fillRect(20,80,91,38);
      c.fillStyle='#5c7c66';c.fillRect(25,65,22,53);c.fillRect(72,49,32,69);c.fillStyle='#d9dfb5';c.fillRect(31,72,5,8);c.fillRect(80,57,6,10);c.fillRect(92,73,6,9);
      c.fillStyle='#354f40';c.fillRect(63,29,5,90);c.fillRect(19,73,93,4);
      c.fillStyle='#d4c49a';c.fillRect(136,25,92,34);c.fillStyle='#445c43';c.fillRect(140,29,84,26);c.fillStyle='#c5d3a6';
      for(let x=147;x<216;x+=15){c.fillRect(x,35,9,2);c.fillRect(x,41,7,1);c.fillRect(x,46,9,1);}
      c.fillStyle='#41513b';c.fillRect(130,83,105,5);for(let x=139;x<229;x+=18){c.fillStyle='#e0d8b5';c.fillRect(x,69,9,13);c.fillStyle='#7b8260';c.fillRect(x+2,68,5,2);}
      for(const x of [47,181,303]){c.fillStyle='#314338';c.fillRect(x,0,2,21);c.fillStyle='#d9bd78';c.fillRect(x-10,21,22,6);c.fillRect(x-6,17,14,4);c.fillStyle='#eee0ae';c.fillRect(x-7,27,16,3);}
      person(c,175,87,'#516e52',false,0);
      c.fillStyle='#4b4c38';c.fillRect(118,117,126,56);c.fillStyle='#8a7955';c.fillRect(120,123,122,48);for(let x=125;x<240;x+=10){c.fillStyle='#6d6749';c.fillRect(x,123,2,48);}
      c.fillStyle='#dbcba0';c.fillRect(111,113,139,8);c.fillStyle='#304538';c.fillRect(129,95,33,18);c.fillStyle='#c1c5a4';c.fillRect(132,98,26,9);c.fillStyle='#202f2b';c.fillRect(138,105,5,8);c.fillRect(149,105,5,8);
      c.fillStyle='#e7dec0';c.fillRect(200,104,8,8);c.fillRect(211,104,8,8);
      // Kiosk.
      c.fillStyle='#253b32';c.fillRect(270,91,49,102);c.fillStyle='#c7cfaa';c.fillRect(266,76,53,77);c.fillStyle='#1b3630';c.fillRect(271,82,43,56);
      c.fillStyle='#b4d489';c.fillRect(278,90,29,4);for(let y=103;y<128;y+=12){c.fillStyle='#6f8d66';c.fillRect(278,y,11,8);c.fillRect(296,y,11,8);}
      c.fillStyle='#6f7f60';c.fillRect(281,145,23,3);c.fillStyle='#253c32';c.fillRect(264,191,60,5);plant(c,329,166,1);
      c.fillStyle='#3b5140';c.fillRect(24,153,58,6);c.fillRect(34,159,4,33);c.fillRect(69,159,4,33);c.fillStyle='#c4b388';c.fillRect(20,149,66,6);
      c.fillStyle='#e1d8ae';c.fillRect(44,140,8,9);c.fillStyle='#725e42';c.fillRect(45,140,6,2);plant(c,90,139,1);
      // Tile joints, wood grain, a pastry case, espresso machine, and the barista at work.
      const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
      rect(0,0,360,5,'#63574a');rect(0,5,360,2,'#cbb492');
      for(let y=154;y<220;y+=14)for(let x=(y%3)*12;x<360;x+=53){
        rect(x,y,22,1,'#8b7a5e');rect(x+6,y+3,8,1,'#74674f');}
      rect(131,93,32,18,'#675d50');rect(129,91,34,4,'#c6bca5');
      rect(132,95,27,5,'#acaa94');rect(134,98,4,2,'#e1a670');
      rect(143,101,3,4,'#302e2c');rect(142,106,7,5,'#f4dcad');
      rect(131,111,31,2,'#47443c');
      rect(195,99,37,14,'#765e4b');rect(196,100,34,11,'#9aada0');
      for(let x=199;x<227;x+=9){rect(x,106,7,3,'#ab754c');rect(x+2,104,4,2,'#ecc189');}
      rect(197,101,32,1,'#e7dcba');rect(214,101,1,11,'#697d71');
      // Portrait sized to the counter, facing the visitor.
      c.save();c.translate(167,74);c.scale(1.4,1.4);person(c,0,0,'#f0d9ad');c.restore();
      rect(168,95,14,17,'#466957');rect(169,91,2,7,'#466957');rect(180,91,2,8,'#466957');
      rect(173,102,6,4,'#72937a');rect(178,97,4,2,'#f3d8a6');
      rect(163,112,28,2,'#d6c19b');rect(169,85,2,2,'#463d35');
      rect(145,31,71,18,'#405245');c.font='bold 6px monospace';c.fillStyle='#eee0b7';c.textAlign='center';c.fillText('TEUM COFFEE',181,39);
      for(let x=149;x<211;x+=16){rect(x,44,10,1,'#cbbd97');}
      if(kind==='terminal'){
        // Camera is at the kiosk; its housing is rendered in the foreground.
        rect(260,74,63,71,'#a1a27c');rect(260,145,63,50,'#655f47');
        for(let y=78;y<145;y+=13)rect(260,y,63,1,'#8f9671');
        for(let y=150;y<196;y+=14)rect(260,y,63,1,'#81735a');
        plant(c,291,145,2);
      }
      if(kind==='door') {c.fillStyle='#1b3029';c.fillRect(0,0,14,220);c.fillRect(346,0,14,220);c.fillRect(0,0,360,10);c.fillStyle='#a88f61';c.fillRect(327,112,8,36);c.fillStyle='#172a2360';c.fillRect(14,10,332,210);}
    }
    // Grandfather's hands at the bottom of the first-person frame.
    c.fillStyle='#6b7762';c.fillRect(0,202,37,18);c.fillRect(323,202,37,18);c.fillStyle='#bda585';c.fillRect(29,207,24,13);c.fillRect(307,207,24,13);c.fillStyle='#8b7a65';c.fillRect(32,212,15,2);c.fillRect(312,212,15,2);
    c.restore();
  }
  // A closer camera beside the terminal. The service counter occupies the exposed left side.
  function workerX(time){
    const cycle=time%4;
    const travel=cycle<.65?0:cycle<1.7?(cycle-.65)/1.05:cycle<2.4?1:Math.max(0,1-(cycle-2.4)/1.3);
    return 15+Math.round(travel*49);
  }
  function serviceCounter(c,time,queue,crowd){
    const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
    const ink='#453b34',wood='#ad8158',cream='#f5ddb2',green='#385b4a';
    r(0,0,360,153,'#c0a583');
    for(let y=0;y<146;y+=8){
      r(0,y,360,1,'#ac9276');
      for(let x=(y%16?8:0);x<360;x+=20)r(x,y,1,8,'#b29779');
    }
    r(0,5,360,4,'#856c56');r(9,28,101,28,ink);r(11,30,97,24,green);
    c.textAlign='center';c.font='bold 7px monospace';c.fillStyle=cream;c.fillText('TEUM COFFEE',59,40);
    for(let i=0;i<4;i++)r(18+i*22,46,15,1,'#a5af8b');
    r(4,80,111,4,wood);r(4,84,111,2,'#806245');
    for(let x=10;x<111;x+=14){r(x,72,9,8,cream);r(x+8,74,3,3,'#d2b68a');}
    r(127,24,92,79,green);r(131,28,84,70,'#c2d1ae');r(170,28,3,70,green);
    r(131,68,84,3,green);
    const x=workerX(time),walking=x>15&&x<64;

    const bob=walking?Math.floor(time*9)%2:0;
    c.save();c.translate(x,86+bob);c.scale(1.52,1.52);
    person(c,0,0,'#f2d5a8',false,0);
    r(0,-1,12,3,green);r(6,2,9,2,'#263f34');r(0,15,2,5,green);r(8,15,2,5,green);
    r(-1,19,13,12,green);r(2,23,6,4,'#759077');r(9,19,3,1,cream);
    const lift=walking?0:Math.floor(time*7)%2;
    r(9,19-lift,8,3,'#d8b18c');r(15,15-lift,5,6,cream);r(15,15-lift,5,1,'#6c4936');
    c.restore();
    r(0,129,122,48,wood);for(let x=0;x<122;x+=8)r(x,132,1,44,'#8c6b4d');
    r(0,126,125,5,'#e1c69b');r(0,131,125,2,'#765c45');
    // Espresso machine and pickup bell.
    r(1,107,25,18,'#6a7162');r(0,105,28,4,'#aeb4a0');r(3,110,20,5,'#c3c7b0');
    r(5,111,4,2,'#d49b66');r(13,115,2,5,ink);r(11,121,6,4,cream);
    r(89,122,15,3,ink);r(92,117,9,5,'#d5ba77');r(95,115,3,2,cream);
    r(4,61,105,2,'#574c40');
    const slips=2+Math.min(6,queue);
    for(let i=0;i<slips;i++){const x=8+i*12;r(x,62,8,7+(i%2)*2,'#f4dfb6');r(x+2,64,4,1,'#ab9777');}
    drawQueue(c,queue,crowd);
  }
  const coats=['#be714f','#608a83','#c8a05f','#8983a1','#6c8095','#94975b'];
  const skins=['#efbd92','#c79069','#d5a17a','#f3c8a4'];
  function drawQueue(c,count,{time=0,mood=0,gaze=false,sigh=-1,arrivalAge=9}){
    for(let i=count-1;i>=0;i--){
      const row=Math.floor(i/4), lane=i%4;
      const scale=i===0?1.55:1.24-row*.045;
      const x=62-lane*18+(row%2)*5;
      const floor=216-row*6-lane*2;
      const joining=i===count-1 && arrivalAge<.48;
      const hop=joining?Math.round(7*Math.sin(Math.PI*arrivalAge/.48)):0;
      const beat=(time*2.5+i*.68)%5;
      const shuffle=mood===2 && beat<.55?2:0;
      c.fillStyle='#5e5044';c.fillRect(x-4,floor-2,Math.round(scale*20),3);
      c.save();c.translate(x+(joining?Math.round(6*(1-arrivalAge/.48)):0),floor-37*scale-hop-shuffle);c.scale(scale,scale);
      const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
      const ink='#423941',coat=coats[i%coats.length],skin=skins[i%skins.length];
      const hair=['#584039','#3d404a','#735140','#9a8d7a'][i%4];
      const exhale=i===0 && sigh>=0;
      const look=i===0&&(gaze||exhale);
      const watch=mood>0 && (i%3===0 || mood===1) && ((time*.7+i*.8)%3.5)<2.2 && !look;
      const crossed=mood===2 && !watch;
      // Shoes stay planted when a waiting customer shifts their weight.
      r(1,27,5,9,ink);r(9,27,5,9,ink);r(-1,35,7,2,ink);r(8,35,7,2,ink);
      if(exhale)c.translate(0,sigh<.2?-2:sigh<.8?2:1);
      r(0,14,14,16,ink);r(-3,16,19,9,ink);r(0,15,14,13,coat);r(-2,17,17,7,coat);
      r(4,14,6,2,skin);r(2,27,10,1,'#fff0bd');
      c.save();c.translate(look?2:0,watch?2:0);
      r(1,1,10,12,ink);r(-1,4,14,7,ink);r(0,4,12,7,skin);r(2,10,8,3,skin);
      r(0,1,11,4,hair);r(2,0,8,2,hair);
      if(look){
        r(0,4,2,5,hair);r(4,6,2,2,ink);r(10,6,2,2,ink);
        r(12,8,2,2,skin);r(6,11,4,1,ink);
        if(mood>0){r(4,5,2,1,ink);r(10,4,2,1,ink);}
        if(exhale){
          r(3,6,4,1,ink);r(9,6,4,1,ink);r(9,11,3,2,ink);
          // The pale breath cloud separates from the mouth as the shoulders settle.
          const dx=12+Math.round(sigh*11),dy=10-Math.round(sigh*5);
          r(dx,dy,4,2,'#fff1d0');r(dx+3,dy-2,4,3,'#fff1d0');r(dx+6,dy-1,2,2,'#dec8a9');
        }else{r(17,5,3,1,'#fff1bb');r(18,8,4,1,'#fff1bb');}
      }else{
        r(7,3,6,7,hair);r(-2,8,3,2,skin);r(1,watch?9:7,2,2,ink);
        if(i%3===1)r(10,9,4,4,hair);
      }
      c.restore();
      if(watch){
        r(-3,19,4,7,coat);r(-3,19,8,4,skin);r(4,17,3,5,ink);
        r(4,17,3,3,'#fff1b5');r(5,18,1,1,ink);
        r(10,20,4,6,coat);r(6,19,6,3,skin);
      }else if(crossed){
        r(-2,20,9,5,ink);r(5,18,11,5,ink);
        r(-1,20,8,3,coat);r(5,20,4,2,skin);r(8,19,7,3,coat);r(4,19,4,2,skin);
      }else{
        r(-3,18,4,7,coat);r(-3,25,3,3,skin);r(13,18,4,7,coat);r(14,25,3,3,skin);
      }
      c.restore();
    }
  }
  function portrait(canvas){const c=canvas.getContext('2d');c.clearRect(0,0,55,70);c.save();c.scale(1.7,1.7);person(c,10,1,'#88a26b');c.restore();}
  function finale(canvas,result){
    const c=canvas.getContext('2d');
    const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
    const ok=result==='success',wrong=result==='wrong',ink='#473c39';
    r(0,0,160,60,ok?'#efd6a0':wrong?'#d1b7a0':'#929b96');
    if(ok || wrong){
      r(0,43,160,17,ok?'#ae8157':'#927965');r(0,43,160,2,ink);
      if(ok){
        // Two blue-lidded coffees and one steaming cocoa in the carrier.
        for(let i=0;i<3;i++){
          const x=44+24*i;r(x,20,17,24,ink);r(x+2,22,13,18,i<2?'#996848':'#d69d79');
          r(x-2,19,21,4,i<2?'#b3e1dc':'#fbdeb1');
          if(i<2){r(x+10,10,2,9,'#487b77');r(x+3,24,4,3,'#eaca9b');}
          else{r(x+4,12,2,5,'#fff6d9');r(x+6,8,2,4,'#fff6d9');}
        }
        r(38,37,72,11,'#70563e');r(40,38,68,7,'#bc915e');
        for(const [x,y] of [[26,16],[120,23],[112,8]]){r(x,y-3,2,8,'#fffae4');r(x-3,y,8,2,'#fffae4');}
      }else{
        r(46,12,23,31,ink);r(48,15,19,25,'#bc8c74');r(43,10,29,5,'#f2cea7');
        r(79,7,31,39,'#f9eed4');for(let j=0;j<4;j++)r(84,13+j*5,18-j*2,1,ink);
        r(86,35,16,2,'#a24f45');r(94,31,2,9,'#a24f45');
      }
    }else{
      // A second sleeve reaches across the foreground toward the active screen.
      r(52,4,47,52,ink);r(55,7,41,44,'#d3d2bc');r(59,10,33,31,'#526961');
      for(let i=0;i<4;i++)r(62+i%2*14,13+Math.floor(i/2)*12,10,8,'#a4b5a0');
      r(117,33,43,15,'#526775');r(106,29,25,14,'#526775');r(101,29,6,13,'#d8c9af');
      r(85,25,20,10,'#d59f7c');r(78,23,16,4,'#e5b58e');r(86,34,15,3,'#b88465');
      r(0,48,26,12,'#778473');r(21,47,16,6,'#baa58a');r(32,45,8,4,'#baa58a');
    }
  }
  window.PixelArt={scene,portrait,workerX,finale};
})();
