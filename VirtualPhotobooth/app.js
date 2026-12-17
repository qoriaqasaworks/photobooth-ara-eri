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

// Pilihan 3 Warna Frame
const FRAME_COLOR_PRESETS = [
    { key: 'coksu', hex: '#F3E7DA', name: 'Coklat Susu', textColor: '#3b1820' },
    { key: 'coktu', hex: '#7F5539', name: 'Coklat Tua', textColor: '#fffbf7' },
    { key: 'mer',   hex: '#4A0D18', name: 'Maroon', textColor: '#fffbf7' }
];

// Konfigurasi Frame PNG Custom & Varian Warnanya (kanvas 1080 x 1920 px)
const CUSTOM_PNG_FRAMES = {
    1: {
        canvasWidth: 1080,
        canvasHeight: 1920,
        variants: {
            coksu: 'assets/frame-1x1-coksu.png',
            coktu: 'assets/frame-1x1-coktu.png',
            mer: 'assets/frame-1x1-mer.png'
        },
        slots: [
            { x: 90, y: 200, width: 900, height: 1125, curveRadius: 0 }
        ]
    },
    3: {
        canvasWidth: 1080,
        canvasHeight: 1920,
        variants: {
            coksu: 'assets/frame-3x1-coksu.png',
            coktu: 'assets/frame-3x1-coktu.png',
            mer: 'assets/frame-3x1-mer.png'
        },
        slots: [
            { x: 150, y: 470,  width: 780, height: 320, curveRadius: 20 }, // Cam 1 (Top Frame - Notched Curve)
            { x: 150, y: 815,  width: 780, height: 320, curveRadius: 20 }, // Cam 2 (Middle Frame - Notched Curve)
            { x: 150, y: 1160, width: 780, height: 320, curveRadius: 20 }  // Cam 3 (Bottom Frame - Notched Curve)
        ]
    },
    4: {
        canvasWidth: 1080,
        canvasHeight: 1920,
        variants: {
            coksu: 'assets/frame-2x2-coksu.png',
            coktu: 'assets/frame-2x2-coktu.png',
            mer: 'assets/frame-2x2-mer.png'
        },
        slots: [
            { x: 110, y: 450,  width: 410, height: 565, curveRadius: 35 }, // Cam 1 (Notched Curve)
            { x: 560, y: 450,  width: 410, height: 565, curveRadius: 35 }, // Cam 2 (Notched Curve)
            { x: 110, y: 1055, width: 410, height: 565, curveRadius: 35 }, // Cam 3 (Notched Curve)
            { x: 560, y: 1055, width: 410, height: 565, curveRadius: 35 }  // Cam 4 (Notched Curve)
        ]
    }
};

function getFramePresetByHex(hexColor = selectedColor) {
    return FRAME_COLOR_PRESETS.find(
        p => p.hex.toLowerCase() === String(hexColor).toLowerCase()
    ) || FRAME_COLOR_PRESETS[0];
}

function getCustomPngFrame(layoutCount = selectedLayout, frameHexColor = selectedColor) {
    const config = CUSTOM_PNG_FRAMES[layoutCount];
    if (!config) return null;
    const preset = getFramePresetByHex(frameHexColor);
    const src = (config.variants && config.variants[preset.key]) || config.src;
    return {
        src,
        canvasWidth: config.canvasWidth,
        canvasHeight: config.canvasHeight,
        slots: config.slots
    };
}

function getCustomSlotRect(layoutCount = selectedLayout, slotIndex = activeSlotIndex) {
    const customFrame = getCustomPngFrame(layoutCount);
    if (!customFrame) return null;
    if (Array.isArray(customFrame.slots) && customFrame.slots.length > 0) {
        return customFrame.slots[slotIndex] || customFrame.slots[0];
    }
    return {
        x: customFrame.slotX,
        y: customFrame.slotY,
        width: customFrame.slotWidth,
        height: customFrame.slotHeight,
        curveRadius: 0
    };
}

function getActiveSlotAspect(layoutCount = selectedLayout, slotIndex = activeSlotIndex) {
    const slotRect = getCustomSlotRect(layoutCount, slotIndex);
    return slotRect ? (slotRect.width / slotRect.height) : 1;
}

// Helper bentuk sudut cekung (Concave Inverted / Notched Curve) untuk Canvas & CSS
function buildConcaveNotchPath(targetCtx, x, y, w, h, radius) {
    const r = Math.max(0, Math.min(radius || 0, w / 2, h / 2));
    targetCtx.beginPath();
    if (r <= 0) {
        targetCtx.rect(x, y, w, h);
        targetCtx.closePath();
        return;
    }
    targetCtx.moveTo(x + r, y);
    targetCtx.lineTo(x + w - r, y);
    targetCtx.arc(x + w, y, r, Math.PI, Math.PI / 2, true);          // Kanan atas
    targetCtx.lineTo(x + w, y + h - r);
    targetCtx.arc(x + w, y + h, r, -Math.PI / 2, Math.PI, true);     // Kanan bawah
    targetCtx.lineTo(x + r, y + h);
    targetCtx.arc(x, y + h, r, 0, -Math.PI / 2, true);               // Kiri bawah
    targetCtx.lineTo(x, y + r);
    targetCtx.arc(x, y, r, Math.PI / 2, 0, true);                    // Kiri atas
    targetCtx.closePath();
}

