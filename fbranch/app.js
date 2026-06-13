/* ================================================================
   Classroom Screen - Full Widget System (fbranch: Firebase edition)
   ================================================================ */

// ============ State ============
const STATE_KEY = 'classroomscreen_state';
const BG_KEY = 'classroomscreen_background';
const NAMELISTS_KEY = 'classroomscreen_namelists';
const LAYOUTS_KEY = 'classroomscreen_layouts';

let widgets = [];
let widgetIdCounter = 0;
let zIndexCounter = 100;

// ============ Background ============
let bgState = {
    type: 'color',
    value: '#1a1a2e',
    brightness: 100
};

function loadBgState() {
    try {
        const saved = localStorage.getItem(BG_KEY);
        if (saved) bgState = JSON.parse(saved);
    } catch(e) {}
    applyBackground();
}

function saveBgState() {
    localStorage.setItem(BG_KEY, JSON.stringify(bgState));
    applyBackground();
}

function applyBackground() {
    const layer = document.getElementById('backgroundLayer');
    if (bgState.type === 'image' && bgState.value) {
        layer.style.background = `url(${bgState.value}) center / cover no-repeat`;
    } else if (bgState.type === 'gradient' && bgState.value) {
        layer.style.background = bgState.value;
    } else {
        layer.style.background = bgState.value;
    }
    layer.style.filter = `brightness(${bgState.brightness / 100})`;
}

// ============ Widget Factory ============
function createWidget(type, x, y, w, h, state) {
    const id = ++widgetIdCounter;
    const widget = {
        id,
        type,
        x: x || 50 + Math.random() * 200,
        y: y || 50 + Math.random() * 150,
        w: w || 300,
        h: h || 250,
        minimized: false,
        state: state || {}
    };
    widgets.push(widget);
    renderWidget(widget);
    saveState();
    return widget;
}

function renderWidget(w) {
    const canvas = document.getElementById('widgetCanvas');
    const el = document.createElement('div');
    el.className = 'widget';
    if (w.minimized) el.classList.add('minimized');
    el.setAttribute('data-id', w.id);
    el.style.left = w.x + 'px';
    el.style.top = w.y + 'px';
    el.style.width = w.w + 'px';
    el.style.height = w.h + 'px';
    el.style.zIndex = zIndexCounter++;

    const titleMap = {
        timer: '⏱ 計時器',
        countdown: '⏳ 倒數計時器',
        stopwatch: '⏲ 碼錶',
        clock: '🕐 時鐘',
        textbox: '📝 文字框',
        imagebox: '🖼 圖片',
        picker: '🎯 隨機抽選',
        traffic: '🚦 交通燈',
        symbols: '📋 工作模式',
        qrcode: '🔗 QR Code',
        noise: '🔊 噪音偵測',
        dice: '🎲 骰子'
    };

    el.innerHTML = `
        <div class="widget-header" data-id="${w.id}">
            <div class="widget-title">${titleMap[w.type] || w.type}</div>
            <div class="widget-actions">
                <button class="wact-btn" data-action="duplicate" data-id="${w.id}" title="複製">⧉</button>
                <button class="wact-btn" data-action="minimize" data-id="${w.id}" title="最小化">_</button>
                <button class="wact-btn close-btn" data-action="close" data-id="${w.id}" title="關閉">✕</button>
            </div>
        </div>
        <div class="widget-body" data-id="${w.id}"></div>
        <div class="widget-resize-handle" data-id="${w.id}"></div>
    `;

    canvas.appendChild(el);

    const body = el.querySelector('.widget-body');
    switch (w.type) {
        case 'timer': renderTimer(body, w); break;
        case 'countdown': renderCountdown(body, w); break;
        case 'stopwatch': renderStopwatch(body, w); break;
        case 'clock': renderClock(body, w); break;
        case 'textbox': renderTextBox(body, w); break;
        case 'imagebox': renderImageBox(body, w); break;
        case 'picker': renderPicker(body, w); break;
        case 'traffic': renderTraffic(body, w); break;
        case 'symbols': renderSymbols(body, w); break;
        case 'qrcode': renderQRCode(body, w); break;
        case 'noise': renderNoise(body, w); break;
        case 'dice': renderDice(body, w); break;
    }

    setupDrag(el, w);
    setupResize(el, w);
    setupHeaderActions(el, w);

    el.addEventListener('mousedown', () => {
        el.style.zIndex = ++zIndexCounter;
    });
}

function removeWidgetEl(id) {
    const el = document.querySelector(`.widget[data-id="${id}"]`);
    if (el) el.remove();
    widgets = widgets.filter(w => w.id !== id);
}

// ============ Drag ============
function setupDrag(el, w) {
    const header = el.querySelector('.widget-header');
    let startX, startY, origX, origY;

    header.addEventListener('mousedown', (e) => {
        if (e.target.closest('.wact-btn')) return;
        startX = e.clientX;
        startY = e.clientY;
        origX = w.x;
        origY = w.y;
        el.classList.add('dragging');
        el.style.zIndex = ++zIndexCounter;

        function onMove(ev) {
            const dx = ev.clientX - startX;
            const dy = ev.clientY - startY;
            w.x = Math.max(0, origX + dx);
            w.y = Math.max(0, origY + dy);
            el.style.left = w.x + 'px';
            el.style.top = w.y + 'px';
        }

        function onUp() {
            el.classList.remove('dragging');
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
            saveState();
        }

        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
    });

    // Touch support
    header.addEventListener('touchstart', (e) => {
        if (e.target.closest('.wact-btn')) return;
        if (e.touches.length !== 1) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        origX = w.x;
        origY = w.y;
        el.classList.add('dragging');

        function onTouchMove(ev) {
            const dx = ev.touches[0].clientX - startX;
            const dy = ev.touches[0].clientY - startY;
            w.x = Math.max(0, origX + dx);
            w.y = Math.max(0, origY + dy);
            el.style.left = w.x + 'px';
            el.style.top = w.y + 'px';
        }

        function onTouchEnd() {
            el.classList.remove('dragging');
            document.removeEventListener('touchmove', onTouchMove);
            document.removeEventListener('touchend', onTouchEnd);
            saveState();
        }

        document.addEventListener('touchmove', onTouchMove, { passive: false });
        document.addEventListener('touchend', onTouchEnd);
    });
}

// ============ Resize ============
function setupResize(el, w) {
    const handle = el.querySelector('.widget-resize-handle');
    let startX, startY, origW, origH;

    handle.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        startX = e.clientX;
        startY = e.clientY;
        origW = w.w;
        origH = w.h;

        function onMove(ev) {
            const dx = ev.clientX - startX;
            const dy = ev.clientY - startY;
            w.w = Math.max(200, origW + dx);
            w.h = Math.max(100, origH + dy);
            el.style.width = w.w + 'px';
            el.style.height = w.h + 'px';
        }

        function onUp() {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
            saveState();
        }

        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
    });

    handle.addEventListener('touchstart', (e) => {
        e.stopPropagation();
        if (e.touches.length !== 1) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        origW = w.w;
        origH = w.h;

        function onTouchMove(ev) {
            const dx = ev.touches[0].clientX - startX;
            const dy = ev.touches[0].clientY - startY;
            w.w = Math.max(200, origW + dx);
            w.h = Math.max(100, origH + dy);
            el.style.width = w.w + 'px';
            el.style.height = w.h + 'px';
        }

        function onTouchEnd() {
            document.removeEventListener('touchmove', onTouchMove);
            document.removeEventListener('touchend', onTouchEnd);
            saveState();
        }

        document.addEventListener('touchmove', onTouchMove, { passive: false });
        document.addEventListener('touchend', onTouchEnd);
    });
}

// ============ Header Actions ============
function setupHeaderActions(el, w) {
    el.querySelectorAll('.wact-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const action = btn.dataset.action;
            const id = parseInt(btn.dataset.id);
            if (action === 'close') {
                cleanupWidget(w);
                removeWidgetEl(id);
                saveState();
            } else if (action === 'minimize') {
                w.minimized = !w.minimized;
                el.classList.toggle('minimized');
                btn.textContent = w.minimized ? '□' : '_';
                saveState();
            } else if (action === 'duplicate') {
                const newX = w.x + 30;
                const newY = w.y + 30;
                const newState = JSON.parse(JSON.stringify(w.state));
                const newW = createWidget(w.type, newX, newY, w.w, w.h, newState);
                saveState();
            }
        });
    });
}

function cleanupWidget(w) {
    if (w._noiseInterval) clearInterval(w._noiseInterval);
    if (w._timerInterval) clearInterval(w._timerInterval);
    if (w._audioContext) w._audioContext.close();
    if (w._pickerInterval) clearInterval(w._pickerInterval);
    if (w._clockInterval) clearInterval(w._clockInterval);
    if (w._clockCleanup) w._clockCleanup(w);
    if (w._noiseCleanup) w._noiseCleanup(w);
}

// ============ Widget Body Renderers ============

// --- Timer (count UP) ---
function renderTimer(body, w) {
    w.state.seconds = w.state.seconds || 0;
    w.state.running = w.state.running || false;

    body.innerHTML = `
        <div class="timer-display" id="td_${w.id}">${formatTimer(w.state.seconds)}</div>
        <div class="ctrl-row">
            <button class="ctrl-btn" data-action="start">▶ 開始</button>
            <button class="ctrl-btn" data-action="pause">⏸ 暫停</button>
            <button class="ctrl-btn" data-action="reset">↺ 重設</button>
        </div>
    `;

    const disp = body.querySelector(`#td_${w.id}`);

    function updateDisp() { disp.textContent = formatTimer(w.state.seconds); }

    body.querySelector('[data-action="start"]').addEventListener('click', () => {
        if (w.state.running) return;
        w.state.running = true;
        w._timerInterval = setInterval(() => {
            w.state.seconds++;
            updateDisp();
        }, 1000);
    });
    body.querySelector('[data-action="pause"]').addEventListener('click', () => {
        clearInterval(w._timerInterval);
        w.state.running = false;
    });
    body.querySelector('[data-action="reset"]').addEventListener('click', () => {
        clearInterval(w._timerInterval);
        w.state.running = false;
        w.state.seconds = 0;
        updateDisp();
    });

    if (w.state.running) {
        body.querySelector('[data-action="start"]').click();
    }
}

function formatTimer(s) {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
    return `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
}

// --- Countdown ---
function renderCountdown(body, w) {
    w.state.total = w.state.total || 60;
    w.state.remaining = w.state.remaining || 60;
    w.state.running = w.state.running || false;

    body.innerHTML = `
        <div class="timer-display" id="cd_${w.id}">${formatTimer(w.state.remaining)}</div>
        <div class="timer-presets">
            ${[30,60,120,300,600,900,1800].map(t => {
                const lab = t < 60 ? t+'秒' : (t/60)+'分';
                return `<button class="preset-btn" data-time="${t}">${lab}</button>`;
            }).join('')}
        </div>
        <div class="ctrl-row">
            <button class="ctrl-btn" data-action="start">▶ 開始</button>
            <button class="ctrl-btn" data-action="pause">⏸ 暫停</button>
            <button class="ctrl-btn" data-action="reset">↺ 重設</button>
        </div>
    `;

    const disp = body.querySelector(`#cd_${w.id}`);

    function updateDisp() { disp.textContent = formatTimer(w.state.remaining); }

    body.querySelectorAll('.preset-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const t = parseInt(btn.dataset.time);
            w.state.total = t;
            w.state.remaining = t;
            updateDisp();
            disp.classList.remove('timer-warning');
            saveState();
        });
    });
    body.querySelector('[data-action="start"]').addEventListener('click', () => {
        if (w.state.running || w.state.remaining <= 0) return;
        w.state.running = true;
        w._timerInterval = setInterval(() => {
            w.state.remaining--;
            updateDisp();
            if (w.state.remaining <= 10 && w.state.remaining > 0) {
                disp.classList.add('timer-warning');
            }
            if (w.state.remaining <= 0) {
                clearInterval(w._timerInterval);
                w.state.running = false;
                disp.classList.remove('timer-warning');
                disp.textContent = '時間到！';
                if (Notification.permission === 'granted') {
                    new Notification('FOCUS SpeGift', { body: '倒數計時結束！' });
                }
                setTimeout(() => { w.state.remaining = 0; updateDisp(); }, 2000);
                saveState();
            }
        }, 1000);
    });
    body.querySelector('[data-action="pause"]').addEventListener('click', () => {
        clearInterval(w._timerInterval);
        w.state.running = false;
        disp.classList.remove('timer-warning');
    });
    body.querySelector('[data-action="reset"]').addEventListener('click', () => {
        clearInterval(w._timerInterval);
        w.state.running = false;
        w.state.remaining = w.state.total;
        updateDisp();
        disp.classList.remove('timer-warning');
    });

    if (w.state.running) {
        body.querySelector('[data-action="start"]').click();
    }
}

