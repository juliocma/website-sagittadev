"use strict";
const $ = (id) => document.getElementById(id);
const DEFAULT = {
  text: "CASA NA ÁRVORE",
  font: "rounded",
  size: 145,
  weight: "900",
  letterSpacing: 9,
  lineHeight: 1.15,
  align: "center",
  uppercase: true,
  rotation: 0,
  curve: 0,
  waveAmplitude: 0,
  waveCycles: 1,
  wavePhase: 0,
  waveFollow: true,
  tilt: 0,
  scaleX: 100,
  scaleY: 100,
  fillMode: "gradient",
  color1: "#fff8a4",
  color2: "#ffd019",
  color3: "#ff5b0b",
  gradientAngle: 90,
  gradientMid: 42,
  rounding: 5,
  outline: "#2d1006",
  outlineWidth: 13,
  depth: 18,
  depthColor: "#963b0c",
  depthAngle: 90,
  depthShading: 48,
  bevel: 3,
  highlight: "#fffce3",
  shine: 85,
  innerShadow: 34,
  innerShadowSize: 5,
  shadow: true,
  shadowColor: "#210d04",
  shadowOpacity: 75,
  shadowBlur: 7,
  shadowDistance: 9,
  shadowAngle: 90,
  background: "#26303b",
  backgroundMode: "transparent",
  width: 1600,
  height: 500,
};
const bundledFonts = {
  sagitta: '400 145px "Sagitta Cartoon"',
  doncinho: '400 145px "Doncinho Comics"',
  andy: '700 145px "Andy"',
};
const bundledFontLoads = new Map();
function ensureBundledFont(key) {
  if (!Object.hasOwn(bundledFonts, key)) return Promise.resolve();
  if (!bundledFontLoads.has(key)) {
    const promise = document.fonts
      .load(bundledFonts[key])
      .then((faces) => {
        if (!faces.length || faces.some((face) => face.status !== "loaded"))
          throw Error("Fonte local indisponível.");
      })
      .catch((error) => {
        bundledFontLoads.delete(key);
        throw error;
      });
    bundledFontLoads.set(key, promise);
  }
  return bundledFontLoads.get(key);
}
const fonts = {
  sagitta: '"Sagitta Cartoon", "Arial Black", sans-serif',
  doncinho: '"Doncinho Comics", "Arial Black", sans-serif',
  andy: '"Andy", serif',
  rounded: '"Fredoka", "Arial Rounded MT Bold", "Arial Black", sans-serif',
  cartoon: '"Lilita One", "Arial Black", sans-serif',
  bubble: '"Baloo 2", "Arial Rounded MT Bold", "Arial Black", sans-serif',
  black: '"Arial Black", Arial, sans-serif',
  impact: 'Impact, "Arial Black", sans-serif',
  comic: '"Comic Sans MS", cursive',
  sans: "Arial, sans-serif",
  serif: "Georgia, serif",
  mono: '"Courier New", monospace',
  custom: 'SagittaLabCustom, "Arial Black", sans-serif',
};
const presets = [
  {
    name: "Dourado",
    s: {
      color1: "#fff8a4",
      color2: "#ffd019",
      color3: "#ff5b0b",
      outline: "#2d1006",
      depthColor: "#963b0c",
      highlight: "#fffce3",
    },
  },
  {
    name: "Gelo",
    s: {
      color1: "#e5ffff",
      color2: "#69dfff",
      color3: "#1485f0",
      outline: "#092348",
      depthColor: "#174b8e",
      highlight: "#ffffff",
    },
  },
  {
    name: "Selva",
    s: {
      color1: "#e7ff97",
      color2: "#90d93d",
      color3: "#238d37",
      outline: "#132c14",
      depthColor: "#25612a",
      highlight: "#efffd2",
    },
  },
  {
    name: "Doce",
    s: {
      color1: "#fff1fa",
      color2: "#ff86d4",
      color3: "#e23894",
      outline: "#591843",
      depthColor: "#a62269",
      highlight: "#ffffff",
    },
  },
  {
    name: "Lava",
    s: {
      color1: "#ffd077",
      color2: "#ff6928",
      color3: "#e31a25",
      outline: "#390d14",
      depthColor: "#8c2220",
      highlight: "#ffe9ac",
    },
  },
  {
    name: "Roxo",
    s: {
      color1: "#f4dcff",
      color2: "#b498fc",
      color3: "#7546e1",
      outline: "#291449",
      depthColor: "#5030a0",
      highlight: "#fff0ff",
    },
  },
];
let state = { ...DEFAULT },
  history = [JSON.stringify(state)],
  historyIndex = 0,
  activePreset = 0,
  zoom = 1,
  autoFit = true,
  panX = 0,
  panY = 0,
  renderQueued = false,
  previewSettleTimer = 0,
  previewFontRevision = 0,
  lastPreviewKey = "",
  customFontData = null,
  customFace = null,
  customFontToken = 0;
const inputs = new Map(),
  preview = $("preview"),
  ctx = preview.getContext("2d"),
  measure = document.createElement("canvas").getContext("2d");
