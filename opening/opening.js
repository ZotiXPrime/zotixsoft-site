// The opening. Everything on screen is read from the audio clock, so picture and music cannot drift.
// Cues: 0 moon, 11.15 blink, 12 eye opens, 18 pinwheel, 21 the prism dive (6 s, patterns on 21, 22.5, 24, 25.5),
// 28.5 black, 30 the realm, 40.5 black, 42 (OPEN) the page. Code after the dive runs on a clock 6 s behind, where the page is DROP.
{
const $=i=>document.getElementById(i),TAU=Math.PI*2;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
const DIVE=6,DROP=36,OPEN=DROP+DIVE,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- playback ---------- */
let ac,src,gain,an,fd,own=null,startAt=0,wall=0,offset=0,playing=false,opened=false,busy=false;
// decoding needs no click, so the score is ready before anyone presses Enter
const LIST=[{id:'opening',name:'The Opening'},{id:'temple',name:'Crow Temple'},{id:'vespers',name:'Red Moon Vespers'},{id:'sleeping',name:'The Sleeping Eye'}];
// each track is a script holding base64 MP3, so this also works when index.html is opened straight from disk
window.AUDIO={};
const fetchTrack=k=>k.buf??=new Promise((ok,no)=>{const e=document.createElement('script');e.src='audio/'+k.id+'.js';e.onload=ok;e.onerror=()=>no(new Error('missing '+k.id));document.head.append(e)})
  .then(()=>{const b=Uint8Array.from(atob(AUDIO[k.id]),c=>c.charCodeAt(0));delete AUDIO[k.id];return new OfflineAudioContext(2,1,44100).decodeAudioData(b.buffer)}).catch(e=>{console.error(e);k.buf=undefined;return null});
const made=fetchTrack(LIST[0]);
const now=()=>ac&&ac.state==='running'?ac.currentTime-startAt:(performance.now()-wall)/1000;
function setup(){if(ac)return;ac=new(window.AudioContext||window.webkitAudioContext)();gain=ac.createGain();an=ac.createAnalyser();an.fftSize=512;fd=new Uint8Array(256);an.connect(gain).connect(ac.destination)}
let cur=LIST[0],voice=null,began=0,paused=false,pauseAt=0,vol=.9,token=0,shuffle=true,bag=[],past=[];
// start a buffer, fading the previous one out. The opening hands over after one pass of its theme (66 s).
function play(buf,at,from,fade=0){
  const T=ac.currentTime;
  if(src){src.onended=null;voice.gain.cancelScheduledValues(T);voice.gain.setValueAtTime(voice.gain.value,T);voice.gain.linearRampToValueAtTime(0,T+Math.max(.03,fade));src.stop(T+Math.max(.05,fade+.05))}
  src=ac.createBufferSource();voice=ac.createGain();src.buffer=buf;src.connect(voice).connect(an);
  const t0=Math.max(T,at);voice.gain.setValueAtTime(fade?0:1,t0);if(fade)voice.gain.linearRampToValueAtTime(1,t0+fade);
  began=t0-from;paused=false;src.onended=()=>next();src.start(t0,from);face();
}
async function cue_(k,from=0){cur=k;const me=++token;$('song').textContent=k.name;const b=k.own||await fetchTrack(k);if(me!==token)return;if(!b){$('song').textContent="Track didn't load";return}if(ac.state!=='running')ac.resume();play(b,0,from,1.6);const n=peek();if(n&&!n.own)fetchTrack(n)}
function peek(){if(!shuffle)return LIST[(LIST.indexOf(cur)+1)%LIST.length];
  if(!bag.length){bag=LIST.filter(k=>k!==cur);for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}}return bag[0]}
function next(){if(!ac||busy)return;const k=peek();if(shuffle)bag.shift();past.push(cur);if(past.length>30)past.shift();cue_(k)}
function back(){if(!ac)return;if(ac.currentTime-began>4||!past.length)cue_(cur);else cue_(past.pop())}
function face(){$('pp').setAttribute('aria-label',paused?'Play':'Pause');$('pp').querySelector('path').setAttribute('d',paused?'M7 4v16l13-8z':'M6 5h4v14H6zM14 5h4v14h-4z')}
function pause(){if(!src){start();return}
  if(paused){play(src.buffer,0,pauseAt,.15);return}
  pauseAt=Math.min(ac.currentTime-began,src.buffer.duration-.1);paused=true;src.onended=null;voice.gain.setTargetAtTime(0,ac.currentTime,.04);src.stop(ac.currentTime+.25);face()}