function buildConcaveNotchSvgMaskUrl(w, h, radius) {
    const r = Math.max(0, Math.min(radius || 0, w / 2, h / 2));
    const pathD = [
        `M ${r} 0`,
        `L ${w - r} 0`,
        `A ${r} ${r} 0 0 0 ${w} ${r}`,
        `L ${w} ${h - r}`,
        `A ${r} ${r} 0 0 0 ${w - r} ${h}`,
        `L ${r} ${h}`,
        `A ${r} ${r} 0 0 0 0 ${h - r}`,
        `L 0 ${r}`,
        `A ${r} ${r} 0 0 0 ${r} 0`,
        'Z'
    ].join(' ');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${pathD}" fill="black"/></svg>`;
    return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

function applyConcaveNotchMask(el, w, h, radius) {
    const maskUrl = buildConcaveNotchSvgMaskUrl(w, h, radius);
    el.style.webkitMaskImage = maskUrl;
    el.style.maskImage = maskUrl;
    el.style.webkitMaskSize = '100% 100%';
    el.style.maskSize = '100% 100%';
    el.style.webkitMaskRepeat = 'no-repeat';
    el.style.maskRepeat = 'no-repeat';
}

function clearConcaveNotchMask(el) {
    el.style.webkitMaskImage = '';
    el.style.maskImage = '';
    el.style.webkitMaskSize = '';
    el.style.maskSize = '';
    el.style.webkitMaskRepeat = '';
    el.style.maskRepeat = '';
}

function loadFrameOverlayWithFallback(imgEl, primarySrc) {
    const noExt = primarySrc.replace(/\.png$/i, '');
    const candidates = [
        primarySrc,
        noExt,
        './' + primarySrc,
        '../' + primarySrc
    ];
    let idx = 0;

    imgEl.onerror = () => {
        idx++;
        if (idx < candidates.length) {
            imgEl.src = candidates[idx];
        } else {
            imgEl.classList.add('hidden');
            console.error('File frame tidak ditemukan. Cek lokasi & nama file:', candidates);
        }
    };
    imgEl.src = candidates[0];
}

// ==========================================
// 2. IDENTITAS PERANGKAT TAMU & STORAGE LOKAL
// ==========================================
const STORAGE_KEYS = {
    DEVICE_ID: 'ae_pb_device_id_v1',
    GUEST_NAME: 'ae_pb_guest_name_v1',
    MY_PHOTOS: 'ae_pb_my_photos_v1',
    ACTIVE_VIEW: 'ae_pb_active_view_v1'
};

function getOrCreateDeviceId() {
    let id = localStorage.getItem(STORAGE_KEYS.DEVICE_ID);
    if (!id) {
        id = 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
        localStorage.setItem(STORAGE_KEYS.DEVICE_ID, id);
    }
    return id;
}

const currentDeviceId = getOrCreateDeviceId();
let currentGuestName = (localStorage.getItem(STORAGE_KEYS.GUEST_NAME) || '').trim();
let myPersonalSubmissions = loadCachedSubmissions();

function loadCachedSubmissions() {
    try {
        const raw = localStorage.getItem(STORAGE_KEYS.MY_PHOTOS);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

function saveCachedSubmissions(list) {
    myPersonalSubmissions = list;
    const trimmed = list.slice(0, 8);
    for (let maxKeep = trimmed.length; maxKeep >= 0; maxKeep--) {
        try {
            localStorage.setItem(STORAGE_KEYS.MY_PHOTOS, JSON.stringify(trimmed.slice(0, maxKeep)));
            break;
        } catch (e) {
            // Fallback jika kuota localStorage terbatas; Firestore tetap menyimpan semua data
        }
    }
}

function syncMySubmissionsFromCloud() {
    return db.collection("guest_submissions")
        .where("deviceId", "==", currentDeviceId)
        .get()
        .then((snapshot) => {
            if (snapshot.empty) return myPersonalSubmissions;
            const cloudItems = [];
            snapshot.forEach((doc) => {
                const d = doc.data();
                const tsMillis = d.timestamp && typeof d.timestamp.toMillis === 'function'
                    ? d.timestamp.toMillis()
                    : (d.createdAtMs || 0);
                cloudItems.push({
                    id: doc.id,
                    guestName: d.guestName || currentGuestName || 'Tamu',
                    imageData: d.imageData || '',
                    audioData: d.audioData || '',
                    createdAtMs: tsMillis
                });
            });
            cloudItems.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
            saveCachedSubmissions(cloudItems);
            updateReturningGuestShortcuts();
            return cloudItems;
        })
        .catch(() => myPersonalSubmissions);
}

// ==========================================
// 3. VARIABEL GLOBAL STUDIO
// ==========================================
let selectedColor = FRAME_COLOR_PRESETS[0].hex;
let selectedLayout = 1; // 1 = 1x1, 3 = 3x1, 4 = 2x2
let selectedEffect = 'none';
let slotPhotos = []; // item: { src, aspect, scale, panX, panY, isGallery } atau null
let activeSlotIndex = 0;
let draftPhotoData = null;
let cropModalDraft = null;
let isCameraActiveInSlot = true;
let isReviewingFilledSlot = false;
let generatedCollageByColor = {}; // Cache 3 hasil render warna frame dari foto jepretan tamu
let currentCollageDataUrl = "";
let currentAudioDataUrl = "";

let isCountingDown = false;
let countdownTimerId = null;
let countdownValue = 0;

let audioBlob = null;
let mediaRecorder;
let audioChunks = [];
let audioStream;
let audioContext;
let analyser;
let waveformRafId = null;
let stream;
let rollTimer = null;

const video = document.createElement('video');
video.autoplay = true;
video.playsInline = true;
video.muted = true;

// ==========================================
// 4. ELEMEN DOM & NAVIGASI LAYAR
// ==========================================
const welcomeScreen = document.getElementById('welcome-screen');
const nameScreen = document.getElementById('name-screen');
const frameScreen = document.getElementById('frame-screen');
const colorScreen = document.getElementById('color-screen');
const collageScreen = document.getElementById('collage-screen');
const postColorScreen = document.getElementById('post-color-screen');
const voiceScreen = document.getElementById('voice-screen');
const rollScreen = document.getElementById('roll-screen');
const reviewScreen = document.getElementById('review-screen');
const sendingScreen = document.getElementById('sending-screen');
const resultScreen = document.getElementById('result-screen');

const welcomeReturningBox = document.getElementById('welcome-returning-box');
const welcomeGuestName = document.getElementById('welcome-guest-name');
const welcomeViewCollectionBtn = document.getElementById('welcome-view-collection-btn');

const guestNameInput = document.getElementById('guest-name-input');
const nameErrorMsg = document.getElementById('name-error-msg');
const continueToFrameBtn = document.getElementById('continue-to-frame-btn');
const nameScreenCollectionBtn = document.getElementById('name-screen-collection-btn');
const frameGuestBadge = document.getElementById('frame-guest-badge');
const frameCollectionShortcut = document.getElementById('frame-collection-shortcut');

const chosenLayoutLabel = document.getElementById('chosen-layout-label');
const colorPreviewGrid = document.getElementById('color-preview-grid');
const postColorMainPreview = document.getElementById('post-color-main-preview');
const postColorOptionsGrid = document.getElementById('post-color-options-grid');
const reviewColorPills = document.getElementById('review-color-pills');
const rollPhotoImg = document.getElementById('roll-photo-img');
const shutterFlashOverlay = document.getElementById('shutter-flash-overlay');

const galleryFileInput = document.getElementById('gallery-file-input');
const uploadGalleryBtn = document.getElementById('upload-gallery-btn');

// Elemen Modal Crop & Zoom Besar
const cropAdjustModal = document.getElementById('crop-adjust-modal');
const cropModalTitle = document.getElementById('crop-modal-title');
const cropViewport = document.getElementById('crop-viewport');
const cropPreviewImg = document.getElementById('crop-preview-img');
const adjustZoomSlider = document.getElementById('adjust-zoom-slider');
const adjustZoomVal = document.getElementById('adjust-zoom-val');
const zoomOutBtn = document.getElementById('zoom-out-btn');
const zoomInBtn = document.getElementById('zoom-in-btn');
const cropResetBtn = document.getElementById('crop-reset-btn');
const cropCloseBtn = document.getElementById('crop-close-btn');
const cropChangePhotoBtn = document.getElementById('crop-change-photo-btn');
const cropApplyBtn = document.getElementById('crop-apply-btn');

// Elemen Modal Perbesar Foto
const photoZoomModal = document.getElementById('photo-zoom-modal');
const zoomModalTitle = document.getElementById('zoom-modal-title');
const zoomModalImg = document.getElementById('zoom-modal-img');
const zoomDownloadBtn = document.getElementById('zoom-download-btn');
const zoomIgBtn = document.getElementById('zoom-ig-btn');

// Elemen Audio Review
const reviewAudioPlayer = document.getElementById('review-audio-player');
const reviewPlayBtn = document.getElementById('review-play-btn');
const reviewSeek = document.getElementById('review-seek');
const reviewVoiceTime = document.getElementById('review-voice-time');
const reviewEq = document.getElementById('review-eq');

function stopReviewAudio() {
    reviewAudioPlayer.pause();
    reviewPlayBtn.innerText = '▶';
    reviewEq.classList.remove('playing');
}

function stopAllCollectionAudios() {
    document.querySelectorAll('#my-collection-list audio').forEach(a => a.pause());
    document.querySelectorAll('#my-collection-list .wedding-play-btn').forEach(b => (b.innerText = '▶'));
    document.querySelectorAll('#my-collection-list .mini-eq').forEach(eq => eq.classList.remove('playing'));
}

function showOnlyScreen(targetScreen) {
    if (targetScreen !== reviewScreen) stopReviewAudio();
    if (targetScreen !== resultScreen) stopAllCollectionAudios();
    if (targetScreen !== collageScreen) {
        clearSlotCountdown();
        closeCropAdjustModal();
    }

    if (targetScreen === resultScreen) {
        localStorage.setItem(STORAGE_KEYS.ACTIVE_VIEW, 'collection');
    } else {
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_VIEW);
    }

    [welcomeScreen, nameScreen, frameScreen, colorScreen, collageScreen, postColorScreen, voiceScreen, rollScreen, reviewScreen, sendingScreen, resultScreen].forEach(scr => {
        scr.classList.remove('active', 'fade-out');
        scr.classList.add('hidden');
    });
    targetScreen.classList.remove('hidden');
    targetScreen.classList.add('active');
}

function playCameraShutterEffect(onMidway) {
    shutterFlashOverlay.classList.remove('flash-active');
    void shutterFlashOverlay.offsetWidth;
    shutterFlashOverlay.classList.add('flash-active');
    setTimeout(() => { if (typeof onMidway === 'function') onMidway(); }, 180);
}

function updateReturningGuestShortcuts() {
    const count = myPersonalSubmissions.length;
    if (count > 0) {
        welcomeReturningBox.classList.remove('hidden');
        welcomeGuestName.innerText = currentGuestName || 'Tamu';
        welcomeViewCollectionBtn.innerText = `🖼️ Buka Koleksi Fotoku (${count})`;
        nameScreenCollectionBtn.classList.remove('hidden');
        nameScreenCollectionBtn.innerText = `🖼️ Koleksiku (${count})`;
        frameCollectionShortcut.classList.remove('hidden');
        frameCollectionShortcut.innerText = `Koleksi (${count})`;
    } else {
        welcomeReturningBox.classList.add('hidden');
        nameScreenCollectionBtn.classList.add('hidden');
        frameCollectionShortcut.classList.add('hidden');
    }
    frameGuestBadge.innerText = `Hai, ${currentGuestName || 'Tamu'}`;
}

welcomeViewCollectionBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openPersonalCollectionScreen();
});

welcomeScreen.addEventListener('click', () => {
    playCameraShutterEffect(() => {
        welcomeScreen.classList.add('fade-out');
        setTimeout(() => openNameScreen(), 350);
    });
});

function openNameScreen() {
    guestNameInput.value = currentGuestName;
    nameErrorMsg.classList.add('hidden');
    updateReturningGuestShortcuts();
    showOnlyScreen(nameScreen);
    setTimeout(() => guestNameInput.focus(), 120);
}

function submitGuestNameAndProceed() {
    const typedName = (guestNameInput.value || '').trim();
    if (!typedName) {
        nameErrorMsg.classList.remove('hidden');
        guestNameInput.focus();
        return;
    }
    nameErrorMsg.classList.add('hidden');
    currentGuestName = typedName;
    localStorage.setItem(STORAGE_KEYS.GUEST_NAME, currentGuestName);
    updateReturningGuestShortcuts();
    showOnlyScreen(frameScreen);
}

continueToFrameBtn.addEventListener('click', submitGuestNameAndProceed);
guestNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitGuestNameAndProceed();
});
guestNameInput.addEventListener('input', () => {
    if (guestNameInput.value.trim()) nameErrorMsg.classList.add('hidden');
});