const clone = (o) => JSON.parse(JSON.stringify(o));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rad = (v) => (v * Math.PI) / 180;
const px = (v) => Math.round(v) + " px";
const controls = {
  textControls: [
    ["textarea", "text", "Seu texto"],
    [
      "select",
      "font",
      "Fonte",
      [
        ["doncinho", "Doncinho Comics"],
        ["sagitta", "Sagitta Cartoon"],
        ["andy", "Andy"],
        ["rounded", "Fredoka - arredondada"],
        ["cartoon", "Lilita One - cartoon"],
        ["bubble", "Baloo 2 - divertida"],
        ["black", "Arial Black"],
        ["impact", "Impact"],
        ["comic", "Comic Sans"],
        ["sans", "Arial"],
        ["serif", "Georgia"],
        ["mono", "Monoespaçada"],
        ["custom", "Fonte importada"],
      ],
    ],
    [
      "row",
      [
        "select",
        "weight",
        "Peso",
        [
          ["400", "Normal"],
          ["700", "Negrito"],
          ["900", "Extra bold"],
        ],
      ],
      ["toggle", "uppercase", "Maiúsculas"],
    ],
    ["range", "size", "Tamanho", 20, 260, 1, px],
    ["range", "letterSpacing", "Espaço entre letras", -15, 45, 1, px],
    [
      "range",
      "lineHeight",
      "Altura da linha",
      0.7,
      2.4,
      0.05,
      (v) => v.toFixed(2) + "×",
    ],
    [
      "seg",
      "align",
      "Alinhamento",
      [
        ["left", "☰ Esq."],
        ["center", "☰ Centro"],
        ["right", "☰ Dir."],
      ],
    ],
  ],
  transformControls: [
    ["range", "rotation", "Rotação", -180, 180, 1, (v) => v + "°"],
    ["range", "curve", "Curva", -180, 180, 1, (v) => v + "°"],
    ["range", "waveAmplitude", "Onda · amplitude", 0, 120, 1, px],
    ["range", "waveCycles", "Onda · ciclos", 0.5, 4, 0.25, (v) => String(v)],
    ["range", "wavePhase", "Onda · fase", -180, 180, 1, (v) => v + "°"],
    ["toggle", "waveFollow", "Girar letras acompanhando a onda"],
    ["range", "tilt", "Inclinação das letras", -45, 45, 1, (v) => v + "°"],
    ["range", "scaleX", "Largura", 50, 180, 1, (v) => v + "%"],
    ["range", "scaleY", "Altura", 50, 180, 1, (v) => v + "%"],
    [
      "row",
      ["number", "width", "Tela (largura)", 320, 4000, 10],
      ["number", "height", "Tela (altura)", 200, 4000, 10],
    ],
  ],
  fillControls: [
    [
      "seg",
      "fillMode",
      "Tipo",
      [
        ["gradient", "Degradê"],
        ["solid", "Sólido"],
      ],
    ],
    [
      "row",
      ["color", "color1", "Superior / cor"],
      ["color", "color2", "Intermediária"],
    ],
    ["color", "color3", "Inferior"],
    ["range", "gradientAngle", "Ângulo", 0, 360, 1, (v) => v + "°"],
    ["range", "gradientMid", "Posição central", 5, 95, 1, (v) => v + "%"],
  ],
  effectControls: [
    ["range", "rounding", "Suavização dos cantos", 0, 20, 1, px],
    [
      "row",
      ["color", "outline", "Cor do contorno"],
      ["color", "depthColor", "Cor do volume"],
    ],
    ["range", "outlineWidth", "Contorno", 0, 35, 1, px],
    ["range", "depth", "Profundidade 3D", 0, 65, 1, px],
    ["range", "depthAngle", "Direção 3D", 0, 360, 1, (v) => v + "°"],
    ["range", "depthShading", "Sombreado do volume", 0, 100, 1, (v) => v + "%"],
  ],
  lightControls: [
    ["color", "highlight", "Cor do brilho"],
    ["range", "bevel", "Espessura do brilho interno", 0, 12, 1, px],
    ["range", "shine", "Intensidade do brilho", 0, 100, 1, (v) => v + "%"],
    ["range", "innerShadowSize", "Tamanho da sombra interna", 0, 18, 1, px],
    [
      "range",
      "innerShadow",
      "Intensidade da sombra interna",
      0,
      100,
      1,
      (v) => v + "%",
    ],
    ["toggle", "shadow", "Sombra projetada"],
    ["color", "shadowColor", "Cor da sombra"],
    ["range", "shadowOpacity", "Opacidade", 0, 100, 1, (v) => v + "%"],
    ["range", "shadowBlur", "Desfoque", 0, 30, 1, px],
    ["range", "shadowDistance", "Distância", 0, 45, 1, px],
    ["range", "shadowAngle", "Direção", 0, 360, 1, (v) => v + "°"],
  ],
  backgroundControls: [
    [
      "seg",
      "backgroundMode",
      "Modo",
      [
        ["transparent", "Transparente"],
        ["solid", "Cor sólida"],
      ],
    ],
    ["color", "background", "Cor do fundo"],
  ],
};
function el(tag, cls) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  return e;
}
function makeControl(spec) {
  const [type, key, label, ...args] = spec;
  if (type === "row") {
    const row = el("div", "control-row");
    for (const child of spec.slice(1)) row.append(makeControl(child));
    return row;
  }
  const wrap = el("div", "control");
  wrap.dataset.key = key;
  let input, update;
  if (type === "toggle") {
    const l = el("label", "check");
    input = el("input");
    input.type = "checkbox";
    input.id = "ctl-" + key;
    l.append(input, document.createTextNode(label));
    wrap.append(l);
    input.addEventListener("change", () => change(key, input.checked, true));
    update = (v) => (input.checked = v);
  } else {
    const head = el("label", "control-head");
    head.htmlFor = "ctl-" + key;
    head.textContent = label;
    wrap.append(head);
    if (type === "textarea") {
      input = el("textarea");
      input.maxLength = 300;
      input.rows = 3;
      input.placeholder = "Digite seu texto";
      input.addEventListener("input", () => change(key, input.value, false));
      input.addEventListener("change", commit);
    }
    if (type === "select") {
      input = el("select");
      for (const [val, name] of args[0]) {
        const o = el("option");
        o.value = val;
        o.textContent = name;
        input.append(o);
      }
      input.addEventListener("change", () => change(key, input.value, true));
    }
    if (type === "range") {
      const [min, max, step, format] = args;
      const output = el("output");
      head.append(output);
      input = el("input");
      Object.assign(input, { type: "range", min, max, step });
      input.addEventListener("input", () => change(key, +input.value, false));
      input.addEventListener("change", commit);
      update = (v) => {
        input.value = v;
        output.textContent = format(v);
      };
    }
    if (type === "number") {
      const [min, max, step] = args;
      input = el("input");
      Object.assign(input, { type: "number", min, max, step });
      input.addEventListener("change", () =>
        change(
          key,
          clamp(Math.round(Number(input.value) || DEFAULT[key]), min, max),
          true,
        ),
      );
    }
    if (type === "color") {
      const field = el("div", "color-field"),
        swatch = el("button", "color-swatch"),
        chip = el("span"),
        hex = el("input", "color-hex");
      swatch.type = "button";
      swatch.setAttribute("aria-label", "Editar " + label);
      swatch.title = "Abrir editor de cor";
      swatch.append(chip);
      input = hex;
      hex.type = "text";
      hex.maxLength = 9;
      hex.spellcheck = false;
      hex.autocomplete = "off";
      hex.setAttribute("aria-label", label + " - código HEX");
      field.append(swatch, hex);
      wrap.append(field);
      swatch.onclick = () => openColorPicker(key, label, swatch);
      const submit = () => {
        const v = normalizeColor(hex.value);
        if (v) change(key, v, true);
        else hex.value = state[key].toUpperCase();
      };
      hex.addEventListener("change", submit);
      hex.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          hex.blur();
        }
      });
      update = (v) => {
        hex.value = v.toUpperCase();
        chip.style.background = v;
        updateColorPicker(key);
      };
    }
    if (type === "seg") {
      const row = el("div", "segmented");
      row.id = "ctl-" + key;
      const buttons = args[0].map(([val, name]) => {
        const b = el("button");
        b.type = "button";
        b.textContent = name;
        b.setAttribute("aria-pressed", "false");
        b.onclick = () => change(key, val, true);
        row.append(b);
        return [val, b];
      });
      wrap.append(row);
      update = (v) =>
        buttons.forEach(([val, b]) => {
          b.classList.toggle("active", val === v);
          b.setAttribute("aria-pressed", String(val === v));
        });
    }
    if (input) {
      input.id = "ctl-" + key;
      if (type !== "color") wrap.append(input);
    }
    if (!update)
      update = (v) => {
        input.value = v;
      };
  }
  inputs.set(key, { update, wrap, input });
  return wrap;
}
function normalizeColor(value) {
  let h = String(value).trim().replace(/^#/, "");
  if (!/^(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(h))
    return null;
  if (h.length < 5) h = [...h].map((x) => x + x).join("");
  if (h.length === 8 && h.slice(6).toLowerCase() === "ff") h = h.slice(0, 6);
  return "#" + h.toLowerCase();
}
function colorParts(value) {
  const h = (normalizeColor(value) || "#000000").slice(1);
  return [0, 2, 4, 6].map((i) =>
    i === 6 && h.length === 6 ? 255 : parseInt(h.slice(i, i + 2), 16),
  );
}
function colorHex(r, g, b, a = 255) {
  return normalizeColor(
    [r, g, b, a]
      .map((x) =>
        Math.round(clamp(x, 0, 255))
          .toString(16)
          .padStart(2, "0"),
      )
      .join(""),
  );
}
function rgbToHsv(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min;
  let h = 0;
  if (d)
    h =
      60 *
      (max === r
        ? ((g - b) / d + 6) % 6
        : max === g
          ? (b - r) / d + 2
          : (r - g) / d + 4);
  return [h, max ? d / max : 0, max];
}
function hsvToRgb(h, s, v) {
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return [f(5), f(3), f(1)];
}
let pickerKey = null,
  pickerAnchor = null,
  pickerHSV = [0, 0, 0],
  pickerAlpha = 255,
  pickerUpdating = false,
  samplingColor = false;
const picker = el("div", "color-picker");
picker.hidden = true;
picker.setAttribute("role", "dialog");
picker.setAttribute("aria-label", "Editor de cor");
picker.innerHTML =
  '<div class="picker-heading"><strong id="pickerTitle">Cor</strong><button type="button" id="pickerClose" aria-label="Fechar editor de cor">×</button></div><div class="picker-sv" id="pickerSV" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100" aria-label="Saturação e brilho"><span class="picker-marker"></span></div><label class="picker-row">Matiz<input id="pickerHue" type="range" min="0" max="359" step="1"></label><label class="picker-row">Opacidade <output id="pickerOpacityLabel"></output><input id="pickerAlpha" type="range" min="0" max="100" step="1"></label><div class="picker-code"><label for="pickerHex">HEX / HEXA</label><input id="pickerHex" type="text" maxlength="9" spellcheck="false"></div><button type="button" class="picker-dropper" id="pickerDropper" title="Selecionar uma cor da tela"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m13 5 6 6M17 3a3 3 0 0 1 4 4l-9 9-6 2 2-6Z M6 18l-3 3"/></svg> Conta-gotas</button>';
document.body.append(picker);
const pSV = $("pickerSV"),
  pHue = $("pickerHue"),
  pAlpha = $("pickerAlpha"),
  pHex = $("pickerHex");
function paintPicker() {
  const [h, s, v] = pickerHSV;
  pSV.style.backgroundColor = "hsl(" + h + " 100% 50%)";
  const mark = pSV.firstElementChild;
  mark.style.left = s * 100 + "%";
  mark.style.top = (1 - v) * 100 + "%";
  pSV.setAttribute("aria-valuenow", String(Math.round(s * 100)));
  pSV.setAttribute(
    "aria-valuetext",
    "Saturação " +
      Math.round(s * 100) +
      "%, brilho " +
      Math.round(v * 100) +
      "%",
  );
  pHue.value = Math.round(h) % 360;
  pAlpha.value = Math.round((pickerAlpha / 255) * 100);
  $("pickerOpacityLabel").textContent = pAlpha.value + "%";
  const rgb = hsvToRgb(h, s, v);
  pAlpha.style.setProperty("--alpha-color", colorHex(...rgb));
  pHex.value = (state[pickerKey] || "#000000").toUpperCase();
}
function updateColorPicker(key) {
  if (pickerKey !== key || pickerUpdating) return;
  const [r, g, b, a] = colorParts(state[key]);
  const next = rgbToHsv(r, g, b);
  if (!next[1]) next[0] = pickerHSV[0];
  pickerHSV = next;
  pickerAlpha = a;
  paintPicker();
}
function positionPicker() {
  if (!pickerAnchor || picker.hidden) return;
  const r = pickerAnchor.getBoundingClientRect(),
    w = picker.offsetWidth,
    h = picker.offsetHeight;
  picker.style.left =
    clamp(r.right - w, 8, Math.max(8, innerWidth - w - 8)) + "px";
  picker.style.top =
    clamp(r.bottom + 7, 8, Math.max(8, innerHeight - h - 8)) + "px";
}
function openColorPicker(key, label, anchor) {
  if (pickerKey === key) {
    closeColorPicker();
    return;
  }
  pickerKey = key;
  pickerAnchor = anchor;
  picker.hidden = false;
  $("pickerTitle").textContent = label;
  updateColorPicker(key);
  positionPicker();
}
function closeColorPicker() {
  if (pickerKey) {
    if (document.activeElement === pHex) {
      const v = normalizeColor(pHex.value);
      if (v) change(pickerKey, v, false);
    }
    commit();
  }
  picker.hidden = true;
  pickerKey = null;
  pickerAnchor = null;
}
function setPickerColor() {
  if (!pickerKey) return;
  pickerUpdating = true;
  change(pickerKey, colorHex(...hsvToRgb(...pickerHSV), pickerAlpha), false);
  pickerUpdating = false;
  paintPicker();
}
function setSV(e) {
  const r = pSV.getBoundingClientRect();
  pickerHSV[1] = clamp((e.clientX - r.left) / r.width, 0, 1);
  pickerHSV[2] = 1 - clamp((e.clientY - r.top) / r.height, 0, 1);
  setPickerColor();
}
pSV.onpointerdown = (e) => {
  e.preventDefault();
  pSV.setPointerCapture(e.pointerId);
  setSV(e);
};
pSV.onpointermove = (e) => {
  if (pSV.hasPointerCapture(e.pointerId)) setSV(e);
};
pSV.onpointerup = (e) => {
  if (pSV.hasPointerCapture(e.pointerId)) {
    pSV.releasePointerCapture(e.pointerId);
    commit();
  }
};
pSV.onpointercancel = () => commit();
pSV.onkeydown = (e) => {
  const i = e.key === "ArrowLeft" || e.key === "ArrowRight" ? 1 : 2;
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key))
    return;
  e.preventDefault();
  pickerHSV[i] = clamp(
    pickerHSV[i] + (["ArrowRight", "ArrowUp"].includes(e.key) ? 0.02 : -0.02),
    0,
    1,
  );
  setPickerColor();
  commit();
};
pHue.oninput = () => {
  pickerHSV[0] = +pHue.value;
  setPickerColor();
};
pHue.onchange = commit;
pAlpha.oninput = () => {
  pickerAlpha = Math.round((+pAlpha.value * 255) / 100);
  setPickerColor();
};
pAlpha.onchange = commit;
pHex.onchange = () => {
  if (!pickerKey) return;
  const v = normalizeColor(pHex.value);
  if (v) change(pickerKey, v, true);
  else paintPicker();
};
pHex.onkeydown = (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    pHex.blur();
  }
};
$("pickerClose").onclick = closeColorPicker;
document.addEventListener("pointerdown", (e) => {
  if (
    !samplingColor &&
    pickerKey &&
    !picker.contains(e.target) &&
    !e.target.closest(".color-swatch")
  )
    closeColorPicker();
});
document.addEventListener("keydown", (e) => {
  if (!samplingColor && pickerKey && e.key === "Escape") closeColorPicker();
});
window.addEventListener("resize", positionPicker);
document.addEventListener("scroll", positionPicker, true);
// Use the browser's system eyedropper when available. For Firefox, allow the
// user to explicitly select a screen and sample one locally captured frame.
const sampleDialog = el("dialog", "screen-sampler");
sampleDialog.setAttribute("aria-label", "Conta-gotas da tela");
sampleDialog.innerHTML =
  '<div class="sample-header"><div><strong>Selecionar cor da tela</strong><small>Clique na imagem para aplicar a cor. Esc para cancelar.</small></div><div class="sample-readout"><span id="sampleSwatch"></span><code id="sampleCode">—</code></div><button type="button" id="sampleCancel">Cancelar</button></div><div class="sample-image"><canvas id="sampleCanvas" aria-label="Captura local da tela selecionada"></canvas></div>';
