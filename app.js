// ==========================================
// 1. KONFIGURASI FIREBASE (V8 COMPAT)
// ==========================================
const firebaseConfig = {
    apiKey: "AIzaSyCICDFAbAENDMpuv_Kq6bXTiJnu2J4CtDQ",
    authDomain: "wedding-photobooth-9f7af.firebaseapp.com",
    projectId: "wedding-photobooth-9f7af",
    storageBucket: "wedding-photobooth-9f7af.firebasestorage.app",
    messagingSenderId: "776208261451",
    appId: "1:776208261451:web:0d7caf3f4ad870797cc8ce",
    measurementId: "G-7LN5EWMJGT"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

const FRAME_COLOR_PRESETS = [
    { key: 'coksu',  hex: '#F3E7DA', name: 'Coksu',  textColor: '#3b1820' },
    { key: 'maroon', hex: '#4A0D18', name: 'Maroon', textColor: '#fffbf7' },
    { key: 'sage',   hex: '#4F5D2F', name: 'Sage',   textColor: '#fffbf7' }
];

const FRAME_1X1_STYLE_OPTIONS = [
    {
        key: 'classic',
        name: 'Classic Arch',
        variants: {
            coksu:  'assets/frame-1x1-coksu.png',
            maroon: 'assets/frame-1x1-maroon.png',
            sage:   'assets/frame-1x1-sage.png'
        },
        slots: [{ x: 125, y: 370, width: 830, height: 1285, shape: 'arch', archRadius: 415, bottomRadius: 40, curveRadius: 0, tiltDeg: 0 }]
    },
    {
        key: 'option1',
        name: 'Vintage Lacy',
        variants: {
            coksu:  'assets/option1-frame-1x1-coksu.png',
            maroon: 'assets/option1-frame-1x1-maroon.png',
            sage:   'assets/option1-frame-1x1-sage.png'
        },
        slots: [{ x: 195, y: 495, width: 690, height: 1020, shape: 'rounded', cornerRadius: 25, curveRadius: 0, tiltDeg: 0 }]
    },
    {
        key: 'option2',
        name: 'Minimalist',
        variants: {
            coksu:  'assets/option2-frame-1x1-coksu.png',
            maroon: 'assets/option2-frame-1x1-maroon.png',
            sage:   'assets/option2-frame-1x1-sage.png'
        },
        slots: [{ x: 185, y: 245, width: 710, height: 1015, shape: 'rounded', cornerRadius: 6, curveRadius: 0, tiltDeg: 0 }]
    }
];

const CUSTOM_PNG_FRAMES = {
    1: { canvasWidth: 1080, canvasHeight: 1920, duplicatePairs: false, variants: FRAME_1X1_STYLE_OPTIONS[0].variants, slots: FRAME_1X1_STYLE_OPTIONS[0].slots },
    4: {
        canvasWidth: 1080, canvasHeight: 1920, duplicatePairs: false,
        variants: { coksu: 'assets/frame-2x2-coksu.png', maroon: 'assets/frame-2x2-maroon.png', sage: 'assets/frame-2x2-sage.png' },
        slots: [
            { x: 60,  y: 360,  width: 445, height: 570, curveRadius: 45, tiltDeg: -3.5 },
            { x: 575, y: 365,  width: 445, height: 570, curveRadius: 45, tiltDeg: 3.5 },
            { x: 65,  y: 1010, width: 445, height: 570, curveRadius: 45, tiltDeg: 3.2 },
            { x: 570, y: 1005, width: 445, height: 570, curveRadius: 45, tiltDeg: -3.2 }
        ]
    },
    6: {
        canvasWidth: 1080, canvasHeight: 1920, duplicatePairs: true,
        variants: { coksu: 'assets/frame-3x2-coksu.png', maroon: 'assets/frame-3x2-maroon.png', sage: 'assets/frame-3x2-sage.png' },
        slots: [
            { x: 65,  y: 390,  width: 455, height: 390, curveRadius: 35, tiltDeg: 0 },
            { x: 560, y: 390,  width: 455, height: 390, curveRadius: 35, tiltDeg: 0 },
            { x: 65,  y: 820,  width: 455, height: 390, curveRadius: 35, tiltDeg: 0 },
            { x: 560, y: 820,  width: 455, height: 390, curveRadius: 35, tiltDeg: 0 },
            { x: 65,  y: 1250, width: 455, height: 390, curveRadius: 35, tiltDeg: 0 },
            { x: 560, y: 1250, width: 455, height: 390, curveRadius: 35, tiltDeg: 0 }
        ]
    }
};

let selected1x1StyleKey = 'classic';
function get1x1StyleOption(key = selected1x1StyleKey) { return FRAME_1X1_STYLE_OPTIONS.find(o => o.key === key) || FRAME_1X1_STYLE_OPTIONS[0]; }
function getFramePresetByHex(hexColor = selectedColor) { return FRAME_COLOR_PRESETS.find(p => p.hex.toLowerCase() === String(hexColor).toLowerCase()) || FRAME_COLOR_PRESETS[0]; }

function getCustomPngFrame(layoutCount = selectedLayout, frameHexColor = selectedColor) {
    const config = CUSTOM_PNG_FRAMES[layoutCount];
    if (!config) return null;
    const preset = getFramePresetByHex(frameHexColor);
    if (layoutCount === 1) {
        const styleOpt = get1x1StyleOption(selected1x1StyleKey);
        return { canvasWidth: 1080, canvasHeight: 1920, duplicatePairs: false, variants: styleOpt.variants, slots: styleOpt.slots, src: styleOpt.variants[preset.key] };
    }
    return { ...config, src: (config.variants && config.variants[preset.key]) || config.src };
}

function getCustomSlotRect(layoutCount = selectedLayout, slotIndex = activeSlotIndex) {
    const customFrame = getCustomPngFrame(layoutCount);
    return customFrame ? (customFrame.slots[slotIndex] || customFrame.slots[0]) : null;
}

function getActiveSlotAspect(layoutCount = selectedLayout, slotIndex = activeSlotIndex) {
    const slotRect = getCustomSlotRect(layoutCount, slotIndex);
    return slotRect ? (slotRect.width / slotRect.height) : 1;
}

function getPairedSlotIndex(index, layoutCount = selectedLayout) {
    return layoutCount === 6 ? (index % 2 === 0 ? index + 1 : index - 1) : index;
}

function buildConcaveNotchPath(targetCtx, x, y, w, h, radius) {
    const r = Math.max(0, Math.min(radius || 0, w / 2, h / 2));
    targetCtx.beginPath();
    if (r <= 0) { targetCtx.rect(x, y, w, h); targetCtx.closePath(); return; }
    targetCtx.moveTo(x + r, y); targetCtx.lineTo(x + w - r, y);
    targetCtx.arc(x + w, y, r, Math.PI, Math.PI / 2, true);
    targetCtx.lineTo(x + w, y + h - r);
    targetCtx.arc(x + w, y + h, r, -Math.PI / 2, Math.PI, true);
    targetCtx.lineTo(x + r, y + h);
    targetCtx.arc(x, y + h, r, 0, -Math.PI / 2, true);
    targetCtx.lineTo(x, y + r);
    targetCtx.arc(x, y, r, Math.PI / 2, 0, true);
    targetCtx.closePath();
}

function buildArchPath(targetCtx, x, y, w, h, archR = w / 2, bottomR = 40) {
    const topR = Math.min(archR, w / 2, h), botR = Math.min(bottomR, w / 2, h - topR);
    targetCtx.beginPath();
    targetCtx.moveTo(x, y + topR);
    targetCtx.arc(x + w / 2, y + topR, topR, Math.PI, 0, false);
    targetCtx.lineTo(x + w, y + h - botR);
    targetCtx.arcTo(x + w, y + h, x + w - botR, y + h, botR);
    targetCtx.lineTo(x + botR, y + h);
    targetCtx.arcTo(x, y + h, x, y + h - botR, botR);
    targetCtx.closePath();
}

function buildRoundedRectPath(targetCtx, x, y, w, h, r = 0) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    targetCtx.beginPath();
    targetCtx.moveTo(x + rad, y); targetCtx.lineTo(x + w - rad, y);
    targetCtx.arcTo(x + w, y, x + w, y + rad, rad);
    targetCtx.lineTo(x + w, y + h - rad);
    targetCtx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
    targetCtx.lineTo(x + rad, y + h);
    targetCtx.arcTo(x, y + h, x, y + h - rad, rad);
    targetCtx.lineTo(x, y + rad);
    targetCtx.arcTo(x, y, x + rad, y, rad);
    targetCtx.closePath();
}