// ==========================================
// 5. PILIH LAYOUT & WARNA FRAME
// ==========================================
function renderColorPreviewCards(layoutCount) {
    colorPreviewGrid.innerHTML = '';
    const layoutClass = layoutCount === 4 ? 'mini-4x2' : (layoutCount === 3 ? 'mini-3x1' : 'mini-1x1');

    FRAME_COLOR_PRESETS.forEach((preset) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'color-preview-card';
        card.onclick = () => selectFrame(preset.hex);

        const miniFrame = document.createElement('div');
        miniFrame.className = 'mini-color-frame';
        miniFrame.style.backgroundColor = preset.hex;

        const customFrame = getCustomPngFrame(layoutCount, preset.hex);
        if (customFrame) {
            const pngOverlay = document.createElement('img');
            pngOverlay.className = 'mini-color-png';
            pngOverlay.alt = preset.name;
            loadFrameOverlayWithFallback(pngOverlay, customFrame.src);
            miniFrame.appendChild(pngOverlay);
        } else {
            const slotsWrap = document.createElement('div');
            slotsWrap.className = `mini-color-slots ${layoutClass}`;
            for (let i = 0; i < layoutCount; i++) {
                const box = document.createElement('span');
                box.className = 'mini-color-box';
                slotsWrap.appendChild(box);
            }

            const miniFooter = document.createElement('div');
            miniFooter.className = 'mini-color-footer';
            miniFooter.style.color = preset.textColor;

            const scriptEl = document.createElement('span');
            scriptEl.className = 'mini-color-script';
            scriptEl.innerText = 'Ara & Eri';

            const dateEl = document.createElement('span');
            dateEl.className = 'mini-color-date';
            dateEl.innerText = '26.12.2026';

            miniFooter.append(scriptEl, dateEl);
            miniFrame.append(slotsWrap, miniFooter);
        }

        const label = document.createElement('span');
        label.className = 'color-card-label';
        label.innerText = preset.name;

        card.append(miniFrame, label);
        colorPreviewGrid.appendChild(card);
    });
}

function chooseLayout(count) {
    selectedLayout = count;
    chosenLayoutLabel.innerText = count === 4 ? 'Frame 2x2' : (count === 3 ? 'Frame 3x1' : 'Frame 1x1');
    renderColorPreviewCards(count);
    showOnlyScreen(colorScreen);
}

function backToFrameScreen() {
    updateReturningGuestShortcuts();
    showOnlyScreen(frameScreen);
}

function selectFrame(color) {
    selectedColor = color;
    selectedEffect = 'none';
    syncEffectButtons();
    slotPhotos = new Array(selectedLayout).fill(null);
    activeSlotIndex = 0;
    draftPhotoData = null;
    cropModalDraft = null;
    isCameraActiveInSlot = true;
    isReviewingFilledSlot = false;
    generatedCollageByColor = {};
    currentCollageDataUrl = "";
    currentAudioDataUrl = "";
    resetVoiceState();

    showOnlyScreen(collageScreen);
    renderCollageBoard();
    startCamera();
}

function backToColorScreen() {
    clearSlotCountdown();
    closeCropAdjustModal();
    stopCamera();
    draftPhotoData = null;
    isReviewingFilledSlot = false;
    renderColorPreviewCards(selectedLayout);
    showOnlyScreen(colorScreen);
}

function backToCollageScreen() {
    stopRecordingStream();
    draftPhotoData = null;
    isReviewingFilledSlot = false;
    const nextEmpty = slotPhotos.findIndex(item => item === null);
    if (nextEmpty !== -1) {
        activeSlotIndex = nextEmpty;
        isCameraActiveInSlot = true;
    } else {
        isCameraActiveInSlot = false;
    }
    showOnlyScreen(collageScreen);
    renderCollageBoard();
    startCamera();
}

function backFromVoiceToPostColor() {
    stopRecordingStream();
    renderPostColorOptions();
    showOnlyScreen(postColorScreen);
}

function backFromReviewToVoice() {
    voiceCollagePreview.src = currentCollageDataUrl;
    showOnlyScreen(voiceScreen);
    drawIdleWaveform(audioBlob ? "Rekaman tersimpan — lanjut atau ulangi" : "Siap merekam suara");
}

function startNewGuestFlow() {
    stopAllCollectionAudios();
    closePhotoZoomModal();
    updateReturningGuestShortcuts();
    if (!currentGuestName) {
        openNameScreen();
    } else {
        showOnlyScreen(frameScreen);
    }
}

// ==========================================
// 6. KOLASE, KAMERA & MODAL CROP BESAR GALERI
// ==========================================
const collageOuter = document.getElementById('collage-outer');
const collageBoard = document.getElementById('collage-board');
const collageMergedFooter = document.getElementById('collage-wreath-footer');
const customFrameOverlay = document.getElementById('custom-frame-overlay');
const slotStatus = document.getElementById('slot-status');
const saveCollageBtn = document.getElementById('save-collage-btn');

const photoCanvas = document.getElementById('photo-canvas');
const ctx = photoCanvas.getContext('2d');
const snapBtn = document.getElementById('snap-btn');
const captureControls = document.getElementById('capture-controls');

function clearSlotCountdown() {
    if (countdownTimerId) {
        clearInterval(countdownTimerId);
        countdownTimerId = null;
    }
    isCountingDown = false;
    countdownValue = 0;
    snapBtn.disabled = false;
    uploadGalleryBtn.disabled = false;
}

function getCanvasFilterString(effectName) {
    if (effectName === 'bw') return 'grayscale(1) contrast(1.08) brightness(1.03)';
    if (effectName === 'vintage') return 'sepia(0.38) contrast(0.96) saturate(0.88) brightness(1.03)';
    if (effectName === 'vintagedistort') return 'sepia(0.45) contrast(1.18) saturate(0.82) hue-rotate(-8deg) brightness(0.98)';
    return 'none';
}

function applyDistortionOverlayToCanvas(targetCtx, x, y, w, h, effectName, curveRadius = 0) {
    if (effectName !== 'vintagedistort') return;
    targetCtx.save();
    buildConcaveNotchPath(targetCtx, x, y, w, h, curveRadius);
    targetCtx.clip();
    const step = Math.max(8, Math.round(h / 95));
    for (let py = y; py < y + h; py += step) {
        const waveShift = Math.sin((py - y) * 0.045) * (w * 0.012);
        targetCtx.fillStyle = ((py / step) % 2 === 0) ? 'rgba(255, 245, 224, 0.09)' : 'rgba(32, 22, 14, 0.08)';
        targetCtx.fillRect(x + waveShift, py, w, Math.max(2, step * 0.42));
    }
    targetCtx.restore();
}

function getFrameTextColor(hexColor) {
    const preset = getFramePresetByHex(hexColor);
    return preset ? preset.textColor : '#fffbf7';
}

function syncEffectButtons() {
    document.querySelectorAll('.effect-preview-card').forEach(btn => {
        btn.classList.toggle('active-effect', btn.dataset.effect === selectedEffect);
    });
}

function setPhotoEffect(effectName) {
    if (isCountingDown) return;
    selectedEffect = effectName || 'none';
    syncEffectButtons();
    renderCollageBoard();
}

function isAllSlotsFilled() {
    return slotPhotos.length > 0 && slotPhotos.every(Boolean);
}

function createRefreshIcon() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '17');
    svg.setAttribute('height', '17');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.5');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.innerHTML = '<polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>';
    return svg;
}

function createCheckIcon() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '19');
    svg.setAttribute('height', '19');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '3');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.innerHTML = '<polyline points="20 6 9 17 4 12"></polyline>';
    return svg;
}

function createCropIcon() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '17');
    svg.setAttribute('height', '17');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.5');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.innerHTML = '<path d="M6.13 1L6 16a2 2 0 0 0 2 2h15"></path><path d="M1 6.13L16 6a2 2 0 0 1 2 2v15"></path>';
    return svg;
}

function getSlotPlacement(photoObj, slotAspect = getActiveSlotAspect()) {
    const photoAspect = photoObj.aspect || 1;
    const zoom = Math.max(1, Math.min(3, photoObj.scale || 1));
    const baseW = photoAspect >= slotAspect ? (photoAspect / slotAspect) : 1;
    const baseH = photoAspect >= slotAspect ? 1 : (slotAspect / photoAspect);
    const dispW = baseW * zoom;
    const dispH = baseH * zoom;
    const maxPanX = Math.max(0, (dispW - 1) / 2);
    const maxPanY = Math.max(0, (dispH - 1) / 2);
    const panX = Math.max(-1, Math.min(1, photoObj.panX || 0));
    const panY = Math.max(-1, Math.min(1, photoObj.panY || 0));
    return {
        dispW,
        dispH,
        maxPanX,
        maxPanY,
        offsetX: panX * maxPanX,
        offsetY: panY * maxPanY
    };
}

function applyPhotoPlacementToImg(imgEl, photoObj, slotAspect = getActiveSlotAspect()) {
    const p = getSlotPlacement(photoObj, slotAspect);
    imgEl.style.width = `${p.dispW * 100}%`;
    imgEl.style.height = `${p.dispH * 100}%`;
    imgEl.style.left = `${(0.5 + p.offsetX) * 100}%`;
    imgEl.style.top = `${(0.5 + p.offsetY) * 100}%`;
    imgEl.style.transform = 'translate(-50%, -50%)';
}