document.body.append(sampleDialog);
const sampleCanvas = $("sampleCanvas"),
  sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
let sampleResolve = null;
function finishSample(value) {
  if (!sampleResolve) return;
  const resolve = sampleResolve;
  sampleResolve = null;
  if (sampleDialog.open) sampleDialog.close();
  sampleCanvas.width = sampleCanvas.height = 1;
  resolve(value);
}
function samplePixel(e) {
  const r = sampleCanvas.getBoundingClientRect(),
    x = clamp(
      Math.floor(((e.clientX - r.left) * sampleCanvas.width) / r.width),
      0,
      sampleCanvas.width - 1,
    ),
    y = clamp(
      Math.floor(((e.clientY - r.top) * sampleCanvas.height) / r.height),
      0,
      sampleCanvas.height - 1,
    );
  const [red, green, blue] = sampleCtx.getImageData(x, y, 1, 1).data;
  return colorHex(red, green, blue);
}
sampleCanvas.addEventListener("pointermove", (e) => {
  if (!sampleResolve) return;
  const hex = samplePixel(e);
  $("sampleSwatch").style.background = hex;
  $("sampleCode").textContent = hex.toUpperCase();
});
sampleCanvas.addEventListener("click", (e) => {
  if (sampleResolve) finishSample(samplePixel(e));
});
$("sampleCancel").onclick = () => finishSample(null);
sampleDialog.addEventListener("cancel", (e) => {
  e.preventDefault();
  finishSample(null);
});
sampleDialog.addEventListener("close", () => finishSample(null));
async function captureScreenColor() {
  if (!navigator.mediaDevices?.getDisplayMedia)
    throw Error(
      "Conta-gotas de tela indisponível neste navegador. Use Chrome ou Edge, ou abra o editor por HTTPS.",
    );
  let stream, video;
  try {
    // This is initiated only by clicking the eyedropper. No audio or network transfer.
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: false,
    });
    video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    await video.play();
    if (!video.videoWidth || !video.videoHeight)
      throw Error("Não foi possível capturar a tela selecionada.");
    await new Promise((resolve) => {
      if (video.requestVideoFrameCallback) {
        let id;
        const timer = setTimeout(() => {
          if (id) video.cancelVideoFrameCallback?.(id);
          resolve();
        }, 750);
        id = video.requestVideoFrameCallback(() => {
          clearTimeout(timer);
          resolve();
        });
      } else requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
    sampleCanvas.width = video.videoWidth;
    sampleCanvas.height = video.videoHeight;
    sampleCtx.drawImage(video, 0, 0);
  } finally {
    stream?.getTracks().forEach((track) => track.stop());
    if (video) {
      video.pause();
      video.srcObject = null;
    }
  }
  return new Promise((resolve) => {
    sampleResolve = resolve;
    $("sampleCode").textContent = "—";
    $("sampleSwatch").style.background = "transparent";
    sampleDialog.showModal();
  });
}
$("pickerDropper").onclick = async () => {
  if (!pickerKey || samplingColor) return;
  const key = pickerKey,
    opacity = colorParts(state[key])[3];
  samplingColor = true;
  picker.hidden = true;
  try {
    const hex =
      typeof window.EyeDropper === "function"
        ? (await new window.EyeDropper().open()).sRGBHex
        : await captureScreenColor();
    if (hex) {
      const [r, g, b] = colorParts(hex);
      change(key, colorHex(r, g, b, opacity), true);
    }
  } catch (err) {
    if (err.name === "NotAllowedError")
      message("Seleção cancelada ou permissão de captura não concedida.");
    else if (err.name !== "AbortError")
      message(err.message || "Não foi possível selecionar a cor.");
  } finally {
    samplingColor = false;
    if (pickerKey === key) {
      picker.hidden = false;
      updateColorPicker(key);
      positionPicker();
    }
  }
};

