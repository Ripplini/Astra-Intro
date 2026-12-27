'use strict'
// Original landscape illustrations. The same drawing functions can animate the
// water, beacon and birds for a short example of the main-video transition.
const fs = require('node:fs')
const path = require('node:path')
const {createRequire} = require('node:module')
const {createCanvas} = (() => {
  try { return require('@napi-rs/canvas') }
  catch { return createRequire(path.resolve(path.dirname(process.execPath),'..','package.json'))('@napi-rs/canvas') }
})()
const W = 1920, H = 1080
const {sin,cos,PI,exp,pow,abs} = Math
function random(seed) {
  return () => (seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296
}
function tools(g) {
  function rect(x,y,w,h,color) {
    g.fillStyle=color
    g.fillRect(x,y,w,h)
  }
  function dot(x,y,r,c) {
    g.beginPath(); g.arc(x,y,r,0,2*PI)
    g.fillStyle=c;g.fill()
  }
  function grad(y,z,...colors) {
    const l=g.createLinearGradient(0,y,0,z)
    colors.forEach((c,i)=>l.addColorStop(i/(colors.length-1),c))
    return l
  }
  function glow(x,y,r,c) {
    const l=g.createRadialGradient(x,y,0,x,y,r)
    l.addColorStop(0,c);l.addColorStop(1,c.slice(0,7)+'00')
    rect(x-r,y-r,2*r,2*r,l)
  }
  function poly(c,...pts) {
    g.beginPath();g.moveTo(...pts[0])
    pts.slice(1).forEach(p=>g.lineTo(...p))
    g.closePath();g.fillStyle=c;g.fill()
  }
  return {rect,dot,grad,glow,poly}
}
function sail(g,x,y,k,night=false) {
  g.save();g.translate(x,y);g.scale(k,k)
  const {poly,rect,dot}=tools(g)
  const hull=night?'#111935':'#122f46'
  poly(hull,[-90,-10],[-45,-6],[95,-16],[81,3],[-70,7])
  poly('#eb8353',[-87,-10],[99,-19],[95,-13],[-80,-3])
  rect(-11,-235,3,225,hull)
  poly('#fff7de',[-3,-230],[0,-34],[87,-44])
  poly('#ffe1b0',[-3,-230],[87,-44],[77,-44])
  poly('#f36039',[-17,-205],[-19,-39],[-80,-31])
  poly('#ff9660',[-17,-205],[-69,-32],[-80,-31])
  poly('#f45a32',[-11,-232],[-11,-216],[-52,-226])
  poly(hull,[-35,-21],[10,-24],[25,-11],[-50,-9])
  rect(-25,-18,9,5,'#ffde8c');dot(75,-19,3,'#ffce69')
  g.restore()
}
function newScene(night=false) {
  const canvas=createCanvas(W,H), g=canvas.getContext('2d')
  const {rect,grad,dot,glow,poly}=tools(g)
  const horizon=night?676:625
  const sx=night?624:706, sy=night?520:381
  const rand=random(8412)
  rect(0,0,W,horizon+1,night?grad(0,horizon,'#111835','#28375f','#69638c','#d58b8b','#ffc186'):grad(0,horizon,'#4ea5be','#92cace','#ffe6bf','#ffbf90'))
  glow(sx,sy,860,night?'#ff835647':'#ffe8cbb4')
  glow(sx,sy,390,night?'#ff825363':'#ffedc9b8')
  dot(sx,sy,night?90:124,night?'#fff2c4':'#fff9da')
  function bank(y,x,w,h,color) {
    const a=[[x,y]]
    for(let i=0;i<=70;i++){
      const u=i/70
      a.push([x+w*u,y-h*pow(sin(u*PI),1.4)*(.52+.14*sin(u*7)+.25*sin(u*11)+.05*cos(u*24)+rand()*.07)])
    }
    poly(color,...a)
  }
  for(let i=0;i<42;i++){
    const y=rand()*457+147
    bank(y,rand()*2340-610,80+rand()*920,2+rand()**3*39,night?'#ffba9c29':'#fff6df48')
  }
  function coast(points,fill,texture=12,base=horizon) {
    const outline=[],noiseRand=random(217)
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1],[c,d]=points[i]
      for(let x=a;x<c;x+=3){
        const t=(x-a)/(c-a)
        const noise=(sin(x*.011)+.41*sin(x*.045)+.29*sin(x*.091)+.33*noiseRand()+.21*cos(x*.23)+.15*sin(x))*texture
        outline.push([x,Math.min(base,b+(d-b)*t+noise)])
      }
    }
    poly(fill,[points[0][0],base],...outline,[points.at(-1)[0],base])
  }
  coast([[-8,438],[176,403],[359,452],[566,570],[824,614],[988,573],[1091,512],[1230,509],[1396,447],[1560,420],[1666,454],[1911,320],[1932,333]],night?'#7d586da6':'#b4827799',13)
  coast([[-8,386],[148,421],[302,513],[371,519],[543,583],[649,618],[760,653],[955,637],[1127,602],[1312,497],[1527,548],[1716,406],[1932,360]],night?'#664d69':'#827584',9)
  coast([[-8,436],[148,467],[244,542],[332,575],[434,581],[668,654],[947,663],[1161,620],[1357,549],[1588,565],[1753,474],[1940,412]],night?'#443f61':'#4f6e7b',10)
  rect(0,horizon,W,H-horizon,night?grad(horizon,H,'#d89484','#886480','#474971','#222f54','#151e3f'):grad(horizon,H,'#f5b394','#72b7b4','#2a8d9e','#136278','#0e4963'))
  glow(sx,horizon,435,night?'#ff995975':'#fff2ac98')
  if(!night) {
    coast([[-10,234],[50,238],[145,303],[217,429],[315,445],[405,550],[589,628],[704,676]],'#245567',16,673)
    coast([[1169,676],[1323,626],[1546,589],[1610,506],[1713,432],[1817,449],[1936,344]],'#265161',16,673)
  } else coast([[-10,420],[105,484],[200,614],[366,664],[494,713]],'#302d50',12,708)
  const sky=createCanvas(W,H);sky.getContext('2d').drawImage(canvas,0,0)
  const paper=createCanvas(W,H),ctx=paper.getContext('2d'), raw=ctx.createImageData(W,H)
  for(let i=0;i<raw.data.length;i+=4){
    const x=(rand()+rand()-1)
    raw.data[i]=raw.data[i+1]=raw.data[i+2]=x>0?255:0
    raw.data[i+3]=Math.round(17*abs(x))
  }
  ctx.putImageData(raw,0,0)
  function beacon(t) {
    const x=1438,y=308,ink='#171c3a'
    const width=110+50*sin(t*1.4), direction=.045+.11*sin(t*1.6-1)
    const light=g.createLinearGradient(240,0,x,0)
    light.addColorStop(0,'#ffdd9400');light.addColorStop(.85,'#ffdb8630');light.addColorStop(1,'#ffdf918c')
    poly(light,[x,y+6],[x-1300,y+direction*1300+width],[x-1300,y+direction*1300-width],[x,y-6])
    const r=random(174)
    coast([[950,802],[1124,720],[1253,681],[1311,608],[1412,586],[1522,608],[1592,558],[1748,587],[1940,475]],'#262441',13,795)
    coast([[1050,819],[1219,715],[1390,672],[1534,625],[1632,673],[1764,593],[1950,527]],'#161e3c',18,809)
    for(let i=0;i<400;i++){
      const a=1510+r()*430,b=607-(a-1510)*.15+r()*43,h=10+r()**2*95
      poly('#1e2240',[a-12,b],[a,b-h],[a+11,b])
    }
    g.save();g.translate(x,y)
    rect(-3,-89,5,39,ink)
    poly(ink,[-46,-21],[0,-56],[44,-21])
    poly('#dd6749',[-46,-21],[0,-56],[-9,-23])
    rect(-33,-23,66,53,ink);rect(-25,-17,50,38,'#ffae49')
    for(const k of [-19,15])rect(k,-16,4,36,'#744235')
    rect(-50,24,100,13,ink)
    rect(-52,5,104,3,ink)
    for(let j=-50;j<=50;j+=10)rect(j,5,2,20,ink)
    poly('#f9cc9e',[-33,35],[-60,300],[60,300],[33,35])
    poly('#534360',[-2,35],[-1,300],[60,300],[33,35])
    poly('#bb4840',[-39,95],[-45,154],[-1,154],[-2,95])
    poly('#7f3549',[-2,95],[-1,154],[45,154],[39,95])
    poly('#fff1bf',[-33,35],[-60,300],[-46,300],[-24,35])
    for(let i=0;i<3;i++)rect(-16,61+i*75,10,23,ink)
    rect(-67,284,134,18,ink)
    poly(ink,[-208,358],[-184,300],[-119,290],[30,278],[96,340])
    rect(-177,268,137,42,'#c57656');rect(-111,268,72,44,'#47304a')
    poly(ink,[-190,271],[-151,231],[-78,231],[-30,271])
    poly('#fcbe81',[-180,271],[-151,239],[-120,271])
    rect(-149,276,9,34,ink)
    for(let i=0;i<3;i++)rect(-108+i*21,275,10,15,'#ffcb77')
    rect(-93,213,11,36,ink)
    const k=.5+.5*cos(t*2.3)
    glow(0,0,161+44*k,'#ffb4374a');glow(0,0,69+20*k,'#ffa3339a')
    dot(0,0,13+3*k,'#fffacc')
    g.restore()
    coast([[963,817],[1122,749],[1240,715],[1320,634],[1453,608],[1666,730],[1934,581]],'#161933',17,815)
    for(let i=0;i<36;i++){
      let u=r(),xx=1190+u*678,yy=710+sin(10*u)*20+r()*14
      dot(xx,yy,1+r()*2.8,'#ffb263');glow(xx,yy,13,'#f67a3566')
    }
  }
  function frame(t=0) {
    const r=random(17341)
    g.drawImage(sky,0,0)
    for(let i=0;i<2600;i++){
      let u=r()**1.5,y=horizon+u*(H-horizon)
      let x=r()*2050-65+(9+20*u)*sin(t*1.4+i)
      let len=(6+r()*104)*(.3+u)
      let a= (.026+r()*.18)*(.7+.3*sin(t*2+i))
      if(y<horizon+50&&(night?x<508:x<754||x>1133))continue
      rect(x,y,len,.8+u*3,i%2?'rgba(254,242,215,'+a+')':'rgba(9,24,58,'+a+')')
    }
    for(let i=0;i<710;i++){
      const p=r()**1.48,x=sx+(r()+r()-1)*(245+196*p)+sin(t*1.7+i)*14
      const y=horizon+2+p*(H-horizon),a=(.12+r()*.84)*(.64+.36*sin(t*3+8*p+i))*(1-.83*p)
      if(!night&&y<674&&x<687)continue
      rect(x,y,(r()*69+5)*(.4+p),1+r()*3,'rgba(255,228,158,'+a+')')
    }
    if(night) beacon(t)
    const bx=(night?542:1124)+t*(night?27:12),by=(night?850:811)+2.7*sin(t*2.7),sk=night?.63:1.28
    for(let i=0;i<96;i++){
      const u=r(),x=bx+(r()-.6)*sk*(113-41*u)+14*sin(t*2+i)
      rect(x,by+12+u*sk*215,24+r()*32,2+r()*4,i%2?'#ffc79546':'#eefcfc34')
    }
    sail(g,bx,by,sk,night)
    for(let i=0;i<50;i++){
      rect(bx-sk*(100+r()*175)+r()*80,by+4+r()*9,r()*54+2,1+r()*2,'#fff3d570')
    }
    for(const [x,y,l] of [[787,256,1],[873,209,.57],[733,218,.72],[1080,297,.48],[1142,247,.59]]){
      const q=sin(4.4*t+x*.4)
      g.save();g.translate(x+51*t,y+sin(t*1.15+x)*12);g.scale(l,l);g.rotate(-.21)
      g.beginPath();g.moveTo(-37,-10-12*q);g.quadraticCurveTo(-10,-14-11*q,0,-1)
      g.quadraticCurveTo(12,-19-9*q,35,-19-12*q);g.quadraticCurveTo(14,-14-8*q,0,5)
      g.quadraticCurveTo(-17,-11-12*q,-37,-10-12*q);g.fillStyle=night?'#272443':'#214157';g.fill();g.restore()
    }
    if(!night){
      coast([[-6,777],[147,850],[211,871],[383,1026],[605,1098]],'#0c384c',18,H)
      coast([[1280,1105],[1564,1009],[1618,912],[1707,923],[1933,760]],'#0c3745',22,H)
    }
    g.drawImage(paper,0,0)
    return canvas
  }
  return frame
}
function icon(){
  const c=createCanvas(512,512),g=c.getContext('2d'),{rect,dot,grad}=tools(g)
  rect(0,0,512,512,grad(0,420,'#ff9859','#ffe1a9'))
  dot(160,164,86,'#fff7d2')
  rect(0,311,512,201,grad(311,512,'#36879a','#154270'))
  sail(g,261,349,1.24)
  for(let i=0;i<7;i++)rect(104+i*18,373+i*12,185-19*i,4,'#fff7c2a8')
  return c
}
module.exports={newScene,icon}
if(require.main===module){
  const folder=path.join(__dirname,'../assets')
  fs.writeFileSync(path.join(folder,'default-preview.png'),newScene()(0).toBuffer('image/png'))
}