// --- Stopwatch ---
function renderStopwatch(body, w) {
    w.state.ms = w.state.ms || 0;
    w.state.running = w.state.running || false;
    w.state.laps = w.state.laps || [];

    body.innerHTML = `
        <div class="timer-display" id="sw_${w.id}">${formatSW(w.state.ms)}</div>
        <div class="ctrl-row">
            <button class="ctrl-btn" data-action="start">▶ 開始</button>
            <button class="ctrl-btn" data-action="pause">⏸ 暫停</button>
            <button class="ctrl-btn" data-action="reset">↺ 重設</button>
            <button class="ctrl-btn" data-action="lap">🏁 圈</button>
        </div>
        <div class="lap-list" id="laps_${w.id}"></div>
    `;

    const disp = body.querySelector(`#sw_${w.id}`);
    const lapList = body.querySelector(`#laps_${w.id}`);

    function updateDisp() { disp.textContent = formatSW(w.state.ms); }
    function renderLaps() {
        lapList.innerHTML = w.state.laps.map((l, i) =>
            `<div class="lap-item"><span>圈 ${i+1}</span><span>${formatSW(l)}</span></div>`
        ).reverse().join('');
    }
    renderLaps();

    body.querySelector('[data-action="start"]').addEventListener('click', () => {
        if (w.state.running) return;
        w.state.running = true;
        const startTime = Date.now() - w.state.ms;
        w._timerInterval = setInterval(() => {
            w.state.ms = Date.now() - startTime;
            updateDisp();
        }, 100);
    });
    body.querySelector('[data-action="pause"]').addEventListener('click', () => {
        clearInterval(w._timerInterval);
        w.state.running = false;
    });
    body.querySelector('[data-action="reset"]').addEventListener('click', () => {
        clearInterval(w._timerInterval);
        w.state.running = false;
        w.state.ms = 0;
        w.state.laps = [];
        updateDisp();
        renderLaps();
    });
    body.querySelector('[data-action="lap"]').addEventListener('click', () => {
        if (!w.state.running) return;
        w.state.laps.push(w.state.ms);
        renderLaps();
    });

    if (w.state.running) body.querySelector('[data-action="start"]').click();
}

function formatSW(ms) {
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

// --- Clock ---
function renderClock(body, w) {
    body.innerHTML = `
        <div class="clock-display" id="clk_${w.id}"></div>
        <div class="clock-date-display" id="clkdate_${w.id}"></div>
    `;
    const clk = body.querySelector(`#clk_${w.id}`);
    const cldt = body.querySelector(`#clkdate_${w.id}`);

    function update() {
        const now = new Date();
        clk.textContent = now.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        cldt.textContent = now.toLocaleDateString('zh-TW', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    }
    update();
    w._clockInterval = setInterval(update, 1000);
}

// --- Text Box ---
function renderTextBox(body, w) {
    w.state.text = w.state.text || '';
    w.state.fontSize = w.state.fontSize || 24;
    w.state.color = w.state.color || '#eaeaea';

    body.innerHTML = `
        <textarea class="textbox-editable" style="font-size:${w.state.fontSize}px;color:${w.state.color};"
            placeholder="輸入文字...">${escapeHtml(w.state.text)}</textarea>
        <div class="textbox-toolbar">
            <select class="font-size-select" data-id="${w.id}">
                ${[16,20,24,32,40,48,60,80].map(s =>
                    `<option value="${s}" ${s===w.state.fontSize?'selected':''}>${s}px</option>`
                ).join('')}
            </select>
            <input type="color" class="font-color-input" value="${w.state.color}">
        </div>
    `;

    const ta = body.querySelector('textarea');
    ta.addEventListener('input', () => {
        w.state.text = ta.value;
        saveState();
    });
    body.querySelector('.font-size-select').addEventListener('change', (e) => {
        w.state.fontSize = parseInt(e.target.value);
        ta.style.fontSize = w.state.fontSize + 'px';
        saveState();
    });
    body.querySelector('.font-color-input').addEventListener('input', (e) => {
        w.state.color = e.target.value;
        ta.style.color = w.state.color;
        saveState();
    });
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// --- Image Box ---
function renderImageBox(body, w) {
    w.state.src = w.state.src || '';

    body.innerHTML = `
        <div class="imagebox-area">
            ${w.state.src
                ? `<img src="${w.state.src}" class="imagebox-preview">`
                : `<div class="imagebox-placeholder" data-id="${w.id}">🖼 點擊上傳圖片</div>`}
            <label class="ctrl-btn" style="cursor:pointer">
                ${w.state.src ? '更換圖片' : '上傳圖片'}
                <input type="file" accept="image/*" hidden data-id="${w.id}" class="img-upload-input">
            </label>
            ${w.state.src ? '<button class="ctrl-btn remove-img-btn">移除圖片</button>' : ''}
        </div>
    `;

    const fileInput = body.querySelector('.img-upload-input');
    const area = body.querySelector('.imagebox-area');

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            w.state.src = ev.target.result;
            saveState();
            // Re-render
            body.innerHTML = '';
            renderImageBox(body, w);
        };
        reader.readAsDataURL(file);
    });

    const placeholder = body.querySelector('.imagebox-placeholder');
    if (placeholder) {
        placeholder.addEventListener('click', () => fileInput.click());
    }

    const removeBtn = body.querySelector('.remove-img-btn');
    if (removeBtn) {
        removeBtn.addEventListener('click', () => {
            w.state.src = '';
            saveState();
            body.innerHTML = '';
            renderImageBox(body, w);
        });
    }
}

// --- Whiteboard / Excalidraw-like Drawing ---

// === Theme configs ===
const WB_THEMES = {
    chalkboard: {
        name: '黑板',
        canvasBg: 'rgba(45, 74, 62, 0.85)',
        gridColor: 'rgba(255,255,255,0.08)',
        defaultStroke: '#e8e8d0',
        defaultFill: 'transparent',
        textColor: '#e8e8d0',
        selectionColor: '#f1c40f',
    },
    classroom: {
        name: '教室',
        canvasBg: 'transparent',
        gridColor: 'rgba(0,0,0,0.06)',
        defaultStroke: '#1e1e1e',
        defaultFill: 'transparent',
        textColor: '#1e1e1e',
        selectionColor: '#e94560',
    },
    cyberpunk: {
        name: '賽博龐克',
        canvasBg: 'rgba(10, 10, 20, 0.8)',
        gridColor: 'rgba(0,240,255,0.06)',
        defaultStroke: '#00f0ff',
        defaultFill: 'transparent',
        textColor: '#00f0ff',
        selectionColor: '#ff2e97',
    }
};

const WB_STROKE_COLORS = ['#1e1e1e','#e03131','#2f9e44','#1971c2','#f08c00','#6741d9','#ffffff','#e8e8d0','#00f0ff','#ff2e97'];
const WB_FILL_COLORS = ['transparent','#1e1e1e','#e03131','#2f9e44','#1971c2','#f08c00','#6741d9','#ffffff'];

const WHITEBOARD_KEY = 'classroomscreen_global_whiteboard';

let globalWhiteboard = null;
let globalWhiteboardState = {
    elements: [],
    theme: 'classroom',
    showGrid: true,
    strokeColor: '#1e1e1e',
    fillColor: 'transparent',
    strokeWidth: 2,
    active: false
};

function saveGlobalWhiteboardState() {
    localStorage.setItem(WHITEBOARD_KEY, JSON.stringify(globalWhiteboardState));
}

function loadGlobalWhiteboardState() {
    try {
        const saved = localStorage.getItem(WHITEBOARD_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);
            globalWhiteboardState = { ...globalWhiteboardState, ...parsed };
        }
    } catch (e) {
        console.error('Failed to load global whiteboard state:', e);
    }
}

function toggleGlobalWhiteboard(forceState) {
    const btn = document.getElementById('btnToggleWhiteboard');
    const wrapEl = document.getElementById('whiteboardCanvasWrap');
    const canvasEl = document.getElementById('whiteboardCanvas');
    const barEl = document.getElementById('whiteboardBar');

    if (!btn || !wrapEl || !canvasEl || !barEl) return;

    const nextActive = forceState !== undefined ? forceState : !globalWhiteboardState.active;
    globalWhiteboardState.active = nextActive;

    if (nextActive) {
        btn.classList.add('wb-active');
        wrapEl.classList.add('active');
        barEl.classList.add('active');
        
        wrapEl.className = 'wb-canvas-wrap wb-fullpage-wrap active wb-theme-' + globalWhiteboardState.theme;

        if (!globalWhiteboard) {
            barEl.innerHTML = `
                <div class="wb-toolbar">
                    <div class="wb-toolbar-row">
                        <div class="wb-tool-group">
                            <button class="wb-tool-btn active" data-tool="select" title="選取 (V)">🖱</button>
                            <button class="wb-tool-btn" data-tool="pencil" title="手繪 (P)">✏️</button>
                            <button class="wb-tool-btn" data-tool="line" title="直線 (L)">╱</button>
                            <button class="wb-tool-btn" data-tool="arrow" title="箭頭 (A)">→</button>
                            <button class="wb-tool-btn" data-tool="rectangle" title="矩形 (R)">▭</button>
                            <button class="wb-tool-btn" data-tool="ellipse" title="橢圓 (O)">◯</button>
                            <button class="wb-tool-btn" data-tool="text" title="文字 (T)">T</button>
                            <button class="wb-tool-btn" data-tool="eraser" title="橡皮擦 (E)">🧹</button>
                        </div>
                        <div class="wb-separator"></div>
                        <div class="wb-color-row" data-target="stroke">
                            <span class="wb-label">筆</span>
                            ${WB_STROKE_COLORS.map(c => `<div class="wb-color-swatch${c===globalWhiteboardState.strokeColor?' active':''}" data-color="${c}" style="background:${c};${c==='transparent'?'background:repeating-conic-gradient(#ccc 0% 25%,#fff 0% 50%) 50%/10px 10px':''}"></div>`).join('')}
                            <input type="color" class="wb-color-picker" value="${globalWhiteboardState.strokeColor === 'transparent' ? '#000000' : globalWhiteboardState.strokeColor}" data-target="stroke">
                        </div>
                        <div class="wb-separator"></div>
                        <div class="wb-color-row" data-target="fill">
                            <span class="wb-label">填</span>
                            ${WB_FILL_COLORS.map(c => `<div class="wb-color-swatch${c===globalWhiteboardState.fillColor?' active':''}" data-color="${c}" style="background:${c};${c==='transparent'?'background:repeating-conic-gradient(#ccc 0% 25%,#fff 0% 50%) 50%/10px 10px':''}"></div>`).join('')}
                            <input type="color" class="wb-color-picker" value="${globalWhiteboardState.fillColor === 'transparent' ? '#ffffff' : globalWhiteboardState.fillColor}" data-target="fill">
                        </div>
                    </div>
                    <div class="wb-toolbar-row">
                        <div class="wb-tool-group">
                            <button class="wb-stroke-btn${globalWhiteboardState.strokeWidth===1?' active':''}" data-sw="1" title="細"><svg viewBox="0 0 20 6"><line x1="2" y1="3" x2="18" y2="3" stroke="currentColor" stroke-width="1"/></svg></button>
                            <button class="wb-stroke-btn${globalWhiteboardState.strokeWidth===2?' active':''}" data-sw="2" title="中"><svg viewBox="0 0 20 6"><line x1="2" y1="3" x2="18" y2="3" stroke="currentColor" stroke-width="2.5"/></svg></button>
                            <button class="wb-stroke-btn${globalWhiteboardState.strokeWidth===4?' active':''}" data-sw="4" title="粗"><svg viewBox="0 0 20 6"><line x1="2" y1="3" x2="18" y2="3" stroke="currentColor" stroke-width="4"/></svg></button>
                        </div>
                        <div class="wb-separator"></div>
                        <div class="wb-tool-group">
                            <button class="wb-tool-btn" data-action="undo" title="復原 (Ctrl+Z)">↩</button>
                            <button class="wb-tool-btn" data-action="redo" title="重做 (Ctrl+Y)">↪</button>
                        </div>
                        <div class="wb-separator"></div>
                        <button class="wb-tool-btn${globalWhiteboardState.showGrid?' active':''}" data-action="grid" title="網格">⊞</button>
                        <button class="wb-tool-btn" data-action="clear" title="清除">🗑</button>
                        <button class="wb-tool-btn" data-action="export" title="匯出 PNG">💾</button>
                        <div class="wb-separator"></div>
                        <div class="wb-theme-switch">
                            <button class="wb-theme-btn${globalWhiteboardState.theme==='chalkboard'?' active':''}" data-theme="chalkboard">🖤 黑板</button>
                            <button class="wb-theme-btn${globalWhiteboardState.theme==='classroom'?' active':''}" data-theme="classroom">📐 教室</button>
                            <button class="wb-theme-btn${globalWhiteboardState.theme==='cyberpunk'?' active':''}" data-theme="cyberpunk">⚡ 賽博</button>
                        </div>
                        <div class="wb-separator"></div>
                        <button class="wb-close-btn" id="btnCloseWhiteboard" title="關閉大白板">✕</button>
                    </div>
                </div>
            `;
            globalWhiteboard = new ExcaliBoard(canvasEl, globalWhiteboardState, barEl);
        } else {
            globalWhiteboard.syncUIState();
            globalWhiteboard.resizeAndRedraw();
        }
    } else {
        btn.classList.remove('wb-active');
        wrapEl.classList.remove('active');
        barEl.classList.remove('active');
        if (globalWhiteboard) {
            const wrap = canvasEl.parentElement;
            const existing = wrap.querySelector('.wb-text-input');
            if (existing) existing.remove();
        }
    }
    saveGlobalWhiteboardState();
}

