const fileInputs = document.querySelectorAll('.file-input');
const uploadSlots = document.querySelectorAll('.upload-slot');
const toneSelect = document.getElementById('toneSelect');
const frameSelect = document.getElementById('frameSelect');
const resolutionSelect = document.getElementById('resolutionSelect');
const exposureSlider = document.getElementById('exposureSlider');
const tempSlider = document.getElementById('tempSlider');
const fadeSlider = document.getElementById('fadeSlider');
const contrastSlider = document.getElementById('contrastSlider');
const grainSlider = document.getElementById('grainSlider');
const paddingSlider = document.getElementById('paddingSlider');
const frameThicknessSlider = document.getElementById('frameThicknessSlider');
const generateBtn = document.getElementById('generateBtn');
const downloadBtn = document.getElementById('downloadBtn');
const shareBtn = document.getElementById('shareBtn');
const printBtn = document.getElementById('printBtn');
const restartBtn = document.getElementById('restartBtn');
const canvas = document.getElementById('stripCanvas');
const statusMessage = document.getElementById('statusMessage');
const yearEl = document.getElementById('year');
const flashToggle = document.getElementById('flashToggle');
const landingHero = document.getElementById('landingHero');
const creatorSection = document.getElementById('creator');
const resultView = document.getElementById('resultView');
const enterBtn = document.getElementById('enterBtn');
const processingOverlay = document.getElementById('processingOverlay');
const flashOverlay = document.getElementById('flashOverlay');

const ctx = canvas.getContext('2d');

const images = [null, null, null, null];

// Frame presets to mimic a consistent photo strip feel
const FRAME_PRESETS = {
  cream: {
    paperColor: '#e7dfd2',
    borderColor: '#cdbfa9',
    marginFactor: 0.055,
    radiusFactor: 0.045,
    gapFactor: 0.018,
    marginTopScale: 0.95,
    marginBottomScale: 1.05,
  },
  'cream-tight': {
    paperColor: '#e7dfd2',
    borderColor: '#cdbfa9',
    marginFactor: 0.035,
    radiusFactor: 0.035,
    gapFactor: 0.012,
    marginTopScale: 0.9,
    marginBottomScale: 1,
  },
  black: {
    paperColor: '#111827',
    borderColor: '#020617',
    marginFactor: 0.06,
    radiusFactor: 0.04,
    gapFactor: 0.02,
    marginTopScale: 1,
    marginBottomScale: 1,
  },
  white: {
    paperColor: '#f9fafb',
    borderColor: '#e5e7eb',
    marginFactor: 0.05,
    radiusFactor: 0.04,
    gapFactor: 0.018,
    marginTopScale: 0.96,
    marginBottomScale: 1.04,
  },
  warm: {
    paperColor: '#efe2cf',
    borderColor: '#ddc6a4',
    marginFactor: 0.055,
    radiusFactor: 0.045,
    gapFactor: 0.02,
    marginTopScale: 0.96,
    marginBottomScale: 1.04,
  },
};

const LOOK_PRESETS = {
  'color-soft': {
    mode: 'color',
    exposure: 0,
    temperature: 0.1,
    fade: 0.12,
    contrast: 0.04,
    grain: 0.45,
  },
  'color-vivid': {
    mode: 'color',
    exposure: 0.04,
    temperature: 0.05,
    fade: 0.08,
    contrast: 0.1,
    grain: 0.55,
  },
  'bw-soft': {
    mode: 'bw',
    exposure: 0.02,
    temperature: 0.04,
    fade: 0.12,
    contrast: 0.06,
    grain: 0.7,
  },
  'bw-strong': {
    mode: 'bw',
    exposure: 0.03,
    temperature: 0.06,
    fade: 0.1,
    contrast: 0.12,
    grain: 1,
  },
};

if (yearEl) {
  yearEl.textContent = String(new Date().getFullYear());
}

function showView(view) {
  if (landingHero) {
    landingHero.classList.toggle('hidden-section', view !== 'landing');
  }
  if (creatorSection) {
    creatorSection.classList.toggle('hidden-section', view !== 'booth');
  }
  if (resultView) {
    resultView.classList.toggle('hidden-section', view !== 'result');
  }
}

// initial view: landing
showView('landing');

