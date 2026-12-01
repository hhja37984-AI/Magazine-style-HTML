(() => {
  const blocksEl = document.getElementById('blocks');
  const previewEl = document.getElementById('preview');
  const outputEl = document.getElementById('output');
  const statusEl = document.getElementById('status');
  const countLabel = document.getElementById('countLabel');

  const paletteBar = document.getElementById('paletteBar');
  const widthNumber = document.getElementById('widthNumber');
  const alignmentInputs = document.querySelectorAll('input[name="outputAlignment"]');
  const toggleDoubleQuote = document.getElementById('toggleDoubleQuote');
  const toggleSingleQuote = document.getElementById('toggleSingleQuote');
  const toggleBlockQuote = document.getElementById('toggleBlockQuote');
  const toggleUnorderedList = document.getElementById('toggleUnorderedList');
  const toggleOrderedList = document.getElementById('toggleOrderedList');
  const doubleQuoteStyleSelect = document.getElementById('doubleQuoteStyleSelect');
  const singleQuoteStyleSelect = document.getElementById('singleQuoteStyleSelect');

  const titleFontSelect = document.getElementById('titleFontSelect');
  const bodyFontSelect = document.getElementById('bodyFontSelect');
  const titleFontCustom = document.getElementById('titleFontCustom');
  const bodyFontCustom = document.getElementById('bodyFontCustom');
  const titleFontCustomRow = document.getElementById('titleFontCustomRow');
  const bodyFontCustomRow = document.getElementById('bodyFontCustomRow');

  const toggleDropCap = document.getElementById('toggleDropCap');
  const toggleMiddleDropCap = document.getElementById('toggleMiddleDropCap');
  const bodyFontSizeNumber = document.getElementById('bodyFontSizeNumber');
  const bodyLineHeightNumber = document.getElementById('bodyLineHeightNumber');

  const paletteName = document.getElementById('paletteName');
  const savedPaletteSelect = document.getElementById('savedPaletteSelect');

  const STORAGE_PALETTES = 'magazine_html_builder_palettes_v1';
  const STORAGE_WIDTH = 'magazine_html_builder_width_px_v1';
  const STORAGE_ALIGNMENT = 'magazine_html_builder_alignment_v1';
  const STORAGE_RENDER_OPTIONS = 'magazine_html_builder_render_options_v1';
  const STORAGE_FONT_OPTIONS = 'magazine_html_builder_font_options_v1';
  const STORAGE_TYPOGRAPHY_OPTIONS = 'magazine_html_builder_typography_options_v1';

  const palettes = {
    classic: {
      name: '기본',
      sectionBg: '#8A817C', sectionText: '#CAD2C5',
      paperBg: '#BCB8B1', bodyText: '#463F3A',
      detailsBg: '#8A817C', detailsText: '#CAD2C5',
      boxBg: '#CAD2C5', boxText: '#463F3A'
    },
    navyTaupe: {
      name: 'Palette 1',
      sectionBg: '#355070', sectionText: '#E4CCBF',
      paperBg: '#9B8A81', bodyText: '#253A54',
      detailsBg: '#355070', detailsText: '#E4CCBF',
      boxBg: '#E4CCBF', boxText: '#253A54'
    },
    greenSlate: {
      name: 'Palette 2',
      sectionBg: '#52796F', sectionText: '#CAD2C5',
      paperBg: '#2F3E46', bodyText: '#CAD2C5',
      detailsBg: '#52796F', detailsText: '#CAD2C5',
      boxBg: '#52796F', boxText: '#CAD2C5'
    }
  };

  let currentPalette = clonePalette(palettes.classic);
  let currentPresetKey = 'classic';
  let outputWidth = 720;
  let outputAlignment = 'center';
  const FONT_PRESETS = {
    default: '',
    notoSerif: "'Noto Serif KR', 'Nanum Myeongjo', serif",
    nanumMyeongjo: "'Nanum Myeongjo', 'Noto Serif KR', serif",
    notoSans: "'Noto Sans KR', 'Nanum Gothic', sans-serif",
    nanumGothic: "'Nanum Gothic', 'Noto Sans KR', sans-serif",
    mono: "'Courier New', Courier, monospace"
  };

  let fontOptions = {
    titlePreset: 'default',
    bodyPreset: 'default',
    titleCustom: '',
    bodyCustom: ''
  };

  let typographyOptions = {
    dropCap: false,
    middleDropCap: false,
    bodyFontSize: 16,
    bodyLineHeight: 1.85
  };

  let renderOptions = {
    doubleQuote: true,
    singleQuote: true,
    blockQuote: true,
    unorderedList: true,
    orderedList: true,
    doubleQuoteStyle: 'flat',
    singleQuoteStyle: 'flat'
  };

  const state = [];
  let nextId = 1;

  const defaults = {
    section: { label: 'SECTION', text: '', collapsible: false },
    body: { label: '', text: '' }
  };

  const names = {
    section: '대분류',
    body: '본문'
  };

  const BODY_PRESET = `/중 중분류 제목

/소 소제목

/접 접기 제목

//접

/박
【】

//박`;


  function clampNumber(value, min, max, fallback) {
    const num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, num));
  }

  function saveTypographyOptions() {
    try {
      localStorage.setItem(STORAGE_TYPOGRAPHY_OPTIONS, JSON.stringify(typographyOptions));
    } catch {}
  }

  function syncTypographyControls() {
    toggleDropCap.checked = !!typographyOptions.dropCap;
    toggleMiddleDropCap.checked = !!typographyOptions.middleDropCap;
    bodyFontSizeNumber.value = typographyOptions.bodyFontSize;
    bodyLineHeightNumber.value = typographyOptions.bodyLineHeight;
  }

  function bodyFontSizeCss() {
    return `${typographyOptions.bodyFontSize}px`;
  }

  function bodyLineHeightCss() {
    return String(typographyOptions.bodyLineHeight);
  }

  function extractDropCapParts(html) {
    const container = document.createElement('div');
    container.innerHTML = String(html || '');
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) nodes.push(node);
    const text = nodes.map(n => n.data).join('');
    const start = text.search(/\S/u);
    if (start < 0) return { first: '', remainderHtml: container.innerHTML };
    let position = 0;
    const firstNode = nodes.find(n => {
      const found = position + n.data.length > start;
      if (!found) position += n.data.length;
      return found;
    });
    // An inline-code opening consumes this paragraph's opportunity without
    // removing a character from the code or moving the drop cap later.
    for (let element = firstNode.parentElement; element && element !== container; element = element.parentElement) {
      if (element.style.fontFamily === 'monospace') return { first: '', remainderHtml: container.innerHTML };
    }
    const tail = text.slice(start);
    const chars = typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(tail), x => x.segment)
      : Array.from(tail);
    const pairs = { '"': '"', "'": "'", '“': '”', '‘': '’' };
    const opening = chars[0];
    const paired = pairs[opening] && chars[1] && /\S/u.test(chars[1]) && tail.indexOf(pairs[opening], opening.length + chars[1].length) >= 0;
    const first = paired ? opening + chars[1] : opening;
    const end = start + first.length;
    position = 0;
    for (const n of nodes) {
      const length = n.data.length;
      const from = Math.max(0, start - position), to = Math.min(length, end - position);
      if (to > from) n.data = n.data.slice(0, from) + n.data.slice(to);
      position += length;
    }
    return { first, remainderHtml: container.innerHTML };
  }

  function makeDropCapMeasureRoot(width) {
    const measure = document.createElement('div');

    measure.style.position = 'absolute';
    measure.style.visibility = 'hidden';
    measure.style.pointerEvents = 'none';
    measure.style.left = '-100000px';
    measure.style.top = '0';
    measure.style.width = `${Math.max(1, width)}px`;
    measure.style.margin = '0';
    measure.style.padding = '0';
    measure.style.border = '0';
    measure.style.fontSize = `${typographyOptions.bodyFontSize}px`;
    measure.style.lineHeight = String(typographyOptions.bodyLineHeight);
    measure.style.fontFamily = dropCapFontFamily();
    measure.style.fontWeight = 'normal';
    measure.style.fontStyle = 'normal';
    measure.style.letterSpacing = 'normal';
    measure.style.wordSpacing = 'normal';
    measure.style.whiteSpace = 'normal';
    measure.style.wordBreak = 'normal';
    measure.style.textAlign = 'left';

    document.body.appendChild(measure);
    return measure;
  }

  function dropCapFontFamily() {
    return getFontFamily('body') || getComputedStyle(document.body).fontFamily;
  }

  function measureDropCapGlyph(first) {
    const fontSize = typographyOptions.bodyFontSize;
    const lineHeight = fontSize * typographyOptions.bodyLineHeight;
    const family = dropCapFontFamily();
    const context = document.createElement('canvas').getContext('2d');
    if (!context) return { size: fontSize * 2.8, offset: 0, height: lineHeight * 2 };
    const reference = /[\u3000-\u9fff\uac00-\ud7af]/u.test(first) ? '한' : 'H';
    context.font = `${fontSize}px ${family}`;
    const body = context.measureText(reference);
    context.font = `bold 100px ${family}`;
    const sample = context.measureText(first);
    const inkHeight = sample.actualBoundingBoxAscent + sample.actualBoundingBoxDescent;
    const bodyInk = body.actualBoundingBoxAscent + body.actualBoundingBoxDescent;
    // Ink top aligns with line 1; ink bottom with line 2's reference glyph.
    const size = Math.round(Math.min(fontSize * 5, (lineHeight + bodyInk) / Math.max(0.1, inkHeight / 100)) * 100) / 100;
    context.font = `bold ${size}px ${family}`;
    const cap = context.measureText(first);
    const measure = makeDropCapMeasureRoot(500);
    const baselineAt = (text, px, height, bold) => {
      measure.style.fontSize = `${px}px`;
      measure.style.lineHeight = `${height}px`;
      measure.style.fontWeight = bold ? 'bold' : 'normal';
      measure.textContent = text;
      const marker = document.createElement('span');
      marker.style.cssText = 'display:inline-block;width:0;height:0;padding:0;margin:0;vertical-align:baseline;';
      measure.appendChild(marker);
      return marker.getBoundingClientRect().top - measure.getBoundingClientRect().top;
    };
    const bodyBaseline = baselineAt(reference, fontSize, lineHeight, false);
    const capBaseline = baselineAt(first, size, size, true);
    const offset = bodyBaseline - body.actualBoundingBoxAscent - capBaseline + cap.actualBoundingBoxAscent;
    measure.remove();
    return {
      size, offset,
      height: lineHeight * 2
    };
  }

  function applyDropCapToHtml(html) {
    if (!typographyOptions.dropCap) return html;

    const parts = extractDropCapParts(html);
    if (!parts.first) return html;
    const glyph = measureDropCapGlyph(parts.first);
    const gap = Math.max(6, typographyOptions.bodyFontSize * 0.42);
    const family = escapeHtml(dropCapFontFamily());

    // A float lets the browser reflow the entire remainder at any viewport width.
    // This inline-block establishes a formatting context so even a one-letter
    // paragraph contains its float and does not indent the following paragraph.
    // A tiny height tolerance prevents rounding from excluding the third line.
    return `<span style="display: inline-block; width: 100%; vertical-align: top; font-family: ${family};">` +
      `<span style="float: left; height: ${(glyph.height - 0.5).toFixed(2)}px; margin: 0 ${gap.toFixed(2)}px 0 0; line-height: 0;">` +
        `<span style="display: inline-block; font-size: ${glyph.size}px; font-weight: bold; line-height: 1; margin-top: ${glyph.offset.toFixed(2)}px;">${escapeHtml(parts.first)}</span>` +
      `</span>${parts.remainderHtml}</span>`;
  }

  function sanitizeFontFamily(value) {
    return String(value || '')
      .replace(/[;{}<>]/g, '')
      .trim();
  }

  function getFontFamily(kind) {
    const isTitle = kind === 'title';
    const preset = isTitle ? fontOptions.titlePreset : fontOptions.bodyPreset;
    const custom = isTitle ? fontOptions.titleCustom : fontOptions.bodyCustom;

    if (preset === 'custom') return sanitizeFontFamily(custom);
    return FONT_PRESETS[preset] || '';
  }

  function fontStyle(kind) {
    const family = getFontFamily(kind);
    return family ? ` font-family: ${family};` : '';
  }

  function saveFontOptions() {
    try {
      localStorage.setItem(STORAGE_FONT_OPTIONS, JSON.stringify(fontOptions));
    } catch {}
  }

  function syncFontControls() {
    titleFontSelect.value = fontOptions.titlePreset || 'default';
    bodyFontSelect.value = fontOptions.bodyPreset || 'default';
    titleFontCustom.value = fontOptions.titleCustom || '';
    bodyFontCustom.value = fontOptions.bodyCustom || '';
    titleFontCustomRow.classList.toggle('active', titleFontSelect.value === 'custom');
    bodyFontCustomRow.classList.toggle('active', bodyFontSelect.value === 'custom');
  }

  function clonePalette(p) {
    const copy = JSON.parse(JSON.stringify(p));
    const defaults = { flat: 0.52, marker: 0.40, paper: 0.58 };
    const saved = copy.quoteBackgroundOpacity;
    copy.quoteBackgroundOpacity = {};
    for (const kind of ['double', 'single']) {
      copy.quoteBackgroundOpacity[kind] = {};
      for (const [style, fallback] of Object.entries(defaults)) {
        const value = saved?.[kind]?.[style];
        copy.quoteBackgroundOpacity[kind][style] = typeof value === 'number' && Number.isFinite(value)
          ? Math.max(0, Math.min(1, value)) : fallback;
      }
    }
    return copy;
  }

  function quoteStyleName(kind) {
    const style = kind === 'double' ? renderOptions.doubleQuoteStyle : renderOptions.singleQuoteStyle;
    return ['flat', 'marker', 'paper'].includes(style) ? style : 'flat';
  }

  function syncQuoteTransparencyControls() {
    document.querySelectorAll('[data-quote-transparency]').forEach(input => {
      const kind = input.dataset.quoteTransparency;
      input.value = currentPalette.quoteBackgroundOpacity[kind][quoteStyleName(kind)];
    });
    const labels = { flat: '플랫 스트립', marker: '형광펜 스트립', paper: '종이 조각' };
    for (const kind of ['double', 'single']) {
      document.getElementById(`${kind}QuoteTransparencyStyle`).textContent = labels[quoteStyleName(kind)];
    }
  }

  function normalizeHex(value, fallback = '#000000') {
    const raw = String(value || '').trim();
    const withHash = raw.startsWith('#') ? raw : '#' + raw;
    return /^#[0-9a-fA-F]{6}$/.test(withHash) ? withHash.toUpperCase() : fallback.toUpperCase();
  }

  function hexToRgba(hex, alpha) {
    const safe = normalizeHex(hex, '#000000');
    const r = parseInt(safe.slice(1, 3), 16);
    const g = parseInt(safe.slice(3, 5), 16);
    const b = parseInt(safe.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function syncColorControls() {
    syncQuoteTransparencyControls();
    document.querySelectorAll('[data-color-picker]').forEach(input => {
      const key = input.dataset.colorPicker;
      input.value = normalizeHex(currentPalette[key], '#000000');
    });

    document.querySelectorAll('[data-color-text]').forEach(input => {
      const key = input.dataset.colorText;
      input.value = normalizeHex(currentPalette[key], '#000000');
    });
  }

  function applyPalette(palette, presetKey = null) {
    currentPalette = clonePalette(palette);
    currentPresetKey = presetKey;
    syncColorControls();
    renderPalettes();
    renderAll();
  }

  function paletteFromArray(value, base) {
    const colors = JSON.parse(value);
    if (!Array.isArray(colors) || !colors.length) throw new Error('색상 배열을 입력해주세요. 예: ["#606c38", "#283618"]');
    const selected = colors.slice(0, 8);
    if (selected.some(color => typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color.trim()))) {
      throw new Error('각 색상은 "#606c38"처럼 #과 6자리 색상 코드로 입력해주세요.');
    }
    const keys = ['sectionBg', 'sectionText', 'paperBg', 'bodyText', 'detailsBg', 'detailsText', 'boxBg', 'boxText'];
    const next = clonePalette(base);
    for (let i = 0; i < 4; i++) {
      if (selected[i] !== undefined) next[keys[i]] = selected[i].trim().toUpperCase();
    }
    const fallbackKeys = ['sectionBg', 'sectionText', 'sectionText', 'bodyText'];
    for (let i = 4; i < 8; i++) {
      next[keys[i]] = selected[i] === undefined ? next[fallbackKeys[i - 4]] : selected[i].trim().toUpperCase();
    }
    return next;
  }

  function updateCustomColor(key, value) {
    currentPalette[key] = normalizeHex(value, currentPalette[key]);
    currentPresetKey = null;
    syncColorControls();
    renderPalettes();
    renderAll();
  }

  function readSavedPalettes() {
    try {
      const raw = localStorage.getItem(STORAGE_PALETTES);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function writeSavedPalettes(data) {
    localStorage.setItem(STORAGE_PALETTES, JSON.stringify(data));
  }

  function refreshSavedPaletteSelect() {
    const saved = readSavedPalettes();
    const names = Object.keys(saved).sort((a, b) => a.localeCompare(b, 'ko'));
    savedPaletteSelect.innerHTML = '';

    if (!names.length) {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = '저장된 팔레트 없음';
      savedPaletteSelect.append(option);
      return;
    }

    names.forEach(name => {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      savedPaletteSelect.append(option);
    });
  }

  function renderPalettes() {
    paletteBar.innerHTML = '';

    Object.entries(palettes).forEach(([key, palette]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palette-btn' + (key === currentPresetKey ? ' active' : '');

      const swatches = [
        palette.sectionBg, palette.sectionText, palette.paperBg, palette.bodyText,
        palette.detailsBg, palette.detailsText, palette.boxBg, palette.boxText
      ];

      btn.innerHTML = `
        <span class="palette-btn-name">${escapeHtml(palette.name)}</span>
        <div class="palette-swatches">
          ${swatches.map(c => `<span style="background:${c};"></span>`).join('')}
        </div>
      `;

      btn.addEventListener('click', () => {
        applyPalette(palette, key);
        statusEl.textContent = `${palette.name} 팔레트를 적용했습니다.`;
      });

      paletteBar.append(btn);
    });
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function displayText(value, fallback) {
    const clean = String(value || '').trim();
    return clean ? escapeHtml(clean) : fallback;
  }

  function getQuoteSpanStyle(kind) {
    const styleName = quoteStyleName(kind);
    const alpha = currentPalette.quoteBackgroundOpacity[kind][styleName];

    const textColor = currentPalette.bodyText;
    const fillStrong = hexToRgba(currentPalette.sectionText, alpha);
    const fillSoft = hexToRgba(currentPalette.sectionText, alpha);
    const paperFill = hexToRgba(currentPalette.sectionText, alpha);
    const paperShadow = hexToRgba('#FFFFFF', Number((0.24 * alpha / 0.58).toFixed(4)));

    const base = [
      'display: inline',
      '-webkit-box-decoration-break: clone',
      'box-decoration-break: clone',
      'color: ' + textColor
    ];

    if (styleName === 'marker') {
      return base.concat([
        'background: linear-gradient(to bottom, transparent 0, transparent 18%, ' + fillSoft + ' 18%, ' + fillSoft + ' 88%, transparent 88%, transparent 100%)',
        'padding: 0.08em 0.18em 0.12em',
        'border-radius: 0'
      ]).join('; ');
    }

    if (styleName === 'paper') {
      return base.concat([
        'background: ' + paperFill,
        'padding: 0.10em 0.42em 0.14em',
        'border-radius: 0.34em',
        'box-shadow: inset 0 -0.08em 0 ' + paperShadow
      ]).join('; ');
    }

    return base.concat([
      'background: ' + fillStrong,
      'padding: 0.10em 0.40em 0.14em',
      'border-radius: 0.18em'
    ]).join('; ');
  }

  function renderQuoteSpans(html) {
    let result = html;
    const quoteTokens = [];

    function protect(pattern, kind) {
      result = result.replace(pattern, (...args) => {
        const groups = args.slice(1, -2);
        const prefix = groups[0] || '';
        const open = groups[1] || '';
        const content = groups[2] || '';
        const close = groups[3] || '';

        const token = `%%QUOTE_${quoteTokens.length}%%`;
        const spanStyle = getQuoteSpanStyle(kind);

        quoteTokens.push(
          `<span style="${spanStyle}">${open}${content}${close}</span>`
        );

        return prefix + token;
      });
    }

    // escapeHtml() 이후의 문자열을 대상으로 하므로 곧은 따옴표는 HTML entity로 파싱합니다.
    //
    // 허용:
    //   "..."   “...”   “..."   "...”
    //   '...'   ‘...’   ‘...'   '...’
    //
    // 불허:
    //   “...“   ”...”   ‘...‘   ’...’
    //
    // 작은따옴표는 단어 내부 apostrophe(예: Creusa’s, don't)를 인용 시작/끝으로 잡지 않습니다.
    if (renderOptions.doubleQuote) {
      protect(
        /(^|[^\p{L}\p{N}])(&quot;|“)([\s\S]*?)(&quot;|”)(?=$|[^\p{L}\p{N}])/gu,
        'double'
      );
    }

    if (renderOptions.singleQuote) {
      protect(
        /(^|[^\p{L}\p{N}])(&#039;|‘)([\s\S]*?)(&#039;|’)(?=$|[^\p{L}\p{N}])/gu,
        'single'
      );
    }

    quoteTokens.forEach((quoteHtml, index) => {
      result = result.replaceAll(`%%QUOTE_${index}%%`, quoteHtml);
    });

    return result;
  }

  function renderInlineMarkdown(text) {
    const source = String(text || '');
    const codeTokens = [];

    let escaped = escapeHtml(source).replace(/`([^`\n]+)`/g, (_, code) => {
      const token = `%%INLINE_CODE_${codeTokens.length}%%`;
      codeTokens.push(
        `<span style="display: inline-block; padding: 1px 5px; background: ${hexToRgba(currentPalette.bodyText, 0.10)}; border: 1px solid ${hexToRgba(currentPalette.bodyText, 0.18)}; border-radius: 4px; color: inherit; font-family: monospace; font-size: 0.94em;">${code}</span>`
      );
      return token;
    });

    const linkTokens = [];
    escaped = escaped.replace(/&amp;&amp;([^\n]+?)&amp;&amp;([^\s]+)&amp;/g, (whole, label, encodedUrl) => {
      const decoder = document.createElement('textarea');
      decoder.innerHTML = encodedUrl;
      const url = decoder.value.trim();
      if (!/^(https?:\/\/|mailto:)/i.test(url) || /[\u0000-\u0020]/.test(url)) return whole;
      const token = `%%LINK_${linkTokens.length}%%`;
      linkTokens.push(`<a href="${escapeHtml(url)}" style="color: inherit; text-decoration: underline;">${label}</a>`);
      return token;
    });

    escaped = escaped.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    escaped = escaped.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    escaped = renderQuoteSpans(escaped);
    escaped = escaped.replaceAll('\n', '<br>');

    linkTokens.forEach((html, index) => {
      escaped = escaped.replace(`%%LINK_${index}%%`, html);
    });
    codeTokens.forEach((html, index) => {
      escaped = escaped.replace(`%%INLINE_CODE_${index}%%`, html);
    });

    return escaped;
  }

  function renderCodeText(text) {
    const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');

    return lines.map(line => {
      const escaped = escapeHtml(line);

      // 앞쪽 들여쓰기는 &nbsp;로 보존합니다.
      const leadingMatch = escaped.match(/^(\s*)/);
      const leading = leadingMatch ? leadingMatch[1] : '';
      const body = escaped.slice(leading.length);

      const indent = leading
        .replace(/\t/g, '    ')
        .replace(/ /g, '&nbsp;');

      // 본문 내부의 연속 공백은 모양을 어느 정도 보존하면서도
      // 일반 공백 지점에서는 브라우저가 줄바꿈할 수 있게 둡니다.
      const spacedBody = body.replace(/ {2,}/g, spaces => {
        return '&nbsp;'.repeat(Math.max(0, spaces.length - 1)) + ' ';
      });

      return indent + spacedBody;
    }).join('<br>');
  }

  function splitMarkdownTableRow(line) {
    const pipeToken = '%%ESCAPED_PIPE%%';
    let working = String(line || '')
      .trim()
      .replace(/\\\|/g, pipeToken);

    if (working.startsWith('|')) working = working.slice(1);
    if (working.endsWith('|')) working = working.slice(0, -1);

    return working
      .split('|')
      .map(cell => cell.trim().replaceAll(pipeToken, '|'));
  }

  function parseMarkdownTableSeparator(line) {
    const cells = splitMarkdownTableRow(line);
    if (!cells.length) return null;

    const compact = cells.map(cell => cell.replace(/\s+/g, ''));
    if (!compact.every(cell => /^:?-{3,}:?$/.test(cell))) return null;

    return compact.map(cell => {
      const left = cell.startsWith(':');
      const right = cell.endsWith(':');

      if (left && right) return 'center';
      if (right) return 'right';
      return 'left';
    });
  }

  function parseMarkdownTableAt(lines, startIndex) {
    if (startIndex + 1 >= lines.length) return null;

    const headerLine = lines[startIndex];
    const separatorLine = lines[startIndex + 1];

    if (!headerLine.includes('|')) return null;

    const alignments = parseMarkdownTableSeparator(separatorLine);
    if (!alignments) return null;

    const headers = splitMarkdownTableRow(headerLine);
    if (!headers.length) return null;

    const columnCount = Math.max(headers.length, alignments.length);
    const normalizedHeaders = Array.from({ length: columnCount }, (_, i) => headers[i] || '');
    const normalizedAlignments = Array.from(
      { length: columnCount },
      (_, i) => alignments[i] || 'left'
    );

    const rows = [];
    let index = startIndex + 2;

    while (index < lines.length) {
      const line = lines[index];
      if (!line.trim() || !line.includes('|')) break;

      const cells = splitMarkdownTableRow(line);

      rows.push(
        Array.from({ length: columnCount }, (_, i) => cells[i] || '')
      );

      index += 1;
    }

    return {
      nextIndex: index,
      block: {
        type: 'table',
        headers: normalizedHeaders.map(renderInlineMarkdown),
        alignments: normalizedAlignments,
        rows: rows.map(row => row.map(renderInlineMarkdown))
      }
    };
  }

  function renderMarkdownBlocks(text) {
    const normalized = String(text || '').replace(/\r\n?/g, '\n').trim();
    if (!normalized) return [];

    const blocks = [];
    const fencePattern = /```[^\n]*\n([\s\S]*?)```/g;
    let lastIndex = 0;
    let match;

    function pushTextChunk(chunk) {
      const lines = String(chunk || '').replace(/\r\n?/g, '\n').split('\n');
      let paragraphLines = [];

      function flushParagraph() {
        const paragraph = paragraphLines.join('\n').trim();
        paragraphLines = [];

        if (!paragraph) return;

        blocks.push({
          type: 'paragraph',
          html: renderInlineMarkdown(paragraph)
        });
      }

      function parseListAt(startIndex) {
        const first = lines[startIndex];

        if (renderOptions.unorderedList) {
          const firstUnordered = first.match(/^\s*[-+*]\s+(.+)$/);
          if (firstUnordered) {
            const items = [];
            let index = startIndex;
            while (index < lines.length) {
              const m = lines[index].match(/^\s*[-+*]\s+(.+)$/);
              if (!m) break;
              items.push(renderInlineMarkdown(m[1]));
              index += 1;
            }
            return { block: { type: 'ul', items }, nextIndex: index };
          }
        }

        if (renderOptions.orderedList) {
          const firstOrdered = first.match(/^\s*\d+[.)]\s+(.+)$/);
          if (firstOrdered) {
            const items = [];
            let index = startIndex;
            while (index < lines.length) {
              const m = lines[index].match(/^\s*\d+[.)]\s+(.+)$/);
              if (!m) break;
              items.push(renderInlineMarkdown(m[1]));
              index += 1;
            }
            return { block: { type: 'ol', items }, nextIndex: index };
          }
        }

        return null;
      }

      function parseBlockQuoteAt(startIndex) {
        if (!renderOptions.blockQuote) return null;

        const first = lines[startIndex].match(/^\s*>\s?(.*)$/);
        if (!first) return null;

        const quoteLines = [];
        let index = startIndex;

        while (index < lines.length) {
          const m = lines[index].match(/^\s*>\s?(.*)$/);
          if (!m) break;
          quoteLines.push(m[1]);
          index += 1;
        }

        return {
          block: { type: 'blockquote', text: quoteLines.join('\n') },
          nextIndex: index
        };
      }

      let index = 0;

      while (index < lines.length) {
        const table = parseMarkdownTableAt(lines, index);
        if (table) {
          flushParagraph();
          blocks.push(table.block);
          index = table.nextIndex;
          continue;
        }

        const list = parseListAt(index);
        if (list) {
          flushParagraph();
          blocks.push(list.block);
          index = list.nextIndex;
          continue;
        }

        const quote = parseBlockQuoteAt(index);
        if (quote) {
          flushParagraph();
          blocks.push(quote.block);
          index = quote.nextIndex;
          continue;
        }

        if (!lines[index].trim()) {
          flushParagraph();
          index += 1;
          continue;
        }

        paragraphLines.push(lines[index]);
        index += 1;
      }

      flushParagraph();
    }

    while ((match = fencePattern.exec(normalized)) !== null) {
      pushTextChunk(normalized.slice(lastIndex, match.index));
      blocks.push({
        type: 'code',
        html: renderCodeText(match[1].replace(/\n$/, ''))
      });
      lastIndex = fencePattern.lastIndex;
    }

    pushTextChunk(normalized.slice(lastIndex));
    return blocks;
  }

  function renderMarkdownTableHtml(block, theme = {}, indent = '', isLast = false) {
    const headerBg = theme.headerBg || hexToRgba(currentPalette.bodyText, 0.12);
    const headerText = theme.headerText || 'inherit';
    const borderColor = theme.borderColor || hexToRgba(currentPalette.bodyText, 0.22);
    const margin = isLast
      ? (theme.lastMargin || theme.margin || '0')
      : (theme.margin || '0 0 12px');

    const headerCells = block.headers.map((cell, index) => {
      const align = block.alignments[index] || 'left';

      return `${indent}      <th style="padding: 9px 10px; background: ${headerBg}; color: ${headerText}; border-bottom: 2px solid ${borderColor}; text-align: ${align}; vertical-align: top; font-weight: bold;">${cell || '&nbsp;'}</th>`;
    }).join('\n');

    const bodyRows = block.rows.map(row => {
      const cells = row.map((cell, index) => {
        const align = block.alignments[index] || 'left';

        return `${indent}      <td style="padding: 9px 10px; border-bottom: 1px solid ${borderColor}; text-align: ${align}; vertical-align: top;">${cell || '&nbsp;'}</td>`;
      }).join('\n');

      return `${indent}    <tr>\n${cells}\n${indent}    </tr>`;
    }).join('\n');

    return `${indent}<table style="border-collapse: collapse; width: 100%; margin: ${margin}; line-height: 1.55;">
${indent}  <thead>
${indent}    <tr>
${headerCells}
${indent}    </tr>
${indent}  </thead>
${indent}  <tbody>
${bodyRows}
${indent}  </tbody>
${indent}</table>`;
  }

  function renderMarkdownBlockHtml(
    text,
    paragraphStyle,
    paragraphLastStyle,
    codeStyle,
    indent = '',
    tableTheme = {},
    renderMeta = {}
  ) {
    const blocks = renderMarkdownBlocks(text);

    if (!blocks.length) return '';

    const dropCapState = renderMeta.dropCapState || { pending: !!renderMeta.dropCap };

    return blocks.map((block, index) => {
      const isLast = index === blocks.length - 1;
      if (block.type !== "paragraph") dropCapState.pending = false;

      if (block.type === 'code') {
        return `${indent}<div style="${codeStyle}">${block.html}</div>`;
      }

      if (block.type === 'table') {
        return renderMarkdownTableHtml(block, tableTheme, indent, isLast);
      }

      if (block.type === 'ul' || block.type === 'ol') {
        const tag = block.type;
        const margin = isLast ? '0' : '0 0 12px';
        const items = block.items
          .map(item => `${indent}  <li style="margin: 0 0 5px;">${item}</li>`)
          .join('\n');

        return `${indent}<${tag} style="margin: ${margin}; padding-left: 1.6em; line-height: 1.75;">\n${items}\n${indent}</${tag}>`;
      }

      if (block.type === 'blockquote') {
        const quoteHtml = renderMarkdownBlockHtml(
          block.text,
          'margin: 0 0 10px; line-height: 1.8;',
          'margin: 0; line-height: 1.8;',
          codeStyle,
          `${indent}  `,
          {
            headerBg: tableTheme.headerBg,
            headerText: tableTheme.headerText,
            borderColor: tableTheme.borderColor,
            margin: '0 0 10px',
            lastMargin: '0'
          }
        ) || `${indent}  <p style="margin: 0; line-height: 1.8;">&nbsp;</p>`;

        const quoteBg = hexToRgba(currentPalette.sectionText, 0.34);
        const quoteBorder = hexToRgba(currentPalette.sectionText, 0.78);
        const quoteText = currentPalette.bodyText;

        return `${indent}<div style="margin: ${isLast ? '0' : '0 0 12px'}; padding: 12px 14px; background: ${quoteBg}; border-left: 0.28em solid ${quoteBorder}; border-radius: 0.22em; color: ${quoteText};">\n${quoteHtml}\n${indent}</div>`;
      }

      const style = isLast ? paragraphLastStyle : paragraphStyle;
      let paragraphHtml = block.html;

      if (dropCapState.pending && block.type === 'paragraph') {
        paragraphHtml = applyDropCapToHtml(paragraphHtml);
        dropCapState.pending = false;
      }

      return `${indent}<p style="${style}">${paragraphHtml}</p>`;
    }).join('\n');
  }


  function consumeCommandRange(lines, startIndex, closeToken) {
    const content = [];
    let inFence = false;
    let index = startIndex;
    let remainder = '';

    while (index < lines.length) {
      const line = lines[index];
      const trimmed = line.trim();

      if (/^```/.test(trimmed)) {
        inFence = !inFence;
        content.push(line);
        index += 1;
        continue;
      }

      if (!inFence) {
        const closeAt = line.indexOf(closeToken);

        if (closeAt >= 0) {
          const before = line.slice(0, closeAt);
          const after = line.slice(closeAt + closeToken.length);

          if (before.length) content.push(before);
          remainder = after;
          return {
            content: content.join('\n'),
            nextIndex: index + 1,
            remainder,
            closed: true
          };
        }
      }

      content.push(line);
      index += 1;
    }

    return {
      content: content.join('\n'),
      nextIndex: index,
      remainder: '',
      closed: false
    };
  }

  function parseBodyCommands(text) {
    const normalized = stripKnownHtmlTags(String(text || '')).replace(/\r\n?/g, '\n');
    const lines = normalized.split('\n');
    const blocks = [];
    let regular = [];
    let inFence = false;
    let index = 0;

    function flushRegular() {
      if (!regular.length) return;

      const raw = regular.join('\n');
      if (raw.trim()) {
        blocks.push({ type: 'markdown', text: raw });
      }

      regular = [];
    }

    while (index < lines.length) {
      const line = lines[index];
      const trimmed = line.trim();

      if (/^```/.test(trimmed)) {
        inFence = !inFence;
        regular.push(line);
        index += 1;
        continue;
      }

      if (!inFence) {
        let match = trimmed.match(/^\/미니(?:\s+(.*))?$/);

        if (match) {
          flushRegular();
          blocks.push({ type: 'micro', text: (match[1] || '').trim() });
          index += 1;
          continue;
        }

        match = trimmed.match(/^\/필(?:\s+(.*))?$/);

        if (match) {
          flushRegular();
          blocks.push({ type: 'pill', text: (match[1] || '').trim() });
          index += 1;
          continue;
        }

        match = trimmed.match(/^\/태그(?:\s+(.*))?$/);

        if (match) {
          flushRegular();
          blocks.push({ type: 'tag', text: (match[1] || '').trim() });
          index += 1;
          continue;
        }

        match = trimmed.match(/^\/메타(?:\s+(.*))?$/);

        if (match) {
          flushRegular();
          const parts = (match[1] || '').split('|');
          blocks.push({
            type: 'meta',
            left: (parts.shift() || '').trim(),
            right: parts.join('|').trim()
          });
          index += 1;
          continue;
        }

        match = trimmed.match(/^\/인덱스(?:\s+(.*))?$/);

        if (match) {
          flushRegular();
          const parts = (match[1] || '').split('|');
          blocks.push({
            type: 'index',
            number: (parts.shift() || '').trim(),
            text: parts.join('|').trim()
          });
          index += 1;
          continue;
        }

        match = trimmed.match(/^\/짧은선(?:\s+(좌|중|우))?$/);

        if (match) {
          flushRegular();
          blocks.push({ type: 'shortRule', align: match[1] || '중' });
          index += 1;
          continue;
        }

        if (/^\/구분선$/.test(trimmed)) {
          flushRegular();
          blocks.push({ type: 'divider' });
          index += 1;
          continue;
        }

        match = trimmed.match(/^\/중(\(접\))?(?:\s+(.*))?$/);

        if (match) {
          flushRegular();
          blocks.push({
            type: 'middle',
            collapsible: !!match[1],
            title: (match[2] || '').trim()
          });
          index += 1;
          continue;
        }

        match = trimmed.match(/^\/소(?:\s+(.*))?$/);

        if (match) {
          flushRegular();
          blocks.push({
            type: 'subtitle',
            title: (match[1] || '').trim()
          });
          index += 1;
          continue;
        }

        match = trimmed.match(/^\/접(?:\s+(.*))?$/);

        if (match) {
          flushRegular();

          const consumed = consumeCommandRange(lines, index + 1, '//접');

          blocks.push({
            type: 'details',
            title: (match[1] || '').trim(),
            text: consumed.content
          });

          index = consumed.nextIndex;

          if (consumed.remainder.trim()) {
            regular.push(consumed.remainder);
          }

          continue;
        }

        if (trimmed === '/박') {
          flushRegular();

          const consumed = consumeCommandRange(lines, index + 1, '//박');
          let boxLines = consumed.content.replace(/\r\n?/g, '\n').split('\n');
          let title = '';

          const firstContentIndex = boxLines.findIndex(row => row.trim().length > 0);

          if (firstContentIndex >= 0) {
            const titleMatch = boxLines[firstContentIndex].trim().match(/^【([\s\S]*)】$/);

            if (titleMatch) {
              title = titleMatch[1].trim();
              boxLines.splice(firstContentIndex, 1);
            }
          }

          blocks.push({
            type: 'box',
            title,
            text: boxLines.join('\n')
          });

          index = consumed.nextIndex;

          if (consumed.remainder.trim()) {
            regular.push(consumed.remainder);
          }

          continue;
        }
      }

      regular.push(line);
      index += 1;
    }

    flushRegular();
    return blocks;
  }

  function bodyCommandTableTheme(kind, p) {
    if (kind === 'details') {
      return {
        headerBg: p.detailsBg,
        headerText: p.detailsText,
        borderColor: hexToRgba(p.detailsText, 0.24),
        margin: '0 0 12px',
        lastMargin: '0'
      };
    }

    if (kind === 'box') {
      return {
        headerBg: hexToRgba(p.boxText, 0.12),
        headerText: p.boxText,
        borderColor: hexToRgba(p.boxText, 0.24),
        margin: '0 0 10px',
        lastMargin: '0'
      };
    }

    return {
      headerBg: p.sectionBg,
      headerText: p.sectionText,
      borderColor: hexToRgba(p.bodyText, 0.24),
      margin: '0 0 24px',
      lastMargin: '0 0 24px'
    };
  }

  function headingTitleRow(title, collapsible) {
    if (!collapsible) return title;
    // inline-block summary suppresses the built-in list marker; the chevron
    // shares the title row. No state selectors or transforms in exported HTML.
    return `<span style="display: inline-flex; width: 100%; vertical-align: top;">` +
      `<span style="display: inline-block; width: calc(100% - 1.3em);">${title}</span>` +
      `<span style="display: inline-block; width: 1.3em; text-align: right; font-weight: normal;">〉</span></span>`;
  }

  function renderBodyCommands(text, p) {
    const blocks = parseBodyCommands(text);
    const out = [];
    const dropCapState = { pending: !!typographyOptions.dropCap };
    let middleOpen = false;

    blocks.forEach(block => {
      if (block.type === 'micro') {
        out.push(
`  <div style="margin: 0 0 12px; color: ${p.sectionBg}; font-size: 0.72em; font-weight: bold; line-height: 1.4; letter-spacing: 3px; text-transform: uppercase;${fontStyle('title')}">${displayText(block.text, 'SMALL NOTE')}</div>`
        );
        return;
      }

      if (block.type === 'pill') {
        out.push(
`  <div style="margin: 0 0 14px; line-height: 1;"><span style="display: inline-block; padding: 6px 11px; background: ${p.sectionBg}; border: 1px solid ${p.sectionBg}; border-radius: 999px; color: ${p.sectionText}; font-size: 0.72em; font-weight: bold; line-height: 1.2; letter-spacing: 1.5px;${fontStyle('title')}">${displayText(block.text, 'PILL')}</span></div>`
        );
        return;
      }

      if (block.type === 'tag') {
        out.push(
`  <div style="margin: 0 0 14px; line-height: 1;"><span style="display: inline-block; padding: 5px 9px; background: ${hexToRgba(p.paperBg, 0.18)}; border: 1px solid ${hexToRgba(p.bodyText, 0.62)}; border-radius: 5px; color: ${p.bodyText}; font-size: 0.7em; font-weight: bold; line-height: 1.2; letter-spacing: 1px;${fontStyle('title')}">${displayText(block.text, 'TAG')}</span></div>`
        );
        return;
      }

      if (block.type === 'meta') {
        out.push(
`  <div style="display: table; width: 100%; margin: 0 0 18px; padding: 7px 0; border-top: 1px solid ${hexToRgba(p.bodyText, 0.42)}; border-bottom: 1px solid ${hexToRgba(p.bodyText, 0.42)}; color: ${hexToRgba(p.bodyText, 0.78)}; font-size: 0.68em; font-weight: bold; line-height: 1.35; letter-spacing: 1.6px;${fontStyle('title')}">
    <span style="display: table-cell; width: 50%; vertical-align: middle; text-align: left;">${displayText(block.left, 'VOLUME / NOTE')}</span>
    <span style="display: table-cell; width: 50%; vertical-align: middle; text-align: right;">${displayText(block.right, 'ISSUE 01')}</span>
  </div>`
        );
        return;
      }

      if (block.type === 'index') {
        out.push(
`  <div style="margin: 0 0 18px; line-height: 1;"><span style="display: inline-flex; vertical-align: middle; padding: 4px 11px 4px 4px; background: ${hexToRgba(p.sectionBg, 0.14)}; border: 1px solid ${hexToRgba(p.sectionBg, 0.38)}; border-radius: 999px; color: ${p.bodyText};${fontStyle('title')}"><span style="display: inline-block; min-width: 25px; height: 25px; margin-right: 8px; padding: 0 5px; background: ${p.sectionBg}; border-radius: 999px; color: ${p.sectionText}; font-size: 0.68em; font-weight: bold; line-height: 25px; text-align: center;">${displayText(block.number, '01')}</span><span style="display: inline-block; font-size: 0.72em; font-weight: bold; line-height: 25px; letter-spacing: 1.2px;">${displayText(block.text, 'FIELD NOTE')}</span></span></div>`
        );
        return;
      }

      if (block.type === 'shortRule') {
        const ruleMargin = block.align === '좌' ? '22px auto 22px 0' : block.align === '우' ? '22px 0 22px auto' : '22px auto';
        out.push(
`  <div style="width: 64px; height: 0; margin: ${ruleMargin}; border-top: 2px solid ${p.sectionBg}; font-size: 0; line-height: 0;">&nbsp;</div>`
        );
        return;
      }

      if (block.type === 'divider') {
        out.push(
`  <hr style="margin: 28px 0; border: 0; border-top: 1px solid ${hexToRgba(p.bodyText, 0.46)};">`
        );
        return;
      }

      if (block.type === 'middle') {
        if (middleOpen) out.push('</details>');
        middleOpen = !!block.collapsible;
        if (typographyOptions.dropCap && typographyOptions.middleDropCap) dropCapState.pending = true;
        if (middleOpen) out.push('<details style="margin: 0 0 20px;">');
        const headingTag = middleOpen ? 'summary' : 'div';
        out.push(
`  <${headingTag} style="${middleOpen ? 'display: inline-block; width: 100%; ' : ''}margin: 0 0 20px; padding: 0 0 11px; border-bottom: 2px solid ${p.sectionBg}; font-size: 16px; line-height: normal;${fontStyle('title')}">
    <span style="font-size: 0.72em; font-weight: bold; letter-spacing: 3px; color: ${p.sectionBg}; text-transform: uppercase;">TOPIC</span>
    <br>
    <span style="display: inline-block; width: 100%; font-size: 1.32em; font-weight: bold; line-height: 1.4;">${headingTitleRow(displayText(block.title, '중분류 제목'), middleOpen)}</span>
  </${headingTag}>`
        );
        return;
      }

      if (block.type === 'subtitle') {
        out.push(
`  <p style="margin: 0 0 10px; font-size: 18px; font-weight: bold; line-height: 1.45;${fontStyle('title')}">${displayText(block.title, '소제목')}</p>`
        );
        return;
      }

      if (block.type === 'details') {
        const detailContent = renderMarkdownBlockHtml(
          block.text,
          'margin: 0 0 12px;',
          'margin: 0;',
          `margin: 0; padding: 13px 14px; background: ${hexToRgba(p.detailsText, 0.10)}; border-radius: 6px; color: ${p.detailsText}; font-family: monospace; font-size: 0.94em; line-height: 1.65;`,
          '      ',
          bodyCommandTableTheme('details', p),
          { dropCap: false }
        ) || '      <p style="margin: 0;">&nbsp;</p>';

        out.push(
`  <div style="margin: 0 0 24px;">
    <details>
      <summary style="padding: 9px 12px; background: ${p.detailsBg}; color: ${p.detailsText}; border-radius: 4px 4px 0 0; font-size: 16px; font-weight: bold; line-height: 1.5;${fontStyle('title')}">${displayText(block.title, '접기 제목')}</summary>
      <div style="padding: 12px 13px; background: ${hexToRgba(p.detailsBg, 0.28)}; border: 1px solid ${hexToRgba(p.detailsText, 0.10)}; border-top: none; border-radius: 0 0 4px 4px; color: ${p.detailsText};">
${detailContent}
      </div>
    </details>
  </div>`
        );
        return;
      }

      if (block.type === 'box') {
        const titleHtml = block.title
          ? `    <p style="margin: 0 0 8px; font-size: 16px; font-weight: bold; line-height: 1.45;${fontStyle('title')}">${escapeHtml(block.title)}</p>\n`
          : '';

        const bodyHtml = renderMarkdownBlockHtml(
          block.text,
          'margin: 0 0 10px; line-height: 1.75;',
          'margin: 0; line-height: 1.75;',
          `margin: 0; padding: 12px 13px; background: ${hexToRgba(p.boxText, 0.10)}; border-radius: 5px; color: ${p.boxText}; font-family: monospace; font-size: 0.94em; line-height: 1.65;`,
          '    ',
          bodyCommandTableTheme('box', p),
          { dropCap: false }
        ) || '    <p style="margin: 0; line-height: 1.75;">&nbsp;</p>';

        out.push(
`  <div style="margin: 0 0 24px; padding: 12px 13px; background: ${p.boxBg}; border: 1px solid ${hexToRgba(p.boxText, 0.12)}; border-radius: 4px; color: ${p.boxText};">
${titleHtml}${bodyHtml}
  </div>`
        );
        return;
      }

      const markdownHtml = renderMarkdownBlockHtml(
        block.text,
        'margin: 0 0 12px;',
        'margin: 0 0 24px;',
        `margin: 0 0 24px; padding: 14px 15px; background: ${hexToRgba(p.bodyText, 0.10)}; border-radius: 6px; color: ${p.bodyText}; font-family: monospace; font-size: 0.94em; line-height: 1.65;`,
        '  ',
        bodyCommandTableTheme('body', p),
        { dropCapState }
      );

      if (markdownHtml) out.push(markdownHtml);
    });

    if (middleOpen) out.push('</details>');
    return out.join('\n\n');
  }

  const STRIPPABLE_HTML_TAGS = new Set([
    'a', 'abbr', 'address', 'article', 'aside', 'audio',
    'b', 'bdi', 'bdo', 'blockquote', 'body', 'br', 'button',
    'caption', 'cite', 'code', 'col', 'colgroup',
    'data', 'datalist', 'dd', 'del', 'details', 'dfn', 'dialog', 'div', 'dl', 'dt',
    'em',
    'fieldset', 'figcaption', 'figure', 'footer', 'form',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'head', 'header', 'hr', 'html',
    'i', 'iframe', 'img', 'input', 'ins',
    'kbd',
    'label', 'legend', 'li', 'link',
    'main', 'mark', 'menu', 'meta', 'meter',
    'nav', 'noscript',
    'object', 'ol', 'optgroup', 'option', 'output',
    'p', 'picture', 'pre', 'progress',
    'q',
    'rp', 'rt', 'ruby',
    's', 'samp', 'script', 'search', 'section', 'select', 'slot', 'small',
    'source', 'span', 'strong', 'style', 'sub', 'summary', 'sup',
    'table', 'tbody', 'td', 'template', 'textarea', 'tfoot', 'th', 'thead',
    'time', 'title', 'tr', 'track',
    'u', 'ul',
    'var', 'video',
    'wbr'
  ]);

  function stripKnownHtmlTags(rawText) {
    return String(rawText || '').replace(
      /<\/?([A-Za-z][A-Za-z0-9-]*)(?:\s[^<>]*?)?\s*\/?>/g,
      (full, tagName) => STRIPPABLE_HTML_TAGS.has(tagName.toLowerCase()) ? '' : full
    );
  }

  function insertCleanPaste(textarea, pastedText) {
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? start;
    const clean = stripKnownHtmlTags(pastedText);

    textarea.value =
      textarea.value.slice(0, start) +
      clean +
      textarea.value.slice(end);

    const caret = start + clean.length;
    textarea.setSelectionRange(caret, caret);
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function insertBodyCommand(textarea, snippet, selectionStartOffset = null, selectionLength = 0) {
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? start;

    let before = textarea.value.slice(0, start);
    const after = textarea.value.slice(end);

    if (before && !before.endsWith('\n')) {
      before += '\n';
    }

    const insertionStart = before.length;
    textarea.value = before + snippet + after;
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    textarea.focus();

    if (selectionStartOffset !== null) {
      const selectStart = insertionStart + selectionStartOffset;
      textarea.setSelectionRange(selectStart, selectStart + selectionLength);
    } else {
      const caret = insertionStart + snippet.length;
      textarea.setSelectionRange(caret, caret);
    }
  }

  function makeBlock(type) {
    return {
      id: nextId++,
      type,
      label: defaults[type].label,
      text: defaults[type].text,
      ...(type === 'section' ? { collapsible: false } : {})
    };
  }

  function addBlock(type) {
    state.push(makeBlock(type));
    renderEditor();
    renderAll();
    focusLastField();
  }

  function addPreset() {
    const section = makeBlock('section');
    const body = makeBlock('body');
    body.text = BODY_PRESET;

    state.push(section, body);

    renderEditor();
    renderAll();

    const sections = blocksEl.querySelectorAll('.section-card');
    const lastSection = sections[sections.length - 1];
    const field = lastSection && lastSection.querySelector('input');
    if (field) field.focus();

    statusEl.textContent = '대분류 + 본문 원고 세트를 추가했습니다.';
  }

  function focusLastField() {
    const fields = blocksEl.querySelectorAll('.block input, .block textarea');
    const last = fields[fields.length - 1];
    if (last) last.focus();
  }

  function getGroups() {
    const groups = [];
    let current = null;

    state.forEach((block, index) => {
      if (block.type === 'section') {
        current = {
          sectionId: block.id,
          start: index,
          end: index + 1,
          blocks: [block]
        };
        groups.push(current);
      } else if (current) {
        current.blocks.push(block);
        current.end = index + 1;
      } else {
        if (!groups.length || groups[0].sectionId !== null) {
          groups.unshift({
            sectionId: null,
            start: 0,
            end: index + 1,
            blocks: [block]
          });
        } else {
          groups[0].blocks.push(block);
          groups[0].end = index + 1;
        }
      }
    });

    return groups;
  }

  function getSectionGroupsOnly() {
    return getGroups().filter(g => g.sectionId !== null);
  }

  function findGroupBySectionId(sectionId) {
    return getGroups().find(g => g.sectionId === sectionId) || null;
  }

  function moveGroup(sectionId, direction) {
    const sectionGroups = getSectionGroupsOnly();
    const currentPos = sectionGroups.findIndex(g => g.sectionId === sectionId);

    if (currentPos < 0) return;

    const targetPos = currentPos + direction;
    if (targetPos < 0 || targetPos >= sectionGroups.length) return;

    const current = sectionGroups[currentPos];
    const target = sectionGroups[targetPos];

    const currentSlice = state.slice(current.start, current.end);
    const targetSlice = state.slice(target.start, target.end);

    if (direction < 0) {
      state.splice(target.start, current.end - target.start, ...currentSlice, ...targetSlice);
    } else {
      state.splice(current.start, target.end - current.start, ...targetSlice, ...currentSlice);
    }

    renderEditor();
    renderAll();
    statusEl.textContent = '대분류 그룹 전체를 이동했습니다.';
  }

  function changeType(index, newType) {
    const block = state[index];
    const oldType = block.type;

    if (oldType === newType) return;

    if (!block.label || block.label === defaults[oldType].label) {
      block.label = defaults[newType].label;
    }

    block.type = newType;

    renderEditor();
    renderAll();

    const current = blocksEl.querySelector(`[data-block-id="${block.id}"]`);
    const field = current && current.querySelector('input, textarea');
    if (field) field.focus();
  }

  function moveBlock(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= state.length) return;

    [state[index], state[target]] = [state[target], state[index]];
    renderEditor();
    renderAll();
  }

  function deleteBlock(index) {
    state.splice(index, 1);
    renderEditor();
    renderAll();
  }

  function makeTypeSelect(block, index) {
    const select = document.createElement('select');
    select.className = 'type-select';
    select.setAttribute('aria-label', '블록 종류');

    Object.entries(names).forEach(([value, label]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      option.selected = block.type === value;
      select.append(option);
    });

    select.addEventListener('change', e => changeType(index, e.target.value));
    return select;
  }

  function addTextInput(card, labelText, value, placeholder, onInput) {
    const label = document.createElement('label');
    label.textContent = labelText;

    const input = document.createElement('input');
    input.value = value;
    input.placeholder = placeholder;
    input.addEventListener('input', onInput);

    card.append(label, input);
  }

  function addTextarea(card, labelText, value, placeholder, onInput) {
    const label = document.createElement('label');
    label.textContent = labelText;

    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.placeholder = placeholder;
    textarea.addEventListener('input', onInput);

    card.append(label, textarea);
  }

  function renderBlockCard(block, index, sectionGroupIndex, sectionGroupCount) {
    const card = document.createElement('article');
    card.className = 'block' + (block.type === 'section' ? ' section-card' : '');
    card.dataset.blockId = block.id;

    const head = document.createElement('div');
    head.className = 'block-head';

    const typeSelect = makeTypeSelect(block, index);
    const actions = document.createElement('div');
    actions.className = 'block-actions';

    if (block.type === 'section') {
      const groupUp = document.createElement('button');
      groupUp.type = 'button';
      groupUp.textContent = '그룹 ↑';
      groupUp.title = '이 대분류와 소속 본문을 함께 위로 이동';
      groupUp.disabled = sectionGroupIndex <= 0;
      groupUp.addEventListener('click', () => moveGroup(block.id, -1));

      const groupDown = document.createElement('button');
      groupDown.type = 'button';
      groupDown.textContent = '그룹 ↓';
      groupDown.title = '이 대분류와 소속 본문을 함께 아래로 이동';
      groupDown.disabled = sectionGroupIndex < 0 || sectionGroupIndex >= sectionGroupCount - 1;
      groupDown.addEventListener('click', () => moveGroup(block.id, 1));

      actions.append(groupUp, groupDown);
    } else {
      const up = document.createElement('button');
      up.type = 'button';
      up.textContent = '↑';
      up.title = '위로 이동';
      up.disabled = index === 0;
      up.addEventListener('click', () => moveBlock(index, -1));

      const down = document.createElement('button');
      down.type = 'button';
      down.textContent = '↓';
      down.title = '아래로 이동';
      down.disabled = index === state.length - 1;
      down.addEventListener('click', () => moveBlock(index, 1));

      actions.append(up, down);
    }

    const del = document.createElement('button');
    del.type = 'button';
    del.textContent = '삭제';
    del.className = 'danger';
    del.addEventListener('click', () => deleteBlock(index));
    actions.append(del);

    head.append(typeSelect, actions);
    card.append(head);

    if (block.type === 'section') {
      const foldLabel = document.createElement('label');
      foldLabel.className = 'dropcap-row';
      const foldInput = document.createElement('input');
      foldInput.type = 'checkbox';
      foldInput.checked = !!block.collapsible;
      foldInput.addEventListener('change', () => { block.collapsible = foldInput.checked; renderAll(); });
      foldLabel.append(foldInput, document.createTextNode('대분류 접기'));
      card.append(foldLabel);
      addTextInput(
        card,
        '작은 라벨',
        block.label,
        'SECTION',
        e => {
          block.label = e.target.value;
          renderAll();
        }
      );

      addTextInput(
        card,
        '대분류 제목',
        block.text,
        '대분류 제목',
        e => {
          block.text = e.target.value;
          renderAll();
        }
      );

      return card;
    }

    const labelRow = document.createElement('div');
    labelRow.className = 'body-label-row';

    const bodyLabel = document.createElement('span');
    bodyLabel.className = 'body-label';
    bodyLabel.textContent = '본문';

    const commandButtons = document.createElement('div');
    commandButtons.className = 'command-buttons';

    const textarea = document.createElement('textarea');
    textarea.className = 'body-editor';
    textarea.value = block.text;
    textarea.placeholder = '본문 작성 · /중 · /소 · /접…//접 · /박…//박 · /미니 · /필 · /태그 · /메타 · /인덱스 · /짧은선 · /구분선';
    textarea.addEventListener('input', e => {
      block.text = e.target.value;
      renderAll();
    });

    textarea.addEventListener('paste', e => {
      const pastedText = e.clipboardData?.getData('text/plain');
      if (typeof pastedText !== 'string') return;

      const cleaned = stripKnownHtmlTags(pastedText);
      if (cleaned === pastedText) return;

      e.preventDefault();
      insertCleanPaste(textarea, pastedText);
    });

    const commands = [
      {
        label: '/중(접)',
        snippet: '/중(접) 중분류 제목\n',
        selectOffset: 6,
        selectLength: '중분류 제목'.length
      },
      {
        label: '링크',
        snippet: '&&링크 달 텍스트&&https://example.com&',
        selectOffset: 2,
        selectLength: '링크 달 텍스트'.length
      },
      {
        label: '/중',
        snippet: '/중 중분류 제목\n',
        selectOffset: 3,
        selectLength: '중분류 제목'.length
      },
      {
        label: '/소',
        snippet: '/소 소제목\n',
        selectOffset: 3,
        selectLength: '소제목'.length
      },
      {
        label: '/접',
        snippet: '/접 접기 제목\n\n//접',
        selectOffset: 3,
        selectLength: '접기 제목'.length
      },
      {
        label: '/박',
        snippet: '/박\n【】\n\n//박',
        selectOffset: 4,
        selectLength: 0
      },
      {
        label: '/미니',
        snippet: '/미니 작은 텍스트\n',
        selectOffset: 4,
        selectLength: '작은 텍스트'.length
      },
      {
        label: '/필',
        snippet: '/필 PILL\n',
        selectOffset: 3,
        selectLength: 'PILL'.length
      },
      {
        label: '/태그',
        snippet: '/태그 TAG\n',
        selectOffset: 4,
        selectLength: 'TAG'.length
      },
      {
        label: '/메타',
        snippet: '/메타 LEFT | RIGHT\n',
        selectOffset: 4,
        selectLength: 'LEFT | RIGHT'.length
      },
      {
        label: '/인덱스',
        snippet: '/인덱스 01 | FIELD NOTE\n',
        selectOffset: 5,
        selectLength: '01 | FIELD NOTE'.length
      },
      {
        label: '/짧은선',
        snippet: '/짧은선 중\n',
        selectOffset: 5,
        selectLength: 1
      },
      {
        label: '/구분선',
        snippet: '/구분선\n',
        selectOffset: null,
        selectLength: 0
      }
    ];

    commands.forEach(command => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = command.label;
      button.title = `${command.label} 프리셋 삽입`;
      button.addEventListener('click', () => {
        insertBodyCommand(
          textarea,
          command.snippet,
          command.selectOffset,
          command.selectLength
        );
      });
      commandButtons.append(button);
    });

    labelRow.append(bodyLabel, commandButtons);
    card.append(labelRow, textarea);

    const hint = document.createElement('p');
    hint.className = 'syntax-hint';
    hint.textContent = '구조: /중(접) · /중 · /소 · /접…//접 · /박…//박 · 장식: /미니 · /필 · /태그 · /메타 왼쪽 | 오른쪽 · /인덱스 번호 | 문구 · /짧은선 좌·중·우 · /구분선 · 링크: &&텍스트&&https://주소&';
    card.append(hint);

    return card;
  }

  function renderEditor() {
    countLabel.textContent = `${state.length}개`;

    if (!state.length) {
      blocksEl.innerHTML = '<div class="empty">‘대분류 세트 추가’를 누르면<br>대분류 + 본문 원고 세트가 생깁니다.</div>';
      return;
    }

    blocksEl.innerHTML = '';

    const groups = getGroups();
    const sectionGroups = groups.filter(g => g.sectionId !== null);
    const sectionIndexMap = new Map(sectionGroups.map((g, i) => [g.sectionId, i]));

    groups.forEach((group) => {
      const groupEl = document.createElement('section');
      groupEl.className = 'group';

      const groupLabel = document.createElement('div');
      groupLabel.className = 'group-label';

      if (group.sectionId === null) {
        groupLabel.textContent = '미분류 블록';
      } else {
        const num = sectionIndexMap.get(group.sectionId) + 1;
        groupLabel.textContent = `GROUP ${String(num).padStart(2, '0')}`;
      }

      const groupBlocks = document.createElement('div');
      groupBlocks.className = 'group-blocks';

      group.blocks.forEach(block => {
        const index = state.findIndex(item => item.id === block.id);
        const sectionGroupIndex = block.type === 'section'
          ? sectionIndexMap.get(block.id)
          : -1;

        groupBlocks.append(
          renderBlockCard(
            block,
            index,
            sectionGroupIndex,
            sectionGroups.length
          )
        );
      });

      groupEl.append(groupLabel, groupBlocks);
      blocksEl.append(groupEl);
    });
  }

  function getOutputMargin() {
    if (outputAlignment === 'left') return '0 auto 0 0';
    if (outputAlignment === 'right') return '0 0 0 auto';
    return '0 auto';
  }

  function buildHtml() {
    if (!state.length) return '';

    const p = currentPalette;
    const out = [];
    let paperOpen = false;
    let sectionNo = 0;
    let sectionOpen = false;

    function openPaper() {
      if (paperOpen) return;
      out.push(`<div style="background: ${p.paperBg}; padding: 26px 24px; color: ${p.bodyText}; font-size: ${bodyFontSizeCss()}; line-height: ${bodyLineHeightCss()};${fontStyle('body')}">`);
      paperOpen = true;
    }

    function closePaper() {
      if (!paperOpen) return;
      out.push('</div>');
      paperOpen = false;
    }

    state.forEach(block => {
      if (block.type === 'section') {
        closePaper();
        if (sectionOpen) out.push('</details>');
        sectionOpen = !!block.collapsible;
        if (sectionOpen) out.push('<details>');
        sectionNo += 1;

        const label = (block.label || 'SECTION').trim();
        const num = String(sectionNo).padStart(2, '0');

        const headingTag = sectionOpen ? 'summary' : 'div';
        out.push(
`<${headingTag} style="display: inline-block; width: 100%; vertical-align: top; background: ${p.sectionBg}; color: ${p.sectionText};${fontStyle('title')}">
  <span style="display: inline-block; width: calc(100% - 48px); margin: 24px;">
  <span style="display: inline-block; margin: 0; font-size: 0.76em; font-weight: bold; letter-spacing: 4px; text-transform: uppercase;">${escapeHtml(label)} ${num}</span><br>
  <span style="display: inline-block; width: 100%; margin: 6px 0 0; font-size: clamp(1.6em, 5vw, 2.1em); font-weight: bold; line-height: 1.2; letter-spacing: -1px;">${headingTitleRow(displayText(block.text, '대분류 제목'), sectionOpen)}</span>
  </span>
</${headingTag}>`
        );

        return;
      }

      openPaper();

      const bodyHtml = renderBodyCommands(block.text, p);

      if (bodyHtml) {
        out.push(bodyHtml);
      }
    });

    closePaper();
    if (sectionOpen) out.push('</details>');

    return `<div style="width: clamp(0px, 100%, ${outputWidth}px); margin: ${getOutputMargin()};">\n${out.join('\n\n')}\n</div>`;
  }

  function renderAll() {
    const html = buildHtml();
    outputEl.value = html;

    previewEl.style.width = '100%';
    previewEl.style.maxWidth = outputWidth + 'px';

    if (outputAlignment === 'left') {
      previewEl.style.margin = '0 auto 0 0';
    } else if (outputAlignment === 'right') {
      previewEl.style.margin = '0 0 0 auto';
    } else {
      previewEl.style.margin = '0 auto';
    }

    if (!html) {
      previewEl.innerHTML = '<div class="empty">아직 미리볼 내용이 없습니다.</div>';
      return;
    }

    const temp = document.createElement('div');
    temp.innerHTML = html;
    const wrapper = temp.firstElementChild;
    previewEl.innerHTML = wrapper ? wrapper.innerHTML : html;
  }

  async function copyOutput() {
    const text = outputEl.value;

    if (!text) {
      statusEl.textContent = '복사할 HTML이 없습니다.';
      return;
    }

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        outputEl.focus();
        outputEl.select();
        const ok = document.execCommand('copy');
        outputEl.setSelectionRange(0, 0);
        if (!ok) throw new Error('copy failed');
      }

      statusEl.textContent = 'HTML을 복사했습니다.';
    } catch {
      outputEl.focus();
      outputEl.select();
      statusEl.textContent = '자동 복사가 막혔습니다. 생성 HTML이 선택되었으니 직접 복사해 주세요.';
    }
  }

  function downloadOutput() {
    const fragment = outputEl.value;

    if (!fragment) {
      statusEl.textContent = '저장할 HTML이 없습니다.';
      return;
    }

    const doc = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>매거진 HTML</title>
</head>
<body>
${fragment}
</body>
</html>`;

    const blob = new Blob([doc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');

    a.href = url;
    a.download = 'magazine-output.html';

    document.body.appendChild(a);
    a.click();
    a.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
    statusEl.textContent = '완성 HTML 파일을 저장했습니다.';
  }


  document.querySelectorAll('[data-color-picker]').forEach(input => {
    input.addEventListener('input', e => {
      updateCustomColor(e.target.dataset.colorPicker, e.target.value);
    });
  });

  document.querySelectorAll('[data-color-text]').forEach(input => {
    input.addEventListener('change', e => {
      const key = e.target.dataset.colorText;
      updateCustomColor(key, normalizeHex(e.target.value, currentPalette[key]));
    });
  });

  document.querySelectorAll('[data-quote-transparency]').forEach(input => {
    input.addEventListener('input', () => {
      if (input.value.trim() === '') return;
      const value = Number(input.value);
      if (!Number.isFinite(value)) return;
      const alpha = Math.round(Math.max(0, Math.min(1, value)) * 100) / 100;
      const kind = input.dataset.quoteTransparency;
      currentPalette.quoteBackgroundOpacity[kind][quoteStyleName(kind)] = alpha;
      currentPresetKey = null;
      // Leave the active number field intact while typing a decimal value.
      document.querySelectorAll('[data-quote-transparency]').forEach(peer => {
        if (peer !== input && peer.dataset.quoteTransparency === kind) peer.value = alpha;
      });
      renderPalettes();
      renderAll();
    });
    input.addEventListener('change', syncQuoteTransparencyControls);
    input.addEventListener('blur', syncQuoteTransparencyControls);
  });

  document.getElementById('applyPaletteArrayBtn').addEventListener('click', () => {
    const feedback = document.getElementById('paletteArrayStatus');
    try {
      const next = paletteFromArray(document.getElementById('paletteArrayInput').value, currentPalette);
      applyPalette(next, null);
      feedback.textContent = '배열을 적용했습니다. 컬러칩에서 더 조절한 뒤 팔레트로 저장할 수 있습니다.';
    } catch (error) {
      feedback.textContent = error instanceof SyntaxError ? 'JSON 배열 문법을 확인해주세요. 색상은 큰따옴표로 감싸주세요.' : error.message;
    }
  });

  document.getElementById('savePaletteBtn').addEventListener('click', () => {
    const name = paletteName.value.trim();

    if (!name) {
      statusEl.textContent = '저장할 팔레트 이름을 입력해 주세요.';
      paletteName.focus();
      return;
    }

    const saved = readSavedPalettes();
    saved[name] = { ...clonePalette(currentPalette), name };
    writeSavedPalettes(saved);
    refreshSavedPaletteSelect();
    savedPaletteSelect.value = name;
    statusEl.textContent = `팔레트 “${name}”을 저장했습니다.`;
  });

  document.getElementById('loadPaletteBtn').addEventListener('click', () => {
    const name = savedPaletteSelect.value;
    if (!name) {
      statusEl.textContent = '불러올 저장 팔레트가 없습니다.';
      return;
    }

    const saved = readSavedPalettes();
    if (!saved[name]) {
      statusEl.textContent = '저장된 팔레트를 찾지 못했습니다.';
      refreshSavedPaletteSelect();
      return;
    }

    applyPalette(saved[name], null);
    paletteName.value = name;
    statusEl.textContent = `팔레트 “${name}”을 불러왔습니다.`;
  });

  document.getElementById('deletePaletteBtn').addEventListener('click', () => {
    const name = savedPaletteSelect.value;
    if (!name) {
      statusEl.textContent = '삭제할 저장 팔레트가 없습니다.';
      return;
    }

    const saved = readSavedPalettes();
    delete saved[name];
    writeSavedPalettes(saved);
    refreshSavedPaletteSelect();
    statusEl.textContent = `팔레트 “${name}”을 삭제했습니다.`;
  });

  function setOutputWidth(value) {
    outputWidth = Math.max(320, Math.min(1000, Number(value) || 720));
    outputWidth = Math.round(outputWidth / 10) * 10;
    widthNumber.value = outputWidth;
    try { localStorage.setItem(STORAGE_WIDTH, String(outputWidth)); } catch {}
    renderAll();
  }


  widthNumber.addEventListener('change', e => {
    setOutputWidth(e.target.value);
  });

  alignmentInputs.forEach(input => input.addEventListener('change', e => {
    if (!e.target.checked) return;
    const value = e.target.value;
    outputAlignment = ['left', 'center', 'right'].includes(value) ? value : 'center';
    try { localStorage.setItem(STORAGE_ALIGNMENT, outputAlignment); } catch {}
    renderAll();
  }));

  function saveRenderOptions() {
    try {
      localStorage.setItem(STORAGE_RENDER_OPTIONS, JSON.stringify(renderOptions));
    } catch {}
  }

  function syncRenderOptionControls() {
    toggleDoubleQuote.checked = !!renderOptions.doubleQuote;
    toggleSingleQuote.checked = !!renderOptions.singleQuote;
    toggleBlockQuote.checked = !!renderOptions.blockQuote;
    toggleUnorderedList.checked = !!renderOptions.unorderedList;
    toggleOrderedList.checked = !!renderOptions.orderedList;
    doubleQuoteStyleSelect.value = renderOptions.doubleQuoteStyle || 'flat';
    singleQuoteStyleSelect.value = renderOptions.singleQuoteStyle || 'flat';
  }

  [
    [toggleDoubleQuote, 'doubleQuote'],
    [toggleSingleQuote, 'singleQuote'],
    [toggleBlockQuote, 'blockQuote'],
    [toggleUnorderedList, 'unorderedList'],
    [toggleOrderedList, 'orderedList']
  ].forEach(([input, key]) => {
    input.addEventListener('change', () => {
      renderOptions[key] = input.checked;
      saveRenderOptions();
      renderAll();
    });
  });

  [
    [doubleQuoteStyleSelect, 'doubleQuoteStyle'],
    [singleQuoteStyleSelect, 'singleQuoteStyle']
  ].forEach(([select, key]) => {
    select.addEventListener('change', () => {
      renderOptions[key] = select.value;
      syncQuoteTransparencyControls();
      saveRenderOptions();
      renderAll();
    });
  });

  [
    [titleFontSelect, 'titlePreset', titleFontCustomRow],
    [bodyFontSelect, 'bodyPreset', bodyFontCustomRow]
  ].forEach(([select, key, customRow]) => {
    select.addEventListener('change', () => {
      fontOptions[key] = select.value;
      customRow.classList.toggle('active', select.value === 'custom');
      saveFontOptions();
      renderAll();
    });
  });

  [
    [titleFontCustom, 'titleCustom'],
    [bodyFontCustom, 'bodyCustom']
  ].forEach(([input, key]) => {
    input.addEventListener('input', () => {
      fontOptions[key] = input.value;
      saveFontOptions();
      renderAll();
    });
  });

  toggleDropCap.addEventListener('change', () => {
    typographyOptions.dropCap = toggleDropCap.checked;
    saveTypographyOptions();
    renderAll();
  });

  toggleMiddleDropCap.addEventListener("change", e => {
    typographyOptions.middleDropCap = e.target.checked;
    saveTypographyOptions();
    renderAll();
  });

  function setBodyFontSize(value) {
    typographyOptions.bodyFontSize = Math.round(
      clampNumber(value, 12, 28, 16) * 10
    ) / 10;

    bodyFontSizeNumber.value = typographyOptions.bodyFontSize;
    saveTypographyOptions();
    renderAll();
  }

  function setBodyLineHeight(value) {
    typographyOptions.bodyLineHeight = Math.round(
      clampNumber(value, 1.2, 2.4, 1.85) * 20
    ) / 20;

    bodyLineHeightNumber.value = typographyOptions.bodyLineHeight;
    saveTypographyOptions();
    renderAll();
  }

  bodyFontSizeNumber.addEventListener('change', e => setBodyFontSize(e.target.value));
  bodyLineHeightNumber.addEventListener('change', e => setBodyLineHeight(e.target.value));

  document.getElementById('addPresetBtn').addEventListener('click', addPreset);

  document.querySelectorAll('[data-add]').forEach(btn => {
    btn.addEventListener('click', () => addBlock(btn.dataset.add));
  });

  document.getElementById('clearBtn').addEventListener('click', () => {
    if (!state.length) return;
    if (!confirm('모든 블록을 지울까요?')) return;

    state.length = 0;
    renderEditor();
    renderAll();
    statusEl.textContent = '초기화했습니다.';
  });

  document.getElementById('copyBtn').addEventListener('click', copyOutput);
  document.getElementById('downloadBtn').addEventListener('click', downloadOutput);

  try {
    const storedWidth = Number(localStorage.getItem(STORAGE_WIDTH));
    if (Number.isFinite(storedWidth) && storedWidth >= 320 && storedWidth <= 1000) {
      outputWidth = storedWidth;
    }

    const storedAlignment = localStorage.getItem(STORAGE_ALIGNMENT);
    if (['left', 'center', 'right'].includes(storedAlignment)) {
      outputAlignment = storedAlignment;
    }

    const storedFontOptions = localStorage.getItem(STORAGE_FONT_OPTIONS);
    if (storedFontOptions) {
      const parsedFonts = JSON.parse(storedFontOptions);
      const validPresets = ['default', 'notoSerif', 'nanumMyeongjo', 'notoSans', 'nanumGothic', 'mono', 'custom'];

      fontOptions = {
        titlePreset: validPresets.includes(parsedFonts.titlePreset) ? parsedFonts.titlePreset : 'default',
        bodyPreset: validPresets.includes(parsedFonts.bodyPreset) ? parsedFonts.bodyPreset : 'default',
        titleCustom: String(parsedFonts.titleCustom || ''),
        bodyCustom: String(parsedFonts.bodyCustom || '')
      };
    }

    const storedTypographyOptions = localStorage.getItem(STORAGE_TYPOGRAPHY_OPTIONS);
    if (storedTypographyOptions) {
      const parsedTypography = JSON.parse(storedTypographyOptions);

      const storedBodyFontSize = Number(parsedTypography.bodyFontSize);
      const migratedBodyFontSize = Number.isFinite(storedBodyFontSize) && storedBodyFontSize < 10
        ? Math.round(storedBodyFontSize * 16 * 10) / 10
        : storedBodyFontSize;

      typographyOptions = {
        dropCap: parsedTypography.dropCap === true,
        middleDropCap: parsedTypography.middleDropCap === true,
        bodyFontSize: clampNumber(migratedBodyFontSize, 12, 28, 16),
        bodyLineHeight: clampNumber(parsedTypography.bodyLineHeight, 1.2, 2.4, 1.85)
      };
    }

    const storedRenderOptions = localStorage.getItem(STORAGE_RENDER_OPTIONS);
    if (storedRenderOptions) {
      const parsed = JSON.parse(storedRenderOptions);
      renderOptions = {
        doubleQuote: parsed.doubleQuote !== false,
        singleQuote: parsed.singleQuote !== false,
        blockQuote: parsed.blockQuote !== false,
        unorderedList: parsed.unorderedList !== false,
        orderedList: parsed.orderedList !== false,
        doubleQuoteStyle: ['flat', 'marker', 'paper'].includes(parsed.doubleQuoteStyle) ? parsed.doubleQuoteStyle : 'flat',
        singleQuoteStyle: ['flat', 'marker', 'paper'].includes(parsed.singleQuoteStyle) ? parsed.singleQuoteStyle : 'flat'
      };
    }
  } catch {}

  const settingsDrawer = document.getElementById('settingsDrawer');
  const settingsHandle = document.getElementById('settingsHandle');
  function setSettingsOpen(open) {
    if (!open && settingsDrawer.contains(document.activeElement)) settingsHandle.focus();
    settingsDrawer.classList.toggle('is-open', open);
    settingsDrawer.inert = !open;
    settingsHandle.setAttribute('aria-expanded', String(open));
    settingsHandle.setAttribute('aria-label', 'Paper & Type 설정 ' + (open ? '닫기' : '열기'));
    settingsHandle.firstElementChild.textContent = open ? '›' : '‹';
  }
  settingsHandle.addEventListener('click', () => setSettingsOpen(settingsHandle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && settingsHandle.getAttribute('aria-expanded') === 'true') setSettingsOpen(false);
  });

  widthNumber.value = outputWidth;
  alignmentInputs.forEach(input => { input.checked = input.value === outputAlignment; });
  syncRenderOptionControls();
  syncFontControls();
  syncTypographyControls();

  renderPalettes();
  syncColorControls();
  refreshSavedPaletteSelect();
  renderEditor();
  renderAll();
  if (document.fonts) {
    document.fonts.ready.then(renderAll);
    document.fonts.addEventListener?.('loadingdone', renderAll);
  }
})();