function syncControlsState() {
    const allFilled = isAllSlotsFilled();
    saveCollageBtn.disabled = !allFilled || isCountingDown || Boolean(draftPhotoData);

    if (draftPhotoData) {
        captureControls.classList.add('hidden');
        return;
    }
    if (isCameraActiveInSlot) {
        captureControls.classList.remove('hidden');
        snapBtn.disabled = isCountingDown;
        uploadGalleryBtn.disabled = isCountingDown;
        return;
    }
    captureControls.classList.add('hidden');
}

function refreshVideoInActiveSlot() {
    if (!stream || !isCameraActiveInSlot || draftPhotoData) return;
    if (video.srcObject !== stream) video.srcObject = stream;
    video.play().catch(() => {});
}

function renderCollageBoard() {
    const customFrame = getCustomPngFrame(selectedLayout, selectedColor);

    collageOuter.style.backgroundColor = selectedColor;
    collageMergedFooter.style.color = getFrameTextColor(selectedColor);
    collageOuter.className = `collage-outer layout-${selectedLayout}` + (customFrame ? ' has-png-frame' : '');
    collageBoard.className = `collage-board layout-${selectedLayout}` + (customFrame ? ' has-png-frame' : '');
    collageBoard.innerHTML = '';

    if (customFrame) {
        loadFrameOverlayWithFallback(customFrameOverlay, customFrame.src);
        customFrameOverlay.classList.remove('hidden');
        collageMergedFooter.classList.add('hidden');
    } else {
        customFrameOverlay.classList.add('hidden');
        customFrameOverlay.removeAttribute('src');
        collageMergedFooter.classList.remove('hidden');
    }

    const effectClass = `effect-${selectedEffect}`;
    video.className = effectClass;

    for (let i = 0; i < selectedLayout; i++) {
        const slot = document.createElement('div');
        const isActive = i === activeSlotIndex;
        const showHighlight = isActive && (isCameraActiveInSlot || Boolean(draftPhotoData) || isReviewingFilledSlot);
        const slotRect = getCustomSlotRect(selectedLayout, i);
        const slotAspect = getActiveSlotAspect(selectedLayout, i);

        slot.className = 'photo-slot' + (showHighlight ? ' selected' : '');
        if (customFrame && slotRect) {
            slot.style.left = `${(slotRect.x / customFrame.canvasWidth) * 100}%`;
            slot.style.top = `${(slotRect.y / customFrame.canvasHeight) * 100}%`;
            slot.style.width = `${(slotRect.width / customFrame.canvasWidth) * 100}%`;
            slot.style.height = `${(slotRect.height / customFrame.canvasHeight) * 100}%`;

            if (slotRect.curveRadius > 0) {
                applyConcaveNotchMask(slot, slotRect.width, slotRect.height, slotRect.curveRadius);
            } else {
                clearConcaveNotchMask(slot);
            }
        }
        slot.onclick = () => selectSlot(i);

        const badge = document.createElement('span');
        badge.className = 'slot-badge';
        badge.innerText = `#${i + 1}`;
        slot.appendChild(badge);

        if (isActive && draftPhotoData) {
            const previewImg = document.createElement('img');
            previewImg.src = draftPhotoData.src;
            previewImg.alt = `Preview Foto ${i + 1}`;
            previewImg.className = `slot-adjusted-img ${effectClass}`;
            applyPhotoPlacementToImg(previewImg, draftPhotoData, slotAspect);
            slot.appendChild(previewImg);

            const actions = document.createElement('div');
            actions.className = 'slot-actions';

            const refreshBtn = document.createElement('button');
            refreshBtn.type = 'button';
            refreshBtn.className = 'slot-icon-btn refresh-btn';
            refreshBtn.title = 'Retake';
            refreshBtn.appendChild(createRefreshIcon());
            refreshBtn.onclick = (e) => {
                e.stopPropagation();
                retakeDraftPhoto();
            };

            const checkBtn = document.createElement('button');
            checkBtn.type = 'button';
            checkBtn.className = 'slot-icon-btn check-btn';
            checkBtn.title = 'Gunakan Foto';
            checkBtn.appendChild(createCheckIcon());
            checkBtn.onclick = (e) => {
                e.stopPropagation();
                confirmDraftPhoto();
            };

            actions.appendChild(refreshBtn);
            actions.appendChild(checkBtn);
            slot.appendChild(actions);
        } else if (isActive && isCameraActiveInSlot) {
            slot.appendChild(video);

            if (isCountingDown && countdownValue > 0) {
                const cdOverlay = document.createElement('div');
                cdOverlay.className = 'slot-countdown-overlay';
                const cdNum = document.createElement('span');
                cdNum.className = 'slot-countdown-num';
                cdNum.innerText = String(countdownValue);
                cdOverlay.appendChild(cdNum);
                slot.appendChild(cdOverlay);
            }
        } else if (slotPhotos[i]) {
            const img = document.createElement('img');
            img.src = slotPhotos[i].src;
            img.alt = `Foto ${i + 1}`;
            img.className = `slot-adjusted-img ${effectClass}`;
            applyPhotoPlacementToImg(img, slotPhotos[i], slotAspect);
            slot.appendChild(img);

            if (isActive && isReviewingFilledSlot) {
                const actions = document.createElement('div');
                actions.className = 'slot-actions';

                if (slotPhotos[i].isGallery) {
                    const cropBtn = document.createElement('button');
                    cropBtn.type = 'button';
                    cropBtn.className = 'slot-icon-btn check-btn';
                    cropBtn.title = 'Atur Posisi & Zoom';
                    cropBtn.appendChild(createCropIcon());
                    cropBtn.onclick = (e) => {
                        e.stopPropagation();
                        openCropAdjustModal({ ...slotPhotos[i] });
                    };
                    actions.appendChild(cropBtn);
                }

                const refreshBtn = document.createElement('button');
                refreshBtn.type = 'button';
                refreshBtn.className = 'slot-icon-btn refresh-btn';
                refreshBtn.title = 'Ganti Foto';
                refreshBtn.appendChild(createRefreshIcon());
                refreshBtn.onclick = (e) => {
                    e.stopPropagation();
                    retakeDraftPhoto();
                };

                actions.appendChild(refreshBtn);
                slot.appendChild(actions);
            }
        } else {
            const label = document.createElement('span');
            label.innerText = `Tap ${i + 1}`;
            slot.appendChild(label);
        }

        collageBoard.appendChild(slot);
    }

    const filledCount = slotPhotos.filter(Boolean).length;
    let modeLabel = 'Take';
    if (isCountingDown) modeLabel = `Timer ${countdownValue}s`;
    else if (draftPhotoData) modeLabel = 'Cek Hasil';
    else if (isReviewingFilledSlot && slotPhotos[activeSlotIndex]) modeLabel = 'Dipilih';
    else if (isAllSlotsFilled() && !isCameraActiveInSlot) modeLabel = 'Siap Save';

    slotStatus.innerText = `Slot #${activeSlotIndex + 1} (${modeLabel}) • ${filledCount}/${selectedLayout}`;
    syncControlsState();
    refreshVideoInActiveSlot();
}

function selectSlot(index) {
    if (isCountingDown) return;
    activeSlotIndex = index;
    draftPhotoData = null;

    if (slotPhotos[index]) {
        isCameraActiveInSlot = false;
        isReviewingFilledSlot = true;
    } else {
        isCameraActiveInSlot = true;
        isReviewingFilledSlot = false;
    }
    renderCollageBoard();
}

async function startCamera() {
    try {
        stopCamera();
        stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }
        });
        video.srcObject = stream;
        if (isCameraActiveInSlot && !draftPhotoData) {
            await video.play().catch(() => {});
        }
    } catch (err) {
        console.warn("Kamera tidak aktif:", err);
    }
}

function captureActiveSlotNow() {
    if (!video.videoWidth || !video.videoHeight) return;
    photoCanvas.width = video.videoWidth;
    photoCanvas.height = video.videoHeight;

    ctx.save();
    ctx.filter = getCanvasFilterString(selectedEffect);
    ctx.translate(photoCanvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, photoCanvas.width, photoCanvas.height);
    ctx.restore();

    applyDistortionOverlayToCanvas(ctx, 0, 0, photoCanvas.width, photoCanvas.height, selectedEffect);

    playCameraShutterEffect(() => {
        draftPhotoData = {
            src: photoCanvas.toDataURL('image/jpeg', 0.85),
            aspect: photoCanvas.width / photoCanvas.height,
            scale: 1,
            panX: 0,
            panY: 0,
            isGallery: false
        };
        isCameraActiveInSlot = false;
        isReviewingFilledSlot = false;
        renderCollageBoard();
    });
}

snapBtn.addEventListener('click', () => {
    if (isCountingDown || !isCameraActiveInSlot) return;
    if (!video.videoWidth || !video.videoHeight) {
        alert("Kamera belum siap. Kamu bisa unggah foto dari Galeri!");
        return;
    }
    isCountingDown = true;
    countdownValue = 3;
    renderCollageBoard();

    countdownTimerId = setInterval(() => {
        countdownValue--;
        if (countdownValue > 0) {
            renderCollageBoard();
        } else {
            clearInterval(countdownTimerId);
            countdownTimerId = null;
            isCountingDown = false;
            countdownValue = 0;
            captureActiveSlotNow();
        }
    }, 1000);
});

