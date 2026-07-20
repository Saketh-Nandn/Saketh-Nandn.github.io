  let showingProjects = false;

  function setSwapHeight() {
    const wrap = document.getElementById('sideSwap');
    const active = showingProjects
      ? document.getElementById('sideProjects')
      : document.getElementById('sideDefault');
    wrap.style.height = active.offsetHeight + 'px';
  }

  function playCardStagger() {
    const cards = document.querySelectorAll('#sideProjects .rich-proj-card');
    cards.forEach(function(c) {
      c.classList.remove('rp-animate');
      void c.offsetWidth; // force reflow so the animation restarts
      c.classList.add('rp-animate');
    });
  }

  function toggleProjSwap(e) {
    if (e) e.stopPropagation();
    showingProjects = !showingProjects;

    const def = document.getElementById('sideDefault');
    const proj = document.getElementById('sideProjects');
    const toggleBtn = document.getElementById('fpToggleBtn');
    const inlineRow = document.getElementById('resumeCvInlineRow');
    const flexRow = document.getElementById('projFlexRow');
    const featuredCard = document.getElementById('featuredCard');
    const projScroll = document.getElementById('projScroll');
    const fpText = document.getElementById('fpText');

    if (showingProjects) {
      def.classList.remove('is-visible'); def.classList.add('is-hidden');
      proj.classList.remove('is-hidden'); proj.classList.add('is-visible');
      toggleBtn.classList.add('active');
      inlineRow.classList.add('open');
      flexRow.classList.add('expanded');
      featuredCard.classList.add('compact');
      if (fpText) fpText.textContent = fpText.dataset.compact;
      if (projScroll) projScroll.scrollTop = 0;
      updateScrollHint();
      setTimeout(playCardStagger, 180);
    } else {
      proj.classList.remove('is-visible'); proj.classList.add('is-hidden');
      def.classList.remove('is-hidden'); def.classList.add('is-visible');
      toggleBtn.classList.remove('active');
      inlineRow.classList.remove('open');
      flexRow.classList.remove('expanded');
      featuredCard.classList.remove('compact');
      if (fpText) fpText.textContent = fpText.dataset.full;
    }
    // Let the just-shown panel render, then measure and animate the wrapper height
    requestAnimationFrame(setSwapHeight);
    setTimeout(setSwapHeight, 480);
  }

  function updateScrollHint() {
    const scroller = document.getElementById('projScroll');
    const hintBtn = document.getElementById('scrollHintBtn');
    if (!scroller || !hintBtn) return;
    const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 10;
    hintBtn.classList.toggle('at-bottom', atBottom);
    hintBtn.setAttribute('aria-label', atBottom ? 'Scroll back to top' : 'Scroll for more projects');
  }

  function scrollProjFeed(e) {
    if (e) e.stopPropagation();
    const scroller = document.getElementById('projScroll');
    if (!scroller) return;
    const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 10;
    scroller.scrollTo({
      top: atBottom ? 0 : scroller.scrollTop + 260,
      behavior: 'smooth'
    });
  }

  // ---------- Certificate carousel (one main image; left/right neighbors peek in half-cut) ----------
  // Moves slowly and automatically in a loop. Click a side (half-visible) image to jump to it.
  // Press and hold (mouse or touch) anywhere on the carousel to pause; release to resume.
  function setupCarousel(containerId, intervalMs) {
    const stage = document.getElementById(containerId);
    if (!stage) return;
    const items = Array.from(stage.querySelectorAll('.cert-carousel-item'));
    const n = items.length;
    if (!n) return;

    // Measure the real rendered width so this still lines up correctly if the
    // stage ever ends up narrower than its natural 430px (e.g. tight columns, mobile).
    // CAPTION_SPACE reserves room below the center image for its name label,
    // which would otherwise be clipped by the stage's overflow: hidden.
    const CAPTION_SPACE = 50;
    let STAGE_W, STAGE_H, CENTER_W, SIDE_W, sideTop;
    function measure() {
      STAGE_W = stage.getBoundingClientRect().width || 580;
      CENTER_W = STAGE_W * (260 / 430);
      SIDE_W = STAGE_W * (170 / 430);
      STAGE_H = CENTER_W + CAPTION_SPACE;
      sideTop = (CENTER_W - SIDE_W) / 2;
      stage.style.height = STAGE_H + 'px';
    }
    measure();
    window.addEventListener('resize', function() { measure(); render(); });

    let current = 0;
    let paused = false;

    function render() {
      items.forEach((item, i) => {
        const diff = (i - current + n) % n;
        item.classList.toggle('is-center', diff === 0);

        if (diff === 0) {
          // The main, fully visible certificate
          Object.assign(item.style, {
            left: (SIDE_W / 2) + 'px', top: '0px',
            width: CENTER_W + 'px', height: CENTER_W + 'px',
            opacity: '1', zIndex: '3', pointerEvents: 'auto'
          });
        } else if (diff === 1) {
          // Next certificate — right half peeking in
          Object.assign(item.style, {
            left: (STAGE_W - SIDE_W / 2) + 'px', top: sideTop + 'px',
            width: SIDE_W + 'px', height: SIDE_W + 'px',
            opacity: '0.45', zIndex: '2', pointerEvents: 'auto'
          });
        } else if (diff === n - 1) {
          // Previous certificate — left half peeking in
          Object.assign(item.style, {
            left: (-SIDE_W / 2) + 'px', top: sideTop + 'px',
            width: SIDE_W + 'px', height: SIDE_W + 'px',
            opacity: '0.45', zIndex: '2', pointerEvents: 'auto'
          });
        } else {
          // Waiting off-stage until it's their turn
          Object.assign(item.style, {
            left: (STAGE_W + 60) + 'px', top: sideTop + 'px',
            width: SIDE_W + 'px', height: SIDE_W + 'px',
            opacity: '0', zIndex: '1', pointerEvents: 'none'
          });
        }
      });
    }

    function goTo(i) {
      current = ((i % n) + n) % n;
      render();
    }

    stage.addEventListener('click', function(e) {
      const item = e.target.closest('.cert-carousel-item');
      if (!item) return;
      const i = items.indexOf(item);
      if (i === -1 || i === current) return;
      goTo(i);
    });

    setInterval(function() {
      if (!paused) goTo(current + 1);
    }, intervalMs);

    function pause() { paused = true; }
    function resume() { paused = false; }
    stage.addEventListener('mousedown', pause);
    window.addEventListener('mouseup', resume);
    stage.addEventListener('touchstart', pause, { passive: true });
    stage.addEventListener('touchend', resume);
    stage.addEventListener('mouseleave', resume);

    render();
  }

  // Initialize the wrapper height on load so it fits the default (Resume/CV) content
  window.addEventListener('load', setSwapHeight);
  window.addEventListener('resize', setSwapHeight);
  window.addEventListener('load', function() {
    setupCarousel('langCertSlideshow', 5000);
    setupCarousel('hackathonSlideshow', 5500);

    const projScrollEl = document.getElementById('projScroll');
    if (projScrollEl) {
      projScrollEl.addEventListener('scroll', updateScrollHint);
      updateScrollHint();
    }
  });

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && showingProjects) toggleProjSwap();
  });

  function showToast(msg) {
    const toast = document.getElementById('copyToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(function() {
      toast.classList.remove('show');
    }, 2200);
  }

  function copyEmail(e) {
    const email = e.currentTarget.href.replace('mailto:', '');
    if (navigator.clipboard) {
      e.preventDefault();
      navigator.clipboard.writeText(email)
        .then(function() { showToast('Email copied — ' + email); })
        .catch(function() { window.location.href = 'mailto:' + email; });
    }
    // If clipboard API isn't available, let the mailto: link proceed as a fallback.
  }