Object.entries(controls).forEach(([id, items]) =>
  items.forEach((s) => $(id).append(makeControl(s))),
);
function sync() {
  for (const [key, obj] of inputs) obj.update(state[key]);
  for (const k of ["color2", "color3", "gradientAngle", "gradientMid"])
    inputs.get(k).wrap.style.opacity = state.fillMode === "solid" ? 0.45 : 1;
  for (const k of [
    "shadowColor",
    "shadowOpacity",
    "shadowBlur",
    "shadowDistance",
    "shadowAngle",
  ])
    inputs.get(k).wrap.style.opacity = state.shadow ? 1 : 0.45;
  for (const k of ["waveCycles", "wavePhase", "waveFollow"])
    inputs.get(k).wrap.style.opacity = state.waveAmplitude ? 1 : 0.55;
  $("undo").disabled = historyIndex <= 0;
  $("redo").disabled = historyIndex >= history.length - 1;
  document
    .querySelectorAll(".preset")
    .forEach((b, i) => b.classList.toggle("active", i === activePreset));
}
function change(key, value, finish) {
  state[key] = value;
  activePreset = -1;
  inputs.get(key)?.update(value);
  if (key === "fillMode" || key === "shadow") sync();
  if (key === "waveAmplitude")
    for (const k of ["waveCycles", "wavePhase", "waveFollow"])
      inputs.get(k).wrap.style.opacity = value ? 1 : 0.55;
  if (finish) commit();
  requestRender();
}
function commit() {
  const snap = JSON.stringify(state);
  if (history[historyIndex] !== snap) {
    history.splice(historyIndex + 1);
    history.push(snap);
    if (history.length > 100) history.shift();
    historyIndex = history.length - 1;
  }
  sync();
  try {
    localStorage.setItem("SagittaLab-state-v1", snap);
  } catch {}
}
function restoreHistory(i) {
  if (i < 0 || i >= history.length) return;
  historyIndex = i;
  state = JSON.parse(history[i]);
  activePreset = -1;
  sync();
  requestRender();
  try {
    localStorage.setItem("SagittaLab-state-v1", JSON.stringify(state));
  } catch {}
}
function message(msg) {
  $("status").textContent = msg;
}
// Keep rapid input responsive: show a small working preview, then refine
// only after the user pauses. A single queued draw always uses the latest state.
function settlePreview() {
  clearTimeout(previewSettleTimer);
  previewSettleTimer = setTimeout(() => {
    previewSettleTimer = 0;
    if (renderQueued) {
      settlePreview();
      return;
    }
    renderPreview(false);
  }, 170);
}
function requestRender() {
  settlePreview();
  if (renderQueued) return;
  renderQueued = true;
  setTimeout(
    () =>
      requestAnimationFrame(() => {
        renderQueued = false;
        renderPreview(true);
      }),
    32,
  );
}
function rgba(hex, a) {
  const [r, g, b, alpha] = colorParts(hex);
  return "rgba(" + r + "," + g + "," + b + "," + (a * alpha) / 255 + ")";
}
function mix(a, b, t) {
  const A = colorParts(a),
    B = colorParts(b);
  return colorHex(...A.map((v, i) => v * (1 - t) + B[i] * t));
}
function graphemes(s) {
  return typeof Intl.Segmenter === "function"
    ? Array.from(
        new Intl.Segmenter("pt-BR", { granularity: "grapheme" }).segment(s),
        (x) => x.segment,
      )
    : Array.from(s.normalize("NFC"));
}
// Doncinho is already a heavy display face. Never ask the browser to
// synthesize bold for it: the uniform synthetic stroke closes its counters.
function faceFont(s, size = s.size) {
  return (
    (s.font === "doncinho" ? "400" : s.weight) +
    " " +
    size +
    "px " +
    (fonts[s.font] || fonts.rounded)
  );
}
function doncinhoWeight(s) {
  if (s.font !== "doncinho") return 0;
  return Number(s.weight) >= 900 ? 1 : Number(s.weight) >= 700 ? 0.55 : 0;
}
function layout(s) {
  const font = faceFont(s);
  measure.font = font;
  let text = (
    s.uppercase ? s.text.toLocaleUpperCase("pt-BR") : s.text
  ).normalize("NFC");
  const lines = text
    .split(/\r?\n/)
    .slice(0, 30)
    .map((line) => {
      const chars = graphemes(line);
      let pos = 0;
      return {
        glyphs: chars.map((ch, i) => {
          const m = measure.measureText(ch);
          const w = m.width,
            g = {
              ch,
              x: pos + w / 2,
              w,
              left: m.actualBoundingBoxLeft || 0,
              right: m.actualBoundingBoxRight || w,
              asc: m.actualBoundingBoxAscent || 0,
              desc: m.actualBoundingBoxDescent || 0,
            };
          pos += w + (i < chars.length - 1 ? s.letterSpacing : 0);
          return g;
        }),
        get width() {
          return pos;
        },
      };
    });
  const maxWidth = Math.max(0, ...lines.map((l) => l.width));
  const glyphs = [];
  const sx = s.scaleX / 100,
    sy = s.scaleY / 100,
    rotation = rad(s.rotation);
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  const curveAngle = rad(s.curve);
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li],
      w = line.width;
    const anchor =
      s.align === "left"
        ? (w - maxWidth) / 2
        : s.align === "right"
          ? (maxWidth - w) / 2
          : 0;
    const baseline =
      (li - (lines.length - 1) / 2) * s.size * s.lineHeight + s.size * 0.32;
    const hasWave =
      s.waveAmplitude &&
      w > 0 &&
      line.glyphs.filter((g) => g.ch.trim()).length > 1;
    for (const g of line.glyphs) {
      if (!g.ch.trim()) continue;
      const u = g.x - w / 2;
      let x = u,
        y = 0,
        a = 0;
      if (Math.abs(curveAngle) > 0.0001 && w > 0) {
        const r = w / curveAngle;
        a = u / r;
        x = Math.sin(a) * r;
        y = (1 - Math.cos(a)) * r;
      }
      // Superimpose a sine wave on the original (possibly curved) baseline.
      // Its tangent is derived analytically, so the angle also works when
      // combining a wave with a circular arc.
      if (hasWave) {
        const frequency = (2 * Math.PI * s.waveCycles) / w;
        const phase = u * frequency + rad(s.wavePhase);
        y += s.waveAmplitude * Math.sin(phase);
        if (s.waveFollow)
          a = Math.atan2(
            Math.sin(a) + s.waveAmplitude * frequency * Math.cos(phase),
            Math.cos(a),
          );
      }
      x += anchor;
      y += baseline;
      a += rad(s.tilt);
      glyphs.push({ ...g, x, y, a });
      const pad = 2 + s.size * 0.015 * doncinhoWeight(s);
      for (const bx of [-g.left - g.w / 2 - pad, g.right - g.w / 2 + pad])
        for (const by of [-g.asc - pad, g.desc + pad]) {
          const gx = (x + bx * Math.cos(a) - by * Math.sin(a)) * sx,
            gy = (y + bx * Math.sin(a) + by * Math.cos(a)) * sy;
          const rx = gx * Math.cos(rotation) - gy * Math.sin(rotation),
            ry = gx * Math.sin(rotation) + gy * Math.cos(rotation);
          minX = Math.min(minX, rx);
          minY = Math.min(minY, ry);
          maxX = Math.max(maxX, rx);
          maxY = Math.max(maxY, ry);
        }
    }
  }
  if (!glyphs.length) {
    minX = -1;
    minY = -1;
    maxX = 1;
    maxY = 1;
  }
  const dx = Math.cos(rad(s.depthAngle)) * s.depth,
    dy = Math.sin(rad(s.depthAngle)) * s.depth;
  const shadowX = Math.cos(rad(s.shadowAngle)) * s.shadowDistance,
    shadowY = Math.sin(rad(s.shadowAngle)) * s.shadowDistance;
  const left =
    minX -
    s.outlineWidth -
    2 +
    Math.min(0, dx) -
    (s.shadow ? Math.max(0, -shadowX) + s.shadowBlur * 2 : 0);
  const top =
    minY -
    s.outlineWidth -
    2 +
    Math.min(0, dy) -
    (s.shadow ? Math.max(0, -shadowY) + s.shadowBlur * 2 : 0);
  const right =
    maxX +
    s.outlineWidth +
    2 +
    Math.max(0, dx) +
    (s.shadow ? Math.max(0, shadowX) + s.shadowBlur * 2 : 0);
  const bottom =
    maxY +
    s.outlineWidth +
    2 +
    Math.max(0, dy) +
    (s.shadow ? Math.max(0, shadowY) + s.shadowBlur * 2 : 0);
  return { glyphs, font, left, top, right, bottom, dx, dy, shadowX, shadowY };
}
// Exact Euclidean dilation of the swept volume. A single radius is applied
// to every boundary: exterior, enclosed counters and open notches. There is
// deliberately no per-hole width reduction or artificial transparent core.
function expandOutline(rgba, w, h, radius, radiusAt = null) {
  const far = (radius + 2) ** 2;
  const horizontal = new Float32Array(w * h);
  // Horizontal nearest-source distances, capped just outside the visible rim.
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let last = -1e9;
    for (let x = 0; x < w; x++) {
      const i = row + x;
      if (rgba[i * 4 + 3] >= 128) last = x;
      horizontal[i] = Math.min(far, (x - last) ** 2);
    }
    last = 1e9;
    for (let x = w - 1; x >= 0; x--) {
      const i = row + x;
      if (rgba[i * 4 + 3] >= 128) last = x;
      horizontal[i] = Math.min(horizontal[i], (last - x) ** 2);
    }
  }
  // Lower envelope of parabolas in each column. Together with the horizontal
  // pass this gives the Euclidean (not Manhattan) distance to the volume.
  const v = new Int32Array(h),
    z = new Float64Array(h + 1);
  const threshold = (radius + 1) ** 2;
  for (let x = 0; x < w; x++) {
    let k = 0;
    v[0] = 0;
    z[0] = -Infinity;
    z[1] = Infinity;
    for (let q = 1; q < h; q++) {
      let p = v[k];
      let cross =
        (horizontal[q * w + x] + q * q - (horizontal[p * w + x] + p * p)) /
        (2 * (q - p));
      while (cross <= z[k]) {
        p = v[--k];
        cross =
          (horizontal[q * w + x] + q * q - (horizontal[p * w + x] + p * p)) /
          (2 * (q - p));
      }
      v[++k] = q;
      z[k] = cross;
      z[k + 1] = Infinity;
    }
    k = 0;
    for (let y = 0; y < h; y++) {
      while (z[k + 1] < y) k++;
      const p = v[k],
        sq = horizontal[p * w + x] + (y - p) ** 2;
      const i = (y * w + x) * 4;
      // The half-pixel AA ramp prevents a hard, pixelated edge.
      const local = radiusAt ? radiusAt[y * w + x] : radius;
      const alpha =
        local > 0 && sq <= threshold
          ? Math.round(
              clamp(local + (radiusAt ? 0.5 : 1) - Math.sqrt(sq), 0, 1) * 255,
            )
          : 0;
      rgba[i] = rgba[i + 1] = rgba[i + 2] = 255;
      rgba[i + 3] = Math.max(rgba[i + 3], alpha);
    }
  }
  return rgba;
}
// The regular glyph already has the rounded, heavy style. For its heavier
// weights, increase the outer mass while gently opening the critical cuts
// inspired by Sagitta. Each ellipse is centered on an existing negative
// feature (normalized to the letter body); the influence fades smoothly
// so there are no seams, punched circles or artificial new holes.
const doncinhoCuts = {
  A: [[0.5, 0.43, 0.24, 0.26]],
  B: [
    [0.47, 0.3, 0.26, 0.22],
    [0.48, 0.66, 0.26, 0.24],
  ],
  E: [
    [0.76, 0.32, 0.49, 0.16],
    [0.76, 0.65, 0.49, 0.16],
  ],
  F: [[0.76, 0.32, 0.49, 0.18]],
  G: [[0.65, 0.49, 0.44, 0.28]],
  P: [[0.46, 0.32, 0.27, 0.25]],
  R: [[0.46, 0.32, 0.27, 0.25]],
  S: [
    [0.68, 0.3, 0.4, 0.23],
    [0.34, 0.69, 0.4, 0.23],
  ],
  4: [[0.47, 0.46, 0.25, 0.23]],
  5: [
    [0.65, 0.29, 0.42, 0.2],
    [0.37, 0.68, 0.39, 0.23],
  ],
  D: [[0.47, 0.49, 0.25, 0.31]],
  O: [[0.5, 0.5, 0.26, 0.33]],
  Q: [[0.5, 0.48, 0.26, 0.3]],
  0: [[0.5, 0.5, 0.26, 0.33]],
  6: [[0.52, 0.68, 0.27, 0.26]],
  8: [
    [0.5, 0.3, 0.26, 0.22],
    [0.5, 0.69, 0.26, 0.24],
  ],
  9: [[0.48, 0.32, 0.27, 0.26]],
  C: [[0.69, 0.5, 0.4, 0.25]],
};
function readableDoncinhoAlpha(rgba, w, h, em, weight, ch, bodyTop = null) {
  if (!weight) return rgba;
  const bold = em * 0.014 * weight,
    opening = em * (0.01 + 0.012 * weight);
  const cuts = doncinhoCuts[ch.normalize("NFD")[0].toUpperCase()] || [];
  if (!cuts.length) return expandOutline(rgba, w, h, bold);
  let l = w,
    r = -1,
    t = h,
    b = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (rgba[(y * w + x) * 4 + 3] < 128 || (bodyTop !== null && y < bodyTop))
        continue;
      l = Math.min(l, x);
      r = Math.max(r, x);
      t = Math.min(t, y);
      b = Math.max(b, y);
    }
  if (r <= l || b <= t) return rgba;
  const grow = new Float32Array(w * h),
    shrink = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const nx = (x - l) / (r - l),
        ny = (y - t) / (b - t);
      let protection = 0;
      for (const [cx, cy, rx, ry] of cuts) {
        const d = Math.hypot((nx - cx) / rx, (ny - cy) / ry);
        const u = clamp((1.35 - d) / 0.85, 0, 1);
        protection = Math.max(protection, u * u * (3 - 2 * u));
      }
      const offset = bold - (bold + opening) * protection;
      grow[y * w + x] = Math.max(0, offset);
      shrink[y * w + x] = Math.max(0, -offset);
    }
  const inverse = new Uint8ClampedArray(rgba);
  for (let i = 3; i < inverse.length; i += 4) inverse[i] = 255 - inverse[i];
  expandOutline(rgba, w, h, bold, grow);
  expandOutline(inverse, w, h, opening, shrink);
  for (let i = 3, p = 0; i < rgba.length; i += 4, p++)
    if (shrink[p] > 0) rgba[i] = Math.min(rgba[i], 255 - inverse[i]);
  return rgba;
}
function outputGeometry(
  s,
  {
    width = s.width,
    height = s.height,
    crop = false,
    padding = 24,
    geometry = null,
  } = {},
) {
  const l = geometry || layout(s),
    bw = Math.max(1, l.right - l.left),
    bh = Math.max(1, l.bottom - l.top);
  const fit = Math.min(1, (width - 32) / bw, (height - 32) / bh);
  return {
    l,
    fit,
    logicalW: crop ? Math.max(1, Math.ceil(bw * fit + 2 * padding)) : width,
    logicalH: crop ? Math.max(1, Math.ceil(bh * fit + 2 * padding)) : height,
  };
}
function validateOutput(w, h) {
  if (w > 8192 || h > 8192 || w * h > 33554432)
    throw Error(
      "Imagem muito grande. Reduza a resolução ou o tamanho da tela.",
    );
}
// Smooth a rasterized vector mask around its 50% coverage contour. Unlike
// clipping to the old pixels, this permits a tiny subpixel correction on
// both sides of the edge and removes staircase artifacts from traced fonts.
function softenAlpha(original, blurred, sigma) {
  const transition = clamp((255 * 0.9) / Math.max(1, sigma), 8, 160);
  const low = 127.5 - transition / 2;
  for (let i = 3; i < original.length; i += 4)
    original[i] = Math.round(
      clamp((blurred[i] - low) / transition, 0, 1) * 255,
    );
  return original;
}
// Only the live preview shares cached glyphs. Export and preset rendering
// keep independent buffers and the original high quality raster settings.
const previewMasks = new Map();
let previewMaskPixels = 0;
const PREVIEW_MASK_PIXEL_LIMIT = 3000000;
function invalidatePreviewFonts() {
  previewFontRevision++;
  previewMasks.clear();
  previewMaskPixels = 0;
  lastPreviewKey = "";
}
function getPreviewMask(key) {
  const entry = previewMasks.get(key);
  if (entry) {
    previewMasks.delete(key);
    previewMasks.set(key, entry);
  }
  return entry;
}
function storePreviewMask(key, canvas) {
  const pixels = canvas.width * canvas.height;
  if (pixels > PREVIEW_MASK_PIXEL_LIMIT) return false;
  while (
    previewMaskPixels + pixels > PREVIEW_MASK_PIXEL_LIMIT &&
    previewMasks.size
  ) {
    const [oldKey, old] = previewMasks.entries().next().value;
    previewMasks.delete(oldKey);
    previewMaskPixels -= old.width * old.height;
    // Do not resize: an in-progress draw may still reference an evicted mask.
  }
  previewMasks.set(key, canvas);
  previewMaskPixels += pixels;
  return true;
}
function draw(
  c,
  s,
  {
    width = s.width,
    height = s.height,
    scale = 1,
    background = s.backgroundMode === "solid",
    crop = false,
    padding = 24,
    geometry = null,
    opaqueBackground = false,
    region = null,
    previewQuality = null,
  } = {},
) {
  const { l, fit, logicalW, logicalH } = outputGeometry(s, {
    width,
    height,
    crop,
    padding,
    geometry,
  });
  const fullW = Math.max(1, Math.round(logicalW * scale)),
    fullH = Math.max(1, Math.round(logicalH * scale));
  const W = region ? region.w : fullW,
    H = region ? region.h : fullH;
  validateOutput(W, H);
  if (c.canvas.width !== W) c.canvas.width = W;
  if (c.canvas.height !== H) c.canvas.height = H;
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "high";
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);
  if (opaqueBackground) {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, W, H);
  }
  if (background) {
    c.fillStyle = s.background;
    c.fillRect(0, 0, W, H);
  }
  if (!l.glyphs.length) return { width: W, height: H };
  const unit = fit * scale,
    ox =
      (logicalW / 2 - ((l.left + l.right) / 2) * fit) * scale -
      (region?.x || 0),
    oy =
      (logicalH / 2 - ((l.top + l.bottom) / 2) * fit) * scale -
      (region?.y || 0);
  // Tight, screen-space buffers: no need to allocate a second full artboard for every effect.
  const X = Math.max(0, Math.floor(ox + l.left * unit - 2)),
    Y = Math.max(0, Math.floor(oy + l.top * unit - 2));
  const right = Math.min(W, Math.ceil(ox + l.right * unit + 2)),
    bottom = Math.min(H, Math.ceil(oy + l.bottom * unit + 2));
  if (X >= right || Y >= bottom) return { width: W, height: H };
  const rw = right - X,
    rh = bottom - Y;
  function buffer(w = rw, h = rh, readFrequently = false) {
    const cn = document.createElement("canvas");
    cn.width = w;
    cn.height = h;
    const t = cn.getContext(
      "2d",
      readFrequently ? { willReadFrequently: true } : undefined,
    );
    t.imageSmoothingEnabled = true;
    t.imageSmoothingQuality = "high";
    return t;
  }
  function clear(t) {
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.globalCompositeOperation = "source-over";
    t.globalAlpha = 1;
    t.filter = "none";
    t.clearRect(0, 0, t.canvas.width, t.canvas.height);
  }
  function glyphTransform(t, local = true) {
    t.translate(ox - (local ? X : 0), oy - (local ? Y : 0));
    t.scale(unit, unit);
    t.rotate(rad(s.rotation));
    t.scale(s.scaleX / 100, s.scaleY / 100);
  }
  function textSettings(t) {
    t.font = l.font;
    t.textBaseline = "alphabetic";
    t.textAlign = "left";
    t.lineJoin = "round";
    t.lineCap = "round";
  }
  const customWeight = doncinhoWeight(s);
  const resolution = Math.max(
    customWeight
      ? previewQuality === "fast"
        ? 1
        : 2
      : previewQuality === "fast"
        ? 0.75
        : 1,
    (unit * Math.max(s.scaleX, s.scaleY)) / 100,
  );
  measure.font = l.font;
  const cap = Math.max(
    1,
    measure.measureText("H").actualBoundingBoxAscent || s.size * 0.71,
  );
  const cache = new Map();
  // The face is a separately rasterized glyph mask. Use a true large font size
  // rather than scaling a low-resolution hinted bitmap.
  function glyphImage(g) {
    if (cache.has(g.ch)) return cache.get(g.ch);
    const margin =
      3 +
      Math.ceil(
        Math.max(
          Math.min(s.rounding, s.size * 0.055),
          customWeight ? s.size * 0.04 : 0,
        ),
      );
    const left = Math.floor(-g.left - margin),
      top = Math.floor(-g.asc - margin),
      gw = Math.max(1, Math.ceil(g.left + g.right + margin * 2)),
      gh = Math.max(1, Math.ceil(g.asc + g.desc + margin * 2));
    const pw = Math.max(1, Math.ceil(gw * resolution)),
      ph = Math.max(1, Math.ceil(gh * resolution));
    const maskKey = previewQuality
      ? JSON.stringify([
          previewFontRevision,
          l.font,
          s.weight,
          s.rounding,
          resolution,
          cap,
          g.ch,
          g.w,
          left,
          top,
          pw,
          ph,
        ])
      : null;
    let maskCanvas = maskKey && getPreviewMask(maskKey);
    let sharedMask = !!maskCanvas;
    const ink = buffer(pw, ph, !maskCanvas);
    if (!maskCanvas) {
      const mask = buffer(pw, ph, true);
      textSettings(mask);
      mask.font = faceFont(s, s.size * resolution);
      mask.fillStyle = "#fff";
      mask.fillText(g.ch, -left * resolution, -top * resolution);

      if (customWeight) {
        const pixels = mask.getImageData(0, 0, pw, ph);
        readableDoncinhoAlpha(
          pixels.data,
          pw,
          ph,
          s.size * resolution,
          customWeight,
          g.ch,
          (-top - cap * 1.04) * resolution,
        );
        mask.putImageData(pixels, 0, 0);
      }

      const smooth =
        (0.28 + Math.min(s.rounding, s.size * 0.055) * 0.35) * resolution;
      if (smooth > 0.35) {
        ink.filter = "blur(" + smooth + "px)";
        ink.drawImage(mask.canvas, 0, 0);
        ink.filter = "none";
        const original = mask.getImageData(0, 0, pw, ph),
          blurred = ink.getImageData(0, 0, pw, ph);
        softenAlpha(original.data, blurred.data, smooth);
        mask.putImageData(original, 0, 0);
        clear(ink);
      }
      maskCanvas = mask.canvas;
      if (maskKey) sharedMask = storePreviewMask(maskKey, maskCanvas);
    }
    // Gradient is anchored to the cap height, not to each glyph's bounding box:
    // accents remain bright and letters share the same color horizon.
    ink.save();
    ink.scale(resolution, resolution);
    ink.translate(-left, -top);
    if (s.fillMode === "solid") ink.fillStyle = s.color1;
    else {
      const a = rad(s.gradientAngle),
        cx = g.w / 2,
        cy = -cap / 2,
        half = Math.max(
          1,
          (Math.abs(Math.cos(a)) * g.w + Math.abs(Math.sin(a)) * cap) / 2,
        );
      const gx = Math.cos(a) * half,
        gy = Math.sin(a) * half;
      const f = ink.createLinearGradient(cx - gx, cy - gy, cx + gx, cy + gy);
      f.addColorStop(0, s.color1);
      f.addColorStop(s.gradientMid / 100, s.color2);
      f.addColorStop(1, s.color3);
      ink.fillStyle = f;
    }
    ink.fillRect(left, top, pw / resolution, ph / resolution);
    ink.restore();
    ink.globalCompositeOperation = "destination-in";
    ink.drawImage(maskCanvas, 0, 0);
    ink.globalCompositeOperation = "source-over";
    const result = {
      mask: maskCanvas,
      sharedMask,
      ink: ink.canvas,
      left,
      top,
      w: pw / resolution,
      h: ph / resolution,
    };
    cache.set(g.ch, result);
    return result;
  }
  function glyphRelevant(g) {
    const sx = s.scaleX / 100,
      sy = s.scaleY / 100,
      a = g.a,
      r = rad(s.rotation);
    let left = Infinity,
      top = Infinity,
      right = -Infinity,
      bottom = -Infinity;
    for (const x of [-g.left - g.w / 2, g.right - g.w / 2])
      for (const y of [-g.asc, g.desc]) {
        const gx = (g.x + x * Math.cos(a) - y * Math.sin(a)) * sx;
        const gy = (g.y + x * Math.sin(a) + y * Math.cos(a)) * sy;
        const px = ox + (gx * Math.cos(r) - gy * Math.sin(r)) * unit;
        const py = oy + (gx * Math.sin(r) + gy * Math.cos(r)) * unit;
        left = Math.min(left, px);
        right = Math.max(right, px);
        top = Math.min(top, py);
        bottom = Math.max(bottom, py);
      }
    const pad =
      (s.outlineWidth +
        s.depth +
        (s.shadow ? s.shadowDistance + 3 * s.shadowBlur : 0) +
        s.innerShadowSize +
        3 * s.bevel +
        10 +
        s.size * 0.015 * customWeight) *
      unit;
    return (
      right + pad >= 0 && bottom + pad >= 0 && left - pad <= W && top - pad <= H
    );
  }
  function drawGlyphs(t, kind, local = true) {
    t.save();
    glyphTransform(t, local);
    for (const g of l.glyphs) {
      if (region && !glyphRelevant(g)) continue;
      const im = glyphImage(g);
      t.save();
      t.translate(g.x, g.y);
      t.rotate(g.a);
      if (im[kind])
        t.drawImage(im[kind], im.left - g.w / 2, im.top, im.w, im.h);
      t.restore();
    }
    t.restore();
  }
  const face = buffer();
  drawGlyphs(face, "mask");
  const layer = buffer(),
    silhouette = buffer(),
    volume = buffer();
  const opaqueFace = (
    s.fillMode === "solid" ? [s.color1] : [s.color1, s.color2, s.color3]
  ).every((color) => colorParts(color)[3] === 255);
  const opaqueDepth = s.depth <= 0 || colorParts(s.depthColor)[3] === 255;
  const dx = l.dx * unit,
    dy = l.dy * unit,
    steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 1.15));
  // Sweep the actual softened face through the depth first, then derive the
  // entire contour from that one alpha mask. The front is composed afterward.
  if (!dx && !dy) volume.drawImage(face.canvas, 0, 0);
  else
    for (let i = steps; i >= 0; i--) {
      const t = i / steps;
      volume.drawImage(face.canvas, dx * t, dy * t);
    }
  if (s.outlineWidth > 0) {
    const expanded = volume.getImageData(0, 0, rw, rh);
    expandOutline(expanded.data, rw, rh, s.outlineWidth * unit);
    silhouette.putImageData(expanded, 0, 0);
    if (!opaqueFace || !opaqueDepth) {
      // Translucent face/depth must not reveal a backing color underneath.
      silhouette.globalCompositeOperation = "destination-out";
      silhouette.drawImage(volume.canvas, 0, 0);
      silhouette.globalCompositeOperation = "source-over";
    }
  }
  if (s.shadow && s.shadowOpacity && colorParts(s.shadowColor)[3]) {
    // Shadow mask is independent of the visible outline and never leaves a solid source underneath.
    const shadowMask = buffer();
    shadowMask.drawImage(volume.canvas, 0, 0);
    if (s.outlineWidth > 0) shadowMask.drawImage(silhouette.canvas, 0, 0);
    clear(layer);
    layer.filter =
      s.shadowBlur > 0 ? "blur(" + s.shadowBlur * unit + "px)" : "none";
    layer.drawImage(shadowMask.canvas, l.shadowX * unit, l.shadowY * unit);
    layer.filter = "none";
    layer.globalCompositeOperation = "source-in";
    layer.fillStyle = rgba(s.shadowColor, s.shadowOpacity / 100);
    layer.fillRect(0, 0, rw, rh);
    layer.globalCompositeOperation = "source-over";
    c.drawImage(layer.canvas, X, Y);
    shadowMask.canvas.width = shadowMask.canvas.height = 1;
  }
  if (s.outlineWidth > 0) {
    silhouette.globalCompositeOperation = "source-in";
    silhouette.fillStyle = s.outline;
    silhouette.fillRect(0, 0, rw, rh);
    silhouette.globalCompositeOperation = "source-over";
    c.drawImage(silhouette.canvas, X, Y);
  }
  // Compose opaque depth cross-sections first, then apply the selected alpha once.
  // Remove the face so a translucent fill does not reveal an artificial backing layer.
  if (s.depth > 0 && colorParts(s.depthColor)[3]) {
    clear(volume);
    const bands = Math.min(48, steps + 1);
    let prevBand = -1;
    for (let i = steps; i >= 0; i--) {
      const t = i / steps,
        band = Math.round(t * (bands - 1));
      if (band !== prevBand) {
        prevBand = band;
        clear(layer);
        layer.drawImage(face.canvas, 0, 0);
        const shade = ((band / Math.max(1, bands - 1)) * s.depthShading) / 100;
        layer.globalCompositeOperation = "source-in";
        layer.fillStyle = mix(s.depthColor, s.outline, shade).slice(0, 7);
        layer.fillRect(0, 0, rw, rh);
        layer.globalCompositeOperation = "source-over";
      }
      volume.drawImage(layer.canvas, dx * t, dy * t);
    }
    if (!opaqueFace) {
      volume.globalCompositeOperation = "destination-out";
      volume.drawImage(face.canvas, 0, 0);
      volume.globalCompositeOperation = "source-over";
    }
    c.save();
    c.globalAlpha = colorParts(s.depthColor)[3] / 255;
    c.drawImage(volume.canvas, X, Y);
    c.restore();
  }

  silhouette.canvas.width = silhouette.canvas.height = 1;
  volume.canvas.width = volume.canvas.height = 1;
  drawGlyphs(c, "ink", false);
  // Directional inner bevel. Subtracting a translated mask from the original
  // creates illumination on the inner edge only, including letter counters.
  function innerEdge(offsetX, offsetY, color, opacity, blur = 0) {
    if (opacity <= 0 || (!offsetX && !offsetY)) return;
    clear(layer);
    layer.drawImage(face.canvas, 0, 0);
    layer.globalCompositeOperation = "destination-out";
    if (blur > 0) layer.filter = "blur(" + blur + "px)";
    layer.drawImage(face.canvas, offsetX, offsetY);
    layer.filter = "none";
    layer.globalCompositeOperation = "source-in";
    layer.fillStyle = color;
    layer.fillRect(0, 0, rw, rh);
    layer.globalCompositeOperation = "source-over";
    c.save();
    c.globalAlpha = opacity;
    c.drawImage(layer.canvas, X, Y);
    c.restore();
  }
  if (s.innerShadowSize > 0 && s.innerShadow > 0) {
    const q = s.innerShadowSize * unit;
    innerEdge(
      -q * 0.22,
      -q,
      mix(s.depthColor, s.outline, 0.18),
      s.innerShadow / 100,
      q * 0.48,
    );
  }
  if (s.bevel > 0 && s.shine > 0) {
    const q = s.bevel * unit,
      intensity = s.shine / 100;
    // Broad, soft upper transition plus a narrow, crisp specular rim. A
    // separate warm reflection follows the lower edge rather than bleaching
    // the whole face. All three passes remain clipped to the glyph.
    const lowerColor = s.fillMode === "solid" ? s.color1 : s.color3;
    const warmRim = mix(lowerColor, s.highlight, 0.4);
    innerEdge(q * 0.12, q * 1.35, s.highlight, intensity * 0.24, q * 0.72);
    innerEdge(
      q * 0.1,
      q * 0.56,
      s.highlight,
      Math.min(1, intensity * 1.18),
      q * 0.09,
    );
    innerEdge(-q * 0.045, -q * 0.38, warmRim, intensity * 0.56, q * 0.08);
  }
  // Release the transient surfaces (especially important for large exports).
  for (const t of [face, layer, silhouette, volume]) {
    t.canvas.width = 1;
    t.canvas.height = 1;
  }
  for (const v of cache.values()) {
    if (!v.sharedMask) v.mask.width = v.mask.height = 1;
    v.ink.width = v.ink.height = 1;
  }
  return { width: W, height: H };
}

