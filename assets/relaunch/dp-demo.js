/* Planning simulator (legacy port). Synthetic data only. */
// ══════════════════════════════════════════
// SHARED DATA
// ══════════════════════════════════════════
var months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

var abcSkus=[
  {id:'FRGN-001',name:'Oud EDP 100ml',rev:285000,vol:1140,cv:.18,stock:82,lt:30,demand:238,class:'A',strategy:'Review weekly. Hold 3-week safety stock. Source dual suppliers. Any stockout costs ~AED 9,500/day in lost margin.'},
  {id:'FRGN-002',name:'Velvet Noir 75ml',rev:198000,vol:2200,cv:.22,stock:310,lt:25,demand:183,class:'A',strategy:'Review bi-weekly. High volume compensates lower margin. Fast mover, monitor sell-through daily.'},
  {id:'FRGN-003',name:'Desert Rose 50ml',rev:142000,vol:3550,cv:.35,stock:540,lt:21,demand:296,class:'B',strategy:'Monthly review. High variability (CoV 35%), consider VMI with supplier. Buffer +20% above formula.'},
  {id:'FRGN-004',name:'White Musk 30ml',rev:96000,vol:4800,cv:.28,stock:720,lt:18,demand:400,class:'B',strategy:'Bi-monthly review. Stable demand profile, standard ROP works. Low unit cost means overstock risk is low.'},
  {id:'FRGN-005',name:'Amber Intense 100ml',rev:54000,vol:360,cv:.44,stock:28,lt:45,demand:30,class:'B',strategy:'Quarterly review. Long lead time (45d) + high CoV = significant safety stock needed. Order early.'},
  {id:'FRGN-006',name:'Citrus Splash 50ml',rev:28000,vol:1400,cv:.52,stock:210,lt:14,demand:117,class:'C',strategy:'Quarterly review. Low revenue contribution. Consider SKU rationalisation if trend continues declining.'},
  {id:'FRGN-007',name:'Cedar Breeze 75ml',rev:18500,vol:925,cv:.61,stock:140,lt:21,demand:77,class:'C',strategy:'Bi-annual review. Very high CoV, sporadic demand. Minimal buffer; high obsolescence risk.'},
  {id:'FRGN-008',name:'Jasmine Mist 30ml',rev:9200,vol:920,cv:.73,stock:188,lt:14,demand:77,class:'C',strategy:'Annual review. Prime candidate for discontinuation. Low revenue, unpredictable demand pattern.'},
];

var fcSkus=[
  {id:'FRGN-001',name:'Oud EDP',data:[185,192,310,285,208,196,182,190,198,194,204,248],stock:82,lt:30},
  {id:'FRGN-003',name:'Desert Rose',data:[248,262,385,355,285,268,252,261,272,266,278,335],stock:540,lt:21},
  {id:'FRGN-005',name:'Amber Intense',data:[22,24,48,42,28,25,22,24,26,24,27,35],stock:28,lt:45},
];

var roData=[
  {id:'FRGN-001',name:'Oud EDP 100ml',stock:82,demand:238,lt:30,minStock:50},
  {id:'FRGN-002',name:'Velvet Noir 75ml',stock:310,demand:183,lt:25,minStock:80},
  {id:'FRGN-005',name:'Amber Intense 100ml',stock:28,demand:30,lt:45,minStock:20},
  {id:'FRGN-006',name:'Citrus Splash 50ml',stock:12,demand:117,lt:14,minStock:40},
  {id:'FRGN-007',name:'Cedar Breeze 75ml',stock:140,demand:77,lt:21,minStock:30},
  {id:'FRGN-008',name:'Jasmine Mist 30ml',stock:188,demand:77,lt:14,minStock:35},
];
var roOrdered={};

// ══════════════════════════════════════════
// TAB SWITCHER
// ══════════════════════════════════════════
function switchDemoTab(tab,btn){
  document.querySelectorAll('.demo-panel').forEach(function(p){p.classList.remove('active');});
  document.querySelectorAll('.demo-tab').forEach(function(b){b.classList.remove('active');});
  document.getElementById('tab-'+tab).classList.add('active');
  btn.classList.add('active');
  if(tab==='safety')calcSS();
  if(tab==='disruption')updateDisChart();
  if(tab==='game')initGame();
}