// === ExcaliBoard Class ===
class ExcaliBoard {
    constructor(canvasEl, w, body) {
        this.canvas = canvasEl;
        this.ctx = canvasEl.getContext('2d');
        this.w = w;
        this.body = body;
        this.rc = rough.canvas(canvasEl);

        this.tool = 'select';
        this.drawing = false;
        this.currentElement = null;
        this.selectedId = null;
        this.dragOffset = null;
        this.resizeHandle = null;

        // Initialize elements and options
        if (!w.elements) w.elements = [];
        if (!w.theme) w.theme = 'classroom';
        if (w.showGrid === undefined) w.showGrid = true;
        if (!w.strokeColor) w.strokeColor = WB_THEMES[w.theme].defaultStroke;
        if (!w.fillColor) w.fillColor = 'transparent';
        if (!w.strokeWidth) w.strokeWidth = 2;

        this.historyStack = [JSON.parse(JSON.stringify(w.elements))];
        this.redoStack = [];
        this.historyLimit = 50;

        // Migrate old drawingData
        if (w.drawingData && (!w.elements || w.elements.length === 0)) {
            this._legacyImage = new Image();
            this._legacyImage.src = w.drawingData;
            this._legacyImage.onload = () => this.redrawAll();
            delete w.drawingData;
        }

        this._resizeCanvas();
        this._setupResizeObserver();
        this._setupEvents();
        this._setupToolbar();
        this.redrawAll();
    }

    get theme() { return WB_THEMES[this.w.theme] || WB_THEMES.classroom; }
    get elements() { return this.w.elements; }

