// Percorsi esatti dei file nella cartella loghi/
const LOGOS = {
  pierritecture_testo: 'loghi/pierritecture_testo.png',
  real_AI: 'loghi/real_AI.png',
  ParigiConsiglia_quadro: 'loghi/ParigiConsiglia_quadro.jpg',
  ParigiConsiglia_scritta: 'loghi/ParigiConsiglia_scritta.jpg',
  influoAeC: 'loghi/influoAeC.png'
};

const DEFAULT_POSITION = 'bottom-right';
const DEFAULT_SIZE_PCT = 100 / 15;     // ~6.6667% (1/15)
const DEFAULT_MARGIN_PCT = 100 / 11;   // ~9.0909% (1/11)
const DEFAULT_OPACITY = 66;

// Elementi DOM
const imageInput = document.getElementById('imageInput');
const fileNameDisplay = document.getElementById('fileNameDisplay');
const logoSelect = document.getElementById('logoSelect');
const positionGrid = document.getElementById('positionGrid');
const sizeSlider = document.getElementById('sizeSlider');
const marginXSlider = document.getElementById('marginXSlider');
const marginYSlider = document.getElementById('marginYSlider');
const opacitySlider = document.getElementById('opacitySlider');

const sizeValue = document.getElementById('sizeValue');
const marginXValue = document.getElementById('marginXValue');
const marginYValue = document.getElementById('marginYValue');
const opacityValue = document.getElementById('opacityValue');

const previewCanvas = document.getElementById('previewCanvas');
const ctx = previewCanvas.getContext('2d');
const placeholderText = document.getElementById('placeholderText');
const dragHint = document.getElementById('dragHint');

const resetValuesBtn = document.getElementById('resetValuesBtn');
const downloadOriginalBtn = document.getElementById('downloadOriginalBtn');
const downloadJpgBtn = document.getElementById('downloadJpgBtn');

// Stato Applicazione
let baseImage = null;
let originalMimeType = 'image/jpeg';
let originalFileName = 'foto';
let loadedLogos = {};
let currentPosition = DEFAULT_POSITION;
let customVerticalMargin = false; // Se false, padY === padX (stessa distanza in pixel dal bordo orizzontale)

// Stato trascinamento
let isDragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;
let currentLogoBox = { x: 0, y: 0, w: 0, h: 0 };

// Pre-caricamento loghi
function preloadLogos() {
  Object.entries(LOGOS).forEach(([key, src]) => {
    const img = new Image();
    img.src = src;
    img.onload = () => {
      loadedLogos[key] = img;
      if (logoSelect.value === key && baseImage) {
        renderCanvas();
      }
    };
  });
}

// Formattazione etichette frazione/percentuale
function formatFractionLabel(percent, defaultPct, defaultFractionStr) {
  if (Math.abs(percent - defaultPct) < 0.03) {
    return `${defaultFractionStr} (${percent.toFixed(1)}%)`;
  }
  if (percent <= 0.05) return '0% (bordo)';
  const denom = Math.round(100 / percent);
  return denom >= 2 ? `~1/${denom} (${percent.toFixed(1)}%)` : `${percent.toFixed(1)}%`;
}

// Aggiorna dinamicamente il limite massimo degli slider affinché coprano l'intero quadrante (dal bordo fino al centro della foto)
function syncSliderBounds(imgW, imgH, logoW, logoH) {
  const maxPctX = Math.max(0, ((imgW - logoW) / 2 / imgW) * 100);
  const maxPctY = Math.max(0, ((imgH - logoH) / 2 / imgH) * 100);

  marginXSlider.max = maxPctX.toFixed(2);
  marginYSlider.max = maxPctY.toFixed(2);

  if (parseFloat(marginXSlider.value) > maxPctX) {
    marginXSlider.value = maxPctX.toFixed(2);
  }
  if (customVerticalMargin && parseFloat(marginYSlider.value) > maxPctY) {
    marginYSlider.value = maxPctY.toFixed(2);
  }
}