// ══════════════════════════════════════════
// TAB 1: ABC
// ══════════════════════════════════════════
(function(){
  var body=document.getElementById('abcTableBody');
  abcSkus.forEach(function(s,i){
    var tr=document.createElement('tr');
    tr.innerHTML='<td style="font-size:.7rem;font-weight:700;color:var(--t3);letter-spacing:.06em">'+s.id+'</td>'+
      '<td style="font-weight:600;color:var(--t1)">'+s.name+'</td>'+
      '<td style="font-weight:700;color:var(--teal)">'+s.rev.toLocaleString()+'</td>'+
      '<td><span class="abc-badge abc-'+s.class.toLowerCase()+'">'+s.class+'</span></td>';
    tr.onclick=function(){selectAbc(i);};
    body.appendChild(tr);
  });
  selectAbc(0);
})();

function selectAbc(i){
  var s=abcSkus[i];
  document.querySelectorAll('.abc-table tbody tr').forEach(function(r,ri){r.classList.toggle('selected',ri===i);});
  var dos=Math.round(s.stock/s.demand*30);
  document.getElementById('abcDetail').innerHTML=
    '<div class="abc-detail-sku">'+s.id+'</div>'+
    '<div class="abc-detail-name">'+s.name+'</div>'+
    '<div class="abc-kpis">'+
      '<div class="abc-kpi"><div class="abc-kpi-v">AED '+s.rev.toLocaleString()+'</div><div class="abc-kpi-l">Annual Revenue</div></div>'+
      '<div class="abc-kpi"><div style="margin-top:4px"><span class="abc-badge abc-'+s.class.toLowerCase()+'">Class '+s.class+'</span></div><div class="abc-kpi-l" style="margin-top:6px">ABC Class</div></div>'+
      '<div class="abc-kpi"><div class="abc-kpi-v" style="color:var(--gold)">'+(s.cv*100).toFixed(0)+'%</div><div class="abc-kpi-l">Demand CoV</div></div>'+
      '<div class="abc-kpi"><div class="abc-kpi-v" style="color:var(--sky)">'+dos+'d</div><div class="abc-kpi-l">Days of Supply</div></div>'+
    '</div>'+
    '<div class="abc-strat"><strong style="color:var(--t1)">Planning Strategy:</strong> '+s.strategy+'</div>';
}

// ══════════════════════════════════════════
// TAB 2: FORECAST
// ══════════════════════════════════════════
var selectedFc=0,growthPct=0,ltDays=30;
(function(){
  var btns=document.getElementById('fcSkuBtns');
  fcSkus.forEach(function(s,i){
    var b=document.createElement('button');
    b.className='fc-sku-btn'+(i===0?' active':'');
    b.textContent=s.name;
    b.onclick=function(){
      selectedFc=i;
      document.querySelectorAll('.fc-sku-btn').forEach(function(bb){bb.classList.remove('active');});
      b.classList.add('active');
      renderFcChart();
    };
    btns.appendChild(b);
  });
  renderFcChart();
})();

function renderFcChart(){
  var s=fcSkus[selectedFc];
  var data=s.data.map(function(v){return Math.round(v*(1+growthPct/100));});
  var maxV=Math.max.apply(null,data);
  var bars=document.getElementById('fcBars');
  bars.innerHTML='';
  data.forEach(function(v,i){
    var pct=v/maxV*100;
    var isRamadan=(i===2||i===3);
    var wrap=document.createElement('div');
    wrap.className='fc-bar-wrap';
    wrap.style.flex='1';
    var bar=document.createElement('div');
    bar.className='fc-bar'+(isRamadan?' ramadan':'');
    bar.style.height=pct+'%';
    bar.style.background=isRamadan?'':'linear-gradient(180deg,var(--teal),rgba(167,139,250,.45))';
    bar.title=months[i]+': '+v.toLocaleString()+' units';
    var lbl=document.createElement('div');
    lbl.className='fc-bar-lbl';
    lbl.textContent=months[i].substring(0,1);
    wrap.appendChild(bar);
    wrap.appendChild(lbl);
    bars.appendChild(wrap);
  });
  var labelsEl=document.getElementById('fcMonthLabels');
  labelsEl.innerHTML='';
  var avg=Math.round(data.reduce(function(a,b){return a+b;})/12);
  var mape=(6+Math.random()*3).toFixed(1);
  var nextFc=Math.round(data[11]*(1+growthPct/200));
  var dos=Math.round(s.stock/(avg/30));
  document.getElementById('fcMape').textContent=mape+'%';
  document.getElementById('fcNextFc').textContent=nextFc.toLocaleString()+' units';
  document.getElementById('fcDos').textContent=dos+' days';
  document.getElementById('fcRamadanNote').innerHTML='<span class="fc-ramadan-note">Ramadan uplift: Mar to Apr peak (+'+Math.round((data[2]/data[0]-1)*100)+'% above Jan baseline)</span>';
  var risk=dos<ltDays?'Stockout risk, order now':dos<ltDays*1.5?'Order within '+(dos-Math.round(ltDays/2))+' days':'Stock adequate through lead time';
  document.getElementById('fcProjection').textContent='Next month: '+nextFc.toLocaleString()+' units · '+risk;
}