// ==========================================
// 6B. MODAL CROP & ZOOM BESAR UNTUK GALERI
// ==========================================
function syncCropModalPreview() {
    if (!cropModalDraft) return;
    const slotRect = getCustomSlotRect(selectedLayout, activeSlotIndex);
    cropViewport.style.aspectRatio = slotRect
        ? `${slotRect.width} / ${slotRect.height}`
        : '1 / 1';

    if (slotRect && slotRect.curveRadius > 0) {
        cropViewport.style.borderRadius = '0px';
        cropViewport.style.border = 'none';
        cropViewport.style.maxWidth = slotRect.height > slotRect.width ? '230px' : '280px';
        applyConcaveNotchMask(cropViewport, slotRect.width, slotRect.height, slotRect.curveRadius);
    } else {
        cropViewport.style.borderRadius = '';
        cropViewport.style.border = '';
        cropViewport.style.maxWidth = '';
        clearConcaveNotchMask(cropViewport);
    }

    cropPreviewImg.src = cropModalDraft.src;
    cropPreviewImg.className = `crop-preview-img effect-${selectedEffect}`;
    applyPhotoPlacementToImg(cropPreviewImg, cropModalDraft, getActiveSlotAspect(selectedLayout, activeSlotIndex));

    const sc = cropModalDraft.scale || 1;
    adjustZoomSlider.value = String(sc);
    adjustZoomVal.innerText = `${sc.toFixed(1)}x`;
}

function openCropAdjustModal(photoObj) {
    cropModalDraft = { ...photoObj };
    cropModalTitle.innerText = `Atur Posisi & Zoom • Slot #${activeSlotIndex + 1}`;
    syncCropModalPreview();
    cropAdjustModal.classList.remove('hidden');
}

function closeCropAdjustModal() {
    cropModalDraft = null;
    cropAdjustModal.classList.add('hidden');
    cropPreviewImg.removeAttribute('src');
    cropViewport.style.borderRadius = '';
    cropViewport.style.border = '';
    cropViewport.style.maxWidth = '';
    clearConcaveNotchMask(cropViewport);
}

function updateCropModalZoom(newScale) {
    if (!cropModalDraft) return;
    cropModalDraft.scale = Math.max(1, Math.min(3, Number(newScale) || 1));
    syncCropModalPreview();
}

(function initCropViewportGestures() {
    const pointers = new Map();
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let basePanX = 0;
    let basePanY = 0;
    let initialPinchDist = 0;
    let initialPinchScale = 1;

    function getDist(p1, p2) {
        return Math.hypot(p2.clientX - p1.clientX, p2.clientY - p1.clientY);
    }

    cropViewport.addEventListener('pointerdown', (e) => {
        if (!cropModalDraft) return;
        cropViewport.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });

        if (pointers.size === 1) {
            dragging = true;
            startX = e.clientX;
            startY = e.clientY;
            basePanX = cropModalDraft.panX || 0;
            basePanY = cropModalDraft.panY || 0;
        } else if (pointers.size === 2) {
            dragging = false;
            const pts = Array.from(pointers.values());
            initialPinchDist = Math.max(1, getDist(pts[0], pts[1]));
            initialPinchScale = cropModalDraft.scale || 1;
        }
    });

    cropViewport.addEventListener('pointermove', (e) => {
        if (!cropModalDraft || !pointers.has(e.pointerId)) return;
        pointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });

        if (pointers.size === 2) {
            const pts = Array.from(pointers.values());
            const dist = getDist(pts[0], pts[1]);
            cropModalDraft.scale = Math.max(1, Math.min(3, initialPinchScale * (dist / initialPinchDist)));
            syncCropModalPreview();
            return;
        }

        if (!dragging) return;
        const rect = cropViewport.getBoundingClientRect();
        const boxW = Math.max(1, rect.width);
        const boxH = Math.max(1, rect.height);
        const p = getSlotPlacement(cropModalDraft, getActiveSlotAspect(selectedLayout, activeSlotIndex));

        if (p.maxPanX > 0) {
            const deltaXNorm = ((e.clientX - startX) / boxW) / p.maxPanX;
            cropModalDraft.panX = Math.max(-1, Math.min(1, basePanX + deltaXNorm));
        }
        if (p.maxPanY > 0) {
            const deltaYNorm = ((e.clientY - startY) / boxH) / p.maxPanY;
            cropModalDraft.panY = Math.max(-1, Math.min(1, basePanY + deltaYNorm));
        }
        syncCropModalPreview();
    });

    const onRelease = (e) => {
        pointers.delete(e.pointerId);
        if (pointers.size < 2) initialPinchDist = 0;
        if (pointers.size === 0) dragging = false;
    };
    cropViewport.addEventListener('pointerup', onRelease);
    cropViewport.addEventListener('pointercancel', onRelease);

    cropViewport.addEventListener('wheel', (e) => {
        if (!cropModalDraft) return;
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.1 : -0.1;
        updateCropModalZoom((cropModalDraft.scale || 1) + delta);
    }, { passive: false });
})();

uploadGalleryBtn.addEventListener('click', () => {
    if (isCountingDown) return;
    galleryFileInput.value = '';
    galleryFileInput.click();
});

cropChangePhotoBtn.addEventListener('click', () => {
    galleryFileInput.value = '';
    galleryFileInput.click();
});

galleryFileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
            const tempCanvas = document.createElement('canvas');
            const maxDim = 1400;
            let w = img.width;
            let h = img.height;
            if (Math.max(w, h) > maxDim) {
                const ratio = maxDim / Math.max(w, h);
                w = Math.round(w * ratio);
                h = Math.round(h * ratio);
            }
            tempCanvas.width = w;
            tempCanvas.height = h;
            tempCanvas.getContext('2d').drawImage(img, 0, 0, w, h);

            openCropAdjustModal({
                src: tempCanvas.toDataURL('image/jpeg', 0.88),
                aspect: w / h,
                scale: 1,
                panX: 0,
                panY: 0,
                isGallery: true
            });
        };
        img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
});

adjustZoomSlider.addEventListener('input', (e) => updateCropModalZoom(e.target.value));
zoomOutBtn.addEventListener('click', () => updateCropModalZoom((cropModalDraft ? cropModalDraft.scale : 1) - 0.15));
zoomInBtn.addEventListener('click', () => updateCropModalZoom((cropModalDraft ? cropModalDraft.scale : 1) + 0.15));
cropResetBtn.addEventListener('click', () => {
    if (!cropModalDraft) return;
    cropModalDraft.scale = 1;
    cropModalDraft.panX = 0;
    cropModalDraft.panY = 0;
    syncCropModalPreview();
});
cropCloseBtn.addEventListener('click', () => closeCropAdjustModal());

cropApplyBtn.addEventListener('click', () => {
    if (!cropModalDraft) return;
    slotPhotos[activeSlotIndex] = { ...cropModalDraft };
    closeCropAdjustModal();
    draftPhotoData = null;
    isReviewingFilledSlot = false;

    const nextEmpty = slotPhotos.findIndex(item => item === null);
    if (nextEmpty !== -1) {
        activeSlotIndex = nextEmpty;
        isCameraActiveInSlot = true;
    } else {
        isCameraActiveInSlot = false;
    }
    renderCollageBoard();
});

function retakeDraftPhoto() {
    if (isCountingDown) return;
    slotPhotos[activeSlotIndex] = null;
    draftPhotoData = null;
    isReviewingFilledSlot = false;
    isCameraActiveInSlot = true;
    renderCollageBoard();
}

function confirmDraftPhoto() {
    if (!draftPhotoData || isCountingDown) return;
    slotPhotos[activeSlotIndex] = { ...draftPhotoData };
    draftPhotoData = null;
    isReviewingFilledSlot = false;

    const nextEmpty = slotPhotos.findIndex(item => item === null);
    if (nextEmpty !== -1) {
        activeSlotIndex = nextEmpty;
        isCameraActiveInSlot = true;
    } else {
        isCameraActiveInSlot = false;
    }
    renderCollageBoard();
}

saveCollageBtn.addEventListener('click', async () => {
    if (!isAllSlotsFilled() || isCountingDown || draftPhotoData) return;
    saveCollageBtn.disabled = true;
    const prevLabel = saveCollageBtn.innerText;
    saveCollageBtn.innerText = 'Memproses...';

    try {
        stopCamera();
        await openPostColorPreviewScreen();
    } catch (err) {
        console.error('Gagal memproses kolase:', err);
        alert('Gagal memproses foto: ' + (err.message || err));
    } finally {
        saveCollageBtn.innerText = prevLabel;
        syncControlsState();
    }
});

function stopCamera() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }
    video.srcObject = null;
}

// ==========================================
// 7. GENERATE KOLASE & PREVIEW GANTI WARNA SETELAH FOTO
// ==========================================
function loadImageWithCandidates(candidates) {
    return new Promise((resolve, reject) => {
        let idx = 0;
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => {
            idx++;
            if (idx < candidates.length) {
                img.src = candidates[idx];
            } else {
                reject(new Error('Gagal memuat gambar: ' + candidates[0]));
            }
        };
        img.src = candidates[0];
    });
}

