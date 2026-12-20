
(function(){
  var vid=document.getElementById('vidPlayer');
  var overlay=document.getElementById('vidOverlay');
  var wrap=document.getElementById('vidWrap');
  var deck=document.getElementById('vidDeck');
  var exitBtn=document.getElementById('vidExit');
  if(!vid||!deck) return;

  /* Phones get the vertical cut: a 9:16 film fills roughly three times the
     screen a letterboxed 16:9 one does, and it is the shape phones expect.
     Desktop keeps the landscape film, which fits the layout. They are
     different scripts, so each brings its own chapters and transcript. */
  var PHONE=window.matchMedia('(max-width: 820px)').matches;
  var FILM=PHONE?{
    src:'./gcc-supply-chain-operating-system-vertical.mp4',
    poster:'./gcc-operating-system-vertical-poster.jpg',
    ratio:'9 / 16', dur:'1 min 25 sec', vtt:null,   // captions are burned into this cut
    title:'The GCC Supply Chain Operating System',
    sub:'Vinayak Bhadani &nbsp;·&nbsp; Four pillars: retail scale, governance, inventory science, measurable scale',
    suite:'vidSuiteVertical'
  }:{
    src:'./three-layer-supply-chain-operating-system.mp4',
    poster:'./three-layer-operating-system-poster.jpg',
    ratio:'16 / 9', dur:'2 min 25 sec', vtt:'./three-layer-supply-chain-operating-system.en.vtt',
    title:'The Three-Layer Supply Chain Operating System',
    sub:'Vinayak Bhadani &nbsp;·&nbsp; Physical, digital and governance layers into one operating plan',
    suite:'vidSuiteLandscape'
  };

  var srcEl=vid.querySelector('source'), trackEl=vid.querySelector('track');
  vid.setAttribute('aria-label',FILM.title+', presented by Vinayak Bhadani');
  wrap.style.aspectRatio=FILM.ratio;
  /* The film URL is deliberately withheld until a person activates a watch
     control. Posters and transcripts remain available without downloading a
     12-20MB MP4 during the initial mobile page journey. */
  function dressTrack(t){
    if(!t)return;
    if(!FILM.vtt){t.remove();return}  // burned-in captions would otherwise double up
    t.setAttribute('src',FILM.vtt);
    /* default only counts while the parser is building the element, so a track
       dressed this late stays disabled and never loads its cues. Turning the
       mode on is what the attribute used to do for us. */
    t.setAttribute('default','');
    if(t.track)t.track.mode='showing';
  }
  function ensureFilmLoaded(player){
    if(!player)return false;
    player.setAttribute('poster',FILM.poster);
    if(player.dataset.filmLoaded==='true')return true;
    var source=player.querySelector('source');
    if(source)source.setAttribute('src',FILM.src);
    dressTrack(player.querySelector('track'));
    player.dataset.filmLoaded='true';
    player.dataset.analyticsReady='true';
    if(window.vbAnalytics)window.vbAnalytics.bindVideo(player);
    player.load();
    return true;
  }
  window.ensurePortfolioFilm=ensureFilmLoaded;

  /* The hero modal follows the same phone/desktop film choice, but also keeps
     its source empty until the hero watch button is activated. */
  var mp=document.getElementById('vidModalPlayer');
  if(mp){
    mp.setAttribute('aria-label',FILM.title+', presented by Vinayak Bhadani');
  }

  var durEl=document.getElementById('vidDur'); if(durEl)durEl.textContent=FILM.dur;
  var tEl=wrap.querySelector('.vid-title'); if(tEl)tEl.textContent=FILM.title;
  var sEl=wrap.querySelector('.vid-subtitle'); if(sEl)sEl.innerHTML=FILM.sub;
  if(/static=1/.test(location.search)){vid.setAttribute('poster',FILM.poster);}else if('IntersectionObserver' in window){
    var posterObserver=new IntersectionObserver(function(entries){
      if(!entries.some(function(entry){return entry.isIntersecting}))return;
      vid.setAttribute('poster',FILM.poster);
      posterObserver.disconnect();
    },{rootMargin:'500px 0px'});
    posterObserver.observe(wrap);
  }else{
    vid.setAttribute('poster',FILM.poster);
  }
  function bindFilmAnalytics(){
    if(!window.vbAnalytics)return;
    window.vbAnalytics.bindVideo(vid);
    if(mp)window.vbAnalytics.bindVideo(mp);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bindFilmAnalytics,{once:true});
  else bindFilmAnalytics();

  /* Only the suite matching the film on screen is shown, and only its
     controls are wired, so a chapter can never seek the wrong film. */
  var suite=document.getElementById(FILM.suite);
  var other=document.getElementById(PHONE?'vidSuiteLandscape':'vidSuiteVertical');
  if(suite)suite.hidden=false;
  if(other)other.hidden=true;
  var chapterBtns = suite?suite.querySelectorAll('.chapter-btn'):[];
  var transcriptLines = suite?suite.querySelectorAll('.transcript-line'):[];
  var transcriptBody = suite?suite.querySelector('.transcript-body'):null;

  /* Progressive enhancement: the markup ships with native controls, so with
     no JS this is still an ordinary, working video. We take them off only
     once we can offer the deck instead. */
  vid.controls=false;
  vid.muted=true;

  var committed=false;

  /* One source of truth: the deck is built from the chapter list, so the
     two can never drift apart. */
  var chapters=[].map.call(chapterBtns,function(b){
    return {t:parseFloat(b.getAttribute('data-time'))||0,
            time:((b.querySelector('.ch-time')||{}).textContent||'').trim(),
            label:((b.querySelector('.ch-label')||{}).textContent||'').trim()};
  });
  deck.innerHTML=chapters.map(function(c,i){
    return '<button type="button" class="vid-zone" data-t="'+c.t+'" aria-label="Chapter '+
      (i+1)+', '+c.time+', '+c.label+'. Watch from here with sound.">'+
      '<span class="vz-num">'+c.time+'</span>'+
      '<span class="vz-lab">'+c.label+'</span></button>';
  }).join('');

  function showOverlay(){overlay.classList.remove('vid-hidden');}
  function hideOverlay(){overlay.classList.add('vid-hidden');}

  /* A chapter click is the explicit intent that loads the film. The player
     remains poster-only during hover, focus and ordinary page scrolling. */
  function commit(t){
    ensureFilmLoaded(vid);
    committed=true;
    wrap.classList.add('vid-committed','vid-sound-unlocked');
    wrap.classList.remove('vid-previewing');
    hideOverlay();
    vid.muted=false; vid.controls=true; exitBtn.hidden=false;
    var startFilm=function(){
      if(t!=null&&isFinite(t)){try{vid.currentTime=t;}catch(e){}}
      var promise=vid.play();
      if(promise&&promise.catch)promise.catch(function(){});
    };
    if(vid.readyState>=1)startFilm();
    else vid.addEventListener('loadedmetadata',startFilm,{once:true});
    if(window.vbAnalytics)window.vbAnalytics.track('video_open',{player_location:'portfolio_section',video_id:'portfolio_film'});
  }
  function release(){
    if(!committed)return;
    committed=false;
    wrap.classList.remove('vid-committed');
    vid.controls=false; vid.muted=true; vid.pause();
    exitBtn.hidden=true;
    showOverlay();
  }

  /* ── Deck: activate to load and watch ── */
  deck.addEventListener('click',function(e){
    var z=e.target.closest('.vid-zone'); if(!z)return;
    e.stopPropagation(); commit(parseFloat(z.getAttribute('data-t')));
  });

  /* Every action has a mouse route: the chip is the pointer equivalent of
     Escape, so a mouse user is never stranded inside a committed watch. */
  exitBtn.addEventListener('click',function(e){e.stopPropagation();release();});
  document.addEventListener('keydown',function(e){
    if(e.key!=='Escape'||!committed)return;
    var m=document.getElementById('vidModal');
    if(m&&!m.hidden)return;              // Escape belongs to the modal when it is open
    release();
  });

  vid.addEventListener('ended',release);

  /* Pause when the player leaves the page area. Never start it on scroll. */
  var visibilityObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if(!entry.isIntersecting&&!vid.paused)vid.pause();
    });
  }, { threshold: 0.15 });
  visibilityObserver.observe(wrap);

  /* The sidebar and the transcript are deliberate choices, so they go
     straight to a committed watch rather than a silent preview. */
  chapterBtns.forEach(function(btn) {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      commit(parseInt(btn.getAttribute('data-time')));
    });
  });
  transcriptLines.forEach(function(line) {
    line.addEventListener('click', function(e) {
      e.stopPropagation();
      commit(parseInt(line.getAttribute('data-time')));
    });
  });
 
  // Highlight active chapter and transcript line during playback
  vid.addEventListener('timeupdate', function() {
    var currentTime = vid.currentTime;
 
    // 1. Update active chapter button
    var activeChapter = null;
    chapterBtns.forEach(function(btn) {
      var time = parseInt(btn.getAttribute('data-time'));
      if (currentTime >= time) {
        activeChapter = btn;
      }
    });
    if (activeChapter) {
      chapterBtns.forEach(function(btn) { btn.classList.remove('active');btn.removeAttribute('aria-current'); });
      activeChapter.classList.add('active');
      activeChapter.setAttribute('aria-current','true');
    }
 
    // 2. Update active transcript line
    var activeLine = null;
    transcriptLines.forEach(function(line) {
      var start = parseInt(line.getAttribute('data-time'));
      var end = parseInt(line.getAttribute('data-end'));
      if (currentTime >= start && currentTime < end) {
        activeLine = line;
      }
    });
    if (activeLine) {
      var lineChanged = !activeLine.classList.contains('active');
      if (lineChanged) {
        transcriptLines.forEach(function(line) { line.classList.remove('active');line.removeAttribute('aria-current'); });
        activeLine.classList.add('active');
        activeLine.setAttribute('aria-current','true');
        
        // Auto-scroll transcript container to keep the active line centered
        var containerHeight = transcriptBody.clientHeight;
        var lineTop = activeLine.offsetTop;
        var lineHeight = activeLine.clientHeight;
        transcriptBody.scrollTop = lineTop - (containerHeight / 2) + (lineHeight / 2);
      }
    }
  });
 
  /* Initial state */
  showOverlay();
})();

