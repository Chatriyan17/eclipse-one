document.addEventListener('DOMContentLoaded', () => {
  // Lock body scrolling during unboxing
  document.body.style.overflow = 'hidden';

  // DOM Elements
  const loaderOverlay = document.getElementById('loader-overlay');
  const canvas = document.getElementById('animation-canvas');
  const ctx = canvas.getContext('2d');
  const progressContainer = document.getElementById('progress-container');
  const progressRingCircle = document.getElementById('progress-ring-circle');
  const progressPercentage = document.getElementById('progress-percentage');
  const progressText = document.getElementById('progress-text');
  const scrollOverlay = document.getElementById('ribbon-overlay');
  const mainContent = document.getElementById('main-content');

  // Animation configuration
  const frameIndices = [];
  for (let i = 0; i <= 46; i++) frameIndices.push(i);
  for (let i = 135; i <= 191; i++) frameIndices.push(i);

  const totalFrames = frameIndices.length;
  const preloadedImages = [];
  let loadedCount = 0;
  let currentFrame = 0;
  let hasTriggered = false;

  // Configuration for 360 rotation shoe frames
  const totalShoeFrames = 224;
  const preloadedShoeImages = [];

  // Configuration for Section 2 exploded frames
  const totalExplodedFrames = 91;
  const preloadedExplodedImages = [];

  // Format frame filename with 6-digit zero padding
  function getFramePath(index) {
    const frameNumber = frameIndices[index];
    const paddedIndex = String(frameNumber).padStart(6, '0');
    return `Loading animation frames/Hand_pulling_shoe_box_drawer_202608090012_frames/frame_${paddedIndex}.jpeg`;
  }

  // Format shoe frame filename with 6-digit zero padding
  function getShoeFramePath(index) {
    const paddedIndex = String(index).padStart(6, '0');
    return `Hero section/Left to right/frame_${paddedIndex}.png?v=2`;
  }

  // Format exploded frame filename
  function getExplodedFramePath(index) {
    const paddedIndex = String(index).padStart(6, '0');
    return `Section 2 animation/shoe4_exploded_transparent_frames/frame_${paddedIndex}.png?v=2`;
  }

  // Draw specific frame onto canvas
  function drawFrame(index) {
    const img = preloadedImages[index];
    if (!img || !img.complete || img.naturalWidth === 0) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Center and draw image
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    currentFrame = index;
  }

  // Preload all frames (both unboxing loading animation and shoe rotation frames)
  function preloadFrames() {
    const totalAllImages = totalFrames + totalShoeFrames + totalExplodedFrames;
    let loadedAllCount = 0;

    function updateProgress(percent) {
      if (progressRingCircle) {
        const circumference = 2 * Math.PI * 36;
        const offset = circumference - (percent / 100) * circumference;
        progressRingCircle.style.strokeDashoffset = offset;
      }
      if (progressPercentage) {
        progressPercentage.textContent = `${percent}%`;
      }
      if (progressText) {
        progressText.textContent = `INITIALIZING SYSTEMS... ${percent}%`;
      }
    }

    function checkComplete() {
      loadedAllCount++;
      const percent = Math.floor((loadedAllCount / totalAllImages) * 100);
      updateProgress(percent);
      
      if (loadedAllCount === totalAllImages) {
        onPreloadComplete();
      }
    }

    // 1. Preload unboxing frames
    for (let i = 0; i < totalFrames; i++) {
      const img = new Image();
      img.src = getFramePath(i);
      img.onload = checkComplete;
      img.onerror = (e) => {
        console.error(`Failed to load unboxing frame ${i}`, e);
        checkComplete();
      };
      preloadedImages.push(img);
    }

    // 2. Preload shoe rotation frames
    for (let i = 0; i < totalShoeFrames; i++) {
      const img = new Image();
      img.src = getShoeFramePath(i);
      img.onload = checkComplete;
      img.onerror = (e) => {
        console.error(`Failed to load shoe frame ${i}`, e);
        checkComplete();
      };
      preloadedShoeImages.push(img);
    }

    // 3. Preload exploded frames
    for (let i = 0; i < totalExplodedFrames; i++) {
      const img = new Image();
      img.src = getExplodedFramePath(i);
      img.onload = checkComplete;
      img.onerror = (e) => {
        console.error(`Failed to load exploded frame ${i}`, e);
        checkComplete();
      };
      preloadedExplodedImages.push(img);
    }
  }

  // Setup Canvas sizing based on loaded images
  function initCanvasSize() {
    if (preloadedImages[0]) {
      canvas.width = preloadedImages[0].naturalWidth;
      canvas.height = preloadedImages[0].naturalHeight;
      drawFrame(0);
    }
  }

  let idleFrame = 0;

  // Loops frames 1 to 33 forward, then restarts from 1 — a surprising box teaser
  function startIdleBoxAnimation() {
    function animateIdle() {
      if (hasTriggered) return;

      idleFrame++;
      if (idleFrame > 33) {
        idleFrame = 1; // restart the loop
      }

      drawFrame(idleFrame);

      setTimeout(() => {
        if (!hasTriggered) {
          requestAnimationFrame(animateIdle);
        }
      }, 60); // 60ms per frame for smooth playback
    }

    requestAnimationFrame(animateIdle);
  }

  // Preloader finished
  function onPreloadComplete() {
    progressContainer.classList.add('hidden');
    initCanvasSize();
    scrollOverlay.classList.remove('hidden');
    window.addEventListener('resize', initCanvasSize);
    
    // Start idle breathing animation of the first 15 frames
    startIdleBoxAnimation();

    // Bind scroll/swipe events for unboxing
    window.addEventListener('wheel', handleScrollTrigger, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('keydown', handleKeyTrigger);
  }

  // Scroll triggering handlers for unboxing
  function handleScrollTrigger(e) {
    if (hasTriggered) return;
    if (e.deltaY > 0) {
      triggerUnboxing();
    }
  }

  let touchStartY = 0;
  function handleTouchStart(e) {
    if (hasTriggered) return;
    touchStartY = e.touches[0].clientY;
  }

  function handleTouchMove(e) {
    if (hasTriggered) return;
    const touchY = e.touches[0].clientY;
    if (touchStartY - touchY > 30) {
      triggerUnboxing();
    }
  }

  function handleKeyTrigger(e) {
    if (hasTriggered) return;
    const triggerKeys = ['ArrowDown', 'PageDown', ' ', 'Enter'];
    if (triggerKeys.includes(e.key)) {
      triggerUnboxing();
    }
  }

  function triggerUnboxing() {
    if (hasTriggered) return;
    hasTriggered = true;

    window.removeEventListener('wheel', handleScrollTrigger);
    window.removeEventListener('touchstart', handleTouchStart);
    window.removeEventListener('touchmove', handleTouchMove);
    window.removeEventListener('keydown', handleKeyTrigger);

    playUnboxingAnimation();
  }

  // Smoothly autoplay the unboxing frame animation starting from current frame
  function playUnboxingAnimation() {
    const duration = 1500;
    const startTime = performance.now();
    const startFrame = currentFrame; // start from whatever frame we are currently drawing

    scrollOverlay.style.opacity = '0';
    scrollOverlay.style.transition = 'opacity 0.4s ease';

    function animate(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(1, elapsed / duration);

      // Interpolate from startFrame to totalFrames - 1
      const targetFrame = Math.min(totalFrames - 1, startFrame + Math.floor(progress * (totalFrames - 1 - startFrame)));
      drawFrame(targetFrame);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        triggerWebsiteReveal();
      }
    }

    requestAnimationFrame(animate);
  }

  // Transition from preloader to product page
  function triggerWebsiteReveal() {
    document.body.style.overflow = '';

    const canvasWrapper = document.querySelector('.canvas-wrapper');
    canvasWrapper.style.transform = 'translate(-50%, -50%) scale(0.6)';
    canvasWrapper.style.opacity = '0';
    canvasWrapper.style.transition = 'transform 1s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.8s ease-in-out';
    
    loaderOverlay.style.opacity = '0';
    loaderOverlay.style.transform = 'scale(1.05)';
    loaderOverlay.style.transition = 'opacity 1.2s cubic-bezier(0.16, 1, 0.3, 1), transform 1.2s cubic-bezier(0.16, 1, 0.3, 1)';
    
    mainContent.classList.remove('hidden');
    
    requestAnimationFrame(() => {
      mainContent.classList.add('visible');
      // Initialize 3D sneaker interactions after website is visible
      initInteractiveProductViewer();
      window.dispatchEvent(new Event('resize'));
    });
    
    setTimeout(() => {
      loaderOverlay.remove();
    }, 1300);
  }

  // --------------------------------------------------
  // INTERACTIVE 3D PRODUCT VIEWER (DRAG, SPIN, SCROLL)
  // --------------------------------------------------
  function initInteractiveProductViewer() {
    const productCard = document.getElementById('product-3d-card');
    const sneakerImage = document.getElementById('sneaker-image-3d');
    const productViewer = document.getElementById('product-viewer');
    const header = document.querySelector('.header');
    
    const everyAngleSection = document.getElementById('every-angle');
    const scrollbarThumb = document.getElementById('scrollbar-thumb');
    const scrollbarProgress = document.getElementById('scrollbar-progress');
    const angleText = document.getElementById('angle-degrees-text');
    const featuresSection = document.getElementById('features');

    const breakdownPanel = document.getElementById('breakdown-panel');
    const breakdownCards = document.querySelectorAll('.breakdown-card');
    const railDots = document.querySelectorAll('.rail-dot');
    const PART_COUNT = breakdownCards.length;
    let activePart = 0;

    function setActivePart(index) {
      if (index === activePart) return;
      activePart = index;
      breakdownCards.forEach((c) => c.classList.toggle('is-active', Number(c.dataset.part) === index));
      railDots.forEach((d) => d.classList.toggle('is-active', Number(d.dataset.part) === index));
    }

    railDots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const start = everyAngleSection.offsetTop;
        const end = start + everyAngleSection.offsetHeight - window.innerHeight;
        const centre = (Number(dot.dataset.part) + 0.5) / PART_COUNT;
        window.scrollTo({ top: start + (end - start) * centre, behavior: 'smooth' });
      });
    });

    let angleY = -15; // Starting Y angle
    let angleX = 10;  // Starting X angle (vertical tilt constant)
    let targetAngleY = -15;
    let targetAngleX = 10;

    let isMouseDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;

    let idleSpinActive = true; // Enable auto idle spin
    let lastInteractionTime = performance.now();

    let currentAnimationMode = 'hero'; // 'hero' or 'exploded'
    let explodedProgress = 0;
    let targetExplodedProgress = 0;

    // The two frame sets frame the shoe very differently: the hero PNGs fill 94%
    // of the frame height, the exploded PNGs only 44%. At a shared scale the shoe
    // would jump in size at the crossfade, so the exploded scale is derived from
    // these measured content bounds (fractions of the frame, sampled at progress
    // 0, 0.5, 1).
    //
    // Width is what's held constant: the shoe keeps its length as the parts
    // separate, so it stays put beside the anatomy panel and the assembly grows
    // taller rather than shrinking. ANCHOR_SCALE is the value that matches the
    // hero's on-screen size at the crossfade.
    const HERO_SCALE = 1.25;
    const ANCHOR_SCALE = 2.646;
    const EXPLODED_W = [0.469, 0.465, 0.452];
    const EXPLODED_H = [0.444, 0.758, 0.900];
    const TARGET_W = ANCHOR_SCALE * EXPLODED_W[0];
    const CARD_PX = 480;            // .product-3d-card — the image is width:100%
    const FRAME_ASPECT = 16 / 9;

    function sampleAt(samples, progress) {
      const p = Math.max(0, Math.min(1, progress)) * (samples.length - 1);
      const i = Math.min(Math.floor(p), samples.length - 2);
      return samples[i] + (samples[i + 1] - samples[i]) * (p - i);
    }

    function getExplodedScale(progress) {
      const byWidth = TARGET_W / sampleAt(EXPLODED_W, progress);
      // Never let the spreading assembly outgrow the viewport on short screens.
      const frameH = CARD_PX / FRAME_ASPECT;
      const maxByHeight = (window.innerHeight * 0.86) / (frameH * sampleAt(EXPLODED_H, progress));
      return Math.min(byWidth, maxByHeight);
    }

    // Update shoe frame based on angleY or explodedProgress
    function updateShoeFrame() {
      const explodedImage = document.getElementById('sneaker-image-3d-exploded');
      
      if (currentAnimationMode === 'hero') {
        // Fade in hero, fade out exploded
        if (sneakerImage) sneakerImage.style.opacity = '1';
        if (explodedImage) explodedImage.style.opacity = '0';
        
        if (preloadedShoeImages.length === totalShoeFrames) {
          // Map angleY (degrees) to frame index 0-223
          let normalizedAngle = ((angleY % 360) + 360) % 360;
          let frameIndex = Math.floor((normalizedAngle / 360) * totalShoeFrames) % totalShoeFrames;
          
          if (sneakerImage && preloadedShoeImages[frameIndex]) {
            const newSrc = preloadedShoeImages[frameIndex].src;
            if (sneakerImage.getAttribute('src') !== newSrc) {
              sneakerImage.src = newSrc;
            }
          }
        }
      } else if (currentAnimationMode === 'exploded') {
        // Fade out hero, fade in exploded
        if (sneakerImage) sneakerImage.style.opacity = '0';
        if (explodedImage) explodedImage.style.opacity = '1';
        
        if (preloadedExplodedImages.length === totalExplodedFrames) {
          // Map explodedProgress (0 to 1) to frame index 0-90
          let frameIndex = Math.floor(explodedProgress * (totalExplodedFrames - 1));
          // Clamp frame index
          frameIndex = Math.max(0, Math.min(totalExplodedFrames - 1, frameIndex));
          
          if (explodedImage && preloadedExplodedImages[frameIndex]) {
            const newSrc = preloadedExplodedImages[frameIndex].src;
            if (explodedImage.getAttribute('src') !== newSrc) {
              explodedImage.src = newSrc;
            }
          }
        }
      }
    }

    // 1. Render Loop
    function renderLoop() {
      // Resume idle spin only if on Hero and no drag is happening
      const isHeroActive = window.scrollY < window.innerHeight * 0.8;
      if (idleSpinActive && !isMouseDragging && isHeroActive) {
        // Direct increment for seamless continuous loop (no dampening lag)
        angleY += 2.0;
        targetAngleY = angleY;
      } else {
        // Smooth dampening only for manual drag interactions
        angleY += (targetAngleY - angleY) * 0.1;
      }
      angleX += (targetAngleX - angleX) * 0.1;
      
      // Smooth dampening for exploded animation progress
      explodedProgress += (targetExplodedProgress - explodedProgress) * 0.1;

      // Update frame source based on Y rotation angle
      updateShoeFrame();

      if (sneakerImage) {
        sneakerImage.style.transform = `translate(-50%, -50%) scale(${HERO_SCALE}) rotateX(${angleX}deg)`;
      }
      const explodedImage = document.getElementById('sneaker-image-3d-exploded');
      if (explodedImage) {
        const s = getExplodedScale(explodedProgress);
        explodedImage.style.transform = `translate(-50%, -50%) scale(${s}) rotateX(${angleX}deg)`;
      }

      requestAnimationFrame(renderLoop);
    }
    requestAnimationFrame(renderLoop);

    // 2. Hold + Drag to Rotate Handlers
    function startDrag(clientX, clientY) {
      const isHeroActive = window.scrollY < window.innerHeight * 0.8;
      if (!isHeroActive) return; // Disable drag outside Hero

      isMouseDragging = true;
      idleSpinActive = false;
      prevMouseX = clientX;
      prevMouseY = clientY;
    }

    function moveDrag(clientX, clientY) {
      if (!isMouseDragging) return;

      const deltaX = clientX - prevMouseX;

      // Rotate horizontally only
      targetAngleY += deltaX * 0.4;

      prevMouseX = clientX;
      prevMouseY = clientY;
      lastInteractionTime = performance.now();
    }

    function endDrag() {
      if (!isMouseDragging) return;
      isMouseDragging = false;

      // Resume idle spin after 1ms of inactivity
      setTimeout(() => {
        if (!isMouseDragging) {
          idleSpinActive = true;
        }
      }, 1);
    }

    // Mouse Listeners
    productCard.addEventListener('mousedown', (e) => {
      startDrag(e.clientX, e.clientY);
    });

    window.addEventListener('mousemove', (e) => {
      moveDrag(e.clientX, e.clientY);
    });

    window.addEventListener('mouseup', () => {
      endDrag();
    });

    // Touch Listeners (Mobile)
    productCard.addEventListener('touchstart', (e) => {
      if (e.touches.length > 0) {
        startDrag(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (!isMouseDragging) return;
      if (e.touches.length > 0) {
        moveDrag(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });

    window.addEventListener('touchend', () => {
      endDrag();
    });

    // 3. Scroll Listener for Rotation and Docking Transitions
    window.addEventListener('scroll', () => {
      const scrollY = window.scrollY;
      const heroHeight = window.innerHeight * 0.8;

      // Header scrolled class toggle
      if (header) {
        if (scrollY > 30) {
          header.classList.add('scrolled');
          document.body.classList.add('is-scrolled');
        } else {
          header.classList.remove('scrolled');
          document.body.classList.remove('is-scrolled');
        }
      }

      // Show/hide stock pill based on hero section scroll position
      const stockPill = document.querySelector('.stock-pill');
      if (stockPill) {
        if (scrollY > heroHeight) {
          stockPill.classList.add('visible');
        } else {
          stockPill.classList.remove('visible');
        }
      }

      // The scroll cue is hero-only
      const heroCues = document.querySelector('.hero-cues');
      if (heroCues) {
        heroCues.classList.toggle('is-hidden', scrollY > window.innerHeight * 0.5);
      }


      // Scroll-controlled rotation in Section 2
      if (everyAngleSection) {
        const sectionTop = everyAngleSection.offsetTop;
        const sectionHeight = everyAngleSection.offsetHeight;
        const trackStart = sectionTop;
        const trackEnd = sectionTop + sectionHeight - window.innerHeight;

        if (scrollY >= trackStart && scrollY <= trackEnd) {
          idleSpinActive = false; // Disable auto rotation
          currentAnimationMode = 'exploded';

          const progress = (scrollY - trackStart) / (trackEnd - trackStart);
          targetExplodedProgress = progress;

          setActivePart(Math.min(PART_COUNT - 1, Math.floor(progress * PART_COUNT)));
          if (breakdownPanel) breakdownPanel.classList.add('is-visible');
          if (productViewer) {
            productViewer.classList.add('state-breakdown');
            productViewer.classList.remove('is-retired');
          }

          if (angleText) {
            angleText.textContent = `Eclipse One — Exploded View`;
          }
        } else if (scrollY < trackStart) {
          // Reset when scrolled up to Hero
          currentAnimationMode = 'hero';
          targetExplodedProgress = 0;
          idleSpinActive = true;
          if (breakdownPanel) breakdownPanel.classList.remove('is-visible');
          if (productViewer) {
            productViewer.classList.remove('state-breakdown');
            productViewer.classList.remove('is-retired');
          }

          if (angleText) angleText.textContent = 'Eclipse One — 0°';
        } else if (scrollY > trackEnd) {
          // Past the breakdown: hand the stage to Section 3. Stay in exploded mode
          // so the shoe fades out as it was, rather than flashing back to assembled.
          currentAnimationMode = 'exploded';
          targetExplodedProgress = 1;
          idleSpinActive = false;
          if (breakdownPanel) breakdownPanel.classList.remove('is-visible');
          if (productViewer) {
            productViewer.classList.remove('state-breakdown');
            productViewer.classList.add('is-retired');
          }
        }
      }
    });
  }

  // Initialize Footer Giant Text Particle Dispersion Effect
  function initFooterDispersion() {
    const container = document.getElementById('footer-dispersion-container');
    const canvas = document.getElementById('footer-dispersion-canvas');
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');

    let width = 0;
    let height = 0;
    let particles = [];
    let mouse = { x: -9999, y: -9999, isOver: false, radius: 130 };

    const offscreen = document.createElement('canvas');
    const offctx = offscreen.getContext('2d');

    function buildParticles() {
      width = container.clientWidth;
      if (width === 0) return;
      height = Math.max(110, Math.min(220, Math.floor(width * 0.15)));

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);

      offscreen.width = width;
      offscreen.height = height;

      offctx.clearRect(0, 0, width, height);
      offctx.fillStyle = '#FF5500'; // Vibrant Shoe Orange
      const fontSize = Math.min(height * 0.78, width * 0.125);
      offctx.font = `900 ${fontSize}px 'Outfit', 'Arial Black', sans-serif`;
      offctx.textAlign = 'center';
      offctx.textBaseline = 'middle';
      offctx.fillText('NOVA KICKS', width / 2, height / 2 + fontSize * 0.04);

      const imgData = offctx.getImageData(0, 0, width, height);
      const data = imgData.data;

      particles = [];
      const gap = Math.max(4, Math.floor(width / 240));

      for (let y = 0; y < height; y += gap) {
        for (let x = 0; x < width; x += gap) {
          const index = (y * width + x) * 4;
          if (data[index + 3] > 128) {
            particles.push({
              originX: x,
              originY: y,
              x: x,
              y: y,
              vx: 0,
              vy: 0,
              size: Math.max(1.4, gap * 0.38),
              color: '#FF5500'
            });
          }
        }
      }
    }

    function render() {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (mouse.isOver) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < mouse.radius && dist > 0) {
            const force = (1 - dist / mouse.radius) * 14;
            const angle = Math.atan2(dy, dx);
            p.vx += Math.cos(angle) * force + (Math.random() - 0.5) * 1.5;
            p.vy += Math.sin(angle) * force + (Math.random() - 0.5) * 1.5;
          }
        }

        const homeDx = p.originX - p.x;
        const homeDy = p.originY - p.y;
        p.vx += homeDx * 0.08;
        p.vy += homeDy * 0.08;

        p.vx *= 0.82;
        p.vy *= 0.82;

        p.x += p.vx;
        p.y += p.vy;

        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      requestAnimationFrame(render);
    }

    container.addEventListener('mousemove', (e) => {
      const rect = container.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.isOver = true;
    });

    container.addEventListener('mouseenter', () => {
      mouse.isOver = true;
    });

    container.addEventListener('mouseleave', () => {
      mouse.isOver = false;
      mouse.x = -9999;
      mouse.y = -9999;
    });

    container.addEventListener('touchmove', (e) => {
      if (e.touches.length > 0) {
        const rect = container.getBoundingClientRect();
        mouse.x = e.touches[0].clientX - rect.left;
        mouse.y = e.touches[0].clientY - rect.top;
        mouse.isOver = true;
      }
    }, { passive: true });

    container.addEventListener('touchend', () => {
      mouse.isOver = false;
      mouse.x = -9999;
      mouse.y = -9999;
    });

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(buildParticles, 150);
    });

    buildParticles();
    render();
  }

  initFooterDispersion();

  // Single source of truth for the drop counter. The count appears in the nav
  // pill, the hero ring (number, label and arc) and the Section 3 note — driving
  // them from here stops them drifting apart.
  (function initStockCount() {
    const REMAINING = 255;
    const TOTAL = 500;

    const pill = document.querySelector('.stock-count');
    if (pill) pill.textContent = `${REMAINING} / ${TOTAL} left`;

    const ringNumber = document.querySelector('.ring-number');
    if (ringNumber) ringNumber.textContent = REMAINING;

    const ringSublabel = document.querySelector('.ring-sublabel');
    if (ringSublabel) ringSublabel.textContent = `OF ${TOTAL} LEFT`;

    const arc = document.querySelector('.ring-fill');
    if (arc) {
      const circumference = 2 * Math.PI * Number(arc.getAttribute('r'));
      arc.setAttribute('stroke-dasharray', circumference.toFixed(1));
      arc.setAttribute('stroke-dashoffset', (circumference * (1 - REMAINING / TOTAL)).toFixed(1));
    }

    const note = document.getElementById('build-stock-note');
    if (note) note.textContent = `${REMAINING} of ${TOTAL} remaining`;
  })();

  // Stock Ring Countdown Timer
  (function initPairsLeftCountdown() {
    const countdownEl = document.getElementById('ring-countdown');
    if (!countdownEl) return;
    const buildCountdownEl = document.getElementById('build-countdown');

    // Start from 4h 9m 38s in seconds
    let remaining = 4 * 3600 + 9 * 60 + 38;

    function pad(n) { return String(n).padStart(2, '0'); }

    function render(text) {
      countdownEl.textContent = text;
      if (buildCountdownEl) buildCountdownEl.textContent = text;
    }

    function tick() {
      if (remaining <= 0) {
        render('00:00:00');
        return;
      }
      const h = Math.floor(remaining / 3600);
      const m = Math.floor((remaining % 3600) / 60);
      const s = remaining % 60;
      render(`${pad(h)}:${pad(m)}:${pad(s)}`);
      remaining--;
      setTimeout(tick, 1000);
    }

    tick();
  })();

  // Start preloader
  preloadFrames();
});