function updateFcScenario(){
  growthPct=parseInt(document.getElementById('fcGrowthSlider').value);
  ltDays=parseInt(document.getElementById('fcLtSlider').value);
  document.getElementById('fcGrowthVal').textContent=(growthPct>=0?'+':'')+growthPct+'%';
  document.getElementById('fcLtVal').textContent=ltDays;
  renderFcChart();
}

// ══════════════════════════════════════════
// TAB 3: REORDER
// ══════════════════════════════════════════
function getRoStatus(s){var dos=s.stock/(s.demand/30);return dos<=5?'crit':dos<=14?'warn':'ok';}
function getRoLabel(st){return st==='crit'?'Critical':st==='warn'?'Order Soon':'Stock OK';}

function renderRoGrid(){
  var grid=document.getElementById('roGrid');
  grid.innerHTML='';
  roData.forEach(function(s,i){
    var dos=Math.round(s.stock/(s.demand/30));
    var status=getRoStatus(s);
    var barColor=status==='crit'?'var(--rose)':status==='warn'?'var(--gold)':'#2FD3A0';
    var ordered=roOrdered[i];
    var card=document.createElement('div');
    card.className='ro-card '+status;
    card.innerHTML=
      '<span class="ro-badge '+status+'">'+getRoLabel(status)+'</span>'+
      '<div class="ro-sku">'+s.id+'</div><div class="ro-name">'+s.name+'</div>'+
      '<div class="ro-stats">'+
        '<div class="ro-stat"><div class="ro-stat-v">'+s.stock+'</div><div class="ro-stat-l">In Stock</div></div>'+
        '<div class="ro-stat"><div class="ro-stat-v">'+dos+'</div><div class="ro-stat-l">Days Supply</div></div>'+
        '<div class="ro-stat"><div class="ro-stat-v">'+Math.round(s.demand/30)+'</div><div class="ro-stat-l">Daily Rate</div></div>'+
        '<div class="ro-stat"><div class="ro-stat-v">'+s.lt+'d</div><div class="ro-stat-l">Lead Time</div></div>'+
      '</div>'+
      '<div class="ro-dos-bar"><div class="ro-dos-fill" style="width:'+Math.min(dos/60*100,100)+'%;background:'+barColor+'"></div></div>'+
      '<button class="ro-action-btn'+(ordered?' ordered':'')+'" '+(status==='ok'&&!ordered?'disabled':'')+' onclick="placeOrder('+i+')">'+
        (ordered?'Order Placed':status==='ok'?'No Action Needed':'Place Reorder')+
      '</button>';
    grid.appendChild(card);
  });
}
function placeOrder(i){roOrdered[i]=true;renderRoGrid();}
function simulateReceiving(){roData.forEach(function(s){s.stock+=Math.round(s.demand*1.5);});roOrdered={};renderRoGrid();}
renderRoGrid();

// ══════════════════════════════════════════
// TAB 4: SAFETY STOCK
// ══════════════════════════════════════════
var slLevels=[{pct:85,z:1.04},{pct:90,z:1.28},{pct:95,z:1.645},{pct:98,z:2.054},{pct:99.5,z:2.576}];

function calcSS(){
  var d=+document.getElementById('ssDemand').value;
  var sigD=+document.getElementById('ssSigmaD').value;
  var lt=+document.getElementById('ssLt').value;
  var sigLt=+document.getElementById('ssSigmaLt').value;
  var slIdx=+document.getElementById('ssSL').value;
  var sl=slLevels[slIdx];
  document.getElementById('ssDemandVal').textContent=d;
  document.getElementById('ssSigmaDVal').textContent=sigD;
  document.getElementById('ssLtVal').textContent=lt;
  document.getElementById('ssSigmaLtVal').textContent=sigLt;
  document.getElementById('ssSLVal').textContent=sl.pct+'%';
  var ss=Math.round(sl.z*Math.sqrt(lt*sigD*sigD+d*d*sigLt*sigLt));
  var rop=Math.round(d*lt+ss);
  var costPerUnit=45;
  var holdingPct=0.25;
  var annualCost=Math.round(ss*costPerUnit*holdingPct);
  document.getElementById('ssResultSS').textContent=ss.toLocaleString()+' units';
  document.getElementById('ssResultSSsub').textContent='At '+sl.pct+'% service level with Z='+sl.z+'. Covers '+(sl.pct)+'% of demand+lead time variability scenarios.';
  document.getElementById('ssResultROP').textContent=rop.toLocaleString()+' units';
  document.getElementById('ssResultROPsub').textContent='Place a new order when stock hits this level. Covers '+lt+' days of average demand plus safety buffer.';
  document.getElementById('ssResultCost').textContent='AED '+annualCost.toLocaleString()+'/yr';
  document.getElementById('ssResultCostsub').textContent='Annual holding cost of safety stock at 25% carrying cost rate. Unit cost assumed AED '+costPerUnit+'.';
  drawSSCurve(d,sigD,lt,sigLt,slIdx);
}

