document.addEventListener('DOMContentLoaded', () => {
    // View Elements
    const views = {
        home: document.getElementById('view-home'),
        preview: document.getElementById('view-preview'),
        progress: document.getElementById('view-progress'),
        gallery: document.getElementById('view-gallery'),
        profile: document.getElementById('view-profile')
    };

    // Nav Items
    const navItems = {
        home: document.getElementById('nav-home'),
        progress: document.getElementById('nav-progress'),
        gallery: document.getElementById('nav-gallery'),
        profile: document.getElementById('nav-profile')
    };

    // Helper: Switch Views
    function switchView(viewName) {
        // Hide all views
        Object.values(views).forEach(v => {
            if(v) v.classList.remove('active');
        });
        // Remove active state from nav
        Object.values(navItems).forEach(n => {
            if(n) {
                n.classList.remove('text-primary');
                n.classList.add('text-slate-400');
                const icon = n.querySelector('.nav-icon');
                if(icon) icon.classList.remove('fill-icon');
            }
        });

        // Show selected view
        if (views[viewName]) {
            views[viewName].classList.add('active');
            window.scrollTo(0,0);
        }
        
        // Update nav
        if (navItems[viewName]) {
            navItems[viewName].classList.add('text-primary');
            navItems[viewName].classList.remove('text-slate-400', 'hover:text-primary');
            const icon = navItems[viewName].querySelector('.nav-icon');
            if(icon) icon.classList.add('fill-icon');
        }
    }

    // Bind NavClicks
    Object.keys(navItems).forEach(key => {
        if(navItems[key]) {
            navItems[key].addEventListener('click', () => switchView(key));
        }
    });

    // Back Buttons (in Preview)
    document.querySelectorAll('.nav-back-home').forEach(btn => {
        btn.addEventListener('click', () => switchView('home'));
    });

    // --- SETTINGS MODAL & TOGGLES ---
    const settingsModal = document.getElementById('settings-modal');
    const settingsContent = document.getElementById('settings-modal-content');
    const openSettingsBtn = document.getElementById('open-settings-btn');
    const closeSettingsBtn = document.getElementById('close-settings-btn');
    const closeSettingsBackdrop = document.getElementById('close-settings-backdrop');
    const themeToggle = document.getElementById('theme-toggle');
    const layoutToggle = document.getElementById('layout-toggle');

    function openSettings() {
        settingsModal.classList.remove('hidden');
        // trigger reflow
        void settingsModal.offsetWidth;
        settingsContent.classList.remove('scale-95', 'opacity-0');
        settingsContent.classList.add('scale-100', 'opacity-100');
    }

    function closeSettings() {
        settingsContent.classList.remove('scale-100', 'opacity-100');
        settingsContent.classList.add('scale-95', 'opacity-0');
        setTimeout(() => {
            settingsModal.classList.add('hidden');
        }, 300);
    }

    openSettingsBtn.addEventListener('click', openSettings);
    closeSettingsBtn.addEventListener('click', closeSettings);
    closeSettingsBackdrop.addEventListener('click', closeSettings);

    // Theme Logic
    const htmlEl = document.documentElement;
    themeToggle.addEventListener('change', (e) => {
        if (e.target.checked) {
            htmlEl.classList.add('dark');
        } else {
            htmlEl.classList.remove('dark');
        }
    });

    // Layout Logic (Responsive width toggle)
    layoutToggle.addEventListener('change', (e) => {
        // Toggle max-width on body/main views to simulate mobile device width on desktop
        const mains = document.querySelectorAll('main');
        if (e.target.checked) {
            // Emulate mobile width
            mains.forEach(m => {
                m.classList.remove('max-w-2xl', 'max-w-3xl');
                m.classList.add('max-w-md'); // Mobile size
            });
        } else {
            // Desktop Width
            mains.forEach(m => {
                m.classList.remove('max-w-md');
                m.classList.add('max-w-2xl');
            });
        }
    });

    // --- AUTHENTICATION LOGIC ---
    const authContainer = document.getElementById('auth-container');
    const signinView = document.getElementById('signin-view');
    const signupView = document.getElementById('signup-view');
    const loggedinView = document.getElementById('loggedin-view');
    const userEmailDisplay = document.getElementById('user-email-display');
    const authErrorSignin = document.getElementById('auth-error-signin');
    const authErrorSignup = document.getElementById('auth-error-signup');

    if (authContainer) {
        document.getElementById('go-to-signup').addEventListener('click', () => {
            signinView.classList.add('hidden');
            signupView.classList.remove('hidden');
            authErrorSignin.classList.add('hidden');
        });

        document.getElementById('go-to-signin').addEventListener('click', () => {
            signupView.classList.add('hidden');
            signinView.classList.remove('hidden');
            authErrorSignup.classList.add('hidden');
        });

        function updateAuthUI() {
            const user = localStorage.getItem('currentUser');
            if (user) {
                authContainer.classList.add('hidden');
                loggedinView.classList.remove('hidden');
                userEmailDisplay.textContent = user;
            } else {
                authContainer.classList.remove('hidden');
                loggedinView.classList.add('hidden');
                signinView.classList.remove('hidden');
                signupView.classList.add('hidden');
            }
        }

        document.getElementById('signin-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('signin-email').value;
            const password = document.getElementById('signin-password').value;
            const btn = document.getElementById('btn-signin');
            
            btn.disabled = true;
            authErrorSignin.classList.add('hidden');
            
            try {
                const res = await fetch('/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                const data = await res.json();
                
                if (res.ok) {
                    localStorage.setItem('currentUser', data.email);
                    updateAuthUI();
                } else {
                    authErrorSignin.textContent = data.error || 'Login failed';
                    authErrorSignin.classList.remove('hidden');
                }
            } catch (err) {
                authErrorSignin.textContent = "Network error";
                authErrorSignin.classList.remove('hidden');
            } finally {
                btn.disabled = false;
            }
        });

        document.getElementById('signup-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('signup-email').value;
            const password = document.getElementById('signup-password').value;
            const btn = document.getElementById('btn-signup');
            
            btn.disabled = true;
            authErrorSignup.classList.add('hidden');
            
            try {
                const res = await fetch('/api/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                const data = await res.json();
                
                if (res.ok) {
                    localStorage.setItem('currentUser', email);
                    updateAuthUI();
                } else {
                    authErrorSignup.textContent = data.error || 'Registration failed';
                    authErrorSignup.classList.remove('hidden');
                }
            } catch (err) {
                authErrorSignup.textContent = "Network error";
                authErrorSignup.classList.remove('hidden');
            } finally {
                btn.disabled = false;
            }
        });

        document.getElementById('btn-logout').addEventListener('click', () => {
            localStorage.removeItem('currentUser');
            document.getElementById('signin-form').reset();
            document.getElementById('signup-form').reset();
            updateAuthUI();
        });

        // Initialize on load
        updateAuthUI();
    }

    // --- HOME STATE ---
    const urlForm = document.getElementById('url-form');
    const analyzeBtn = document.getElementById('analyze-btn');
    const analyzeText = document.getElementById('analyze-text');
    const analyzeIcon = document.getElementById('analyze-icon');
    const analyzeLoader = document.getElementById('analyze-loader');
    const homeError = document.getElementById('home-error');
    const pasteBtn = document.getElementById('paste-btn');
    const urlInput = document.getElementById('video-url');

    pasteBtn.addEventListener('click', async () => {
        try {
            const text = await navigator.clipboard.readText();
            urlInput.value = text;
        } catch (e) {
            console.error('Failed to read clipboard', e);
        }
    });

    let currentVideoInfo = null;
    let originalUrl = '';

    urlForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        homeError.classList.add('hidden');
        const url = urlInput.value.trim();
        if (!url) return;

        originalUrl = url;

        // Loading state
        analyzeBtn.disabled = true;
        analyzeBtn.classList.add('opacity-80', 'cursor-not-allowed');
        analyzeIcon.classList.add('hidden');
        analyzeLoader.classList.remove('hidden');
        analyzeText.textContent = 'Analyzing...';

        try {
            const res = await fetch('/api/info', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to fetch video information.');
            
            currentVideoInfo = data;
            populatePreview(data);
            switchView('preview');
            
        } catch (error) {
            homeError.textContent = error.message;
            homeError.classList.remove('hidden');
        } finally {
            analyzeBtn.disabled = false;
            analyzeBtn.classList.remove('opacity-80', 'cursor-not-allowed');
            analyzeIcon.classList.remove('hidden');
            analyzeLoader.classList.add('hidden');
            analyzeText.textContent = 'Download Now';
        }
    });

    // --- PREVIEW STATE ---
    function formatDuration(seconds) {
        if (!seconds) return '00:00';
        if (typeof seconds === 'string' && seconds.includes(':')) return seconds;
        const secs = parseInt(seconds, 10);
        let h = Math.floor(secs / 3600);
        let m = Math.floor((secs % 3600) / 60);
        let s = secs % 60;
        let result = [];
        if (h > 0) result.push(h.toString().padStart(2, '0'));
        result.push(m.toString().padStart(2, '0'));
        result.push(s.toString().padStart(2, '0'));
        return result.join(':');
    }

    function formatBytes(bytes, decimals = 2) {
        if (!bytes || bytes === 0) return 'Unknown Size';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }

    function populatePreview(data) {
        const thumb = document.getElementById('preview-thumbnail');
        thumb.style.backgroundImage = `url('${data.thumbnail || "https://via.placeholder.com/640x360.png?text=No+Thumbnail"}')`;
        
        document.getElementById('preview-duration').textContent = formatDuration(data.duration);
        document.getElementById('preview-title').textContent = data.title || 'Unknown Video Title';
        
        const sourceName = data.extractor ? data.extractor.charAt(0).toUpperCase() + data.extractor.slice(1) : 'Unknown';
        document.getElementById('preview-source').textContent = sourceName;

        const optionsContainer = document.getElementById('format-options-container');
        optionsContainer.innerHTML = '';

        // Combine video and audio
        const formats = [...(data.formats.video || []), ...(data.formats.audio || [])];
        
        if (formats.length === 0) {
            optionsContainer.innerHTML = '<p class="text-slate-500 text-sm">No downloadable formats found for this URL.</p>';
            return;
        }

        formats.forEach((fmt, idx) => {
            const isAudio = fmt.ext === 'mp3' || fmt.ext === 'm4a' || (fmt.resolution && fmt.resolution.includes('kbps'));
            const icon = isAudio ? 'music_note' : 'movie';
            const title = `${fmt.ext.toUpperCase()} ${isAudio ? 'Audio' : 'Video'} - ${fmt.resolution || 'Auto'}`;
            
            let size = formatBytes(fmt.filesize || fmt.filesize_approx);
            if (size === 'Unknown Size' && !isAudio && fmt.resolution !== 'Auto') {
                 size = 'High Quality';
            }
            const desc = `${fmt.note || (isAudio ? 'Audio Option' : 'Video Option')} • ${size}`;

            const html = `
            <label class="flex items-center justify-between p-4 rounded-xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 cursor-pointer hover:border-primary/50 transition-colors bg-option-label">
                <div class="flex items-center gap-4">
                    <div class="size-10 flex items-center justify-center rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        <span class="material-symbols-outlined">${icon}</span>
                    </div>
                    <div>
                        <p class="font-bold text-slate-900 dark:text-slate-100">${title}</p>
                        <p class="text-xs text-slate-500 dark:text-slate-400">${desc}</p>
                    </div>
                </div>
                <div class="radio-indicator size-6 rounded-full border-2 border-slate-300 dark:border-slate-700 flex items-center justify-center transition-colors">
                    <div class="inner-circle size-3 rounded-full bg-primary hidden transition-transform scale-0 duration-200"></div>
                </div>
                <input class="hidden format-radio" name="quality" type="radio" value="${fmt.format_id}" ${idx === 0 ? 'checked' : ''}/>
            </label>
            `;
            optionsContainer.insertAdjacentHTML('beforeend', html);
        });

        const labels = optionsContainer.querySelectorAll('label');
        const radios = optionsContainer.querySelectorAll('.format-radio');
        
        // Update styling of the selected radio button
        const updateRadioStyles = () => {
            labels.forEach((label, i) => {
                const radio = radios[i];
                const indicator = label.querySelector('.radio-indicator');
                const inner = label.querySelector('.inner-circle');
                const iconBox = label.querySelector('.size-10');

                if (radio.checked) {
                    label.classList.add('border-primary', 'bg-primary/5', 'dark:bg-primary/10');
                    label.classList.remove('border-slate-200', 'dark:border-slate-800', 'bg-white', 'dark:bg-slate-900/50');
                    indicator.classList.add('border-primary');
                    indicator.classList.remove('border-slate-300', 'dark:border-slate-700');
                    inner.classList.remove('hidden', 'scale-0');
                    inner.classList.add('scale-100');
                    
                    iconBox.classList.remove('bg-slate-200', 'dark:bg-slate-800', 'text-slate-600', 'dark:text-slate-400');
                    iconBox.classList.add('bg-primary', 'text-white');
                } else {
                    label.classList.remove('border-primary', 'bg-primary/5', 'dark:bg-primary/10');
                    label.classList.add('border-slate-200', 'dark:border-slate-800', 'bg-white', 'dark:bg-slate-900/50');
                    indicator.classList.remove('border-primary');
                    indicator.classList.add('border-slate-300', 'dark:border-slate-700');
                    inner.classList.add('hidden', 'scale-0');
                    inner.classList.remove('scale-100');
                    
                    iconBox.classList.add('bg-slate-200', 'dark:bg-slate-800', 'text-slate-600', 'dark:text-slate-400');
                    iconBox.classList.remove('bg-primary', 'text-white');
                }
            });
        };

        radios.forEach(r => r.addEventListener('change', updateRadioStyles));
        updateRadioStyles(); // Set initial checked state
    }

    const startDownloadBtn = document.getElementById('start-download-btn');
    startDownloadBtn.addEventListener('click', () => {
        const selectedRadio = document.querySelector('.format-radio:checked');
        if (!selectedRadio) return;
        const formatId = selectedRadio.value;
        const url = originalUrl;

        initiateDownload(url, formatId, currentVideoInfo);
        switchView('progress');
    });

    // --- PROGRESS / DOWNLOADS STATE ---
    function initiateDownload(url, formatId, videoInfo) {
        document.getElementById('empty-downloads').style.display = 'none';

        const downloadId = 'dl_' + Date.now() + Math.random().toString(36).substr(2, 5);
        
        // Add card to UI
        const container = document.getElementById('active-downloads-container');
        const cardHtml = `
        <div id="${downloadId}" class="mb-6 bg-slate-100 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800 transition-all duration-300">
            <div class="flex gap-4 mb-3">
                <div class="bg-center bg-no-repeat aspect-video bg-cover rounded-lg size-16 flex-shrink-0 bg-slate-200 dark:bg-slate-800 overflow-hidden" 
                     style="background-image: url('${videoInfo.thumbnail || ''}');"></div>
                <div class="flex flex-1 flex-col min-w-0">
                    <div class="flex justify-between items-start">
                        <p class="text-slate-900 dark:text-slate-100 text-sm font-semibold truncate pr-2">${videoInfo.title || 'Video Download'}</p>
                    </div>
                    <p class="progress-status text-slate-500 dark:text-slate-400 text-xs mt-0.5" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Starting download...</p>
                    <p class="progress-info text-primary text-[10px] font-bold mt-1 uppercase"></p>
                </div>
            </div>
            <div class="flex items-center gap-3">
                <div class="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div class="progress-bar-fill bg-primary h-full rounded-full transition-all duration-300" style="width: 0%;"></div>
                </div>
            </div>
        </div>
        `;
        container.insertAdjacentHTML('afterbegin', cardHtml);

        const card = document.getElementById(downloadId);
        const bar = card.querySelector('.progress-bar-fill');
        const statusText = card.querySelector('.progress-status');
        const infoText = card.querySelector('.progress-info');

        const eventSource = new EventSource(`/api/progress/${downloadId}`);
        
        eventSource.onmessage = (event) => {
            const data = JSON.parse(event.data);
            if (data.status === 'downloading') {
                bar.style.width = `${data.progress}%`;
                statusText.textContent = data.text ? data.text.replace('\\[download\\]', '').trim() : `Downloading: ${data.progress}%`;
            } else if (data.status === 'done') {
                bar.style.width = '100%';
                statusText.textContent = 'Completed!';
                statusText.classList.replace('text-slate-500', 'text-green-500');
                statusText.classList.replace('dark:text-slate-400', 'dark:text-green-400');
                bar.classList.replace('bg-primary', 'bg-green-500');
                infoText.textContent = 'Saved to device';
                infoText.classList.replace('text-primary', 'text-green-500');
                eventSource.close();
                
                addToGallery(videoInfo);
                setTimeout(() => {
                    card.classList.add('opacity-50');
                }, 2000);
            } else if (data.status === 'error') {
                statusText.textContent = 'Error: ' + (data.error || 'Failed to download.');
                statusText.classList.replace('text-slate-500', 'text-red-500');
                statusText.classList.replace('dark:text-slate-400', 'dark:text-red-400');
                bar.classList.replace('bg-primary', 'bg-red-500');
                infoText.textContent = 'Failed';
                infoText.classList.replace('text-primary', 'text-red-500');
                eventSource.close();
            }
        };

        const downloadUrl = `/api/download?url=${encodeURIComponent(url)}&format=${encodeURIComponent(formatId)}&id=${downloadId}`;
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.setAttribute('download', '');
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    // --- GALLERY SIMULATION ---
    const galleryContainer = document.getElementById('gallery-container');
    function addToGallery(videoInfo) {
        document.getElementById('empty-gallery').style.display = 'none';
        
        const now = new Date();
        const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        const itemHtml = `
        <div class="flex flex-col gap-3 group">
            <div class="relative w-full aspect-video rounded-xl overflow-hidden shadow-lg group-hover:ring-2 ring-primary transition-all bg-slate-200 dark:bg-slate-800">
                <div class="absolute inset-0 bg-cover bg-center opacity-90" style="background-image: url('${videoInfo.thumbnail}');"></div>
                <div class="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded-md font-medium">${formatDuration(videoInfo.duration)}</div>
                <div class="absolute inset-0 bg-black/20 group-hover:bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <span class="material-symbols-outlined text-white text-5xl material-symbols-fill">play_circle</span>
                </div>
            </div>
            <div class="flex justify-between items-start px-1">
                <div class="flex-1">
                    <p class="text-slate-900 dark:text-slate-100 text-base font-semibold leading-tight line-clamp-1">${videoInfo.title}</p>
                    <p class="text-slate-500 dark:text-slate-400 text-xs mt-1">Downloaded Today • ${timeString}</p>
                </div>
            </div>
        </div>
        `;
        galleryContainer.insertAdjacentHTML('afterbegin', itemHtml);
    }

    // Startup Init
    switchView('home');
});
