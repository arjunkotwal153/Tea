(() => {
  "use strict";

  const SOURCES = {
    dunes: "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261124_025933_fa37857a-0e54-406c-ae1a-9983cf44beaa.png",
    flowers: "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261124_025937_de627bd0-51ca-4cd2-bb18-42078b8b6ae8.png",
    ingr: "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261124_030133_951f1e52-743a-4384-8e3b-b48d09875864.png",
    tins: "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261124_030106_c6bd583e-b8e6-415e-97de-f03e46986ba5.png",
    funnel: "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261124_025837_8a2d9b71-23b2-4369-b282-6a9fc7da56df.png"
  };
  const PROXY = "https://images.higgs.ai/?default=1&output=webp&url=";
  const SPRITES = {
    i_tea: ["ingr", 57, 144, 437, 343, 2048, 1152],
    i_card: ["ingr", 563, 158, 420, 290, 2048, 1152],
    i_cassia: ["ingr", 1054, 173, 435, 275, 2048, 1152],
    i_peel: ["ingr", 1561, 187, 410, 295, 2048, 1152],
    i_rose: ["ingr", 61, 655, 409, 346, 2048, 1152],
    i_amber: ["ingr", 616, 650, 338, 323, 2048, 1152],
    drop: ["ingr", 1151, 633, 219, 355, 2048, 1152],
    tin_l: ["tins", 64, 252, 582, 463, 2048, 2048],
    tin_m: ["tins", 734, 252, 582, 463, 2048, 2048],
    tin_r: ["tins", 1403, 251, 580, 463, 2048, 2048],
    lid_l: ["tins", 188, 902, 334, 329, 2048, 2048],
    lid_m: ["tins", 855, 903, 333, 328, 2048, 2048],
    lid_r: ["tins", 1528, 903, 333, 328, 2048, 2048],
    p_m: ["tins", 87, 1556, 537, 280, 2048, 2048],
    p_l: ["tins", 1449, 1355, 502, 480, 2048, 2048],
    p_r: ["tins", 1449, 1355, 502, 480, 2048, 2048]
  };
  const INGREDIENTS = ["rose", "tea", "peel", "cassia", "amber", "card"];
  const LABELS = {
    rose: "ROSE",
    tea: "BLACK TEA",
    peel: "PEEL",
    cassia: "CASSIA",
    amber: "RESINS",
    card: "CARDAMOM"
  };
  const STATE_COUNT = 8;
  const EASE_OUT = (t) => 1 - Math.pow(1 - t, 3);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const stage = document.getElementById("stage");
  const track = document.getElementById("track");
  const nav = document.getElementById("site-nav");
  const navLinks = [...nav.querySelectorAll("a[data-scene-state]")];
  const headline = document.getElementById("headline");
  const blends = document.getElementById("blends");
  const mark = document.getElementById("mark");
  const dunesCanvas = document.getElementById("dunes");
  const funnelCanvas = document.getElementById("funnel");
  const flowerLeft = document.getElementById("fl_l");
  const flowerRight = document.getElementById("fl_r");
  const errorBox = document.getElementById("asset-error");
  const ingredientHost = document.getElementById("ingredients");
  const labelHost = document.getElementById("labels");
  const productHost = document.getElementById("products");
  const layers = {};
  const labels = {};
  const productLayers = {};
  let frame = null;
  let states = [];
  let stepPx = Math.max(320, window.innerHeight);
  let lastWidth = window.innerWidth;
  let progress = 0;
  let targetScroll = 0;
  let wheelDirection = 0;
  let lastObservedScroll = 0;
  let touchStartScroll = 0;
  let settleTimer = 0;
  let rafId = 0;
  let ready = false;
  let loadedImages = {};

  function proxyUrl(key, width) {
    return `${PROXY}${encodeURIComponent(SOURCES[key])}&w=${width}&q=85`;
  }

  function loadImage(key, width) {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = proxyUrl(key, width);
    return new Promise((resolve, reject) => {
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Unable to load the ${key} image.`));
    });
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function makeCanvas(canvas, width, height) {
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Canvas rendering is not supported in this browser.");
    return context;
  }

  function whiteKey(source, crop) {
    const canvas = document.createElement("canvas");
    const sx = crop ? crop.x : 0;
    const sy = crop ? crop.y : 0;
    const sw = crop ? crop.w : source.naturalWidth;
    const sh = crop ? crop.h : source.naturalHeight;
    const context = makeCanvas(canvas, sw, sh);
    context.drawImage(source, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    const data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      const mix = Math.max(255 - data[i], 255 - data[i + 1], 255 - data[i + 2]);
      const alpha = clamp((mix - 14) / 46, 0, 1);
      if (alpha > 0 && alpha < 1) {
        data[i] = clamp(255 - (255 - data[i]) / alpha, 0, 255);
        data[i + 1] = clamp(255 - (255 - data[i + 1]) / alpha, 0, 255);
        data[i + 2] = clamp(255 - (255 - data[i + 2]) / alpha, 0, 255);
      }
      data[i + 3] = Math.round(data[i + 3] * alpha);
    }
    context.putImageData(pixels, 0, 0);
    return canvas;
  }

  function funnelKey(source) {
    const scale = source.naturalWidth / 2880;
    const crop = {
      x: Math.round(622 * scale),
      y: Math.round(184 * scale),
      w: Math.round(1636 * scale),
      h: Math.round(2578 * scale)
    };
    const canvas = document.createElement("canvas");
    const context = makeCanvas(canvas, crop.w, crop.h);
    const sample = document.createElement("canvas");
    const sampleContext = makeCanvas(sample, 24, 24);
    const sampleSize = 24 * scale;
    sampleContext.drawImage(source, 4 * scale, 4 * scale, sampleSize, sampleSize, 0, 0, 24, 24);
    const sampleData = sampleContext.getImageData(0, 0, 24, 24).data;
    const background = [0, 0, 0];
    for (let i = 0; i < sampleData.length; i += 4) {
      background[0] += sampleData[i];
      background[1] += sampleData[i + 1];
      background[2] += sampleData[i + 2];
    }
    for (let c = 0; c < 3; c += 1) background[c] /= 24 * 24;
    context.drawImage(source, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h);
    const pixels = context.getImageData(0, 0, crop.w, crop.h);
    const data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      const dr = data[i] - background[0];
      const dg = data[i + 1] - background[1];
      const db = data[i + 2] - background[2];
      const distance = Math.sqrt(dr * dr + dg * dg + db * db);
      let alpha = clamp((distance - 5) / 70, 0, 1);
      if (alpha > 0) alpha = Math.min(1, alpha * 1.05 + 0.04);
      if (alpha > 0 && alpha < 1) {
        data[i] = clamp(background[0] + (data[i] - background[0]) / alpha, 0, 255);
        data[i + 1] = clamp(background[1] + (data[i + 1] - background[1]) / alpha, 0, 255);
        data[i + 2] = clamp(background[2] + (data[i + 2] - background[2]) / alpha, 0, 255);
      }
      data[i + 3] = Math.round(data[i + 3] * alpha);
    }
    context.putImageData(pixels, 0, 0);
    return canvas;
  }

  function setupSprite(node, id) {
    const [sheet, x, y, w, h, sheetW, sheetH] = SPRITES[id];
    const url = proxyUrl(sheet, 2048);
    node.classList.add(id.startsWith("i_") ? "ingredient" : "product-part");
    node.style.backgroundImage = `url("${url}")`;
    node.style.backgroundSize = `${(sheetW / w) * 100}% ${(sheetH / h) * 100}%`;
    node.style.backgroundPosition = `${(x / (sheetW - w)) * 100}% ${(y / (sheetH - h)) * 100}%`;
    if (id.startsWith("p_l") || id === "p_r") node.style.zIndex = "0";
    else if (id === "p_m") node.style.zIndex = "2";
    else if (id === "tin_m" || id === "lid_m") node.style.zIndex = "3";
    else if (id.startsWith("tin_") || id.startsWith("lid_")) node.style.zIndex = "1";
    node.dataset.ratio = String(h / w);
    node.dataset.id = id;
  }

  function buildLayers() {
    INGREDIENTS.forEach((name) => {
      const id = `i_${name}`;
      const node = document.createElement("div");
      node.id = id;
      node.className = "ingredient";
      setupSprite(node, id);
      ingredientHost.appendChild(node);
      layers[name] = node;

      const label = document.createElement("div");
      label.className = "ingredient-label";
      label.textContent = LABELS[name];
      labelHost.appendChild(label);
      labels[name] = label;
    });

    Object.keys(SPRITES).filter((id) => !id.startsWith("i_") && id !== "drop").forEach((id) => {
      const node = document.createElement("div");
      node.id = id;
      node.className = "product-part";
      setupSprite(node, id);
      productHost.appendChild(node);
      productLayers[id] = node;
    });
    setupSprite(document.getElementById("drop"), "drop");
  }

  function getFrame() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const portrait = vw / vh < 0.9;
    const W = portrait ? 390 : 1440;
    const H = portrait ? 844 : 900;
    const u = Math.min(vw / W, vh / H);
    const ox = (vw - W * u) / 2;
    const oy = (vh - H * u) / 2;
    const spread = portrait ? clamp((vw / u) / 390 * 0.92, 1, 1.55) : 1;
    return {
      W, H, vw, vh, u, ox, oy, spread, portrait,
      sx: (x) => portrait ? W / 2 + (x - W / 2) * spread : x,
      below: (vh - oy) / u,
      above: -oy / u,
      step: stepPx
    };
  }

  function blankState() {
    return {
      bgField: { o: 0 }, bgProd: { o: 0 },
      headline: { x: 0, y: 0, o: 0 }, blends: { x: 0, y: 0, o: 0 },
      mark: { x: 0, y: 0, o: 0 },
      dunes: { y: 0, o: 1 }, flowers: { y: 0, o: 1 },
      funnel: { x: 0, top: 0, w: 0, o: 0 },
      drop: { x: 0, y: 0, w: 0, r: 0, o: 0 },
      ingredients: {}, labels: {}, products: {}
    };
  }

  function setItem(state, name, x, y, w, r, o) {
    state.ingredients[name] = { x, y, w, r, o: o === undefined ? 1 : o };
  }

  function setLabel(state, name, x, y, o) {
    state.labels[name] = { x, y, o };
  }

  function setProduct(state, id, x, y, w, r, o, mirror) {
    state.products[id] = { x, y, w, r: r || 0, o: o === undefined ? 1 : o, mirror: Boolean(mirror) };
  }

  function buildStates() {
    const f = frame;
    const port = f.portrait;
    const cx = f.W / 2;
    const hill = port ? 338 : 380;
    const hillPx = f.oy + hill * f.u;
    let duneH = Math.max(f.vw * 0.5625, f.W * f.u * 0.5625, (f.vh - hillPx) / (1 - 0.3585) + 2);
    if (port) duneH = Math.max(duneH, (f.vh - hillPx) / (1 - 0.3585) * 1.04);
    const duneTopPx = hillPx - 0.3585 * duneH;
    const duneTop = (duneTopPx - f.oy) / f.u;
    const down = f.below - duneTop + 40;
    const duneWidth = duneH / 0.5625;
    const flowerWidth = (port ? 130 : 300) * f.u;
    const flowerHeights = [flowerWidth * (838 / 579), flowerWidth * (789 / 617)];
    const flYLeft = f.vh - 0.86 * flowerHeights[0];
    const flYRight = f.vh - 0.86 * flowerHeights[1];
    const flowerY = ((flYLeft + flYRight) / 2 - f.oy) / f.u;
    const funnelW = port ? 330 : 483;
    const funnelH = funnelW * (2578 / 1636);
    const funTop2 = port ? 640 : 660;
    const funTop3 = port ? 150 : 89;
    const fs = port ? 84 : 252;
    const dropW = port ? 22 : 34;
    const dropH = dropW * (355 / 219);
    const sideRise = (port ? 300 : 420) + Math.max(0, f.below - f.H);
    const state = Array.from({ length: STATE_COUNT }, blankState);
    const spots0 = port
      ? { tea: [70, 450, 62, -8], card: [300, 430, 58, 6], rose: [180, 520, 62, -4], peel: [330, 560, 64, 10], cassia: [120, 610, 66, -6], amber: [250, 640, 50, 0] }
      : { tea: [300, 560, 100, -8], card: [1035, 520, 92, 6], rose: [585, 628, 96, -4], peel: [1215, 612, 104, 10], cassia: [860, 575, 104, -6], amber: [430, 720, 78, 0] };
    const gridOrder = ["rose", "tea", "peel", "cassia", "amber", "card"];
    const gridXs = port ? [105, 285] : [292, 720, 1150];
    const gridYs = port ? [232, 440, 648] : [355, 712];
    const labelYs = port ? [140, 348, 556] : [188, 548];
    const gridWidths = port
      ? { rose: 138, tea: 146, peel: 136, cassia: 146, amber: 110, card: 142 }
      : { rose: 230, tea: 240, peel: 228, cassia: 240, amber: 180, card: 236 };
    const gather = port
      ? { rose: [-70, -12, 92, -10], tea: [6, -34, 100, 0], peel: [74, -3, 86, 12], cassia: [-34, 34, 92, -14], amber: [46, 36, 66, 8], card: [0, 15, 86, 4] }
      : { rose: [-120, -20, 150, -10], tea: [10, -55, 165, 0], peel: [125, -5, 140, 12], cassia: [-55, 55, 150, -14], amber: [75, 58, 108, 8], card: [0, 25, 140, 4] };
    const inside = port
      ? { rose: [150, 200, 88, -8], tea: [240, 196, 94, 4], cassia: [160, 258, 84, -16], card: [232, 262, 80, 10], peel: [185, 316, 74, 6], amber: [204, 368, 56, 0] }
      : { rose: [636, 178, 160, -8], tea: [806, 170, 168, 4], cassia: [660, 262, 152, -16], card: [790, 270, 148, 10], peel: [716, 350, 132, 6], amber: [724, 424, 96, 0] };

    state.forEach((s, i) => {
      s.dunes = { y: i === 0 ? duneTop : duneTop + down, o: i === 0 ? 1 : 0 };
      s.flowers = { y: i === 0 ? flowerY : f.below + 40, o: i === 0 ? 1 : 0 };
      s.headline = { x: port ? 22 : 92, y: port ? 272 : 224, o: i < 2 ? 0.92 : 0 };
      s.bgField.o = i >= 2 && i <= 4 ? 1 : 0;
      s.bgProd.o = i >= 5 ? 1 : 0;
    });

    state[0].dunes.o = 1;
    state[0].flowers.o = 1;
    INGREDIENTS.forEach((name) => {
      const [x, y, w, r] = spots0[name];
      setItem(state[0], name, x, y, w, r);
      setItem(state[1], name, 0, 0, 0, 0, 0);
    });

    gridOrder.forEach((name, i) => {
      const col = i % (port ? 2 : 3);
      const row = Math.floor(i / (port ? 2 : 3));
      setItem(state[1], name, gridXs[col], gridYs[row], gridWidths[name], 0);
      setLabel(state[0], name, gridXs[col], gridYs[row] + 24, 0);
      setLabel(state[1], name, gridXs[col], labelYs[row], 1);
    });

    INGREDIENTS.forEach((name) => {
      const [dx, dy, w, r] = gather[name];
      setItem(state[2], name, cx + dx, (port ? 190 : 175) + dy, w, r);
      const [x, y, iw, ir] = inside[name];
      setItem(state[3], name, x, y, iw, ir);
      setItem(state[4], name, x, y + (port ? -330 : -560), iw, ir);
      setItem(state[5], name, x, y + (port ? -810 : -1010), iw, ir, 0);
    });

    INGREDIENTS.forEach((name) => {
      const before = state[1].ingredients[name];
      const gathered = state[2].ingredients[name];
      const inFunnel = state[3].ingredients[name];
      const shifted = state[4].ingredients[name];
      state[1].ingredients[name] = { ...before, r: 0 };
      for (let i = 0; i < 6; i += 1) {
        if (!state[i].labels[name]) state[i].labels[name] = { x: before.x, y: before.y + (i === 2 ? -14 : 24), o: i === 0 ? 0 : 0 };
      }
      state[2].labels[name] = { ...state[1].labels[name], y: state[1].labels[name].y - 14, o: 0 };
      state[3].labels[name] = { ...state[2].labels[name], o: 0 };
      state[4].labels[name] = { ...state[3].labels[name], o: 0 };
      state[5].labels[name] = { ...state[4].labels[name], o: 0 };
      state[6].labels[name] = { ...state[5].labels[name], o: 0 };
      state[7].labels[name] = { ...state[6].labels[name], o: 0 };
      if (!gathered || !inFunnel || !shifted) throw new Error("Ingredient scene states are incomplete.");
    });

    const belowFunnel = f.below + 60;
    [2, 3, 4, 5, 6, 7].forEach((i) => {
      state[i].funnel = {
        x: cx,
        top: i === 2 ? belowFunnel : i === 3 ? funTop3 : i === 4 ? funTop3 + (port ? -330 : -560) : funTop3 + (port ? -610 : -810) - 0.4 * funnelH,
        w: i === 2 ? funnelW : funnelW,
        o: i >= 5 ? 0 : 1
      };
    });
    state[3].blends = { x: cx, y: port ? 548 : 600, o: 1 };
    state[2].blends = { x: cx, y: Math.max(port ? 960 : 1080, f.below + fs * 0.7), o: 1 };
    state[4].blends = { ...state[3].blends, y: state[3].blends.y + (port ? -330 : -560), o: 1 };
    state[5].blends = { ...state[3].blends, y: state[3].blends.y + (port ? -910 : -860), o: 0 };
    state[6].blends = { ...state[5].blends, o: 0 };
    state[7].blends = { ...state[6].blends, o: 0 };
    state[2].drop = { x: cx, y: belowFunnel + funnelH - dropH * 0.2, w: dropW * 0.35, r: 0, o: 0 };
    state[3].drop = { ...state[2].drop };
    state[4].drop = { x: cx, y: funTop3 + funnelH + (port ? -330 : -560) + dropH * 0.5, w: dropW, r: 0, o: 1 };

    const bigW = port ? 330 : 600;
    const bigTop = port ? 470 : 480;
    const tinH = bigW * (463 / 582);
    const lidW = bigW * 0.45;
    const lidH = lidW * (328 / 333);
    const middleX = cx;
    const bigTinTop = bigTop;
    state[5].drop = { x: middleX, y: bigTinTop + dropH * 0.2, w: dropW * 0.8, r: 0, o: 0 };
    state[6].drop = { ...state[5].drop, o: 0 };
    state[7].drop = { ...state[6].drop, o: 0 };

    setProduct(state[5], "tin_m", middleX, f.below + 40 + bigW * 0.4, bigW, 0, 1);
    setProduct(state[6], "tin_m", middleX, bigTinTop + tinH * 0.5, bigW, 0, 1);
    setProduct(state[5], "lid_m", middleX, f.above - lidH, lidW, 0, 1);
    setProduct(state[6], "lid_m", middleX, bigTinTop + tinH * 0.05 - lidH * 0.5, lidW, 0, 1);
    setProduct(state[5], "p_m", middleX, f.below + 120, port ? 280 : 640, 0, 0);
    const middlePlinthWidth = port ? 184 : 420;
    const middlePlinthHeight = middlePlinthWidth * (280 / 537);
    setProduct(state[6], "p_m", middleX, (port ? 712 : 765) + middlePlinthHeight / 2, middlePlinthWidth, 0, 1);

    const sideX = port ? [76, 314] : [375, 1065];
    const lowRow = port ? [620, 620] : [600, 600];
    const finalRow = port ? [620, 620] : [600, 600];
    const sideTinWidths = port ? [120, 120] : [290, 290];
    const sidePlinthWidths = port ? [148, 148] : [340, 340];
    ["l", "r"].forEach((side, i) => {
      const x = sideX[i];
      const tinId = `tin_${side}`;
      const lidId = `lid_${side}`;
      const plinthId = `p_${side}`;
      const goneY = lowRow[i] + sideRise;
      const lowTop = lowRow[i] + sideRise;
      const tinHeight = sideTinWidths[i] * (463 / 582);
      const lidWidth = sideTinWidths[i] * 0.45;
      const lidHeight = lidWidth * (328 / 333);
      const lowTinCenter = lowTop + 6 - tinHeight / 2;
      const lowLidCenter = lowTop + 6 - tinHeight + tinHeight * 0.05 - lidHeight / 2;
      const lowPlinthHeight = sidePlinthWidths[i] * (480 / 502);
      setProduct(state[5], tinId, x, goneY, sideTinWidths[i], 0, 0);
      setProduct(state[5], lidId, x, goneY, sideTinWidths[i] * 0.45, 0, 0);
      setProduct(state[5], plinthId, x, goneY, sidePlinthWidths[i], 0, 0, side === "r");
      setProduct(state[6], tinId, x, lowTinCenter, sideTinWidths[i], 0, 1);
      setProduct(state[6], lidId, x, lowLidCenter, lidWidth, 0, 1);
      setProduct(state[6], plinthId, x, lowTop + lowPlinthHeight / 2, sidePlinthWidths[i], 0, 1, side === "r");
      const finalX = port ? [76, 314][i] : [375, 1065][i];
      setProduct(state[7], tinId, finalX, finalRow[i] + 6 - tinHeight / 2, sideTinWidths[i], 0, 1);
      setProduct(state[7], lidId, finalX, finalRow[i] + 6 - tinHeight + tinHeight * 0.05 - lidHeight / 2, lidWidth, 0, 1);
      setProduct(state[7], plinthId, finalX, finalRow[i] + lowPlinthHeight / 2, sidePlinthWidths[i], 0, 1, side === "r");
    });
    const finalTinWidth = port ? 140 : 320;
    const finalTinHeight = finalTinWidth * (463 / 582);
    const finalLidWidth = finalTinWidth * 0.45;
    const finalLidHeight = finalLidWidth * (328 / 333);
    const finalPlinthTop = port ? 712 : 765;
    state[7].products.tin_m = { x: cx, y: finalPlinthTop + 6 - finalTinHeight / 2, w: finalTinWidth, r: 0, o: 1, mirror: false };
    state[7].products.lid_m = { x: cx, y: finalPlinthTop + 6 - finalTinHeight + finalTinHeight * 0.05 - finalLidHeight / 2, w: finalLidWidth, r: 0, o: 1, mirror: false };
    state[7].products.p_m = { x: cx, y: finalPlinthTop + (port ? 184 : 420) * (280 / 537) / 2, w: port ? 184 : 420, r: 0, o: 1, mirror: false };

    const navBottomPx = nav.getBoundingClientRect().bottom;
    const markY = Math.max(port ? 215 : 166, (navBottomPx + 6 - f.oy) / f.u + (port ? 54 : 80) * 0.62);
    state[7].mark = { x: cx, y: markY, o: 1 };
    state[6].mark = { x: cx, y: markY - 18, o: 0 };
    for (let i = 0; i <= 6; i += 1) {
      if (i !== 6) state[i].mark = { x: cx, y: markY - 18, o: 0 };
    }
    return { states: state, duneH, duneWidth, duneTop, flowerWidth, flowerY, funnelH, dropH, fs, hillPx };
  }

  function applyCanvas(canvas, source) {
    canvas.width = source.width;
    canvas.height = source.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas rendering is not supported in this browser.");
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source, 0, 0);
  }

  function prepareSceneAssets() {
    const required = ["dunes", "flowers", "ingr", "tins", "funnel"];
    const settled = Promise.all(required.map((key) => loadImage(key, key === "funnel" ? 1440 : 2048)
      .then((image) => {
        loadedImages[key] = image;
        return { key, ok: true };
      })
      .catch((error) => ({ key, ok: false, error }))));
    return settled.then(() => {
      const failures = required.filter((key) => !loadedImages[key]);
      if (failures.length) {
        errorBox.hidden = false;
        errorBox.textContent = `Some Emberleaf artwork could not load (${failures.join(", ")}). Check your connection and reload to see the complete story.`;
      }
      if (loadedImages.dunes) applyCanvas(dunesCanvas, whiteKey(loadedImages.dunes));
      if (loadedImages.flowers) {
        applyCanvas(flowerLeft, whiteKey(loadedImages.flowers, { x: 0, y: 314, w: 579, h: 838 }));
        applyCanvas(flowerRight, whiteKey(loadedImages.flowers, { x: 1431, y: 363, w: 617, h: 789 }));
      }
      if (loadedImages.funnel) applyCanvas(funnelCanvas, funnelKey(loadedImages.funnel));
    });
  }

  function rebuild() {
    const oldProgress = progress;
    const widthChanged = window.innerWidth !== lastWidth;
    if (widthChanged) {
      stepPx = Math.max(320, window.innerHeight);
      lastWidth = window.innerWidth;
    }
    track.style.height = `${7 * stepPx + window.innerHeight}px`;
    frame = getFrame();
    styleNavigation();
    const built = buildStates();
    states = built.states;
    stage.style.setProperty("--unit", `${frame.u}px`);
    const flw = built.flowerWidth;
    const flowerHLeft = flw * (838 / 579);
    const flowerHRight = flw * (789 / 617);
    [flowerLeft, flowerRight].forEach((canvas, index) => {
      const width = index === 0 ? 579 : 617;
      const height = index === 0 ? 838 : 789;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      canvas.style.width = `${flw}px`;
      canvas.style.height = `${flw * height / width}px`;
    });
    dunesCanvas.style.width = `${built.duneWidth}px`;
    dunesCanvas.style.height = `${built.duneH}px`;
    funnelCanvas.style.width = `${built.funnelH * (1636 / 2578)}px`;
    funnelCanvas.style.height = `${built.funnelH}px`;
    const flowerLeftX = -0.06 * flw;
    const flowerRightX = frame.vw - 0.94 * flw;
    flowerLeft.style.left = `${flowerLeftX}px`;
    flowerRight.style.left = `${flowerRightX}px`;
    flowerLeft.style.top = `${frame.vh - 0.86 * flowerHLeft}px`;
    flowerRight.style.top = `${frame.vh - 0.86 * flowerHRight}px`;
    if (widthChanged) {
      targetScroll = oldProgress * stepPx;
      window.scrollTo(0, targetScroll);
    }
    render();
  }

  function styleNavigation() {
    const f = frame;
    if (!f) return;
    const n = Math.min(f.vw / 1440, f.vh / 900);
    const side = f.portrait ? Math.max(16, f.vw * 0.055) : Math.max(16, 78 * f.vw / 1440);
    const top = f.portrait ? Math.max(14, 22 * f.u) : Math.max(12, 30 * n);
    nav.style.padding = `${top}px ${side}px 0`;
    nav.querySelector(".brand").style.fontSize = `${f.portrait ? Math.max(18, 22 * f.u) : Math.max(18, 30 * n)}px`;
    nav.querySelectorAll("nav a").forEach((link) => {
      link.style.fontSize = `${f.portrait ? Math.max(11, 11 * f.u) : Math.max(11, 14 * n)}px`;
    });
    nav.querySelector("nav").style.gap = f.portrait ? "8px" : `${Math.max(14, 40 * n)}px`;
    headline.style.fontSize = `${(f.portrait ? 72 : 148) * f.u}px`;
  }

  function valueAt(property, t) {
    const index = Math.min(STATE_COUNT - 2, Math.floor(t));
    const amount = clamp(t - index, 0, 1);
    const a = states[index][property] || {};
    const b = states[index + 1][property] || a;
    const interpolate = (left, right) => {
      if (typeof left === "number" || typeof right === "number") {
        return lerp(Number(left) || 0, Number(right) || 0, amount);
      }
      if (left && right && typeof left === "object" && typeof right === "object") {
        const result = {};
        new Set([...Object.keys(left), ...Object.keys(right)]).forEach((key) => {
          result[key] = interpolate(left[key], right[key]);
        });
        return result;
      }
      return amount < 0.5 ? left : right;
    };
    return interpolate(a, b);
  }

  function transformAt(node, item, options) {
    if (!node || !item) return;
    const x = frame.ox + frame.sx(item.x || 0) * frame.u;
    const y = frame.oy + (item.y || 0) * frame.u;
    const width = item.w || 0;
    const scale = width / 400;
    const mirror = item.mirror ? -1 : 1;
    node.style.opacity = String(item.o === undefined ? 1 : item.o);
    node.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${item.r || 0}deg) scale(${scale * mirror}, ${scale})`;
    if (options && options.fontSize) node.style.fontSize = `${options.fontSize * frame.u}px`;
    if (options && options.topLeft) {
      node.style.transformOrigin = "left top";
      node.style.transform = `translate3d(${frame.ox + frame.sx(item.x || 0) * frame.u}px, ${frame.oy + (item.y || 0) * frame.u}px, 0)`;
    }
  }

  function positionTextAt(node, item) {
    if (!node || !item) return;
    const x = frame.ox + frame.sx(item.x || 0) * frame.u;
    const y = frame.oy + (item.y || 0) * frame.u;
    node.style.opacity = String(item.o === undefined ? 1 : item.o);
    node.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${item.r || 0}deg)`;
  }

  function render() {
    if (!frame || states.length !== STATE_COUNT) return;
    const maxProgress = STATE_COUNT - 1;
    progress = clamp(window.scrollY / stepPx, 0, maxProgress);
    updateNavigationState();
    const bgField = valueAt("bgField", progress);
    const bgProd = valueAt("bgProd", progress);
    document.getElementById("bgField").style.opacity = String(bgField.o || 0);
    document.getElementById("bgProd").style.opacity = String(bgProd.o || 0);

    const headlineAt = valueAt("headline", progress);
    transformAt(headline, headlineAt, { topLeft: true });
    if (progress === 0 && !ready) headline.style.opacity = "0";
    blends.style.fontSize = `${(frame.portrait ? 84 : 252) * frame.u}px`;
    positionTextAt(blends, valueAt("blends", progress));
    mark.style.fontSize = `${(frame.portrait ? 54 : 80) * frame.u}px`;
    positionTextAt(mark, valueAt("mark", progress));

    const dunes = valueAt("dunes", progress);
    const duneX = frame.vw / 2;
    const duneTopPx = frame.oy + dunes.y * frame.u;
    dunesCanvas.style.left = `${duneX}px`;
    dunesCanvas.style.top = `${duneTopPx}px`;
    dunesCanvas.style.opacity = String(dunes.o);
    dunesCanvas.style.transform = "translateX(-50%)";

    const flowerState = valueAt("flowers", progress);
    const baseFlowerY = frame.vh - 0.86 * parseFloat(flowerLeft.style.height || "0");
    flowerLeft.style.opacity = String(flowerState.o);
    flowerRight.style.opacity = String(flowerState.o);
    flowerLeft.style.top = `${baseFlowerY + (flowerState.y - states[0].flowers.y) * frame.u}px`;
    flowerRight.style.top = `${frame.vh - 0.86 * parseFloat(flowerRight.style.height || "0") + (flowerState.y - states[0].flowers.y) * frame.u}px`;

    INGREDIENTS.forEach((name) => {
      const item = valueAt("ingredients", progress);
      const label = valueAt("labels", progress);
      const sprite = SPRITES[`i_${name}`];
      layers[name].style.width = `${400 * frame.u}px`;
      layers[name].style.height = `${400 * frame.u * sprite[4] / sprite[3]}px`;
      transformAt(layers[name], item[name], null);
      const labelValue = label[name];
      if (labelValue) {
        const labelFontSize = Math.max(11, (frame.portrait ? 14 : 22) * frame.u);
        labels[name].style.fontSize = `${labelFontSize}px`;
        labels[name].style.opacity = String(labelValue.o);
        labels[name].style.transform = `translate3d(${frame.ox + frame.sx(labelValue.x) * frame.u}px, ${frame.oy + labelValue.y * frame.u}px, 0) translate(-50%, -50%)`;
      }
    });

    const funnel = valueAt("funnel", progress);
    funnelCanvas.style.left = `${frame.ox + frame.sx(funnel.x) * frame.u}px`;
    funnelCanvas.style.top = `${frame.oy + funnel.top * frame.u}px`;
    funnelCanvas.style.opacity = String(funnel.o);
    funnelCanvas.style.transform = "translateX(-50%)";

    const dropNode = document.getElementById("drop");
    dropNode.style.width = `${400 * frame.u}px`;
    dropNode.style.height = `${400 * frame.u * SPRITES.drop[4] / SPRITES.drop[3]}px`;
    transformAt(dropNode, valueAt("drop", progress), null);
    const products = valueAt("products", progress);
    Object.keys(productLayers).forEach((id) => {
      const sprite = SPRITES[id];
      const item = products[id];
      const node = productLayers[id];
      if (!item) {
        node.style.opacity = "0";
        return;
      }
      const ratio = sprite[4] / sprite[3];
      node.style.width = `${400 * frame.u}px`;
      node.style.height = `${400 * frame.u * ratio}px`;
      transformAt(node, item, null);
    });
  }

  function updateNavigationState() {
    const activeState = Math.round(progress);
    navLinks.forEach((link) => {
      if (Number(link.dataset.sceneState) === activeState) {
        link.setAttribute("aria-current", "step");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function stateFromHash() {
    const link = navLinks.find((item) => item.hash === window.location.hash);
    return link ? Number(link.dataset.sceneState) : 0;
  }

  function scrollToState(index, instant) {
    const destination = clamp(index, 0, STATE_COUNT - 1) * stepPx;
    targetScroll = destination;
    if (instant || reducedMotion.matches) {
      window.scrollTo(0, destination);
      render();
      return;
    }
    window.scrollTo({ top: destination, behavior: "smooth" });
  }

  function settle() {
    const current = clamp(window.scrollY / stepPx, 0, STATE_COUNT - 1);
    const whole = Math.floor(current);
    const fraction = current - whole;
    let destination;
    if (wheelDirection >= 0) destination = fraction > 0.12 ? whole + 1 : whole;
    else destination = fraction < 0.88 ? whole : whole + 1;
    scrollToState(destination, reducedMotion.matches);
  }

  function scheduleSettle() {
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(settle, 140);
  }

  function onWheel(event) {
    if (reducedMotion.matches) return;
    event.preventDefault();
    wheelDirection = Math.sign(event.deltaY) || wheelDirection;
    targetScroll = clamp(targetScroll + event.deltaY, 0, (STATE_COUNT - 1) * stepPx);
    scheduleSettle();
    if (!rafId) rafId = window.requestAnimationFrame(smoothWheelFrame);
  }

  function smoothWheelFrame() {
    rafId = 0;
    const current = window.scrollY;
    const next = current + (targetScroll - current) * 0.1;
    if (Math.abs(targetScroll - next) < 0.5) {
      window.scrollTo(0, targetScroll);
    } else {
      window.scrollTo(0, next);
      rafId = window.requestAnimationFrame(smoothWheelFrame);
    }
  }

  function onKeyDown(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const keys = {
      ArrowDown: 1,
      PageDown: 1,
      " ": 1,
      ArrowUp: -1,
      PageUp: -1,
      Home: -2,
      End: 2
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    const direction = keys[event.key];
    const current = Math.round(window.scrollY / stepPx);
    wheelDirection = direction < 0 ? -1 : 1;
    const next = direction === -2 ? 0 : direction === 2 ? STATE_COUNT - 1 : current + direction;
    scrollToState(next, reducedMotion.matches);
  }

  function onNavigationClick(event) {
    const link = event.target.closest("a[data-scene-state]");
    if (!link || !nav.contains(link) || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const destination = Number(link.dataset.sceneState);
    if (!Number.isInteger(destination) || destination < 0 || destination >= STATE_COUNT) return;
    if (window.location.hash !== link.hash) {
      window.history.pushState({ scene: destination }, "", link.hash);
    }
    wheelDirection = Math.sign(destination - progress);
    scrollToState(destination, reducedMotion.matches);
  }

  function setReady() {
    if (ready) return;
    ready = true;
    document.body.classList.add("is-ready");
    if (reducedMotion.matches) nav.style.transition = "none";
    render();
  }

  function start() {
    buildLayers();
    track.style.height = `${7 * stepPx + window.innerHeight}px`;
    frame = getFrame();
    rebuild();
    const assetsReady = prepareSceneAssets().catch((error) => {
      errorBox.hidden = false;
      errorBox.textContent = `Emberleaf artwork could not be prepared: ${error.message}`;
    });
    const fontsReady = document.fonts && document.fonts.ready
      ? document.fonts.ready.catch(() => undefined)
      : Promise.resolve();
    Promise.all([assetsReady, fontsReady]).then(setReady);
    window.setTimeout(setReady, 2500);
    nav.addEventListener("click", onNavigationClick);
    window.addEventListener("popstate", () => {
      wheelDirection = Math.sign(stateFromHash() - progress);
      scrollToState(stateFromHash(), reducedMotion.matches);
    });
    window.addEventListener("hashchange", () => {
      wheelDirection = Math.sign(stateFromHash() - progress);
      scrollToState(stateFromHash(), reducedMotion.matches);
    });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("touchstart", () => {
      touchStartScroll = window.scrollY;
    }, { passive: true });
    window.addEventListener("touchend", () => {
      wheelDirection = Math.sign(window.scrollY - touchStartScroll) || wheelDirection;
      targetScroll = window.scrollY;
      scheduleSettle();
    }, { passive: true });
    window.addEventListener("scroll", () => {
      const current = window.scrollY;
      if (Math.abs(current - lastObservedScroll) > 0.5) {
        wheelDirection = Math.sign(current - lastObservedScroll);
        lastObservedScroll = current;
      }
      if (!rafId) targetScroll = window.scrollY;
      scheduleSettle();
      render();
    }, { passive: true });
    window.addEventListener("resize", rebuild, { passive: true });
    window.addEventListener("orientationchange", rebuild, { passive: true });
    render();
    if (window.location.hash) scrollToState(stateFromHash(), true);
  }

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);
  start();
})();
