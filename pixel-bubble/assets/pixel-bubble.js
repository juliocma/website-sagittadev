import { DialogueEditor } from './dialogue-editor.js';
import { BubbleCanvas } from './bubble-canvas.js';

const defaults = {
  bgColor: '#ffffff',
  borderColor: '#000000',
  textColor: '#000000',
  bubbleType: 'speech',
  position: 'bottom-left',
  zoomLevel: 2,
  shadow: true,
  shadowStrength: 10,
  shadowOffsetX: -1,
  shadowOffsetY: 1,
};

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The editor still works when browser storage is disabled or full.
  }
}

function readDraft() {
  try {
    return JSON.parse(readStorage('pixelBubbleDialogue'));
  } catch {
    return null;
  }
}

function readControl(input) {
  if (input.type === 'checkbox') return input.checked;
  if (input.type === 'range' || input.id === 'zoomLevel') return Number(input.value);
  return input.value;
}

function initializeControl(input, fallback) {
  const stored = readStorage(input.id);
  if (input.type === 'checkbox') {
    input.checked = stored === null ? fallback : stored === 'true';
  } else if (input.type === 'range') {
    const number = stored === null ? fallback : Number(stored);
    input.value = Number.isFinite(number) ? number : fallback;
  } else if (input.type === 'color') {
    input.value = /^#[\da-f]{6}$/i.test(stored) ? stored : fallback;
  } else {
    input.value = [...input.options].some(option => option.value === stored) ? stored : fallback;
  }
}

const settings = { ...defaults };
const editorElement = document.querySelector('#dialogue');
const canvas = document.querySelector('#bubble');
const download = document.querySelector('#download');
const dimensions = document.querySelector('#dimensions');
const status = document.querySelector('#preview-status');
const shadowControls = document.querySelector('.shadow-controls');
let renderer;
let scheduled = false;

const editor = new DialogueEditor(editorElement, document.querySelector('.toolbar'), readDraft(), () => {
  saveStorage('pixelBubbleDialogue', JSON.stringify(editor.lines));
  requestPreview();
});

function updateControls() {
  editorElement.parentElement.style.backgroundColor = settings.bgColor;
  editor.setDefaultColor(settings.textColor);
  shadowControls.hidden = !settings.shadow;
  document.querySelector('#strength-value').value = `${settings.shadowStrength}%`;
  document.querySelector('#x-value').value = settings.shadowOffsetX;
  document.querySelector('#y-value').value = settings.shadowOffsetY;
}

for (const [key, fallback] of Object.entries(defaults)) {
  const input = document.getElementById(key);
  // The previous version stored opacity from zero to 255.
  if (key === 'shadowStrength' && readStorage('pixelBubbleShadowPercent') === null) {
    const legacy = readStorage('shadowStrength');
    if (legacy !== null && legacy.trim() && Number.isFinite(Number(legacy))) {
      input.value = Math.round(Number(legacy) / 255 * 100);
      saveStorage('pixelBubbleShadowPercent', input.value);
    } else {
      input.value = fallback;
    }
  } else if (key === 'shadowStrength') {
    input.value = readStorage('pixelBubbleShadowPercent');
  } else {
    initializeControl(input, fallback);
  }
  settings[key] = readControl(input);
  input.addEventListener('input', () => {
    settings[key] = readControl(input);
    saveStorage(key === 'shadowStrength' ? 'pixelBubbleShadowPercent' : key, settings[key]);
    updateControls();
    requestPreview();
  });
}
updateControls();

function showPreviewStatus(message = '') {
  canvas.hidden = !!message;
  download.disabled = !!message;
  status.hidden = !message;
  status.textContent = message;
  dimensions.value = message ? '—' : `${canvas.width} × ${canvas.height} px`;
  if (!message) {
    canvas.setAttribute('aria-label', editor.text.trim() ? `Balão de diálogo. ${editor.text}` : 'Balão de diálogo vazio');
  }
}

function renderPreview() {
  if (!renderer) return;
  if (renderer.draw(editor.lines, settings)) showPreviewStatus();
  else showPreviewStatus('A imagem ficou grande demais. Reduza o zoom ou encurte o diálogo.');
}

function requestPreview() {
  if (!renderer || scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    scheduled = false;
    renderPreview();
  });
}

const sprite = new Image();
sprite.src = new URL('../bubble-spritesheet.png', import.meta.url).href;
try {
  await Promise.all([
    sprite.decode(),
    document.fonts.load('400 16px "Pixel Operator"'),
    document.fonts.load('700 16px "Pixel Operator"'),
  ]);
  renderer = new BubbleCanvas(canvas, sprite);
  renderPreview();
} catch {
  showPreviewStatus('Não foi possível carregar a arte ou a fonte do balão.');
}

download.addEventListener('click', () => {
  if (scheduled) renderPreview();
  if (canvas.hidden) return;
  canvas.toBlob(blob => {
    if (!blob) {
      status.hidden = false;
      status.textContent = 'Não foi possível gerar o PNG.';
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pixel-bubble.png';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');
});
