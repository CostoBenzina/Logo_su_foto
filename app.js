// Configurazione percorso loghi (modifica l'estensione se usi .svg o .webp)
const LOGOS = {
  pierritecture: 'loghi/pierritecture_scritta.png',
  real_AI: 'loghi/real_AI.png',
  ParigiConsiglia_quadro: 'loghi/ParigiConsiglia_quadro.png',
  ParigiConsiglia_scritta: 'loghi/ParigiConsiglia_scritta.png',
  influoAeC: 'loghi/influoAeC.png'
};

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
function formatFractionLabel(percent) {
  if (percent <= 0) return '0%';
  const denom = Math.round(100 / percent);
  return `~1/${denom} (${percent.toFixed(1)}%)`;
}

function updateLabels() {
  const s = parseFloat(sizeSlider.value);
  const mx = parseFloat(marginXSlider.value);
  const my = parseFloat(marginYSlider.value);
  const op = parseInt(opacitySlider.value, 10);

  sizeValue.textContent = Math.abs(s - 5.56) < 0.05 ? '1/18 (5.6%)' : formatFractionLabel(s);
  marginXValue.textContent = Math.abs(mx - 8.33) < 0.05 ? '1/12 (8.3%)' : formatFractionLabel(mx);
  marginYValue.textContent = Math.abs(my - 8.33) < 0.05 ? '1/12 (8.3%)' : formatFractionLabel(my);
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

  const logoKey = logoSelect.value;
  const logoImg = loadedLogos[logoKey];
  if (!logoImg) return;

  // Calcolo dimensioni e margini basati sulla larghezza della foto
  const sizeRatio = parseFloat(sizeSlider.value) / 100;
  const marginXRatio = parseFloat(marginXSlider.value) / 100;
  const marginYRatio = parseFloat(marginYSlider.value) / 100;
  const opacity = parseInt(opacitySlider.value, 10) / 100;

  const logoW = imgW * sizeRatio;
  const aspectRatio = logoImg.naturalHeight / logoImg.naturalWidth;
  const logoH = logoW * aspectRatio;

  const padX = imgW * marginXRatio;
  const padY = imgW * marginYRatio; // Distanza calcolata sulla larghezza della foto come richiesto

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

[sizeSlider, marginXSlider, marginYSlider, opacitySlider].forEach((slider) => {
  slider.addEventListener('input', () => {
    updateLabels();
    renderCanvas();
  });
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

  // Mappa estensioni standard
  const extMap = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
  };

  // Fallback se il browser non supporta l'export diretto di formati particolari (es. HEIC/TIFF)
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