// biggest sustained jump in loudness in the first two minutes
function findHit(b){
  const d=b.getChannelData(0),hop=Math.floor(b.sampleRate/4),e=[];
  for(let i=0;i+hop<d.length&&e.length<520;i+=hop){let s=0;for(let j=0;j<hop;j+=4)s+=d[i+j]**2;e.push(Math.sqrt(s/(hop/4)))}
  const av=(a,z)=>{let s=0;for(let i=a;i<z;i++)s+=e[i];return s/(z-a)};
  let best=-1,at=Math.min(96,e.length>>1);
  for(let i=24;i<e.length-8;i++){const v=av(i,i+8)-av(i-8,i);if(v>best){best=v;at=i}}
  return at/4;
}
async function start(){
  if(busy)return;busy=true;setup();
  const woke=ac.resume().catch(()=>{});$('note').textContent='Look at the moon.';
  const buf=own||await made;await Promise.race([woke,new Promise(r=>setTimeout(r,600))]);
  let begin=0;offset=0;
  if(own){offset=findHit(own)-OPEN;if(offset<0){begin=-offset;offset=0}} // early hit: join the opening part way in
  token++;bag=[];past=[];cur=own?mine():LIST[0];$('song').textContent=cur.name;
  if(buf)play(buf,ac.currentTime+.08,offset);
  startAt=ac.currentTime+.08-begin;wall=performance.now()+80-begin*1000;gain.gain.value=vol;
  opened=false;playing=true;busy=false;scrollTo(0,0);perch.forEach(b=>b.t0=0);
  document.body.classList.add('lock');$('site').classList.remove('on');$('gate').classList.add('off');$('gate').inert=true;$('skip').classList.add('on');$('player').classList.remove('on');
}
function skip(){
  const d=OPEN-now();if(d<=0)return;startAt-=d;wall-=d*1000;
  if(src)play(src.buffer,0,own?offset+OPEN:OPEN);
}
function reveal(){opened=true;$('player').classList.add('on');const n=ac&&peek();if(n&&!n.own)fetchTrack(n);document.body.classList.remove('lock');$('site').classList.add('on');$('skip').classList.remove('on');$('gate').classList.add('off');$('gate').inert=true}
$('enter').onclick=start;$('skip').onclick=skip;$('replay').onclick=start;
// the genjutsu: "Leave" quietly agrees with you
const leave=$('leave'),turn=()=>{leave.textContent='Enter'};
leave.onpointerenter=turn;leave.onfocus=turn;
leave.onclick=()=>{turn();$('line').textContent='You were going to leave. Then you changed your mind.';start()};
$('pp').onclick=pause;$('nxt').onclick=()=>ac?next():start();$('prv').onclick=back;
$('shuf').onclick=e=>{shuffle=!shuffle;bag=[];e.currentTarget.setAttribute('aria-pressed',shuffle)};
$('vol').oninput=e=>{vol=+e.target.value;if(gain)gain.gain.setTargetAtTime(vol,ac.currentTime,.03)};
$('disc').onclick=e=>{const m=$('player').classList.toggle('mini');e.currentTarget.setAttribute('aria-expanded',!m);e.currentTarget.setAttribute('aria-label',m?'Open player':'Collapse player')};
const mine=()=>{let k=LIST.find(k=>k.own);if(!k)LIST.unshift(k={id:'own'});k.own=own;k.name=$('tname').textContent;return k};
const bars=$('bars').getContext('2d');let vane=0;
function meter(dt){bars.clearRect(0,0,352,44);const n=44;if(fd&&an){an.getByteFrequencyData(fd)}
  const len=src?src.buffer.duration:1,pos=src?(paused?pauseAt:ac.currentTime-began)/len:0;
  for(let i=0;i<n;i++){const v=fd?fd[1+Math.floor(i**1.25*.55)]/255:0;bars.fillStyle=i/n<pos?'#c4122b':'#0a0607';const h=Math.max(3,v*42);bars.fillRect(i*8,44-h,5,h)}
  if(!paused&&!calm){vane+=dt*(60+kick*300);$('vane').setAttribute('transform',`rotate(${vane%360})`)}}