    _genId() { return 'el_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,6); }

    _resizeCanvas() {
        const wrap = this.canvas.parentElement;
        if (!wrap) {
            console.warn("ExcaliBoard: Parent element not found!");
            return;
        }
        const dpr = window.devicePixelRatio || 1;
        const w = wrap.clientWidth;
        const h = wrap.clientHeight;
        console.log("ExcaliBoard _resizeCanvas called:", { w, h, dpr });
        if (w < 10 || h < 10) {
            console.warn("ExcaliBoard: Wrap size too small, skipping resize!");
            return;
        }
        this.canvas.width = w * dpr;
        this.canvas.height = h * dpr;
        this.canvas.style.width = w + 'px';
        this.canvas.style.height = h + 'px';
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this.displayW = w;
        this.displayH = h;
    }

    _setupResizeObserver() {
        this._ro = new ResizeObserver(() => {
            console.log("ExcaliBoard ResizeObserver triggered");
            this._resizeCanvas();
            this.redrawAll();
        });
        this._ro.observe(this.canvas.parentElement);
    }

    // ---- Drawing ----
    redrawAll() {
        const ctx = this.ctx;
        const w = this.displayW;
        const h = this.displayH;
        if (!w || !h) return;

        // Clear canvas
        ctx.clearRect(0, 0, w, h);

        // Background
        if (this.theme.canvasBg && this.theme.canvasBg !== 'transparent') {
            ctx.fillStyle = this.theme.canvasBg;
            ctx.fillRect(0, 0, w, h);
        }

        // Legacy image
        if (this._legacyImage && this._legacyImage.complete) {
            ctx.globalAlpha = 0.5;
            ctx.drawImage(this._legacyImage, 0, 0, w, h);
            ctx.globalAlpha = 1;
        }

        // Grid
        if (this.w.showGrid) {
            this._drawGrid(ctx, w, h);
        }

        // Elements
        for (const el of this.elements) {
            this._drawElement(el);
        }

        // Current drawing element (preview)
        if (this.currentElement) {
            this._drawElement(this.currentElement);
        }

        // Selection
        if (this.selectedId) {
            const sel = this.elements.find(e => e.id === this.selectedId);
            if (sel) this._drawSelection(sel);
        }
    }

    _drawGrid(ctx, w, h) {
        const spacing = 20;
        ctx.fillStyle = this.theme.gridColor;
        for (let x = spacing; x < w; x += spacing) {
            for (let y = spacing; y < h; y += spacing) {
                ctx.beginPath();
                ctx.arc(x, y, 1, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    _getRoughOptions(el) {
        const opts = {
            stroke: el.strokeColor,
            strokeWidth: el.strokeWidth,
            roughness: 1.2,
            bowing: 1,
        };
        if (el.fillColor && el.fillColor !== 'transparent') {
            opts.fill = el.fillColor;
            opts.fillStyle = el.fillStyle || 'hachure';
            opts.fillWeight = el.strokeWidth * 0.5;
            opts.hachureGap = el.strokeWidth * 4;
        }
        if (el.strokeStyle === 'dashed') {
            opts.strokeLineDash = [8, 4];
        } else if (el.strokeStyle === 'dotted') {
            opts.strokeLineDash = [2, 4];
        }
        return opts;
    }

    _drawElement(el) {
        const ctx = this.ctx;
        const opts = this._getRoughOptions(el);

        switch (el.type) {
            case 'pencil': {
                if (!el.points || el.points.length < 2) return;
                const absPoints = el.points.map(p => [p[0] + el.x, p[1] + el.y]);
                try {
                    this.rc.linearPath(absPoints, { ...opts, fillStyle: 'solid', fill: undefined });
                } catch(e) {
                    ctx.beginPath();
                    ctx.strokeStyle = el.strokeColor;
                    ctx.lineWidth = el.strokeWidth;
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                    absPoints.forEach((p, i) => i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]));
                    ctx.stroke();
                }
                break;
            }
            case 'line': {
                this.rc.line(el.x, el.y, el.x + el.width, el.y + el.height, opts);
                break;
            }
            case 'arrow': {
                const x1 = el.x, y1 = el.y, x2 = el.x + el.width, y2 = el.y + el.height;
                this.rc.line(x1, y1, x2, y2, opts);
                const angle = Math.atan2(y2 - y1, x2 - x1);
                const headLen = Math.max(12, el.strokeWidth * 5);
                const a1 = angle - Math.PI / 6;
                const a2 = angle + Math.PI / 6;
                this.rc.line(x2, y2, x2 - headLen * Math.cos(a1), y2 - headLen * Math.sin(a1), opts);
                this.rc.line(x2, y2, x2 - headLen * Math.cos(a2), y2 - headLen * Math.sin(a2), opts);
                break;
            }
            case 'rectangle': {
                this.rc.rectangle(el.x, el.y, el.width, el.height, opts);
                break;
            }
            case 'ellipse': {
                this.rc.ellipse(el.x + el.width / 2, el.y + el.height / 2, Math.abs(el.width), Math.abs(el.height), opts);
                break;
            }
            case 'text': {
                ctx.save();
                ctx.font = `${el.fontSize || 18}px 'Noto Sans TC', sans-serif`;
                ctx.fillStyle = el.strokeColor || this.theme.textColor;
                ctx.textBaseline = 'top';
                const lines = (el.text || '').split('\n');
                const lh = (el.fontSize || 18) * 1.3;
                lines.forEach((line, i) => {
                    ctx.fillText(line, el.x, el.y + i * lh);
                });
                ctx.restore();
                break;
            }
        }
    }

    _drawSelection(el) {
        const ctx = this.ctx;
        const bounds = this._getBounds(el);
        if (!bounds) return;
        const pad = 6;
        const x = bounds.x - pad, y = bounds.y - pad;
        const w = bounds.w + pad * 2, h = bounds.h + pad * 2;

        ctx.save();
        ctx.strokeStyle = this.theme.selectionColor;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 3]);
        ctx.strokeRect(x, y, w, h);
        ctx.setLineDash([]);

        const hs = 7;
        ctx.fillStyle = this.theme.selectionColor;
        const handles = this._getHandlePositions(x, y, w, h);
        handles.forEach(hp => {
            ctx.fillRect(hp.x - hs/2, hp.y - hs/2, hs, hs);
        });
        ctx.restore();
    }

    _getHandlePositions(x, y, w, h) {
        return [
            { x: x, y: y, cursor: 'nwse-resize', pos: 'tl' },
            { x: x + w/2, y: y, cursor: 'ns-resize', pos: 'tc' },
            { x: x + w, y: y, cursor: 'nesw-resize', pos: 'tr' },
            { x: x, y: y + h/2, cursor: 'ew-resize', pos: 'ml' },
            { x: x + w, y: y + h/2, cursor: 'ew-resize', pos: 'mr' },
            { x: x, y: y + h, cursor: 'nesw-resize', pos: 'bl' },
            { x: x + w/2, y: y + h, cursor: 'ns-resize', pos: 'bc' },
            { x: x + w, y: y + h, cursor: 'nwse-resize', pos: 'br' },
        ];
    }

    _getBounds(el) {
        switch (el.type) {
            case 'pencil': {
                if (!el.points || el.points.length === 0) return null;
                let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                el.points.forEach(p => {
                    const px = p[0] + el.x, py = p[1] + el.y;
                    if (px < minX) minX = px;
                    if (py < minY) minY = py;
                    if (px > maxX) maxX = px;
                    if (py > maxY) maxY = py;
                });
                return { x: minX, y: minY, w: maxX - minX || 1, h: maxY - minY || 1 };
            }
            case 'line':
            case 'arrow': {
                const x1 = el.x, y1 = el.y;
                const x2 = el.x + el.width, y2 = el.y + el.height;
                return {
                    x: Math.min(x1, x2), y: Math.min(y1, y2),
                    w: Math.abs(el.width) || 1, h: Math.abs(el.height) || 1
                };
            }
            case 'text': {
                const fontSize = el.fontSize || 18;
                const lines = (el.text || '').split('\n');
                const lh = fontSize * 1.3;
                const maxLineLen = Math.max(...lines.map(l => l.length));
                const approxW = maxLineLen * fontSize * 0.6;
                return { x: el.x, y: el.y, w: approxW || 60, h: lines.length * lh || lh };
            }
            default: {
                return {
                    x: Math.min(el.x, el.x + el.width),
                    y: Math.min(el.y, el.y + el.height),
                    w: Math.abs(el.width) || 1,
                    h: Math.abs(el.height) || 1
                };
            }
        }
    }

    _hitTest(mx, my) {
        for (let i = this.elements.length - 1; i >= 0; i--) {
            const el = this.elements[i];
            if (this._hitElement(el, mx, my)) return el;
        }
        return null;
    }

    _hitElement(el, mx, my) {
        const tolerance = 8;
        switch (el.type) {
            case 'pencil': {
                if (!el.points) return false;
                for (const p of el.points) {
                    const dx = (p[0] + el.x) - mx, dy = (p[1] + el.y) - my;
                    if (Math.sqrt(dx*dx + dy*dy) < tolerance + el.strokeWidth) return true;
                }
                return false;
            }
            case 'line':
            case 'arrow': {
                return this._pointToSegmentDist(mx, my, el.x, el.y, el.x + el.width, el.y + el.height) < tolerance + el.strokeWidth;
            }
            case 'text': {
                const b = this._getBounds(el);
                return b && mx >= b.x - 4 && mx <= b.x + b.w + 4 && my >= b.y - 4 && my <= b.y + b.h + 4;
            }
            default: {
                const b = this._getBounds(el);
                if (!b) return false;
                const inside = mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h;
                if (el.fillColor && el.fillColor !== 'transparent') return inside;
                const nearLeft = Math.abs(mx - b.x) < tolerance && my >= b.y && my <= b.y + b.h;
                const nearRight = Math.abs(mx - (b.x + b.w)) < tolerance && my >= b.y && my <= b.y + b.h;
                const nearTop = Math.abs(my - b.y) < tolerance && mx >= b.x && mx <= b.x + b.w;
                const nearBottom = Math.abs(my - (b.y + b.h)) < tolerance && mx >= b.x && mx <= b.x + b.w;
                return nearLeft || nearRight || nearTop || nearBottom;
            }
        }
    }

    _pointToSegmentDist(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1, dy = y2 - y1;
        const lenSq = dx*dx + dy*dy;
        if (lenSq === 0) return Math.sqrt((px-x1)**2 + (py-y1)**2);
        let t = ((px-x1)*dx + (py-y1)*dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        const cx = x1 + t*dx, cy = y1 + t*dy;
        return Math.sqrt((px-cx)**2 + (py-cy)**2);
    }

    _hitHandle(mx, my) {
        if (!this.selectedId) return null;
        const el = this.elements.find(e => e.id === this.selectedId);
        if (!el) return null;
        const bounds = this._getBounds(el);
        if (!bounds) return null;
        const pad = 6;
        const handles = this._getHandlePositions(bounds.x - pad, bounds.y - pad, bounds.w + pad*2, bounds.h + pad*2);
        for (const h of handles) {
            if (Math.abs(mx - h.x) < 6 && Math.abs(my - h.y) < 6) return h;
        }
        return null;
    }

    pushHistory() {
        const snapshot = JSON.parse(JSON.stringify(this.elements));
        this.historyStack.push(snapshot);
        if (this.historyStack.length > this.historyLimit) this.historyStack.shift();
        this.redoStack = [];
        this._save();
    }

    undo() {
        if (this.historyStack.length <= 1) return;
        const current = this.historyStack.pop();
        this.redoStack.push(current);
        this.w.elements = JSON.parse(JSON.stringify(this.historyStack[this.historyStack.length - 1]));
        this.selectedId = null;
        this.redrawAll();
        this._save();
    }

    redo() {
        if (this.redoStack.length === 0) return;
        const snapshot = this.redoStack.pop();
        this.historyStack.push(snapshot);
        this.w.elements = JSON.parse(JSON.stringify(snapshot));
        this.selectedId = null;
        this.redrawAll();
        this._save();
    }

    _save() { saveGlobalWhiteboardState(); }

    _getPos(e) {
        const rect = this.canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return {
            x: clientX - rect.left,
            y: clientY - rect.top
        };
    }

    _setupEvents() {
        console.log("ExcaliBoard: Setting up canvas event listeners");
        this.canvas.addEventListener('mousedown', e => {
            console.log("ExcaliBoard canvas mousedown event");
            this._onPointerDown(e);
        });
        this.canvas.addEventListener('mousemove', e => this._onPointerMove(e));
        this.canvas.addEventListener('mouseup', e => this._onPointerUp(e));
        this.canvas.addEventListener('mouseleave', e => { if (this.drawing) this._onPointerUp(e); });

        this.canvas.addEventListener('touchstart', e => {
            console.log("ExcaliBoard canvas touchstart event");
            e.preventDefault();
            this._onPointerDown(e);
        }, { passive: false });
        this.canvas.addEventListener('touchmove', e => { e.preventDefault(); this._onPointerMove(e); }, { passive: false });
        this.canvas.addEventListener('touchend', e => { this._onPointerUp(e); });

        this._keyHandler = (e) => {
            if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;
            if (e.ctrlKey && e.key === 'z') { e.preventDefault(); this.undo(); }
            if (e.ctrlKey && e.key === 'y') { e.preventDefault(); this.redo(); }
            if ((e.key === 'Delete' || e.key === 'Backspace') && this.selectedId) {
                e.preventDefault();
                this.w.elements = this.elements.filter(el => el.id !== this.selectedId);
                this.selectedId = null;
                this.pushHistory();
                this.redrawAll();
            }
            const keyMap = { v: 'select', p: 'pencil', l: 'line', a: 'arrow', r: 'rectangle', o: 'ellipse', t: 'text', e: 'eraser' };
            if (!e.ctrlKey && !e.altKey && keyMap[e.key]) {
                this._setTool(keyMap[e.key]);
            }
        };
        document.addEventListener('keydown', this._keyHandler);
    }

    _onPointerDown(e) {
        const pos = this._getPos(e);
        const mx = pos.x, my = pos.y;
        console.log("ExcaliBoard _onPointerDown:", { tool: this.tool, mx, my, pos });

        switch (this.tool) {
            case 'select': {
                const handle = this._hitHandle(mx, my);
                if (handle) {
                    this.resizeHandle = handle;
                    this._resizeStartEl = JSON.parse(JSON.stringify(this.elements.find(el => el.id === this.selectedId)));
                    this._resizeStartPos = { x: mx, y: my };
                    this.drawing = true;
                    return;
                }
                const hit = this._hitTest(mx, my);
                if (hit) {
                    this.selectedId = hit.id;
                    this.dragOffset = { x: mx - hit.x, y: my - hit.y };
                    this.drawing = true;
                    this._wasDragged = false;
                } else {
                    this.selectedId = null;
                }
                this.redrawAll();
                break;
            }
            case 'pencil': {
                this.drawing = true;
                this.currentElement = {
                    id: this._genId(), type: 'pencil',
                    x: mx, y: my, width: 0, height: 0,
                    points: [[0, 0]],
                    strokeColor: this.w.strokeColor,
                    fillColor: 'transparent',
                    strokeWidth: this.w.strokeWidth,
                    strokeStyle: 'solid', fillStyle: 'hachure'
                };
                break;
            }
            case 'line':
            case 'arrow':
            case 'rectangle':
            case 'ellipse': {
                this.drawing = true;
                this.currentElement = {
                    id: this._genId(), type: this.tool,
                    x: mx, y: my, width: 0, height: 0,
                    strokeColor: this.w.strokeColor,
                    fillColor: this.w.fillColor,
                    strokeWidth: this.w.strokeWidth,
                    strokeStyle: 'solid', fillStyle: 'hachure'
                };
                break;
            }
            case 'text': {
                this._startTextInput(mx, my);
                break;
            }
            case 'eraser': {
                const hit2 = this._hitTest(mx, my);
                if (hit2) {
                    this.w.elements = this.elements.filter(el => el.id !== hit2.id);
                    if (this.selectedId === hit2.id) this.selectedId = null;
                    this.pushHistory();
                    this.redrawAll();
                }
                break;
            }
        }
    }

    _onPointerMove(e) {
        if (!this.drawing) return;
        const pos = this._getPos(e);
        const mx = pos.x, my = pos.y;

        if (this.tool === 'select') {
            if (this.resizeHandle && this._resizeStartEl) {
                this._doResize(mx, my);
                this.redrawAll();
                return;
            }
            if (this.selectedId && this.dragOffset) {
                const el = this.elements.find(el => el.id === this.selectedId);
                if (el) {
                    el.x = mx - this.dragOffset.x;
                    el.y = my - this.dragOffset.y;
                    this._wasDragged = true;
                    this.redrawAll();
                }
            }
        } else if (this.tool === 'pencil' && this.currentElement) {
            const relX = mx - this.currentElement.x;
            const relY = my - this.currentElement.y;
            this.currentElement.points.push([relX, relY]);
            this.redrawAll();
        } else if (this.currentElement) {
            this.currentElement.width = mx - this.currentElement.x;
            this.currentElement.height = my - this.currentElement.y;
            this.redrawAll();
        }
    }

    _onPointerUp(e) {
        if (!this.drawing) return;
        this.drawing = false;

        if (this.tool === 'select') {
            if (this.resizeHandle) {
                this.resizeHandle = null;
                this._resizeStartEl = null;
                this._resizeStartPos = null;
                this.pushHistory();
                this.redrawAll();
                return;
            }
            if (this._wasDragged) {
                this.pushHistory();
            }
            this.dragOffset = null;
            return;
        }

        if (this.currentElement) {
            let shouldAdd = true;
            if (this.currentElement.type === 'pencil') {
                shouldAdd = this.currentElement.points && this.currentElement.points.length > 2;
            } else if (this.currentElement.type !== 'text') {
                shouldAdd = Math.abs(this.currentElement.width) > 2 || Math.abs(this.currentElement.height) > 2;
            }

            if (shouldAdd) {
                this.elements.push(this.currentElement);
                this.pushHistory();
            }
            this.currentElement = null;
            this.redrawAll();
        }
    }

    _doResize(mx, my) {
        const el = this.elements.find(e => e.id === this.selectedId);
        if (!el || !this._resizeStartEl) return;
        const start = this._resizeStartEl;
        const dx = mx - this._resizeStartPos.x;
        const dy = my - this._resizeStartPos.y;
        const pos = this.resizeHandle.pos;

        if (el.type === 'pencil') {
            const b = this._getBounds(start);
            if (!b || b.w < 1 || b.h < 1) return;
            let newW = b.w, newH = b.h, newX = b.x, newY = b.y;
            if (pos.includes('r')) newW = b.w + dx;
            if (pos.includes('l')) { newW = b.w - dx; newX = b.x + dx; }
            if (pos.includes('b')) newH = b.h + dy;
            if (pos.includes('t')) { newH = b.h - dy; newY = b.y + dy; }
            if (newW < 5) newW = 5;
            if (newH < 5) newH = 5;
            const scaleX = newW / b.w, scaleY = newH / b.h;
            el.x = newX;
            el.y = newY;
            el.points = start.points.map(p => {
                const absX = p[0] + start.x;
                const absY = p[1] + start.y;
                const relB = { x: absX - b.x, y: absY - b.y };
                return [newX + relB.x * scaleX - el.x, newY + relB.y * scaleY - el.y];
            });
        } else {
            if (pos.includes('r')) el.width = start.width + dx;
            if (pos.includes('l')) { el.x = start.x + dx; el.width = start.width - dx; }
            if (pos.includes('b')) el.height = start.height + dy;
            if (pos.includes('t')) { el.y = start.y + dy; el.height = start.height - dy; }
        }
    }

    _startTextInput(x, y) {
        const wrap = this.canvas.parentElement;
        const existing = wrap.querySelector('.wb-text-input');
        if (existing) existing.remove();

        const rect = this.canvas.getBoundingClientRect();

        const ta = document.createElement('textarea');
        ta.className = 'wb-text-input';
        ta.style.left = (x + rect.left) + 'px';
        ta.style.top = (y + rect.top) + 'px';
        ta.style.color = this.w.strokeColor;
        ta.style.fontSize = '18px';
        wrap.appendChild(ta);
        ta.focus();

        const finish = () => {
            const text = ta.value.trim();
            if (text) {
                const el = {
                    id: this._genId(), type: 'text',
                    x: x, y: y, width: 0, height: 0,
                    text: text, fontSize: 18,
                    strokeColor: this.w.strokeColor,
                    fillColor: 'transparent',
                    strokeWidth: 1,
                    strokeStyle: 'solid', fillStyle: 'hachure'
                };
                this.elements.push(el);
                this.pushHistory();
            }
            ta.remove();
            this.redrawAll();
        };

        ta.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') { e.preventDefault(); finish(); }
        });
        ta.addEventListener('blur', finish);
    }

