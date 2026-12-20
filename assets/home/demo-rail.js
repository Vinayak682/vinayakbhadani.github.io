
(function(){
const BASE="assets/demos/";
const D=[
 {id:"dubai-property-atlas",d:"0:08",e:"Property Data",c:"Every DLD residential project in Dubai, on one map",
  t:"Dubai Property Atlas",pr:"Open the live atlas",h:"https://dubai-property-atlas.vercel.app/",cta:"Open the live atlas",
  tg:["MapLibre","DLD open data","Python","JS"],
  k:["Every DLD residential project in Dubai on one map: <strong>1,892 projects</strong> from the DLD status register (15 Dec 2026).",
     "Each project carries <strong>real DLD sale prices and rents</strong>.",
     "Open a tower and walk it <strong>floor by floor, down to the unit</strong>.",
     "Built with MapLibre, DLD open data, Python and JS."]},
 {id:"safety-stock",d:"1:03",e:"Safety Stock",c:"One field changed the buffer by 4.6×",
  t:"The term everyone drops",pr:"Run the calculator",h:"supply-chain-calculators.html",cta:"Open the calculator",
  k:["The full formula is <strong>Z × √(LT·σ<sub>d</sub>² + D²·σ<sub>LT</sub>²)</strong>. Most planning systems only ever populate the first term.",
     "With lead-time variability set to zero, the assumption baked into most systems, the calculator returns <strong>879 units</strong>.",
     "Set it to the six days that lane actually swings, and the same inputs return <strong>4,056 units</strong>. Days of cover go 2.2 → 10.1.",
     "Same service level, same demand. <strong>Reducing lead-time variance cuts safety stock faster than reducing lead time itself.</strong>"]},
 {id:"risk-pooling",d:"0:53",e:"Network Design",c:"Six buffers, or one",
  t:"Risk pooling, priced",pr:"Open the optimizer",h:"multi-echelon-inventory-optimizer.html",cta:"Open the optimizer",
  k:["Decentralised, every node buffers against the full 30-day China lead time on its own: <strong>97 units, AED 4,365</strong> of capital.",
     "Nobody is wrong individually. Each node protects itself correctly. They are just all protecting against the same variability, separately.",
     "Pool it into the JAFZA hub and the network needs <strong>83 units, AED 3,735</strong>.",
     "Service level never moves. Pooling scales with the <strong>square root of the number of locations</strong>, not the count."]},
 {id:"demand-to-delivery",d:"0:55",e:"Process Architecture",c:"27 steps, 8 functions, 3 that break",
  t:"Demand to delivery, drawn",pr:"Open the flow map",h:"demand-to-delivery-flow.html",cta:"Open the flow map",
  k:["Ask five people to name your demand-to-delivery chain and you get five different chains. That <em>is</em> the root cause of most escalations.",
     "Every one of the 27 steps carries its owner, inputs, outputs, lead time, and <strong>how it fails</strong>.",
     "On “Finalise Demand Plan” the failure mode reads: a plan agreed but not binding. <strong>If it can be overridden downstream without a decision log, everything after it is theatre.</strong>",
     "You cannot fix a process you have never drawn."]},
 {id:"ml-forecasting",d:"1:00",e:"Forecasting",c:"Demand is a function of decisions",
  t:"Price, media and calendar as features",pr:"Open the engine",h:"ml-demand-forecasting.html",cta:"Open the forecasting engine",
  k:["The engine reads <strong>price elasticity, marketing spend and the GCC seasonal calendar</strong> as live features rather than extrapolating history.",
     "Put a <strong>25% discount</strong> on the line and elasticity moves volume. A statistical forecast trained on history alone cannot see a commercial decision coming.",
     "Add <strong>AED 20K</strong> of media and land it in <strong>Ramadan</strong>, and three commercial levers are moving at once.",
     "Error rises as the scenario gets more volatile, and that is honest: the model is pricing uncertainty it can actually name."]},
];

const rail=document.getElementById('dm-rail');
if(!rail) return;
rail.innerHTML=D.map((b,i)=>`
  <button class="dm-card" data-i="${i}" aria-label="Play demo: ${b.t}">
    <span class="dm-media">
      <img src="${BASE}${b.id}.jpg" alt="" loading="lazy" width="960" height="540">
      <video muted loop playsinline preload="none" data-src="${BASE}${b.id}.mp4" aria-hidden="true"></video>
      <span class="dm-scrim"></span>
      <span class="dm-live"><span class="dm-dot"></span>Live tool</span>
      <span class="dm-dur">${b.d}</span>
      <span class="dm-play"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>
      <span class="dm-cap">
        <span class="dm-claim">${b.c}</span>
        <span class="dm-proof">${b.pr} →</span>${b.tg?`
        <span class="dm-tags">${b.tg.map(x=>`<span>${x}</span>`).join('')}</span>`:''}
      </span>
    </span>
  </button>`).join('');

if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  let cur=null;
  const stop=c=>{const v=c.querySelector('video');v.pause();c.classList.remove('dm-on')};
  rail.querySelectorAll('.dm-card').forEach(card=>{
    const v=card.querySelector('video');
    const go=()=>{
      if(cur&&cur!==card)stop(cur);
      if(!v.src)v.src=v.dataset.src;
      v.currentTime=0;v.play().then(()=>card.classList.add('dm-on')).catch(()=>{});
      cur=card;
    };
    card.addEventListener('mouseenter',go);
    card.addEventListener('focus',go);
    card.addEventListener('mouseleave',()=>stop(card));
    card.addEventListener('blur',()=>stop(card));
  });
}

const prev=document.getElementById('dm-prev'),next=document.getElementById('dm-next');
const step=()=>(rail.querySelector('.dm-card')?.offsetWidth||420)+20;
prev.onclick=()=>rail.scrollBy({left:-step(),behavior:'smooth'});
next.onclick=()=>rail.scrollBy({left:step(),behavior:'smooth'});
const sync=()=>{prev.disabled=rail.scrollLeft<8;next.disabled=rail.scrollLeft>rail.scrollWidth-rail.clientWidth-8};
rail.addEventListener('scroll',sync,{passive:true});sync();

const th=document.getElementById('dm-theater'),tv=document.getElementById('dm-tvid');
let last=null;
function open(i){
  const b=D[i];last=document.activeElement;
  tv.src=BASE+b.id+'.mp4';tv.poster=BASE+b.id+'.jpg';
  document.getElementById('dm-teyebrow').textContent=b.e;
  document.getElementById('dm-ttitle').textContent=b.t;
  document.getElementById('dm-take').innerHTML=b.k.map(x=>`<li>${x}</li>`).join('');
  const cta=document.getElementById('dm-tcta');
  cta.href=b.h;document.getElementById('dm-tctatext').textContent=b.cta;
  if(/^https?:/.test(b.h)){cta.target='_blank';cta.rel='noopener'}else{cta.removeAttribute('target');cta.removeAttribute('rel')}
  th.classList.add('dm-open');document.body.style.overflow='hidden';
  tv.play().catch(()=>{});document.getElementById('dm-tclose').focus();
  if(window.gtag)gtag('event','demo_open',{event_category:'engagement',event_label:b.t});
}
function close(){
  th.classList.remove('dm-open');tv.pause();tv.removeAttribute('src');tv.load();
  document.body.style.overflow='';if(last)last.focus();
}
rail.addEventListener('click',e=>{const c=e.target.closest('.dm-card');if(c)open(+c.dataset.i)});
document.getElementById('dm-tclose').onclick=close;
th.addEventListener('click',e=>{if(e.target===th)close()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&th.classList.contains('dm-open'))close()});
})();
