const firebaseConfig = {
    apiKey: "AIzaSyC4ZT6mrw8Ju68lTHMkT0azP3Cn0GfLFRk",
    authDomain: "our-love-story-6ca45.firebaseapp.com",
    databaseURL: "https://our-love-story-6ca45-default-rtdb.firebaseio.com",
    projectId: "our-love-story-6ca45",
    storageBucket: "our-love-story-6ca45.firebasestorage.app",
    messagingSenderId: "140329665836",
    appId: "1:140329665836:web:816af088b94a0f9d2bd889"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();
const loveRef = db.ref('loveAlbumData');

const defaultPages = [
    {
        type: "cover",
        title: "Our Eternal Love Story",
        subtitle: "Hành trình yêu thương rực rỡ🐷🐹",
        partner1Img: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
        partner2Img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80"
    },
    {
        type: "memory",
        rawDate: "2021-04-18",
        date: "18 Tháng 04, 2021",
        title: "Cuộc gặp gỡ đầu tiên",
        caption: "Ánh mắt đầu tiên chạm nhau qua đôi dòng tin nhắn chào hỏi lần đầu và lời nhắn của em làm tan chảy mọi khoảnh khắc...",
        img: "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=800&q=80",
        sticker: "fa-heart"
    },
    {
        type: "backcover",
        title: "Forever & Always",
        message: "Tình yêu không phải là đếm số ngày bên nhau, mà là làm cho mỗi ngày bên nhau trở nên có ý nghĩa."
    }
];

let state = {
    partner1: "Thịnh",
    partner2: "Ánh",
    startDate: "2021-04-18",
    albumTitle: "Our Eternal Love Story",
    currentPage: 0,
    isPlayingMusic: false,
    autoPlayInterval: null,
    uploadedTempImg: null,
    musicSource: "youtube",
    youtubeId: "qhxh6Itwii4",
    localAudioUrl: null,
    activeYoutubeLoaded: null,
    coverPreset: "pink",
    bgPreset: "softpink",
    pages: []
};

// Tự động nén ảnh trước khi lưu lên Firebase (giúp lưu cực nhanh và không lag)
function compressImageFile(file, maxWidth = 900, quality = 0.78) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                let width = img.width;
                let height = img.height;
                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.onerror = reject;
            img.src = event.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// Đọc dữ liệu Realtime từ Firebase
function loadSavedState() {
    loveRef.on('value', (snapshot) => {
        const data = snapshot.val();
        if (data) {
            state.partner1 = data.partner1 || "Thịnh";
            state.partner2 = data.partner2 || "Ánh";
            state.startDate = data.startDate || "2021-04-18";
            state.albumTitle = data.albumTitle || "Our Eternal Love Story";
            state.musicSource = data.musicSource || "youtube";
            state.youtubeId = data.youtubeId || "qhxh6Itwii4";
            state.localAudioUrl = data.localAudioUrl || null;
            state.coverPreset = data.coverPreset || "pink";
            state.bgPreset = data.bgPreset || "softpink";
            state.pages = Array.isArray(data.pages) && data.pages.length > 0 ? data.pages : [...defaultPages];
        } else {
            state.pages = [...defaultPages];
            saveStateToFirebase();
        }
        updateHeaderAndTitles();
        applyThemeFromState();
        applySavedMusicSource();
        renderBook();
        updateLoveTimer();
    }, (error) => {
        console.error("Lỗi đọc dữ liệu Firebase:", error);
    });
}

function saveStateToFirebase() {
    const dataToSave = {
        partner1: state.partner1,
        partner2: state.partner2,
        startDate: state.startDate,
        albumTitle: state.albumTitle,
        musicSource: state.musicSource,
        youtubeId: state.youtubeId,
        localAudioUrl: state.localAudioUrl,
        coverPreset: state.coverPreset,
        bgPreset: state.bgPreset,
        pages: state.pages
    };
    return loveRef.set(dataToSave).catch((error) => {
        console.error("Lỗi lưu Firebase:", error);
        alert("Không thể lưu lên máy chủ. Vui lòng kiểm tra kết nối mạng hoặc quyền Rules trên Firebase!");
    });
}

function resetAllData() {
    if (confirm("Bạn có chắc chắn muốn khôi phục album về dữ liệu ban đầu không?")) {
        loveRef.remove().then(() => location.reload());
    }
}

function updateHeaderAndTitles() {
    document.getElementById('headerNames').querySelector('span').innerText = `${state.partner1} & ${state.partner2}`;
    if (state.pages.length > 0 && state.pages[0].type === 'cover') {
        state.pages[0].title = state.albumTitle;
    }
}

function formatVNStyleDate(dateString) {
    if (!dateString) return "Ngày Kỷ Niệm";
    const parts = dateString.split('-');
    return parts.length === 3 ? `${parts[2]} Tháng ${parts[1]}, ${parts[0]}` : dateString;
}

function updatePageIndices() {
    const pages = document.getElementById('albumBook').querySelectorAll('.page');
    const total = pages.length;
    pages.forEach((page, index) => {
        page.style.zIndex = index < state.currentPage ? index + 1 : total - index;
    });
}

function playFlipSound() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const bufferSize = ctx.sampleRate * 0.12;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.12);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start();
    } catch (e) {}
}

