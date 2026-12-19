/* Six systems grid: plays only on-screen cards, category filter, pointer tilt. Legacy port. */
(function () {
      var root = document.querySelector('.vb-projects');
      if (!root) return;

      var cards = Array.prototype.slice.call(root.querySelectorAll('.vb-card'));
      var vids  = Array.prototype.slice.call(root.querySelectorAll('video'));
      var calm  = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var fine  = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

      /* Each card has its own 9-second cut in assets/video/cards/, taken from
         a different scene of the four source films and matched to its poster
         frame — so no card ever shows the same footage as its neighbour, and
         nothing has to seek into a 90-second file to get there. Six cuts
         together weigh about 2.6 MB against 21 MB of source. */
      vids.forEach(function (v) { v.muted = true; v.defaultMuted = true; v.volume = 0; });

      function play(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }

      /* 1 — play only what is on screen and not filtered out.
             Reduced-motion visitors keep the poster frame instead. */
      if (!calm) {
        if ('IntersectionObserver' in window) {
          var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
              var v = e.target;
              var card = v.closest('.vb-card');
              if (e.isIntersecting && card && !card.hidden) { play(v); } else { v.pause(); }
            });
          }, { threshold: 0.25 });
          vids.forEach(function (v) { io.observe(v); });
        } else {
          vids.forEach(play);
        }
      }

      /* 2 — category filter */
      var chips = Array.prototype.slice.call(root.querySelectorAll('.vb-chip'));
      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          var want = chip.dataset.filter;
          chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
          cards.forEach(function (card) {
            var show = want === 'all' || card.dataset.cat === want;
            card.hidden = !show;
            var v = card.querySelector('video');
            if (!v || calm) return;
            if (show) { play(v); } else { v.pause(); }
          });
        });
      });

      /* 3 — pointer tilt. Skipped on touch and for reduced-motion visitors. */
      if (calm || !fine) return;
      var MAX = 6.5;
      cards.forEach(function (card) {
        var frame = null;
        card.addEventListener('pointermove', function (ev) {
          if (frame) return;
          frame = requestAnimationFrame(function () {
            frame = null;
            var r = card.getBoundingClientRect();
            var px = (ev.clientX - r.left) / r.width;
            var py = (ev.clientY - r.top) / r.height;
            card.classList.add('is-tilting');
            card.style.setProperty('--ry', ((px - 0.5) * 2 * MAX).toFixed(2) + 'deg');
            card.style.setProperty('--rx', ((0.5 - py) * 2 * MAX).toFixed(2) + 'deg');
            card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
            card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
          });
        });
        card.addEventListener('pointerleave', function () {
          card.classList.remove('is-tilting');
          card.style.setProperty('--rx', '0deg');
          card.style.setProperty('--ry', '0deg');
        });
      });
    }());