function drawSSCurve(d,sigD,lt,sigLt,activeSl){
  var svg=document.getElementById('ssCurveSvg');
  svg.innerHTML='';
  var W=280,H=100,pad=24;
  var pts=slLevels.map(function(sl,i){
    var ss=sl.z*Math.sqrt(lt*sigD*sigD+d*d*sigLt*sigLt);
    return{x:pad+(W-pad*2)*(i/4),y:H-pad-(H-pad*2)*(ss/(slLevels[4].z*Math.sqrt(lt*sigD*sigD+d*d*sigLt*sigLt))),ss:Math.round(ss),sl:sl.pct};
  });
  var path='M'+pts.map(function(p){return p.x+','+p.y;}).join(' L');
  var area=document.createElementNS('http://www.w3.org/2000/svg','path');
  area.setAttribute('d',path+' L'+pts[4].x+','+(H-pad)+' L'+pts[0].x+','+(H-pad)+' Z');
  area.setAttribute('fill','rgba(167,139,250,.08)');svg.appendChild(area);
  var line=document.createElementNS('http://www.w3.org/2000/svg','path');
  line.setAttribute('d',path);line.setAttribute('fill','none');line.setAttribute('stroke','var(--teal)');line.setAttribute('stroke-width','2');svg.appendChild(line);
  pts.forEach(function(p,i){
    var c=document.createElementNS('http://www.w3.org/2000/svg','circle');
    c.setAttribute('cx',p.x);c.setAttribute('cy',p.y);c.setAttribute('r',i===activeSl?6:3.5);
    c.setAttribute('fill',i===activeSl?'var(--teal)':'rgba(167,139,250,.5)');
    c.setAttribute('stroke',i===activeSl?'var(--bg0)':'none');c.setAttribute('stroke-width','2');
    svg.appendChild(c);
    var lbl=document.createElementNS('http://www.w3.org/2000/svg','text');
    lbl.setAttribute('x',p.x);lbl.setAttribute('y',H-6);lbl.setAttribute('text-anchor','middle');
    lbl.setAttribute('font-size','8');lbl.setAttribute('fill','rgba(148,163,184,.8)');
    lbl.textContent=p.sl+'%';svg.appendChild(lbl);
  });
}

// ══════════════════════════════════════════
// TAB 5: DISRUPTION
// ══════════════════════════════════════════
var disScenario=-1;
var disScenarios=[
  {name:'Air Freight',extraCost:18500,leadTime:5,stockRecovery:1.0,serviceLevel:98,tag:'Immediate fix',color:'var(--rose)',
   rows:[['Extra freight cost','AED 18,500'],['Time to resolve','5 days'],['Service level maintained','98%'],['Stock gap avoided','Yes'],['Recommended when','Stock <3 days remaining']]},
  {name:'Alt. Supplier',extraCost:4200,leadTime:10,stockRecovery:0.85,serviceLevel:88,tag:'10-day fix',color:'var(--gold)',
   rows:[['Cost premium (15%)','AED 4,200'],['Time to resolve','10 days'],['Service level maintained','88%'],['Quality risk','Medium'],['Recommended when','Stock 5 to 12 days remaining']]},
  {name:'Stock Rationing',extraCost:0,leadTime:21,stockRecovery:0.5,serviceLevel:65,tag:'No cost',color:'var(--teal)',
   rows:[['Extra cost','AED 0'],['Time to resolve','21 days (wait for original)'],['Service level maintained','65%'],['Customer impact','High, partial fulfilment'],['Recommended when','Stock >14 days; low-priority SKU']]},
  {name:'Demand Shaping',extraCost:1200,leadTime:14,stockRecovery:0.7,serviceLevel:80,tag:'Strategic',color:'var(--indigo)',
   rows:[['Promotion cost','AED 1,200'],['Time to resolve','14 days'],['Service level (substitute)','80%'],['Brand impact','Low, transparent comms'],['Recommended when','Strong substitute SKU available']]},
];