function applyConcaveNotchMask(el, w, h, radius) {
    const r = Math.max(0, Math.min(radius || 0, w / 2, h / 2));
    const pathD = `M ${r} 0 L ${w - r} 0 A ${r} ${r} 0 0 0 ${w} ${r} L ${w} ${h - r} A ${r} ${r} 0 0 0 ${w - r} ${h} L ${r} ${h} A ${r} ${r} 0 0 0 0 ${h - r} L 0 ${r} A ${r} ${r} 0 0 0 ${r} 0 Z`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${pathD}" fill="black"/></svg>`;
    const url = `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
    el.style.webkitMaskImage = url; el.style.maskImage = url;
    el.style.webkitMaskSize = '100% 100%'; el.style.maskSize = '100% 100%';
    el.style.webkitMaskRepeat = 'no-repeat'; el.style.maskRepeat = 'no-repeat';
}

function clearConcaveNotchMask(el) { el.style.webkitMaskImage = ''; el.style.maskImage = ''; }

function applySlotShapeToElement(el, slotRect) {
    clearConcaveNotchMask(el);
    el.style.borderRadius = '';
    if (!slotRect) return;
    if (slotRect.shape === 'arch') {
        const w = slotRect.width, h = slotRect.height;
        const topR = Math.min(slotRect.archRadius || w / 2, w / 2, h);
        const botR = Math.min(slotRect.bottomRadius || 40, w / 2, h - topR);
        el.style.borderRadius = `${topR}px ${topR}px ${botR}px ${botR}px`;
        const pathD = `M 0 ${topR} A ${topR} ${topR} 0 0 1 ${w} ${topR} L ${w} ${h - botR} Q ${w} ${h} ${w - botR} ${h} L ${botR} ${h} Q 0 ${h} 0 ${h - botR} Z`;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${pathD}" fill="black"/></svg>`;
        const url = `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
        el.style.webkitMaskImage = url; el.style.maskImage = url;
        el.style.webkitMaskSize = '100% 100%'; el.style.maskSize = '100% 100%';
        el.style.webkitMaskRepeat = 'no-repeat'; el.style.maskRepeat = 'no-repeat';
    } else if (slotRect.shape === 'rounded' && slotRect.cornerRadius > 0) {
        el.style.borderRadius = `${(slotRect.cornerRadius / slotRect.width) * 100}% / ${(slotRect.cornerRadius / slotRect.height) * 100}%`;
    } else if (slotRect.curveRadius > 0) {
        applyConcaveNotchMask(el, slotRect.width, slotRect.height, slotRect.curveRadius);
    }
}

function buildSlotCanvasPath(targetCtx, rect) {
    if (rect.shape === 'arch') buildArchPath(targetCtx, rect.x, rect.y, rect.width, rect.height, rect.archRadius || rect.width / 2, rect.bottomRadius || 40);
    else if (rect.shape === 'rounded' && rect.cornerRadius > 0) buildRoundedRectPath(targetCtx, rect.x, rect.y, rect.width, rect.height, rect.cornerRadius);
    else buildConcaveNotchPath(targetCtx, rect.x, rect.y, rect.width, rect.height, rect.curveRadius || 0);
}

function loadFrameOverlayWithFallback(imgEl, primarySrc) {
    const noExt = primarySrc.replace(/\.png$/i, '');
    const candidates = [primarySrc, noExt, './' + primarySrc];
    let idx = 0;
    imgEl.onerror = () => { if (++idx < candidates.length) imgEl.src = candidates[idx]; else imgEl.classList.add('hidden'); };
    imgEl.src = candidates[0];
}

// ==========================================
// 2. IDENTITAS & STORAGE
// ==========================================
const STORAGE_KEYS = { DEVICE_ID: 'ae_pb_device_id_v1', GUEST_NAME: 'ae_pb_guest_name_v1', MY_PHOTOS: 'ae_pb_my_photos_v1', ACTIVE_VIEW: 'ae_pb_active_view_v1' };
const currentDeviceId = (() => {
    let id = localStorage.getItem(STORAGE_KEYS.DEVICE_ID);
    if (!id) { id = 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10); localStorage.setItem(STORAGE_KEYS.DEVICE_ID, id); }
    return id;
})();

let currentGuestName = (localStorage.getItem(STORAGE_KEYS.GUEST_NAME) || '').trim();
let myPersonalSubmissions = (() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.MY_PHOTOS) || '[]'); } catch (e) { return []; } })();
function saveCachedSubmissions(list) { myPersonalSubmissions = list; try { localStorage.setItem(STORAGE_KEYS.MY_PHOTOS, JSON.stringify(list.slice(0, 8))); } catch (e) {} }

function syncMySubmissionsFromCloud() {
    return db.collection("guest_submissions").where("deviceId", "==", currentDeviceId).get().then((snap) => {
        if (snap.empty) return myPersonalSubmissions;
        const items = [];
        snap.forEach(doc => {
            const d = doc.data();
            items.push({ id: doc.id, guestName: d.guestName || currentGuestName || 'Tamu', imageData: d.imageData || '', audioData: d.audioData || '', createdAtMs: d.createdAtMs || 0 });
        });
        items.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        saveCachedSubmissions(items);
        updateReturningGuestShortcuts();
        return items;
    }).catch(() => myPersonalSubmissions);
}

// ==========================================
// 3. STATE GLOBAL
// ==========================================
let selectedColor = FRAME_COLOR_PRESETS[0].hex;
let selectedLayout = 1;
let selectedEffect = 'none';
let slotPhotos = [];
let activeSlotIndex = 0;
let draftPhotoData = null;
let cropModalDraft = null;
let isCameraActiveInSlot = true;
let isReviewingFilledSlot = false;
let generatedCollageByColor = {};
let currentCollageDataUrl = "";
let currentAudioDataUrl = "";
let isCountingDown = false;
let countdownTimerId = null;
let countdownValue = 0;
let audioBlob = null, mediaRecorder = null, audioChunks = [], audioStream = null;
let stream = null, rollTimer = null;

const video = document.createElement('video');
video.autoplay = true; video.playsInline = true; video.muted = true;
video.setAttribute('playsinline', ''); video.setAttribute('webkit-playsinline', '');

const mirrorVideo = document.createElement('video');
mirrorVideo.autoplay = true; mirrorVideo.playsInline = true; mirrorVideo.muted = true;
mirrorVideo.setAttribute('playsinline', ''); mirrorVideo.setAttribute('webkit-playsinline', '');

// ==========================================
// 4. DOM & NAVIGASI
// ==========================================
const welcomeScreen = document.getElementById('welcome-screen');
const nameScreen = document.getElementById('name-screen');
const frameScreen = document.getElementById('frame-screen');
const frame1x1OptionsScreen = document.getElementById('frame-1x1-options-screen');
const colorScreen = document.getElementById('color-screen');
const collageScreen = document.getElementById('collage-screen');
const postColorScreen = document.getElementById('post-color-screen');
const voiceScreen = document.getElementById('voice-screen');
const rollScreen = document.getElementById('roll-screen');
const reviewScreen = document.getElementById('review-screen');
const sendingScreen = document.getElementById('sending-screen');
const resultScreen = document.getElementById('result-screen');

const collageOuter = document.getElementById('collage-outer');
const collageBoard = document.getElementById('collage-board');
const collageActionsLayer = document.getElementById('collage-actions-layer');
const collageMergedFooter = document.getElementById('collage-wreath-footer');
const customFrameOverlay = document.getElementById('custom-frame-overlay');
const slotStatus = document.getElementById('slot-status');
const saveCollageBtn = document.getElementById('save-collage-btn');
const snapBtn = document.getElementById('snap-btn');
const uploadGalleryBtn = document.getElementById('upload-gallery-btn');
const galleryFileInput = document.getElementById('gallery-file-input');
const photoCanvas = document.getElementById('photo-canvas');
const ctx = photoCanvas.getContext('2d');

const cropAdjustModal = document.getElementById('crop-adjust-modal');
const cropViewport = document.getElementById('crop-viewport');
const cropPreviewImg = document.getElementById('crop-preview-img');
const adjustZoomSlider = document.getElementById('adjust-zoom-slider');
const adjustZoomVal = document.getElementById('adjust-zoom-val');

const photoZoomModal = document.getElementById('photo-zoom-modal');
const reviewAudioPlayer = document.getElementById('review-audio-player');
const reviewPlayBtn = document.getElementById('review-play-btn');
const reviewEq = document.getElementById('review-eq');
const voiceRecordingWave = document.getElementById('voice-recording-wave');
const audioPreviewEl = document.getElementById('audio-preview');
const audioPlaybackBox = document.getElementById('audio-playback');
const recordBtn = document.getElementById('record-btn');
const stopBtn = document.getElementById('stop-btn');

function resetVoiceState() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        try { mediaRecorder.stop(); } catch (e) {}
    }
    if (audioStream) {
        audioStream.getTracks().forEach(t => t.stop());
        audioStream = null;
    }
    audioBlob = null;
    audioChunks = [];
    currentAudioDataUrl = "";
    if (audioPreviewEl) {
        audioPreviewEl.pause();
        audioPreviewEl.removeAttribute('src');
        audioPreviewEl.load();
    }
    if (reviewAudioPlayer) {
        reviewAudioPlayer.pause();
        reviewAudioPlayer.removeAttribute('src');
        reviewAudioPlayer.load();
    }
    if (audioPlaybackBox) audioPlaybackBox.classList.add('hidden');
    if (voiceRecordingWave) voiceRecordingWave.classList.add('hidden');
    if (recordBtn) recordBtn.classList.remove('hidden');
    if (stopBtn) stopBtn.classList.add('hidden');
    if (reviewPlayBtn) reviewPlayBtn.innerText = '▶';
    if (reviewEq) reviewEq.classList.remove('playing');
}

function showOnlyScreen(target) {
    if (target !== collageScreen) { clearSlotCountdown(); closeCropAdjustModal(); }
    if (target === resultScreen) localStorage.setItem(STORAGE_KEYS.ACTIVE_VIEW, 'collection');
    else localStorage.removeItem(STORAGE_KEYS.ACTIVE_VIEW);

    // Atur fade halus aksen bunga (memudar di halaman ambil foto, muncul kembali di halaman lain)
    const floralLayer = document.getElementById('floral-corner-layer');
    if (floralLayer) {
        floralLayer.classList.toggle('fade-out', target === collageScreen);
    }

    [welcomeScreen, nameScreen, frameScreen, frame1x1OptionsScreen, colorScreen, collageScreen, postColorScreen, voiceScreen, rollScreen, reviewScreen, sendingScreen, resultScreen].forEach(s => {
        if (!s) return;
        s.classList.remove('active'); s.classList.add('hidden');
    });
    target.classList.remove('hidden'); target.classList.add('active');
}

function updateReturningGuestShortcuts() {
    const c = myPersonalSubmissions.length;
    const box = document.getElementById('welcome-returning-box');
    const nameBtn = document.getElementById('name-screen-collection-btn');
    const frameBtn = document.getElementById('frame-collection-shortcut');
    if (c > 0) {
        box.classList.remove('hidden');
        document.getElementById('welcome-guest-name').innerText = currentGuestName || 'Tamu';
        document.getElementById('welcome-view-collection-btn').innerText = `Koleksi Fotoku (${c})`;
        nameBtn.classList.remove('hidden'); nameBtn.innerText = `Koleksiku (${c})`;
        frameBtn.classList.remove('hidden'); frameBtn.innerText = `Koleksi (${c})`;
    } else {
        box.classList.add('hidden'); nameBtn.classList.add('hidden'); frameBtn.classList.add('hidden');
    }
    document.getElementById('frame-guest-badge').innerText = `Hai, ${currentGuestName || 'Tamu'}`;
}

document.getElementById('welcome-view-collection-btn').addEventListener('click', e => { e.stopPropagation(); openPersonalCollectionScreen(); });
welcomeScreen.addEventListener('click', () => {
    const flash = document.getElementById('shutter-flash-overlay');
    flash.classList.remove('flash-active'); void flash.offsetWidth; flash.classList.add('flash-active');
    setTimeout(() => {
        document.getElementById('guest-name-input').value = currentGuestName;
        updateReturningGuestShortcuts();
        showOnlyScreen(nameScreen);
    }, 180);
});

document.getElementById('continue-to-frame-btn').addEventListener('click', () => {
    const val = (document.getElementById('guest-name-input').value || '').trim();
    if (!val) { document.getElementById('name-error-msg').classList.remove('hidden'); return; }
    document.getElementById('name-error-msg').classList.add('hidden');
    currentGuestName = val;
    localStorage.setItem(STORAGE_KEYS.GUEST_NAME, currentGuestName);
    updateReturningGuestShortcuts();
    showOnlyScreen(frameScreen);
});

function render1x1StyleOptions() {
    const grid = document.getElementById('frame-1x1-options-grid');
    if (!grid) return;
    grid.innerHTML = '';
    FRAME_1X1_STYLE_OPTIONS.forEach(opt => {
        const card = document.createElement('button');
        card.type = 'button'; card.className = 'color-preview-card';
        card.onclick = () => select1x1Style(opt.key);
        const frameBox = document.createElement('div');
        frameBox.className = 'mini-color-frame'; frameBox.style.backgroundColor = '#F3E7DA';
        const img = document.createElement('img'); img.className = 'mini-color-png';
        loadFrameOverlayWithFallback(img, opt.variants.coksu);
        frameBox.appendChild(img);
        const label = document.createElement('span'); label.className = 'color-card-label'; label.innerText = opt.name;
        card.append(frameBox, label); grid.appendChild(card);
    });
}

function select1x1Style(styleKey) {
    selected1x1StyleKey = styleKey; selectedLayout = 1;
    document.getElementById('chosen-layout-label').innerText = `1x1 • ${get1x1StyleOption(styleKey).name}`;
    renderColorPreviewCards(1); showOnlyScreen(colorScreen);
}

function chooseLayout(count) {
    selectedLayout = count;
    if (count === 1) { render1x1StyleOptions(); showOnlyScreen(frame1x1OptionsScreen); return; }
    document.getElementById('chosen-layout-label').innerText = count === 6 ? 'Frame 3x2' : 'Frame 2x2';
    renderColorPreviewCards(count); showOnlyScreen(colorScreen);
}

function renderColorPreviewCards(layoutCount) {
    const grid = document.getElementById('color-preview-grid');
    grid.innerHTML = '';
    FRAME_COLOR_PRESETS.forEach(preset => {
        const card = document.createElement('button');
        card.type = 'button'; card.className = 'color-preview-card';
        card.onclick = () => selectFrame(preset.hex);
        const frameBox = document.createElement('div');
        frameBox.className = 'mini-color-frame'; frameBox.style.backgroundColor = preset.hex;
        const img = document.createElement('img'); img.className = 'mini-color-png';
        loadFrameOverlayWithFallback(img, getCustomPngFrame(layoutCount, preset.hex).src);
        frameBox.appendChild(img);
        const label = document.createElement('span'); label.className = 'color-card-label'; label.innerText = preset.name;
        card.append(frameBox, label); grid.appendChild(card);
    });
}

function selectFrame(color) {
    selectedColor = color; selectedEffect = 'none';
    document.querySelectorAll('.effect-preview-card').forEach(b => b.classList.toggle('active-effect', b.dataset.effect === 'none'));
    slotPhotos = new Array(selectedLayout).fill(null);
    activeSlotIndex = 0; draftPhotoData = null; cropModalDraft = null;
    isCameraActiveInSlot = true; isReviewingFilledSlot = false;
    generatedCollageByColor = {}; currentCollageDataUrl = "";
    resetVoiceState();
    showOnlyScreen(collageScreen);
    renderCollageBoard();
    startCamera();
}

function backToFrameScreen() {
    if (selectedLayout === 1 && colorScreen.classList.contains('active')) { render1x1StyleOptions(); showOnlyScreen(frame1x1OptionsScreen); return; }
    updateReturningGuestShortcuts(); showOnlyScreen(frameScreen);
}
function backToColorScreen() { clearSlotCountdown(); closeCropAdjustModal(); stopCamera(); renderColorPreviewCards(selectedLayout); showOnlyScreen(colorScreen); }
function backToCollageScreen() { draftPhotoData = null; isReviewingFilledSlot = false; showOnlyScreen(collageScreen); renderCollageBoard(); ensureCameraStreamAlive(); }
function backFromVoiceToPostColor() { renderPostColorOptions(); showOnlyScreen(postColorScreen); }
function backFromReviewToVoice() { document.getElementById('voice-collage-preview').src = currentCollageDataUrl; showOnlyScreen(voiceScreen); }
function startNewGuestFlow() {
    closePhotoZoomModal();
    resetVoiceState();
    updateReturningGuestShortcuts();
    showOnlyScreen(currentGuestName ? frameScreen : nameScreen);
}

function setPhotoEffect(effectName) {
    if (isCountingDown) return;
    selectedEffect = effectName || 'none';
    document.querySelectorAll('.effect-preview-card').forEach(b => b.classList.toggle('active-effect', b.dataset.effect === selectedEffect));
    renderCollageBoard();
}

function getCanvasFilterString(effectName) {
    if (effectName === 'bw') return 'grayscale(1) contrast(1.08) brightness(1.03)';
    if (effectName === 'vintage') return 'sepia(0.38) contrast(0.96) saturate(0.88) brightness(1.03)';
    if (effectName === 'vintagedistort') return 'sepia(0.45) contrast(1.18) saturate(0.82) hue-rotate(-8deg) brightness(0.98)';
    return 'none';
}

function getSlotPlacement(photoObj, slotAspect) {
    const photoAspect = photoObj.aspect || 1;
    const zoom = Math.max(1, Math.min(3, photoObj.scale || 1));
    const baseW = photoAspect >= slotAspect ? (photoAspect / slotAspect) : 1;
    const baseH = photoAspect >= slotAspect ? 1 : (slotAspect / photoAspect);
    const dispW = baseW * zoom, dispH = baseH * zoom;
    const maxPanX = Math.max(0, (dispW - 1) / 2), maxPanY = Math.max(0, (dispH - 1) / 2);
    return { dispW, dispH, maxPanX, maxPanY, offsetX: (photoObj.panX || 0) * maxPanX, offsetY: (photoObj.panY || 0) * maxPanY };
}

function applyPhotoPlacementToImg(imgEl, photoObj, slotAspect) {
    const p = getSlotPlacement(photoObj, slotAspect);
    imgEl.style.width = `${p.dispW * 100}%`; imgEl.style.height = `${p.dispH * 100}%`;
    imgEl.style.left = `${(0.5 + p.offsetX) * 100}%`; imgEl.style.top = `${(0.5 + p.offsetY) * 100}%`;
    imgEl.style.transform = 'translate(-50%, -50%)';
}

function makeIconBtn(type, title, onClick) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `slot-icon-btn ${type === 'check' ? 'check-btn' : 'refresh-btn'}`;
    btn.title = title;
    btn.innerText = type === 'check' ? '✓' : (type === 'crop' ? '⤢' : '↻');
    btn.onclick = (e) => { e.stopPropagation(); onClick(); };
    return btn;
}

function renderCollageBoard() {
    const customFrame = getCustomPngFrame(selectedLayout, selectedColor);
    collageOuter.style.backgroundColor = selectedColor;
    collageOuter.className = `collage-outer layout-${selectedLayout}`;
    collageBoard.className = `collage-board layout-${selectedLayout}`;
    collageBoard.innerHTML = '';
    collageActionsLayer.innerHTML = '';

    if (customFrame) {
        loadFrameOverlayWithFallback(customFrameOverlay, customFrame.src);
        customFrameOverlay.classList.remove('hidden');
        if (collageMergedFooter) collageMergedFooter.classList.add('hidden');
    } else {
        customFrameOverlay.classList.add('hidden');
        if (collageMergedFooter) collageMergedFooter.classList.remove('hidden');
    }

    const effectClass = `effect-${selectedEffect}`;
    video.className = effectClass;
    mirrorVideo.className = effectClass;

    const pairedActiveIndex = selectedLayout === 6 ? getPairedSlotIndex(activeSlotIndex, 6) : -1;

    for (let i = 0; i < selectedLayout; i++) {
        const slotRect = getCustomSlotRect(selectedLayout, i);
        const slotAspect = getActiveSlotAspect(selectedLayout, i);
        const leftPct = (slotRect.x / customFrame.canvasWidth) * 100;
        const topPct = (slotRect.y / customFrame.canvasHeight) * 100;
        const widthPct = (slotRect.width / customFrame.canvasWidth) * 100;
        const heightPct = (slotRect.height / customFrame.canvasHeight) * 100;
        const tilt = slotRect.tiltDeg || 0;

        const isActivePair = i === activeSlotIndex || (selectedLayout === 6 && i === pairedActiveIndex);

        const slot = document.createElement('div');
        slot.className = 'photo-slot' + (isActivePair ? ' selected' : '');
        slot.style.left = `${leftPct}%`; slot.style.top = `${topPct}%`;
        slot.style.width = `${widthPct}%`; slot.style.height = `${heightPct}%`;
        if (tilt) slot.style.transform = `rotate(${tilt}deg)`;
        applySlotShapeToElement(slot, slotRect);
        slot.onclick = () => selectSlot(i);

        if (isActivePair && draftPhotoData) {
            const img = document.createElement('img');
            img.src = draftPhotoData.src; img.className = `slot-adjusted-img ${effectClass}`;
            applyPhotoPlacementToImg(img, draftPhotoData, slotAspect);
            slot.appendChild(img);
        } else if (isActivePair && isCameraActiveInSlot) {
            const activeVid = i === activeSlotIndex ? video : mirrorVideo;
            slot.appendChild(activeVid);
            if (stream) {
                if (activeVid.srcObject !== stream) activeVid.srcObject = stream;
                activeVid.muted = true; activeVid.setAttribute('playsinline', '');
                const playPromise = activeVid.play();
                if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(() => {});
            }
            if (isCountingDown && countdownValue > 0) {
                const cd = document.createElement('div');
                cd.className = 'slot-countdown-overlay';
                cd.innerHTML = `<span class="slot-countdown-num">${countdownValue}</span>`;
                slot.appendChild(cd);
            }
        } else if (slotPhotos[i]) {
            const img = document.createElement('img');
            img.src = slotPhotos[i].src; img.className = `slot-adjusted-img ${effectClass}`;
            applyPhotoPlacementToImg(img, slotPhotos[i], slotAspect);
            slot.appendChild(img);
        } else {
            slot.innerHTML = `<span>${selectedLayout === 6 ? `Pose ${Math.floor(i / 2) + 1}` : `Tap ${i + 1}`}</span>`;
        }
        collageBoard.appendChild(slot);

        const badge = document.createElement('span');
        badge.className = 'slot-badge-floating'; badge.innerText = `#${i + 1}`;
        badge.style.left = `${Math.max(1, leftPct + 1)}%`; badge.style.top = `${Math.max(1, topPct + 1)}%`;
        collageActionsLayer.appendChild(badge);

        if (i === activeSlotIndex && draftPhotoData) {
            const act = document.createElement('div'); act.className = 'slot-actions-floating';
            act.style.left = `${leftPct + widthPct / 2}%`; act.style.top = `${topPct + heightPct - 4}%`;
            act.append(makeIconBtn('refresh', 'Retake', retakeDraftPhoto), makeIconBtn('check', 'Gunakan Foto', confirmDraftPhoto));
            collageActionsLayer.appendChild(act);
        } else if (i === activeSlotIndex && isReviewingFilledSlot && slotPhotos[i]) {
            const act = document.createElement('div'); act.className = 'slot-actions-floating';
            act.style.left = `${leftPct + widthPct / 2}%`; act.style.top = `${topPct + heightPct - 4}%`;
            if (slotPhotos[i].isGallery) act.appendChild(makeIconBtn('crop', 'Crop', () => openCropAdjustModal({ ...slotPhotos[i] })));
            act.appendChild(makeIconBtn('refresh', 'Ganti', retakeDraftPhoto));
            collageActionsLayer.appendChild(act);
        }
    }

    const allFilled = slotPhotos.every(Boolean);
    saveCollageBtn.disabled = !allFilled || isCountingDown || Boolean(draftPhotoData);

    const canCapture = !Boolean(draftPhotoData) && isCameraActiveInSlot && !isCountingDown;
    snapBtn.disabled = !canCapture;
    uploadGalleryBtn.disabled = !canCapture;

    const filledCount = slotPhotos.filter(Boolean).length;
    slotStatus.innerText = selectedLayout === 6
        ? `Pose #${Math.floor(activeSlotIndex / 2) + 1} • ${filledCount}/6`
        : `Slot #${activeSlotIndex + 1} • ${filledCount}/${selectedLayout}`;
}