// Tối ưu hiệu ứng tim bay: giảm số lượng hạt và tạm dừng khi ẩn tab
function initParticles() {
    const canvas = document.getElementById('particleCanvas');
    const ctx = canvas.getContext('2d');
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;

    window.addEventListener('resize', () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    });

    const particles = [];
    const heartColors = ['#f472b6', '#fb7185', '#fda4af', '#f43f5e', '#ec4899'];

    class HeartParticle {
        constructor() { this.reset(true); }
        reset(initial = false) {
            this.x = Math.random() * width;
            this.y = initial ? Math.random() * height : height + 20;
            this.size = Math.random() * 20 + 22;
            this.speedY = Math.random() * 1.1 + 0.4;
            this.color = heartColors[Math.floor(Math.random() * heartColors.length)];
            this.opacity = Math.random() * 0.45 + 0.25;
            this.rotation = Math.random() * Math.PI * 2;
            this.rotSpeed = (Math.random() - 0.5) * 0.015;
        }
        update() {
            this.y -= this.speedY;
            this.x += Math.sin(this.y * 0.01) * 0.4;
            this.rotation += this.rotSpeed;
            if (this.y < -30) this.reset(false);
        }
        draw() {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.rotation);
            ctx.globalAlpha = this.opacity;
            ctx.fillStyle = this.color;
            ctx.beginPath();
            const topCurveHeight = this.size * 0.3;
            ctx.moveTo(0, topCurveHeight);
            ctx.bezierCurveTo(0, 0, -this.size / 2, 0, -this.size / 2, topCurveHeight);
            ctx.bezierCurveTo(-this.size / 2, (this.size + topCurveHeight) / 2, 0, this.size, 0, this.size);
            ctx.bezierCurveTo(0, this.size, this.size / 2, (this.size + topCurveHeight) / 2, this.size / 2, topCurveHeight);
            ctx.bezierCurveTo(this.size / 2, 0, 0, 0, 0, topCurveHeight);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
    }

    for (let i = 0; i < 14; i++) particles.push(new HeartParticle());

    function animate() {
        if (!document.hidden) {
            ctx.clearRect(0, 0, width, height);
            particles.forEach(p => { p.update(); p.draw(); });
        }
        requestAnimationFrame(animate);
    }
    animate();
}

function updateLoveTimer() {
    const start = new Date(state.startDate + "T00:00:00");
    const diff = new Date() - start;
    if (diff < 0) {
        document.getElementById('loveTimer').innerText = "Vừa bắt đầu chặng đường!";
        return;
    }
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);
    document.getElementById('loveTimer').innerText =
        `${days} ngày ${hours.toString().padStart(2, '0')} giờ ${minutes.toString().padStart(2, '0')} phút ${seconds.toString().padStart(2, '0')} giây`;
}

function renderSpiralRings() {
    const spiralContainer = document.getElementById('spiralContainer');
    if (!spiralContainer) return;
    spiralContainer.innerHTML = '';
    for (let i = 0; i < 12; i++) {
        const ring = document.createElement('div');
        ring.className = 'spiral-ring';
        spiralContainer.appendChild(ring);
    }
}