function setStatus(msg, type = 'info') {
  if (!statusMessage) return;
  statusMessage.textContent = msg;
  statusMessage.style.color =
    type === 'error' ? '#f97373' : type === 'success' ? '#4ade80' : '#38bdf8';
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load image.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

fileInputs.forEach((input) => {
  input.addEventListener('change', async (e) => {
    const target = e.target;
    const index = Number(target.dataset.index);
    const file = target.files && target.files[0];

    if (!file || Number.isNaN(index)) return;

    const slot = uploadSlots[index];
    const preview = slot.querySelector('.upload-preview');

    try {
      setStatus('Loading image...');
      const img = await loadImageFromFile(file);
      images[index] = img;
      if (preview) {
        preview.src = img.src;
        slot.classList.add('has-image');
      }
      setStatus('Image loaded. Add the remaining photos.');
    } catch (err) {
      console.error(err);
      setStatus('Could not load that image. Please try a different file.', 'error');
    }
  });
});

function getControlValues() {
  const key = toneSelect ? toneSelect.value : 'bw-strong';
  const preset = LOOK_PRESETS[key] ?? LOOK_PRESETS['bw-strong'];

  const norm = (slider, scale = 40) =>
    slider ? Number(slider.value || 0) / scale : 0;

  const exposureOffset = norm(exposureSlider); // -1 .. 1
  const tempOffset = norm(tempSlider);
  const fadeOffset = norm(fadeSlider);
  const contrastOffset = norm(contrastSlider);
  const grainOffset = norm(grainSlider, 40); // 0..1

  const paddingOffset = norm(paddingSlider);
  const frameThicknessOffset = norm(frameThicknessSlider);

  return {
    mode: preset.mode,
    exposure: preset.exposure + exposureOffset * 0.65,
    temperature: preset.temperature + tempOffset * 0.4,
    fade: preset.fade + fadeOffset * 0.4,
    contrast: Math.max(0, preset.contrast + contrastOffset * 0.6),
    grain: Math.max(0, preset.grain + grainOffset),
    paddingOffset,
    frameThicknessOffset,
  };
}

function applyFilmLook(imageData, toneKey, controls) {
  const { data, width, height } = imageData;
  const {
    mode,
    exposure = 0,
    temperature = 0,
    fade = 0.12,
    contrast = 0.16,
    grain = 1,
  } = controls || {};

  const isBw = (controls && controls.mode === 'bw') || toneKey.startsWith('bw');

  for (let i = 0; i < data.length; i += 4) {
    const index = i / 4;
    const x = index % width;
    const y = Math.floor(index / width);

    // Normalized distance from center for vignette
    const dx = (x - width / 2) / (width / 2);
    const dy = (y - height / 2) / (height / 2);
    const dist = dx * dx + dy * dy;
    const vignette = 1 - 0.32 * dist; // softer vignette near corners

    // Normalized channels
    let r = data[i] / 255;
    let g = data[i + 1] / 255;
    let b = data[i + 2] / 255;

    // Soft film fade + slight warm bias, tweaked by controls
    const baseFade = 0.06 + fade * 0.35;
    r = r * (0.97 + exposure * 0.4) + baseFade * (1.02 + temperature * 0.4);
    g = g * (0.96 + exposure * 0.35) + baseFade * (1 + temperature * 0.25);
    b = b * (0.94 + exposure * 0.3) + baseFade * (0.9 - temperature * 0.45);

    // Gentle S-curve contrast
    const pushMid = (v, c) => 0.5 + (v - 0.5) * c;
    const cMain = 1 + contrast;
    r = pushMid(r, cMain);
    g = pushMid(g, cMain);
    b = pushMid(b * 0.97, cMain - 0.02);

    // Apply vignette
    const v = Math.max(0.7, Math.min(1, vignette));
    r *= v;
    g *= v;
    b *= v;

    if (isBw) {
      // Film-like B&W from the toned channels
      const l = 0.32 * r + 0.58 * g + 0.1 * b; // luminance from toned values
      let gray = l;

      // Extra contrast for B&W
      const c2 = 1.14 + contrast * 0.3;
      gray = 0.5 + (gray - 0.5) * c2;

      let base = gray * 255;
      // Warm-ish split-tone: slightly warmer highlights
      const warmPush = 10 + temperature * 20;
      const rVal = base + warmPush;
      const gVal = base + warmPush * 0.6;
      const bVal = base - warmPush * 0.4;

      data[i] = Math.max(0, Math.min(255, rVal));
      data[i + 1] = Math.max(0, Math.min(255, gVal));
      data[i + 2] = Math.max(0, Math.min(255, bVal));
    } else {
      data[i] = Math.max(0, Math.min(255, r * 255));
      data[i + 1] = Math.max(0, Math.min(255, g * 255));
      data[i + 2] = Math.max(0, Math.min(255, b * 255));
    }

    // Subtle grain
    const grainStrength = (isBw ? 10 : 7) * grain;
    const noise = (Math.random() - 0.5) * grainStrength;
    data[i] = Math.max(0, Math.min(255, data[i] + noise));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise * 0.9));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise * 0.8));
  }

  return imageData;
}

