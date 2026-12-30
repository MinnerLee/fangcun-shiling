// 《方寸时令》单枚节气邮票独立数字微展厅渲染与交互引擎（零依赖，兼容 GitHub Pages 与本地 file://）
(function () {
  const TERMS = window.SOLAR_TERMS || [];
  const STORIES = window.STAMP_DESIGN_STORIES || {};
  const CULTURE = window.STAMP_CULTURE || {};
  const SITE_BASE = 'https://minnerlee.github.io/fangcun-shiling';
  const IS_FILE = window.location.protocol === 'file:';

  function getTerm(id) {
    return TERMS.find(t => t.id === id) || TERMS[0];
  }

  function pageHref(id) {
    return IS_FILE ? `../${id}/index.html` : `../${id}/`;
  }

  function rootHref(path) {
    return `../../${path}`;
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  // 安全写入集邮记录（NFC 碰触打开独立微展厅也同步点亮集邮册）
  function markCollected(termId) {
    try {
      const key = 'fcsl_collected_v1';
      const raw = localStorage.getItem(key);
      const arr = raw ? JSON.parse(raw) : ['jingzhe', 'mangzhong', 'bailu', 'daxue'];
      const set = new Set(Array.isArray(arr) ? arr : []);
      set.add(termId);
      localStorage.setItem(key, JSON.stringify([...set]));
    } catch (e) {}
  }

  // 轻量 Web Audio 节气声景引擎
  const SoundEngine = (() => {
    let ctx = null;
    let ambientNodes = [];
    let isOn = false;

    function ensure() {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
    }

    function stop() {
      ambientNodes.forEach(n => { try { n.stop && n.stop(); n.disconnect && n.disconnect(); } catch (e) {} });
      ambientNodes = [];
      isOn = false;
    }

    function toggle(season) {
      if (isOn) {
        stop();
        return false;
      }
      try {
        ensure();
        const bufferSize = ctx.sampleRate * 2;
        const buf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = season === 'winter' ? 'lowpass' : 'bandpass';
        filter.frequency.value = season === 'spring' ? 760 : season === 'summer' ? 1180 : season === 'autumn' ? 540 : 320;
        filter.Q.value = season === 'winter' ? 0.8 : 1.6;

        const gain = ctx.createGain();
        gain.gain.value = 0.045;
        src.connect(filter).connect(gain).connect(ctx.destination);
        src.start();
        ambientNodes.push(src, filter, gain);

        // 五声音阶柔和泛音
        const baseFreq = season === 'spring' ? 293.66 : season === 'summer' ? 329.63 : season === 'autumn' ? 261.63 : 220.0;
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = baseFreq;
        og.gain.value = 0.014;
        osc.connect(og).connect(ctx.destination);
        osc.start();
        ambientNodes.push(osc, og);
        isOn = true;
        return true;
      } catch (e) {
        return false;
      }
    }

    function playChime() {
      try {
        ensure();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.16);
        g.gain.setValueAtTime(0.08, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.48);
      } catch (e) {}
    }

    return { toggle, stop, playChime };
  })();

  // 昼夜光比环 SVG
  function buildDaylightRingSvg(term, size = 64) {
    const dayH = Number(term.climate && term.climate.daylightHours) || 12;
    const dayFrac = Math.max(0.05, Math.min(0.95, dayH / 24));
    const cx = 50, cy = 50, r = 34;
    const circ = 2 * Math.PI * r;
    const dayLen = circ * dayFrac;
    const startDeg = -90 - (dayFrac * 360) / 2;
    const sunRad = (-term.longitude * Math.PI) / 180;
    const sx = cx + Math.cos(sunRad) * 44;
    const sy = cy + Math.sin(sunRad) * 44;
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true" style="flex-shrink:0;display:block;">
        <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(184,160,120,0.35)" stroke-width="1.2" stroke-dasharray="2.5 2.5" />
        <circle cx="50" cy="50" r="${r}" fill="none" stroke="#28464B" stroke-width="9" />
        <circle cx="50" cy="50" r="${r}" fill="none" stroke="#D4A243" stroke-width="9" stroke-linecap="round"
          stroke-dasharray="${dayLen.toFixed(2)} ${circ.toFixed(2)}"
          transform="rotate(${startDeg.toFixed(2)} 50 50)" />
        <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="4.8" fill="#B83B2A" stroke="#FFFDF8" stroke-width="1.6" />
        <text x="50" y="48" text-anchor="middle" fill="#1F2421" font-family="Georgia, serif" font-size="16" font-weight="700">${dayH.toFixed(1)}</text>
        <text x="50" y="62" text-anchor="middle" fill="#7B827C" font-size="9.5">昼/h</text>
      </svg>
    `;
  }

  // 24 齿孔即黄道（点击四边任意齿孔直接跳转到对应独立微展厅！）
  function renderPerfRing(activeTerm) {
    const svg = document.getElementById('exhibitPerfSvg');
    if (!svg) return;
    const W = 360, H = 480, pad = 9;
    const coords = [];
    for (let i = 0; i < 6; i++) coords.push({ x: 42 + i * ((W - 84) / 5), y: pad });
    for (let i = 0; i < 6; i++) coords.push({ x: W - pad, y: 52 + i * ((H - 104) / 5) });
    for (let i = 0; i < 6; i++) coords.push({ x: (W - 42) - i * ((W - 84) / 5), y: H - pad });
    for (let i = 0; i < 6; i++) coords.push({ x: pad, y: (H - 52) - i * ((H - 104) / 5) });

    svg.innerHTML = TERMS.map((term, idx) => {
      const pt = coords[idx];
      const isAct = term.id === activeTerm.id;
      return `
        <a href="${pageHref(term.id)}" class="perf-notch" aria-label="前往第${idx + 1}齿：${term.name}独立微展厅">
          <title>第 ${idx + 1}/24 齿 · ${term.name}（黄经 ${term.longitude}°）点击前往该节气独立展页</title>
          <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="10" fill="transparent" />
          ${isAct ? `<circle class="perf-sun-pulse" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="8.5" fill="rgba(184,59,42,0.22)" stroke="#D4A243" stroke-width="1.3" />` : ''}
          <circle class="perf-dot" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}"
            r="${isAct ? 4.8 : 2.8}"
            fill="${isAct ? '#B83B2A' : 'rgba(166,138,86,0.65)'}"
            stroke="${isAct ? '#FFFDF8' : 'rgba(255,253,248,0.85)'}"
            stroke-width="${isAct ? 1.6 : 0.9}" />
        </a>
      `;
    }).join('');
  }

  // 透明动态物候画布
  function initStampCanvas(term) {
    const canvas = document.getElementById('exhibitArtCanvas');
    if (!canvas) return;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state = {
      time: 0,
      gnomonAngle: 28,
      showFarming: false,
      ripples: [],
      windStrength: 0.4,
      dewDrops: [
        { x: 0.25, y: 0.34, r: 5 },
        { x: 0.72, y: 0.42, r: 6 },
        { x: 0.48, y: 0.62, r: 5.5 }
      ],
      particles: Array.from({ length: 28 }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: 1.4 + Math.random() * 2.8,
        speed: 0.0008 + Math.random() * 0.002,
        drift: (Math.random() - 0.5) * 0.001
      }))
    };

    const gSlider = document.getElementById('exhibitGnomonSlider');
    const gRead = document.getElementById('exhibitGnomonReadout');
    if (gSlider && gRead) {
      gSlider.addEventListener('input', () => {
        state.gnomonAngle = Number(gSlider.value);
        const ratio = (1 / Math.tan((state.gnomonAngle * Math.PI) / 180)).toFixed(2);
        gRead.textContent = `太阳高度角 ${state.gnomonAngle}° · 理想影长比 ${ratio}`;
      });
    }

    const fBtn = document.getElementById('exhibitFarmingBtn');
    if (fBtn) {
      fBtn.addEventListener('click', () => {
        state.showFarming = !state.showFarming;
        fBtn.textContent = state.showFarming ? '隐藏南北农忙分界层' : '显示南北农忙分界层';
      });
    }

    canvas.addEventListener('click', e => {
      const rect = canvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      if (term.id === 'jingzhe') {
        state.ripples.push({ x: nx, y: ny, r: 0.02, alpha: 0.95 });
        SoundEngine.playChime();
      } else if (term.id === 'bailu') {
        state.dewDrops.push({ x: nx, y: ny, r: 5 + Math.random() * 4 });
        if (state.dewDrops.length > 14) state.dewDrops.shift();
        SoundEngine.playChime();
      } else if (term.id === 'mangzhong') {
        state.windStrength = state.windStrength > 0.8 ? 0.35 : 1.15;
      } else {
        state.ripples.push({ x: nx, y: ny, r: 0.02, alpha: 0.7 });
      }
    });

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(240, Math.round(rect.width * dpr));
      canvas.height = Math.max(320, Math.round(rect.height * dpr));
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener('resize', resize);

    let lastTs = performance.now();
    function frame(ts) {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      state.time += dt;

      const rect = canvas.getBoundingClientRect();
      const w = rect.width || 340;
      const h = rect.height || 453;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);

      // 季节光影粒子
      const pColor = term.season === 'spring' ? 'rgba(244, 186, 194, 0.75)'
        : term.season === 'summer' ? 'rgba(242, 208, 108, 0.72)'
        : term.season === 'autumn' ? 'rgba(222, 146, 78, 0.68)'
        : 'rgba(255, 253, 248, 0.82)';

      state.particles.forEach(p => {
        if (!reduced) {
          p.y += p.speed * (term.id === 'mangzhong' ? state.windStrength * 1.4 : 1);
          p.x += p.drift + (term.id === 'mangzhong' ? 0.002 * state.windStrength : Math.sin(state.time + p.y * 6) * 0.0004);
          if (p.y > 1) { p.y = -0.02; p.x = Math.random(); }
          if (p.x > 1) p.x = 0;
          if (p.x < 0) p.x = 1;
        }
        ctx.fillStyle = pColor;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // 点击声波/涟漪
      for (let i = state.ripples.length - 1; i >= 0; i--) {
        const rp = state.ripples[i];
        rp.r += dt * 0.35;
        rp.alpha -= dt * 0.75;
        if (rp.alpha <= 0) { state.ripples.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(218, 174, 88, ${rp.alpha.toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rp.x * w, rp.y * h, rp.r * w, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 白露凝露
      if (term.id === 'bailu') {
        state.dewDrops.forEach(d => {
          const pulse = 1 + Math.sin(state.time * 2.2 + d.x * 10) * 0.14;
          const grad = ctx.createRadialGradient(d.x * w - 1, d.y * h - 1, 1, d.x * w, d.y * h, d.r * pulse);
          grad.addColorStop(0, 'rgba(255,255,255,0.92)');
          grad.addColorStop(0.6, 'rgba(205,232,238,0.45)');
          grad.addColorStop(1, 'rgba(205,232,238,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(d.x * w, d.y * h, d.r * pulse, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // 大雪圭表实时测影投影线
      if (term.id === 'daxue') {
        const rad = (state.gnomonAngle * Math.PI) / 180;
        const shadowRatio = Math.min(2.6, 1 / Math.tan(rad));
        const baseY = h * 0.82;
        const poleH = h * 0.24;
        const shadowLen = Math.min(w * 0.36, poleH * shadowRatio * 0.42);
        ctx.save();
        ctx.strokeStyle = 'rgba(184, 59, 42, 0.82)';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(w * 0.5, baseY);
        ctx.lineTo(w * 0.5, baseY - shadowLen);
        ctx.stroke();
        ctx.restore();
      }

      // 芒种南北农忙分界层
      if (term.id === 'mangzhong' && state.showFarming) {
        ctx.save();
        ctx.fillStyle = 'rgba(31, 36, 33, 0.58)';
        ctx.fillRect(w * 0.08, h * 0.14, w * 0.84, 46);
        ctx.fillRect(w * 0.08, h * 0.72, w * 0.84, 46);
        ctx.fillStyle = '#FCE6A4';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('北 · 秦岭—淮河以北：抢收冬麦（有芒之麦当收）', w * 0.12, h * 0.14 + 27);
        ctx.fillStyle = '#B8E5C8';
        ctx.fillText('南 · 长江流域江南：梅雨插秧（有芒之稻可种）', w * 0.12, h * 0.72 + 27);
        ctx.restore();
      }

      if (!reduced) requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  function render() {
    const id = window.STAMP_PAGE_ID || 'jingzhe';
    const t = getTerm(id);
    const idx = TERMS.findIndex(x => x.id === t.id);
    const num2 = String(idx + 1).padStart(2, '0');
    const prevTerm = TERMS[(idx - 1 + TERMS.length) % TERMS.length];
    const nextTerm = TERMS[(idx + 1) % TERMS.length];
    const story = STORIES[t.id] || null;
    const cul = CULTURE[t.id] || null;

    markCollected(t.id);

    const shortUrl = `${SITE_BASE}/s/${num2}/`;
    const directUrl = `${SITE_BASE}/stamp/${t.id}/`;
    const stampImgPath = rootHref(`stamps/ai/${t.code}_${t.id}.png?v=9`);

    const appEl = document.getElementById('exhibitRoot');
    if (!appEl) return;

    const hexagramHtml = cul ? `
      <div class="astro-hexagram-banner">
        <div class="astro-hex-symbol" aria-hidden="true">${cul.astronomy.hexagram.symbol}</div>
        <div>
          <div style="font-size:0.74rem; color:var(--cinnabar); font-weight:600;">十二消息卦 · ${cul.astronomy.hexagram.name}</div>
          <div style="font-size:0.84rem; color:var(--ink-soft); line-height:1.6; margin-top:0.15rem;">${cul.astronomy.hexagram.gloss}</div>
        </div>
      </div>
    ` : '';

    const paletteHtml = cul ? `
      <div style="margin-top:0.35rem;">
        <div style="font-size:0.76rem; color:var(--ink-muted); margin-bottom:0.5rem;">本票核心传统中国色色卡</div>
        <div class="palette-chip-grid">
          ${cul.artPalette.map(c => `
            <div class="palette-chip">
              <div class="palette-chip-swatch" style="background:${c.hex};">${c.hex}</div>
              <div class="palette-chip-info">
                <div class="palette-chip-name">${c.name}</div>
                <div class="palette-chip-desc">${c.desc}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    appEl.innerHTML = `
      <header class="exhibit-topbar">
        <a class="exhibit-crumb" href="${rootHref('index.html')}">
          <span class="exhibit-crumb-seal"><span>方</span><span>寸</span><span>时</span><span>令</span></span>
          <span>← 返回《方寸时令》总馆</span>
        </a>
        <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          <span class="pill-badge">${t.code} · ${t.name} ${t.longitude}°</span>
          <a class="btn" href="${rootHref('stamps_gallery.html')}" style="text-decoration:none;">24 枚邮票图鉴</a>
          <button class="btn btn-nfc" id="copyShortNfcTopBtn">复制 NFC 短链</button>
        </div>
      </header>

      <main class="exhibit-shell">
        <section class="exhibit-hero">
          <div class="exhibit-stage-col">
            <div class="flip-scene">
              <div class="flip-card" id="exhibitFlipCard">
                <div class="flip-face flip-face-front">
                  <div class="stamp-canvas-shell">
                    <img class="studio-base-stamp-img" src="${stampImgPath}" alt="${t.name}节气概念邮票（黄经${t.longitude}°）" />
                    <canvas id="exhibitArtCanvas"></canvas>
                    <svg class="ecliptic-perf-ring" id="exhibitPerfSvg" viewBox="0 0 360 480" aria-label="二十四齿孔黄道刻度导航"></svg>
                    <div class="stamp-live-badge">${t.featured ? '★ 核心互动样张' : '节气概念邮票'} · 第 ${idx + 1}/24 齿点亮</div>
                  </div>
                </div>
                <div class="flip-face flip-face-back">
                  <div>
                    <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px dashed var(--line); padding-bottom:0.65rem;">
                      <div>
                        <div style="font-size:0.72rem; color:var(--cinnabar); letter-spacing:0.1em;">典籍暗纹 · 票背考据</div>
                        <div style="font-family:var(--font-serif); font-size:1.25rem; font-weight:700;">${t.name} · 黄经 ${t.longitude}°</div>
                      </div>
                      <div class="sage-seal-back">
                        <span style="font-size:0.68rem;">${t.sage.dynasty}</span>
                        <strong style="font-size:0.92rem;">${t.sage.name}</strong>
                        <span style="font-size:0.58rem;">先贤纪念戳</span>
                      </div>
                    </div>
                    <div style="margin-top:0.9rem; background:rgba(184,59,42,0.04); border-left:2.5px solid var(--cinnabar); padding:0.65rem 0.85rem; border-radius:0 6px 6px 0;">
                      <div style="font-family:var(--font-serif); font-size:0.92rem; line-height:1.7;">“${t.quote.text}”</div>
                      <div style="font-size:0.75rem; color:var(--ink-muted); margin-top:0.25rem; text-align:right;">—— ${t.quote.source}</div>
                    </div>
                    <div style="margin-top:0.85rem;">
                      <div style="font-size:0.74rem; color:var(--ink-muted); margin-bottom:0.35rem;">七十二候 · 本节气三候</div>
                      ${t.phenology.map((p, i) => `
                        <div style="font-size:0.8rem; margin-bottom:0.32rem;">
                          <strong style="color:var(--jade);">${['一候', '二候', '三候'][i]} ${p.name}：</strong>${p.desc}
                        </div>
                      `).join('')}
                    </div>
                  </div>
                  <div style="border-top:1px dashed var(--line); padding-top:0.6rem; display:flex; justify-content:space-between; font-size:0.72rem; color:var(--ink-muted);">
                    <span>实体标签建议编码：NTAG215-${t.code}</span>
                    <span>短链：/s/${num2}/</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="interaction-banner" style="width:100%;">
              互动提示：${t.interactionHint}（四边 24 颗齿孔可直接点选跳转其他节气）
            </div>

            ${t.id === 'daxue' ? `
              <div class="gnomon-slider-box visible" style="width:100%;">
                <div style="display:flex; justify-content:space-between; font-size:0.82rem; margin-bottom:0.4rem;">
                  <strong>登封观星台 · 圭表测影交互</strong>
                  <span id="exhibitGnomonReadout" style="color:var(--cinnabar); font-weight:600;">太阳高度角 28° · 理想影长比 1.88</span>
                </div>
                <input type="range" id="exhibitGnomonSlider" min="22" max="74" value="28" style="width:100%; accent-color:var(--cinnabar);" />
                <div style="display:flex; justify-content:space-between; font-size:0.7rem; color:var(--ink-muted);">
                  <span>冬至影最长 (26.5°)</span><span>春秋分 (50°)</span><span>夏至影最短 (73.5°)</span>
                </div>
              </div>
            ` : ''}

            ${t.id === 'mangzhong' ? `
              <div class="gnomon-slider-box visible" style="width:100%; display:flex; justify-content:space-between; align-items:center;">
                <span style="font-size:0.82rem;"><strong>南北农忙分界层</strong>（秦岭—淮河对照）</span>
                <button class="btn" id="exhibitFarmingBtn" style="padding:0.25rem 0.65rem;">显示南北农忙分界层</button>
              </div>
            ` : ''}

            <div class="studio-controls-row" style="width:100%; justify-content:center;">
              <button class="btn btn-dark" id="exhibitFlipBtn">翻转查看典籍暗纹</button>
              <button class="btn" id="exhibitSoundBtn">播放节气声景</button>
              <a class="btn" href="${stampImgPath}" download="${t.code}_${t.name}_600x800.png" style="text-decoration:none;">下载 600×800 原票</a>
            </div>
          </div>

          <div class="exhibit-hero-card">
            <div class="exhibit-title-row">
              <div>
                <div class="exhibit-kicker">SOLAR TERM MONOGRAPH · ${t.code} · ${t.seasonZh}季 · ${t.dateRange}</div>
                <h1 class="exhibit-h1">${t.name}<span class="exhibit-pinyin">${t.pinyin}</span></h1>
              </div>
              <div class="daylight-ring-card" title="昼夜光比环：鎏金弧为白昼时长，青黛弧为黑夜时长，红点为黄经日位">
                ${buildDaylightRingSvg(t, 64)}
                <div class="daylight-ring-meta">
                  <div style="font-size:0.74rem; color:var(--cinnabar); font-weight:600;">第 ${idx + 1}/24 齿 · 黄经 ${t.longitude}°</div>
                  <div class="daylight-legend-row">
                    <span><i class="dl-dot" style="background:#D4A243;"></i>昼 ${t.climate.daylightHours}h</span>
                    <span><i class="dl-dot" style="background:#28464B;"></i>夜 ${(24 - t.climate.daylightHours).toFixed(1)}h</span>
                  </div>
                  <div style="font-size:0.68rem; color:var(--ink-muted);">鎏金=白昼 · 青黛=黑夜 · 红点=日位</div>
                </div>
              </div>
            </div>

            ${cul ? `
              <div class="exhibit-meta-pills">
                <span class="exhibit-meta-pill"><strong>2026 精确交节：</strong>${cul.astronomy.exact2026BJT}</span>
                <span class="exhibit-meta-pill"><strong>消息卦：</strong>${cul.astronomy.hexagram.symbol} ${cul.astronomy.hexagram.name}</span>
                <span class="exhibit-meta-pill"><strong>北斗指向：</strong>${cul.astronomy.dipper}</span>
              </div>
            ` : ''}

            ${story ? `
              <div class="design-story-card" style="margin-top:0.2rem;">
                <div class="design-story-kicker">画里乾坤 · 为什么要这样画？</div>
                <div class="design-story-headline">${story.headline}</div>
                <div class="design-motif-tags">
                  ${story.motifs.map(m => `<span class="design-motif-tag">✦ ${m}</span>`).join('')}
                </div>
                <div class="design-story-body">${story.story}</div>
              </div>
            ` : ''}

            <div class="nfc-uri-box">
              <div class="nfc-uri-row">
                <span style="font-size:0.76rem; font-weight:700; color:var(--jade);">✦ 可维护的 NFC 固定短链（采用 49 字节 URL 写入 NTAG215 / NTAG213）</span>
                <button class="btn" id="copyShortNfcBtn" style="padding:0.22rem 0.6rem; font-size:0.74rem;">复制短链</button>
              </div>
              <div class="nfc-uri-code">${shortUrl}</div>
              <div style="font-size:0.72rem; color:var(--ink-muted);">
                本页独立展厅地址：<code>${directUrl}</code>（采用 ${shortUrl.length} 字节 URL 作为标签写入内容，保持短链地址不变时可更新跳转目标）
              </div>
            </div>

            <div style="display:flex; gap:0.65rem; flex-wrap:wrap; margin-top:0.2rem;">
              <a class="btn btn-primary" href="${rootHref(`index.html?mail=${t.id}`)}" style="text-decoration:none;">贴上这枚「${t.name}」去写信 / 导出 .eml →</a>
              <a class="btn btn-dark" href="${rootHref(`index.html?diy=${t.id}`)}" style="text-decoration:none;">以此票为底去「方寸工坊」二创</a>
              <a class="btn" href="${rootHref(`index.html?stamp=${t.id}`)}" style="text-decoration:none;">在总馆「方寸苏醒」中打开</a>
            </div>
          </div>
        </section>

        <!-- 六大深度文化底蕴展陈板块 -->
        <section class="heritage-sections">
          <!-- 板块 1 & 2：仰观天文 + 声律诗心 -->
          <div class="heritage-grid-2">
            <article class="heritage-card">
              <div class="heritage-card-head">
                <div>
                  <div class="heritage-kicker">01 · ASTRONOMY &amp; CALENDAR</div>
                  <h2 class="heritage-title">仰观天文 · 星宿、卦象与南北农事</h2>
                </div>
                <span style="font-size:0.74rem; color:var(--ink-muted);">☉ 黄经 ${t.longitude}°</span>
              </div>
              ${hexagramHtml}
              ${cul ? `
                <div class="astro-facts-grid">
                  <div class="astro-fact-item">
                    <div class="astro-fact-label">北斗斗柄指向</div>
                    <div class="astro-fact-val">${cul.astronomy.dipper}</div>
                  </div>
                  <div class="astro-fact-item">
                    <div class="astro-fact-label">太阳所在二十八宿</div>
                    <div class="astro-fact-val">${cul.astronomy.mansion}</div>
                  </div>
                  <div class="astro-fact-item">
                    <div class="astro-fact-label">北方农事与示意均温（${t.climate.northTemp}°C）</div>
                    <div class="astro-fact-val">${t.farming.north}</div>
                  </div>
                  <div class="astro-fact-item">
                    <div class="astro-fact-label">南方农事与示意均温（${t.climate.southTemp}°C）</div>
                    <div class="astro-fact-val">${t.farming.south}</div>
                  </div>
                </div>
                <p style="font-size:0.84rem; color:var(--ink-soft); line-height:1.72;">${cul.astronomy.solarNote}</p>
              ` : ''}
            </article>

            <article class="heritage-card">
              <div class="heritage-card-head">
                <div>
                  <div class="heritage-kicker">02 · CLASSICAL POETRY</div>
                  <h2 class="heritage-title">声律诗心 · 节气名篇全赏</h2>
                </div>
                <span style="font-size:0.74rem; color:var(--ink-muted);">${cul ? `${cul.poemFull.dynasty} · ${cul.poemFull.author}` : ''}</span>
              </div>
              ${cul ? `
                <div class="poem-scroll-box">
                  <div class="poem-meta">《${cul.poemFull.title}》 · ${cul.poemFull.dynasty} · ${cul.poemFull.author}</div>
                  <div class="poem-lines">
                    ${cul.poemFull.lines.map(line => `<div>${line}</div>`).join('')}
                  </div>
                </div>
                <div class="poem-note-box">
                  <strong style="color:var(--cinnabar);">诗眼赏析：</strong>${cul.poemFull.note}
                </div>
              ` : ''}
            </article>
          </div>

          <!-- 板块 3 & 4：文脉考据 + 俯察烟火 -->
          <div class="heritage-grid-2">
            <article class="heritage-card">
              <div class="heritage-card-head">
                <div>
                  <div class="heritage-kicker">03 · CLASSICS &amp; NATURAL HISTORY</div>
                  <h2 class="heritage-title">文脉考据 · 三候、古籍与博物对照</h2>
                </div>
                <span style="font-size:0.74rem; color:var(--ink-muted);">七十二候体系</span>
              </div>
              <div class="phenology-grid">
                ${t.phenology.map((p, i) => `
                  <div class="phenology-box">
                    <div class="phenology-step">${['一候 · 初候', '二候 · 次候', '三候 · 末候'][i]}</div>
                    <div class="phenology-name">${p.name}</div>
                    <div class="phenology-desc">${p.desc}</div>
                  </div>
                `).join('')}
              </div>
              <div class="quote-block">
                <div class="quote-text">“${t.quote.text}”</div>
                <div class="quote-source">出处：${t.quote.source} ｜ 关联历法先贤：${t.sage.name}（${t.sage.dynasty}）—— ${t.sage.deed}</div>
              </div>
              ${cul ? `
                <p style="font-size:0.84rem; color:var(--ink-soft); line-height:1.72;"><strong>今人译读：</strong>${cul.classicGuide.vernacular}</p>
                <div class="nature-fact-box">
                  <div class="nature-fact-title">✦ ${cul.classicGuide.natureFactTitle}</div>
                  <div class="nature-fact-body">${cul.classicGuide.natureFact}</div>
                </div>
              ` : ''}
            </article>

            <article class="heritage-card">
              <div class="heritage-card-head">
                <div>
                  <div class="heritage-kicker">04 · FOLKLORE &amp; SEASONAL TASTE</div>
                  <h2 class="heritage-title">俯察烟火 · 岁时民俗与节气食单</h2>
                </div>
                <span style="font-size:0.74rem; color:var(--ink-muted);">南北风物志</span>
              </div>
              ${cul ? `
                <div style="font-size:0.75rem; color:var(--ink-muted); font-weight:600;">传统礼俗与地方风物</div>
                <div class="folklore-list">
                  ${cul.folklore.customs.map(c => `
                    <div class="folklore-item">
                      <div class="folklore-item-head">
                        <strong style="font-family:var(--font-serif); font-size:0.92rem;">${c.title}</strong>
                        <span class="folklore-region">${c.region}</span>
                      </div>
                      <div style="font-size:0.82rem; color:var(--ink-soft); line-height:1.65;">${c.desc}</div>
                    </div>
                  `).join('')}
                </div>
                <div style="font-size:0.75rem; color:var(--ink-muted); font-weight:600; margin-top:0.2rem;">时令节气食单</div>
                <div class="folklore-list">
                  ${cul.folklore.foods.map(f => `
                    <div class="folklore-item">
                      <strong style="font-family:var(--font-serif); font-size:0.9rem; color:var(--cinnabar);">${f.name}</strong>
                      <div style="font-size:0.82rem; color:var(--ink-soft); line-height:1.65; margin-top:0.18rem;">${f.desc}</div>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
            </article>
          </div>

          <!-- 板块 5：画史器物与传统中国色色卡 -->
          ${cul ? `
            <article class="heritage-card">
              <div class="heritage-card-head">
                <div>
                  <div class="heritage-kicker">05 · VISUAL LINEAGE &amp; TRADITIONAL PALETTE</div>
                  <h2 class="heritage-title">画史器物源流 × 传统中国色色卡</h2>
                </div>
                <span style="font-size:0.74rem; color:var(--ink-muted);">宋画工笔 × 雕版线描</span>
              </div>
              <p style="font-size:0.86rem; color:var(--ink-soft); line-height:1.78;">${cul.artLineage}</p>
              ${paletteHtml}
            </article>
          ` : ''}

          <!-- 板块 6：方寸寄远 · 今日若寄此票 -->
          ${cul ? `
            <section class="letter-prompt-card">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
                <div>
                  <div class="heritage-kicker">06 · EPISTOLARY INSPIRATION · 方寸寄远</div>
                  <h2 class="heritage-title">今日若寄这枚「${t.name}」邮票，可以写给谁？</h2>
                </div>
                <span class="folklore-region">${cul.letterPrompt.audience}</span>
              </div>
              <div class="letter-quote">“${cul.letterPrompt.opening}”</div>
              <div style="display:flex; gap:0.65rem; flex-wrap:wrap;">
                <a class="btn btn-primary" href="${rootHref(`index.html?mail=${t.id}`)}" style="text-decoration:none;">带上这段开场白去写慢递 / 导出 .eml 邮件 →</a>
                <a class="btn" href="${rootHref(`index.html?diy=${t.id}`)}" style="text-decoration:none;">在工坊里为这枚邮票添上窗外雪花或题跋</a>
              </div>
            </section>
          ` : ''}
        </section>

        <!-- 上一节气 / 下一节气无缝巡展 -->
        <nav class="term-pager" aria-label="节气前后巡展">
          <a class="term-pager-link" href="${pageHref(prevTerm.id)}">
            <span style="font-size:0.74rem; color:var(--ink-muted);">← 上一节气</span>
            <strong style="font-family:var(--font-serif); font-size:1.08rem;">${prevTerm.code} ${prevTerm.name}（黄经 ${prevTerm.longitude}°）</strong>
          </a>
          <a class="btn" href="${rootHref('stamps_gallery.html')}" style="text-decoration:none; justify-content:center;">查看 24 枚全集图鉴</a>
          <a class="term-pager-link next" href="${pageHref(nextTerm.id)}">
            <span style="font-size:0.74rem; color:var(--ink-muted);">下一节气 →</span>
            <strong style="font-family:var(--font-serif); font-size:1.08rem;">${nextTerm.code} ${nextTerm.name}（黄经 ${nextTerm.longitude}°）</strong>
          </a>
        </nav>

        <footer style="margin-top:2.2rem; text-align:center; font-size:0.75rem; color:var(--ink-muted); line-height:1.75;">
          本页面为《方寸时令》课程非官方概念交互邮票独立展厅；太阳黄经为天文视觉刻度，非邮政面值或邮资；24 枚基础插画由 AI 辅助绘制并经人工精修；2026 精确交节时刻依据香港天文台二十四节气表。
        </footer>
      </main>

      <div class="toast" id="toast" role="status" aria-live="polite"></div>
    `;

    // 绑定互动
    renderPerfRing(t);
    initStampCanvas(t);

    let flipped = false;
    const flipBtn = document.getElementById('exhibitFlipBtn');
    const flipCard = document.getElementById('exhibitFlipCard');
    if (flipBtn && flipCard) {
      flipBtn.addEventListener('click', () => {
        flipped = !flipped;
        flipCard.classList.toggle('is-flipped', flipped);
        flipBtn.textContent = flipped ? '翻回票面正面' : '翻转查看典籍暗纹';
      });
    }

    const soundBtn = document.getElementById('exhibitSoundBtn');
    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        const on = SoundEngine.toggle(t.season);
        soundBtn.textContent = on ? '关闭节气声景' : '播放节气声景';
        showToast(on ? `已开启「${t.name}」${t.seasonZh}季环境声景` : '已关闭环境声景');
      });
    }

    const copyHandler = () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shortUrl).then(() => {
          showToast(`已复制 NFC 短链：${shortUrl}`);
        }).catch(() => showToast(`NFC 短链：${shortUrl}`));
      } else {
        showToast(`NFC 短链：${shortUrl}`);
      }
    };
    const b1 = document.getElementById('copyShortNfcBtn');
    const b2 = document.getElementById('copyShortNfcTopBtn');
    if (b1) b1.addEventListener('click', copyHandler);
    if (b2) b2.addEventListener('click', copyHandler);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }
})();