function updateLabels(imgW = null, imgH = null, logoW = null, logoH = null) {
  const s = parseFloat(sizeSlider.value);
  const mx = parseFloat(marginXSlider.value);
  const op = parseInt(opacitySlider.value, 10);

  sizeValue.textContent = formatFractionLabel(s, DEFAULT_SIZE_PCT, '1/15');

  if (imgW && logoW !== null) {
    const maxPctX = ((imgW - logoW) / 2 / imgW) * 100;
    marginXValue.textContent = Math.abs(mx - maxPctX) < 0.15
      ? `Centro (${mx.toFixed(1)}%)`
      : formatFractionLabel(mx, DEFAULT_MARGIN_PCT, '1/11');
  } else {
    marginXValue.textContent = formatFractionLabel(mx, DEFAULT_MARGIN_PCT, '1/11');
  }

  if (!customVerticalMargin) {
    if (imgW && imgH) {
      const padPx = imgW * (mx / 100);
      marginYValue.textContent = `=X (${Math.round(padPx)}px)`;
    } else {
      marginYValue.textContent = formatFractionLabel(mx, DEFAULT_MARGIN_PCT, '1/11');
    }
  } else {
    const my = parseFloat(marginYSlider.value);
    if (imgH && logoH !== null) {
      const maxPctY = ((imgH - logoH) / 2 / imgH) * 100;
      marginYValue.textContent = Math.abs(my - maxPctY) < 0.15
        ? `Centro (${my.toFixed(1)}%)`
        : `${my.toFixed(1)}%`;
    } else {
      marginYValue.textContent = `${my.toFixed(1)}%`;
    }
  }

  opacityValue.textContent = `${op}%`;
}

function setActiveGridButton(pos) {
  currentPosition = pos;
  positionGrid.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.pos === pos);
  });
}

// Ripristina tutti i valori predefiniti
function resetAllValues() {
  customVerticalMargin = false;
  setActiveGridButton(DEFAULT_POSITION);
  sizeSlider.value = DEFAULT_SIZE_PCT.toFixed(4);
  marginXSlider.value = DEFAULT_MARGIN_PCT.toFixed(4);
  marginYSlider.value = DEFAULT_MARGIN_PCT.toFixed(4);
  opacitySlider.value = DEFAULT_OPACITY;

  if (baseImage) {
    renderCanvas();
  } else {
    updateLabels();
  }
}

// Caricamento immagine utente
imageInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  originalMimeType = file.type || 'image/jpeg';
  originalFileName = file.name.replace(/\.[^/.]+$/, '');
  fileNameDisplay.textContent = file.name;

  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      baseImage = img;
      placeholderText.style.display = 'none';
      previewCanvas.style.display = 'block';
      dragHint.style.display = 'block';
      downloadOriginalBtn.disabled = false;
      downloadJpgBtn.disabled = false;
      renderCanvas();
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
});

// Rendering ad alta risoluzione sul Canvas
function renderCanvas() {
  if (!baseImage) return;

  const imgW = baseImage.naturalWidth;
  const imgH = baseImage.naturalHeight;

  previewCanvas.width = imgW;
  previewCanvas.height = imgH;

  ctx.clearRect(0, 0, imgW, imgH);
  ctx.drawImage(baseImage, 0, 0, imgW, imgH);

  const logoKey = logoSelect.value;
  if (logoKey === 'none') {
    currentLogoBox = { x: 0, y: 0, w: 0, h: 0 };
    updateLabels(imgW, imgH, 0, 0);
    return;
  }

  const logoImg = loadedLogos[logoKey];
  if (!logoImg) {
    updateLabels(imgW, imgH);
    return;
  }

  const sizeRatio = parseFloat(sizeSlider.value) / 100;
  const logoW = imgW * sizeRatio;
  const aspectRatio = logoImg.naturalHeight / logoImg.naturalWidth;
  const logoH = logoW * aspectRatio;

  syncSliderBounds(imgW, imgH, logoW, logoH);

  const marginXRatio = parseFloat(marginXSlider.value) / 100;
  const opacity = parseInt(opacitySlider.value, 10) / 100;

  // Distanza orizzontale in pixel (da 0 fino al centro foto)
  const maxPadX = Math.max(0, (imgW - logoW) / 2);
  const padX = Math.min(maxPadX, imgW * marginXRatio);

  // Distanza verticale in pixel: per default uguale a padX; se personalizzata, usa l'altezza foto fino al centro
  const maxPadY = Math.max(0, (imgH - logoH) / 2);
  const padY = customVerticalMargin
    ? Math.min(maxPadY, imgH * (parseFloat(marginYSlider.value) / 100))
    : Math.min(maxPadY, padX);

  if (!customVerticalMargin) {
    const equivPctY = imgH > 0 ? (padY / imgH) * 100 : 0;
    marginYSlider.value = Math.min(parseFloat(marginYSlider.max), equivPctY).toFixed(2);
  }

  let x = 0;
  let y = 0;

  if (currentPosition.includes('left')) {
    x = padX;
  } else if (currentPosition.includes('right')) {
    x = imgW - logoW - padX;
  } else {
    x = (imgW - logoW) / 2;
  }

  if (currentPosition.includes('top')) {
    y = padY;
  } else if (currentPosition.includes('bottom')) {
    y = imgH - logoH - padY;
  } else {
    y = (imgH - logoH) / 2;
  }

  currentLogoBox = { x, y, w: logoW, h: logoH };

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.drawImage(logoImg, x, y, logoW, logoH);
  ctx.restore();

  updateLabels(imgW, imgH, logoW, logoH);
}