async function load(f){
  if(!f)return;setup();$('tname').textContent='Reading '+f.name;
  try{own=await ac.decodeAudioData(await f.arrayBuffer());$('tname').textContent=f.name;$('note').textContent='Ready. The page will open on its biggest hit.'}
  catch{own=null;$('tname').textContent='Use your own track';$('note').textContent="That file wouldn't play. Try an MP3 or WAV."}
}
$('track').onchange=e=>load(e.target.files[0]);
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();load(e.dataTransfer.files[0])});

/* ---------- shader ---------- */
const cv=$('gl'),gl=cv.getContext('webgl',{antialias:false,powerPreference:'high-performance'}),U={};
let P,P2,UR={};
function set_(U,step,since){gl.uniform1f(U.pA,Math.max(0,step-1));gl.uniform1f(U.pB,step);gl.uniform1f(U.pw,step?1.4*(1-Math.exp(-since*3.4)):2)}
function program(frag,names,U){
  const P=gl.createProgram(),sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(x));gl.attachShader(P,x)};
  sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}');sh(gl.FRAGMENT_SHADER,frag);gl.bindAttribLocation(P,0,'a');gl.linkProgram(P);for(const k of names)U[k]=gl.getUniformLocation(P,k);return P}
if(gl){
  P=program($('fs').textContent,['R','C','G','FC','T','r','open_','eye','spin','morph','lum','wipe','FR','kick','fspin','fall','pA','pB','pw'],U);
  P2=program($('fsr').textContent,['R','T','cam','er','lum','kick','fspin','eyes','red','K'],UR);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  // kanji for the realm, brushed onto one texture once the font is in
  const sheet=()=>{const c=document.createElement('canvas'),x=c.getContext('2d');c.width=c.height=1024;x.fillStyle='#000';x.fillRect(0,0,1024,1024);x.fillStyle='#fff';x.font='214px "Yuji Boku","Yu Mincho",serif';x.textAlign='center';x.textBaseline='middle';
    [...GLYPHS].forEach((g,i)=>x.fillText(g,i%4*256+128,(i>>2)*256+132));
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)};
  const GLYPHS='別天神幻夢眼月血闇烏影魂呪滅無夜';sheet();document.fonts.load('214px "Yuji Boku"',GLYPHS).then(sheet,()=>{});
}
const bc=$('birds'),x2=bc.getContext('2d');let W,H,D,quality=1,slow=0;
function size(){W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,1.5);const g=Math.min(D,Math.max(.6,1500/Math.max(W,H)));cv.width=W*g*quality;cv.height=H*g*quality;bc.width=W*D;bc.height=H*D}
addEventListener('resize',size);size();
const mouse={x:0,y:0,px:-999,py:-999},gz={x:0,y:0};
addEventListener('pointermove',e=>{mouse.px=e.clientX;mouse.py=e.clientY;mouse.x=e.clientX/W*2-1;mouse.y=1-e.clientY/H*2});