function selectSlot(index) {
    if (isCountingDown) return;
    activeSlotIndex = selectedLayout === 6 ? (Math.floor(index / 2) * 2) : index;
    draftPhotoData = null;
    if (slotPhotos[activeSlotIndex]) { isCameraActiveInSlot = false; isReviewingFilledSlot = true; }
    else { isCameraActiveInSlot = true; isReviewingFilledSlot = false; }
    renderCollageBoard();
    if (isCameraActiveInSlot) ensureCameraStreamAlive();
}

async function startCamera() {
    try {
        stopCamera();
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } } });
        video.srcObject = stream; video.muted = true; video.setAttribute('playsinline', '');
        mirrorVideo.srcObject = stream; mirrorVideo.muted = true; mirrorVideo.setAttribute('playsinline', '');
        if (isCameraActiveInSlot && !draftPhotoData) {
            await video.play().catch(() => {});
            if (selectedLayout === 6) await mirrorVideo.play().catch(() => {});
        }
    } catch (e) {}
}

async function ensureCameraStreamAlive() {
    if (!stream || stream.getVideoTracks().every(t => t.readyState === 'ended')) await startCamera();
    else {
        if (video.srcObject !== stream) video.srcObject = stream;
        video.muted = true; video.setAttribute('playsinline', '');
        await video.play().catch(() => {});
        if (selectedLayout === 6) {
            if (mirrorVideo.srcObject !== stream) mirrorVideo.srcObject = stream;
            mirrorVideo.muted = true; mirrorVideo.setAttribute('playsinline', '');
            await mirrorVideo.play().catch(() => {});
        }
    }
}