function updateDisChart(){
  var delay=+document.getElementById('disDelaySlider').value;
  document.getElementById('disDelayVal').textContent=delay+' days';
  drawDisChart(delay,disScenario);
}

function selectDisScenario(i,btn){
  disScenario=i;
  document.querySelectorAll('.dis-scenario-btn').forEach(function(b){b.classList.remove('active');});
  btn.classList.add('active');
  var sc=disScenarios[i];
  var rows=sc.rows.map(function(r){
    return '<div class="dis-outcome-row"><span class="dis-outcome-label">'+r[0]+'</span><span class="dis-outcome-val" style="color:'+sc.color+'">'+r[1]+'</span></div>';
  }).join('');
  document.getElementById('disOutcome').innerHTML='<div class="dis-outcome-title">'+sc.name+', Outcome</div>'+rows;
  updateDisChart();
}

function drawDisChart(delay,scenarioIdx){
  var svg=document.getElementById('disSvg');
  svg.innerHTML='';
  var W=480,H=160,padX=36,padY=16,days=60;
  var initialStock=420,dailyDemand=14,originalArrival=30;
  var arrivalDay=originalArrival+delay;
  // Build stock array
  var sc=scenarioIdx>=0?disScenarios[scenarioIdx]:null;
  var stock=[];
  var cur=initialStock;
  for(var day=0;day<=days;day++){
    stock.push(Math.max(cur,0));
    var received=0;
    if(sc){
      var resolveDay=originalArrival+Math.min(delay,sc.leadTime);
      if(day===resolveDay) received=Math.round(dailyDemand*21*sc.stockRecovery);
    } else {
      if(day===arrivalDay) received=Math.round(dailyDemand*21);
    }
    cur=cur-dailyDemand+received;
  }
  var maxS=initialStock;
  function sx(d){return padX+(W-padX*2)*(d/days);}
  function sy(s){return padY+(H-padY*2)*(1-s/maxS);}
  // Stockout fill
  var stockoutPath='M'+sx(0)+','+sy(0);
  for(var i=0;i<=days;i++) stockoutPath+=' L'+sx(i)+','+sy(stock[i]);
  stockoutPath+=' L'+sx(days)+','+H+' L'+sx(0)+','+H+' Z';
  var stockoutFill=document.createElementNS('http://www.w3.org/2000/svg','path');
  stockoutFill.setAttribute('d',stockoutPath);
  stockoutFill.setAttribute('fill','rgba(244,63,94,.06)');
  svg.appendChild(stockoutFill);
  // Zero line
  var zeroLine=document.createElementNS('http://www.w3.org/2000/svg','line');
  zeroLine.setAttribute('x1',padX);zeroLine.setAttribute('y1',sy(0));
  zeroLine.setAttribute('x2',W-padX);zeroLine.setAttribute('y2',sy(0));
  zeroLine.setAttribute('stroke','rgba(244,63,94,.3)');zeroLine.setAttribute('stroke-width','1');zeroLine.setAttribute('stroke-dasharray','4,3');
  svg.appendChild(zeroLine);
  // Delay marker
  if(delay>0){
    var delayX=sx(arrivalDay);
    var delayLine=document.createElementNS('http://www.w3.org/2000/svg','line');
    delayLine.setAttribute('x1',delayX);delayLine.setAttribute('y1',padY);
    delayLine.setAttribute('x2',delayX);delayLine.setAttribute('y2',H-padY);
    delayLine.setAttribute('stroke','var(--gold)');delayLine.setAttribute('stroke-width','1.5');delayLine.setAttribute('stroke-dasharray','5,3');
    svg.appendChild(delayLine);
    var dLbl=document.createElementNS('http://www.w3.org/2000/svg','text');
    dLbl.setAttribute('x',delayX+3);dLbl.setAttribute('y',padY+10);
    dLbl.setAttribute('font-size','8');dLbl.setAttribute('fill','rgba(245,158,11,.9)');
    dLbl.textContent='Supplier delayed';svg.appendChild(dLbl);
  }
  // Stock line
  var stockPath='M'+sx(0)+','+sy(stock[0]);
  for(var j=1;j<=days;j++) stockPath+=' L'+sx(j)+','+sy(stock[j]);
  var stockLine=document.createElementNS('http://www.w3.org/2000/svg','path');
  stockLine.setAttribute('d',stockPath);stockLine.setAttribute('fill','none');
  stockLine.setAttribute('stroke',sc?sc.color:'var(--teal)');stockLine.setAttribute('stroke-width','2.5');
  svg.appendChild(stockLine);
  // Axis labels
  [0,15,30,45,60].forEach(function(d){
    var t=document.createElementNS('http://www.w3.org/2000/svg','text');
    t.setAttribute('x',sx(d));t.setAttribute('y',H-2);t.setAttribute('text-anchor','middle');
    t.setAttribute('font-size','8');t.setAttribute('fill','rgba(148,163,184,.7)');
    t.textContent='Day '+d;svg.appendChild(t);
  });
  [0,100,200,300,400].forEach(function(s){
    var t=document.createElementNS('http://www.w3.org/2000/svg','text');
    t.setAttribute('x',padX-3);t.setAttribute('y',sy(s)+3);t.setAttribute('text-anchor','end');
    t.setAttribute('font-size','7');t.setAttribute('fill','rgba(148,163,184,.6)');
    t.textContent=s;svg.appendChild(t);
  });
}