// =========================================================
// Trascinamento diretto col dito o mouse sul Canvas
// =========================================================
function getCanvasCoords(e) {
  const rect = previewCanvas.getBoundingClientRect();
  const scaleX = previewCanvas.width / rect.width;
  const scaleY = previewCanvas.height / rect.height;
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY
  };
}

function updatePositionFromCoords(newX, newY) {
  if (!baseImage || !currentLogoBox.w) return;

  const imgW = baseImage.naturalWidth;
  const imgH = baseImage.naturalHeight;
  const logoW = currentLogoBox.w;
  const logoH = currentLogoBox.h;

  const clampedX = Math.max(0, Math.min(imgW - logoW, newX));
  const clampedY = Math.max(0, Math.min(imgH - logoH, newY));

  const centerX = clampedX + logoW / 2;
  const centerY = clampedY + logoH / 2;

  const horiz = centerX < imgW / 2 ? 'left' : 'right';
  const vert = centerY < imgH / 2 ? 'top' : 'bottom';
  setActiveGridButton(`${vert}-${horiz}`);

  const padX = horiz === 'left' ? clampedX : (imgW - logoW - clampedX);
  const padY = vert === 'top' ? clampedY : (imgH - logoH - clampedY);

  customVerticalMargin = true;
  marginXSlider.value = ((padX / imgW) * 100).toFixed(2);
  marginYSlider.value = ((padY / imgH) * 100).toFixed(2);

  renderCanvas();
}

previewCanvas.addEventListener('pointerdown', (e) => {
  if (!baseImage || !currentLogoBox.w) return;

  const pos = getCanvasCoords(e);
  const insideLogo =
    pos.x >= currentLogoBox.x &&
    pos.x <= currentLogoBox.x + currentLogoBox.w &&
    pos.y >= currentLogoBox.y &&
    pos.y <= currentLogoBox.y + currentLogoBox.h;

  isDragging = true;
  previewCanvas.classList.add('dragging');
  previewCanvas.setPointerCapture(e.pointerId);

  if (insideLogo) {
    dragOffsetX = pos.x - currentLogoBox.x;
    dragOffsetY = pos.y - currentLogoBox.y;
  } else {
    dragOffsetX = currentLogoBox.w / 2;
    dragOffsetY = currentLogoBox.h / 2;
    updatePositionFromCoords(pos.x - dragOffsetX, pos.y - dragOffsetY);
  }
});

previewCanvas.addEventListener('pointermove', (e) => {
  if (!isDragging) return;
  const pos = getCanvasCoords(e);
  updatePositionFromCoords(pos.x - dragOffsetX, pos.y - dragOffsetY);
});

function stopDragging(e) {
  if (!isDragging) return;
  isDragging = false;
  previewCanvas.classList.remove('dragging');
  if (e.pointerId !== undefined && previewCanvas.hasPointerCapture(e.pointerId)) {
    previewCanvas.releasePointerCapture(e.pointerId);
  }
}

previewCanvas.addEventListener('pointerup', stopDragging);
previewCanvas.addEventListener('pointercancel', stopDragging);

// =========================================================
// Event Listeners controlli
// =========================================================
logoSelect.addEventListener('change', renderCanvas);

sizeSlider.addEventListener('input', renderCanvas);

marginXSlider.addEventListener('input', renderCanvas);

marginYSlider.addEventListener('input', () => {
  customVerticalMargin = true;
  renderCanvas();
});

opacitySlider.addEventListener('input', renderCanvas);

positionGrid.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;

  setActiveGridButton(btn.dataset.pos);
  renderCanvas();
});

resetValuesBtn.addEventListener('click', resetAllValues);

// Funzione di esportazione
function exportImage(mimeType, quality, suffix) {
  if (!baseImage) return;

  const extMap = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
  };

  const supportedExport = ['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)
    ? mimeType
    : 'image/png';

  const ext = extMap[supportedExport] || 'png';

  previewCanvas.toBlob(
    (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${originalFileName}_${suffix}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    supportedExport,
    quality
  );
}

// Bottone 1: Formato Originale
downloadOriginalBtn.addEventListener('click', () => {
  const quality = originalMimeType === 'image/jpeg' || originalMimeType === 'image/webp' ? 0.95 : undefined;
  exportImage(originalMimeType, quality, 'wm');
});

// Bottone 2: JPG Qualità 92%
downloadJpgBtn.addEventListener('click', () => {
  exportImage('image/jpeg', 0.92, 'wm');
});

// Avvio
updateLabels();
preloadLogos();