function stopCamera() {
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
    video.srcObject = null;
    mirrorVideo.srcObject = null;
}
function clearSlotCountdown() { if (countdownTimerId) { clearInterval(countdownTimerId); countdownTimerId = null; } isCountingDown = false; countdownValue = 0; }

function captureActiveSlotNow() {
    if (!video.videoWidth) return;
    photoCanvas.width = video.videoWidth; photoCanvas.height = video.videoHeight;
    ctx.save();
    ctx.filter = getCanvasFilterString(selectedEffect);
    ctx.translate(photoCanvas.width, 0); ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, photoCanvas.width, photoCanvas.height);
    ctx.restore();

    const flash = document.getElementById('shutter-flash-overlay');
    flash.classList.remove('flash-active'); void flash.offsetWidth; flash.classList.add('flash-active');
    setTimeout(() => {
        draftPhotoData = { src: photoCanvas.toDataURL('image/jpeg', 0.85), aspect: photoCanvas.width / photoCanvas.height, scale: 1, panX: 0, panY: 0, isGallery: false };
        isCameraActiveInSlot = false; isReviewingFilledSlot = false;
        renderCollageBoard();
    }, 180);
}

snapBtn.addEventListener('click', () => {
    if (isCountingDown || !isCameraActiveInSlot || Boolean(draftPhotoData) || !video.videoWidth) return;
    isCountingDown = true; countdownValue = 3; renderCollageBoard();
    countdownTimerId = setInterval(() => {
        countdownValue--;
        if (countdownValue > 0) renderCollageBoard();
        else { clearSlotCountdown(); captureActiveSlotNow(); }
    }, 1000);
});

