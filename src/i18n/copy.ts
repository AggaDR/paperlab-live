import { LangCode } from '../types/simulation';

export const COPY: Record<
  LangCode,
  {
    brand: string;
    homeHeadline1: string;
    homeHeadline2: string;
    homeSub: string;
    worldMotion: string;
    worldWater: string;
    worldLight: string;
    scanPaper: string;
    trySamples: string;
    dropHint: string;
    tapPipHint: string;
    close: string;
    cancel: string;
    gallery: string;
    flash: string;
    autoCropOn: string;
    autoCropOff: string;
    retake: string;
    bringToLife: string;
    camReady: string;
    camDark: string;
    camBlurry: string;
    camSimulateDark: string;
    camSimulateLight: string;
    camTestCat: string;
    camFallbackNote: string;
    behindScene: string;
    holdCompare: string;
    share: string;
    scanNew: string;
    run: string;
    pause: string;
    reset: string;
    undo: string;
    hint: string;
    hintLoading: string;
    tapObjectPrompt: string;
    addSalt: string;
    toggleNormal: string;
    switchWaterDemo: string;
    transformStep1: string;
    transformStep2: string;
    transformStep3: string;
    transformSub: string;
    errorBadge: string;
    errorTitle: string;
    errorSub: string;
    photoAgain: string;
    galleryTitle: string;
    gallerySub: string;
    fanOutHint: string;
    openSample: string;
    shareTitle: string;
    shareSub: string;
    copyLink: string;
    copied: string;
    savePng: string;
    savedPng: string;
    drawerTitle: string;
    drawerBadge: string;
    drawerNote: string;
    drawerNoteLive: string;
    drawerNotePreset: string;
    drawerNoteOffline: string;
    pythonStdoutLabel: string;
    originalSketch: string;
    verifiedPython: string;
    pipYawn: string;
    pipGiggle: string;
    pipRainbow: string;
    pipSuccess: string;
    pipOops: string;
    muteOn: string;
    muteOff: string;
  }