    _setTool(tool) {
        this.tool = tool;
        this.selectedId = null;
        this.body.querySelectorAll('.wb-tool-group .wb-tool-btn[data-tool]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tool === tool);
        });
        const cursorMap = { select: 'cursor-pointer', pencil: '', line: '', arrow: '', rectangle: '', ellipse: '', text: 'cursor-text', eraser: '' };
        this.canvas.className = 'wb-fullpage-canvas ' + (cursorMap[tool] || '');
        this.redrawAll();
    }

    syncUIState() {
        this.body.querySelectorAll('.wb-theme-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.theme === this.w.theme);
        });
        this.body.querySelectorAll('.wb-color-row[data-target="stroke"] .wb-color-swatch').forEach(sw => {
            sw.classList.toggle('active', sw.dataset.color === this.w.strokeColor);
        });
        this.body.querySelectorAll('.wb-color-row[data-target="fill"] .wb-color-swatch').forEach(sw => {
            sw.classList.toggle('active', sw.dataset.color === this.w.fillColor);
        });
        this.body.querySelectorAll('.wb-stroke-btn').forEach(btn => {
            btn.classList.toggle('active', parseInt(btn.dataset.sw) === this.w.strokeWidth);
        });
        this.body.querySelector('[data-action="grid"]')?.classList.toggle('active', this.w.showGrid);
    }

    resizeAndRedraw() {
        this._resizeCanvas();
        this.redrawAll();
    }

    _setupToolbar() {
        this.body.querySelectorAll('.wb-tool-btn[data-tool]').forEach(btn => {
            btn.addEventListener('click', () => this._setTool(btn.dataset.tool));
        });

        this.body.querySelectorAll('.wb-color-row[data-target="stroke"] .wb-color-swatch').forEach(sw => {
            sw.addEventListener('click', () => {
                this.w.strokeColor = sw.dataset.color;
                this.body.querySelectorAll('.wb-color-row[data-target="stroke"] .wb-color-swatch').forEach(s => s.classList.remove('active'));
                sw.classList.add('active');
                this._save();
            });
        });
        this.body.querySelector('.wb-color-picker[data-target="stroke"]')?.addEventListener('input', (e) => {
            this.w.strokeColor = e.target.value;
            this.body.querySelectorAll('.wb-color-row[data-target="stroke"] .wb-color-swatch').forEach(s => s.classList.remove('active'));
            this._save();
        });

        this.body.querySelectorAll('.wb-color-row[data-target="fill"] .wb-color-swatch').forEach(sw => {
            sw.addEventListener('click', () => {
                this.w.fillColor = sw.dataset.color;
                this.body.querySelectorAll('.wb-color-row[data-target="fill"] .wb-color-swatch').forEach(s => s.classList.remove('active'));
                sw.classList.add('active');
                this._save();
            });
        });
        this.body.querySelector('.wb-color-picker[data-target="fill"]')?.addEventListener('input', (e) => {
            this.w.fillColor = e.target.value;
            this.body.querySelectorAll('.wb-color-row[data-target="fill"] .wb-color-swatch').forEach(s => s.classList.remove('active'));
            this._save();
        });

        this.body.querySelectorAll('.wb-stroke-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.w.strokeWidth = parseInt(btn.dataset.sw);
                this.body.querySelectorAll('.wb-stroke-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this._save();
            });
        });

        this.body.querySelector('[data-action="undo"]')?.addEventListener('click', () => this.undo());
        this.body.querySelector('[data-action="redo"]')?.addEventListener('click', () => this.redo());

        this.body.querySelector('[data-action="grid"]')?.addEventListener('click', (e) => {
            this.w.showGrid = !this.w.showGrid;
            e.currentTarget.classList.toggle('active', this.w.showGrid);
            this.redrawAll();
            this._save();
        });

        this.body.querySelector('[data-action="clear"]')?.addEventListener('click', () => {
            showConfirm('確定要清除白板嗎？', () => {
                this.w.elements = [];
                this.selectedId = null;
                this._legacyImage = null;
                this.pushHistory();
                this.redrawAll();
            });
        });

        this.body.querySelector('[data-action="export"]')?.addEventListener('click', () => {
            const link = document.createElement('a');
            link.download = 'whiteboard.png';
            link.href = this.canvas.toDataURL();
            link.click();
        });

        this.body.querySelectorAll('.wb-theme-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const theme = btn.dataset.theme;
                this.w.theme = theme;
                this.w.strokeColor = WB_THEMES[theme].defaultStroke;
                const wrap = this.canvas.parentElement;
                wrap.className = 'wb-canvas-wrap wb-fullpage-wrap active wb-theme-' + theme;
                this.body.querySelectorAll('.wb-theme-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.body.querySelectorAll('.wb-color-row[data-target="stroke"] .wb-color-swatch').forEach(s => {
                    s.classList.toggle('active', s.dataset.color === this.w.strokeColor);
                });
                this.redrawAll();
                this._save();
            });
        });

        this.body.querySelector('#btnCloseWhiteboard')?.addEventListener('click', () => {
            toggleGlobalWhiteboard(false);
        });
    }

    destroy() {
        if (this._ro) this._ro.disconnect();
        if (this._keyHandler) document.removeEventListener('keydown', this._keyHandler);
    }
}

// --- Random Name Picker ---
function renderPicker(body, w) {
    w.state.names = w.state.names || '王小明\n張大華\n李小美\n陳大同\n林小芬';
    w.state.result = w.state.result || '';

    body.innerHTML = `
        <div class="picker-result-big" id="pr_${w.id}">${w.state.result || '準備好了嗎？'}</div>
        <div class="ctrl-row">
            <button class="ctrl-btn" data-action="pick">🎲 抽一個</button>
            <button class="ctrl-btn" data-action="reset">重設</button>
            <button class="ctrl-btn" data-action="manage">📋 管理名單</button>
        </div>
        <div class="name-area">
            <textarea rows="4" placeholder="每行一個名字..." id="nta_${w.id}">${w.state.names}</textarea>
        </div>
    `;

    const resultEl = body.querySelector(`#pr_${w.id}`);
    const nameTA = body.querySelector(`#nta_${w.id}`);

    nameTA.addEventListener('input', () => {
        w.state.names = nameTA.value;
        saveState();
    });

    body.querySelector('[data-action="pick"]').addEventListener('click', () => {
        const names = nameTA.value.split('\n').map(n => n.trim()).filter(n => n.length > 0);
        if (names.length === 0) { resultEl.textContent = '請先輸入名單！'; return; }
        if (w._pickerInterval) clearInterval(w._pickerInterval);

        let count = 0;
        const total = 15 + Math.floor(Math.random() * 10);
        w._pickerInterval = setInterval(() => {
            const rn = names[Math.floor(Math.random() * names.length)];
            resultEl.textContent = rn;
            resultEl.style.color = `hsl(${Math.random()*360},70%,60%)`;
            count++;
            if (count >= total) {
                clearInterval(w._pickerInterval);
                const final = names[Math.floor(Math.random() * names.length)];
                resultEl.textContent = '🎉 ' + final;
                resultEl.style.color = 'var(--accent)';
                w.state.result = '🎉 ' + final;
                saveState();
            }
        }, 70);
    });

    body.querySelector('[data-action="reset"]').addEventListener('click', () => {
        if (w._pickerInterval) clearInterval(w._pickerInterval);
        resultEl.textContent = '準備好了嗎？';
        resultEl.style.color = 'var(--accent)';
        w.state.result = '';
        saveState();
    });

    body.querySelector('[data-action="manage"]').addEventListener('click', () => {
        openNameManager((names) => {
            nameTA.value = names;
            w.state.names = names;
            saveState();
        });
    });
}

// --- Traffic Light ---
function renderTraffic(body, w) {
    w.state.active = w.state.active || 'red';

    body.innerHTML = `
        <div class="traffic-light">
            <div class="light red ${w.state.active==='red'?'active':''}" data-color="red"></div>
            <div class="light yellow ${w.state.active==='yellow'?'active':''}" data-color="yellow"></div>
            <div class="light green ${w.state.active==='green'?'active':''}" data-color="green"></div>
        </div>
        <div class="traffic-label" id="trl_${w.id}">${getTrafficLabel(w.state.active)}</div>
        <div class="traffic-buttons">
            <button class="traffic-btn" data-color="red">🔴 停止</button>
            <button class="traffic-btn" data-color="yellow">🟡 注意</button>
            <button class="traffic-btn" data-color="green">🟢 進行</button>
        </div>
    `;

    const label = body.querySelector(`#trl_${w.id}`);

    function setColor(c) {
        w.state.active = c;
        body.querySelectorAll('.light').forEach(l => l.classList.remove('active'));
        body.querySelector(`.light[data-color="${c}"]`).classList.add('active');
        label.textContent = getTrafficLabel(c);
        saveState();
    }

    body.querySelectorAll('.light').forEach(l => {
        l.addEventListener('click', () => setColor(l.dataset.color));
    });
    body.querySelectorAll('.traffic-btn').forEach(b => {
        b.addEventListener('click', () => setColor(b.dataset.color));
    });
}

function getTrafficLabel(c) {
    const map = { red: '🤫 安靜工作', yellow: '⚠️ 準備中...', green: '💬 可以討論' };
    return map[c] || '';
}

// --- Work Symbols ---
function renderSymbols(body, w) {
    w.state.active = w.state.active || 'silence';

    const symbols = [
        { id: 'silence', icon: '🤫', label: '安靜' },
        { id: 'whisper', icon: '🤐', label: '悄悄話' },
        { id: 'ask', icon: '🙋', label: '發問' },
        { id: 'neighbor', icon: '👥', label: '鄰座討論' },
        { id: 'group', icon: '👨‍👩‍👧‍👦', label: '小組討論' },
        { id: 'work', icon: '✏️', label: '作業中' },
        { id: 'test', icon: '📝', label: '考試中' },
        { id: 'read', icon: '📖', label: '閱讀' },
        { id: 'listen', icon: '👂', label: '聆聽' },
        { id: 'clean', icon: '🧹', label: '收拾' },
        { id: 'restroom', icon: '🚻', label: '廁所' },
        { id: 'drink', icon: '💧', label: '喝水' }
    ];

    const activeSymbol = symbols.find(s => s.id === w.state.active) || symbols[0];

    body.innerHTML = `
        <div class="symbols-grid">
            ${symbols.map(s => `
                <button class="symbol-btn ${s.id===w.state.active?'active':''}" data-symbol="${s.id}">${s.icon}<br>${s.label}</button>
            `).join('')}
        </div>
        <div class="active-symbol-display" id="asd_${w.id}">${activeSymbol.icon} ${activeSymbol.label}</div>
    `;

    const display = body.querySelector(`#asd_${w.id}`);

    body.querySelectorAll('.symbol-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            w.state.active = btn.dataset.symbol;
            body.querySelectorAll('.symbol-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const s = symbols.find(x => x.id === w.state.active);
            if (s) display.textContent = `${s.icon} ${s.label}`;
            saveState();
        });
    });
}