function drawPhotoInSlotFrame(targetCtx, img, destX, destY, destW, destH, photoObj, filterStr, effectName, curveRadius = 0) {
    const slotAspect = destW / destH;
    const p = getSlotPlacement({
        ...photoObj,
        aspect: img.width / img.height
    }, slotAspect);
    const drawW = p.dispW * destW;
    const drawH = p.dispH * destH;
    const drawX = destX + (0.5 + p.offsetX) * destW - drawW / 2;
    const drawY = destY + (0.5 + p.offsetY) * destH - drawH / 2;

    targetCtx.save();
    buildConcaveNotchPath(targetCtx, destX, destY, destW, destH, curveRadius);
    targetCtx.clip();
    targetCtx.filter = filterStr;
    targetCtx.drawImage(img, drawX, drawY, drawW, drawH);
    targetCtx.restore();

    applyDistortionOverlayToCanvas(targetCtx, destX, destY, destW, destH, effectName, curveRadius);
}

async function generateCollage(frameHexColor = selectedColor) {
    const isOne = selectedLayout === 1;
    const isFour = selectedLayout === 4;
    const customFrame = getCustomPngFrame(selectedLayout, frameHexColor);

    const finalCanvas = document.createElement('canvas');
    finalCanvas.width = 1080;
    finalCanvas.height = 1920;

    const fCtx = finalCanvas.getContext('2d');
    const padX = 72;
    const topSafe = 170;
    const footerH = 260;
    const photosAreaTop = topSafe;
    const photosAreaBottom = finalCanvas.height - footerH;
    const photosAreaH = photosAreaBottom - photosAreaTop;
    const gap = 28;
    const activeFilter = getCanvasFilterString(selectedEffect);
    const fgColor = getFrameTextColor(frameHexColor);

    const loadedImgs = await Promise.all(
        slotPhotos.map(photoObj => loadImageWithCandidates([photoObj.src]))
    );

    const drawBaseLayer = (targetCtx) => {
        targetCtx.fillStyle = frameHexColor;
        targetCtx.fillRect(0, 0, finalCanvas.width, finalCanvas.height);

        loadedImgs.forEach((img, index) => {
            let startX = padX;
            let startY = photosAreaTop;
            let boxW = 0;
            let boxH = 0;
            let curveRadius = 0;

            if (customFrame) {
                const slotRect = getCustomSlotRect(selectedLayout, index);
                startX = slotRect.x;
                startY = slotRect.y;
                boxW = slotRect.width;
                boxH = slotRect.height;
                curveRadius = slotRect.curveRadius || 0;
            } else if (isOne) {
                const boxSize = Math.min(finalCanvas.width - padX * 2, photosAreaH);
                boxW = boxSize;
                boxH = boxSize;
                startX = (finalCanvas.width - boxSize) / 2;
                startY = photosAreaTop + (photosAreaH - boxSize) / 2;
            } else if (isFour) {
                const cols = 2, rows = 2;
                const cellW = (finalCanvas.width - padX * 2 - gap) / cols;
                const cellH = (photosAreaH - gap) / rows;
                const boxSize = Math.min(cellW, cellH);
                boxW = boxSize;
                boxH = boxSize;
                const totalGridW = boxSize * cols + gap;
                const totalGridH = boxSize * rows + gap;
                const gridStartX = (finalCanvas.width - totalGridW) / 2;
                const gridStartY = photosAreaTop + (photosAreaH - totalGridH) / 2;
                startX = gridStartX + (index % cols) * (boxSize + gap);
                startY = gridStartY + Math.floor(index / cols) * (boxSize + gap);
            } else {
                const rows = 3;
                const cellW = finalCanvas.width - padX * 2;
                const cellH = (photosAreaH - gap * (rows - 1)) / rows;
                const boxSize = Math.min(cellW, cellH);
                boxW = boxSize;
                boxH = boxSize;
                const totalGridH = boxSize * rows + gap * (rows - 1);
                const gridStartY = photosAreaTop + (photosAreaH - totalGridH) / 2;
                startX = (finalCanvas.width - boxSize) / 2;
                startY = gridStartY + index * (boxSize + gap);
            }

            drawPhotoInSlotFrame(targetCtx, img, startX, startY, boxW, boxH, slotPhotos[index], activeFilter, selectedEffect, curveRadius);
        });
    };

    drawBaseLayer(fCtx);

    if (customFrame) {
        try {
            const noExt = customFrame.src.replace(/\.png$/i, '');
            const frameImg = await loadImageWithCandidates([
                customFrame.src,
                noExt,
                './' + customFrame.src,
                '../' + customFrame.src
            ]);
            fCtx.drawImage(frameImg, 0, 0, finalCanvas.width, finalCanvas.height);
        } catch (err) {
            console.warn('Overlay frame tidak termuat:', err);
        }

        try {
            return finalCanvas.toDataURL('image/jpeg', 0.85);
        } catch (secErr) {
            console.warn('Canvas diblokir protokol file:///, gunakan Go Live (Live Server):', secErr);
            const fallbackCanvas = document.createElement('canvas');
            fallbackCanvas.width = finalCanvas.width;
            fallbackCanvas.height = finalCanvas.height;
            drawBaseLayer(fallbackCanvas.getContext('2d'));
            alert("Buka project lewat tombol 'Go Live' (Live Server) di pojok kanan bawah VS Code agar overlay frame PNG ikut tergabung saat Save.");
            return fallbackCanvas.toDataURL('image/jpeg', 0.85);
        }
    }

    const cx = finalCanvas.width / 2;
    const baseY = finalCanvas.height - footerH + 26;
    fCtx.textAlign = 'center';
    fCtx.fillStyle = fgColor;
    fCtx.font = 'italic bold 62px Georgia';
    fCtx.fillText('Ara & Eri', cx, baseY + 58);
    fCtx.font = 'bold 32px Arial';
    fCtx.fillText('26.12.2026 • #forevERInlovewithARA', cx, baseY + 122);
    return finalCanvas.toDataURL('image/jpeg', 0.85);
}

async function buildAllFrameColorVariants() {
    const results = await Promise.all(
        FRAME_COLOR_PRESETS.map(async (preset) => ({
            hex: preset.hex,
            dataUrl: await generateCollage(preset.hex)
        }))
    );
    generatedCollageByColor = {};
    results.forEach(item => {
        generatedCollageByColor[item.hex] = item.dataUrl;
    });
    currentCollageDataUrl = generatedCollageByColor[selectedColor] || await generateCollage(selectedColor);
}

async function applyFrameColorToResult(hexColor) {
    selectedColor = hexColor;
    if (!generatedCollageByColor[hexColor]) {
        generatedCollageByColor[hexColor] = await generateCollage(hexColor);
    }
    currentCollageDataUrl = generatedCollageByColor[hexColor];
    postColorMainPreview.src = currentCollageDataUrl;
    voiceCollagePreview.src = currentCollageDataUrl;
    rollPhotoImg.src = currentCollageDataUrl;
    document.getElementById('review-image').src = currentCollageDataUrl;
    renderPostColorOptions();
    renderReviewColorPills();
}

function renderPostColorOptions() {
    postColorOptionsGrid.innerHTML = '';
    FRAME_COLOR_PRESETS.forEach((preset) => {
        const isSelected = preset.hex.toLowerCase() === selectedColor.toLowerCase();
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'post-color-card' + (isSelected ? ' active-frame-color' : '');
        card.onclick = () => applyFrameColorToResult(preset.hex);

        if (isSelected) {
            const checkBadge = document.createElement('span');
            checkBadge.className = 'post-color-check';
            checkBadge.innerText = '✓';
            card.appendChild(checkBadge);
        }

        const thumbImg = document.createElement('img');
        thumbImg.className = 'post-color-thumb';
        thumbImg.src = generatedCollageByColor[preset.hex] || currentCollageDataUrl;
        thumbImg.alt = preset.name;

        const labelRow = document.createElement('div');
        labelRow.className = 'post-color-swatch-row';

        const dot = document.createElement('span');
        dot.className = 'post-color-dot';
        dot.style.backgroundColor = preset.hex;

        const nameEl = document.createElement('span');
        nameEl.className = 'color-card-label';
        nameEl.innerText = preset.name;

        labelRow.append(dot, nameEl);
        card.append(thumbImg, labelRow);
        postColorOptionsGrid.appendChild(card);
    });
}

function renderReviewColorPills() {
    reviewColorPills.innerHTML = '';
    FRAME_COLOR_PRESETS.forEach((preset) => {
        const isSelected = preset.hex.toLowerCase() === selectedColor.toLowerCase();
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'review-color-pill' + (isSelected ? ' active-pill' : '');
        pill.onclick = () => applyFrameColorToResult(preset.hex);

        const dot = document.createElement('span');
        dot.className = 'post-color-dot';
        dot.style.backgroundColor = preset.hex;

        const text = document.createElement('span');
        text.innerText = preset.name;

        pill.append(dot, text);
        reviewColorPills.appendChild(pill);
    });
}

