// Percorsi esatti dei file nella cartella loghi/
const LOGOS = {
  pierritecture_testo: 'loghi/pierritecture_testo.png',
  real_AI: 'loghi/real_AI.png',
  ParigiConsiglia_quadro: 'loghi/ParigiConsiglia_quadro.jpg',
  ParigiConsiglia_scritta: 'loghi/ParigiConsiglia_scritta.jpg',
  influoAeC: 'loghi/influoAeC.png'
};

const DEFAULT_SIZE_PCT = 100 / 15;     // ~6.6667% (1/15)
const DEFAULT_MARGIN_PCT = 100 / 11;   // ~9.0909% (1/11)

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

const downloadOriginalBtn = document.getElementById('downloadOriginalBtn');
const downloadJpgBtn = document.getElementById('downloadJpgBtn');

// Stato Applicazione
let baseImage = null;
let originalMimeType = 'image/jpeg';
let originalFileName = 'foto';
let loadedLogos = {};
let currentPosition = 'bottom-right';
let customVerticalMargin = false; // Se false, padY === padX (stessa distanza in pixel dal bordo orizzontale)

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
  if (Math.abs(percent - defaultPct) < 0.02) {
    return `${defaultFractionStr} (${percent.toFixed(1)}%)`;
  }
  if (percent <= 0) return '0%';
  const denom = Math.round(100 / percent);
  return `~1/${denom} (${percent.toFixed(1)}%)`;
}

function updateLabels(imgW = null, imgH = null) {
  const s = parseFloat(sizeSlider.value);
  const mx = parseFloat(marginXSlider.value);
  const op = parseInt(opacitySlider.value, 10);

  sizeValue.textContent = formatFractionLabel(s, DEFAULT_SIZE_PCT, '1/15');
  marginXValue.textContent = formatFractionLabel(mx, DEFAULT_MARGIN_PCT, '1/11');

  if (!customVerticalMargin) {
    // Mostra la stessa distanza del margine orizzontale (o la percentuale equivalente sull'altezza se c'è un'immagine)
    if (imgW && imgH) {
      const padPx = imgW * (mx / 100);
      const equivPctOfH = (padPx / imgH) * 100;
      marginYValue.textContent = `=X (${Math.round(padPx)}px / ${equivPctOfH.toFixed(1)}% H)`;
    } else {
      marginYValue.textContent = formatFractionLabel(mx, DEFAULT_MARGIN_PCT, '1/11');
    }
  } else {
    const my = parseFloat(marginYSlider.value);
    marginYValue.textContent = formatFractionLabel(my, DEFAULT_MARGIN_PCT, '1/11');
  }

  opacityValue.textContent = `${op}%`;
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

  updateLabels(imgW, imgH);

  const logoKey = logoSelect.value;
  const logoImg = loadedLogos[logoKey];
  if (!logoImg) return;

  const sizeRatio = parseFloat(sizeSlider.value) / 100;
  const marginXRatio = parseFloat(marginXSlider.value) / 100;
  const opacity = parseInt(opacitySlider.value, 10) / 100;

  const logoW = imgW * sizeRatio;
  const aspectRatio = logoImg.naturalHeight / logoImg.naturalWidth;
  const logoH = logoW * aspectRatio;

  // Distanza orizzontale in pixel basata sulla larghezza della foto
  const padX = imgW * marginXRatio;

  // Distanza verticale in pixel: per default identica a padX a prescindere dal rapporto d'aspetto
  const padY = customVerticalMargin
    ? imgW * (parseFloat(marginYSlider.value) / 100)
    : padX;

  let x = 0;
  let y = 0;

  // Calcolo asse X
  if (currentPosition.includes('left')) {
    x = padX;
  } else if (currentPosition.includes('right')) {
    x = imgW - logoW - padX;
  } else {
    x = (imgW - logoW) / 2;
  }

  // Calcolo asse Y
  if (currentPosition.includes('top')) {
    y = padY;
  } else if (currentPosition.includes('bottom')) {
    y = imgH - logoH - padY;
  } else {
    y = (imgH - logoH) / 2;
  }

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.drawImage(logoImg, x, y, logoW, logoH);
  ctx.restore();
}

// Event Listeners controlli
logoSelect.addEventListener('change', renderCanvas);

sizeSlider.addEventListener('input', () => {
  updateLabels(baseImage?.naturalWidth, baseImage?.naturalHeight);
  renderCanvas();
});

marginXSlider.addEventListener('input', () => {
  if (!customVerticalMargin) {
    marginYSlider.value = marginXSlider.value;
  }
  updateLabels(baseImage?.naturalWidth, baseImage?.naturalHeight);
  renderCanvas();
});

marginYSlider.addEventListener('input', () => {
  customVerticalMargin = true;
  updateLabels(baseImage?.naturalWidth, baseImage?.naturalHeight);
  renderCanvas();
});

opacitySlider.addEventListener('input', () => {
  updateLabels(baseImage?.naturalWidth, baseImage?.naturalHeight);
  renderCanvas();
});

positionGrid.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;

  positionGrid.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  currentPosition = btn.dataset.pos;
  renderCanvas();
});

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