// --- QR Code ---
function renderQRCode(body, w) {
    w.state.url = w.state.url || 'https://';

    body.innerHTML = `
        <div class="url-input-area">
            <input type="text" id="qri_${w.id}" value="${escapeHtml(w.state.url)}" placeholder="輸入網址...">
            <button class="ctrl-btn" data-action="generate">產生</button>
        </div>
        <div class="qrcode-display" id="qrd_${w.id}">
            ${w.state.url && w.state.url !== 'https://' ? '' : '<span style="color:#999">QR Code</span>'}
        </div>
        <div class="qr-url-text" id="qru_${w.id}">${escapeHtml(w.state.url !== 'https://' ? w.state.url : '')}</div>
    `;

    const urlInput = body.querySelector(`#qri_${w.id}`);
    const qrDisplay = body.querySelector(`#qrd_${w.id}`);
    const qrText = body.querySelector(`#qru_${w.id}`);

    function genQR() {
        const url = urlInput.value.trim();
        if (!url || url === 'https://') return;
        w.state.url = url;
        qrText.textContent = url;
        qrDisplay.innerHTML = '';
        new QRCode(qrDisplay, {
            text: url,
            width: 160,
            height: 160,
            colorDark: '#1a1a2e',
            colorLight: '#ffffff'
        });
        saveState();
    }

    body.querySelector('[data-action="generate"]').addEventListener('click', genQR);
    urlInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') genQR(); });

    // Generate on render if URL exists
    if (w.state.url && w.state.url !== 'https://') {
        setTimeout(genQR, 100);
    }
}

// --- Noise Monitor ---
function renderNoise(body, w) {
    w.state.sensitivity = w.state.sensitivity || 5;
    w.state.threshold = w.state.threshold || 70;
    w.state.active = false;

    body.innerHTML = `
        <div class="noise-meter">
            <div class="noise-bar-container">
                <div class="noise-bar" id="nb_${w.id}"></div>
                <div class="noise-threshold" id="nth_${w.id}" style="left:${w.state.threshold}%"></div>
            </div>
            <div class="noise-level" id="nl_${w.id}">-- dB</div>
        </div>
        <div class="noise-status" id="ns_${w.id}">等待麥克風權限...</div>
        <div class="noise-controls">
            <button class="ctrl-btn" data-action="start">🎤 開始</button>
            <button class="ctrl-btn" data-action="stop">🔇 停止</button>
            <input type="range" min="1" max="10" value="${w.state.sensitivity}" title="靈敏度" id="nsens_${w.id}">
            <label>靈敏度</label>
            <input type="range" min="10" max="100" value="${w.state.threshold}" title="閾值" id="nthresh_${w.id}">
            <label>閾值</label>
        </div>
    `;

    let audioContext, analyser, micStream, interval;
    const noiseBar = body.querySelector(`#nb_${w.id}`);
    const noiseLevel = body.querySelector(`#nl_${w.id}`);
    const noiseStatus = body.querySelector(`#ns_${w.id}`);
    const noiseThresh = body.querySelector(`#nth_${w.id}`);
    const sensSlider = body.querySelector(`#nsens_${w.id}`);
    const threshSlider = body.querySelector(`#nthresh_${w.id}`);
    const widgetEl = body.closest('.widget');

    sensSlider.addEventListener('input', () => { w.state.sensitivity = parseInt(sensSlider.value); });
    threshSlider.addEventListener('input', () => {
        w.state.threshold = parseInt(threshSlider.value);
        noiseThresh.style.left = w.state.threshold + '%';
    });

    body.querySelector('[data-action="start"]').addEventListener('click', async () => {
        try {
            micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            analyser = audioContext.createAnalyser();
            analyser.fftSize = 256;
            const source = audioContext.createMediaStreamSource(micStream);
            source.connect(analyser);
            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            w.state.active = true;

            noiseStatus.textContent = '監聽中...';
            noiseStatus.style.color = 'var(--green)';

            interval = setInterval(() => {
                analyser.getByteFrequencyData(dataArray);
                const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
                const sens = parseInt(sensSlider.value) / 5;
                const level = Math.min(100, avg * sens);

                noiseBar.style.width = level + '%';
                noiseLevel.textContent = Math.round(level * 0.9) + ' dB';

                if (level > w.state.threshold) {
                    noiseLevel.style.color = 'var(--red)';
                    if (widgetEl) widgetEl.classList.add('noise-warning');
                    noiseStatus.textContent = '⚠️ 太吵了！';
                    noiseStatus.style.color = 'var(--red)';
                } else if (level > 40) {
                    noiseLevel.style.color = 'var(--yellow)';
                    if (widgetEl) widgetEl.classList.remove('noise-warning');
                    noiseStatus.textContent = '🔉 有點大聲';
                    noiseStatus.style.color = 'var(--yellow)';
                } else {
                    noiseLevel.style.color = 'var(--green)';
                    if (widgetEl) widgetEl.classList.remove('noise-warning');
                    noiseStatus.textContent = '🟢 音量適中';
                    noiseStatus.style.color = 'var(--green)';
                }
            }, 120);

            w._noiseInterval = interval;
        } catch (err) {
            noiseStatus.textContent = '無法存取麥克風';
            noiseStatus.style.color = 'var(--red)';
        }
    });

    body.querySelector('[data-action="stop"]').addEventListener('click', () => {
        if (interval) clearInterval(interval);
        if (audioContext) audioContext.close();
        if (micStream) micStream.getTracks().forEach(t => t.stop());
        w.state.active = false;
        noiseBar.style.width = '0%';
        noiseLevel.textContent = '-- dB';
        noiseLevel.style.color = 'var(--text-primary)';
        noiseStatus.textContent = '已停止監聽';
        noiseStatus.style.color = 'var(--text-secondary)';
        if (widgetEl) widgetEl.classList.remove('noise-warning');
    });

    w._noiseCleanup = () => {
        if (interval) clearInterval(interval);
        if (audioContext) audioContext.close();
        if (micStream) micStream.getTracks().forEach(t => t.stop());
    };
}

// --- Dice ---
function renderDice(body, w) {
    w.state.diceType = w.state.diceType || 6;
    w.state.diceCount = w.state.diceCount || 1;

    const diceFaces = { 1:'⚀',2:'⚁',3:'⚂',4:'⚃',5:'⚄',6:'⚅',
        7:'⑦',8:'⑧',9:'⑨',10:'⑩',11:'⑪',12:'⑫',13:'⒔',14:'⒕',15:'⒖',16:'⒗',17:'⒘',18:'⒙',19:'⒚',20:'⒛' };

    body.innerHTML = `
        <div class="dice-display" id="dd_${w.id}">${diceFaces[1] || '🎲'}</div>
        <div class="dice-result" id="dr_${w.id}">1</div>
        <div class="dice-controls">
            <button class="ctrl-btn" data-action="roll">🎲 擲骰子</button>
            <select id="dt_${w.id}">
                <option value="6" ${w.state.diceType===6?'selected':''}>D6</option>
                <option value="8" ${w.state.diceType===8?'selected':''}>D8</option>
                <option value="10" ${w.state.diceType===10?'selected':''}>D10</option>
                <option value="12" ${w.state.diceType===12?'selected':''}>D12</option>
                <option value="20" ${w.state.diceType===20?'selected':''}>D20</option>
            </select>
            <input type="number" id="dc_${w.id}" value="${w.state.diceCount}" min="1" max="10" title="數量">
        </div>
    `;

    const diceDisp = body.querySelector(`#dd_${w.id}`);
    const diceRes = body.querySelector(`#dr_${w.id}`);
    const diceTypeEl = body.querySelector(`#dt_${w.id}`);
    const diceCountEl = body.querySelector(`#dc_${w.id}`);

    diceTypeEl.addEventListener('change', () => { w.state.diceType = parseInt(diceTypeEl.value); saveState(); });
    diceCountEl.addEventListener('input', () => { w.state.diceCount = Math.min(10, Math.max(1, parseInt(diceCountEl.value)||1)); saveState(); });

    body.querySelector('[data-action="roll"]').addEventListener('click', () => {
        const dt = w.state.diceType;
        const dc = w.state.diceCount;
        diceDisp.classList.remove('rolling');
        void diceDisp.offsetWidth;
        diceDisp.classList.add('rolling');

        setTimeout(() => {
            const rolls = [];
            let total = 0;
            for (let i = 0; i < dc; i++) {
                const r = Math.floor(Math.random() * dt) + 1;
                rolls.push(r);
                total += r;
            }
            if (dc === 1 && dt <= 6) {
                diceDisp.textContent = diceFaces[rolls[0]];
            } else {
                diceDisp.textContent = '🎲';
            }
            if (dc === 1) {
                diceRes.textContent = `結果: ${rolls[0]}`;
            } else {
                diceRes.textContent = `結果: ${rolls.join(' + ')} = ${total}`;
            }
            diceDisp.classList.remove('rolling');
        }, 400);
    });
}

// ============ State Persistence ============
function saveState() {
    // Serialize widgets (only save state, position, size, type)
    const serialized = widgets.map(w => ({
        id: w.id,
        type: w.type,
        x: w.x,
        y: w.y,
        w: w.w,
        h: w.h,
        minimized: w.minimized,
        state: w.state
    }));
    localStorage.setItem(STATE_KEY, JSON.stringify(serialized));
}

function loadState() {
    try {
        const saved = localStorage.getItem(STATE_KEY);
        if (!saved) return;
        const data = JSON.parse(saved);
        widgetIdCounter = 0;
        widgets = [];
        document.getElementById('widgetCanvas').innerHTML = '';
        data.forEach(d => {
            createWidget(d.type, d.x, d.y, d.w, d.h, d.state);
        });
    } catch(e) {
        console.error('Failed to load state:', e);
    }
}

// ============ Layout System ============
function getLayouts() {
    try {
        return JSON.parse(localStorage.getItem(LAYOUTS_KEY) || '{}');
    } catch(e) { return {}; }
}

function saveLayout(name) {
    const layouts = getLayouts();
    const serialized = widgets.map(w => ({
        type: w.type,
        x: w.x,
        y: w.y,
        w: w.w,
        h: w.h,
        minimized: w.minimized,
        state: JSON.parse(JSON.stringify(w.state))
    }));
    layouts[name] = {
        widgets: serialized,
        background: JSON.parse(JSON.stringify(bgState)),
        whiteboard: JSON.parse(JSON.stringify(globalWhiteboardState)),
        savedAt: new Date().toISOString()
    };
    localStorage.setItem(LAYOUTS_KEY, JSON.stringify(layouts));
}

function loadLayout(name) {
    const layouts = getLayouts();
    const layout = layouts[name];
    if (!layout) return false;

    // Clear current
    widgets.forEach(w => cleanupWidget(w));
    widgets = [];
    document.getElementById('widgetCanvas').innerHTML = '';
    widgetIdCounter = 0;

    // Restore background
    if (layout.background) {
        bgState = layout.background;
        saveBgState();
    }

    // Restore whiteboard
    if (layout.whiteboard) {
        globalWhiteboardState = JSON.parse(JSON.stringify(layout.whiteboard));
    } else {
        globalWhiteboardState = {
            elements: [],
            theme: 'classroom',
            showGrid: true,
            strokeColor: '#1e1e1e',
            fillColor: 'transparent',
            strokeWidth: 2,
            active: false
        };
    }
    saveGlobalWhiteboardState();

    if (globalWhiteboard) {
        globalWhiteboard.w = globalWhiteboardState;
        globalWhiteboard.selectedId = null;
        globalWhiteboard.historyStack = [JSON.parse(JSON.stringify(globalWhiteboardState.elements))];
        globalWhiteboard.redoStack = [];
    }

    toggleGlobalWhiteboard(globalWhiteboardState.active);

    // Restore widgets
    layout.widgets.forEach(d => {
        createWidget(d.type, d.x, d.y, d.w, d.h, d.state);
    });
    saveState();
    return true;
}