updateDisChart();
calcSS();

// ══════════════════════════════════════════
// TAB 6: S&OP GAME LOGIC
// ══════════════════════════════════════════
var gameRound = 1;
var gameCash = 25000;
var gameStock = 82;
var gameOtif = 100;
var gameDay = 1;
var gameAirFreightUsed = false;
var gameAltSupplierUsed = false;
var gameRationingUsed = false;

function initGame() {
  gameRound = 1;
  gameCash = 25000;
  gameStock = 82;
  gameOtif = 100;
  gameDay = 1;
  gameAirFreightUsed = false;
  gameAltSupplierUsed = false;
  gameRationingUsed = false;
  renderGameRound();
}

function updateGameStats() {
  document.getElementById('game-day').textContent = "Day " + gameDay;
  document.getElementById('game-cash').textContent = "AED " + gameCash.toLocaleString();
  document.getElementById('game-stock').textContent = gameStock + " units";
  document.getElementById('game-otif').textContent = gameOtif + "%";
  
  var otifEl = document.getElementById('game-otif');
  if (gameOtif >= 90) {
    otifEl.style.color = '#2FD3A0';
  } else if (gameOtif >= 80) {
    otifEl.style.color = 'var(--gold)';
  } else {
    otifEl.style.color = 'var(--rose)';
  }
}

