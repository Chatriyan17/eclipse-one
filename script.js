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
  const totalExplodedFrames = 108;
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
    const frameNumber = 36 + index;
    const paddedIndex = String(frameNumber).padStart(6, '0');
    return `Section 2 animation/shoe4_exploded_transparent_frames/frame_${paddedIndex}.webp?v=3`;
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

  // Section 4 friction cards: scroll-scrubbed opacity animation.
  // Each card's opacity is mapped directly to its scroll position in the
  // viewport. Fade in from 80% → 50% viewport, full at center, fade out
  // from 20% → 0% viewport. Reversible in both directions.
  // Also reveals the heading and tag with an editorial entrance.
  (function initFrictionCards() {
    const section = document.getElementById('friction');
    if (!section) return;

    const cards = Array.from(section.querySelectorAll('.friction-card'));
    if (!cards.length) return;

    // --- Heading & tag reveal via IntersectionObserver ---
    const headline = section.querySelector('.friction-headline');
    const tag = section.querySelector('.friction-tag');

    // Split each .h-line into .h-word spans and stagger them. Words within a
    // line step 100ms apart, and each line starts 300ms after the one above,
    // so the reveal reads as a diagonal sweep rather than a single pop.
    // Element children (the gradient-blocked PAIR) are wrapped whole rather
    // than flattened, so their styling survives the split.
    function initHeadlineFlip(heading) {
      if (!heading || heading.dataset.split === 'true') return;

      const LINE_STEP = 0.3;
      const WORD_STEP = 0.1;

      heading.querySelectorAll('.h-line').forEach((line, lineIndex) => {
        const words = [];

        Array.from(line.childNodes).forEach((node) => {
          if (node.nodeType === Node.TEXT_NODE) {
            node.textContent.split(/\s+/).forEach((token) => {
              if (!token) return;
              const word = document.createElement('span');
              word.className = 'h-word';
              word.textContent = token;
              words.push(word);
            });
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            const word = document.createElement('span');
            word.className = 'h-word';
            word.appendChild(node.cloneNode(true));
            words.push(word);
          }
        });

        // Rebuild the line with a real space between words — .h-word is
        // inline-block, so collapsed whitespace would run them together.
        line.textContent = '';
        words.forEach((word, wordIndex) => {
          if (wordIndex > 0) line.appendChild(document.createTextNode(' '));
          word.style.transitionDelay =
            (lineIndex * LINE_STEP + wordIndex * WORD_STEP).toFixed(2) + 's';
          line.appendChild(word);
        });
      });

      heading.dataset.split = 'true';
    }

    initHeadlineFlip(headline);

    if (headline || tag) {
      const revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              if (headline) headline.classList.add('is-revealed');
              if (tag) tag.classList.add('is-revealed');
              revealObserver.disconnect();
            }
          });
        },
        { threshold: 0.15 }
      );
      revealObserver.observe(section);
    }

    // --- Pin geometry ---
    // The left column pins under the fixed nav while the cards keep scrolling
    // past it, and the section only lets go once the last card is level with
    // the headline. Two things follow from that:
    //
    //   1. A card is in focus when its centre meets the HEADLINE, not when it
    //      reaches the middle of the viewport.
    //   2. The pin has to release at the exact moment the last card hits that
    //      focus line. Release earlier and card 04 never gets its turn; later
    //      and the section sits there pinned with nothing left to animate.
    //
    // (2) is paid for with the list's bottom padding, since that padding is
    // what makes the right column taller than the left and so decides how far
    // the sticky block can travel. Solving "last card centre === focus line at
    // the moment of release" gives:
    //
    //   padBottom = stickyHeight - lastCardHeight / 2 - focusOffset
    //
    // where focusOffset is the headline's centre measured from the top of the
    // sticky block. Everything is measured rather than hard-coded, so it holds
    // up across font loading, resizes and copy edits.
    const leftSticky = section.querySelector('.friction-left-sticky');
    const list = section.querySelector('.friction-list');

    let focusY = window.innerHeight / 2;

    function syncPinGeometry() {
      const pins = leftSticky &&
        getComputedStyle(leftSticky).position === 'sticky';

      // Stacked mobile layout: nothing pins, so focus on the viewport centre
      // and hand the padding back to the stylesheet.
      if (!pins || !headline || !list) {
        if (list) list.style.paddingBottom = '';
        focusY = window.innerHeight / 2;
        return;
      }

      const stickyTop = parseFloat(getComputedStyle(leftSticky).top) || 0;
      const stickyRect = leftSticky.getBoundingClientRect();
      const headRect = headline.getBoundingClientRect();
      const focusOffset = (headRect.top - stickyRect.top) + headRect.height / 2;
      const lastCard = cards[cards.length - 1];

      focusY = stickyTop + focusOffset;
      list.style.paddingBottom = Math.max(
        0,
        Math.round(stickyRect.height - lastCard.offsetHeight / 2 - focusOffset)
      ) + 'px';
    }

    // --- Scroll-scrubbed card opacity ---
    // Full opacity within PLATEAU of the focus line, then eased away over
    // FALLOFF. The falloff is wide enough to keep two or three cards on screen
    // at once so the column never reads as empty.
    const PLATEAU = 70;
    const FALLOFF = 420;

    let queued = false;

    // Attempt smooth easing via a simple ease-in-out curve
    function easeInOut(t) {
      return t < 0.5
        ? 2 * t * t
        : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }

    function update() {
      queued = false;

      cards.forEach((card) => {
        const rect = card.getBoundingClientRect();
        // Distance from the card's centre to the focus line — the headline
        // while pinned, the viewport centre once the layout stacks.
        const distance = Math.abs(rect.top + rect.height / 2 - focusY);
        const t = Math.min(Math.max((distance - PLATEAU) / FALLOFF, 0), 1);
        const opacity = 1 - easeInOut(t);

        // Apply opacity directly (no CSS transition — scrubbed to scroll)
        card.style.opacity = opacity;

        // Toggle is-active class at high opacity for accent styling
        const isActive = opacity >= 0.85;
        card.classList.toggle('is-active', isActive);
      });
    }

    function onScroll() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    }

    function onResize() {
      syncPinGeometry();
      onScroll();
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    // Card and headline heights both settle only once the webfont lands, so
    // remeasure when it does.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(onResize);
    }

    // Initial calculation
    syncPinGeometry();
    update();
  })();

  // Section 3 gallery: release the masonry cascade the first time the grid
  // comes into view. The per-tile stagger lives in CSS transition-delay; this
  // only decides when to start it, then disconnects so it plays once.
  (function initWornGallery() {
    const gallery = document.getElementById('worn-gallery');
    if (!gallery) return;

    const reveal = () => gallery.classList.add('is-revealed');

    if (!('IntersectionObserver' in window) ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return; // no .js-cascade, so the tiles were never hidden
    }

    // Opt the grid into the hidden resting state only now that the cascade is
    // definitely going to run.
    gallery.classList.add('js-cascade');

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          reveal();
          observer.disconnect();
        });
      },
      // Enough of the grid on screen that the cascade reads as deliberate
      // rather than already half over by the time it is looked at.
      { threshold: 0.2 }
    );

    observer.observe(gallery);
  })();

  // Ambient hearts drifting up the right column of the friction section. They
  // rise on their own clock — independent of both cursor and scroll — growing
  // from small to full size as they climb, then fading out near the top.
  (function initHeartTrail() {
    const section = document.getElementById('friction');
    const field = document.getElementById('heart-field');
    if (!section || !field) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const SPAWN_EVERY = 620;   // ms between hearts, before jitter
    const MAX_LIVE = 14;       // keeps the drift sparse, as in the reference
    const MIN_SIZE = 34;       // final size; they start at 0.22x and grow
    const MAX_SIZE = 96;
    const MIN_DUR = 4600;
    const MAX_DUR = 7600;
    const X_FROM = 0.55;       // right column only
    const X_TO = 0.95;

    let live = 0;
    let timer = null;

    const rand = (min, max) => min + Math.random() * (max - min);

    function spawn() {
      if (live >= MAX_LIVE) return;

      const rect = field.getBoundingClientRect();
      if (!rect.height) return;

      // Spawn just below the bottom of whatever part of the field is currently
      // on screen, so hearts always enter in view no matter the scroll position.
      const viewportBottom = Math.min(rect.height, -rect.top + window.innerHeight);
      const size = rand(MIN_SIZE, MAX_SIZE);
      const duration = rand(MIN_DUR, MAX_DUR);

      const heart = document.createElement('span');
      heart.className = 'heart';
      heart.style.left = `${rand(X_FROM, X_TO) * rect.width}px`;
      heart.style.top = `${viewportBottom + rand(0, 40)}px`;
      heart.style.width = `${size}px`;
      heart.style.height = `${size}px`;
      heart.style.setProperty('--r', `${rand(-16, 16)}deg`);
      heart.style.setProperty('--dx', `${rand(-70, 70)}px`);
      heart.style.setProperty('--rise', `${window.innerHeight + 160}px`);
      heart.style.setProperty('--dur', `${duration}ms`);
      heart.innerHTML = '<svg><use href="#heart-shape"/></svg>';

      // A backgrounded tab pauses CSS animations, so animationend may never
      // arrive. Without the timeout fallback those hearts would leak and `live`
      // would never decrement, jamming the cap and killing the effect for good.
      let retired = false;
      const retire = () => {
        if (retired) return;
        retired = true;
        heart.remove();
        live--;
      };

      heart.addEventListener('animationend', retire);
      setTimeout(retire, duration + 400);

      field.appendChild(heart);
      live++;
    }

    function onScreen() {
      const r = section.getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight;
    }

    // A plain interval that gates on visibility each tick. Cheaper than it
    // looks (one rect read per tick) and, unlike an IntersectionObserver, it
    // has no callback that can fail to arrive and leave the effect never
    // started.
    timer = setInterval(() => {
      if (document.hidden || !onScreen()) return;
      spawn();
    }, SPAWN_EVERY);
  })();

  // Single source of truth for the drop counter. The count appears in the nav
  // pill and the hero ring (number, label and arc) — driving them from here
  // stops them drifting apart.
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
  })();

  // Stock Ring Countdown Timer
  (function initPairsLeftCountdown() {
    const countdownEl = document.getElementById('ring-countdown');
    if (!countdownEl) return;

    // Start from 4h 9m 38s in seconds
    let remaining = 4 * 3600 + 9 * 60 + 38;

    function pad(n) { return String(n).padStart(2, '0'); }

    function render(text) {
      countdownEl.textContent = text;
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

  // Align the drop note's left edge with the left edge of the "E" in the
  // huge ECLIPSE ONE backdrop text. That text is centred and sized in vw, so
  // its rendered left edge moves with viewport width and webfont metrics —
  // measure it with canvas (matching font/weight/letter-spacing) instead of
  // hardcoding a percentage that would drift out of alignment.
  (function alignHeroDropNote() {
    const bgText = document.querySelector('.hero-bg-text');
    const note = document.querySelector('.hero-drop-note');
    if (!bgText || !note) return;

    const measureCanvas = document.createElement('canvas');
    const measureCtx = measureCanvas.getContext('2d');

    function align() {
      const styles = getComputedStyle(bgText);
      const fontSize = parseFloat(styles.fontSize);
      const letterSpacing = parseFloat(styles.letterSpacing) || 0;
      const text = bgText.textContent;

      measureCtx.font = `${styles.fontWeight} ${fontSize}px ${styles.fontFamily}`;
      let textWidth;
      if ('letterSpacing' in measureCtx) {
        measureCtx.letterSpacing = `${letterSpacing}px`;
        textWidth = measureCtx.measureText(text).width;
      } else {
        textWidth = measureCtx.measureText(text).width + letterSpacing * (text.length - 1);
      }

      // Keep the same shoe-clearance margin the width clamp in CSS assumes
      // (right edge stays inside 50vw - 320px) so a far-right "E" position
      // can never push the note into the shoe.
      const noteWidth = parseFloat(getComputedStyle(note).width);
      const maxLeft = window.innerWidth * 0.5 - 320 - noteWidth;
      const rawLeft = (window.innerWidth - textWidth) / 2;
      const textLeft = Math.min(Math.max(rawLeft, 0), Math.max(maxLeft, 0));
      note.style.left = `${textLeft}px`;
    }

    align();
    window.addEventListener('resize', align);

    // Text metrics settle only once the webfont lands, so remeasure when it does.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(align);
    }
  })();

  // Section 5 — size picker. Selecting a chip lights it and unlocks the rail's
  // CTA, whose label doubles as the instruction while no size is chosen.
  (function initSizePicker() {
    const grid = document.getElementById('size-grid');
    const cta = document.getElementById('reserve-cta');
    const ctaLabel = document.getElementById('reserve-cta-label');
    if (!grid || !cta || !ctaLabel) return;

    const chips = Array.from(grid.querySelectorAll('.size-chip'));

    // US men's foot-length-to-size chart, cm — a consistent 0.85cm per full
    // size (0.425cm per half) rather than a hand-typed table, so every whole
    // size's range comes out close to the same width on the ruler. A chart
    // with uneven real-world deltas would make e.g. size 8's highlight render
    // visibly thinner than size 6's, reading as a bug rather than data.
    const SIZE_LENGTH_CM = {
      5.5: 23.6, 6: 24.0, 6.5: 24.4, 7: 24.9, 7.5: 25.3, 8: 25.7, 8.5: 26.1,
      9: 26.6, 9.5: 27.0, 10: 27.4, 10.5: 27.8, 11: 28.3, 11.5: 28.7, 12: 29.1, 12.5: 29.5,
    };
    const RULER_MIN = 23;
    const RULER_MAX = 30;

    function rangeForSize(size) {
      const lo = (SIZE_LENGTH_CM[size] + SIZE_LENGTH_CM[size - 0.5]) / 2;
      const hi = (SIZE_LENGTH_CM[size] + SIZE_LENGTH_CM[size + 0.5]) / 2;
      return [lo, hi];
    }

    const ruler = document.getElementById('size-ruler');
    const highlight = document.getElementById('ruler-highlight');
    const readout = document.getElementById('ruler-readout-text');

    function updateRuler(size) {
      if (!ruler || !highlight || !readout) return;
      const [lo, hi] = rangeForSize(Number(size));
      const leftPct = ((lo - RULER_MIN) / (RULER_MAX - RULER_MIN)) * 100;
      const widthPct = ((hi - lo) / (RULER_MAX - RULER_MIN)) * 100;

      highlight.style.left = `${leftPct}%`;
      highlight.style.width = `${widthPct}%`;
      highlight.classList.add('is-active');

      readout.textContent = `Size ${size} → ${lo.toFixed(1)}–${hi.toFixed(1)} cm`;
      readout.classList.add('is-active');
    }

    grid.addEventListener('click', (e) => {
      const chip = e.target.closest('.size-chip');
      if (!chip || chip.disabled) return;

      chips.forEach((c) => {
        const isTarget = c === chip;
        c.classList.toggle('is-selected', isTarget);
        // Sold-out chips are never pressable, so they carry no aria-pressed.
        if (!c.disabled) c.setAttribute('aria-pressed', String(isTarget));
      });

      cta.disabled = false;
      ctaLabel.textContent = `Reserve size ${chip.dataset.size}`;
      updateRuler(chip.dataset.size);
    });
  })();

  // The three Reserve buttons had no behaviour; point them all at section 6.
  (function initReserveLinks() {
    const target = document.getElementById('reserve');
    if (!target) return;

    ['nav-reserve-btn', 'hero-shop-btn'].forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener('click', () => {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  })();

  // Section 6 — FAQ accordion. One panel open at a time, matching the
  // reference: with ten items, allowing them all open would push the last
  // question far below the fold and strand the sticky heading.
  (function initFaqAccordion() {
    const list = document.getElementById('faq-list');
    if (!list) return;

    const items = Array.from(list.querySelectorAll('.faq-item'));

    function setOpen(item, open) {
      item.classList.toggle('is-open', open);
      const btn = item.querySelector('.faq-q');
      if (btn) btn.setAttribute('aria-expanded', String(open));
    }

    list.addEventListener('click', (e) => {
      const btn = e.target.closest('.faq-q');
      if (!btn) return;

      const item = btn.closest('.faq-item');
      const wasOpen = item.classList.contains('is-open');

      // Close every panel first, then re-open the clicked one unless the
      // click was on the already-open item — that makes a second click
      // collapse it rather than being a no-op.
      items.forEach((i) => setOpen(i, false));
      if (!wasOpen) setOpen(item, true);
    });
  })();

  // Start preloader
  preloadFrames();
});
