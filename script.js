// Register GSAP ScrollTrigger plugin
gsap.registerPlugin(ScrollTrigger);

const FRAME_COUNT = 300;
const images = [];
const imageSeq = { frame: 0 };

const canvas = document.getElementById('hero-canvas');
const ctx = canvas.getContext('2d');

const loader = document.getElementById('loader');
const loaderPercentage = document.getElementById('loader-percentage');
const loaderBar = document.getElementById('loader-bar');

let lastRenderedFrame = -1;
let renderScheduled = false;

// Cached viewport dimensions to prevent layout thrashing
let viewportW = window.innerWidth;
let viewportH = window.innerHeight;
let dpr = window.devicePixelRatio || 1;

function getFrameUrl(index) {
    const paddedIndex = String(index + 1).padStart(3, '0');
    return `frames/ezgif-frame-${paddedIndex}.jpg`;
}

// Recalculate canvas size only on window resize
function updateCanvasDimensions() {
    viewportW = window.innerWidth;
    viewportH = window.innerHeight;
    dpr = window.devicePixelRatio || 1;

    canvas.width = Math.floor(viewportW * dpr);
    canvas.height = Math.floor(viewportH * dpr);
    canvas.style.width = viewportW + 'px';
    canvas.style.height = viewportH + 'px';

    render();
}

// Draw Frame on Canvas with Cover Fit
function render() {
    const frameIndex = Math.round(imageSeq.frame);
    const clampedIndex = Math.min(Math.max(frameIndex, 0), FRAME_COUNT - 1);

    if (clampedIndex === lastRenderedFrame && !renderScheduled) return;

    const img = images[clampedIndex];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, viewportW, viewportH);

    const imgAspect = img.naturalWidth / img.naturalHeight;
    const canvasAspect = viewportW / viewportH;

    let drawW, drawH;
    if (canvasAspect > imgAspect) {
        drawW = viewportW;
        drawH = viewportW / imgAspect;
    } else {
        drawH = viewportH;
        drawW = viewportH * imgAspect;
    }

    const x = (viewportW - drawW) / 2;
    const y = (viewportH - drawH) / 2;

    ctx.drawImage(img, x, y, drawW, drawH);
    ctx.restore();

    lastRenderedFrame = clampedIndex;
    renderScheduled = false;
}

function requestRender() {
    if (!renderScheduled) {
        renderScheduled = true;
        requestAnimationFrame(render);
    }
}

// GSAP ScrollTrigger Setup
function initScrollTrigger() {
    updateCanvasDimensions();

    // Hero frame scrubbing responsive to full document scroll
    gsap.to(imageSeq, {
        frame: FRAME_COUNT - 1,
        ease: 'none',
        scrollTrigger: {
            trigger: document.body,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.1,
            onUpdate: requestRender
        }
    });

    // Refresh ScrollTrigger positions after page setup
    ScrollTrigger.refresh();

    window.addEventListener('resize', () => {
        updateCanvasDimensions();
        ScrollTrigger.refresh();
    }, { passive: true });
}

// Preload all frame images
function preloadImages() {
    let loadedCount = 0;

    for (let i = 0; i < FRAME_COUNT; i++) {
        const img = new Image();
        img.src = getFrameUrl(i);

        img.onload = () => {
            loadedCount++;
            const percent = Math.floor((loadedCount / FRAME_COUNT) * 100);

            if (loaderPercentage) loaderPercentage.textContent = `${percent}%`;
            if (loaderBar) loaderBar.style.width = `${percent}%`;

            if (loadedCount === FRAME_COUNT) {
                if (loader) loader.classList.add('loaded');
                initScrollTrigger();
            }
        };

        img.onerror = () => {
            loadedCount++;
            if (loadedCount === FRAME_COUNT) {
                if (loader) loader.classList.add('loaded');
                initScrollTrigger();
            }
        };

        images.push(img);
    }
}

document.addEventListener('DOMContentLoaded', preloadImages);
