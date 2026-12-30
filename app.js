(function () {
  const TERMS = window.SOLAR_TERMS;
  const CITIES = window.CITIES_PRESET;

  // ---------- 状态管理与非阻塞持久化适配器 ----------
  const STORAGE_KEYS = {
    collected: 'fcsl_collected_v1',
    mails: 'fcsl_slowmails_v1'
  };

  let storageWarned = false;
  function safeStorageGet(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeStorageSet(key, val) {
    try {
      localStorage.setItem(key, val);
      return true;
    } catch (e) {
      if (!storageWarned) {
        storageWarned = true;
        setTimeout(() => showToast('当前浏览器已禁用或空间不足，本次操作仅在当前页面保留'), 120);
      }
      return false;
    }
  }

  function escapeHtmlText(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getLiveSolarTerm(nowInput) {
    const now = nowInput instanceof Date ? nowInput : new Date();
    const nowMs = now.getTime();
    const exactTable = window.SOLAR_TERMS_EXACT_UTC;

    if (exactTable && Array.isArray(exactTable.entries) && exactTable.entries.length >= 2) {
      const parsed = exactTable.entries.map(e => ({ id: e.id, ms: Date.parse(e.utc) }));
      const firstMs = parsed[0].ms;
      const lastMs = parsed[parsed.length - 1].ms;
      if (nowMs >= firstMs && nowMs < lastMs) {
        let curIdx = 0;
        for (let i = 0; i < parsed.length - 1; i++) {
          if (nowMs >= parsed[i].ms) curIdx = i;
        }
        const current = TERMS.find(t => t.id === parsed[curIdx].id) || TERMS[0];
        const nextEntry = parsed[curIdx + 1];
        const next = TERMS.find(t => t.id === nextEntry.id) || TERMS[0];
        const daysLeft = Math.max(1, Math.ceil((nextEntry.ms - nowMs) / (1000 * 60 * 60 * 24)));
        return { current, next, daysLeft, now, isExact: true, source: exactTable.source };
      }
    }

    // 超出精确表覆盖范围时，按常见公历日期估算
    const m = now.getMonth() + 1;
    const d = now.getDate();
    const md = m * 100 + d;
    const sorted = [...TERMS].sort((a, b) => (a.approxMonth * 100 + a.approxDay) - (b.approxMonth * 100 + b.approxDay));
    let current = sorted[sorted.length - 1];
    for (const t of sorted) {
      if (t.approxMonth * 100 + t.approxDay <= md) {
        current = t;
      }
    }
    const idx = TERMS.findIndex(t => t.id === current.id);
    const next = TERMS[(idx + 1) % TERMS.length];

    const targetDate = new Date(now.getFullYear(), next.approxMonth - 1, next.approxDay);
    if (targetDate <= now) targetDate.setFullYear(now.getFullYear() + 1);
    const daysLeft = Math.max(1, Math.ceil((targetDate - now) / (1000 * 60 * 60 * 24)));

    return { current, next, daysLeft, now, isExact: false, source: '按常见公历日期估算' };
  }

  let LIVE = getLiveSolarTerm();

  let state = {
    activeView: 'album',
    albumMode: 'wheel',
    seasonFilter: 'all',
    selectedTermId: LIVE.current.id,
    studioFlipped: false,
    gnomonAngle: 28,
    showFarmingOverlay: false,
    soundOn: false,
    collectedIds: loadCollected(),
    mails: loadMails(),
    customMailStamp: null,
    postmark: {
      city: '北京',
      coords: '39.90°N 116.40°E',
      termId: LIVE.current.id,
      weather: 'snow',
      temp: 2,
      shape: 'circle',
      color: '#B83B2A',
      seed: Date.now()
    }
  };

  function loadCollected() {
    try {
      const raw = safeStorageGet(STORAGE_KEYS.collected);
      if (raw) {
        const saved = JSON.parse(raw);
        if (Array.isArray(saved)) {
          const valid = saved.filter(id => typeof id === 'string' && TERMS.some(t => t.id === id));
          if (valid.length) return new Set(valid);
        }
      }
    } catch (e) {}
    return new Set(['jingzhe', 'mangzhong', 'bailu', 'daxue']);
  }

  function updateCollectionBadge() {
    const badge = document.getElementById('collectionBadge');
    if (badge) badge.textContent = `集邮 ${state.collectedIds.size}/24`;
  }

  function saveCollected() {
    safeStorageSet(STORAGE_KEYS.collected, JSON.stringify([...state.collectedIds]));
    updateCollectionBadge();
  }

  function loadMails() {
    try {
      const raw = safeStorageGet(STORAGE_KEYS.mails);
      if (raw) {
        const saved = JSON.parse(raw);
        if (Array.isArray(saved)) {
          return saved.filter(m => m && typeof m === 'object' && typeof m.message === 'string');
        }
      }
    } catch (e) {}
    return [
      {
        id: 'seed-1',
        isSeed: true,
        stampId: 'daxue',
        targetTermId: 'dongzhi',
        to: '未来的自己',
        from: '方寸旅人',
        message: '大雪时节盖下此刻印记，愿待冬至阳生时，所念皆有回响。',
        city: '北京',
        dateStr: formatDateDot(LIVE.now)
      }
    ];
  }

  function saveMails() {
    return safeStorageSet(STORAGE_KEYS.mails, JSON.stringify(state.mails));
  }

  function getTerm(id) {
    return TERMS.find(t => t.id === id) || TERMS[0];
  }

  // 创意表达②：微型「昼夜光比环」（鎏金弧=白昼时长，青黛弧=黑夜时长，外轨朱砂点=太阳黄经方位）
  function buildDaylightRingSvg(term, size = 56) {
    const dayH = Number(term.climate && term.climate.daylightHours) || 12;
    const dayFrac = Math.max(0.05, Math.min(0.95, dayH / 24));
    const cx = 50, cy = 50, r = 34;
    const circ = 2 * Math.PI * r;
    const dayLen = circ * dayFrac;
    // 让白昼鎏金弧对称分布在圆环正上方（以 12 点钟为中点）
    const startDeg = -90 - (dayFrac * 360) / 2;
    // 外轨朱砂太阳点按黄经角度运行（春分 0° 在正东 0°，夏至 90° 在正顶 -90°）
    const sunRad = (-term.longitude * Math.PI) / 180;
    const sx = cx + Math.cos(sunRad) * 44;
    const sy = cy + Math.sin(sunRad) * 44;
    const strokeW = size <= 24 ? 13 : 9;
    const centerText = size >= 48
      ? `<text x="50" y="48" text-anchor="middle" fill="#1F2421" font-family="Georgia, serif" font-size="16" font-weight="700">${dayH.toFixed(1)}</text>
         <text x="50" y="62" text-anchor="middle" fill="#7B827C" font-size="9.5">昼/h</text>`
      : '';
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true" style="flex-shrink: 0; display: block;">
        <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(184,160,120,0.32)" stroke-width="1.2" stroke-dasharray="2.5 2.5" />
        <circle cx="50" cy="50" r="${r}" fill="none" stroke="#28464B" stroke-width="${strokeW}" />
        <circle cx="50" cy="50" r="${r}" fill="none" stroke="#D4A243" stroke-width="${strokeW}" stroke-linecap="round"
          stroke-dasharray="${dayLen.toFixed(2)} ${circ.toFixed(2)}"
          transform="rotate(${startDeg.toFixed(2)} 50 50)" />
        <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${size <= 24 ? 6.5 : 4.6}" fill="#B83B2A" stroke="#FFFDF8" stroke-width="1.6" />
        ${centerText}
      </svg>
    `;
  }

  // 创意表达①：「齿孔即黄道」—— 邮票四边 24 枚微光天文齿孔（顺时针 6+6+6+6=24，当前节气亮起朱砂太阳点，点击可切换节气）
  function renderStudioPerfRing(activeTerm) {
    const svg = document.getElementById('studioEclipticPerfSvg');
    if (!svg) return;
    const W = 360, H = 480, pad = 9;
    const coords = [];
    // 顶边 6 枚（立春→谷雨）
    for (let i = 0; i < 6; i++) coords.push({ x: 42 + i * ((W - 84) / 5), y: pad });
    // 右边 6 枚（立夏→大暑）
    for (let i = 0; i < 6; i++) coords.push({ x: W - pad, y: 52 + i * ((H - 104) / 5) });
    // 底边 6 枚（立秋→霜降，从右到左）
    for (let i = 0; i < 6; i++) coords.push({ x: (W - 42) - i * ((W - 84) / 5), y: H - pad });
    // 左边 6 枚（立冬→大寒，从下到上）
    for (let i = 0; i < 6; i++) coords.push({ x: pad, y: (H - 52) - i * ((H - 104) / 5) });

    svg.innerHTML = TERMS.map((term, idx) => {
      const pt = coords[idx];
      const isAct = term.id === activeTerm.id;
      return `
        <g class="perf-notch" data-perf-term="${term.id}" tabindex="0" role="button" aria-label="第${idx + 1}齿：${term.name}，黄经${term.longitude}度">
          <title>第 ${idx + 1}/24 齿 · ${term.name}（黄经 ${term.longitude}° · 昼长 ${term.climate.daylightHours}h）</title>
          <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="10" fill="transparent" />
          ${isAct ? `<circle class="perf-sun-pulse" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="8.5" fill="rgba(184,59,42,0.22)" stroke="#D4A243" stroke-width="1.3" />` : ''}
          <circle class="perf-dot" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}"
            r="${isAct ? 4.8 : 2.8}"
            fill="${isAct ? '#B83B2A' : 'rgba(166,138,86,0.62)'}"
            stroke="${isAct ? '#FFFDF8' : 'rgba(255,253,248,0.85)'}"
            stroke-width="${isAct ? 1.6 : 0.9}" />
        </g>
      `;
    }).join('');

    svg.querySelectorAll('[data-perf-term]').forEach(el => {
      const pick = () => {
        selectTerm(el.dataset.perfTerm);
        showToast(`齿孔刻度切换：${getTerm(el.dataset.perfTerm).name}`);
      };
      el.addEventListener('click', e => { e.stopPropagation(); pick(); });
      el.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); }
      });
    });
  }

  function formatDateDot(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}.${m}.${d}`;
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2400);
  }

  // ---------- Web Audio API 节气声景引擎（零外部音频依赖） ----------
  const SoundEngine = (() => {
    let ctx = null;
    let masterGain = null;
    let ambientNode = null;
    let chimeTimer = null;

    function ensureCtx() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0.25;
        masterGain.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
    }

    function stopAmbient() {
      if (ambientNode) {
        try { ambientNode.stop(); } catch (e) {}
        ambientNode.disconnect();
        ambientNode = null;
      }
      if (chimeTimer) {
        clearInterval(chimeTimer);
        chimeTimer = null;
      }
    }

    function startAmbient(season) {
      ensureCtx();
      stopAmbient();

      // 生成柔和过滤白噪音（雨声 / 风声 / 雪风）
      const bufferSize = ctx.sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 2.5;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = season === 'spring' ? 'bandpass' : 'lowpass';
      filter.frequency.value = season === 'spring' ? 900 : season === 'summer' ? 520 : season === 'autumn' ? 680 : 340;
      filter.Q.value = 0.8;

      const gain = ctx.createGain();
      gain.gain.value = 0.22;

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      noise.start();
      ambientNode = noise;

      // 五声音阶微泛音点缀
      const pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
      chimeTimer = setInterval(() => {
        if (!state.soundOn) return;
        const freq = pentatonic[Math.floor(Math.random() * pentatonic.length)] * (season === 'winter' ? 1.5 : 1);
        playTone(freq, 1.8, 0.045, 'sine');
      }, 2600);
    }

    function playTone(freq, dur, vol, type = 'sine') {
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(g);
      g.connect(masterGain);
      osc.start();
      osc.stop(ctx.currentTime + dur + 0.05);
    }

    function playThunder() {
      if (!state.soundOn) return;
      ensureCtx();
      playTone(72, 1.3, 0.22, 'triangle');
      playTone(54, 1.6, 0.18, 'sine');
    }

    function playStampThud() {
      ensureCtx();
      playTone(135, 0.16, 0.26, 'triangle');
      playTone(62, 0.22, 0.28, 'sine');
    }

    function playDewDrop() {
      if (!state.soundOn) return;
      ensureCtx();
      const f = 660 + Math.random() * 280;
      playTone(f, 0.35, 0.06, 'sine');
    }

    return { startAmbient, stopAmbient, playThunder, playStampThud, playDewDrop };
  })();

  function updateSoundButtons() {
    const label = state.soundOn ? '声景：开' : '声景：关';
    document.getElementById('soundToggleBtn').textContent = label;
    document.getElementById('studioSoundBtn').textContent = state.soundOn ? '关闭节气声景' : '播放节气声景';
  }

  function toggleSound() {
    state.soundOn = !state.soundOn;
    const term = getTerm(state.selectedTermId);
    if (state.soundOn) {
      SoundEngine.startAmbient(term.season);
      showToast(`已开启「${term.name}」节气环境声景`);
    } else {
      SoundEngine.stopAmbient();
      showToast('已关闭环境声景');
    }
    updateSoundButtons();
  }

  // ---------- 视图切换 ----------
  function switchView(viewName) {
    state.activeView = viewName;
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });
    document.querySelectorAll('.view-section').forEach(sec => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });
    if (viewName === 'album') {
      renderSolarWheel();
      renderWheelPreview();
      renderAlbumGrid();
      renderClimateViz();
    } else if (viewName === 'studio') {
      renderStudio();
    } else if (viewName === 'diy') {
      if (window.DIY_STUDIO) window.DIY_STUDIO.render();
    } else if (viewName === 'postmark') {
      renderPostmark();
    } else if (viewName === 'slowmail') {
      renderPostmark();
      renderPostcardPreview();
      renderMailbox();
    }
  }

  // ---------- 视图一：黄道圆盘 + 邮票矩阵 + 气候可视化 ----------
  function getFilteredTerms() {
    if (state.seasonFilter === 'all') return TERMS;
    if (state.seasonFilter === 'featured') return TERMS.filter(t => t.featured);
    return TERMS.filter(t => t.season === state.seasonFilter);
  }

  function renderSolarWheel() {
    const svg = document.getElementById('solarWheelSvg');
    const cx = 260, cy = 260;
    const rOuter = 205, rInner = 148, rText = 228;
    const filteredIds = new Set(getFilteredTerms().map(t => t.id));
    const selected = getTerm(state.selectedTermId);

    const seasonColors = {
      spring: '#3B6E5C',
      summer: '#C89232',
      autumn: '#8C4A3B',
      winter: '#223A52'
    };

    let html = `
      <defs>
        <radialGradient id="wheelBgGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFFDF8" />
          <stop offset="100%" stop-color="#F2E9D8" />
        </radialGradient>
      </defs>
      <circle cx="${cx}" cy="${cy}" r="245" fill="url(#wheelBgGrad)" stroke="#D8CEBC" stroke-width="1" />
      <circle cx="${cx}" cy="${cy}" r="${rOuter}" fill="none" stroke="#C8BCA6" stroke-width="1.2" stroke-dasharray="3 4" />
      <circle cx="${cx}" cy="${cy}" r="${rInner}" fill="none" stroke="#D8CEBC" stroke-width="1" />
      <circle cx="${cx}" cy="${cy}" r="88" fill="#FFFDF9" stroke="#C8BCA6" stroke-width="1.2" />
    `;

    // 四季方位标注
    const quadLabels = [
      { text: '春', x: cx, y: cy - 112, color: seasonColors.spring },
      { text: '夏', x: cx + 112, y: cy + 5, color: seasonColors.summer },
      { text: '秋', x: cx, y: cy + 120, color: seasonColors.autumn },
      { text: '冬', x: cx - 112, y: cy + 5, color: seasonColors.winter }
    ];
    quadLabels.forEach(q => {
      html += `<text x="${q.x}" y="${q.y}" text-anchor="middle" fill="${q.color}" font-family="serif" font-size="14" font-weight="700" opacity="0.7">${q.text}</text>`;
    });

    // 绘制 24 节气节点（立春起于左上，顺时针排列）
    TERMS.forEach((term, idx) => {
      const angleDeg = -135 + idx * 15;
      const rad = (angleDeg * Math.PI) / 180;
      const x1 = cx + Math.cos(rad) * rInner;
      const y1 = cy + Math.sin(rad) * rInner;
      const x2 = cx + Math.cos(rad) * rOuter;
      const y2 = cy + Math.sin(rad) * rOuter;
      const tx = cx + Math.cos(rad) * rText;
      const ty = cy + Math.sin(rad) * rText;

      const isSelected = term.id === state.selectedTermId;
      const inFilter = filteredIds.has(term.id);
      const op = inFilter ? 1 : 0.25;
      const col = seasonColors[term.season];

      html += `
        <g class="wheel-node" data-term-id="${term.id}" opacity="${op}" tabindex="0" role="button" aria-label="选择节气 ${term.name}，黄经 ${term.longitude} 度" aria-pressed="${isSelected ? 'true' : 'false'}">
          <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
            stroke="${isSelected ? '#B83B2A' : '#D5C9B6'}" stroke-width="${isSelected ? 2.4 : 1}" />
          ${term.featured ? `<circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="10.5" fill="none" stroke="#B83B2A" stroke-width="1.2" stroke-dasharray="2 2" />` : ''}
          <circle class="node-dot" cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="${isSelected ? 7.5 : term.featured ? 6 : 4.5}"
            fill="${isSelected ? '#B83B2A' : col}" stroke="#FFFDF9" stroke-width="1.5" />
          <text x="${tx.toFixed(1)}" y="${(ty + 4).toFixed(1)}" text-anchor="middle"
            fill="${isSelected ? '#B83B2A' : '#2C312E'}"
            font-size="${isSelected ? '13.5' : '11.5'}"
            font-weight="${isSelected || term.featured ? '700' : '500'}"
            font-family="serif">${term.name}</text>
        </g>
      `;
    });

    // 中央节气徽章
    html += `
      <text x="${cx}" y="${cy - 26}" text-anchor="middle" fill="#B83B2A" font-size="11" letter-spacing="2">☉ 黄经 ${selected.longitude}°</text>
      <text x="${cx}" y="${cy + 12}" text-anchor="middle" fill="#1F2421" font-family="serif" font-size="34" font-weight="700">${selected.name}</text>
      <text x="${cx}" y="${cy + 34}" text-anchor="middle" fill="#7B827C" font-size="11">${selected.dateRange}</text>
      <text x="${cx}" y="${cy + 54}" text-anchor="middle" fill="#28464B" font-size="11">${selected.code} · ${selected.seasonZh}季</text>
    `;

    svg.innerHTML = html;

    svg.querySelectorAll('.wheel-node').forEach(node => {
      node.addEventListener('click', () => {
        selectTerm(node.dataset.termId);
      });
      node.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectTerm(node.dataset.termId);
        }
      });
    });
  }

  function renderWheelPreview() {
    const t = getTerm(state.selectedTermId);
    const card = document.getElementById('wheelPreviewCard');
    const isCollected = state.collectedIds.has(t.id);

    card.innerHTML = `
      <div>
        <div class="preview-top-meta">
          <div>
            <span style="font-size: 0.76rem; color: var(--cinnabar); font-weight: 600;">${t.featured ? '★ 精选深度样张' : '二十四节气标准票'} · ${t.code}</span>
            <h2 style="font-family: var(--font-serif); font-size: 1.65rem; margin-top: 0.1rem;">${t.name} <span style="font-size: 0.85rem; color: var(--ink-muted); font-weight: 400;">${t.pinyin}</span></h2>
          </div>
          <div class="daylight-ring-card" title="昼夜光比环：鎏金弧为白昼时长，青黛弧为黑夜时长，外轨朱砂点为太阳黄经方位">
            ${buildDaylightRingSvg(t, 52)}
            <div class="daylight-ring-meta">
              <div style="font-size: 0.72rem; color: var(--ink-muted);">昼夜光比 · 黄经 ${t.longitude}°</div>
              <div class="daylight-legend-row">
                <span><i class="dl-dot" style="background:#D4A243;"></i>昼 ${t.climate.daylightHours}h</span>
                <span><i class="dl-dot" style="background:#28464B;"></i>夜 ${(24 - t.climate.daylightHours).toFixed(1)}h</span>
              </div>
            </div>
          </div>
        </div>

        <div class="preview-stamp-mini" style="margin-top: 1rem;">
          <div class="stamp-card ${t.featured ? 'featured' : ''}" id="previewMiniStampBtn" style="width: 138px; flex-shrink: 0; padding: 6px;">
            <img src="stamps/ai/${t.code}_${t.id}.png?v=9" alt="${t.name}邮票" style="width: 100%; aspect-ratio: 3 / 4; object-fit: contain; display: block; border-radius: 3px;" />
            ${isCollected ? '<div class="collected-mark">藏</div>' : ''}
          </div>

          <div style="flex: 1;">
            <div style="font-family: var(--font-serif); font-size: 0.96rem; color: var(--ink); margin-bottom: 0.45rem;">“${t.poem}”</div>
            <div style="font-size: 0.82rem; color: var(--ink-soft); margin-bottom: 0.5rem;">
              <strong>三候物候：</strong>${t.phenology.map(p => p.name).join(' · ')}
            </div>
            <div style="font-size: 0.82rem; color: var(--ink-soft); margin-bottom: 0.5rem;">
              <strong>历法先贤：</strong>${t.sage.name}（${t.sage.dynasty}）
            </div>
            <div style="font-size: 0.8rem; color: var(--ink-muted);">
              <strong>古籍出处：</strong>${t.quote.source}
            </div>
          </div>
        </div>

        <div class="quote-block" style="margin-top: 1rem;">
          <div class="quote-text">${t.quote.text}</div>
          <div class="quote-source">—— ${t.quote.source}</div>
        </div>

        <div class="dual-meta-grid" style="margin-top: 0.9rem;">
          <div class="meta-box">
            <div class="meta-label">北方农事</div>
            <div class="meta-val">${t.farming.north}</div>
          </div>
          <div class="meta-box">
            <div class="meta-label">南方农事</div>
            <div class="meta-val">${t.farming.south}</div>
          </div>
        </div>
      </div>

      <div style="display: flex; gap: 0.65rem; flex-wrap: wrap; margin-top: 0.8rem;">
        <button class="btn btn-primary" id="enterStudioFromPreview">进入「方寸苏醒」互动体验 →</button>
        <button class="btn" id="toPostmarkFromPreview">铸造此刻气象邮戳</button>
      </div>
    `;

    document.getElementById('enterStudioFromPreview').addEventListener('click', () => {
      state.studioFlipped = false;
      switchView('studio');
    });
    document.getElementById('previewMiniStampBtn').addEventListener('click', () => {
      state.studioFlipped = false;
      switchView('studio');
    });
    document.getElementById('toPostmarkFromPreview').addEventListener('click', () => {
      state.postmark.termId = t.id;
      document.getElementById('pmTermSelect').value = t.id;
      switchView('postmark');
    });
  }

  function renderAlbumGrid() {
    const grid = document.getElementById('albumGrid');
    const list = getFilteredTerms();
    grid.innerHTML = list.map(t => {
      const isCol = state.collectedIds.has(t.id);
      return `
        <div class="stamp-card ${t.featured ? 'featured' : ''}" data-grid-term="${t.id}" tabindex="0" role="button" aria-label="${t.name}，黄经${t.longitude}度，${isCol ? '已收藏，' : ''}点击进入互动体验" style="padding: 8px;">
          ${t.featured ? '<span class="featured-ribbon">精选动态样张</span>' : ''}
          <img src="stamps/ai/${t.code}_${t.id}.png?v=9" alt="${t.name}节气概念邮票（黄经${t.longitude}°）" loading="lazy" style="width: 100%; aspect-ratio: 3 / 4; object-fit: contain; display: block; border-radius: 3px;" />
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.45rem 0.2rem 0.1rem; gap: 0.3rem;">
            <strong style="font-family: var(--font-serif); font-size: 0.96rem;">${t.name}</strong>
            <span style="display: inline-flex; align-items: center; gap: 0.3rem; font-size: 0.72rem; color: var(--ink-muted);" title="昼长 ${t.climate.daylightHours}h / 夜长 ${(24 - t.climate.daylightHours).toFixed(1)}h · 黄经 ${t.longitude}°">
              ${buildDaylightRingSvg(t, 18)}
              <span>${t.code}</span>
            </span>
          </div>
          ${isCol ? '<div class="collected-mark" title="已收入集邮册">藏</div>' : ''}
        </div>
      `;
    }).join('');

    grid.querySelectorAll('[data-grid-term]').forEach(card => {
      const openCard = () => {
        selectTerm(card.dataset.gridTerm);
        state.studioFlipped = false;
        switchView('studio');
      };
      card.addEventListener('click', openCard);
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openCard();
        }
      });
    });
  }

  // 历法气候信息可视化 Canvas
  function renderClimateViz() {
    const canvas = document.getElementById('climateVizCanvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(600, rect.width || 900);
    const h = 250;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const padL = 44, padR = 24, padT = 22, padB = 42;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const stepX = plotW / (TERMS.length - 1);

    ctx.clearRect(0, 0, w, h);

    // 水平参考网格线 (-10 到 35)
    const minT = -10, maxT = 36;
    const yForTemp = temp => padT + plotH - ((temp - minT) / (maxT - minT)) * plotH;

    ctx.strokeStyle = '#E5DCCB';
    ctx.lineWidth = 1;
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#7B827C';
    [-10, 0, 10, 20, 30].forEach(val => {
      const y = yForTemp(val);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.fillText(`${val}°`, 8, y + 4);
    });

    // 降水柱状图
    const selectedIdx = TERMS.findIndex(t => t.id === state.selectedTermId);
    TERMS.forEach((t, i) => {
      const x = padL + i * stepX;
      const barH = (t.climate.rainfall / 210) * (plotH * 0.72);
      ctx.fillStyle = i === selectedIdx ? 'rgba(184, 59, 42, 0.22)' : 'rgba(91, 130, 145, 0.22)';
      ctx.fillRect(x - 7, padT + plotH - barH, 14, barH);
    });

    // 选中节气竖直指示带
    const sx = padL + selectedIdx * stepX;
    ctx.strokeStyle = '#B83B2A';
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(sx, padT);
    ctx.lineTo(sx, padT + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    // 折线绘制辅助函数
    function drawLine(key, color) {
      ctx.beginPath();
      TERMS.forEach((t, i) => {
        const x = padL + i * stepX;
        const y = yForTemp(t.climate[key]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      TERMS.forEach((t, i) => {
        const x = padL + i * stepX;
        const y = yForTemp(t.climate[key]);
        ctx.beginPath();
        ctx.arc(x, y, i === selectedIdx ? 5.5 : 3, 0, Math.PI * 2);
        ctx.fillStyle = i === selectedIdx ? color : '#FFFDF9';
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      });
    }

    drawLine('southTemp', '#B83B2A');
    drawLine('northTemp', '#28464B');

    // X轴标签
    TERMS.forEach((t, i) => {
      const x = padL + i * stepX;
      ctx.fillStyle = i === selectedIdx ? '#B83B2A' : '#5E6660';
      ctx.font = i === selectedIdx ? 'bold 11.5px serif' : '10.5px serif';
      ctx.textAlign = 'center';
      ctx.fillText(t.name, x, h - 22);
      if (i % 2 === 0 || i === selectedIdx) {
        ctx.fillStyle = '#999082';
        ctx.font = '9.5px sans-serif';
        ctx.fillText(`${t.longitude}°`, x, h - 7);
      }
    });
    ctx.textAlign = 'left';

    const cur = TERMS[selectedIdx];
    document.getElementById('vizHoverReadout').textContent =
      `当前聚焦：${cur.name}（黄经 ${cur.longitude}° · 北方示意 ${cur.climate.northTemp}°C / 南方示意 ${cur.climate.southTemp}°C · 相对降水指数 ${cur.climate.rainfall}）`;
  }

  function bindClimateVizClick() {
    const canvas = document.getElementById('climateVizCanvas');
    canvas.addEventListener('click', e => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      const wLogical = Math.max(600, rect.width || 900);
      const padL = 44, padR = 24;
      const xLogical = (e.clientX - rect.left) * (wLogical / rect.width);
      const plotW = wLogical - padL - padR;
      const ratio = (xLogical - padL) / plotW;
      const idx = Math.max(0, Math.min(TERMS.length - 1, Math.round(ratio * (TERMS.length - 1))));
      selectTerm(TERMS[idx].id);
    });
  }

  function selectTerm(id) {
    state.selectedTermId = id;
    renderSolarWheel();
    renderWheelPreview();
    renderClimateViz();
    if (state.activeView === 'studio') {
      renderStudio();
    }
    if (state.soundOn) {
      SoundEngine.startAmbient(getTerm(id).season);
    }
  }

  // ---------- 视图二：方寸苏醒（动态 Canvas 邮票艺术 + 3D翻转） ----------
  let artAnimId = null;
  let artState = {
    pointerX: 0.5,
    pointerY: 0.5,
    ripples: [],
    petals: [],
    dewDrops: [],
    snowFlakes: [],
    geese: [],
    time: 0
  };

  function initArtParticles() {
    artState.ripples = [];
    artState.petals = Array.from({ length: 28 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 3 + Math.random() * 5,
      vx: -0.0005 + Math.random() * 0.0015,
      vy: 0.0008 + Math.random() * 0.0018,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.04
    }));
    artState.dewDrops = Array.from({ length: 14 }, () => ({
      x: 0.12 + Math.random() * 0.76,
      y: 0.18 + Math.random() * 0.65,
      r: 3 + Math.random() * 5,
      vy: 0
    }));
    artState.snowFlakes = Array.from({ length: 68 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.2 + Math.random() * 3.2,
      speed: 0.0007 + Math.random() * 0.0022,
      drift: (Math.random() - 0.5) * 0.001
    }));
    artState.geese = Array.from({ length: 6 }, (_, i) => ({
      offsetX: -i * 0.045,
      offsetY: Math.abs(i - 2.5) * 0.032
    }));
  }

  function renderStudio() {
    const t = getTerm(state.selectedTermId);

    // 同步快速按钮与下拉菜单
    document.querySelectorAll('#studioQuickStrip [data-jump-term]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.jumpTerm === t.id);
    });
    document.getElementById('studioTermSelect').value = t.id;

    // 更新高清木版画邮票底图与交互提示
    const baseImg = document.getElementById('studioBaseStampImg');
    if (baseImg) {
      baseImg.src = `stamps/ai/${t.code}_${t.id}.png?v=9`;
      baseImg.alt = `${t.name} 节气邮票`;
    }
    const badge = document.getElementById('studioLiveBadge');
    const termIdx = TERMS.findIndex(x => x.id === t.id) + 1;
    if (badge) {
      badge.textContent = t.featured
        ? `★ ${t.name} · 第 ${termIdx}/24 齿点亮 · 专属物候层`
        : `${t.name} · 第 ${termIdx}/24 齿点亮 · 四季光影层`;
    }
    renderStudioPerfRing(t);
    document.getElementById('studioInteractionHint').textContent = `互动提示：${t.interactionHint}（四边 24 枚微光齿孔即为黄道刻度，点击任意齿孔可切换节气）`;

    // 控制大雪/芒种专属面板显示
    document.getElementById('gnomonSliderBox').classList.toggle('visible', t.id === 'daxue');
    document.getElementById('mangzhongToggleBox').classList.toggle('visible', t.id === 'mangzhong');

    // 3D翻转状态
    document.getElementById('stampFlipCard').classList.toggle('is-flipped', state.studioFlipped);

    // 渲染票背（典籍暗纹）
    document.getElementById('stampBackContent').innerHTML = `
      <div>
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed var(--line); padding-bottom: 0.65rem;">
          <div>
            <div style="font-size: 0.72rem; color: var(--cinnabar); letter-spacing: 0.1em;">典籍暗纹 · 票背考据</div>
            <div style="font-family: var(--font-serif); font-size: 1.25rem; font-weight: 700;">${t.name} · 黄经 ${t.longitude}°</div>
          </div>
          <div class="sage-seal-back">
            <span style="font-size: 0.68rem;">${t.sage.dynasty}</span>
            <strong style="font-size: 0.92rem;">${t.sage.name}</strong>
            <span style="font-size: 0.58rem;">先贤纪念戳</span>
          </div>
        </div>

        <div style="margin-top: 0.9rem; background: rgba(184,59,42,0.04); border-left: 2.5px solid var(--cinnabar); padding: 0.65rem 0.85rem; border-radius: 0 6px 6px 0;">
          <div style="font-family: var(--font-serif); font-size: 0.92rem; line-height: 1.7;">“${t.quote.text}”</div>
          <div style="font-size: 0.75rem; color: var(--ink-muted); margin-top: 0.25rem; text-align: right;">—— ${t.quote.source}</div>
        </div>

        <div style="margin-top: 0.85rem;">
          <div style="font-size: 0.74rem; color: var(--ink-muted); margin-bottom: 0.35rem;">七十二候 · 本节气三候</div>
          ${t.phenology.map((p, idx) => `
            <div style="font-size: 0.8rem; margin-bottom: 0.32rem;">
              <strong style="color: var(--jade);">${['一候', '二候', '三候'][idx]} ${p.name}：</strong>${p.desc}
            </div>
          `).join('')}
        </div>
      </div>

      <div style="border-top: 1px dashed var(--line); padding-top: 0.6rem; display: flex; justify-content: space-between; font-size: 0.72rem; color: var(--ink-muted);">
        <span>实体标签建议编码：NTAG215-${t.code}</span>
        <span>${t.sage.name}：${t.sage.deed.slice(0, 14)}…</span>
      </div>
    `;

    // 右侧详细文化考据与「票面设计解码 + 六大底蕴板块」策展导览面板
    const storyData = (window.STAMP_DESIGN_STORIES && window.STAMP_DESIGN_STORIES[t.id]) || null;
    const cul = (window.STAMP_CULTURE && window.STAMP_CULTURE[t.id]) || null;
    const num2 = String(termIdx).padStart(2, '0');
    const isFileProto = window.location.protocol === 'file:';
    const standaloneHref = isFileProto ? `stamp/${t.id}/index.html` : `stamp/${t.id}/`;
    const shortNfcUrl = `https://minnerlee.github.io/fangcun-shiling/s/${num2}/`;

    const storyHtml = storyData ? `
      <div class="design-story-card">
        <div class="design-story-kicker">票面设计解码 · 为什么要这样画？</div>
        <div class="design-story-headline">${storyData.headline}</div>
        <div class="design-motif-tags">
          ${storyData.motifs.map(m => `<span class="design-motif-tag">✦ ${m}</span>`).join('')}
        </div>
        <div class="design-story-body">${storyData.story}</div>
      </div>
    ` : '';

    const richCultureHtml = cul ? `
      <div class="exhibit-meta-pills" style="margin-top: 0.7rem;">
        <span class="exhibit-meta-pill"><strong>2026 精确交节：</strong>${cul.astronomy.exact2026BJT}</span>
        <span class="exhibit-meta-pill"><strong>消息卦：</strong>${cul.astronomy.hexagram.symbol} ${cul.astronomy.hexagram.name}</span>
        <span class="exhibit-meta-pill"><strong>北斗指向：</strong>${cul.astronomy.dipper}</span>
      </div>

      <div class="nfc-uri-box" style="margin-top: 0.85rem;">
        <div class="nfc-uri-row">
          <span style="font-size: 0.75rem; font-weight: 700; color: var(--jade);">✦ 独立数字微展厅 &amp; 可维护的 NFC 固定短链</span>
          <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
            <button class="btn" id="studioCopyNfcShortBtn" style="padding: 0.2rem 0.55rem; font-size: 0.74rem;">复制短链 /s/${num2}/</button>
            <a class="btn btn-primary" href="${standaloneHref}" style="padding: 0.2rem 0.65rem; font-size: 0.74rem; text-decoration: none;">打开「${t.name}」独立展页 ↗</a>
          </div>
        </div>
        <div class="nfc-uri-code">${shortNfcUrl}</div>
      </div>

      <div class="astro-hexagram-banner" style="margin-top: 1rem;">
        <div class="astro-hex-symbol" aria-hidden="true">${cul.astronomy.hexagram.symbol}</div>
        <div>
          <div style="font-size: 0.74rem; color: var(--cinnabar); font-weight: 600;">天象星宿 · ${cul.astronomy.mansion} ｜ 十二消息卦：${cul.astronomy.hexagram.name}</div>
          <div style="font-size: 0.82rem; color: var(--ink-soft); line-height: 1.6; margin-top: 0.15rem;">${cul.astronomy.hexagram.gloss} ${cul.astronomy.solarNote}</div>
        </div>
      </div>

      <div style="margin-top: 1.1rem;">
        <div style="font-size: 0.78rem; color: var(--ink-muted); margin-bottom: 0.45rem; letter-spacing: 0.08em;">声律诗心 · 节气经典诗词全赏</div>
        <div class="poem-scroll-box">
          <div class="poem-meta">《${cul.poemFull.title}》 · ${cul.poemFull.dynasty} · ${cul.poemFull.author}</div>
          <div class="poem-lines">${cul.poemFull.lines.map(l => `<div>${l}</div>`).join('')}</div>
        </div>
        <div class="poem-note-box" style="margin-top: 0.65rem;">
          <strong style="color: var(--cinnabar);">诗眼赏析：</strong>${cul.poemFull.note}
        </div>
      </div>
    ` : '';

    const deepFooterHtml = cul ? `
      <div style="margin-top: 0.9rem; font-size: 0.84rem; color: var(--ink-soft); line-height: 1.72;">
        <strong>古籍今译导读：</strong>${cul.classicGuide.vernacular}
      </div>
      <div class="nature-fact-box" style="margin-top: 0.8rem;">
        <div class="nature-fact-title">✦ ${cul.classicGuide.natureFactTitle}</div>
        <div class="nature-fact-body">${cul.classicGuide.natureFact}</div>
      </div>

      <div class="dual-meta-grid" style="margin-top: 1rem;">
        <div class="meta-box">
          <div class="meta-label">岁时传统礼俗与地方风物</div>
          <div class="meta-val">
            ${cul.folklore.customs.map(c => `<div style="margin-bottom: 0.35rem;"><strong>${c.title}</strong> <span style="font-size: 0.72rem; color: var(--jade);">（${c.region}）</span>：${c.desc}</div>`).join('')}
          </div>
        </div>
        <div class="meta-box">
          <div class="meta-label">节气时令食单</div>
          <div class="meta-val">
            ${cul.folklore.foods.map(f => `<div style="margin-bottom: 0.35rem;"><strong style="color: var(--cinnabar);">${f.name}：</strong>${f.desc}</div>`).join('')}
          </div>
        </div>
      </div>

      <div style="margin-top: 1rem;">
        <div style="font-size: 0.78rem; color: var(--ink-muted); margin-bottom: 0.45rem; letter-spacing: 0.08em;">画史器物源流 × 本票传统中国色色卡</div>
        <p style="font-size: 0.83rem; color: var(--ink-soft); line-height: 1.7; margin-bottom: 0.65rem;">${cul.artLineage}</p>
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

      <div class="letter-prompt-card" style="margin-top: 1rem; padding: 1rem 1.15rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
          <strong style="font-family: var(--font-serif); font-size: 0.96rem; color: var(--ink);">方寸寄远 · 今日若寄「${t.name}」</strong>
          <span class="folklore-region">${cul.letterPrompt.audience}</span>
        </div>
        <div class="letter-quote" style="font-size: 0.88rem;">“${cul.letterPrompt.opening}”</div>
        <div>
          <button class="btn btn-primary" id="studioUseLetterPromptBtn" style="padding: 0.32rem 0.75rem; font-size: 0.78rem;">带上这段开场白去写慢递 / 导出 .eml →</button>
        </div>
      </div>
    ` : '';

    document.getElementById('studioInfoPanel').innerHTML = `
      <div class="panel-card">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.6rem;">
          <div>
            <span style="font-size: 0.76rem; color: var(--cinnabar); font-weight: 600;">${t.code} · ${t.seasonZh}季 · ${t.dateRange}</span>
            <h2 style="font-family: var(--font-serif); font-size: 2rem; line-height: 1.2; margin-top: 0.15rem;">
              ${t.name} <span style="font-size: 0.95rem; color: var(--ink-muted); font-weight: 400;">${t.pinyin}</span>
            </h2>
          </div>
          <div class="daylight-ring-card" title="昼夜光比环：鎏金弧代表白昼时长，青黛弧代表黑夜时长，外轨朱砂点标示太阳黄经方位">
            ${buildDaylightRingSvg(t, 64)}
            <div class="daylight-ring-meta">
              <div style="font-size: 0.74rem; color: var(--cinnabar); font-weight: 600;">第 ${termIdx}/24 齿 · 黄经 ${t.longitude}°</div>
              <div class="daylight-legend-row">
                <span><i class="dl-dot" style="background:#D4A243;"></i>昼 ${t.climate.daylightHours}h</span>
                <span><i class="dl-dot" style="background:#28464B;"></i>夜 ${(24 - t.climate.daylightHours).toFixed(1)}h</span>
              </div>
              <div style="font-size: 0.68rem; color: var(--ink-muted);">鎏金=白昼 · 青黛=黑夜 · 红点=日位</div>
            </div>
          </div>
        </div>
        <p style="font-family: var(--font-serif); font-size: 1.02rem; color: var(--ink-soft); margin-top: 0.5rem;">诗意注脚：“${t.poem}”</p>

        ${richCultureHtml}
        ${storyHtml}

        <div style="margin-top: 1.15rem;">
          <div style="font-size: 0.78rem; color: var(--ink-muted); margin-bottom: 0.5rem; letter-spacing: 0.08em;">物候三候（七十二候体系）</div>
          <div class="phenology-grid">
            ${t.phenology.map((p, i) => `
              <div class="phenology-box">
                <div class="phenology-step">${['一候 · 初候', '二候 · 次候', '三候 · 末候'][i]}</div>
                <div class="phenology-name">${p.name}</div>
                <div class="phenology-desc">${p.desc}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="quote-block" style="margin-top: 1.15rem;">
          <div style="font-size: 0.74rem; color: var(--cinnabar); margin-bottom: 0.2rem; font-weight: 600;">古代二十四节气著作考据</div>
          <div class="quote-text">${t.quote.text}</div>
          <div class="quote-source">出处：${t.quote.source}</div>
        </div>

        <div class="dual-meta-grid" style="margin-top: 1rem;">
          <div class="meta-box">
            <div class="meta-label">杰出历法先贤 · ${t.sage.dynasty}</div>
            <div class="meta-val"><strong>${t.sage.name}</strong>：${t.sage.deed}</div>
          </div>
          <div class="meta-box">
            <div class="meta-label">南北方农事与气候</div>
            <div class="meta-val">
              <div><strong>北（${t.climate.northTemp}°C）：</strong>${t.farming.north}</div>
              <div style="margin-top: 0.25rem;"><strong>南（${t.climate.southTemp}°C）：</strong>${t.farming.south}</div>
            </div>
          </div>
        </div>

        ${deepFooterHtml}
      </div>
    `;

    const copyBtn = document.getElementById('studioCopyNfcShortBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shortNfcUrl)
            .then(() => showToast(`已复制 NFC 短链：${shortNfcUrl}`))
            .catch(() => showToast(`NFC 短链：${shortNfcUrl}`));
        } else {
          showToast(`NFC 短链：${shortNfcUrl}`);
        }
      });
    }

    const usePromptBtn = document.getElementById('studioUseLetterPromptBtn');
    if (usePromptBtn && cul) {
      usePromptBtn.addEventListener('click', () => {
        state.customMailStamp = null;
        document.getElementById('mailStampSelect').value = t.id;
        const nextIdx = (TERMS.findIndex(x => x.id === t.id) + 1) % TERMS.length;
        document.getElementById('mailTargetTerm').value = TERMS[nextIdx].id;
        document.getElementById('mailMessage').value = cul.letterPrompt.opening;
        renderPostcardPreview();
        switchView('slowmail');
        showToast(`已载入「${t.name}」邮票与寄信开场白`);
      });
    }

    startStampCanvasLoop();
  }

  function startStampCanvasLoop() {
    cancelAnimationFrame(artAnimId);
    const canvas = document.getElementById('stampArtCanvas');
    if (!canvas) return;
    const shell = document.getElementById('stampCanvasShell');
    const dpr = window.devicePixelRatio || 1;
    const w = shell.clientWidth || 360;
    const h = shell.clientHeight || 480;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    function drawFrame() {
      artState.time += 0.016;
      const term = getTerm(state.selectedTermId);

      // 透明清屏：完整透出下方高清木版画邮票底图，在其上叠加精致实时互动特效
      ctx.clearRect(0, 0, w, h);

      // 细腻纸面柔光呼吸（跟随鼠标微微移动，增强立体宣纸与烫金质感）
      const gx = artState.pointerX * w;
      const gy = artState.pointerY * h;
      const shimmer = ctx.createRadialGradient(gx, gy, 10, gx, gy, w * 0.65);
      shimmer.addColorStop(0, 'rgba(255, 250, 232, 0.14)');
      shimmer.addColorStop(1, 'rgba(255, 250, 232, 0)');
      ctx.fillStyle = shimmer;
      ctx.fillRect(0, 0, w, h);

      if (term.id === 'jingzhe') {
        drawJingzheOverlay(ctx, w, h);
      } else if (term.id === 'mangzhong') {
        drawMangzhongOverlay(ctx, w, h);
      } else if (term.id === 'bailu') {
        drawBailuOverlay(ctx, w, h);
      } else if (term.id === 'daxue') {
        drawDaxueOverlay(ctx, w, h);
      } else {
        drawSeasonalOverlay(ctx, w, h, term);
      }

      if (state.activeView === 'studio') {
        artAnimId = requestAnimationFrame(drawFrame);
      }
    }

    drawFrame();
  }

  // 惊蛰叠加层：春雷金色声波涟漪 + 飘落桃花瓣 + 苏醒微尘
  function drawJingzheOverlay(ctx, w, h) {
    // 中心轻缓律动的声波呼吸光圈
    const pulseR = 46 + ((artState.time * 28) % 110);
    const pulseA = Math.max(0, 0.42 - (pulseR - 46) / 260);
    ctx.strokeStyle = `rgba(232, 194, 106, ${pulseA})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.48, pulseR, 0, Math.PI * 2);
    ctx.stroke();

    // 点击唤醒的春雷声波涟漪
    for (let i = artState.ripples.length - 1; i >= 0; i--) {
      const rp = artState.ripples[i];
      rp.r += 3.4;
      rp.alpha -= 0.015;
      if (rp.alpha <= 0) {
        artState.ripples.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(246, 210, 120, ${rp.alpha})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 224, 230, ${rp.alpha * 0.8})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r * 0.66, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 飘落桃花瓣
    artState.petals.forEach(p => {
      p.x += p.vx + Math.sin(artState.time + p.rot) * 0.0009;
      p.y += p.vy;
      p.rot += p.vrot;
      if (p.y > 1.05) { p.y = -0.05; p.x = Math.random(); }
      if (p.x > 1.05) p.x = -0.05;
      if (p.x < -0.05) p.x = 1.05;

      ctx.save();
      ctx.translate(p.x * w, p.y * h);
      ctx.rotate(p.rot);
      ctx.fillStyle = 'rgba(255, 206, 214, 0.86)';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 0.9, p.r * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // 芒种叠加层：风场金色流线 + 麦芒微光粒子 + 南北农忙数据层
  function drawMangzhongOverlay(ctx, w, h) {
    const windBias = (artState.pointerX - 0.5) * 48;

    // 柔和风场流线
    ctx.strokeStyle = 'rgba(255, 244, 202, 0.36)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      const y = h * (0.24 + i * 0.13);
      const shift = ((artState.time * 42 + i * 55) % (w + 120)) - 60;
      ctx.beginPath();
      ctx.moveTo(shift - 45, y);
      ctx.quadraticCurveTo(shift + windBias * 0.4, y - 10, shift + 45, y + 4);
      ctx.stroke();
    }

    // 飞扬金色麦芒微粒
    artState.petals.slice(0, 20).forEach((p, idx) => {
      p.x += 0.0022 + (artState.pointerX - 0.5) * 0.004;
      p.y += Math.sin(artState.time * 2 + idx) * 0.0008;
      if (p.x > 1.05) { p.x = -0.05; p.y = 0.15 + Math.random() * 0.7; }
      if (p.x < -0.05) { p.x = 1.05; p.y = 0.15 + Math.random() * 0.7; }
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(255, 236, 166, 0.82)' : 'rgba(180, 240, 192, 0.72)';
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, 2.4, 0, Math.PI * 2);
      ctx.fill();
    });

    if (state.showFarmingOverlay) {
      ctx.strokeStyle = 'rgba(255, 248, 224, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(32, h * 0.50);
      ctx.lineTo(w - 32, h * 0.50);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(24, 30, 26, 0.74)';
      ctx.fillRect(34, h * 0.39, w - 68, 34);
      ctx.fillRect(34, h * 0.53, w - 68, 34);
      ctx.fillStyle = '#FFFDF9';
      ctx.font = '12px sans-serif';
      ctx.fillText('▲ 华北麦区 · 均温 26°C · 抢收冬小麦', 44, h * 0.39 + 21);
      ctx.fillText('▼ 江南稻区 · 均温 27°C · 梅雨抢插秧', 44, h * 0.53 + 21);
    }
  }

  // 白露叠加层：动态南飞雁阵 + 滑动凝结高光白露水珠
  function drawBailuOverlay(ctx, w, h) {
    // 飘动雁阵剪影
    const leadX = ((artState.time * 0.065) % 1.28) - 0.14;
    const leadY = 0.27 + Math.sin(artState.time * 0.9) * 0.035;
    ctx.strokeStyle = 'rgba(245, 250, 252, 0.82)';
    ctx.lineWidth = 1.6;
    artState.geese.forEach((g, idx) => {
      const gx = (leadX + g.offsetX) * w;
      const gy = (leadY + g.offsetY) * h;
      const flap = Math.sin(artState.time * 6 + idx) * 3.5;
      ctx.beginPath();
      ctx.moveTo(gx - 7, gy + flap);
      ctx.quadraticCurveTo(gx - 2.5, gy - 3.5, gx, gy);
      ctx.quadraticCurveTo(gx + 2.5, gy - 3.5, gx + 7, gy + flap);
      ctx.stroke();
    });

    // 晶莹露珠折射光点
    artState.dewDrops.forEach(d => {
      if (d.r > 8.5) d.vy += 0.00016;
      d.y += d.vy;
      if (d.y > 0.92) {
        d.y = 0.16 + Math.random() * 0.5;
        d.x = 0.14 + Math.random() * 0.72;
        d.r = 3.5 + Math.random() * 3.2;
        d.vy = 0;
      }

      const dx = d.x * w;
      const dy = d.y * h;
      const rg = ctx.createRadialGradient(dx - d.r * 0.32, dy - d.r * 0.32, 0.8, dx, dy, d.r);
      rg.addColorStop(0, 'rgba(255,255,255,0.96)');
      rg.addColorStop(0.55, 'rgba(220,238,248,0.52)');
      rg.addColorStop(1, 'rgba(130,165,185,0.16)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(dx, dy, d.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 大雪叠加层：多层景深飘雪 + 登封观星台圭表测影实时天文标尺叠加
  function drawDaxueOverlay(ctx, w, h) {
    // 漫天飞雪粒子
    artState.snowFlakes.forEach(f => {
      f.y += f.speed;
      f.x += f.drift + Math.sin(artState.time + f.y * 8) * 0.0006;
      if (f.y > 0.96) { f.y = 0.06; f.x = 0.08 + Math.random() * 0.84; }
      if (f.x > 0.94) f.x = 0.08;
      if (f.x < 0.06) f.x = 0.92;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.52 + f.r * 0.14})`;
      ctx.beginPath();
      ctx.arc(f.x * w, f.y * h, f.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // 半透明天文圭表测影交互标尺（随滑块实时变化太阳光线与朱砂日影长度）
    const angleRad = (state.gnomonAngle * Math.PI) / 180;
    const baseY = h * 0.72;
    const pillarX = w * 0.36;
    const pillarH = 72;
    const shadowLen = Math.min(w * 0.46, pillarH / Math.tan(angleRad));

    const sunX = Math.max(48, pillarX - Math.cos(angleRad) * 92);
    const sunY = Math.max(66, (baseY - pillarH) - Math.sin(angleRad) * 92);

    ctx.strokeStyle = 'rgba(248, 218, 140, 0.78)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(sunX, sunY);
    ctx.lineTo(pillarX, baseY - pillarH);
    ctx.lineTo(pillarX + shadowLen, baseY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(248, 218, 140, 0.95)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 7, 0, Math.PI * 2);
    ctx.fill();

    // 朱砂测影标尺高亮段
    ctx.strokeStyle = 'rgba(216, 68, 52, 0.92)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pillarX, baseY);
    ctx.lineTo(pillarX + shadowLen, baseY);
    ctx.stroke();

    ctx.fillStyle = 'rgba(24, 34, 48, 0.72)';
    ctx.fillRect(pillarX - 4, baseY + 8, 146, 22);
    ctx.fillStyle = '#FFFDF8';
    ctx.font = '11px sans-serif';
    ctx.fillText(`实测仰角 ${state.gnomonAngle}° · 影比 ${(1 / Math.tan(angleRad)).toFixed(2)}`, pillarX + 4, baseY + 23);
  }

  // 其余 20 节气：在高清木版画邮票上叠加四季专属动态物候粒子 + 点击涟漪
  function drawSeasonalOverlay(ctx, w, h, term) {
    // 点击交互涟漪（所有 24 枚均可点击互动）
    for (let i = artState.ripples.length - 1; i >= 0; i--) {
      const rp = artState.ripples[i];
      rp.r += 2.8;
      rp.alpha -= 0.018;
      if (rp.alpha <= 0) {
        artState.ripples.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(255, 248, 226, ${rp.alpha})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (term.season === 'spring') {
      // 春季：细雨微光或飘舞花瓣/柳絮
      if (term.id === 'yushui' || term.id === 'qingming' || term.id === 'guyu') {
        ctx.strokeStyle = 'rgba(235, 248, 252, 0.42)';
        ctx.lineWidth = 1.2;
        artState.petals.slice(0, 22).forEach((p, idx) => {
          p.y += 0.008 + (idx % 3) * 0.002;
          p.x -= 0.0022;
          if (p.y > 0.94) { p.y = 0.08; p.x = 0.1 + Math.random() * 0.85; }
          if (p.x < 0.06) p.x = 0.92;
          ctx.beginPath();
          ctx.moveTo(p.x * w, p.y * h);
          ctx.lineTo(p.x * w - 5, p.y * h + 16);
          ctx.stroke();
        });
      } else {
        artState.petals.slice(0, 18).forEach(p => {
          p.x += p.vx + Math.sin(artState.time + p.rot) * 0.0007;
          p.y += p.vy * 0.8;
          p.rot += p.vrot;
          if (p.y > 0.94) { p.y = 0.08; p.x = 0.1 + Math.random() * 0.8; }
          ctx.save();
          ctx.translate(p.x * w, p.y * h);
          ctx.rotate(p.rot);
          ctx.fillStyle = 'rgba(236, 248, 228, 0.78)';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 0.75, p.r * 0.38, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }
    } else if (term.season === 'summer') {
      // 夏季：荧光飞萤与金色微尘呼吸光点
      artState.petals.slice(0, 18).forEach((p, idx) => {
        p.x += Math.sin(artState.time * 1.4 + idx) * 0.0011;
        p.y -= 0.0009 + (idx % 3) * 0.0003;
        if (p.y < 0.08) { p.y = 0.92; p.x = 0.1 + Math.random() * 0.8; }
        const glow = 0.45 + 0.55 * Math.sin(artState.time * 3.5 + idx * 1.7);
        ctx.fillStyle = `rgba(255, 232, 138, ${glow * 0.3})`;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 244, 186, ${glow})`;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, 2.6, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (term.season === 'autumn') {
      // 秋季：金黄/丹枫飘落秋叶
      artState.petals.slice(0, 16).forEach((p, idx) => {
        p.x += Math.sin(artState.time * 1.2 + idx) * 0.0014 + 0.0004;
        p.y += p.vy * 0.85;
        p.rot += p.vrot * 0.9;
        if (p.y > 0.94) { p.y = 0.08; p.x = 0.1 + Math.random() * 0.8; }
        ctx.save();
        ctx.translate(p.x * w, p.y * h);
        ctx.rotate(p.rot);
        ctx.fillStyle = idx % 2 === 0 ? 'rgba(232, 178, 92, 0.82)' : 'rgba(210, 96, 68, 0.78)';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 0.95, p.r * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    } else {
      // 冬季：静谧多层飞雪
      artState.snowFlakes.slice(0, 48).forEach(f => {
        f.y += f.speed * 0.85;
        f.x += f.drift + Math.sin(artState.time + f.y * 7) * 0.0005;
        if (f.y > 0.94) { f.y = 0.08; f.x = 0.08 + Math.random() * 0.84; }
        ctx.fillStyle = `rgba(255, 255, 255, ${0.48 + f.r * 0.14})`;
        ctx.beginPath();
        ctx.arc(f.x * w, f.y * h, f.r * 0.9, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  function bindStampCanvasInteractions() {
    const shell = document.getElementById('stampCanvasShell');
    shell.addEventListener('pointermove', e => {
      const rect = shell.getBoundingClientRect();
      artState.pointerX = (e.clientX - rect.left) / rect.width;
      artState.pointerY = (e.clientY - rect.top) / rect.height;

      if (state.selectedTermId === 'bailu' && Math.random() < 0.25) {
        artState.dewDrops.push({
          x: artState.pointerX,
          y: artState.pointerY,
          r: 3 + Math.random() * 6.5,
          vy: 0
        });
        if (artState.dewDrops.length > 36) artState.dewDrops.shift();
        if (Math.random() < 0.12) SoundEngine.playDewDrop();
      }
    });

    shell.addEventListener('click', e => {
      const rect = shell.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (state.selectedTermId === 'jingzhe') {
        artState.ripples.push({ x, y, r: 8, alpha: 0.95 });
        SoundEngine.playThunder();
      } else if (state.selectedTermId === 'daxue') {
        artState.snowFlakes.forEach(f => { f.drift = (Math.random() - 0.5) * 0.004; });
      } else {
        artState.ripples.push({ x, y, r: 8, alpha: 0.85 });
        SoundEngine.playDewDrop();
      }
    });
  }

  // ---------- 视图三：实时气象“时空邮戳”生成器 ----------
  function renderPostmark() {
    const canvas = document.getElementById('postmarkCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = 640;
    const cx = size / 2, cy = size / 2;
    const pm = state.postmark;
    const term = getTerm(pm.termId);

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.strokeStyle = pm.color;
    ctx.fillStyle = pm.color;

    // 绘制邮戳外框形制
    if (pm.shape === 'circle' || pm.shape === 'ecliptic') {
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, 260, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 244, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 174, 0, Math.PI * 2);
      ctx.stroke();

      if (pm.shape === 'ecliptic') {
        // 24 节气黄道刻度
        for (let i = 0; i < 24; i++) {
          const a = (i * 15 * Math.PI) / 180;
          ctx.lineWidth = i % 6 === 0 ? 4 : 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * 244, cy + Math.sin(a) * 244);
          ctx.lineTo(cx + Math.cos(a) * 228, cy + Math.sin(a) * 228);
          ctx.stroke();
        }
      }

      // 环形顶部文字：中国时令邮驿 · 城市
      drawArcText(ctx, `中国时令邮驿 · ${pm.city}`, cx, cy, 208, -Math.PI * 0.84, -Math.PI * 0.16, 30);
      // 环形底部文字：经纬度与黄经
      drawArcText(ctx, `${pm.coords} · ☉${term.longitude}°`, cx, cy, 210, Math.PI * 0.84, Math.PI * 0.16, 20, true);
    } else {
      // 方形金石印戳
      ctx.lineWidth = 10;
      ctx.strokeRect(72, 72, 496, 496);
      ctx.lineWidth = 3;
      ctx.strokeRect(92, 92, 456, 456);
      ctx.font = 'bold 30px serif';
      ctx.textAlign = 'center';
      ctx.fillText(`中国时令邮驿 · ${pm.city}`, cx, 146);
      ctx.font = '20px sans-serif';
      ctx.fillText(`${pm.coords} · ☉${term.longitude}°`, cx, 516);
    }

    // 中央：实时天气驱动生成几何纹样
    ctx.save();
    ctx.globalAlpha = 0.22;
    drawWeatherGeometry(ctx, cx, cy, pm.weather, pm.color);
    ctx.restore();

    // 中央日戳横桥（日期 + 节气 + 气温）
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 154, cy - 58);
    ctx.lineTo(cx + 154, cy - 58);
    ctx.moveTo(cx - 154, cy + 58);
    ctx.lineTo(cx + 154, cy + 58);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = 'bold 54px serif';
    ctx.fillText(term.name, cx, cy + 16);

    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(formatDateDot(LIVE.now), cx, cy - 78);

    const weatherZhMap = { sunny: '晴', rain: '雨', wind: '风', snow: '雪', fog: '雾' };
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`${weatherZhMap[pm.weather]} · ${pm.temp}°C`, cx, cy + 102);

    // 轻微印泥飞白斑驳质感
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 420; i++) {
      const rx = ((Math.sin(i * 78.233 + pm.seed) * 43758.5453) % 1 + 1) % 1;
      const ry = ((Math.sin(i * 19.191 + pm.seed) * 23421.631) % 1 + 1) % 1;
      ctx.fillStyle = `rgba(0,0,0,${0.12 + (i % 4) * 0.08})`;
      ctx.fillRect(60 + rx * 520, 60 + ry * 520, 2.5, 2.5);
    }
    ctx.restore();

    document.getElementById('postmarkCountdownTip').textContent =
      `今日 ${formatDateDot(LIVE.now)} 正值「${LIVE.current.name}」，距下一节气「${LIVE.next.name}（${LIVE.next.longitude}°）」还有 ${LIVE.daysLeft} 天`;
  }

  function drawArcText(ctx, text, cx, cy, radius, startAngle, endAngle, fontSize, reverse = false) {
    ctx.save();
    ctx.font = `bold ${fontSize}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = [...text];
    const step = (endAngle - startAngle) / Math.max(1, chars.length - 1);
    chars.forEach((ch, i) => {
      const angle = startAngle + step * i;
      ctx.save();
      ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      ctx.rotate(angle + (reverse ? -Math.PI / 2 : Math.PI / 2));
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });
    ctx.restore();
  }

  function drawWeatherGeometry(ctx, cx, cy, weather, color) {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    if (weather === 'sunny') {
      for (let i = 0; i < 24; i++) {
        const a = (i * 15 * Math.PI) / 180;
        ctx.lineWidth = i % 2 === 0 ? 4 : 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58);
        ctx.lineTo(cx + Math.cos(a) * 145, cy + Math.sin(a) * 145);
        ctx.stroke();
      }
    } else if (weather === 'rain') {
      for (let r = 30; r <= 145; r += 22) {
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (weather === 'wind') {
      for (let y = -110; y <= 110; y += 22) {
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(cx - 135, cy + y + 18);
        ctx.quadraticCurveTo(cx, cy + y - 24, cx + 135, cy + y + 10);
        ctx.stroke();
      }
    } else if (weather === 'snow') {
      for (let i = 0; i < 6; i++) {
        const a = (i * 60 * Math.PI) / 180;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140);
        ctx.stroke();
        const bx = cx + Math.cos(a) * 95;
        const by = cy + Math.sin(a) * 95;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a + 0.65) * 32, by + Math.sin(a + 0.65) * 32);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a - 0.65) * 32, by + Math.sin(a - 0.65) * 32);
        ctx.stroke();
      }
    } else {
      for (let i = 0; i < 6; i++) {
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy + 50 - i * 24, 120 - i * 8, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    }
  }

  // ---------- 标准 RFC 5322 .eml 电子邮件生成引擎（内嵌 CID 邮票与实时气象邮戳） ----------
  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function wrapBase64(b64) {
    return b64.replace(/.{1,76}/g, '$&\r\n').trimEnd();
  }

  // 严格遵循 RFC 2047 §2：每个编码词不超过 75 个字符，按 UTF-8 字节边界安全切分并折叠
  function encodeMimeHeader(text) {
    const str = String(text || '');
    if (/^[\x20-\x7E]*$/.test(str) && str.length <= 70) return str;
    const encoder = new TextEncoder();
    const chunks = [];
    let curChars = '';
    let curBytes = 0;
    for (const ch of str) {
      const bLen = encoder.encode(ch).length;
      if (curBytes + bLen > 42 && curChars) {
        chunks.push(`=?UTF-8?B?${utf8ToBase64(curChars)}?=`);
        curChars = ch;
        curBytes = bLen;
      } else {
        curChars += ch;
        curBytes += bLen;
      }
    }
    if (curChars) chunks.push(`=?UTF-8?B?${utf8ToBase64(curChars)}?=`);
    return chunks.join('\r\n ');
  }

  function escapeHtmlMail(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/\n/g, '<br/>');
  }

  // 纯 Canvas 绘制 450x600 官方节气带齿孔邮票（零跨域污染，离线 100% 可导出进 .eml）
  function renderOfficialStampBase64(term) {
    const W = 450, H = 600;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');

    // 带透明齿孔的白色邮票纸基
    const off = document.createElement('canvas');
    off.width = W; off.height = H;
    const octx = off.getContext('2d');
    octx.fillStyle = '#FFFDF8';
    octx.fillRect(10, 10, W - 20, H - 20);
    octx.globalCompositeOperation = 'destination-out';
    for (let x = 22; x <= W - 22; x += 22) {
      octx.beginPath(); octx.arc(x, 10, 6.5, 0, Math.PI * 2); octx.fill();
      octx.beginPath(); octx.arc(x, H - 10, 6.5, 0, Math.PI * 2); octx.fill();
    }
    for (let y = 30; y <= H - 30; y += 22) {
      octx.beginPath(); octx.arc(10, y, 6.5, 0, Math.PI * 2); octx.fill();
      octx.beginPath(); octx.arc(W - 10, y, 6.5, 0, Math.PI * 2); octx.fill();
    }
    ctx.drawImage(off, 0, 0);

    // 内画芯
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(44, 44, W - 88, H - 88, 4);
    ctx.clip();

    const grad = ctx.createLinearGradient(44, 44, 340, 556);
    grad.addColorStop(0, term.colors.primary);
    grad.addColorStop(1, term.colors.secondary);
    ctx.fillStyle = grad;
    ctx.fillRect(44, 44, W - 88, H - 88);

    // 天文黄道圆环装饰
    ctx.strokeStyle = 'rgba(255, 253, 248, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 118, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 86, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    const rad = (term.longitude * Math.PI) / 180;
    ctx.fillStyle = '#FCE29B';
    ctx.beginPath();
    ctx.arc(W / 2 + Math.cos(rad) * 118, H / 2 + Math.sin(rad) * 118, 7, 0, Math.PI * 2);
    ctx.fill();

    // 中央大季字水印
    ctx.fillStyle = 'rgba(255, 253, 248, 0.16)';
    ctx.font = 'bold 132px "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText(term.seasonZh, W / 2, H / 2 + 46);

    // 票面细线框
    ctx.strokeStyle = 'rgba(255, 253, 248, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(56, 56, W - 112, H - 112);

    // 左上太阳黄经面值
    ctx.fillStyle = '#FFFDF8';
    ctx.textAlign = 'left';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText(`${term.longitude}°`, 72, 108);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = 'rgba(255, 253, 248, 0.85)';
    ctx.fillText(`☉ 太阳黄经 · ${term.dateRange}`, 74, 130);

    // 右上竖排节气名
    ctx.fillStyle = '#FFFDF8';
    ctx.textAlign = 'center';
    ctx.font = 'bold 42px "Noto Serif SC", "Songti SC", serif';
    [...term.name].forEach((ch, idx) => ctx.fillText(ch, 362, 114 + idx * 48));

    // 底部铭记与三候
    ctx.textAlign = 'left';
    ctx.font = 'bold 16px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText('中国时令邮驿 · 方寸时令', 72, 496);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = 'rgba(255, 253, 248, 0.86)';
    ctx.fillText(term.phenology.map(p => p.name).join(' · '), 72, 518);
    ctx.font = '11px monospace';
    ctx.fillText(`${term.code}  |  ${term.pinyin}`, 72, 536);

    ctx.restore();
    return cv.toDataURL('image/png').split(',')[1];
  }

  // 尝试将高清官方宋画邮票 PNG 缩放至 450x600 导出（与预览同源）；离线 file:// 若遇跨域限制则自动降级并提示
  function loadOfficialStampBase64(term) {
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        try {
          const cv = document.createElement('canvas');
          cv.width = 450; cv.height = 600;
          const ctx = cv.getContext('2d');
          ctx.drawImage(img, 0, 0, 450, 600);
          const b64 = cv.toDataURL('image/png').split(',')[1];
          resolve({ b64, fallback: false });
        } catch (e) {
          resolve({ b64: renderOfficialStampBase64(term), fallback: true });
        }
      };
      img.onerror = () => resolve({ b64: renderOfficialStampBase64(term), fallback: true });
      img.src = `stamps/ai/${term.code}_${term.id}.png?v=9`;
    });
  }

  async function exportRealEmailEml() {
    renderPostmark();
    const stampTerm = getTerm(document.getElementById('mailStampSelect').value);
    const targetTerm = getTerm(document.getElementById('mailTargetTerm').value);
    const toName = document.getElementById('mailTo').value.trim() || '远方的朋友';
    const fromName = document.getElementById('mailFrom').value.trim() || '方寸旅人';
    const rawEmail = document.getElementById('mailToEmail').value.trim();
    const emailRe = /^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]+$/;
    if (rawEmail && !emailRe.test(rawEmail)) {
      showToast('请输入合法的收件人邮箱地址（或留空使用演示占位地址）');
      document.getElementById('mailToEmail').focus();
      return;
    }
    const toEmail = rawEmail || 'friend@example.com';
    const rawSubject = document.getElementById('mailSubject').value.trim() ||
      `【方寸时令】${state.customMailStamp ? state.customMailStamp.title : stampTerm.name}来信 · 附专属节气邮票`;
    const message = document.getElementById('mailMessage').value.trim();

    if (!message) {
      showToast('请先填写邮件寄语后再导出');
      return;
    }

    const stampLabel = state.customMailStamp
      ? `${state.customMailStamp.title}（${state.customMailStamp.deg} · 用户自创邮票）`
      : `${stampTerm.name}（太阳黄经 ${stampTerm.longitude}° · ${stampTerm.code}）`;
    const quoteLine = state.customMailStamp
      ? `${state.customMailStamp.subtitle}（方寸工坊自创）`
      : `“${stampTerm.quote.text}” —— ${stampTerm.quote.source}`;

    let stampB64 = '';
    let usedOfficialFallback = false;
    if (state.customMailStamp) {
      stampB64 = state.customMailStamp.dataUrl.split(',')[1];
    } else {
      const res = await loadOfficialStampBase64(stampTerm);
      stampB64 = res.b64;
      usedOfficialFallback = res.fallback;
    }
    const postmarkB64 = document.getElementById('postmarkCanvas').toDataURL('image/png').split(',')[1];

    const dateDot = formatDateDot(LIVE.now);
    const plainBody = [
      `【方寸时令 · 中国时令邮驿】(${dateDot})`,
      `约定节气：${targetTerm.name}（黄经 ${targetTerm.longitude}°）`,
      `致 ${toName}：`,
      ``,
      message,
      ``,
      `—— ${fromName}（盖戳于 ${state.postmark.city} · ${dateDot}）`,
      `贴附邮票：${stampLabel}`,
      `时令典籍注脚：${quoteLine}`
    ].join('\r\n');

    const htmlBody = `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:24px;background-color:#F2EADB;font-family:'Microsoft YaHei','PingFang SC',sans-serif;color:#1F2421;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:680px;margin:0 auto;background-color:#FFFDF8;border:1px solid #D5C8B2;border-radius:10px;overflow:hidden;">
    <tr>
      <td style="padding:18px 26px;background-color:#28464B;color:#FFFDF8;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="font-family:Georgia,'Songti SC',serif;font-size:18px;font-weight:bold;letter-spacing:3px;">方寸时令 · 中国时令邮驿</td>
            <td align="right" style="font-size:12px;color:#E2DACB;">数智节气电子信笺 · ${dateDot}</td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:26px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td valign="top" style="padding-right:20px;">
              <div style="font-size:12px;color:#B83B2A;letter-spacing:2px;margin-bottom:10px;font-weight:bold;">
                约定节气：${escapeHtmlMail(targetTerm.name)}（黄经 ${targetTerm.longitude}°）
              </div>
              <div style="font-family:'Songti SC',Georgia,serif;font-size:17px;margin-bottom:14px;color:#1F2421;">
                致 <strong>${escapeHtmlMail(toName)}</strong>：
              </div>
              <div style="font-family:'Songti SC',Georgia,serif;font-size:15px;line-height:1.95;color:#2C322E;min-height:120px;">
                ${escapeHtmlMail(message)}
              </div>
              <div style="margin-top:22px;font-family:'Songti SC',Georgia,serif;font-size:15px;color:#1F2421;text-align:right;">
                —— ${escapeHtmlMail(fromName)}<br/>
                <span style="font-size:12px;color:#7B827C;font-family:sans-serif;">盖戳于 ${escapeHtmlMail(state.postmark.city)} · ${dateDot}</span>
              </div>
            </td>
            <td width="170" valign="top" align="right" style="border-left:1px dashed #D8CEBC;padding-left:18px;">
              <div style="margin-bottom:10px;">
                <img src="cid:solar_stamp@fangcun" width="136" alt="节气邮票" style="display:block;margin-left:auto;border:1px solid #E5DCCB;border-radius:4px;" />
              </div>
              <div style="margin-top:-36px;margin-right:38px;">
                <img src="cid:weather_postmark@fangcun" width="96" alt="气象主题邮戳" style="display:block;opacity:0.9;" />
              </div>
              <div style="font-size:11px;color:#7B827C;margin-top:8px;text-align:right;line-height:1.5;">
                贴附邮票：<br/>${escapeHtmlMail(stampLabel)}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:14px 26px;background-color:#F6F0E4;border-top:1px dashed #D8CEBC;font-size:12px;color:#5A625D;line-height:1.6;">
        <strong style="color:#B83B2A;">时令典籍注脚：</strong>${escapeHtmlMail(quoteLine)}
      </td>
    </tr>
  </table>
</body>
</html>`;

    const relBoundary = `----=_FangcunRel_${Date.now()}`;
    const altBoundary = `----=_FangcunAlt_${Date.now()}`;
    const rfcDate = new Date().toUTCString();
    const emlLines = [
      `From: ${encodeMimeHeader(fromName)} <shiling@fangcun.local>`,
      `To: ${encodeMimeHeader(toName)} <${toEmail}>`,
      `Subject: ${encodeMimeHeader(rawSubject)}`,
      `Date: ${rfcDate}`,
      `MIME-Version: 1.0`,
      `X-Unsent: 1`,
      `Content-Type: multipart/related; type="multipart/alternative"; boundary="${relBoundary}"`,
      ``,
      `--${relBoundary}`,
      `Content-Type: multipart/alternative; boundary="${altBoundary}"`,
      ``,
      `--${altBoundary}`,
      `Content-Type: text/plain; charset="UTF-8"`,
      `Content-Transfer-Encoding: base64`,
      ``,
      wrapBase64(utf8ToBase64(plainBody)),
      ``,
      `--${altBoundary}`,
      `Content-Type: text/html; charset="UTF-8"`,
      `Content-Transfer-Encoding: base64`,
      ``,
      wrapBase64(utf8ToBase64(htmlBody)),
      ``,
      `--${altBoundary}--`,
      ``,
      `--${relBoundary}`,
      `Content-Type: image/png; name="solar_stamp.png"`,
      `Content-Transfer-Encoding: base64`,
      `Content-ID: <solar_stamp@fangcun>`,
      `Content-Disposition: inline; filename="solar_stamp.png"`,
      ``,
      wrapBase64(stampB64),
      ``,
      `--${relBoundary}`,
      `Content-Type: image/png; name="weather_postmark.png"`,
      `Content-Transfer-Encoding: base64`,
      `Content-ID: <weather_postmark@fangcun>`,
      `Content-Disposition: inline; filename="weather_postmark.png"`,
      ``,
      wrapBase64(postmarkB64),
      ``,
      `--${relBoundary}--`,
      ``
    ];

    const blob = new Blob([emlLines.join('\r\n')], { type: 'message/rfc822;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = (state.customMailStamp ? state.customMailStamp.title : stampTerm.name).replace(/[\\/:*?"<>|]/g, '');
    a.download = `方寸时令_${safeName}_致${toName.replace(/[\\/:*?"<>|]/g, '')}.eml`;
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);

    SoundEngine.playStampThud();
    if (usedOfficialFallback) {
      showToast('离线 file:// 限制：邮件草稿已导出（本次内嵌简化版官方邮票；在线版可内嵌高清原票）');
    } else {
      showToast('标准 .eml 邮件草稿已生成（含纯文本备份与内嵌双图），可在桌面邮件客户端打开查看/编辑');
    }
  }

  // ---------- 视图四：节气慢递 ----------
  function renderPostcardPreview() {
    const stampTerm = getTerm(document.getElementById('mailStampSelect').value);
    const targetTerm = getTerm(document.getElementById('mailTargetTerm').value);
    document.getElementById('pcTo').textContent = document.getElementById('mailTo').value || '未来的自己';
    document.getElementById('pcFrom').textContent = `—— ${document.getElementById('mailFrom').value || '方寸旅人'}`;
    document.getElementById('pcMsg').textContent = document.getElementById('mailMessage').value;
    document.getElementById('pcDeliveryMeta').textContent = `约定开启：${targetTerm.name}（黄经 ${targetTerm.longitude}° · ${targetTerm.dateRange}）`;

    const customImg = document.getElementById('pcCustomStampImg');
    const inner = document.getElementById('pcStampInner');
    const notice = document.getElementById('mailCustomStampNotice');

    if (state.customMailStamp) {
      customImg.src = state.customMailStamp.dataUrl;
      customImg.style.display = 'block';
      inner.style.display = 'none';
      notice.style.display = 'flex';
      document.getElementById('mailCustomStampText').textContent = `当前贴附自创邮票：「${state.customMailStamp.title}」${state.customMailStamp.deg}`;
      document.getElementById('pcStampQuote').textContent = `${state.customMailStamp.subtitle}（方寸工坊 · 用户自创邮票）`;
    } else {
      customImg.src = `stamps/ai/${stampTerm.code}_${stampTerm.id}.png?v=9`;
      customImg.style.display = 'block';
      inner.style.display = 'none';
      notice.style.display = 'none';
      document.getElementById('pcStampQuote').textContent = `${stampTerm.quote.text}（${stampTerm.quote.source}）`;
    }

    const pmCanvas = document.getElementById('postmarkCanvas');
    document.getElementById('pcPostmarkImg').src = pmCanvas.toDataURL('image/png');
  }

  function renderMailbox() {
    const listEl = document.getElementById('mailboxList');
    document.getElementById('mailboxCountText').textContent = `共保存 ${state.mails.length} 封本地信笺`;
    if (!state.mails.length) {
      listEl.innerHTML = '<div style="font-size: 0.84rem; color: var(--ink-muted); padding: 0.8rem 0;">信箱暂无记录，写下一封约定节气的信笺吧。</div>';
      return;
    }
    listEl.innerHTML = state.mails.map(m => {
      const sTerm = getTerm(m.stampId);
      const tTerm = getTerm(m.targetTermId);
      const stampTitle = m.customTitle
        ? `自创邮票：${escapeHtmlText(m.customTitle)} ${escapeHtmlText(m.customDeg || '')}`
        : `贴票：${sTerm.name} ${sTerm.longitude}°`;
      const seedBadge = m.isSeed ? ' <span style="font-size:0.7rem;color:var(--ink-muted);font-weight:400;">（示例信笺）</span>' : '';
      return `
        <div class="mail-item">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
            <strong style="font-family: var(--font-serif); font-size: 1rem;">${stampTitle}${seedBadge}</strong>
            <div style="display: flex; align-items: center; gap: 0.45rem;">
              <span style="font-size: 0.74rem; color: var(--cinnabar); background: rgba(184,59,42,0.08); padding: 0.14rem 0.5rem; border-radius: 999px;">
                约定节气：${tTerm.name}
              </span>
              <button class="btn" data-del-mail="${escapeHtmlText(m.id)}" style="padding: 0.12rem 0.45rem; font-size: 0.72rem;">删除</button>
            </div>
          </div>
          <div style="font-size: 0.84rem; color: var(--ink-soft); white-space: pre-wrap;">致 ${escapeHtmlText(m.to)}：${escapeHtmlText(m.message)}</div>
          <div style="display: flex; justify-content: space-between; font-size: 0.74rem; color: var(--ink-muted); margin-top: 0.3rem;">
            <span>邮戳：${escapeHtmlText(m.city)} · ${escapeHtmlText(m.dateStr)}</span>
            <span>寄件人：${escapeHtmlText(m.from)}</span>
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-del-mail]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.delMail;
        state.mails = state.mails.filter(x => String(x.id) !== id);
        saveMails();
        renderMailbox();
        showToast('已从本地信箱移除该信笺');
      });
    });
  }

  // ---------- 初始化与事件绑定 ----------
  function populateSelects() {
    const termOptions = TERMS.map(t => `<option value="${t.id}">${t.code} ${t.name}（${t.longitude}°）</option>`).join('');
    document.getElementById('studioTermSelect').innerHTML = termOptions;
    document.getElementById('pmTermSelect').innerHTML = termOptions;
    document.getElementById('mailStampSelect').innerHTML = termOptions;
    document.getElementById('mailTargetTerm').innerHTML = termOptions;

    document.getElementById('pmTermSelect').value = state.postmark.termId;
    document.getElementById('mailStampSelect').value = LIVE.current.id;
    document.getElementById('mailTargetTerm').value = LIVE.next.id;

    document.getElementById('pmCityPreset').innerHTML = CITIES.map((c, idx) =>
      `<option value="${idx}">${c.name}（${c.lat} ${c.lon}）</option>`
    ).join('');
  }

  function initEvents() {
    // 顶部导航
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
    document.getElementById('brandHomeBtn').addEventListener('click', () => switchView('album'));

    // 声景开关
    document.getElementById('soundToggleBtn').addEventListener('click', toggleSound);
    document.getElementById('studioSoundBtn').addEventListener('click', toggleSound);

    // 集邮册模式与筛选
    document.querySelectorAll('[data-album-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.albumMode = btn.dataset.albumMode;
        document.querySelectorAll('[data-album-mode]').forEach(b => b.classList.toggle('active', b === btn));
        document.getElementById('wheelModeWrap').style.display = state.albumMode === 'wheel' ? 'grid' : 'none';
        document.getElementById('matrixModeWrap').style.display = state.albumMode === 'matrix' ? 'block' : 'none';
      });
    });

    document.querySelectorAll('[data-season]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.seasonFilter = btn.dataset.season;
        document.querySelectorAll('[data-season]').forEach(b => b.classList.toggle('active', b === btn));
        renderSolarWheel();
        renderAlbumGrid();
      });
    });

    // 方寸苏醒快捷跳转
    document.querySelectorAll('#studioQuickStrip [data-jump-term]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.studioFlipped = false;
        selectTerm(btn.dataset.jumpTerm);
      });
    });
    document.getElementById('studioTermSelect').addEventListener('change', e => {
      state.studioFlipped = false;
      selectTerm(e.target.value);
    });

    document.getElementById('flipStampBtn').addEventListener('click', () => {
      state.studioFlipped = !state.studioFlipped;
      document.getElementById('stampFlipCard').classList.toggle('is-flipped', state.studioFlipped);
    });

    document.getElementById('gnomonSlider').addEventListener('input', e => {
      state.gnomonAngle = Number(e.target.value);
      const ratio = (1 / Math.tan((state.gnomonAngle * Math.PI) / 180)).toFixed(2);
      document.getElementById('gnomonReadout').textContent = `太阳高度角 ${state.gnomonAngle}° · 影长比 ${ratio}`;
    });

    document.getElementById('toggleFarmingOverlayBtn').addEventListener('click', e => {
      state.showFarmingOverlay = !state.showFarmingOverlay;
      e.target.textContent = state.showFarmingOverlay ? '隐藏数据层' : '显示数据层';
    });

    document.getElementById('studioToPostmarkBtn').addEventListener('click', () => {
      state.postmark.termId = state.selectedTermId;
      document.getElementById('pmTermSelect').value = state.selectedTermId;
      switchView('postmark');
    });

    document.getElementById('studioToMailBtn').addEventListener('click', () => {
      document.getElementById('mailStampSelect').value = state.selectedTermId;
      switchView('slowmail');
    });

    // 气象邮戳表单事件
    document.getElementById('pmCityPreset').addEventListener('change', e => {
      const c = CITIES[Number(e.target.value)];
      if (!c) return;
      state.postmark.city = c.name;
      state.postmark.coords = `${c.lat} ${c.lon}`;
      state.postmark.temp = c.defaultTemp;
      state.postmark.weather = c.defaultWeather;
      document.getElementById('pmCityName').value = c.name;
      document.getElementById('pmCoords').value = state.postmark.coords;
      document.getElementById('pmTemp').value = c.defaultTemp;
      document.getElementById('pmTempVal').textContent = c.defaultTemp;
      document.getElementById('pmWeather').value = c.defaultWeather;
      renderPostmark();
    });

    ['pmCityName', 'pmCoords', 'pmTermSelect', 'pmWeather', 'pmShape', 'pmColor'].forEach(id => {
      document.getElementById(id).addEventListener('input', () => {
        state.postmark.city = document.getElementById('pmCityName').value.trim() || '北京';
        state.postmark.coords = document.getElementById('pmCoords').value.trim();
        state.postmark.termId = document.getElementById('pmTermSelect').value;
        state.postmark.weather = document.getElementById('pmWeather').value;
        state.postmark.shape = document.getElementById('pmShape').value;
        state.postmark.color = document.getElementById('pmColor').value;
        renderPostmark();
      });
    });

    document.getElementById('pmTemp').addEventListener('input', e => {
      state.postmark.temp = Number(e.target.value);
      document.getElementById('pmTempVal').textContent = state.postmark.temp;
      renderPostmark();
    });

    document.getElementById('stampActionBtn').addEventListener('click', () => {
      state.postmark.seed = Date.now();
      renderPostmark();
      const pad = document.getElementById('postmarkPaperPad');
      pad.classList.add('stamping');
      SoundEngine.playStampThud();
      setTimeout(() => pad.classList.remove('stamping'), 180);
      showToast('已落印铸造实时气象邮戳');
    });

    document.getElementById('downloadPostmarkBtn').addEventListener('click', () => {
      const link = document.createElement('a');
      link.download = `方寸时令邮戳_${state.postmark.city}_${getTerm(state.postmark.termId).name}.png`;
      link.href = document.getElementById('postmarkCanvas').toDataURL('image/png');
      link.click();
      showToast('高清 PNG 邮戳已导出');
    });

    document.getElementById('usePostmarkForMailBtn').addEventListener('click', () => {
      document.getElementById('mailStampSelect').value = state.postmark.termId;
      switchView('slowmail');
    });

    // 节气慢递事件
    document.getElementById('mailStampSelect').addEventListener('change', () => {
      state.customMailStamp = null;
      renderPostcardPreview();
    });
    ['mailTargetTerm', 'mailTo', 'mailFrom', 'mailMessage'].forEach(id => {
      document.getElementById(id).addEventListener('input', renderPostcardPreview);
    });

    document.getElementById('jumpToPostmarkFromMailBtn').addEventListener('click', () => switchView('postmark'));
    document.getElementById('jumpToDiyFromMailBtn').addEventListener('click', () => switchView('diy'));
    document.getElementById('exportEmlBtn').addEventListener('click', exportRealEmailEml);
    document.getElementById('clearCustomMailStampBtn').addEventListener('click', () => {
      state.customMailStamp = null;
      renderPostcardPreview();
    });

    document.getElementById('sendSlowMailBtn').addEventListener('click', () => {
      const isCustom = Boolean(state.customMailStamp);
      const stampId = isCustom ? null : document.getElementById('mailStampSelect').value;
      const targetTermId = document.getElementById('mailTargetTerm').value;
      const to = document.getElementById('mailTo').value.trim() || '未来的自己';
      const from = document.getElementById('mailFrom').value.trim() || '方寸旅人';
      const message = document.getElementById('mailMessage').value.trim();
      if (!message) {
        showToast('请先写下慢递寄语');
        return;
      }
      state.mails.unshift({
        id: String(Date.now()),
        stampId,
        customTitle: isCustom ? state.customMailStamp.title : '',
        customDeg: isCustom ? state.customMailStamp.deg : '',
        targetTermId,
        to,
        from,
        message,
        city: state.postmark.city,
        dateStr: formatDateDot(LIVE.now)
      });
      saveMails();
      if (!isCustom && stampId) {
        state.collectedIds.add(stampId);
        saveCollected();
        renderAlbumGrid();
      }
      renderMailbox();
      SoundEngine.playStampThud();
      const label = isCustom ? `自创邮票「${state.customMailStamp.title}」` : `「${getTerm(stampId).name}」数字邮票`;
      showToast(`慢递已封存！已贴附${label}`);
    });

    // NFC 模拟弹窗（支持 Esc 关闭与焦点归还）
    const nfcOverlay = document.getElementById('nfcOverlay');
    const openNfcBtn = document.getElementById('openNfcDemoBtn');
    const closeNfcModal = () => {
      nfcOverlay.classList.remove('open');
      openNfcBtn.focus();
    };
    openNfcBtn.addEventListener('click', () => {
      nfcOverlay.classList.add('open');
      const firstChoice = nfcOverlay.querySelector('[data-nfc-term]');
      if (firstChoice) firstChoice.focus();
    });
    document.getElementById('closeNfcBtn').addEventListener('click', closeNfcModal);
    nfcOverlay.addEventListener('click', e => {
      if (e.target === nfcOverlay) closeNfcModal();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && nfcOverlay.classList.contains('open')) {
        closeNfcModal();
      }
    });
    document.querySelectorAll('[data-nfc-term]').forEach(btn => {
      btn.addEventListener('click', () => {
        const termId = btn.dataset.nfcTerm;
        nfcOverlay.classList.remove('open');
        state.collectedIds.add(termId);
        saveCollected();
        selectTerm(termId);
        state.studioFlipped = false;
        switchView('studio');
        SoundEngine.playStampThud();
        showToast(`模拟 NFC 感应成功！已唤醒「${getTerm(termId).name}」交互邮票`);
      });
    });

    // 切回前台时重算当前节气（处理跨日/交节边界）
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        LIVE = getLiveSolarTerm();
        const badge = document.getElementById('liveTermBadge');
        if (badge) {
          badge.title = LIVE.isExact ? `精确交节时刻（${LIVE.source}）` : LIVE.source;
          badge.innerHTML = `<span class="pill-dot"></span><span>当前节气：${LIVE.current.name} ${LIVE.current.longitude}°${LIVE.isExact ? '' : '（估算）'}</span>`;
        }
      }
    });

    window.addEventListener('resize', () => {
      if (state.activeView === 'album') renderClimateViz();
      if (state.activeView === 'studio') startStampCanvasLoop();
    });
  }

  // ---------- 启动 ----------
  function boot() {
    const liveBadge = document.getElementById('liveTermBadge');
    liveBadge.title = LIVE.isExact ? `精确交节时刻（${LIVE.source}）` : LIVE.source;
    liveBadge.innerHTML =
      `<span class="pill-dot"></span><span>当前节气：${LIVE.current.name} ${LIVE.current.longitude}°${LIVE.isExact ? '' : '（估算）'}</span>`;
    updateCollectionBadge();
    populateSelects();
    initArtParticles();
    initEvents();
    bindClimateVizClick();
    bindStampCanvasInteractions();

    renderSolarWheel();
    renderWheelPreview();
    renderAlbumGrid();
    renderClimateViz();
    renderPostmark();
    renderPostcardPreview();
    renderMailbox();

    // 支持 URL 深链唤醒：?stamp=<id>（方寸苏醒）、?mail=<id>（带邮票与开场白写慢递）、?diy=<id>（以此票为底去工坊）
    const urlParams = new URLSearchParams(window.location.search);
    const nfcStamp = urlParams.get('stamp');
    const mailStamp = urlParams.get('mail');
    const diyStamp = urlParams.get('diy');

    if (nfcStamp && TERMS.some(t => t.id === nfcStamp)) {
      state.collectedIds.add(nfcStamp);
      saveCollected();
      selectTerm(nfcStamp);
      switchView('studio');
      showToast(`URL 锚点唤醒成功：${getTerm(nfcStamp).name}`);
    } else if (mailStamp && TERMS.some(t => t.id === mailStamp)) {
      const mt = getTerm(mailStamp);
      const nextIdx = (TERMS.findIndex(x => x.id === mailStamp) + 1) % TERMS.length;
      state.customMailStamp = null;
      document.getElementById('mailStampSelect').value = mailStamp;
      document.getElementById('mailTargetTerm').value = TERMS[nextIdx].id;
      const cul = window.STAMP_CULTURE && window.STAMP_CULTURE[mailStamp];
      if (cul && cul.letterPrompt && cul.letterPrompt.opening) {
        document.getElementById('mailMessage').value = cul.letterPrompt.opening;
      }
      renderPostcardPreview();
      switchView('slowmail');
      showToast(`已贴附「${mt.name}」邮票并填入寄语灵感`);
    } else if (diyStamp && TERMS.some(t => t.id === diyStamp)) {
      switchView('diy');
      setTimeout(() => {
        if (window.DIY_STUDIO && window.DIY_STUDIO.loadBaseTerm) {
          window.DIY_STUDIO.loadBaseTerm(diyStamp);
        }
      }, 60);
    }
  }

  window.FCSL_APP = {
    toast: showToast,
    applyCustomStampToMail(rec) {
      state.customMailStamp = rec;
      switchView('slowmail');
      SoundEngine.playStampThud();
      showToast(`已将自创邮票「${rec.title}」贴附到慢递明信片`);
    }
  };

  boot();
})();