async function openPostColorPreviewScreen() {
    await buildAllFrameColorVariants();
    postColorMainPreview.src = currentCollageDataUrl;
    renderPostColorOptions();
    showOnlyScreen(postColorScreen);
}

document.getElementById('confirm-post-color-btn').addEventListener('click', async () => {
    await moveToVoiceScreen();
});

// ==========================================
// 8. VOICE NOTE & WAVEFORM REAL-TIME
// ==========================================
const recordBtn = document.getElementById('record-btn');
const stopBtn = document.getElementById('stop-btn');
const audioPlayback = document.getElementById('audio-playback');
const audioPreview = document.getElementById('audio-preview');
const voiceCollagePreview = document.getElementById('voice-collage-preview');
const waveformCanvas = document.getElementById('waveform-canvas');
const waveCtx = waveformCanvas.getContext('2d');
const waveStatus = document.getElementById('wave-status');

function drawIdleWaveform(labelText = "Siap merekam suara") {
    if (waveformRafId) { cancelAnimationFrame(waveformRafId); waveformRafId = null; }
    const w = waveformCanvas.width, h = waveformCanvas.height;
    waveCtx.clearRect(0, 0, w, h);
    const barCount = 36, gap = 4;
    const barWidth = Math.max(4, (w - gap * (barCount - 1)) / barCount);
    const midY = h / 2;
    waveCtx.fillStyle = '#b89a82';
    for (let i = 0; i < barCount; i++) {
        waveCtx.beginPath();
        waveCtx.roundRect(i * (barWidth + gap), midY - 5, barWidth, 10, 4);
        waveCtx.fill();
    }
    waveStatus.innerText = labelText;
}

function startRealtimeWaveform(targetStream) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) { waveStatus.innerText = "Sedang merekam suara..."; return; }
    audioContext = new AudioCtx();
    const source = audioContext.createMediaStreamSource(targetStream);
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 128;
    source.connect(analyser);
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    waveStatus.innerText = "Sedang merekam... bicaralah sekarang";

    function renderWave() {
        waveformRafId = requestAnimationFrame(renderWave);
        analyser.getByteFrequencyData(dataArray);
        const w = waveformCanvas.width, h = waveformCanvas.height;
        waveCtx.clearRect(0, 0, w, h);
        const barCount = 36, gap = 4;
        const barWidth = Math.max(4, (w - gap * (barCount - 1)) / barCount);
        const midY = h / 2;
        for (let i = 0; i < barCount; i++) {
            const norm = (dataArray[Math.floor((i / barCount) * bufferLength)] || 0) / 255;
            const barH = Math.max(10, norm * (h - 14));
            waveCtx.fillStyle = norm > 0.35 ? '#66142b' : '#9c7356';
            waveCtx.beginPath();
            waveCtx.roundRect(i * (barWidth + gap), midY - barH / 2, barWidth, barH, 4);
            waveCtx.fill();
        }
    }
    renderWave();
}

function stopRecordingStream() {
    if (waveformRafId) { cancelAnimationFrame(waveformRafId); waveformRafId = null; }
    if (audioContext) { audioContext.close().catch(() => {}); audioContext = null; analyser = null; }
    if (mediaRecorder && mediaRecorder.state !== 'inactive') { try { mediaRecorder.stop(); } catch (e) {} }
    if (audioStream) { audioStream.getTracks().forEach(t => t.stop()); audioStream = null; }
}

function resetVoiceState() {
    stopRecordingStream();
    audioBlob = null;
    currentAudioDataUrl = "";
    audioChunks = [];
    audioPreview.removeAttribute('src');
    audioPlayback.classList.add('hidden');
    stopBtn.classList.add('hidden');
    recordBtn.classList.remove('hidden');
    drawIdleWaveform("Siap merekam suara");
}

async function moveToVoiceScreen() {
    currentCollageDataUrl = generatedCollageByColor[selectedColor] || currentCollageDataUrl || await generateCollage(selectedColor);
    voiceCollagePreview.src = currentCollageDataUrl;
    showOnlyScreen(voiceScreen);
    drawIdleWaveform(audioBlob ? "Rekaman tersimpan — lanjut atau ulangi" : "Siap merekam suara");
}

recordBtn.addEventListener('click', async () => {
    try {
        audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(audioStream);
        mediaRecorder.start();
        audioChunks = [];
        startRealtimeWaveform(audioStream);

        mediaRecorder.addEventListener("dataavailable", event => audioChunks.push(event.data));
        mediaRecorder.addEventListener("stop", () => {
            if (waveformRafId) { cancelAnimationFrame(waveformRafId); waveformRafId = null; }
            if (audioContext) { audioContext.close().catch(() => {}); audioContext = null; analyser = null; }
            if (audioChunks.length > 0) {
                audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
                audioPreview.src = URL.createObjectURL(audioBlob);
                audioPlayback.classList.remove('hidden');
                drawIdleWaveform("Rekaman selesai — putar, ulangi, atau lanjut");
            } else {
                recordBtn.classList.remove('hidden');
                drawIdleWaveform("Siap merekam suara");
            }
            recordBtn.classList.add('hidden');
            stopBtn.classList.add('hidden');
            if (audioStream) { audioStream.getTracks().forEach(t => t.stop()); audioStream = null; }
        });

        recordBtn.classList.add('hidden');
        stopBtn.classList.remove('hidden');
    } catch (err) {
        alert("Gagal mengakses mikrofon!");
        drawIdleWaveform("Siap merekam suara");
    }
});

stopBtn.addEventListener('click', () => {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
});

document.getElementById('retake-audio-btn').addEventListener('click', () => {
    audioBlob = null;
    currentAudioDataUrl = "";
    audioPreview.removeAttribute('src');
    audioPlayback.classList.add('hidden');
    recordBtn.classList.remove('hidden');
    drawIdleWaveform("Siap merekam ulang suara");
});

// ==========================================
// 9. ROLL FOTO, REVIEW & KIRIM KE FIREBASE
// ==========================================
function formatSec(sec) {
    if (!isFinite(sec) || sec < 0) return '00:00';
    return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
}

function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

document.getElementById('proceed-review-btn').addEventListener('click', async () => {
    stopRecordingStream();
    currentCollageDataUrl = generatedCollageByColor[selectedColor] || currentCollageDataUrl || await generateCollage(selectedColor);
    if (audioBlob) currentAudioDataUrl = await blobToDataUrl(audioBlob);

    document.getElementById('review-guest-label').innerText = `Dari: ${currentGuestName || 'Tamu'}`;
    document.getElementById('review-image').src = currentCollageDataUrl;

    const reviewColorBar = document.querySelector('.review-color-bar');
    reviewColorBar.classList.remove('hidden');
    renderReviewColorPills();

    const reviewVoiceCard = document.getElementById('review-voice-card');

    if (currentAudioDataUrl) {
        reviewVoiceCard.classList.remove('hidden');
        reviewAudioPlayer.src = currentAudioDataUrl;
        reviewSeek.value = 0;
        reviewVoiceTime.innerText = '00:00';
        reviewPlayBtn.innerText = '▶';
        reviewEq.classList.remove('playing');
    } else {
        reviewVoiceCard.classList.add('hidden');
        reviewAudioPlayer.removeAttribute('src');
    }

    rollPhotoImg.src = currentCollageDataUrl;
    rollPhotoImg.classList.remove('rolling-out');
    showOnlyScreen(rollScreen);

    requestAnimationFrame(() => requestAnimationFrame(() => rollPhotoImg.classList.add('rolling-out')));
    if (rollTimer) clearTimeout(rollTimer);
    rollTimer = setTimeout(() => showOnlyScreen(reviewScreen), 2000);
});

reviewPlayBtn.addEventListener('click', () => {
    if (!reviewAudioPlayer.src) return;
    if (reviewAudioPlayer.paused) {
        reviewAudioPlayer.play().catch(() => {});
        reviewPlayBtn.innerText = '❚❚';
        reviewEq.classList.add('playing');
    } else {
        reviewAudioPlayer.pause();
        reviewPlayBtn.innerText = '▶';
        reviewEq.classList.remove('playing');
    }
});

reviewAudioPlayer.addEventListener('timeupdate', () => {
    const dur = reviewAudioPlayer.duration || 0, cur = reviewAudioPlayer.currentTime || 0;
    reviewVoiceTime.innerText = `${formatSec(cur)} / ${formatSec(dur)}`;
    if (dur > 0) reviewSeek.value = (cur / dur) * 100;
});

reviewAudioPlayer.addEventListener('ended', () => {
    reviewPlayBtn.innerText = '▶';
    reviewEq.classList.remove('playing');
    reviewSeek.value = 0;
});

reviewSeek.addEventListener('input', () => {
    const dur = reviewAudioPlayer.duration || 0;
    if (dur > 0) reviewAudioPlayer.currentTime = (Number(reviewSeek.value) / 100) * dur;
});