function assignPhotoToCurrentSlot(photoObj) {
    slotPhotos[activeSlotIndex] = { ...photoObj };
    if (selectedLayout === 6) slotPhotos[getPairedSlotIndex(activeSlotIndex, 6)] = { ...photoObj };
    draftPhotoData = null; isReviewingFilledSlot = false;
    const nextEmpty = slotPhotos.findIndex(item => item === null);
    if (nextEmpty !== -1) {
        activeSlotIndex = nextEmpty; isCameraActiveInSlot = true;
        renderCollageBoard(); ensureCameraStreamAlive();
    } else {
        isCameraActiveInSlot = false; renderCollageBoard();
    }
}

function retakeDraftPhoto() {
    if (isCountingDown) return;
    slotPhotos[activeSlotIndex] = null;
    if (selectedLayout === 6) slotPhotos[getPairedSlotIndex(activeSlotIndex, 6)] = null;
    draftPhotoData = null; isReviewingFilledSlot = false; isCameraActiveInSlot = true;
    renderCollageBoard(); ensureCameraStreamAlive();
}

function confirmDraftPhoto() {
    if (draftPhotoData && !isCountingDown) assignPhotoToCurrentSlot(draftPhotoData);
}

// ==========================================
// 5. MODAL CROP + DRAG (GESER) + ZOOM
// ==========================================
let isDraggingCrop = false, dragStartX = 0, dragStartY = 0, dragStartPanX = 0, dragStartPanY = 0;