function drawImageFitted(img, x, y, width, height) {
  // Enforce a 3:4 portrait crop for consistent stacking
  const targetRatio = 3 / 4;
  const slotRatio = width / height;

  let drawWidth = width;
  let drawHeight = height;

  if (slotRatio > targetRatio) {
    // slot is too wide, fit by height
    drawHeight = height;
    drawWidth = height * targetRatio;
  } else {
    // slot is tall enough, fit by width
    drawWidth = width;
    drawHeight = (width / 3) * 4;
  }

  const offsetX = x + (width - drawWidth) / 2;
  const offsetY = y + (height - drawHeight) / 2;

  // Source crop from the image to 3:4 while keeping center
  const srcRatio = img.width / img.height;
  let srcWidth = img.width;
  let srcHeight = img.height;

  if (srcRatio > targetRatio) {
    // image wider than 3:4, crop sides
    srcHeight = img.height;
    srcWidth = srcHeight * targetRatio;
  } else {
    // image taller, crop top/bottom
    srcWidth = img.width;
    srcHeight = srcWidth / targetRatio;
  }

  const srcX = (img.width - srcWidth) / 2;
  const srcY = (img.height - srcHeight) / 2;

  ctx.drawImage(
    img,
    srcX,
    srcY,
    srcWidth,
    srcHeight,
    offsetX,
    offsetY,
    drawWidth,
    drawHeight,
  );
}

function hasAllImages() {
  return !images.some((img) => !img);
}

async function generateStrip(options = {}) {
  const { silent = false } = options;

  if (images.some((img) => !img)) {
    if (!silent) {
      setStatus('Please add all 4 photos before generating the strip.', 'error');
    }
    return;
  }

  if (!silent) {
    setStatus('Generating strip...');
    generateBtn.disabled = true;
  }

  try {
    const resolution = resolutionSelect.value;
    const toneKey = toneSelect ? toneSelect.value : 'bw-strong';
    const controls = getControlValues();
    const frameKey = frameSelect ? frameSelect.value : 'cream';
    const frame = FRAME_PRESETS[frameKey] ?? FRAME_PRESETS.cream;

    let width;
    let height;

    const targetStripRatio = 439 / 86; // height / width

    if (resolution === 'high') {
      width = 1200;
    } else {
      width = 860;
    }
    height = Math.round(width * targetStripRatio);

    canvas.width = width;
    canvas.height = height;

    const bgRadius = Math.round(width * frame.radiusFactor);

    // Paper background
    ctx.fillStyle = frame.paperColor;
    ctx.fillRect(0, 0, width, height);

    // Outer frame border
    ctx.strokeStyle = frame.borderColor;
    const frameThicknessScale = 1 + (controls.frameThicknessOffset || 0.5);
    ctx.lineWidth = Math.max(
      2,
      Math.round(width * 0.012 * frameThicknessScale),
    );
    ctx.strokeRect(
      ctx.lineWidth / 2,
      ctx.lineWidth / 2,
      width - ctx.lineWidth,
      height - ctx.lineWidth,
    );

    const paddingScale = 1 + (controls.paddingOffset || 0);

    const marginBase = Math.round(width * frame.marginFactor * paddingScale);
    const marginTop = Math.round(
      marginBase * (frame.marginTopScale == null ? 1 : frame.marginTopScale),
    );
    const marginBottom = Math.round(
      marginBase * (frame.marginBottomScale == null ? 1 : frame.marginBottomScale),
    );

    const slotWidth = width - marginBase * 2;

    const totalInnerHeight = height - marginTop - marginBottom;
    const gap = Math.round(totalInnerHeight * frame.gapFactor * paddingScale);
    const slotHeight = (totalInnerHeight - gap * 3) / 4;

    for (let i = 0; i < 4; i++) {
      const top = marginTop + i * (slotHeight + gap);

      ctx.save();
      const r = bgRadius;
      const x = marginBase;
      const y = top;
      const w = slotWidth;
      const h = slotHeight;

      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();

      ctx.clip();
      drawImageFitted(images[i], x, y, w, h);
      ctx.restore();
    }

    const imageData = ctx.getImageData(0, 0, width, height);
    const filtered = applyFilmLook(imageData, toneKey, controls);
    ctx.putImageData(filtered, 0, 0);

    if (!silent) {
      setStatus('Strip ready! You can download it now.', 'success');
    }
    downloadBtn.disabled = false;
    if (shareBtn) shareBtn.disabled = false;
    if (printBtn) printBtn.disabled = false;
  } catch (err) {
    console.error(err);
    if (!silent) {
      setStatus(
        'Something went wrong while generating. Please try again.',
        'error',
      );
    }
  } finally {
    if (!silent) {
      generateBtn.disabled = false;
    }
  }
}