function exportTiles(W, H, margin, factor = 2) {
  // Keep temporary tiles well below the browser's canvas pixel limit.
  const maxSide = Math.floor(4096 / factor);
  const coreW = Math.max(128, Math.min(1152, maxSide - margin * 2));
  const coreH = Math.max(128, Math.min(768, maxSide - margin * 2));
  const tiles = [];
  for (let y = 0; y < H; y += coreH)
    for (let x = 0; x < W; x += coreW) {
      const w = Math.min(coreW, W - x),
        h = Math.min(coreH, H - y);
      const left = Math.max(0, x - margin),
        top = Math.max(0, y - margin);
      const right = Math.min(W, x + w + margin),
        bottom = Math.min(H, y + h + margin);
      tiles.push({ x, y, w, h, left, top, rw: right - left, rh: bottom - top });
    }
  return tiles;
}
async function drawExport(c, s, options, onProgress = () => {}) {
  const { l, fit, logicalW, logicalH } = outputGeometry(s, options);
  const scale = options.scale || 1;
  const W = Math.max(1, Math.round(logicalW * scale)),
    H = Math.max(1, Math.round(logicalH * scale));
  validateOutput(W, H);
  if (scale < 2) return draw(c, s, { ...options, geometry: l });
  const margin =
    Math.ceil(
      (s.outlineWidth +
        s.depth +
        (s.shadow ? s.shadowDistance + 3 * s.shadowBlur : 0) +
        s.innerShadowSize +
        3 * s.bevel +
        10) *
        fit *
        scale,
    ) + 2;
  // Extreme effects can need a large overlap; preserve the requested output
  // using the improved native-density raster path rather than exceeding limits.
  const factor = 2;
  if (margin > 650) return draw(c, s, { ...options, geometry: l });
  const tiles = exportTiles(W, H, margin, factor);
  c.canvas.width = W;
  c.canvas.height = H;
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "high";
  const scratch = document.createElement("canvas"),
    t = scratch.getContext("2d");
  try {
    for (const [index, tile] of tiles.entries()) {
      onProgress(index, tiles.length);
      await new Promise((resolve) => setTimeout(resolve, 0));
      const region = {
        x: tile.left * factor,
        y: tile.top * factor,
        w: tile.rw * factor,
        h: tile.rh * factor,
      };
      draw(t, s, { ...options, geometry: l, scale: scale * factor, region });
      // Filter the whole padded tile, clip only the destination. The
      // resampling kernel can see neighboring pixels across the core edge.
      c.save();
      c.beginPath();
      c.rect(tile.x, tile.y, tile.w, tile.h);
      c.clip();
      c.drawImage(scratch, tile.left, tile.top, tile.rw, tile.rh);
      c.restore();
      scratch.width = scratch.height = 1;
    }
  } finally {
    scratch.width = scratch.height = 1;
  }
  onProgress(tiles.length, tiles.length);
  return { width: W, height: H };
}