/* ── MODAL CONTROLS ── */
function openVidModal(){
  var modal=document.getElementById('vidModal');
  var mp=document.getElementById('vidModalPlayer');
  if(modal.classList.contains('vid-modal-open'))return;
  if(window.ensurePortfolioFilm)window.ensurePortfolioFilm(mp);
  modal.hidden=false;
  modal.__lastFocus=document.activeElement;
  modal.__inerted=[];
  var branch=modal;
  while(branch&&branch!==document.body){
    [].slice.call(branch.parentElement.children).filter(function(el){return el!==branch&&!el.hasAttribute('inert')}).forEach(function(el){
      el.setAttribute('inert','');modal.__inerted.push(el);
    });
    branch=branch.parentElement;
  }
  modal.classList.add('vid-modal-open');
  document.body.style.overflow='hidden';
  mp.pause();if(mp.readyState>=1)mp.currentTime=0;
  if(window.vbAnalytics){
    window.vbAnalytics.resetVideo(mp);
    window.vbAnalytics.track('video_open',{player_location:'hero_modal',video_id:'portfolio_film'});
  }
  document.getElementById('vidModalClose').focus();
}
function closeVidModal(){
  var modal=document.getElementById('vidModal');
  var mp=document.getElementById('vidModalPlayer');
  if(!modal.classList.contains('vid-modal-open'))return;
  mp.pause();
  if(mp.readyState>=1)mp.currentTime=0;
  modal.classList.remove('vid-modal-open');
  modal.hidden=true;
  document.body.style.overflow='';
  (modal.__inerted||[]).forEach(function(el){el.removeAttribute('inert')});
  modal.__inerted=[];
  if(modal.__lastFocus)modal.__lastFocus.focus();
}
document.getElementById('vidModalClose').addEventListener('click',closeVidModal);
document.getElementById('vidModal').addEventListener('click',function(e){
  if(e.target===this) closeVidModal();
});

document.addEventListener('keydown',function(e){
  if(e.key==='Escape') closeVidModal();
  if(e.key==='Tab'){
    var modal=document.getElementById('vidModal');
    if(!modal.classList.contains('vid-modal-open'))return;
    var items=modal.querySelectorAll('button:not([disabled]),video[controls],[tabindex]:not([tabindex="-1"])');
    if(!items.length)return;
    var first=items[0],last=items[items.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  }
});

