// Hub filters, game of the day, recently played, and the player on each game page.
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||[]}catch{return[]}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const tiles=$$('.tile');
if($('#grid')){
  // a different game every day, the same one for everybody
  const d=new Date(),n=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5),t=tiles[n*7%tiles.length],today=$('#today');
  today.href=t.href;today.querySelector('img').src=t.querySelector('img').src;today.querySelector('img').alt=t.querySelector('img').alt;today.querySelector('b').textContent=t.querySelector('b').textContent;
  let genre='',touch=false;
  const recent=read('zt_recent'),faves=read('zt_faves');
  const apply=()=>{const q=$('#q').value.trim().toLowerCase();let c=0;
    for(const t of tiles){const s=t.dataset.slug,ok=(!genre||(genre==='recent'?recent.includes(s):genre==='faves'?faves.includes(s):t.dataset.genre===genre))&&(!touch||t.dataset.touch)&&(!q||t.textContent.toLowerCase().includes(q));t.hidden=!ok;c+=ok}
    document.body.classList.toggle('filtered',!!(genre||touch||q));$('#count').textContent=c===tiles.length?'':c?c+(c===1?' game':' games'):'No games match. Try another word or genre.'};
  for(const b of $$('.tools button[data-g]')){
    if(b.dataset.g==='recent'&&!recent.length||b.dataset.g==='faves'&&!faves.length)b.hidden=true;
    b.onclick=()=>{genre=b.dataset.g;for(const o of $$('.tools button[data-g]'))o.setAttribute('aria-pressed',o===b);apply()}}
  $('#touch').onclick=e=>{touch=!touch;e.currentTarget.setAttribute('aria-pressed',touch);apply()};
  $('#q').oninput=apply;
  $('#rand').onclick=()=>{location.href=tiles[Math.floor(Math.random()*tiles.length)].href};
}
if($('#stage')){
  const stage=$('#stage'),slug=stage.dataset.slug,poster=$('#poster'),small=matchMedia('(max-width:860px),(pointer:coarse)');
  let frame=null;
  const full=on=>document.body.classList.toggle('full',on);
  const play=()=>{if(!frame){frame=document.createElement('iframe');frame.title=stage.dataset.title;frame.allow='fullscreen; autoplay; gamepad';frame.src='play/'+slug+'.html';frame.onload=()=>frame.contentWindow.focus();stage.append(frame);poster.hidden=true;
      const r=read('zt_recent').filter(x=>x!==slug);r.unshift(slug);write('zt_recent',r.slice(0,12))}
    playing=true;if(small.matches)full(true);else stage.scrollIntoView({block:'nearest'});frame.focus()};
  poster.onclick=play;
  // Some games cancel the click that would normally give them the keyboard, so hand it over ourselves.
  // From Play until you click elsewhere on the page, scroll keys belong to it.
  let playing=false;
  const loose=()=>[frame,document.body,null].includes(document.activeElement),hand=()=>{if(frame&&playing&&loose()&&document.hasFocus()&&!frame.contentDocument?.hasFocus()){frame.focus({preventScroll:true});frame.contentWindow.focus()}};
  setInterval(hand,250);
  addEventListener('blur',()=>setTimeout(()=>{if(frame&&document.activeElement===frame)playing=true}));
  addEventListener('pointerdown',e=>{if(!e.target.closest('#stage,.bar'))playing=false});
  addEventListener('keydown',e=>{if(frame&&playing&&loose()){if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageDown','PageUp'].includes(e.key))e.preventDefault();hand()}});
  $('#restart').onclick=()=>{if(frame){frame.remove();frame=null}play()};
  $('#fs').onclick=async()=>{play();try{await stage.requestFullscreen();frame.focus()}catch{full(true)}};
  $('#close').onclick=()=>full(false);
  const fav=$('#fave'),show=()=>{const on=read('zt_faves').includes(slug);fav.textContent=on?'Saved to favourites':'Add to favourites';fav.setAttribute('aria-pressed',on)};
  fav.onclick=()=>{const f=read('zt_faves');write('zt_faves',f.includes(slug)?f.filter(x=>x!==slug):[slug,...f]);show()};show();
}
}