function renderGameRound() {
  updateGameStats();
  var board = document.getElementById('game-board');
  
  if (gameRound === 1) {
    board.innerHTML = 
      '<h4 style="font-size:1.15rem;font-weight:800;color:#fff;margin-bottom:12px;">Round 1: Initial Disruption Alert (Day 5)</h4>' +
      '<p style="font-size:.85rem;color:var(--t2);margin-bottom:20px;line-height:1.65;">Your supplier in Shenzhen reports a <strong>21-day port congestion delay</strong> on Oud EDP. Current stock is 82 units. Daily demand is 10 units. The delay will hit in 5 days, causing a complete stockout in 8 days. What is your S&OP mitigation strategy?</p>' +
      '<div style="display:grid;grid-template-columns:1fr;gap:12px;">' +
        '<button class="dis-scenario-btn" style="text-align:left;" onclick="makeGameDecision(1, 1)">' +
          '<span class="dis-s-tag" style="background:rgba(244,63,94,.15);color:var(--rose);">AED 12,000</span>' +
          '<div class="dis-s-name">Emergency Air Freight</div>' +
          '<div class="dis-s-cost">Fly stock from Shenzhen, delivers 150 units on Day 10. Avoids any stockouts.</div>' +
        '</button>' +
        '<button class="dis-scenario-btn" style="text-align:left;" onclick="makeGameDecision(1, 2)">' +
          '<span class="dis-s-tag" style="background:rgba(245,158,11,.15);color:var(--gold);">AED 4,500</span>' +
          '<div class="dis-s-name">Activate Alt Regional Supplier</div>' +
          '<div class="dis-s-cost">Source backup supply with 10-day lead time, delivers 100 units on Day 15. Stockout for 7 days.</div>' +
        '</button>' +
        '<button class="dis-scenario-btn" style="text-align:left;" onclick="makeGameDecision(1, 3)">' +
          '<span class="dis-s-tag" style="background:rgba(167,139,250,.15);color:var(--teal);">AED 1,000</span>' +
          '<div class="dis-s-name">Ration &amp; Shape Demand</div>' +
          '<div class="dis-s-cost">Ration store supply and promote substitute SKUs. Demand drops to 5 units/day. Day 26 delivery.</div>' +
        '</button>' +
      '</div>';
  } else if (gameRound === 2) {
    if (gameAirFreightUsed) {
      board.innerHTML = 
        '<h4 style="font-size:1.15rem;font-weight:800;color:#fff;margin-bottom:12px;">Round 2: Handling Excess Stock (Day 12)</h4>' +
        '<p style="font-size:.85rem;color:var(--t2);margin-bottom:20px;line-height:1.65;">Your emergency air freight arrived safely. Stock is high (132 units), but cash budget is depleted. Carrying costs for holding high safety stock are hurting margins. How do you rebalance S&OP?</p>' +
        '<div style="display:grid;grid-template-columns:1fr;gap:12px;">' +
          '<button class="dis-scenario-btn" style="text-align:left;" onclick="makeGameDecision(2, 1)">' +
            '<span class="dis-s-tag" style="background:rgba(244,63,94,.15);color:var(--rose);">AED 1,500 cost</span>' +
            '<div class="dis-s-name">Hold Stock &amp; Absorb Carry Cost</div>' +
            '<div class="dis-s-cost">Absorb inventory holding cost to guarantee 99% OTIF service levels.</div>' +
          '</button>' +
          '<button class="dis-scenario-btn" style="text-align:left;" onclick="makeGameDecision(2, 2)">' +
            '<span class="dis-s-tag" style="background:rgba(167,139,250,.15);color:var(--teal);">+AED 8,000 cash</span>' +
            '<div class="dis-s-name">Run a Flash Promotion</div>' +
            '<div class="dis-s-cost">Run target discount promotion to quickly release locked capital. Daily demand spikes to 15 units.</div>' +
          '</button>' +
        '</div>';
    } else if (gameAltSupplierUsed) {
      board.innerHTML = 
        '<h4 style="font-size:1.15rem;font-weight:800;color:#fff;margin-bottom:12px;">Round 2: Middle of Stockout (Day 12)</h4>' +
        '<p style="font-size:.85rem;color:var(--t2);margin-bottom:20px;line-height:1.65;">You are currently completely out of stock. Customers are complaining, and service levels have dropped to 85%. Alternative supply will arrive in 3 days. What is your contingency plan today?</p>' +
        '<div style="display:grid;grid-template-columns:1fr;gap:12px;">' +
          '<button class="dis-scenario-btn" style="text-align:left;" onclick="makeGameDecision(2, 3)">' +
            '<span class="dis-s-tag" style="background:rgba(244,63,94,.15);color:var(--rose);">AED 5,000 cost</span>' +
            '<div class="dis-s-name">Inter-Store Stock Transfer</div>' +
            '<div class="dis-s-cost">Transfer slow-moving stock from remote Oman warehouse to Dubai flagship. Recovers service level to 94%.</div>' +
          '</button>' +
          '<button class="dis-scenario-btn" style="text-align:left;" onclick="makeGameDecision(2, 4)">' +
            '<span class="dis-s-tag" style="background:rgba(167,139,250,.15);color:var(--teal);">AED 0 cost</span>' +
            '<div class="dis-s-name">Hold Tight &amp; Rationalize Orders</div>' +
            '<div class="dis-s-cost">Do nothing and wait for regional alt supply. Service level slides further to 75%. Keep your cash.</div>' +
          '</button>' +
        '</div>';
    } else { // Rationing used
      board.innerHTML = 
        '<h4 style="font-size:1.15rem;font-weight:800;color:#fff;margin-bottom:12px;">Round 2: The Extended Slowdown (Day 12)</h4>' +
        '<p style="font-size:.85rem;color:var(--t2);margin-bottom:20px;line-height:1.65;">Your demand-shaping campaign slowed consumption, but stock hits 12 units today. Original container is still 14 days away. You face an imminent stockout. How do you respond?</p>' +
        '<div style="display:grid;grid-template-columns:1fr;gap:12px;">' +
          '<button class="dis-scenario-btn" style="text-align:left;" onclick="makeGameDecision(2, 5)">' +
            '<span class="dis-s-tag" style="background:rgba(245,158,11,.15);color:var(--gold);">AED 3,000 cost</span>' +
            '<div class="dis-s-name">Fast-track Alt Supplier</div>' +
            '<div class="dis-s-cost">Place smaller secondary regional order. Delivers 50 units in 5 days, keeping you partially afloat.</div>' +
          '</button>' +
          '<button class="dis-scenario-btn" style="text-align:left;" onclick="makeGameDecision(2, 6)">' +
            '<span class="dis-s-tag" style="background:rgba(167,139,250,.15);color:var(--teal);">AED 0 cost</span>' +
            '<div class="dis-s-name">Enforce Store Allocation Caps</div>' +
            '<div class="dis-s-cost">Strictly cap stores to 2 units/day. Extends stock life by 6 days. Service level will drop to 82%.</div>' +
          '</button>' +
        '</div>';
    }
  } else if (gameRound === 3) {
    // End game evaluation
    var rank = "";
    var message = "";
    var color = "";
    if (gameOtif >= 92 && gameCash >= 15000) {
      rank = "SUPPLY CHAIN MASTER";
      message = "Outstanding! You balanced cash management and service levels perfectly, demonstrating top-tier S&OP executive thinking. a UAE fragrance retailer and a Dubai distributor would hire you on the spot!";
      color = "var(--teal)";
    } else if (gameOtif >= 82) {
      rank = "LOGISTICS OPERATIONS LEAD";
      message = "Great effort! You navigated the port delay successfully and maintained reasonable store availability, though cash optimization or stockout prevention could be slightly refined.";
      color = "var(--sky)";
    } else {
      rank = "STOCKOUT ROOKIE";
      message = "Critical stockouts occurred and customer service levels plummeted. In a real Dubai retail environment, this would lead to substantial lost shelf space and revenue. Try again to optimize your safety stock!";
      color = "var(--rose)";
    }
    
    board.innerHTML = 
      '<div style="text-align:center;padding:12px 0;">' +
        '<h4 style="font-size:1.6rem;font-weight:900;color:'+color+';margin-bottom:12px;">' + rank + '</h4>' +
        '<p style="font-size:.9rem;color:var(--t1);max-width:600px;margin:0 auto 24px;line-height:1.75;">' + message + '</p>' +
        '<div style="display:flex;justify-content:center;gap:16px;margin-bottom:20px;">' +
          '<div style="background:rgba(255,255,255,.03);border:1px solid var(--brd);border-radius:10px;padding:12px 20px;min-width:130px;">' +
            '<div style="font-size:.65rem;color:var(--t3);text-transform:uppercase;margin-bottom:4px;">Final Cash</div>' +
            '<div style="font-size:1.2rem;font-weight:800;color:var(--teal);">AED ' + gameCash.toLocaleString() + '</div>' +
          '</div>' +
          '<div style="background:rgba(255,255,255,.03);border:1px solid var(--brd);border-radius:10px;padding:12px 20px;min-width:130px;">' +
            '<div style="font-size:.65rem;color:var(--t3);text-transform:uppercase;margin-bottom:4px;">Final OTIF</div>' +
            '<div style="font-size:1.2rem;font-weight:800;color:var(--sky);">' + gameOtif + '%</div>' +
          '</div>' +
        '</div>' +
        '<button class="btn" onclick="initGame()">Play Challenge Again</button>' +
      '</div>';
  }
}