// Render only as many pixels as the displayed preview reasonably needs.
// The document's logical size and all export resolutions stay unchanged.
function previewScale(width, height, view, dpr, fast = false) {
  const pixelBudget = fast ? 250000 : 1600000;
  const density = Math.min(
    fast ? 0.6 : 1,
    Math.max(fast ? 0.15 : 0.25, view * dpr * (fast ? 0.75 : 1)),
  );
  return Math.min(
    density,
    Math.sqrt(pixelBudget / Math.max(1, width * height)),
  );
}
function renderPreview(fast = false) {
  try {
    const scale = previewScale(
      state.width,
      state.height,
      viewFactor(),
      window.devicePixelRatio || 1,
      fast,
    );
    const key = JSON.stringify([state, scale, fast, previewFontRevision]);
    if (lastPreviewKey === key) return;
    draw(ctx, state, { scale, previewQuality: fast ? "fast" : "settled" });
    lastPreviewKey = key;
    $("dimensions").textContent = state.width + " × " + state.height + " px";
    sizePreview();
    message(
      state.text.trim()
        ? "Pronto para exportar"
        : "Digite um texto para começar",
    );
  } catch (e) {
    message(e.message);
  }
}
function fitFactor() {
  const stage = $("stage");
  return Math.max(
    0.02,
    Math.min(
      (stage.clientWidth - 44) / state.width,
      (stage.clientHeight - 66) / state.height,
      1,
    ),
  );
}
function viewFactor() {
  return autoFit ? fitFactor() : zoom;
}
function sizePreview() {
  const stage = $("stage"),
    frame = $("canvasFrame"),
    factor = viewFactor();
  frame.style.width = Math.round(state.width * factor) + "px";
  frame.style.height = Math.round(state.height * factor) + "px";
  frame.style.left = stage.clientWidth / 2 + panX + "px";
  frame.style.top = stage.clientHeight / 2 + panY + "px";
  $("zoomLabel").textContent = Math.round(factor * 100) + "%";
}
function fitView() {
  autoFit = true;
  panX = panY = 0;
  sizePreview();
  settlePreview();
}
function zoomAt(mult, clientX, clientY) {
  const stage = $("stage"),
    r = stage.getBoundingClientRect(),
    old = viewFactor(),
    next = clamp(old * mult, 0.02, 8),
    x = (clientX ?? r.left + r.width / 2) - r.left - r.width / 2,
    y = (clientY ?? r.top + r.height / 2) - r.top - r.height / 2;
  panX = x - ((x - panX) * next) / old;
  panY = y - ((y - panY) * next) / old;
  autoFit = false;
  zoom = next;
  sizePreview();
  settlePreview();
}
const stage = $("stage");
let drag = null;
stage.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    const d =
      e.deltaY *
      (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? stage.clientHeight : 1);
    zoomAt(Math.exp(-clamp(d, -400, 400) * 0.0025), e.clientX, e.clientY);
  },
  { passive: false },
);
stage.addEventListener("pointerdown", (e) => {
  if ((e.button !== 0 && e.button !== 1) || drag) return;
  e.preventDefault();
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, px: panX, py: panY };
  stage.setPointerCapture(e.pointerId);
  stage.classList.add("panning");
});
stage.addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  panX = drag.px + e.clientX - drag.x;
  panY = drag.py + e.clientY - drag.y;
  sizePreview();
});
function endPan(e) {
  if (!drag || drag.id !== e.pointerId) return;
  drag = null;
  stage.classList.remove("panning");
}
stage.addEventListener("pointerup", endPan);
stage.addEventListener("pointercancel", endPan);
stage.addEventListener("lostpointercapture", endPan);
stage.addEventListener("dblclick", fitView);
function renderPresets() {
  const holder = $("presets");
  holder.replaceChildren();
  presets.forEach((p, i) => {
    const b = el("button", "preset");
    b.type = "button";
    b.title = "Aplicar estilo " + p.name;
    b.classList.toggle("active", i === activePreset);
    const cn = el("canvas");
    const s = {
      ...DEFAULT,
      ...p.s,
      text: "Aa",
      size: 70,
      width: 160,
      height: 104,
      depth: 7,
      outlineWidth: 4,
      rounding: 1,
      bevel: 1,
      shadowBlur: 2,
      shadowDistance: 3,
      letterSpacing: 5,
      uppercase: false,
    };
    draw(cn.getContext("2d"), s);
    b.append(cn, document.createTextNode(p.name));
    b.onclick = () => {
      state = {
        ...state,
        ...Object.fromEntries(
          [
            "rounding",
            "outlineWidth",
            "depth",
            "depthAngle",
            "depthShading",
            "bevel",
            "shine",
            "innerShadow",
            "innerShadowSize",
            "gradientAngle",
            "gradientMid",
          ].map((k) => [k, DEFAULT[k]]),
        ),
        ...p.s,
        fillMode: "gradient",
      };
      activePreset = i;
      commit();
      requestRender();
    };
    holder.append(b);
  });
}
function sanitize(obj) {
  const s = { ...DEFAULT };
  for (const key of Object.keys(DEFAULT)) {
    const v = obj?.[key],
      d = DEFAULT[key],
      ctl = inputs.get(key)?.input;
    if (typeof d === "boolean") {
      if (typeof v === "boolean") s[key] = v;
    } else if (typeof d === "number") {
      if (typeof v === "number" && Number.isFinite(v))
        s[key] = clamp(v, ctl ? +ctl.min : -10000, ctl ? +ctl.max : 10000);
    } else if (typeof v === "string") {
      if (key === "text") s[key] = v.slice(0, 300);
      else if (d.startsWith("#") && normalizeColor(v))
        s[key] = normalizeColor(v);
      else if (
        ctl?.tagName === "SELECT" &&
        Array.from(ctl.options).some((o) => o.value === v)
      )
        s[key] = v;
      else if (
        (key === "align" && ["left", "center", "right"].includes(v)) ||
        (key === "fillMode" && ["solid", "gradient"].includes(v)) ||
        (key === "backgroundMode" && ["solid", "transparent"].includes(v))
      )
        s[key] = v;
    }
  }
  return s;
}
// Personal styles are independent of a project: preserve its text and canvas.
const STYLE_STORAGE = "SagittaLab-styles-v1";
const styleDialog = $("styleDialog");
const styleName = $("styleName");
let personalStyles = [];
let styleBusy = false,
  renameIndex = -1;