function renderBook() {
    const book = document.getElementById('albumBook');
    book.innerHTML = '';

    if (state.currentPage >= state.pages.length) {
        state.currentPage = Math.max(0, state.pages.length - 1);
    }

    state.pages.forEach((pageData, index) => {
        const pageEl = document.createElement('div');
        pageEl.className = `page ${index < state.currentPage ? 'flipped' : ''}`;

        let frontHtml = '';
        if (pageData.type === 'cover') {
            const p1Img = pageData.partner1Img || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80";
            const p2Img = pageData.partner2Img || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80";

            frontHtml = `
                <div class="page-front leather-cover flex flex-col justify-between items-center p-5 sm:p-8 text-center text-rose-950 relative">
                    <div class="spine-shadow"></div>
                    <div class="gold-border w-full h-full p-4 sm:p-6 flex flex-col justify-between items-center bg-white/40">
                        <div class="mt-1">
                            <span class="text-rose-600 text-[11px] sm:text-xs tracking-widest uppercase font-semibold font-sans">Photobook Kỷ Niệm</span>
                            <h2 class="font-vibes text-3xl sm:text-5xl text-rose-700 mt-1 sm:mt-2 leading-snug font-bold drop-shadow-sm" contenteditable="true" onblur="updatePageContent(${index}, 'title', this.innerText)">${pageData.title}</h2>
                            <p class="font-script text-rose-600 text-lg sm:text-xl mt-0.5 font-semibold" contenteditable="true" onblur="updatePageContent(${index}, 'subtitle', this.innerText)">${pageData.subtitle}</p>
                        </div>

                        <div class="relative my-3 flex items-center justify-center">
                            <div class="relative w-44 h-28 sm:w-56 sm:h-36 flex items-center justify-center">
                                <div class="group absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 z-10" title="Bấm để đổi ảnh ${state.partner1}">
                                    <div class="w-24 h-24 sm:w-32 sm:h-32 rounded-full border-4 border-white shadow-xl cursor-pointer overflow-hidden transition-transform duration-300 hover:scale-110 hover:z-30 relative ring-2 ring-pink-300/60" onclick="triggerPartnerFileUpload(${index}, 1)">
                                        <img id="img-partner1-${index}" src="${p1Img}" class="w-full h-full object-cover">
                                        <div class="absolute inset-0 bg-rose-600/40 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white transition-opacity text-center p-1">
                                            <i class="fa-solid fa-camera text-base sm:text-xl"></i>
                                            <span class="text-[9px] font-bold mt-0.5 leading-tight">${state.partner1}</span>
                                        </div>
                                    </div>
                                </div>

                                <div class="absolute z-20 w-8 h-8 rounded-full bg-gradient-to-tr from-rose-500 to-pink-500 text-white flex items-center justify-center text-xs shadow-lg border-2 border-white">
                                    <i class="fa-solid fa-heart"></i>
                                </div>

                                <div class="group absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 z-0" title="Bấm để đổi ảnh ${state.partner2}">
                                    <div class="w-24 h-24 sm:w-32 sm:h-32 rounded-full border-4 border-white shadow-xl cursor-pointer overflow-hidden transition-transform duration-300 hover:scale-110 hover:z-30 relative ring-2 ring-pink-300/60" onclick="triggerPartnerFileUpload(${index}, 2)">
                                        <img id="img-partner2-${index}" src="${p2Img}" class="w-full h-full object-cover">
                                        <div class="absolute inset-0 bg-rose-600/40 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white transition-opacity text-center p-1">
                                            <i class="fa-solid fa-camera text-base sm:text-xl"></i>
                                            <span class="text-[9px] font-bold mt-0.5 leading-tight">${state.partner2}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <input type="file" id="file-partner1-${index}" class="hidden" accept="image/*" onchange="handlePartnerImageUpload(event, ${index}, 1)">
                            <input type="file" id="file-partner2-${index}" class="hidden" accept="image/*" onchange="handlePartnerImageUpload(event, ${index}, 2)">
                        </div>

                        <div>
                            <h3 class="font-script text-xl sm:text-2xl text-rose-800 font-bold">${state.partner1} & ${state.partner2}</h3>
                            <p class="text-[11px] text-rose-600/90 font-mono mt-0.5 font-medium">Bên nhau từ ${state.startDate}</p>
                            <div class="mt-2 inline-block px-4 py-1.5 rounded-full bg-white/80 border border-rose-300 text-rose-600 text-xs font-semibold cursor-pointer hover:bg-rose-500 hover:text-white transition-colors shadow-sm" onclick="nextPage()">
                                Lật xem Album <i class="fa-solid fa-arrow-right ml-1"></i>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        } else if (pageData.type === 'backcover') {
            frontHtml = `
                <div class="page-front leather-cover flex flex-col justify-center items-center p-6 sm:p-8 text-center text-rose-950 relative">
                    <div class="spine-shadow"></div>
                    <div class="gold-border w-full h-full p-6 flex flex-col justify-center items-center bg-white/40">
                        <i class="fa-solid fa-heart text-rose-500 text-4xl mb-4"></i>
                        <h3 class="font-vibes text-3xl sm:text-4xl text-rose-700 font-bold mb-3">${pageData.title}</h3>
                        <p class="font-script text-xl sm:text-2xl text-rose-800 leading-relaxed px-4 font-semibold" contenteditable="true" onblur="updatePageContent(${index}, 'message', this.innerText)">${pageData.message}</p>
                        <button onclick="openMemoryModal()" class="mt-6 px-4 py-2 rounded-full bg-rose-500 text-white font-medium text-xs hover:bg-rose-600 transition-colors shadow-md">
                            <i class="fa-solid fa-plus-circle mr-1"></i> Thêm Trang Kỷ Niệm
                        </button>
                    </div>
                </div>
            `;
        } else {
            frontHtml = `
                <div class="page-front paper-texture p-4 sm:p-6 flex flex-col justify-between relative border-l-4 border-pink-300">
                    <div class="spine-shadow"></div>
                    <div class="flex justify-between items-center mb-1">
                        <div class="washi-tape px-3 py-1 font-mono text-xs text-rose-700 font-bold transform -rotate-1 rounded-sm shadow-xs">
                            ${pageData.date}
                        </div>
                        <div class="flex items-center gap-1.5">
                            <button onclick="event.stopPropagation(); openMemoryModal(${index})" class="text-xs text-rose-400 hover:text-rose-600 transition-colors p-1 bg-pink-100/60 rounded-full w-6 h-6 flex items-center justify-center" title="Sửa kỷ niệm này">
                                <i class="fa-solid fa-pen"></i>
                            </button>
                            <button onclick="event.stopPropagation(); deletePage(${index})" class="text-xs text-rose-300 hover:text-red-500 transition-colors p-1 bg-pink-100/60 rounded-full w-6 h-6 flex items-center justify-center" title="Xóa trang này">
                                <i class="fa-solid fa-trash-can"></i>
                            </button>
                            <div class="text-rose-500 text-base ml-1">
                                <i class="fa-solid ${pageData.sticker || 'fa-heart'}"></i>
                            </div>
                        </div>
                    </div>

                    <div class="relative my-auto group">
                        <div class="bg-white p-2.5 sm:p-3 rounded-2xl shadow-md transform rotate-1 transition-transform group-hover:rotate-0 duration-300 relative border border-pink-100">
                            <div class="washi-tape w-20 h-5 absolute -top-2.5 left-1/2 transform -translate-x-1/2 rotate-1 z-10 opacity-80 rounded-sm"></div>
                            <div class="w-full h-44 sm:h-56 overflow-hidden rounded-xl relative bg-pink-50/50 cursor-pointer" onclick="openLightbox('${pageData.img}', '${pageData.title}')">
                                <img id="img-page-${index}" src="${pageData.img}" loading="lazy" class="w-full h-full object-cover">
                                <div class="absolute inset-0 bg-rose-900/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-2 text-white">
                                    <button onclick="event.stopPropagation(); openMemoryModal(${index})" class="p-2 bg-white/90 text-rose-600 rounded-full hover:bg-rose-500 hover:text-white transition-colors shadow-md text-xs font-semibold flex items-center gap-1">
                                        <i class="fa-solid fa-pen"></i> Sửa
                                    </button>
                                    <button onclick="event.stopPropagation(); openLightbox('${pageData.img}', '${pageData.title}')" class="p-2 bg-white/90 text-rose-600 rounded-full hover:bg-rose-500 hover:text-white transition-colors shadow-md text-xs font-semibold flex items-center gap-1">
                                        <i class="fa-solid fa-expand"></i> Phóng to
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="mt-2 bg-pink-100/50 p-2.5 rounded-xl border border-pink-200/60 shadow-inner">
                        <h4 class="font-serif font-bold text-gray-800 text-sm sm:text-base leading-snug">${pageData.title}</h4>
                        <p class="font-script text-base sm:text-lg text-rose-800 mt-0.5 leading-snug font-medium line-clamp-3">${pageData.caption}</p>
                    </div>

                    <div class="text-right text-[10px] text-rose-300 font-mono mt-1">Trang ${index}</div>
                </div>
            `;
        }

        const backHtml = `
            <div class="page-back paper-texture p-6 flex flex-col justify-between items-center relative">
                <div class="spine-shadow"></div>
                <div class="w-full h-full border border-pink-200 rounded-2xl p-4 flex flex-col justify-center items-center text-center">
                    <i class="fa-solid fa-heart text-pink-300 text-3xl mb-2"></i>
                    <p class="font-script text-rose-400 text-xl font-medium">Mik cùng đồng hành, cùng nhau đi đến tương lai nhaaa✨💖</p>
                </div>
            </div>
        `;

        pageEl.innerHTML = frontHtml + backHtml;
        book.appendChild(pageEl);
    });

    updatePageIndices();
    updatePageIndicator();
}

function openMemoryModal(editIndex = -1) {
    state.uploadedTempImg = null;
    document.getElementById('memoryForm').reset();
    document.getElementById('uploadPlaceholder').classList.remove('hidden');
    document.getElementById('imagePreview').classList.add('hidden');
    document.getElementById('imagePreview').src = '';

    if (editIndex !== -1 && state.pages[editIndex]) {
        const item = state.pages[editIndex];
        document.getElementById('editPageIndex').value = editIndex;
        document.getElementById('memoryModalTitle').innerText = "Chỉnh Sửa Kỷ Niệm";
        document.getElementById('memoryDate').value = item.rawDate || new Date().toISOString().split('T')[0];
        document.getElementById('memoryTitle').value = item.title || "";
        document.getElementById('memoryCaption').value = item.caption || "";
        
        if (item.img) {
            state.uploadedTempImg = item.img;
            document.getElementById('imagePreview').src = item.img;
            document.getElementById('imagePreview').classList.remove('hidden');
            document.getElementById('uploadPlaceholder').classList.add('hidden');
        }

        const stickers = document.getElementsByName('sticker');
        for (let r of stickers) {
            if (r.value === (item.sticker || 'fa-heart')) r.checked = true;
        }
    } else {
        document.getElementById('editPageIndex').value = "-1";
        document.getElementById('memoryModalTitle').innerText = "Thêm Kỷ Niệm Mới";
        document.getElementById('memoryDate').value = new Date().toISOString().split('T')[0];
    }

    document.getElementById('memoryModal').classList.remove('hidden');
}

function closeMemoryModal() {
    document.getElementById('memoryModal').classList.add('hidden');
}

async function previewSelectedImage(event) {
    const file = event.target.files[0];
    if (!file) return;
    try {
        const compressedBase64 = await compressImageFile(file, 900, 0.78);
        state.uploadedTempImg = compressedBase64;
        document.getElementById('imagePreview').src = compressedBase64;
        document.getElementById('imagePreview').classList.remove('hidden');
        document.getElementById('uploadPlaceholder').classList.add('hidden');
    } catch (err) {
        alert("Không thể đọc file ảnh này, vui lòng thử ảnh khác!");
    }
}

function previewUrlImage(url) {
    if (url.trim()) {
        state.uploadedTempImg = url.trim();
        document.getElementById('imagePreview').src = url.trim();
        document.getElementById('imagePreview').classList.remove('hidden');
        document.getElementById('uploadPlaceholder').classList.add('hidden');
    }
}

async function handleSaveMemory(event) {
    event.preventDefault();
    const saveBtn = document.getElementById('saveMemoryBtn');
    saveBtn.disabled = true;
    saveBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>Đang lưu...</span>`;

    try {
        const editIndex = parseInt(document.getElementById('editPageIndex').value);
        const rawDate = document.getElementById('memoryDate').value;
        const title = document.getElementById('memoryTitle').value;
        const caption = document.getElementById('memoryCaption').value;
        const formattedDate = formatVNStyleDate(rawDate);

        let sticker = 'fa-heart';
        const stickers = document.getElementsByName('sticker');
        for (let r of stickers) {
            if (r.checked) sticker = r.value;
        }

        const img = state.uploadedTempImg || "https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=800&q=80";

        if (editIndex >= 0 && state.pages[editIndex]) {
            state.pages[editIndex].rawDate = rawDate;
            state.pages[editIndex].date = formattedDate;
            state.pages[editIndex].title = title;
            state.pages[editIndex].caption = caption;
            state.pages[editIndex].sticker = sticker;
            state.pages[editIndex].img = img;
        } else {
            const newMemory = {
                type: "memory",
                rawDate: rawDate,
                date: formattedDate,
                title: title,
                caption: caption,
                img: img,
                sticker: sticker
            };
            const insertPos = Math.max(1, state.pages.length - 1);
            state.pages.splice(insertPos, 0, newMemory);
        }

        await saveStateToFirebase();
        closeMemoryModal();
        const targetPage = editIndex >= 0 ? editIndex : state.pages.length - 2;
        goToPage(targetPage);
    } finally {
        saveBtn.disabled = false;
        saveBtn.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> <span>Lưu Kỷ Niệm</span>`;
    }
}

function goToPage(targetIndex) {
    if (targetIndex >= 0 && targetIndex < state.pages.length) {
        state.currentPage = targetIndex;
        const pages = document.getElementById('albumBook').querySelectorAll('.page');
        pages.forEach((p, idx) => {
            if (idx < targetIndex) p.classList.add('flipped');
            else p.classList.remove('flipped');
        });
        updatePageIndices();
        updatePageIndicator();
    }
}

function nextPage() {
    if (state.currentPage < state.pages.length - 1) {
        const pages = document.getElementById('albumBook').querySelectorAll('.page');
        pages[state.currentPage].classList.add('flipped');
        state.currentPage++;
        updatePageIndices();
        playFlipSound();
        updatePageIndicator();
    }
}

function prevPage() {
    if (state.currentPage > 0) {
        state.currentPage--;
        const pages = document.getElementById('albumBook').querySelectorAll('.page');
        pages[state.currentPage].classList.remove('flipped');
        updatePageIndices();
        playFlipSound();
        updatePageIndicator();
    }
}

function deletePage(index) {
    if (confirm("Bạn có chắc chắn muốn xóa kỷ niệm này không?")) {
        state.pages.splice(index, 1);
        if (state.currentPage >= state.pages.length) {
            state.currentPage = state.pages.length - 1;
        }
        saveStateToFirebase();
    }
}

function updatePageIndicator() {
    document.getElementById('pageIndicator').innerText = `${state.currentPage + 1} / ${state.pages.length}`;
}

function toggleAutoPlay() {
    const btn = document.getElementById('autoPlayBtn');
    if (state.autoPlayInterval) {
        clearInterval(state.autoPlayInterval);
        state.autoPlayInterval = null;
        btn.classList.remove('bg-rose-500', 'text-white');
        btn.classList.add('bg-amber-100', 'text-amber-700');
        btn.innerHTML = `<i class="fa-solid fa-play text-xs"></i><span class="hidden md:inline">Tự Động</span>`;
    } else {
        state.autoPlayInterval = setInterval(() => {
            if (state.currentPage < state.pages.length - 1) nextPage();
            else goToPage(0);
        }, 4000);
        btn.classList.remove('bg-amber-100', 'text-amber-700');
        btn.classList.add('bg-rose-500', 'text-white');
        btn.innerHTML = `<i class="fa-solid fa-pause text-xs"></i><span class="hidden md:inline">Tạm Dừng</span>`;
    }
}

function triggerPartnerFileUpload(pageIndex, partnerNumber) {
    document.getElementById(`file-partner${partnerNumber}-${pageIndex}`).click();
}

async function handlePartnerImageUpload(event, pageIndex, partnerNumber) {
    const file = event.target.files[0];
    if (!file) return;
    const compressed = await compressImageFile(file, 450, 0.8);
    if (partnerNumber === 1) state.pages[pageIndex].partner1Img = compressed;
    else state.pages[pageIndex].partner2Img = compressed;
    saveStateToFirebase();
}

function updatePageContent(index, field, value) {
    if (state.pages[index]) {
        state.pages[index][field] = value;
        saveStateToFirebase();
    }
}

function openLightbox(imgSrc, captionText) {
    const modal = document.getElementById('lightboxModal');
    document.getElementById('lightboxImg').src = imgSrc;
    document.getElementById('lightboxCaption').innerText = captionText || "";
    modal.classList.remove('hidden');
    setTimeout(() => modal.classList.remove('opacity-0'), 10);
}

function closeLightbox() {
    const modal = document.getElementById('lightboxModal');
    modal.classList.add('opacity-0');
    setTimeout(() => modal.classList.add('hidden'), 300);
}

// Quản lý nhạc nền mượt mà (không tải lại iframe YouTube nếu ID không đổi)
function extractYoutubeId(url) {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
}

function openMusicModal() {
    document.getElementById('musicModal').classList.remove('hidden');
    updateMusicModalUI();
}

function closeMusicModal() {
    document.getElementById('musicModal').classList.add('hidden');
}

function updateMusicModalUI() {
    const label = document.getElementById('currentMusicLabel');
    if (state.musicSource === 'youtube') {
        label.innerHTML = `<span class="text-red-500 font-bold"><i class="fa-brands fa-youtube"></i> Nhạc YouTube:</span> ID ${state.youtubeId}`;
    } else if (state.musicSource === 'local') {
        label.innerHTML = `<span class="text-emerald-600 font-bold"><i class="fa-solid fa-file-audio"></i> Nhạc Tải Lên</span>`;
    } else {
        label.innerText = "Đang dùng nhạc mặc định (Piano Romantic)";
    }
}

function applySavedMusicSource() {
    if (state.musicSource === 'youtube' && state.youtubeId) {
        if (state.activeYoutubeLoaded !== state.youtubeId) {
            setYoutubeMusic(state.youtubeId, false);
        }
    } else if (state.musicSource === 'local' && state.localAudioUrl) {
        setLocalMusicUrl(state.localAudioUrl, false);
    } else {
        state.musicSource = 'default';
    }
}

function setYoutubeMusic(ytId, shouldSave = true) {
    state.musicSource = 'youtube';
    state.youtubeId = ytId;
    state.activeYoutubeLoaded = ytId;

    const bgAudio = document.getElementById('bgMusic');
    bgAudio.pause();

    const container = document.getElementById('youtubePlayerContainer');
    container.innerHTML = `<iframe id="ytIframe" width="200" height="200" src="https://www.youtube.com/embed/${ytId}?enablejsapi=1&autoplay=1&loop=1&playlist=${ytId}" frameborder="0" allow="autoplay"></iframe>`;
    
    if (shouldSave) saveStateToFirebase();
    updateMusicModalUI();
    if (state.isPlayingMusic) playMusic();
}

function setLocalMusicUrl(dataUrl, shouldSave = true) {
    state.musicSource = 'local';
    state.localAudioUrl = dataUrl;
    state.activeYoutubeLoaded = null;
    document.getElementById('youtubePlayerContainer').innerHTML = '';

    const bgAudio = document.getElementById('bgMusic');
    if (bgAudio.src !== dataUrl) bgAudio.src = dataUrl;
    
    if (shouldSave) saveStateToFirebase();
    updateMusicModalUI();
    if (state.isPlayingMusic) playMusic();
}

function resetMusicToDefault() {
    state.musicSource = 'default';
    state.youtubeId = '';
    state.localAudioUrl = null;
    state.activeYoutubeLoaded = null;
    document.getElementById('youtubePlayerContainer').innerHTML = '';
    
    const bgAudio = document.getElementById('bgMusic');
    bgAudio.src = "https://assets.mixkit.co/music/preview/mixkit-romantic-wedding-piano-589.mp3";

    saveStateToFirebase();
    updateMusicModalUI();
    if (state.isPlayingMusic) playMusic();
}

function handleDragOver(e) {
    e.preventDefault();
    document.getElementById('ytDropZone').classList.add('border-red-500', 'bg-red-50');
}

function handleDragLeave(e) {
    e.preventDefault();
    document.getElementById('ytDropZone').classList.remove('border-red-500', 'bg-red-50');
}

function handleYoutubeDrop(e) {
    e.preventDefault();
    document.getElementById('ytDropZone').classList.remove('border-red-500', 'bg-red-50');
    let text = e.dataTransfer.getData('text/html') || e.dataTransfer.getData('text/plain');
    let ytId = extractYoutubeId(text);
    if (!ytId) {
        const doc = new DOMParser().parseFromString(text, 'text/html');
        const link = doc.querySelector('a');
        if (link && link.href) ytId = extractYoutubeId(link.href);
    }
    if (ytId) {
        document.getElementById('ytUrlInput').value = `https://www.youtube.com/watch?v=${ytId}`;
        setYoutubeMusic(ytId, true);
        playMusic();
    } else {
        alert("Không tìm thấy link YouTube hợp lệ.");
    }
}

function applyYoutubeUrl() {
    const url = document.getElementById('ytUrlInput').value.trim();
    const ytId = extractYoutubeId(url);
    if (ytId) {
        setYoutubeMusic(ytId, true);
        playMusic();
    } else {
        alert("Link YouTube không hợp lệ! Vui lòng kiểm tra lại.");
    }
}

function handleAudioFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
        alert("File nhạc quá lớn (> 3MB). Bạn nên dán link YouTube để web tải nhanh hơn nhé!");
        return;
    }
    document.getElementById('audioFileName').innerText = file.name;
    const reader = new FileReader();
    reader.onload = function(evt) {
        setLocalMusicUrl(evt.target.result, true);
        playMusic();
    };
    reader.readAsDataURL(file);
}

function playMusic() {
    state.isPlayingMusic = true;
    const btn = document.getElementById('musicBtn');
    const indicator = document.getElementById('musicIndicator');
    btn.classList.remove('bg-pink-100', 'text-rose-700');
    btn.classList.add('bg-rose-500', 'text-white');
    if (indicator) indicator.classList.remove('hidden');

    if (state.musicSource === 'youtube') {
        const iframe = document.getElementById('ytIframe');
        if (iframe && iframe.contentWindow) {
            iframe.contentWindow.postMessage('{"event":"command","func":"playVideo","args":""}', '*');
        }
    } else {
        document.getElementById('bgMusic').play().catch(() => {});
    }
}

function pauseMusic() {
    state.isPlayingMusic = false;
    const btn = document.getElementById('musicBtn');
    const indicator = document.getElementById('musicIndicator');
    btn.classList.remove('bg-rose-500', 'text-white');
    btn.classList.add('bg-pink-100', 'text-rose-700');
    if (indicator) indicator.classList.add('hidden');

    if (state.musicSource === 'youtube') {
        const iframe = document.getElementById('ytIframe');
        if (iframe && iframe.contentWindow) {
            iframe.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', '*');
        }
    } else {
        document.getElementById('bgMusic').pause();
    }
}

function toggleMusicState() {
    if (state.isPlayingMusic) pauseMusic();
    else playMusic();
}

// Cài đặt cặp đôi & Giao diện đồng bộ qua Firebase
function openSettingsModal() {
    document.getElementById('partner1Input').value = state.partner1;
    document.getElementById('partner2Input').value = state.partner2;
    document.getElementById('startDateInput').value = state.startDate;
    document.getElementById('albumTitleInput').value = state.albumTitle;
    document.getElementById('settingsModal').classList.remove('hidden');
}

function closeSettingsModal() {
    document.getElementById('settingsModal').classList.add('hidden');
}

function saveSettings() {
    state.partner1 = document.getElementById('partner1Input').value || "Thịnh";
    state.partner2 = document.getElementById('partner2Input').value || "Ánh";
    state.startDate = document.getElementById('startDateInput').value || "2021-04-18";
    state.albumTitle = document.getElementById('albumTitleInput').value || "Our Eternal Love Story";

    updateHeaderAndTitles();
    saveStateToFirebase();
    closeSettingsModal();
    updateLoveTimer();
}

const coverPresets = {
    pink: { bg: 'linear-gradient(135deg, #fbcfe8 0%, #f472b6 50%, #ec4899 100%)', border: '#f472b6' },
    burgundy: { bg: 'linear-gradient(135deg, #4a0e17 0%, #2b060d 60%, #1f0308 100%)', border: '#360910' },
    navy: { bg: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 60%, #020617 100%)', border: '#1e293b' },
    brown: { bg: 'linear-gradient(135deg, #451a03 0%, #78350f 60%, #292524 100%)', border: '#291e0a' },
    lavender: { bg: 'linear-gradient(135deg, #f3e8ff 0%, #c084fc 60%, #9333ea 100%)', border: '#c084fc' }
};

const bgPresets = {
    softpink: 'linear-gradient(135deg, #fff5f7 0%, #ffe4e6 40%, #fce7f3 70%, #fbcfe8 100%)',
    romantic: 'linear-gradient(135deg, #ffe4e6 0%, #fbcfe8 50%, #fecdd3 100%)',
    starry: 'linear-gradient(135deg, #020617 0%, #0f172a 50%, #1e1b4b 100%)'
};

function openThemeModal() {
    document.getElementById('themeModal').classList.remove('hidden');
}

function closeThemeModal() {
    document.getElementById('themeModal').classList.add('hidden');
}

function applyThemeFromState() {
    const cover = coverPresets[state.coverPreset] || coverPresets.pink;
    document.documentElement.style.setProperty('--cover-bg', cover.bg);
    document.documentElement.style.setProperty('--cover-border', cover.border);

    const bg = bgPresets[state.bgPreset] || bgPresets.softpink;
    document.documentElement.style.setProperty('--body-bg', bg);
}

function applyCoverPreset(presetKey) {
    if (coverPresets[presetKey]) {
        state.coverPreset = presetKey;
        applyThemeFromState();
        saveStateToFirebase();
    }
}

function applyBgPreset(presetKey) {
    if (bgPresets[presetKey]) {
        state.bgPreset = presetKey;
        applyThemeFromState();
        saveStateToFirebase();
    }
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') nextPage();
    if (e.key === 'ArrowLeft') prevPage();
});

window.onload = function() {
    loadSavedState();
    initParticles();
    renderSpiralRings();
    setInterval(updateLoveTimer, 1000);

    document.body.addEventListener('click', function initAudioOnInteraction() {
        if (!state.isPlayingMusic) playMusic();
        document.body.removeEventListener('click', initAudioOnInteraction);
    }, { once: true });
};