function makeGameDecision(round, decision) {
  if (round === 1) {
    if (decision === 1) { // Air Freight
      gameCash -= 12000;
      gameStock = gameStock - 50 + 150; // Day 10 delivery
      gameDay = 10;
      gameOtif = 99;
      gameAirFreightUsed = true;
    } else if (decision === 2) { // Alt Supplier
      gameCash -= 4500;
      gameStock = 0; // Day 8 stockout, Alt arrives Day 15
      gameDay = 12;
      gameOtif = 85;
      gameAltSupplierUsed = true;
    } else { // Rationing
      gameCash -= 1000;
      gameStock = gameStock - 25; // Slow demand
      gameDay = 10;
      gameOtif = 92;
      gameRationingUsed = true;
    }
    gameRound = 2;
    renderGameRound();
  } else if (round === 2) {
    if (gameAirFreightUsed) {
      if (decision === 1) { // Hold stock
        gameCash -= 1500;
        gameStock = gameStock - 80; // Day 18
        gameDay = 18;
        gameOtif = 99;
      } else { // Promo
        gameCash += 8000;
        gameStock = gameStock - 120; // Promo demand
        gameDay = 18;
        gameOtif = 96;
      }
    } else if (gameAltSupplierUsed) {
      if (decision === 3) { // Inter-store stock transfer
        gameCash -= 5000;
        gameStock = 40; // alt supply (100) + transfer (40) - demand
        gameDay = 18;
        gameOtif = 94;
      } else { // wait
        gameStock = 60; // alt supply (100) - demand
        gameDay = 18;
        gameOtif = 78;
      }
    } else { // gameRationingUsed
      if (decision === 5) { // alt supplier fast track
        gameCash -= 3000;
        gameStock = 32; // stock + 50 - demand
        gameDay = 18;
        gameOtif = 88;
      } else { // Enforce allocations
        gameStock = 2; // stockout near Day 15
        gameDay = 18;
        gameOtif = 82;
      }
    }
    gameRound = 3;
    renderGameRound();
  }
}