function syncCropModalPreview() {
    if (!cropModalDraft) return;
    const rect = getCustomSlotRect(selectedLayout, activeSlotIndex);
    cropViewport.style.aspectRatio = `${rect.width} / ${rect.height}`;
    cropViewport.style.transform = rect.tiltDeg ? `rotate(${rect.tiltDeg}deg)` : '';
    applySlotShapeToElement(cropViewport, rect);
    cropPreviewImg.src = cropModalDraft.src;
    cropPreviewImg.className = `crop-preview-img effect-${selectedEffect}`;
    applyPhotoPlacementToImg(cropPreviewImg, cropModalDraft, rect.width / rect.height);
    adjustZoomSlider.value = String(cropModalDraft.scale || 1);
    adjustZoomVal.innerText = `${(cropModalDraft.scale || 1).toFixed(1)}x`;
}

function openCropAdjustModal(photoObj) { cropModalDraft = { ...photoObj }; syncCropModalPreview(); cropAdjustModal.classList.remove('hidden'); }
function closeCropAdjustModal() { cropModalDraft = null; isDraggingCrop = false; cropViewport.style.transform = ''; clearConcaveNotchMask(cropViewport); cropAdjustModal.classList.add('hidden'); }
function updateCropModalZoom(val) { if (!cropModalDraft) return; cropModalDraft.scale = Math.max(1, Math.min(3, Number(val) || 1)); syncCropModalPreview(); }

cropViewport.addEventListener('pointerdown', (e) => {
    if (!cropModalDraft) return;
    isDraggingCrop = true;
    dragStartX = e.clientX; dragStartY = e.clientY;
    dragStartPanX = cropModalDraft.panX || 0; dragStartPanY = cropModalDraft.panY || 0;
    cropViewport.setPointerCapture?.(e.pointerId);
});

cropViewport.addEventListener('pointermove', (e) => {
    if (!isDraggingCrop || !cropModalDraft) return;
    const rect = getCustomSlotRect(selectedLayout, activeSlotIndex);
    const vp = cropViewport.getBoundingClientRect();
    const p = getSlotPlacement(cropModalDraft, rect.width / rect.height);
    const dx = (e.clientX - dragStartX) / Math.max(1, vp.width);
    const dy = (e.clientY - dragStartY) / Math.max(1, vp.height);
    cropModalDraft.panX = p.maxPanX > 0 ? Math.max(-1, Math.min(1, dragStartPanX + dx / p.maxPanX)) : 0;
    cropModalDraft.panY = p.maxPanY > 0 ? Math.max(-1, Math.min(1, dragStartPanY + dy / p.maxPanY)) : 0;
    syncCropModalPreview();
});

['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => {
    cropViewport.addEventListener(ev, () => { isDraggingCrop = false; });
});

