
document.addEventListener('DOMContentLoaded',function(){
const BASE="assets/briefs/";
const B=[
 {id:"01-c-class-trap",d:"1:57",p:"Inventory",c:"Your ABC analysis is hiding your best product",t:"The C-Class Trap",pr:"Read the breakdown",h:"abc-classification-seasonal-index-trap.html",cta:"Read the full breakdown",
  k:["ABC ranks by <strong>annual consumption value</strong>: annual usage multiplied by unit cost. It is completely blind to demand <strong>pattern</strong>. That is what XYZ measures.",
     "A high-value SKU selling 1 to 2 units a month gets classed C, then sells 18 in National Day week. Half its annual demand, invisible to a flat seasonal index.",
     "<strong>CZ is the most dangerous quadrant in the matrix</strong>: high variability, low annual-consumption-value rank, almost never managed separately.",
     "Fix: segment on ABC <em>and</em> XYZ. Nine zones, event-driven replenishment on the GCC calendar."]},
 {id:"03-red-sea-math",d:"2:16",p:"Supply Chain Risk",c:"+14 days is not a delay",t:"The Red Sea Math",pr:"Read the breakdown",h:"red-sea-rerouting-planning-math.html",cta:"Read the full breakdown",
  k:["Rates rose ~323% and Cape routing added ~14 days, but the transit time is not the expensive part.",
     "14 extra days is <strong>14 days of inventory permanently on water</strong>. Cash converted to floating stock, not returned while the routing holds.",
     "Safety stock scales with the <strong>standard deviation</strong> of lead time, not the mean. A lane swinging 38 to 52 days costs more buffer than a stable 52-day lane.",
     "<strong>Slow and predictable beats fast and erratic.</strong> Chase consistency before speed."]},
 {id:"04-state-your-level",d:"1:29",p:"Forecast Accuracy",c:"“95% accuracy”? Ask one question",t:"State Your Level",pr:"Run the MAPE calculator",h:"supply-chain-calculators.html",cta:"Run the MAPE calculator",
  k:["Accuracy is 100 − MAPE, and <strong>MAPE at category-month is structurally better than at SKU-week</strong>. Item noise cancels when you aggregate.",
     "Same business, same data, wildly different number. Without the level, the claim means nothing.",
     "A <strong>percentage-point gain</strong> on the accuracy scale is not the same as a <strong>percentage reduction</strong> in error. Those get blurred constantly.",
     "State three things every time: the metric, the aggregation level, the time bucket."]},
 {id:"05-sop-meeting",d:"1:47",p:"S&OP Process",c:"A 3-hour meeting with no decision isn’t a meeting",t:"Fix the S&OP Cycle",status:"Illustrative operating design",note:"The 45-minute executive meeting in this brief is a target operating design, not a documented employer outcome. Compare the complete four-week governance model in the linked playbook.",pr:"Open the playbook",h:"sop-process-playbook.html",cta:"Open the S&OP playbook",
  k:["Most S&amp;OP cycles fail on one thing: <strong>the pack arrives in the room instead of before it</strong>.",
     "So 90 minutes get burned aligning on what the numbers are, and there is no energy left to decide anything.",
     "The 4-week cycle: data &amp; demand → supply review → <strong>pre-S&amp;OP reconciliation where gaps close</strong> → executive S&amp;OP, decisions only.",
     "The executive meeting exists to decide what pre-S&amp;OP could not close. Everything else is a failure of the prior three weeks."]},
 {id:"06-safety-stock",d:"1:42",p:"Safety Stock",c:"9 of 10 safety stock numbers are wrong",t:"Half a Formula",status:"Technical explainer",note:"A method demonstration using Greasley's combined-variability model. It explains the maths and links to a calculator; it does not present an employer outcome.",pr:"Run the calculator",h:"supply-chain-calculators.html",cta:"Run the safety stock calculator",
  k:["Most teams use <strong>Z × σ<sub>demand</sub> × √LT</strong>, which quietly assumes lead time is constant.",
     "On a China → Jebel Ali lane, lead time is the least constant thing you own.",
     "The full formula needs both terms: demand variability during lead time <strong>and</strong> demand × lead-time variability.",
     "The lever nobody pulls: <strong>reducing lead-time variance cuts safety stock faster than reducing the average</strong>."]},
 {id:"07-ai-exceptions",d:"2:05",p:"AI × Supply Chain",c:"AI won’t replace planners. It deletes 6 hours a day.",t:"The Exception Brain",pr:"Open the copilot",h:"ai-supply-chain-copilot.html",cta:"Open the AI copilot",
  k:["Planners are paid to <strong>decide</strong> exceptions, not find them, yet finding them consumes the day.",
     "Tens of thousands of events a month means teams triage by <strong>whoever shouts loudest</strong>, not by cost.",
     "An exception brain reads every event and <strong>ranks disruptions by revenue impact</strong>. Five things that matter, not five thousand that might.",
     "Human supervises agents: the agent detects and ranks, the human judges and negotiates. The boring half gets deleted."]},
 {id:"08-six-warehouses",d:"1:57",p:"Network Design",c:"6 warehouses, same safety stock: you paid 6 times",t:"Risk Pooling",pr:"Open the optimizer",h:"multi-echelon-inventory-optimizer.html",cta:"Open the network optimizer",
  k:["Centralise and the demand variability of independent locations <strong>partially cancels</strong>.",
     "Network buffer scales with the <strong>square root of the number of locations</strong>, not the count. Six locations need about 2.45 buffers, not six.",
     "But centralising adds outbound lead time to the store. It is a two-dial decision, not a slogan.",
     "GCC answer: <strong>central JAFZA hub holds the pooled buffer</strong>, regional nodes hold cycle stock plus thin cover. ~25% lower carrying cost at 98% service."]},
 {id:"09-seven-vendors",d:"2:10",p:"Cost Reduction",c:"We didn’t negotiate harder",t:"7 Vendors Became 3",status:"Historical case narrative",note:"Resume-backed outcomes from these import operations are 20% fewer freight errors and 25% better on-time delivery. The 30% air-freight-cost and 98% documentation figures spoken in the earlier film remain contextual case claims, not current headline proof.",pr:"Open the scorecard",h:"supply-chain-scorecard.html",cta:"Open the supply chain scorecard",
  k:["Seven partners on China → MENA/GCC lanes meant every one got a slice too small to earn a real rate.",
     "<strong>Consolidate to three</strong>: volume per partner triples, rates move, and accountability finally has a name.",
     "<strong>Most air freight is not urgent. It is late.</strong> Fix the planning horizon and much of it moves to sea without touching service.",
     "Scorecards where performance affects next quarter’s allocation. In my documented import operations, the outcome was <strong>20% fewer freight errors and 25% better OTD</strong>."]},
 {id:"10-build-the-thing",d:"2:10",p:"Career",c:"The hiring gap isn’t planners who know Excel",t:"Build the Thing",pr:"See all 17 projects",h:"#projects",cta:"See all 17 live projects",
  k:["The old split: domain people who cannot build, engineers who do not know what safety stock protects against. Both ship half a solution.",
     "You no longer need a data team to ship a planning tool. <strong>One planner who understands S&amp;OP and can wire an API</strong> ships it in a week.",
     "Seventeen live projects: S&amp;OP copilot, GCC surge forecaster, multi-echelon optimiser, OTIF platform on 36K+ events, ReAct agent.",
     "<strong>Domain depth + build capability</strong> is the combination nobody is hiring for yet."]},
 {id:"11-27-steps",d:"1:46",p:"Process Architecture",c:"27 steps. 3 always break.",t:"Demand to Delivery",pr:"Open the flow map",h:"demand-to-delivery-flow.html",cta:"Open the 27-step flow",
  k:["Ask five people to name your demand-to-delivery chain and you get five different chains. That <em>is</em> the root cause.",
     "<strong>Break 1</strong>: forecast to supply plan. The number changes and nobody logs who or why. Forecast accountability dies there.",
     "<strong>Break 2</strong>: customs. 98% document accuracy sounds fine until you realise the 2% is holding a container.",
     "<strong>Break 3</strong>: last mile. Stock is “in the network” and still not sellable. Availability is measured at the shelf."]}
];

/* Every brief is listed, in the order above. Those carrying a target design
   or a technical demonstration rather than a live operating outcome declare
   it through `status` and `note`. */

const rail=document.getElementById('ev-index');
if(!rail) return;

const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
  .replace(/>/g,'&gt;').replace(/"/g,'&quot;');

/* Every brief is listed. The three-card rail hid seven of these behind
   arrows that had nothing to scroll, and the posters only repeated the
   claim already written beneath them. */
rail.innerHTML=B.map((b,i)=>`
  <article class="ev-row" data-i="${i}">
    <h3 style="margin:0">
      <button type="button" class="ev-head" id="ev-head-${i}"
              aria-expanded="false" aria-controls="ev-panel-${i}">
        <span class="ev-slug">${esc(b.p)}<b>${esc(b.d)}</b></span>
        <span>
          <span class="ev-claim">${esc(b.c)}</span>
          <span class="ev-thesis">${b.k[0]}</span>
          ${b.status?`<span class="ev-status">${esc(b.status)}</span>`:''}
        </span>
        <span class="ev-chev" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 9l6 6 6-6"/></svg></span>
      </button>
    </h3>
    <div class="ev-panel" id="ev-panel-${i}" role="region" aria-labelledby="ev-head-${i}">
      <div class="ev-panelin"><div class="ev-inner">
        <ul class="ev-take">${b.k.slice(1).map(x=>`<li>${x}</li>`).join('')}</ul>
        ${b.note?`<p class="ev-note">${esc(b.note)}</p>`:''}
        <div class="ev-acts">
          <button type="button" class="ev-watch" data-watch="${i}"
                  aria-haspopup="dialog" aria-controls="bf-theater">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            Watch the ${esc(b.d)} film
          </button>
          <a class="ev-open-tool" href="${esc(b.h)}">${esc(b.cta)}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </a>
        </div>
      </div></div>
    </div>
  </article>`).join('');

document.getElementById('bf-count').textContent=
  B.length+' positions · '+B.filter(b=>b.status).length+' carry an evidence label';

/* One row open at a time: a long list where everything expands turns into
   a wall no one reads. */
function setRow(row,on){
  const p=row.querySelector('.ev-panel'),inner=row.querySelector('.ev-inner');
  row.classList.toggle('ev-open',on);
  row.querySelector('.ev-head').setAttribute('aria-expanded',on?'true':'false');
  if(on){
    p.style.height=inner.getBoundingClientRect().height+'px';
    p.addEventListener('transitionend',function done(e){
      if(e.propertyName!=='height')return;
      p.removeEventListener('transitionend',done);
      /* Guarded: if this row was closed again before the open transition
         finished, the late event must not spring it back open. */
      if(row.classList.contains('ev-open'))p.style.height='auto';
    });
  }else{
    p.style.height=p.getBoundingClientRect().height+'px';
    requestAnimationFrame(()=>{p.style.height='0px'});
  }
}
rail.addEventListener('click',e=>{
  const head=e.target.closest('.ev-head');
  if(!head)return;
  const row=head.closest('.ev-row'),wasOpen=row.classList.contains('ev-open');
  rail.querySelectorAll('.ev-row.ev-open').forEach(r=>setRow(r,false));
  if(!wasOpen){
    setRow(row,true);
    if(window.gtag)gtag('event','brief_expand',{event_category:'engagement',event_label:B[+row.dataset.i].t});
  }
});

const th=document.getElementById('bf-theater'),tv=document.getElementById('bf-tvid');
let last=null,inerted=[];
const focusable=()=>[...th.querySelectorAll('a[href],button:not([disabled]),video[controls],[tabindex]:not([tabindex="-1"])')].filter(el=>!el.hidden);
function isolatePage(on){
  if(on){
    var branch=th;inerted=[];
    while(branch&&branch!==document.body){
      [...branch.parentElement.children].filter(el=>el!==branch&&!el.hasAttribute('inert')).forEach(el=>{
        el.setAttribute('inert','');inerted.push(el);
      });
      branch=branch.parentElement;
    }
  }else{
    inerted.forEach(el=>el.removeAttribute('inert'));inerted=[];
  }
}
th.addEventListener('keydown',e=>{
  if(e.key!=='Tab'||!th.classList.contains('bf-open'))return;
  const items=focusable();if(!items.length)return;
  const first=items[0],lastItem=items[items.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();lastItem.focus()}
  else if(!e.shiftKey&&document.activeElement===lastItem){e.preventDefault();first.focus()}
});
function open(i){
  const b=B[i];last=document.activeElement;
  document.getElementById('bf-track').src=BASE+b.id+'.en.vtt';
  tv.src=BASE+b.id+'.mp4';tv.poster=BASE+b.id+'.jpg';tv.load();
  tv.setAttribute('aria-label',b.t+' planning brief');
  document.getElementById('bf-teyebrow').textContent=b.p+' brief';
  document.getElementById('bf-ttitle').textContent=b.t;
  /* Only the briefs carrying a target design or a technical demonstration
     have a note. The rest must not render an empty evidence rule. */
  const ev=document.getElementById('bf-evidence');
  ev.textContent=b.note||'';ev.hidden=!b.note;
  document.getElementById('bf-take').innerHTML=b.k.map(x=>`<li>${x}</li>`).join('');
  const cta=document.getElementById('bf-tcta');
  cta.href=b.h;document.getElementById('bf-tctatext').textContent=b.cta;
  th.classList.add('bf-open');document.body.style.overflow='hidden';isolatePage(true);
  tv.play().catch(()=>{});document.getElementById('bf-tclose').focus();
  if(window.gtag)gtag('event','brief_open',{event_category:'engagement',event_label:b.t});
}
function close(){
  if(!th.classList.contains('bf-open'))return;
  th.classList.remove('bf-open');tv.pause();tv.removeAttribute('src');tv.load();
  document.body.style.overflow='';isolatePage(false);
  if(last)last.focus();
}
rail.addEventListener('click',e=>{
  const w=e.target.closest('[data-watch]');
  if(w)open(+w.getAttribute('data-watch'));
});
document.getElementById('bf-tclose').onclick=close;
document.getElementById('bf-tcta').addEventListener('click',close);
th.addEventListener('click',e=>{if(e.target===th)close()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&th.classList.contains('bf-open'))close()});
});