// ============ Name List Management ============
function getNameLists() {
    try {
        return JSON.parse(localStorage.getItem(NAMELISTS_KEY) || '{}');
    } catch(e) { return {}; }
}

function saveNameLists(lists) {
    localStorage.setItem(NAMELISTS_KEY, JSON.stringify(lists));
}

// ============ Modals ============
function openModal(id) {
    document.getElementById(id).classList.add('active');
}
function closeModal(id) {
    document.getElementById(id).classList.remove('active');
}
document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', () => {
        const modalId = btn.dataset.modal;
        closeModal(modalId);
    });
});
document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('active');
    });
});

// ============ Confirm Dialog ============
function showConfirm(msg, onConfirm) {
    const overlay = document.createElement('div');
    overlay.className = 'confirm-overlay';
    overlay.innerHTML = `
        <div class="confirm-box">
            <p>${msg}</p>
            <div class="confirm-buttons">
                <button class="ctrl-btn cancel-btn">取消</button>
                <button class="btn-primary confirm-btn">確定</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector('.cancel-btn').addEventListener('click', () => overlay.remove());
    overlay.querySelector('.confirm-btn').addEventListener('click', () => {
        overlay.remove();
        onConfirm();
    });
}

// ============ Name List Manager ============
function openNameManager(onSelect) {
    openModal('modalNameManager');
    const select = document.getElementById('savedNameListSelect');
    const textarea = document.getElementById('nameManagerTextarea');

    function refreshSelect() {
        const lists = getNameLists();
        select.innerHTML = '<option value="">-- 選擇名單 --</option>';
        Object.keys(lists).forEach(name => {
            const opt = document.createElement('option');
            opt.value = name;
            opt.textContent = name;
            select.appendChild(opt);
        });
    }
    refreshSelect();

    select.onchange = () => {
        const lists = getNameLists();
        textarea.value = lists[select.value] || '';
    };

    document.getElementById('btnSaveNameList').onclick = () => {
        const name = prompt('請輸入名單名稱：');
        if (!name) return;
        const lists = getNameLists();
        lists[name] = textarea.value;
        saveNameLists(lists);
        refreshSelect();
    };

    document.getElementById('btnDeleteNameList').onclick = () => {
        const name = select.value;
        if (!name) return;
        showConfirm(`確定要刪除名單「${name}」嗎？`, () => {
            const lists = getNameLists();
            delete lists[name];
            saveNameLists(lists);
            refreshSelect();
            textarea.value = '';
        });
    };

    document.getElementById('btnExportNameList').onclick = () => {
        const lists = getNameLists();
        const blob = new Blob([JSON.stringify(lists, null, 2)], { type: 'application/json' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'namelists.json';
        link.click();
    };

    document.getElementById('importNameFile').onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const imported = JSON.parse(ev.target.result);
                const lists = getNameLists();
                const merged = { ...lists, ...imported };
                saveNameLists(merged);
                refreshSelect();
                alert('名單匯入成功！');
            } catch (err) {
                alert('JSON 格式錯誤');
            }
        };
        reader.readAsText(file);
    };

    // Override close to send names to picker
    const origClose = document.querySelector('#modalNameManager .modal-close');
    origClose.onclick = () => {
        closeModal('modalNameManager');
        if (onSelect && select.value) {
            const lists = getNameLists();
            onSelect(lists[select.value] || textarea.value);
        }
    };
}

// ============ Toolbar Actions ============
// Add Widget
document.querySelectorAll('.tb-btn[data-widget]').forEach(btn => {
    btn.addEventListener('click', () => {
        const type = btn.dataset.widget;
        const defaults = {
            timer: { w: 280, h: 180 },
            countdown: { w: 300, h: 250 },
            stopwatch: { w: 280, h: 250 },
            clock: { w: 300, h: 200 },
            textbox: { w: 320, h: 240 },
            imagebox: { w: 300, h: 260 },
            picker: { w: 300, h: 320 },
            traffic: { w: 240, h: 340 },
            symbols: { w: 320, h: 340 },
            qrcode: { w: 260, h: 320 },
            noise: { w: 280, h: 260 },
            dice: { w: 260, h: 220 }
        };
        const d = defaults[type] || { w: 300, h: 250 };
        createWidget(type, undefined, undefined, d.w, d.h);
    });
});

// Toggle Whiteboard Mode
document.getElementById('btnToggleWhiteboard')?.addEventListener('click', () => {
    toggleGlobalWhiteboard();
});

// Background
document.getElementById('btnBackground').addEventListener('click', () => openModal('modalBackground'));

document.querySelectorAll('.color-swatch').forEach(swatch => {
    swatch.addEventListener('click', () => {
        bgState.type = 'color';
        bgState.value = swatch.dataset.bg;
        saveBgState();
    });
});

document.getElementById('bgCustomColor').addEventListener('input', (e) => {
    bgState.type = 'color';
    bgState.value = e.target.value;
    saveBgState();
});

document.querySelectorAll('.img-swatch').forEach(swatch => {
    swatch.addEventListener('click', () => {
        bgState.type = 'gradient';
        bgState.value = window.getComputedStyle(swatch).background;
        saveBgState();
    });
});

document.getElementById('bgImageUpload').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
        bgState.type = 'image';
        bgState.value = ev.target.result;
        saveBgState();
    };
    reader.readAsDataURL(file);
});

document.getElementById('bgBrightness').addEventListener('input', (e) => {
    bgState.brightness = parseInt(e.target.value);
    saveBgState();
});

// Save / Load Layout
document.getElementById('btnSaveLayout').addEventListener('click', () => openModal('modalSaveLayout'));
document.getElementById('btnConfirmSave').addEventListener('click', () => {
    const name = document.getElementById('saveLayoutName').value.trim();
    if (!name) return;
    saveLayout(name);
    closeModal('modalSaveLayout');
    document.getElementById('saveLayoutName').value = '';
});

document.getElementById('btnLoadLayout').addEventListener('click', () => {
    openModal('modalLoadLayout');
    renderLayoutList('local');
});

function renderLayoutList(tab) {
    const list = document.getElementById('layoutList');
    const layouts = getLayouts();
    const names = Object.keys(layouts);

    if (tab === 'cloud') {
        if (!firebaseReady) {
            list.innerHTML = '<p style="text-align:center;color:var(--text-secondary)">⚠️ Firebase 尚未設定，請先設定 Firebase Config</p>';
            return;
        }
        if (!cloudUser) {
            list.innerHTML = '<p style="text-align:center;color:var(--text-secondary)">請先登入以查看雲端 Layout</p>';
            return;
        }
        renderCloudLayoutList(list);
        return;
    }

    if (names.length === 0) {
        list.innerHTML = '<p style="text-align:center;color:var(--text-secondary)">尚無儲存的 Layout</p>';
        return;
    }

    list.innerHTML = names.sort((a,b) => new Date(layouts[b].savedAt) - new Date(layouts[a].savedAt))
        .map(name => {
            const d = new Date(layouts[name].savedAt);
            return `
                <div class="layout-item">
                    <span class="layout-item-name" data-layout="${name}">${escapeHtml(name)}</span>
                    <span class="layout-item-time">${d.toLocaleString('zh-TW')}</span>
                    <button class="layout-item-delete" data-layout="${name}">✕</button>
                </div>
            `;
        }).join('');

    list.querySelectorAll('.layout-item-name').forEach(span => {
        span.addEventListener('click', () => {
            const name = span.dataset.layout;
            showConfirm(`載入 Layout「${name}」將會覆蓋目前的設定，確定嗎？`, () => {
                if (loadLayout(name)) {
                    closeModal('modalLoadLayout');
                }
            });
        });
    });

    list.querySelectorAll('.layout-item-delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const name = btn.dataset.layout;
            showConfirm(`確定要刪除 Layout「${name}」嗎？`, () => {
                const layouts = getLayouts();
                delete layouts[name];
                localStorage.setItem(LAYOUTS_KEY, JSON.stringify(layouts));
                renderLayoutList('local');
            });
        });
    });
}

document.getElementById('btnDeleteAllLayouts').addEventListener('click', () => {
    showConfirm('確定要刪除所有本地 Layout 嗎？此操作無法復原。', () => {
        localStorage.removeItem(LAYOUTS_KEY);
        renderLayoutList('local');
    });
});

// Layout tabs
document.querySelectorAll('.layout-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.layout-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        renderLayoutList(tab.dataset.tab);
    });
});

// Clear All
document.getElementById('btnClearAll').addEventListener('click', () => {
    showConfirm('確定要清除所有 Widget 嗎？此操作無法復原。', () => {
        widgets.forEach(w => cleanupWidget(w));
        widgets = [];
        document.getElementById('widgetCanvas').innerHTML = '';
        widgetIdCounter = 0;
        localStorage.removeItem(STATE_KEY);
    });
});

// Fullscreen
document.getElementById('btnFullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
    } else {
        document.exitFullscreen();
    }
});

// ============ Date Time in Toolbar ============
function updateToolbarDateTime() {
    const now = new Date();
    document.getElementById('dateTime').textContent = now.toLocaleString('zh-TW', {
        weekday: 'short', month: 'numeric', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}
updateToolbarDateTime();
setInterval(updateToolbarDateTime, 10000);

// ============ Keyboard Shortcuts ============
document.addEventListener('keydown', (e) => {
    if (e.key === 'F11') {
        e.preventDefault();
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
        } else {
            document.exitFullscreen();
        }
    }
});

// ============ Notifications ============
if ('Notification' in window && Notification.permission === 'default') {
    setTimeout(() => Notification.requestPermission(), 5000);
}

// ============ Auto Save Interval ============
setInterval(() => {
    saveState();
    saveGlobalWhiteboardState();
}, 5000);

// ================================================================
//  FIREBASE INTEGRATION
// ================================================================

// ---- 1. Firebase 設定（請替換為你自己的 Firebase 專案設定） ----
const FIREBASE_CONFIG = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};

let firebaseReady = false;
let db = null;
let auth$ = null;
let cloudUser = null;

try {
    if (typeof firebase !== 'undefined' && FIREBASE_CONFIG.apiKey !== "YOUR_API_KEY") {
        firebase.initializeApp(FIREBASE_CONFIG);
        db = firebase.firestore();
        auth$ = firebase.auth();
        firebaseReady = true;
        console.log('Firebase initialized successfully');
    } else {
        console.warn('Firebase not configured. Cloud sync disabled.');
    }
} catch (e) {
    console.warn('Firebase init failed:', e);
}

// ---- 2. Cloud Auth ----
function updateCloudUI() {
    const btn = document.getElementById('btnCloud');
    if (cloudUser) {
        btn.classList.add('signed-in');
        btn.title = `已登入：${cloudUser.email}`;
    } else {
        btn.classList.remove('signed-in');
        btn.title = '雲端同步';
    }
}

// Open cloud modal
document.getElementById('btnCloud').addEventListener('click', () => {
    if (!firebaseReady) {
        alert('⚠️ Firebase 尚未設定。\n\n請先在 app.js 中修改 FIREBASE_CONFIG 為你的 Firebase 專案設定。');
        return;
    }
    openModal('modalCloud');
    updateCloudModalUI();
});

function updateCloudModalUI() {
    const notLogged = document.getElementById('cloudNotLoggedIn');
    const loggedIn = document.getElementById('cloudLoggedIn');
    const emailSpan = document.getElementById('cloudUserEmail');
    const errEl = document.getElementById('cloudError');

    errEl.textContent = '';

    if (cloudUser) {
        notLogged.style.display = 'none';
        loggedIn.style.display = 'block';
        emailSpan.textContent = cloudUser.email;
    } else {
        notLogged.style.display = 'block';
        loggedIn.style.display = 'none';
    }
}

// Login
document.getElementById('btnCloudLogin').addEventListener('click', async () => {
    const email = document.getElementById('cloudEmail').value.trim();
    const password = document.getElementById('cloudPassword').value;
    const errEl = document.getElementById('cloudError');

    if (!email || !password) {
        errEl.textContent = '請輸入 Email 和密碼';
        return;
    }

    try {
        const result = await auth$.signInWithEmailAndPassword(email, password);
        cloudUser = result.user;
        updateCloudUI();
        updateCloudModalUI();
    } catch (e) {
        errEl.textContent = '登入失敗：' + (e.message || '未知錯誤');
    }
});

// Register
document.getElementById('btnCloudRegister').addEventListener('click', async () => {
    const email = document.getElementById('cloudEmail').value.trim();
    const password = document.getElementById('cloudPassword').value;
    const errEl = document.getElementById('cloudError');

    if (!email || !password) {
        errEl.textContent = '請輸入 Email 和密碼';
        return;
    }
    if (password.length < 6) {
        errEl.textContent = '密碼至少需要 6 個字元';
        return;
    }

    try {
        const result = await auth$.createUserWithEmailAndPassword(email, password);
        cloudUser = result.user;
        updateCloudUI();
        updateCloudModalUI();
    } catch (e) {
        errEl.textContent = '註冊失敗：' + (e.message || '未知錯誤');
    }
});

// Logout
document.getElementById('btnCloudLogout').addEventListener('click', async () => {
    try {
        await auth$.signOut();
        cloudUser = null;
        updateCloudUI();
        updateCloudModalUI();
    } catch (e) {
        console.error('Logout error:', e);
    }
});

// Auth state listener
if (auth$) {
    auth$.onAuthStateChanged(user => {
        cloudUser = user;
        updateCloudUI();
    });
}

// ---- 3. Cloud Storage Functions ----

function getCloudUserRef() {
    if (!db || !cloudUser) return null;
    return db.collection('teachers').doc(cloudUser.uid);
}

async function cloudSaveLayout(name) {
    const ref = getCloudUserRef();
    if (!ref) throw new Error('Not logged in');

    const serialized = widgets.map(w => ({
        type: w.type,
        x: w.x,
        y: w.y,
        w: w.w,
        h: w.h,
        minimized: w.minimized,
        state: JSON.parse(JSON.stringify(w.state))
    }));

    const layoutData = {
        widgets: serialized,
        background: JSON.parse(JSON.stringify(bgState)),
        whiteboard: JSON.parse(JSON.stringify(globalWhiteboardState)),
        savedAt: new Date().toISOString()
    };

    await ref.set({
        layouts: {
            [name]: layoutData
        }
    }, { merge: true });
}

async function cloudLoadLayout(name) {
    const ref = getCloudUserRef();
    if (!ref) throw new Error('Not logged in');

    const doc = await ref.get();
    if (!doc.exists) throw new Error('No cloud data found');

    const data = doc.data();
    const layout = data.layouts && data.layouts[name];
    if (!layout) throw new Error(`Layout "${name}" not found in cloud`);

    // Clear current
    widgets.forEach(w => cleanupWidget(w));
    widgets = [];
    document.getElementById('widgetCanvas').innerHTML = '';
    widgetIdCounter = 0;

    // Restore background
    if (layout.background) {
        bgState = JSON.parse(JSON.stringify(layout.background));
        saveBgState();
    }

    // Restore whiteboard
    if (layout.whiteboard) {
        globalWhiteboardState = JSON.parse(JSON.stringify(layout.whiteboard));
    } else {
        globalWhiteboardState = {
            elements: [], theme: 'classroom', showGrid: true,
            strokeColor: '#1e1e1e', fillColor: 'transparent',
            strokeWidth: 2, active: false
        };
    }
    saveGlobalWhiteboardState();

    if (globalWhiteboard) {
        globalWhiteboard.w = globalWhiteboardState;
        globalWhiteboard.selectedId = null;
        globalWhiteboard.historyStack = [JSON.parse(JSON.stringify(globalWhiteboardState.elements))];
        globalWhiteboard.redoStack = [];
    }

    toggleGlobalWhiteboard(globalWhiteboardState.active);

    // Restore widgets
    layout.widgets.forEach(d => {
        createWidget(d.type, d.x, d.y, d.w, d.h, d.state);
    });
    saveState();
}

async function cloudDeleteLayout(name) {
    const ref = getCloudUserRef();
    if (!ref) throw new Error('Not logged in');

    const doc = await ref.get();
    if (!doc.exists) return;

    const data = doc.data();
    const layouts = data.layouts || {};

    if (layouts[name]) {
        delete layouts[name];
        await ref.set({ layouts }, { merge: true });
    }
}

async function cloudListLayouts() {
    const ref = getCloudUserRef();
    if (!ref) throw new Error('Not logged in');

    const doc = await ref.get();
    if (!doc.exists) return {};

    const data = doc.data();
    return data.layouts || {};
}

async function cloudSaveCurrentState() {
    const ref = getCloudUserRef();
    if (!ref) throw new Error('Not logged in');

    const serialized = widgets.map(w => ({
        type: w.type, x: w.x, y: w.y, w: w.w, h: w.h,
        minimized: w.minimized,
        state: JSON.parse(JSON.stringify(w.state))
    }));

    const nameLists = getNameLists();

    await ref.set({
        activeState: {
            widgets: serialized,
            background: JSON.parse(JSON.stringify(bgState)),
            whiteboard: JSON.parse(JSON.stringify(globalWhiteboardState)),
            nameLists: nameLists,
            lastSynced: new Date().toISOString()
        }
    }, { merge: true });
}

async function cloudLoadCurrentState() {
    const ref = getCloudUserRef();
    if (!ref) throw new Error('Not logged in');

    const doc = await ref.get();
    if (!doc.exists) throw new Error('No cloud data found');

    const data = doc.data();
    const state = data.activeState;
    if (!state) throw new Error('No active state in cloud');

    // Clear current
    widgets.forEach(w => cleanupWidget(w));
    widgets = [];
    document.getElementById('widgetCanvas').innerHTML = '';
    widgetIdCounter = 0;

    // Restore background
    if (state.background) {
        bgState = JSON.parse(JSON.stringify(state.background));
        saveBgState();
    }

    // Restore whiteboard
    if (state.whiteboard) {
        globalWhiteboardState = JSON.parse(JSON.stringify(state.whiteboard));
        saveGlobalWhiteboardState();
        if (globalWhiteboard) {
            globalWhiteboard.w = globalWhiteboardState;
            globalWhiteboard.selectedId = null;
            globalWhiteboard.historyStack = [JSON.parse(JSON.stringify(globalWhiteboardState.elements))];
            globalWhiteboard.redoStack = [];
        }
        toggleGlobalWhiteboard(globalWhiteboardState.active);
    }

    // Restore widgets
    if (state.widgets) {
        state.widgets.forEach(d => {
            createWidget(d.type, d.x, d.y, d.w, d.h, d.state);
        });
    }
    saveState();

    // Restore name lists
    if (state.nameLists) {
        saveNameLists(state.nameLists);
    }
}

// ---- 4. Cloud Save/Load UI Handlers ----

// Cloud save button in save layout modal
document.getElementById('btnCloudSave').addEventListener('click', async () => {
    if (!firebaseReady) {
        alert('Firebase 尚未設定');
        return;
    }
    if (!cloudUser) {
        alert('請先登入雲端帳號');
        return;
    }

    const name = document.getElementById('saveLayoutName').value.trim();
    if (!name) {
        alert('請輸入 Layout 名稱');
        return;
    }

    const btn = document.getElementById('btnCloudSave');
    btn.textContent = '☁️ 同步中...';
    btn.disabled = true;

    try {
        await cloudSaveLayout(name);
        closeModal('modalSaveLayout');
        document.getElementById('saveLayoutName').value = '';
        alert(`Layout「${name}」已儲存到雲端！`);
    } catch (e) {
        alert('雲端儲存失敗：' + e.message);
    } finally {
        btn.textContent = '☁️ 儲存到雲端';
        btn.disabled = false;
    }
});

// Render cloud layout list
async function renderCloudLayoutList(listEl) {
    listEl.innerHTML = '<p style="text-align:center;color:var(--text-secondary)">⏳ 載入中...</p>';

    try {
        const layouts = await cloudListLayouts();
        const names = Object.keys(layouts);

        if (names.length === 0) {
            listEl.innerHTML = '<p style="text-align:center;color:var(--text-secondary)">雲端尚無儲存的 Layout</p>';
            return;
        }

        listEl.innerHTML = names.sort((a,b) => new Date(layouts[b].savedAt) - new Date(layouts[a].savedAt))
            .map(name => {
                const d = new Date(layouts[name].savedAt);
                return `
                    <div class="layout-item">
                        <span class="layout-item-name cloud-item" data-layout="${name}">${escapeHtml(name)}</span>
                        <span class="layout-item-time">${d.toLocaleString('zh-TW')}</span>
                        <button class="layout-item-delete cloud-delete" data-layout="${name}">✕</button>
                    </div>
                `;
            }).join('');

        listEl.querySelectorAll('.cloud-item').forEach(span => {
            span.addEventListener('click', async () => {
                const name = span.dataset.layout;
                showConfirm(`從雲端載入 Layout「${name}」將會覆蓋目前的設定，確定嗎？`, async () => {
                    try {
                        await cloudLoadLayout(name);
                        closeModal('modalLoadLayout');
                    } catch (e) {
                        alert('載入失敗：' + e.message);
                    }
                });
            });
        });

        listEl.querySelectorAll('.cloud-delete').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const name = btn.dataset.layout;
                showConfirm(`確定要刪除雲端 Layout「${name}」嗎？`, async () => {
                    try {
                        await cloudDeleteLayout(name);
                        renderCloudLayoutList(listEl);
                    } catch (e) {
                        alert('刪除失敗：' + e.message);
                    }
                });
            });
        });

    } catch (e) {
        listEl.innerHTML = `<p style="text-align:center;color:var(--red)">載入失敗：${escapeHtml(e.message)}</p>`;
    }
}

// Sync current state to cloud
document.getElementById('btnCloudSyncNow').addEventListener('click', async () => {
    const btn = document.getElementById('btnCloudSyncNow');
    btn.textContent = '📤 同步中...';
    btn.disabled = true;

    try {
        await cloudSaveCurrentState();
        alert('✅ 目前狀態已同步到雲端！');
    } catch (e) {
        alert('同步失敗：' + e.message);
    } finally {
        btn.textContent = '📤 同步目前狀態到雲端';
        btn.disabled = false;
    }
});

// Load current state from cloud
document.getElementById('btnCloudLoadState').addEventListener('click', async () => {
    const btn = document.getElementById('btnCloudLoadState');
    showConfirm('從雲端載入狀態將會覆蓋目前的 Widget、背景和白板設定，確定嗎？', async () => {
        btn.textContent = '📥 載入中...';
        btn.disabled = true;
        try {
            await cloudLoadCurrentState();
            alert('✅ 已從雲端載入狀態！');
            closeModal('modalCloud');
        } catch (e) {
            alert('載入失敗：' + e.message);
        } finally {
            btn.textContent = '📥 從雲端載入狀態';
            btn.disabled = false;
        }
    });
});

// ============ Init ============
function init() {
    loadBgState();
    loadState();
    loadGlobalWhiteboardState();

    toggleGlobalWhiteboard(globalWhiteboardState.active);

    // If no widgets, add default starter set
    if (widgets.length === 0) {
        createWidget('clock', 30, 30, 280, 180);
        createWidget('traffic', 340, 30, 220, 320);
        createWidget('countdown', 30, 230, 280, 240);
        createWidget('picker', 340, 370, 280, 300);
        createWidget('symbols', 650, 30, 300, 330);
    }
}
init();