/* ---------- crows ---------- */
const rnd=i=>{const s=Math.sin(i*127.1+11.7)*43758.5453;return s-Math.floor(s)};
function fly(x,y,s,a,f,col='#070304'){ // seen from below, f = flap phase
  const w=.42+.58*Math.abs(Math.cos(f)),q=Math.sin(f)*3;
  x2.save();x2.translate(x,y);x2.rotate(a);x2.scale(s,s);x2.fillStyle=col;x2.beginPath();
  x2.moveTo(15,0);x2.quadraticCurveTo(10,-3,5,-3);x2.lineTo(-9,-2);x2.lineTo(-18,-5);x2.lineTo(-20,0);x2.lineTo(-18,5);x2.lineTo(-9,2);x2.lineTo(5,3);x2.quadraticCurveTo(10,3,15,0);x2.fill();
  for(const k of[-1,1]){const Y=v=>k*v*w;x2.beginPath();x2.moveTo(6,0);x2.quadraticCurveTo(11+q,Y(14),4+q,Y(26));x2.lineTo(-3+q,Y(34));x2.lineTo(-3+q,Y(28));x2.lineTo(-9+q,Y(32));x2.lineTo(-7+q,Y(25));x2.lineTo(-13+q,Y(27));x2.lineTo(-9,Y(19));x2.quadraticCurveTo(-11,Y(10),-7,0);x2.fill()}
  x2.restore();
}
function sit(x,y,s,dir,t,col){ // perched, feet at x,y
  x2.save();x2.translate(x,y);x2.scale(s*dir,s);x2.fillStyle=col;
  x2.fillRect(-2,-8,1.6,8);x2.fillRect(3,-8,1.6,8);
  x2.beginPath();x2.moveTo(-25,-1);x2.lineTo(-21,-6);x2.quadraticCurveTo(-12,-22,2,-26);x2.quadraticCurveTo(13,-24,11,-13);x2.quadraticCurveTo(6,-4,-6,-6);x2.lineTo(-22,2);x2.fill();
  x2.translate(7,-25);x2.rotate(Math.sin(t*1.7+x)>.93?.35:0);x2.beginPath();x2.arc(0,-1,6.2,0,7);x2.fill();x2.beginPath();x2.moveTo(3,-6);x2.quadraticCurveTo(13,-5,16,1);x2.lineTo(4,3);x2.fill();
  x2.fillStyle=col=='#070304'?'#e8293f':'#0a0607';x2.beginPath();x2.arc(2.4,-2.4,1.15,0,7);x2.fill();x2.restore();
}
// crimson wherever a crow crosses the black disc
let disc={x:0,y:0,r:0};
function both(paint){paint('#070304');x2.save();x2.beginPath();x2.arc(disc.x,disc.y,disc.r,0,7);x2.clip();paint('#d3203a');x2.restore()}
const perch=[.06,.2,.47,.66,.93].map((u,i)=>({u,i,t0:0,from:null,d:i%2?-1:1}));
function perched(t){
  const el=$('title'),r=el.getBoundingClientRect(),fs=parseFloat(getComputedStyle(el).fontSize),y=r.top+fs*.135,S=clamp(fs/105,.62,1.5);
  for(const b of perch){
    if(t<DROP+1+b.i*.22)continue;
    if(!b.t0){b.t0=t;b.from=[W*(b.i%2?1.1:-.1),H*rnd(b.i+5)*.5]}
    const k=clamp((t-b.t0)/1.4),x=r.left+r.width*b.u;
    if(k<1){const e=k*k*(3-2*k),dx=x-b.from[0];b.d=dx>0?1:-1;
      both(c=>fly(mix(b.from[0],x,e),mix(b.from[1],y-16*S,e)-Math.sin(k*Math.PI)*H*.16,S*.95,(dx>0?0:Math.PI)+(k-.5)*b.d,t*17,c));continue}
    both(c=>sit(x,y,S,b.d,t,c));
    if(Math.hypot(mouse.px-x,mouse.py-y+16)<52){b.from=[x,y-16];let u,n=0;do u=.04+Math.random()*.92;while(n++<30&&(Math.abs(u-b.u)<.2||perch.some(o=>o!==b&&Math.abs(o.u-u)<.11)));b.u=u;b.t0=t}
  }
}
function crows(t,cx,cy,m,dive){
  x2.setTransform(D,0,0,D,0,0);x2.clearRect(0,0,W,H);const z0=m/760;
  if(t<12.2)for(let i=0;i<46;i++){ // across the moon
    const k=(t-1.2-rnd(i)*8.6)*(.13+.16*rnd(i+50));if(k<0||k>1.25)continue;
    const dp=rnd(i+99);fly(mix(W*1.12,-W*.15,k),cy+(rnd(i+20)-.5)*m*.75-Math.sin(k*3+i)*m*.09,mix(.28,1.5,dp**3)*z0,Math.PI+Math.cos(k*3+i)*.25,t*(9-3*dp)+i)}
  if(t>14&&t<22.6){ // circling, then swallowed by the pupil
    const p=ss(14,17,t),suck=clamp((t-20.4)/1.9)**2;
    for(let i=0;i<74;i++){const a=rnd(i)*TAU+(.34*(t-14)+.05*(t-14)**2)*(.8+.4*rnd(i+3))+dive*.55,r=mix(mix(W,m*(.56+.5*rnd(i+7)),p),0,suck);if(r<4)continue;
      fly(cx+Math.cos(a)*r*1.35,cy-Math.sin(a)*r*.8,mix(.4,1.25,rnd(i+31))*z0*(1-suck*.8),-a-Math.PI/2+suck*.9,(t+dive)*11+i,i%6?'#080304':'#3a070e')}}
  if(t>=DROP&&t<DROP+4)for(let i=0;i<150;i++){ // burst
    const k=(t-DROP)*(.55+.9*rnd(i+4)),a=rnd(i)*TAU+.25*k,r=m*.1+Math.hypot(W,H)*.62*k**1.15,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;
    if(x<-150||x>W+150||y<-150||y>H+150)continue;fly(x,y,(.3+2.6*k*rnd(i+9)+.4*k)*z0,a+.15,t*13+i)}
  if(t>24&&t<34.4){const k0=clamp((34.4-t)/.8);x2.globalAlpha=k0;
    for(let i=0;i<90;i++){const k=((t-24)*(.10+.14*rnd(i))+rnd(i+40))%1,x=(rnd(i+80)*1.2-.1)*W+Math.sin(k*9+i)*24,y=H*(1.05-k*1.1);x2.fillStyle=i%4?'#c01a26':'#ff6a4a';x2.globalAlpha=k0*Math.sin(k*Math.PI)*.85;x2.beginPath();x2.arc(x,y,(.7+2.1*rnd(i+3)**3)*z0*1.3,0,7);x2.fill()}
    x2.globalAlpha=k0;
    for(let i=0;i<26;i++){const k=((t-24)*(.13+.07*rnd(i))+rnd(i+60))%1,e=(1-k)**1.7,a=rnd(i+11)*TAU,x=W/2+Math.cos(a)*e*W*.75,y=H/2-.20*m+Math.sin(a)*e*H*.62;fly(x,y,(.1+1.5*e)*z0,Math.atan2(H/2-.20*m-y,W/2-x),t*12+i,'#050102')}
    x2.globalAlpha=1}
  if(t>DROP+1)perched(t);
  if(t>DROP+5){const c=(t-DROP)%13,j=Math.floor((t-DROP)/13);
    for(let i=0;i<4;i++){const k=(c-i*.5)/9;if(k>0&&k<1)both(c=>fly(mix(-60,W+60,k),H*(.12+.2*rnd(j+i))+Math.sin(k*8+i)*22,(.35+.2*rnd(i))*z0,Math.cos(k*8+i)*.25,t*8+i,c))}}
}