function styleSettings(settings) {
  const { text, width, height, ...appearance } = sanitize(settings);
  return appearance;
}
function styleFeedback(text, error = false) {
  $("styleFeedback").textContent = text;
  $("styleFeedback").classList.toggle("error", error);
}
function loadPersonalStyles() {
  try {
    const list = JSON.parse(localStorage.getItem(STYLE_STORAGE) || "[]");
    if (!Array.isArray(list)) throw Error();
    return list
      .filter(
        (p) =>
          p &&
          typeof p.name === "string" &&
          p.name.trim() &&
          p.settings &&
          typeof p.settings === "object",
      )
      .map((p) => ({
        name: p.name.trim().slice(0, 80),
        settings: styleSettings(p.settings),
        customFont:
          typeof p.customFont === "string" && p.customFont.startsWith("data:")
            ? p.customFont
            : null,
      }));
  } catch {
    styleFeedback("Não foi possível ler os estilos salvos.", true);
    return [];
  }
}
function persistStyles(next) {
  try {
    localStorage.setItem(STYLE_STORAGE, JSON.stringify(next));
    personalStyles = next;
    renderPersonalStyles();
    return true;
  } catch {
    styleFeedback(
      "Não foi possível salvar. O armazenamento local pode estar cheio ou bloqueado.",
      true,
    );
    return false;
  }
}
function currentStyle(name) {
  if (state.font === "custom" && !customFontData)
    throw Error("Importe a fonte personalizada antes de salvar o estilo.");
  return {
    name,
    settings: styleSettings(state),
    customFont: state.font === "custom" ? customFontData : null,
  };
}
function styleButton(label, handler, className = "") {
  const b = el("button", className);
  b.type = "button";
  b.textContent = label;
  b.onclick = handler;
  return b;
}
function clearRename() {
  renameIndex = -1;
  styleName.value = "";
  $("saveStyle").textContent = "Salvar estilo atual";
  $("cancelRename").hidden = true;
}
function renderPersonalStyles() {
  const holder = $("personalStyles");
  holder.replaceChildren();
  $("openStyles").textContent = personalStyles.length
    ? "Meus estilos (" + personalStyles.length + ")"
    : "Meus estilos";
  if (!personalStyles.length) {
    const empty = el("p", "style-empty");
    empty.textContent = "Nenhum estilo personalizado salvo.";
    holder.append(empty);
    return;
  }
  personalStyles.forEach((p, i) => {
    const row = el("div", "saved-style");
    const sample = el("span", "saved-style-sample");
    sample.textContent = "Aa";
    sample.style.color = p.settings.color2;
    sample.style.background =
      p.settings.fillMode === "solid"
        ? p.settings.color1
        : "linear-gradient(180deg," +
          p.settings.color1 +
          "," +
          p.settings.color2 +
          "," +
          p.settings.color3 +
          ")";
    sample.style.borderColor = p.settings.outline;
    sample.style.textShadow = "0 2px 1px " + p.settings.depthColor;
    const label = el("strong", "saved-style-name");
    label.textContent = p.name;
    const info = el("div", "saved-style-info");
    info.append(sample, label);
    const actions = el("div", "saved-style-actions");
    actions.append(
      styleButton("Aplicar", () => applyPersonalStyle(i), "style-apply"),
      styleButton("Atualizar", () => {
        if (
          !confirm(
            "Substituir o estilo “" + p.name + "” pelas configurações atuais?",
          )
        )
          return;
        try {
          const next = personalStyles.slice();
          next[i] = currentStyle(p.name);
          if (persistStyles(next)) {
            clearRename();
            styleFeedback("Estilo atualizado.");
          }
        } catch (err) {
          styleFeedback(err.message, true);
        }
      }),
      styleButton("Renomear", () => {
        renameIndex = i;
        styleName.value = p.name;
        $("saveStyle").textContent = "Salvar nome";
        $("cancelRename").hidden = false;
        styleName.focus();
        styleName.select();
      }),
      styleButton(
        "Excluir",
        () => {
          if (!confirm("Excluir o estilo “" + p.name + "”?")) return;
          if (persistStyles(personalStyles.filter((_, j) => j !== i))) {
            clearRename();
            styleFeedback("Estilo excluído.");
          }
        },
        "style-remove",
      ),
    );
    row.append(info, actions);
    holder.append(row);
  });
}
async function applyPersonalStyle(i) {
  if (styleBusy) return;
  const p = personalStyles[i];
  if (!p) return;
  styleBusy = true;
  styleDialog
    .querySelectorAll("button, input")
    .forEach((e) => (e.disabled = true));
  try {
    const next = { ...state, ...p.settings };
    if (next.font === "custom") {
      if (!p.customFont)
        throw Error("A fonte deste estilo não está disponível.");
      const bytes = Uint8Array.from(atob(p.customFont.split(",")[1]), (c) =>
        c.charCodeAt(0),
      );
      if (!(await installFont(bytes.buffer)))
        throw Error("Não foi possível carregar a fonte.");
      customFontData = p.customFont;
    } else {
      await ensureBundledFont(next.font);
    }
    state = next;
    activePreset = -1;
    commit();
    requestRender();
    styleDialog.close();
  } catch (err) {
    styleFeedback(err.message || "Não foi possível aplicar o estilo.", true);
  } finally {
    styleBusy = false;
    styleDialog
      .querySelectorAll("button, input")
      .forEach((e) => (e.disabled = false));
  }
}
$("openStyles").onclick = () => {
  clearRename();
  styleFeedback("");
  renderPersonalStyles();
  styleDialog.showModal();
};
$("closeStyles").onclick = () => styleDialog.close();
styleDialog.addEventListener("cancel", (e) => {
  if (styleBusy) e.preventDefault();
});
$("cancelRename").onclick = clearRename;
$("styleForm").onsubmit = (e) => {
  e.preventDefault();
  const name = styleName.value.trim();
  if (!name) return styleFeedback("Informe um nome para o estilo.", true);
  if (
    personalStyles.some(
      (p, i) =>
        i !== renameIndex &&
        p.name.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR"),
    )
  )
    return styleFeedback(
      "Já existe um estilo com esse nome. Use Atualizar para substituir.",
      true,
    );
  try {
    const next = personalStyles.slice();
    const renaming = renameIndex >= 0;
    if (renaming) next[renameIndex] = { ...next[renameIndex], name };
    else next.push(currentStyle(name));
    if (persistStyles(next)) {
      clearRename();
      styleFeedback(
        renaming ? "Estilo renomeado." : "Estilo salvo neste navegador.",
      );
    }
  } catch (err) {
    styleFeedback(err.message, true);
  }
};
personalStyles = loadPersonalStyles();
renderPersonalStyles();
function downloadBlob(blob, name) {
  const u = URL.createObjectURL(blob),
    a = el("a");
  a.href = u;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 10000);
}
async function installFont(data) {
  const token = ++customFontToken;
  const f = new FontFace("SagittaLabCustom", data);
  await f.load();
  if (token !== customFontToken) return false;
  if (customFace) document.fonts.delete(customFace);
  document.fonts.add(f);
  customFace = f;
  invalidatePreviewFonts();
  return true;
}
$("fontFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 10 * 1024 * 1024) {
    message("Fonte muito grande (limite: 10 MB).");
    return;
  }
  try {
    const data = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
    if (await installFont(await file.arrayBuffer())) {
      customFontData = data;
      state.font = "custom";
      commit();
      requestRender();
      message("Fonte importada: " + file.name);
    }
  } catch {
    message("Não foi possível carregar a fonte.");
  }
  e.target.value = "";
});
$("undo").onclick = () => restoreHistory(historyIndex - 1);
$("redo").onclick = () => restoreHistory(historyIndex + 1);
$("reset").onclick = () => {
  state = { ...DEFAULT };
  activePreset = 0;
  commit();
  requestRender();
};
$("fit").onclick = fitView;
$("zoomIn").onclick = () => zoomAt(1.25);
$("zoomOut").onclick = () => zoomAt(1 / 1.25);
$("fullScreen").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await $("stage").requestFullscreen();
  } catch {
    message("Tela cheia indisponível neste navegador.");
  }
};
new ResizeObserver(() => {
  sizePreview();
  settlePreview();
}).observe($("stage"));
$("saveProject").onclick = () => {
  downloadBlob(
    new Blob(
      [
        JSON.stringify(
          {
            version: 1,
            settings: state,
            customFont: state.font === "custom" ? customFontData : null,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    ),
    "SagittaLab-projeto.json",
  );
  message("Projeto preparado para download.");
};
$("loadProject").onclick = () => $("projectFile").click();
$("projectFile").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 16 * 1024 * 1024) throw Error();
    const data = JSON.parse(await file.text());
    if (!data.settings || data.version !== 1) throw Error();
    const next = sanitize(data.settings);
    if (next.font === "custom") {
      if (
        typeof data.customFont !== "string" ||
        !data.customFont.startsWith("data:")
      )
        throw Error();
      const bytes = Uint8Array.from(atob(data.customFont.split(",")[1]), (c) =>
        c.charCodeAt(0),
      );
      if (!(await installFont(bytes.buffer))) return;
      customFontData = data.customFont;
    }
    state = next;
    activePreset = -1;
    commit();
    requestRender();
    message("Projeto carregado.");
  } catch {
    message("Arquivo de projeto inválido ou fonte indisponível.");
  }
  e.target.value = "";
};
const dialog = $("exportDialog");
function exportOptions() {
  const crop = $("cropExport").checked;
  return {
    scale: +$("exportScale").value,
    crop,
    padding: clamp(+$("exportPadding").value || 0, 0, 150),
    background: $("format").value === "jpeg" || !$("transparentExport").checked,
    opaqueBackground: $("format").value === "jpeg",
  };
}
function exportInfo() {
  const o = exportOptions(),
    l = layout(state),
    bw = l.right - l.left,
    bh = l.bottom - l.top,
    fit = Math.min(1, (state.width - 32) / bw, (state.height - 32) / bh);
  const w =
      (o.crop ? Math.ceil(bw * fit + 2 * o.padding) : state.width) * o.scale,
    h = (o.crop ? Math.ceil(bh * fit + 2 * o.padding) : state.height) * o.scale;
  const invalid = w > 8192 || h > 8192 || w * h > 33554432;
  $("exportInfo").textContent = invalid
    ? "Imagem muito grande. Reduza a resolução."
    : w +
      " × " +
      h +
      " px · " +
      (o.background ? "Fundo sólido" : "Fundo transparente");
  $("download").disabled = invalid || !state.text.trim();
  $("transparentExport").disabled = $("format").value === "jpeg";
  $("exportPadding").disabled = !o.crop;
}
$("export").onclick = async () => {
  try {
    await ensureBundledFont(state.font);
  } catch {
    message("Não foi possível carregar a fonte local.");
    return;
  }
  if (!state.text.trim()) {
    message("Digite um texto antes de exportar.");
    return;
  }
  const safe = state.text
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  $("fileName").value = safe || "SagittaLab-texto";
  $("transparentExport").checked = state.backgroundMode === "transparent";
  dialog.showModal();
  exportInfo();
};
$("closeExport").onclick = () => dialog.close();
[
  "format",
  "exportScale",
  "cropExport",
  "exportPadding",
  "transparentExport",
].forEach((id) => $(id).addEventListener("input", exportInfo));
$("exportForm").onsubmit = async (e) => {
  e.preventDefault();
  const b = $("download");
  b.disabled = true;
  try {
    await ensureBundledFont(state.font);
    const c = el("canvas"),
      format = $("format").value,
      name =
        $("fileName")
          .value.trim()
          .replace(/[<>:"/\\|?*]/g, "-") || "SagittaLab-texto";
    const info = $("exportInfo"),
      settings = { ...state },
      options = exportOptions();
    info.textContent = "Renderizando imagem...";
    await new Promise((resolve) => setTimeout(resolve, 0));
    await drawExport(c.getContext("2d"), settings, options, (done, total) => {
      info.textContent =
        "Renderizando em alta qualidade: " +
        Math.round((done / total) * 100) +
        "%";
    });
    info.textContent = "Preparando arquivo...";
    c.toBlob(
      (blob) => {
        b.disabled = false;
        if (!blob) {
          $("exportInfo").textContent = "Falha ao gerar arquivo.";
          return;
        }
        if (blob.type !== "image/" + format) {
          $("exportInfo").textContent =
            "Formato indisponível no navegador. Selecione PNG.";
          return;
        }
        downloadBlob(blob, name + "." + (format === "jpeg" ? "jpg" : format));
        dialog.close();
        message("Imagem exportada: " + c.width + " × " + c.height + " px");
      },
      "image/" + format,
      format === "webp" ? 1 : 0.96,
    );
  } catch (err) {
    b.disabled = false;
    $("exportInfo").textContent = err.message;
  }
};
document.addEventListener("keydown", (e) => {
  if (
    (e.ctrlKey || e.metaKey) &&
    !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)
  ) {
    if (e.key.toLowerCase() === "z") {
      e.preventDefault();
      restoreHistory(historyIndex + (e.shiftKey ? 1 : -1));
    } else if (e.key.toLowerCase() === "y") {
      e.preventDefault();
      restoreHistory(historyIndex + 1);
    }
  }
});
try {
  const saved = localStorage.getItem("SagittaLab-state-v1");
  if (saved) {
    state = sanitize(JSON.parse(saved));
    if (state.font === "custom") state.font = "rounded";
    history = [JSON.stringify(state)];
    activePreset = -1;
  }
} catch {}
renderPresets();
sync();
renderPreview();
for (const key of Object.keys(bundledFonts)) {
  ensureBundledFont(key)
    .then(() => {
      invalidatePreviewFonts();
      requestRender();
    })
    .catch(() => {
      if (state.font === key)
        message("Não foi possível carregar a fonte local.");
    });
}
// Fredoka is optional: the static editor continues to work offline with local fallback fonts.
const fontLink = el("link");
fontLink.rel = "stylesheet";
fontLink.href =
  "https://fonts.googleapis.com/css2?family=Baloo+2:wght@400;700;800&family=Fredoka:wght@400;500;600;700&family=Lilita+One&display=swap";
fontLink.onload = () => {
  Promise.all([
    document.fonts.load("700 145px Fredoka"),
    document.fonts.load('800 145px "Baloo 2"'),
    document.fonts.load('400 145px "Lilita One"'),
  ])
    .then(() => {
      invalidatePreviewFonts();
      requestRender();
      renderPresets();
    })
    .catch(() => {});
};
document.head.append(fontLink);