> = {
  ID: {
    brand: 'PaperLab',
    homeHeadline1: 'Foto kertasnya,',
    homeHeadline2: 'mainkan dunianya.',
    homeSub: 'Coretan pensil mekar jadi diorama fisika interaktif 60 FPS bersama Pip.',
    worldMotion: 'Gerak',
    worldWater: 'Air',
    worldLight: 'Cahaya',
    scanPaper: 'Scan Paper',
    trySamples: 'Coba 5 Foto Kertas Asli',
    dropHint: 'Seret foto kertas ke sini',
    tapPipHint: 'Ketuk Pip!',
    close: 'Tutup',
    cancel: 'Batal',
    gallery: 'Galeri',
    flash: 'Flash',
    autoCropOn: 'Auto-Crop ON',
    autoCropOff: 'Auto-Crop OFF',
    retake: 'Jepret Ulang',
    bringToLife: 'Hidupkan Kertas Ini',
    camReady: 'Kertas Terdeteksi · Terang & Tajam',
    camDark: 'Sedikit gelap · Arahkan ke cahaya',
    camBlurry: 'Agak buram · Tahan kamera sebentar',
    camSimulateDark: 'Uji Gelap',
    camSimulateLight: 'Terang Normal',
    camTestCat: 'Uji Foto Kucing',
    camFallbackNote: 'Pratinjau meja belajar aktif (unggah foto galeri kapan saja).',
    behindScene: 'Behind the scene',
    holdCompare: 'Hold to Compare',
    share: 'Bagikan',
    scanNew: 'Scan Baru',
    run: 'Jalan',
    pause: 'Jeda',
    reset: 'Reset',
    undo: 'Undo',
    hint: 'Hint',
    hintLoading: 'Pip sedang merangkai petunjuk...',
    tapObjectPrompt: 'Ketuk objek untuk membuka slider',
    addSalt: '+ Tambah Garam',
    toggleNormal: 'Sinar Normal',
    switchWaterDemo: 'Telur / Balok',
    transformStep1: 'Pip melihat gambar kertas yang seru!',
    transformStep2: 'Menjiplak bentuk & menghidupkan diorama...',
    transformStep3: 'Sedikit lagi siap dimainkan!',
    transformSub: 'Tinta pensil menyala emas sebelum mekar ke panggung 3D.',
    errorBadge: 'Di Luar 3 Topik Saat Ini',
    errorTitle: 'Pip belum bisa menghidupkan gambar ini.',
    errorSub: 'Coba potret coretan sederhana dari salah satu 3 dunia di bawah:',
    photoAgain: 'Foto Ulang',
    galleryTitle: 'Coba 5 Foto Kertas Asli',
    gallerySub: 'Mekar kipas saat disentuh; pilih 1 kartu tulisan tangan.',
    fanOutHint: 'Ketuk kipas untuk mekar',
    openSample: 'Buka Sampel',
    shareTitle: 'Kartu Koleksi Eksperimen',
    shareSub: 'Scan 1x, satu kelas langsung bermain tanpa kuota AI.',
    copyLink: 'Salin Link',
    copied: 'Tersalin!',
    savePng: 'Simpan Kartu PNG',
    savedPng: 'Tersimpan!',
    drawerTitle: 'Behind the scene',
    drawerBadge: 'FASE 3 LIVE PIPELINE',
    drawerNote: 'Jalur serverless /api siap menerima kunci API server untuk verifikasi Python Sandbox.',
    drawerNoteLive: 'Analisis live selesai lewat gemini-decision-2 dan mesin simulasi Gemini tanpa membocorkan API key ke browser.',
    drawerNotePreset: 'Sampel Oriel 1-klik berjalan instan (0 kuota AI). Unggah foto kertas lewat Scan Paper untuk menguji pipeline live.',
    drawerNoteOffline: 'Server saat ini memakai verifikasi lokal anti-crash sehingga eksperimen tetap lancar dimainkan.',
    pythonStdoutLabel: 'Python Sandbox stdout',
    originalSketch: 'Foto Kertas Asli',
    verifiedPython: 'Verified by Gemini Python Sandbox',
    pipYawn: 'Hoaam... masih siap bermain!',
    pipGiggle: 'Hihi, geli banget!',
    pipRainbow: 'Wah, pelanginya bersinar!',
    pipSuccess: 'Yeay! Berhasil tepat sasaran!',
    pipOops: 'Eh, hampir sampai! Coba sedikit lagi.',
    muteOn: 'Suara mati',
    muteOff: 'Suara aktif',
  },
  EN: {
    brand: 'PaperLab',
    homeHeadline1: 'Snap the paper,',
    homeHeadline2: 'play the world.',
    homeSub: 'Pencil sketches bloom into living 60 FPS physics dioramas with Pip.',
    worldMotion: 'Motion',
    worldWater: 'Water',
    worldLight: 'Light',
    scanPaper: 'Scan Paper',
    trySamples: 'Try 5 Real Paper Sketches',
    dropHint: 'Drop a paper photo anywhere',
    tapPipHint: 'Tap Pip!',
    close: 'Close',
    cancel: 'Cancel',
    gallery: 'Gallery',
    flash: 'Flash',
    autoCropOn: 'Auto-Crop ON',
    autoCropOff: 'Auto-Crop OFF',
    retake: 'Retake',
    bringToLife: 'Bring Paper to Life',
    camReady: 'Paper Detected · Bright & Sharp',
    camDark: 'A bit dim · Move toward daylight',
    camBlurry: 'Slightly blurry · Hold steady for a beat',
    camSimulateDark: 'Test Dim',
    camSimulateLight: 'Bright View',
    camTestCat: 'Test Cat Doodle',
    camFallbackNote: 'Desk preview active (upload a photo from gallery anytime).',
    behindScene: 'Behind the scene',
    holdCompare: 'Hold to Compare',
    share: 'Share',
    scanNew: 'New Scan',
    run: 'Run',
    pause: 'Pause',
    reset: 'Reset',
    undo: 'Undo',
    hint: 'Hint',
    hintLoading: 'Pip is crafting a hint...',
    tapObjectPrompt: 'Tap an object to open its slider',
    addSalt: '+ Add Salt',
    toggleNormal: 'Normal Ray',
    switchWaterDemo: 'Egg / Blocks',
    transformStep1: 'Pip spotted a fun paper sketch!',
    transformStep2: 'Tracing ink strokes into a 3D world...',
    transformStep3: 'Almost ready to play!',
    transformSub: 'Pencil strokes shimmer golden before blooming into the stage.',
    errorBadge: 'Outside Current 3 Topics',
    errorTitle: 'Pip cannot bring this doodle to life yet.',
    errorSub: 'Try snapping a simple sketch from one of the 3 worlds below:',
    photoAgain: 'Retake Photo',
    galleryTitle: 'Try 5 Real Paper Sketches',
    gallerySub: 'Fan out like physical sleeves; pick 1 card to open.',
    fanOutHint: 'Tap stack to fan out',
    openSample: 'Open Sketch',
    shareTitle: 'Collectible Experiment Card',
    shareSub: 'Scan once, a whole class plays offline with zero AI quota.',
    copyLink: 'Copy Link',
    copied: 'Copied!',
    savePng: 'Save Card PNG',
    savedPng: 'Saved!',
    drawerTitle: 'Behind the scene',
    drawerBadge: 'PHASE 3 LIVE PIPELINE',
    drawerNote: 'Serverless /api pipeline is ready for a server-side API key and Python Sandbox verification.',
    drawerNoteLive: 'Live analysis ran through gemini-decision-2 and Gemini Interactions with zero client-side key exposure.',
    drawerNotePreset: 'Instant 1-click Oriel sample (0 AI quota). Upload a sketch via Scan Paper to trigger the live pipeline.',
    drawerNoteOffline: 'Currently running the anti-crash local verifier so the experiment stays playable offline.',
    pythonStdoutLabel: 'Python Sandbox stdout',
    originalSketch: 'Original Paper Photo',
    verifiedPython: 'Verified by Gemini Python Sandbox',
    pipYawn: 'Yawn... ready whenever!',
    pipGiggle: 'Hehe, that tickles!',
    pipRainbow: 'Whoa, glowing rainbow!',
    pipSuccess: 'Yay! Bullseye experiment!',
    pipOops: 'Ooh, so close! Adjust slightly and retry.',
    muteOn: 'Audio muted',
    muteOff: 'Audio on',
  },
};