/* ---------- timeline ---------- */
let kick=0,last=0,wheelA=0,prev=performance.now();
const kanji=[...document.querySelectorAll('#kanji b')],cue=[18,19.5,21,33,36,39];
window.hold=null; // set to a time in seconds to freeze the opening there
function draw(){
  requestAnimationFrame(draw);
  const pn=performance.now(),dt=Math.min(.05,(pn-prev)/1000),idle=pn/1000;prev=pn;
  let t=window.hold??(playing?Math.max(0,now()):-1);if(calm&&t>=0)t=Math.max(t,OPEN+9);
  const raw=t,dive=clamp(raw-21,0,DIVE);t=raw-dive;
  if(t>=DROP&&!opened)reveal();
  if(opened)meter(dt);
  if(opened&&src&&cur===LIST.find(k=>k.id==='opening')&&!paused&&!busy&&ac.currentTime-began>66)next();
  if(opened&&scrollY>H)return;
  if(an&&playing){an.getByteFrequencyData(fd);const e=(fd[0]+fd[1]+fd[2])/765;kick=Math.max(kick-dt*3.2,clamp((e-last)*6));last=mix(last,e,.25);if(calm)kick=0}
  gz.x=mix(gz.x,mouse.x,.07);gz.y=mix(gz.y,mouse.y,.07);
  const m=Math.min(W,H),asp=W/H;
  let r=.25+.07*ss(0,11.3,t),C=[0,mix(.13,.03,ss(2,11,t))],eye=0,open=1,lum=t<0?.6:mix(.6,1,ss(0,2.5,t));
  if(t>=11.1){
    eye=ss(11.1,11.65,t);
    open=t<12?1.9*(1-ss(11.15,11.9,t)):1-Math.exp(-(t-12)*5)+.1*Math.exp(-(t-12)*3)*Math.sin((t-12)*16);
    r=.32-.03*ss(12,14,t)+.06*ss(14,21,t)+kick*.008;C=[0,.03];
    const beat=dive%1.5;r*=1+.75*ss(0,DIVE,dive)+(dive>0&&dive<DIVE?.10*Math.exp(-beat*5):0);open+=.16*dive;
    if(t>21){r*=1+26*clamp((t-21)/1.5)**3.2;open+=3*(t-21)}
  }
  const spin=t<12?0:(t-12)*.8+.28*Math.max(0,t-15)**2+dive*1.15,morph=ss(17.9,18.7,t);
  if(t>22.5&&t<DROP)lum=0;
  const after=t-DROP,wipe=after<0?0:after>3?9:.05+2.4*(1-Math.exp(-after*1.9))+after*.45;
  wheelA+=dt*(calm?0:.16+kick*1.3);
  const home=asp>1?{c:[asp*.5-.36,.07],r:.46}:{c:[.16,.5/asp-.62],r:.42};
  const realm=t>=24&&t<34.5;
  // drop resolution a little on slow machines
  if(playing&&dt>.027)slow++;else slow=Math.max(0,slow-1);if(slow>45&&quality>.55){quality*=.82;slow=0;size()}
  if(gl&&realm){
    const set=(k,v)=>gl.uniform1f(UR[k],v),s=t-24,rush=clamp((t-32.6)/1.9);gl.useProgram(P2);
    gl.viewport(0,0,cv.width,cv.height);gl.uniform2f(UR.R,cv.width,cv.height);gl.uniform1i(UR.K,0);
    set('T',idle%600);set('cam',s*.42+1.4*Math.exp(-s*1.6)*-1+3+5*rush**2.4);set('er',.205+.01*s+9*rush**4.2);set('kick',kick);set('fspin',s*.25+kick*.1+3*rush**2);
    set('eyes',ss(29.9,31.6,t));set('lum',(1-Math.exp(-s*2.2))*(1-ss(34.2,34.5,t))*(1+1.3*Math.exp(-s*2.5)));gl.drawArrays(gl.TRIANGLES,0,3);
  }else if(gl){gl.useProgram(P);
    const set=(k,v)=>gl.uniform1f(U[k],v),step=raw<21?0:Math.min(4,1+Math.floor(dive/1.5)),since=step?raw-21-(step-1)*1.5:0;
    set_(U,step,since);
    const g=after>0?.2:.1*(1-ss(20.5,21,t));
    gl.viewport(0,0,cv.width,cv.height);gl.uniform2f(U.R,cv.width,cv.height);gl.uniform2f(U.C,...C);gl.uniform2f(U.G,gz.x*g,gz.y*g);gl.uniform2f(U.FC,...home.c);
    set('T',calm?0:idle%600);set('r',r);set('open_',open);set('eye',eye);set('spin',spin);set('morph',morph);set('lum',lum);set('wipe',wipe);set('fall',ss(19.5,22.3,t)*1.3);set('kick',kick);
    set('FR',home.r*(after>=0?1+1.1*Math.exp(-after*2.6):1)+kick*.006);set('fspin',wheelA-(after>=0?5*Math.exp(-after*1.4):0));
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  disc={x:W/2+home.c[0]*m,y:H/2-home.c[1]*m,r:home.r*m};
  $('trap').style.opacity=ss(28.5,29.5,t)*(1-ss(32.4,33,t))*(.75+.25*Math.sin(idle*23));
  crows(t,W/2+C[0]*m,H/2-C[1]*m,m,dive);
  kanji.forEach((b,i)=>{const k=raw-cue[i],o=k<0?0:1-ss(.8,1.4,k);b.style.opacity=o;if(o)b.style.transform=(i%3==2?'translate(-50%,-50%) ':'')+`scale(${1+.5*Math.exp(-k*16)+.05*k})`});
}
if(calm){playing=true;wall=performance.now()-60000}
requestAnimationFrame(draw);
}
