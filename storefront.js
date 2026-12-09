/* Hand-painted pixel scenery using integer coordinates and a seeded texture. */
window.Street = (() => {
  function paint(canvas, open = 0) {
    const c = canvas.getContext('2d');
    const w = 480, h = 270;
    canvas.width=w; canvas.height=h;
    let seed=47;
    const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h));};
    const line=(x,y,x2,y2,color,sz=1)=>{const n=Math.max(Math.abs(x2-x),Math.abs(y2-y),1);for(let i=0;i<=n;i++)box(x+(x2-x)*i/n,y+(y2-y)*i/n,sz,sz,color);};
    const sign=(txt,x,y,size,color)=>{c.fillStyle=color;c.font='bold '+size+'px monospace';c.textAlign='center';c.fillText(txt,x,y);};
    function bricks(x,y,ww,hh,base,light,shade){
      box(x,y,ww,hh,base);
      for(let j=0;j<hh;j+=6)for(let i=-12+(j%12?8:0);i<ww;i+=15){
        const left=Math.max(0,i);const n=Math.min(i+14,ww)-left;
        if(n>0)box(x+left,y+j,n,5,rand()>.45?light:shade);
      }
    }
    function leaves(x,y,r){for(let i=0;i<r*13;i++){const a=rand()*Math.PI*2,d=Math.sqrt(rand())*r;box(x+Math.cos(a)*d,y+Math.sin(a)*d*.74,3+rand()*5,2+rand()*3,['#33483e','#48563f','#5e6644','#827c4d','#a79a62'][Math.floor(rand()*5)]);}}
    function planter(x,y,r){box(x-r*.5,y,r,11,'#845447');box(x-r*.6,y-2,r*1.2,4,'#bd7958');box(x-1,y-14,3,14,'#65543f');leaves(x,y-15,r);}
    function windowBay(x,y,ww,hh){box(x-3,y-3,ww+6,hh+7,'#382d32');box(x,y,ww,hh,'#ecc486');
      box(x,y,ww,hh*.25,'#c89a76');box(x,y+hh*.67,ww,hh*.33,'#a47356');
      for(let i=7;i<ww;i+=29){box(x+i,y,1,12,'#4f4841');box(x+i-4,y+12,9,2,'#74523e');box(x+i-6,y+14,13,3,'#ffe2a4');}
      for(let i=2;i<ww-6;i+=7){const n=4+rand()*6;box(x+i,y+hh*.48-n,4,n,['#f4dab0','#775b48','#788167'][Math.floor(rand()*3)]);}
      box(x,y+hh*.48,ww,2,'#695346');box(x,y+hh*.76,ww,3,'#634c41');
      for(let i=6;i<ww-15;i+=27){box(x+i,y+hh-13,16,2,'#6a4c40');box(x+i+7,y+hh-11,2,10,'#725546');}
      for(let i=ww*.33;i<ww-4;i+=ww*.34)box(x+i,y,3,hh,'#46514a');
      box(x,y+hh*.27,ww,2,'#556056');box(x,y,2,hh,'#83a297');
    }
    // Late afternoon street: upper stories, shopfront and tiled pavement.
    box(0,0,w,h,'#b99388');bricks(0,0,480,222,'#785e5b','#b28b7f','#b78e81');
    for(let x=-12;x<480;x+=65){box(x-2,-5,43,38,'#745b60');box(x,0,39,29,'#647276');box(x+3,0,14,26,'#9daca3');box(x+20,0,13,24,'#8a9791');box(x-4,29,47,4,'#d0a99a');}
    box(0,38,480,5,'#826563');bricks(50,48,380,170,'#9d7969','#cfac90','#ceaa8d');
    box(49,53,382,20,'#b78c72');box(55,56,370,3,'#e1c1a0');
    box(26,77,24,136,'#66716a');for(let y=80;y<213;y+=5)box(26,y,24,1,'#485853');
    box(432,75,48,136,'#7c7468');for(let y=78;y<212;y+=5)box(432,y,48,1,'#615e55');
    box(50,201,379,16,'#9b715c');windowBay(69,113,111,79);windowBay(300,113,110,79);
    box(65,193,120,5,'#d4ab84');box(295,193,120,5,'#d4ab84');
    // Door pivots toward the interior; the gap reveals the lit counter.
    windowBay(199,108,82,103);box(201,110,78,98,'#644e3e');box(205,116,67,47,'#caa47b');box(205,150,67,3,'#665a48');box(210,156,57,14,'#907251');
    const doorWidth=Math.max(3,Math.round(79*(1-open)));
    c.save();c.translate(200,108);c.scale(doorWidth/79,1);box(0,0,79,103,'#365850');box(5,4,69,72,'#889a88');box(8,8,61,40,'#b2b19a');line(17,45,40,12,'#c5c4ae',2);line(23,45,45,15,'#c5c4ae');box(5,78,69,19,'#446960');box(5,78,69,2,'#709084');box(66,52,3,17,'#f6d69a');c.restore();
    box(192,211,96,4,'#776258');box(186,215,106,3,'#c6b198');
    // Broad striped awning and hand-lettered shop fascia.
    box(57,73,366,22,'#314e48');box(58,74,364,2,'#708377');
    sign('T E U M   C O F F E E',240,89,14,'#f6e7c4');
    for(let x=55,i=0;x<425;x+=10,i++){const col=i%2?'#e7d6ac':'#528578';box(x,96,10,12,col);box(x-1,108,11,5,i%2?'#c4b390':'#38665e');box(x,113,8,2,i%2?'#c4b390':'#38665e');}
    box(58,94,364,2,'#f3dfb9');
    // Sidewalk, road, chalkboard, stacked pots and street furniture.
    box(0,218,480,25,'#b6a799');for(let y=223;y<245;y+=9){box(0,y,480,1,'#9b8f87');for(let x=(y%2)*17;x<480;x+=40)box(x,y-8,1,8,'#a2978d');}
    box(0,243,480,4,'#dfcbbb');box(0,247,480,23,'#77767c');
    for(let i=0;i<600;i++){const x=rand()*480,y=219+rand()*51;box(x,y,rand()*3+1,1,y>247?'#858187':'#bbada1');}
    for(let x=5;x<480;x+=99)box(x,262,38,2,'#c2b299');
    box(120,190,29,19,'#6b5546');box(122,192,25,15,'#314d45');sign('OPEN',135,201,6,'#e5d4af');line(120,189,117,218,'#795b46',2);line(149,189,152,218,'#795b46',2);
    planter(175,207,11);planter(296,206,12);planter(391,209,9);
    box(37,35,3,180,'#47534c');box(36,214,6,5,'#525951');line(37,35,16,30,'#384b45',2);box(13,27,9,4,'#3b4d47');box(12,31,12,2,'#eed4a0');
    for(const x of [16,455]){box(x-2,78,5,143,'#5a5145');line(x,130,x+16,105,'#605548',3);leaves(x,72,34);leaves(x+9,100,22);}
    for(let i=0;i<480;i++){let y=15+Math.sin(i/480*Math.PI)*9;box(i,y,1,1,'#5a5152');}
    box(410,49,19,4,'#4a554c');box(425,50,2,11,'#4a554c');box(415,60,22,23,'#405b52');box(417,62,18,19,'#f0dfb8');cup(c,420,67,1,'#864d3c'); 
  }
  function cup(c,x,y,s,color){c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=color;c.fillRect(0,1,10,6);c.fillRect(2,7,6,1);c.fillRect(10,2,3,1);c.fillRect(12,3,1,2);c.fillRect(10,5,3,1);c.fillRect(-1,9,14,1);c.restore();}
  return {paint,cup};
})();