uploadGalleryBtn.addEventListener('click', () => {
    if (uploadGalleryBtn.disabled) return;
    galleryFileInput.value = ''; galleryFileInput.click();
});
document.getElementById('crop-change-photo-btn').addEventListener('click', () => { galleryFileInput.value = ''; galleryFileInput.click(); });
galleryFileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = ev => {
        const img = new Image();
        img.onload = () => {
            const c = document.createElement('canvas');
            const ratio = Math.min(1, 1400 / Math.max(img.width, img.height));
            c.width = Math.round(img.width * ratio); c.height = Math.round(img.height * ratio);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            openCropAdjustModal({ src: c.toDataURL('image/jpeg', 0.88), aspect: c.width / c.height, scale: 1.05, panX: 0, panY: 0, isGallery: true });
        };
        img.src = ev.target.result;
    };
    r.readAsDataURL(file);
});

adjustZoomSlider.addEventListener('input', e => updateCropModalZoom(e.target.value));
document.getElementById('zoom-out-btn').addEventListener('click', () => updateCropModalZoom((cropModalDraft?.scale || 1) - 0.15));
document.getElementById('zoom-in-btn').addEventListener('click', () => updateCropModalZoom((cropModalDraft?.scale || 1) + 0.15));
document.getElementById('crop-reset-btn').addEventListener('click', () => { if (cropModalDraft) { cropModalDraft.scale = 1; cropModalDraft.panX = 0; cropModalDraft.panY = 0; syncCropModalPreview(); } });
document.getElementById('crop-close-btn').addEventListener('click', closeCropAdjustModal);
document.getElementById('crop-apply-btn').addEventListener('click', () => {
    if (!cropModalDraft) return;
    const chosen = { ...cropModalDraft };
    closeCropAdjustModal();
    assignPhotoToCurrentSlot(chosen);
});

// ==========================================
// 6. GENERATE KOLASE & PREVIEW
// ==========================================
function loadImageWithCandidates(candidates) {
    return new Promise((res, rej) => {
        let i = 0; const img = new Image();
        img.onload = () => res(img);
        img.onerror = () => (++i < candidates.length ? img.src = candidates[i] : rej(new Error('Load fail')));
        img.src = candidates[0];
    });
}

async function generateCollage(frameHexColor = selectedColor) {
    const customFrame = getCustomPngFrame(selectedLayout, frameHexColor);
    const canvas = document.createElement('canvas');
    canvas.width = 1080; canvas.height = 1920;
    const fCtx = canvas.getContext('2d');
    const filterStr = getCanvasFilterString(selectedEffect);
    const imgs = await Promise.all(slotPhotos.map(p => loadImageWithCandidates([p.src])));

    fCtx.fillStyle = frameHexColor; fCtx.fillRect(0, 0, 1080, 1920);
    imgs.forEach((img, idx) => {
        const rect = getCustomSlotRect(selectedLayout, idx);
        const p = getSlotPlacement({ ...slotPhotos[idx], aspect: img.width / img.height }, rect.width / rect.height);
        const drawW = p.dispW * rect.width, drawH = p.dispH * rect.height;
        const drawX = rect.x + (0.5 + p.offsetX) * rect.width - drawW / 2;
        const drawY = rect.y + (0.5 + p.offsetY) * rect.height - drawH / 2;
        const cx = rect.x + rect.width / 2, cy = rect.y + rect.height / 2;
        fCtx.save();
        if (rect.tiltDeg) { fCtx.translate(cx, cy); fCtx.rotate((rect.tiltDeg * Math.PI) / 180); fCtx.translate(-cx, -cy); }
        buildSlotCanvasPath(fCtx, rect);
        fCtx.clip(); fCtx.filter = filterStr;
        fCtx.drawImage(img, drawX, drawY, drawW, drawH);
        fCtx.restore();
    });

    if (customFrame) {
        try {
            const frameImg = await loadImageWithCandidates([customFrame.src, customFrame.src.replace(/\.png$/i, '')]);
            fCtx.drawImage(frameImg, 0, 0, 1080, 1920);
        } catch (e) {}
    }
    return canvas.toDataURL('image/jpeg', 0.85);
}

saveCollageBtn.addEventListener('click', async () => {
    stopCamera();
    await buildAllFrameColorVariants();
    document.getElementById('post-color-main-preview').src = currentCollageDataUrl;
    renderPostColorOptions();
    showOnlyScreen(postColorScreen);
});

async function buildAllFrameColorVariants() {
    generatedCollageByColor = {};
    for (const preset of FRAME_COLOR_PRESETS) generatedCollageByColor[preset.hex] = await generateCollage(preset.hex);
    currentCollageDataUrl = generatedCollageByColor[selectedColor];
}

async function applyFrameColorToResult(hex) {
    selectedColor = hex;
    currentCollageDataUrl = generatedCollageByColor[hex] || await generateCollage(hex);
    document.getElementById('post-color-main-preview').src = currentCollageDataUrl;
    document.getElementById('voice-collage-preview').src = currentCollageDataUrl;
    document.getElementById('roll-photo-img').src = currentCollageDataUrl;
    document.getElementById('review-image').src = currentCollageDataUrl;
    renderPostColorOptions(); renderReviewColorPills();
}

function renderPostColorOptions() {
    const grid = document.getElementById('post-color-options-grid');
    grid.innerHTML = '';
    FRAME_COLOR_PRESETS.forEach(p => {
        const active = p.hex.toLowerCase() === selectedColor.toLowerCase();
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'post-color-card' + (active ? ' active-frame-color' : '');
        b.onclick = () => applyFrameColorToResult(p.hex);
        b.innerHTML = `${active ? '<span class="post-color-check">✓</span>' : ''}<img class="post-color-thumb" src="${generatedCollageByColor[p.hex] || currentCollageDataUrl}"><div class="post-color-swatch-row"><span class="post-color-dot" style="background:${p.hex}"></span><span class="color-card-label">${p.name}</span></div>`;
        grid.appendChild(b);
    });
}

function renderReviewColorPills() {
    const pills = document.getElementById('review-color-pills');
    pills.innerHTML = '';
    FRAME_COLOR_PRESETS.forEach(p => {
        const active = p.hex.toLowerCase() === selectedColor.toLowerCase();
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'review-color-pill' + (active ? ' active-pill' : '');
        b.onclick = () => applyFrameColorToResult(p.hex);
        b.innerHTML = `<span class="post-color-dot" style="background:${p.hex}"></span><span>${p.name}</span>`;
        pills.appendChild(b);
    });
}

document.getElementById('confirm-post-color-btn').addEventListener('click', () => {
    document.getElementById('voice-collage-preview').src = currentCollageDataUrl;
    showOnlyScreen(voiceScreen);
});

// ==========================================
// 7. VOICE NOTE + WAVEFORM + ROLL + KIRIM
// ==========================================
recordBtn.addEventListener('click', async () => {
    try {
        audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(audioStream); mediaRecorder.start(); audioChunks = [];
        voiceRecordingWave.classList.remove('hidden');
        audioPlaybackBox.classList.add('hidden');
        mediaRecorder.ondataavailable = e => audioChunks.push(e.data);
        mediaRecorder.onstop = () => {
            voiceRecordingWave.classList.add('hidden');
            audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
            audioPreviewEl.src = URL.createObjectURL(audioBlob);
            audioPlaybackBox.classList.remove('hidden');
            recordBtn.classList.remove('hidden'); stopBtn.classList.add('hidden');
            if (audioStream) { audioStream.getTracks().forEach(t => t.stop()); audioStream = null; }
        };
        recordBtn.classList.add('hidden'); stopBtn.classList.remove('hidden');
    } catch (e) { alert("Gagal akses mic"); }
});