function downloadStrip() {
  try {
    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    const link = document.createElement('a');
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, '-')
      .slice(0, 19);
    link.href = dataUrl;
    link.download = `photo-strip-${timestamp}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (err) {
    console.error(err);
    setStatus('Could not prepare the download. Try regenerating the strip.', 'error');
  }
}

if (generateBtn) {
  generateBtn.addEventListener('click', async () => {
    // validate first so we don't get stuck behind overlay
    if (!hasAllImages()) {
      setStatus('Please add all 4 photos before generating the strip.', 'error');
      return;
    }

    // optional flash effect
    if (flashOverlay && (!flashToggle || flashToggle.checked)) {
      flashOverlay.classList.remove('flash-active');
      // force reflow so animation can restart
      // eslint-disable-next-line no-void
      void flashOverlay.offsetWidth;
      flashOverlay.classList.add('flash-active');
    }

    if (processingOverlay) {
      processingOverlay.classList.remove('hidden-section');
    }

    try {
      await generateStrip({ silent: false });
      if (canvas.width && canvas.height) {
        showView('result');
      }
    } finally {
      if (processingOverlay) {
        processingOverlay.classList.add('hidden-section');
      }
    }
  });
}

if (downloadBtn) {
  downloadBtn.addEventListener('click', downloadStrip);
}

function shareStrip() {
  if (!canvas.width || !canvas.height) {
    setStatus('Generate a strip before sharing.', 'error');
    return;
  }

  const dataUrl = canvas.toDataURL('image/jpeg', 0.95);

  if (navigator.share && navigator.canShare) {
    fetch(dataUrl)
      .then((res) => res.blob())
      .then((blob) => {
        const file = new File([blob], 'photostrip.jpg', { type: 'image/jpeg' });
        if (navigator.canShare({ files: [file] })) {
          return navigator.share({
            files: [file],
            title: 'My photostrip',
          });
        }
        window.open(dataUrl, '_blank');
        return undefined;
      })
      .catch((err) => {
        console.error(err);
        window.open(dataUrl, '_blank');
      });
  } else {
    window.open(dataUrl, '_blank');
  }
}

function printStrip() {
  if (!canvas.width || !canvas.height) {
    setStatus('Generate a strip before printing.', 'error');
    return;
  }

  const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(
    `<html><head><title>Print strip</title></head><body style="margin:0;display:flex;align-items:center;justify-content:center;background:#f5f5f5;"><img src="${dataUrl}" style="max-width:100%;height:auto;"/></body></html>`,
  );
  win.document.close();
  win.focus();
  win.print();
}

function restartStrip() {
  images.forEach((_, idx) => {
    images[idx] = null;
  });

  uploadSlots.forEach((slot) => {
    slot.classList.remove('has-image');
    const preview = slot.querySelector('.upload-preview');
    if (preview) preview.src = '';
    const input = slot.querySelector('.file-input');
    if (input) input.value = '';
  });

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  canvas.width = 0;
  canvas.height = 0;

  if (downloadBtn) downloadBtn.disabled = true;
  if (shareBtn) shareBtn.disabled = true;
  if (printBtn) printBtn.disabled = true;

  if (statusMessage) {
    statusMessage.textContent = '';
  }

  showView('booth');
}

if (shareBtn) {
  shareBtn.addEventListener('click', shareStrip);
}

if (printBtn) {
  printBtn.addEventListener('click', printStrip);
}

if (restartBtn) {
  restartBtn.addEventListener('click', restartStrip);
}

if (enterBtn) {
  enterBtn.addEventListener('click', () => {
    showView('booth');
  });
}

// Fine‑tune controls are applied when the user clicks "Generate strip"