document.getElementById('send-to-couple-btn').addEventListener('click', async () => {
    showOnlyScreen(sendingScreen);
    try {
        const finalImageBase64 = generatedCollageByColor[selectedColor] || currentCollageDataUrl || await generateCollage(selectedColor);
        let finalAudioDataUrl = currentAudioDataUrl;
        if (!finalAudioDataUrl && audioBlob) finalAudioDataUrl = await blobToDataUrl(audioBlob);
        const nowMs = Date.now();

        const docRef = await db.collection("guest_submissions").add({
            deviceId: currentDeviceId,
            guestName: currentGuestName || "Tamu",
            imageData: finalImageBase64,
            audioData: finalAudioDataUrl || "",
            createdAtMs: nowMs,
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        });

        const newItem = {
            id: docRef.id,
            guestName: currentGuestName || "Tamu",
            imageData: finalImageBase64,
            audioData: finalAudioDataUrl || "",
            createdAtMs: nowMs
        };

        generatedCollageByColor = {};
        const updatedList = [newItem, ...myPersonalSubmissions.filter(item => item.id !== docRef.id)];
        saveCachedSubmissions(updatedList);
        updateReturningGuestShortcuts();

        openPersonalCollectionScreen();
    } catch (err) {
        alert("Gagal mengirim ke mempelai: " + (err.message || err));
        showOnlyScreen(reviewScreen);
    }
});

// ==========================================
// 10. KOLEKSI FOTO PRIBADI TAMU (PER HP)
// ==========================================
function buildCollectionVoiceWidget(audioSrc, labelText) {
    const card = document.createElement('div');
    card.className = 'wedding-voice-card';
    const top = document.createElement('div');
    top.className = 'voice-card-top';
    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'wedding-play-btn';
    playBtn.innerText = '▶';
    const meta = document.createElement('div');
    meta.className = 'voice-card-meta';
    const title = document.createElement('span');
    title.className = 'voice-card-title';
    title.innerText = labelText;
    const timeEl = document.createElement('span');
    timeEl.className = 'voice-card-time';
    timeEl.innerText = '00:00';
    meta.append(title, timeEl);

    const eq = document.createElement('div');
    eq.className = 'mini-eq';
    eq.innerHTML = '<span></span><span></span><span></span><span></span>';
    top.append(playBtn, meta, eq);

    const seek = document.createElement('input');
    seek.type = 'range';
    seek.className = 'wedding-seek';
    seek.min = 0; seek.max = 100; seek.value = 0; seek.step = 0.1;

    const audioEl = document.createElement('audio');
    audioEl.src = audioSrc;

    playBtn.addEventListener('click', () => {
        if (audioEl.paused) {
            stopAllCollectionAudios();
            audioEl.play().catch(() => {});
            playBtn.innerText = '❚❚';
            eq.classList.add('playing');
        } else {
            audioEl.pause();
            playBtn.innerText = '▶';
            eq.classList.remove('playing');
        }
    });
    audioEl.addEventListener('timeupdate', () => {
        const dur = audioEl.duration || 0, cur = audioEl.currentTime || 0;
        timeEl.innerText = `${formatSec(cur)} / ${formatSec(dur)}`;
        if (dur > 0) seek.value = (cur / dur) * 100;
    });
    audioEl.addEventListener('ended', () => {
        playBtn.innerText = '▶';
        eq.classList.remove('playing');
        seek.value = 0;
    });
    seek.addEventListener('input', () => {
        const dur = audioEl.duration || 0;
        if (dur > 0) audioEl.currentTime = (Number(seek.value) / 100) * dur;
    });

    card.append(top, seek, audioEl);
    return card;
}

function renderPersonalCollectionList() {
    const listEl = document.getElementById('my-collection-list');
    const headingEl = document.getElementById('result-guest-heading');
    const subInfoEl = document.getElementById('result-collection-count');

    const total = myPersonalSubmissions.length;
    const ownerName = currentGuestName || 'Kamu';
    headingEl.innerText = total > 1
        ? `Koleksi Foto ${ownerName} (${total}) 💌`
        : `Terkirim ke Ara & Eri! 💌`;
    subInfoEl.innerText = total > 1
        ? `${total} foto tersimpan di HP ${ownerName} • Klik foto untuk perbesar`
        : `Dari ${ownerName} • Simpan fotomu atau bagikan ke IG Story`;

    listEl.innerHTML = '';
    listEl.className = `my-collection-list ${total > 1 ? 'multi-item' : 'single-item'}`;

    if (total === 0) {
        listEl.innerHTML = '<p class="gallery-empty-note">Belum ada foto yang diambil dari HP ini.</p>';
        return;
    }

    myPersonalSubmissions.forEach((item, idx) => {
        const photoNum = total - idx;
        const badgeLabel = idx === 0 && total > 1 ? `✨ Foto #${photoNum} (Terbaru)` : `✦ Foto #${photoNum}`;

        const card = document.createElement('div');
        card.className = 'my-photo-card' + (idx === 0 ? ' latest-card' : '');

        const topRow = document.createElement('div');
        topRow.className = 'my-photo-card-top';
        const badge = document.createElement('span');
        badge.className = 'my-photo-badge';
        badge.innerText = badgeLabel;
        topRow.appendChild(badge);
        card.appendChild(topRow);

        if (item.imageData) {
            const img = document.createElement('img');
            img.className = 'my-photo-thumb';
            img.src = item.imageData;
            img.alt = `Foto #${photoNum} ${ownerName}`;
            img.onclick = () => openPhotoZoomModal(`Foto-${photoNum}`, `${ownerName} • Foto #${photoNum}`, item.imageData);
            card.appendChild(img);

            const actionBar = document.createElement('div');
            actionBar.className = 'my-photo-actions';

            const saveBtn = document.createElement('button');
            saveBtn.type = 'button';
            saveBtn.className = 'inline-action-btn save-btn';
            saveBtn.innerText = '⬇️ Save';
            saveBtn.onclick = () => downloadPhotoToDevice(`Foto-${photoNum}`, item.imageData);

            const igBtn = document.createElement('button');
            igBtn.type = 'button';
            igBtn.className = 'inline-action-btn ig-btn';
            igBtn.innerText = '📸 IG Story';
            igBtn.onclick = () => uploadPhotoToIgStory(`Foto-${photoNum}`, item.imageData);

            actionBar.append(saveBtn, igBtn);
            card.appendChild(actionBar);
        }

        if (item.audioData) {
            card.appendChild(buildCollectionVoiceWidget(item.audioData, 'Pesan Suaramu'));
        }

        listEl.appendChild(card);
    });
}

async function openPersonalCollectionScreen() {
    renderPersonalCollectionList();
    showOnlyScreen(resultScreen);
    await syncMySubmissionsFromCloud();
    renderPersonalCollectionList();
}

// ==========================================
// 11. DOWNLOAD, IG STORY & MODAL PERBESAR FOTO
// ==========================================
function openPhotoZoomModal(tag, titleText, imageData) {
    if (!imageData) return;
    zoomModalTitle.innerText = `${titleText} • Ara & Eri`;
    zoomModalImg.src = imageData;
    zoomDownloadBtn.onclick = () => downloadPhotoToDevice(tag, imageData);
    zoomIgBtn.onclick = () => uploadPhotoToIgStory(tag, imageData);
    photoZoomModal.classList.remove('hidden');
}

function closePhotoZoomModal() {
    photoZoomModal.classList.add('hidden');
    zoomModalImg.removeAttribute('src');
}

function dataUrlToFile(dataUrl, filename) {
    const arr = dataUrl.split(',');
    const mimeMatch = arr[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) u8arr[n] = bstr.charCodeAt(n);
    return new File([u8arr], filename, { type: mime });
}

function downloadPhotoToDevice(tag, imageData) {
    if (!imageData) return;
    const safeName = (currentGuestName || 'Tamu').replace(/[^a-zA-Z0-9_-]/g, '_');
    const link = document.createElement('a');
    link.download = `Ara-Eri-${safeName}-${tag}.jpg`;
    link.href = imageData;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

async function uploadPhotoToIgStory(tag, imageData) {
    if (!imageData) return;
    const safeName = (currentGuestName || 'Tamu').replace(/[^a-zA-Z0-9_-]/g, '_');
    const file = dataUrlToFile(imageData, `Ara-Eri-${safeName}-${tag}.jpg`);
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
            await navigator.share({
                files: [file],
                title: 'Ara & Eri • #forevERInlovewithARA',
                text: 'Ara & Eri • #forevERInlovewithARA'
            });
            return;
        } catch (err) {
            if (err && err.name === 'AbortError') return;
        }
    }
    downloadPhotoToDevice(tag, imageData);
    window.location.href = 'instagram://story-camera';
    setTimeout(() => window.open('https://www.instagram.com/', '_blank', 'noopener'), 600);
}

// ==========================================
// 12. INISIALISASI SAAT HALAMAN DIBUKA / DI-REFRESH
// ==========================================
(async function initBoothRecognition() {
    updateReturningGuestShortcuts();
    const wasInCollection = localStorage.getItem(STORAGE_KEYS.ACTIVE_VIEW) === 'collection';

    if (wasInCollection && myPersonalSubmissions.length > 0) {
        renderPersonalCollectionList();
        showOnlyScreen(resultScreen);
    }

    const synced = await syncMySubmissionsFromCloud();
    if (wasInCollection && synced.length > 0) {
        renderPersonalCollectionList();
        showOnlyScreen(resultScreen);
    }
})();