stopBtn.addEventListener('click', () => { if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop(); });
document.getElementById('retake-audio-btn').addEventListener('click', () => resetVoiceState());

document.getElementById('proceed-review-btn').addEventListener('click', async () => {
    if (audioBlob) {
        currentAudioDataUrl = await new Promise(res => { const r = new FileReader(); r.onloadend = () => res(r.result); r.readAsDataURL(audioBlob); });
    } else {
        currentAudioDataUrl = "";
    }
    document.getElementById('review-guest-label').innerText = `Dari: ${currentGuestName || 'Tamu'}`;
    document.getElementById('review-image').src = currentCollageDataUrl;
    renderReviewColorPills();
    const voiceCard = document.getElementById('review-voice-card');
    if (currentAudioDataUrl) { voiceCard.classList.remove('hidden'); reviewAudioPlayer.src = currentAudioDataUrl; }
    else { voiceCard.classList.add('hidden'); reviewAudioPlayer.removeAttribute('src'); }

    const rollImg = document.getElementById('roll-photo-img');
    rollImg.src = currentCollageDataUrl; rollImg.classList.remove('rolling-out');
    showOnlyScreen(rollScreen);
    requestAnimationFrame(() => requestAnimationFrame(() => rollImg.classList.add('rolling-out')));
    if (rollTimer) clearTimeout(rollTimer);
    rollTimer = setTimeout(() => showOnlyScreen(reviewScreen), 1850);
});

reviewPlayBtn.addEventListener('click', () => {
    if (!reviewAudioPlayer.src) return;
    if (reviewAudioPlayer.paused) { reviewAudioPlayer.play().catch(() => {}); reviewPlayBtn.innerText = '❚❚'; reviewEq.classList.add('playing'); }
    else { reviewAudioPlayer.pause(); reviewPlayBtn.innerText = '▶'; reviewEq.classList.remove('playing'); }
});

document.getElementById('send-to-couple-btn').addEventListener('click', async () => {
    showOnlyScreen(sendingScreen);
    try {
        const nowMs = Date.now();
        const docRef = await db.collection("guest_submissions").add({
            deviceId: currentDeviceId, guestName: currentGuestName || "Tamu",
            imageData: currentCollageDataUrl, audioData: currentAudioDataUrl || "",
            createdAtMs: nowMs, timestamp: firebase.firestore.FieldValue.serverTimestamp()
        });
        saveCachedSubmissions([{ id: docRef.id, guestName: currentGuestName || "Tamu", imageData: currentCollageDataUrl, audioData: currentAudioDataUrl || "", createdAtMs: nowMs }, ...myPersonalSubmissions]);
        resetVoiceState();
        openPersonalCollectionScreen();
    } catch (e) { alert("Gagal kirim: " + e.message); showOnlyScreen(reviewScreen); }
});

function renderPersonalCollectionList() {
    const listEl = document.getElementById('my-collection-list');
    const total = myPersonalSubmissions.length;
    document.getElementById('result-guest-heading').innerText = total > 1 ? `Koleksi Foto ${currentGuestName || 'Kamu'} (${total})` : `Terkirim ke Ara & Eri`;
    document.getElementById('result-collection-count').innerText = `${total} foto tersimpan`;
    listEl.className = `my-collection-list ${total > 1 ? 'multi-item' : 'single-item'}`;
    listEl.innerHTML = '';
    myPersonalSubmissions.forEach((item, idx) => {
        const card = document.createElement('div'); card.className = 'my-photo-card';
        if (item.imageData) {
            const img = document.createElement('img'); img.className = 'my-photo-thumb'; img.src = item.imageData;
            img.onclick = () => openPhotoZoomModal(`Foto-${total - idx}`, `${currentGuestName || 'Tamu'} #${total - idx}`, item.imageData);
            card.appendChild(img);
            const bar = document.createElement('div'); bar.className = 'my-photo-actions';
            const saveBtn = document.createElement('button'); saveBtn.type = 'button'; saveBtn.className = 'inline-action-btn save-btn'; saveBtn.innerText = 'Save';
            saveBtn.onclick = () => downloadPhotoToDevice(`Foto-${total - idx}`, item.imageData);
            const igBtn = document.createElement('button'); igBtn.type = 'button'; igBtn.className = 'inline-action-btn ig-btn'; igBtn.innerText = 'IG Story';
            igBtn.onclick = () => uploadPhotoToIgStory(`Foto-${total - idx}`, item.imageData);
            bar.append(saveBtn, igBtn); card.appendChild(bar);
        }
        if (item.audioData) { const a = document.createElement('audio'); a.controls = true; a.src = item.audioData; a.style.width = '100%'; card.appendChild(a); }
        listEl.appendChild(card);
    });
}

async function openPersonalCollectionScreen() {
    renderPersonalCollectionList(); showOnlyScreen(resultScreen);
    await syncMySubmissionsFromCloud(); renderPersonalCollectionList();
}

function openPhotoZoomModal(tag, title, dataUrl) {
    document.getElementById('zoom-modal-title').innerText = title;
    document.getElementById('zoom-modal-img').src = dataUrl;
    document.getElementById('zoom-download-btn').onclick = () => downloadPhotoToDevice(tag, dataUrl);
    document.getElementById('zoom-ig-btn').onclick = () => uploadPhotoToIgStory(tag, dataUrl);
    photoZoomModal.classList.remove('hidden');
}
function closePhotoZoomModal() { photoZoomModal.classList.add('hidden'); }
function downloadPhotoToDevice(tag, dataUrl) { const a = document.createElement('a'); a.download = `Ara-Eri-${tag}.jpg`; a.href = dataUrl; a.click(); }
async function uploadPhotoToIgStory(tag, dataUrl) {
    const arr = dataUrl.split(','), mime = arr[0].match(/:(.*?);/)[1], bstr = atob(arr[1]);
    const u8 = new Uint8Array(bstr.length); for (let i = 0; i < bstr.length; i++) u8[i] = bstr.charCodeAt(i);
    const file = new File([u8], `Ara-Eri-${tag}.jpg`, { type: mime });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: 'Ara & Eri • #forevERInlovewithARA' }); return; } catch (e) {}
    }
    downloadPhotoToDevice(tag, dataUrl);
}

(async function initBoothRecognition() {
    updateReturningGuestShortcuts();
    if (localStorage.getItem(STORAGE_KEYS.ACTIVE_VIEW) === 'collection' && myPersonalSubmissions.length > 0) {
        renderPersonalCollectionList(); showOnlyScreen(resultScreen);
    }
    await syncMySubmissionsFromCloud();
})();