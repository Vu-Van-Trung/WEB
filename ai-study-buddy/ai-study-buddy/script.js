document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const filePreview = document.getElementById('file-preview');
    const processingState = document.getElementById('processing-state');
    const progressBar = document.getElementById('progress-bar');
    const heroSection = document.getElementById('upload-section');
    const workspaceSection = document.getElementById('workspace-section');
    const filenameDisplay = document.getElementById('filename-display');
    const btnRemoveFile = document.getElementById('btn-remove-file');
    const uploadContent = dropZone.querySelector('.upload-content');

    // Feature Elements
    const themeToggle = document.getElementById('theme-toggle');
    const btnTTS = document.getElementById('btn-tts');
    const chatToggle = document.getElementById('chat-toggle');
    const chatWindow = document.getElementById('chat-window');
    const closeChat = document.getElementById('close-chat');
    const sendChat = document.getElementById('send-chat');
    const chatInput = document.getElementById('chat-input');
    const chatMessages = document.getElementById('chat-messages');

    // --- Auth State ---
    let authToken = localStorage.getItem('token');
    const authModal = document.getElementById('auth-modal');
    const helpModal = document.getElementById('help-modal');
    const btnAccount = document.querySelector('.btn-primary'); // "Tai khoan" button

    // Check Auth on Load
    if (authToken) {
        verifyToken();
    } else {
        // Show auth modal only if user tries to interact? Or maybe auto show?
        // For now, let's keep it clean.
        btnAccount.textContent = 'Đăng nhập';
    }

    // Auth Event Listeners
    btnAccount.addEventListener('click', () => {
        if (authToken) {
            // Logout logic could go here
            if (confirm('Đăng xuất?')) {
                localStorage.removeItem('token');
                location.reload();
            }
        } else {
            showAuthModal();
        }
    });

    function showAuthModal() {
        authModal.style.display = 'block';
    }

    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', () => {
            authModal.style.display = 'none';
            helpModal.style.display = 'none';
        });
    });

    // Toggle Login/Register Mode
    let isRegisterMode = false;
    const authTitle = document.getElementById('auth-title');
    const authBtn = document.getElementById('btn-submit-auth');
    const switchAuth = document.getElementById('switch-auth');

    switchAuth.addEventListener('click', (e) => {
        e.preventDefault();
        isRegisterMode = !isRegisterMode;
        if (isRegisterMode) {
            authTitle.innerText = "Đăng ký tài khoản mới";
            authBtn.innerText = "Đăng ký";
            switchAuth.innerText = "Đăng nhập ngay";
        } else {
            authTitle.innerText = "Đăng nhập tài khoản";
            authBtn.innerText = "Đăng nhập";
            switchAuth.innerText = "Đăng ký ngay";
        }
    });

    document.getElementById('auth-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;

        try {
            if (isRegisterMode) {
                // Register
                const formData = new FormData();
                formData.append('username', username);
                formData.append('password', password);

                const res = await fetch('/register', { method: 'POST', body: formData });
                if (!res.ok) throw new Error((await res.json()).detail);

                alert('Đăng ký thành công! Vui lòng đăng nhập.');
                isRegisterMode = false;
                switchAuth.click(); // Switch back to login
            } else {
                // Login
                const formData = new FormData();
                formData.append('username', username);
                formData.append('password', password);

                const res = await fetch('/token', { method: 'POST', body: formData });
                if (!res.ok) throw new Error("Sai tài khoản hoặc mật khẩu");

                const data = await res.json();
                authToken = data.access_token;
                localStorage.setItem('token', authToken);

                authModal.style.display = 'none';
                btnAccount.innerHTML = `<i class="ri-user-check-line"></i> ${username}`;
                updateChartTheme();
            }
        } catch (err) {
            alert(err.message);
        }
    });

    async function verifyToken() {
        try {
            const res = await fetch('/users/me', {
                headers: { 'Authorization': `Bearer ${authToken}` }
            });
            if (res.ok) {
                const data = await res.json();
                btnAccount.innerHTML = `<i class="ri-user-check-line"></i> ${data.username}`;
            } else {
                localStorage.removeItem('token');
                authToken = null;
            }
        } catch (e) {
            console.log("Auth check failed");
        }
    }

    // Context Data
    let currentSummaryText = "";
    let currentContext = ""; // Raw text for context

    // --- Shortcuts (F1) ---
    document.addEventListener('keydown', (e) => {
        if (e.key === 'F1') {
            e.preventDefault();
            helpModal.style.display = 'block';
        }
        if (e.key === 'Escape') {
            helpModal.style.display = 'none';
            authModal.style.display = 'none';
            chatWindow.classList.add('hidden');
        }
        // Ctrl+O to open file
        if (e.ctrlKey && e.key === 'o') {
            e.preventDefault();
            if (authToken) fileInput.click();
            else showAuthModal();
        }
    });

    // --- 1. Dark Mode ---
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark-mode');
        themeToggle.innerHTML = '<i class="ri-sun-line"></i>';
    }

    themeToggle.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        const isDark = document.body.classList.contains('dark-mode');
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
        themeToggle.innerHTML = isDark ? '<i class="ri-sun-line"></i>' : '<i class="ri-moon-line"></i>';
        updateChartTheme(); // Redraw chart if exists
    });

    // --- 2. Upload Logic ---
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (!authToken) {
            showAuthModal();
            return;
        }
        if (e.dataTransfer.files.length > 0) handleFile(e.dataTransfer.files[0]);
    });

    dropZone.addEventListener('click', () => {
        if (!authToken) {
            showAuthModal();
            return;
        }
        if (!filePreview.classList.contains('hidden') || !processingState.classList.contains('hidden')) return;
        fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) handleFile(e.target.files[0]);
    });

    btnRemoveFile.addEventListener('click', (e) => {
        e.stopPropagation();
        filePreview.classList.add('hidden');
        uploadContent.classList.remove('hidden');
        fileInput.value = '';
    });

    function handleFile(file) {
        uploadContent.classList.add('hidden');
        filePreview.classList.remove('hidden');
        filenameDisplay.textContent = file.name;
        startProcessing(file);
    }

    async function startProcessing(file) {
        filePreview.classList.add('hidden');
        processingState.classList.remove('hidden');

        updateStatus("Đang đọc và phân tích tài liệu (File lớn sẽ được chia nhỏ)...");
        try {
            // Summary
            const summaryData = await callApi(file, 'summary');
            updateProgress(50);
            currentSummaryText = summaryData.result;
            currentContext = summaryData.result; // For simplicity, use summary as context or fetch raw text if needed

            renderSummary(summaryData.result);

            // Quiz
            updateStatus("Đang tạo câu hỏi ôn tập...");
            const quizData = await callApi(file, 'quiz');
            updateProgress(100);
            renderQuiz(quizData.result);

            setTimeout(() => {
                finishProcessing();
                initChart(); // Initialize chart with dummy data
                loadFileList(); // Load simulated cloud files
            }, 500);

        } catch (error) {
            console.error(error);
            alert("Có lỗi xảy ra: " + error.message);
            resetUI();
        }
    }

    async function callApi(file, task) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('task', task);

        const headers = {};
        if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

        const response = await fetch('/upload', {
            method: 'POST',
            headers: headers,
            body: formData
        });

        if (response.status === 401) {
            alert("Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.");
            localStorage.removeItem('token');
            location.reload();
            throw new Error("Unauthorized");
        }

        if (!response.ok) throw new Error(`API Error: ${response.statusText}`);
        return await response.json();
    }

    function updateStatus(text) { document.querySelector('.processing-text').textContent = text; }
    function updateProgress(percent) { progressBar.style.width = percent + '%'; }

    function resetUI() {
        processingState.classList.add('hidden');
        uploadContent.classList.remove('hidden');
        progressBar.style.width = '0%';
    }

    function finishProcessing() {
        heroSection.style.opacity = '0';
        setTimeout(() => {
            heroSection.classList.add('hidden');
            workspaceSection.classList.remove('hidden');
            window.dispatchEvent(new Event('resize'));
        }, 500);
    }

    // --- 3. Rendering ---
    function renderSummary(markdownText) {
        // Basic Markdown Parser
        const html = markdownText
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            .replace(/^## (.*$)/gim, '<h2>$1</h2>')
            .replace(/^# (.*$)/gim, '<h1>$1</h1>')
            .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
            .replace(/\n- (.*)/gim, '<li>$1</li>') // List items
            .replace(/\n/gim, '<br>');

        document.querySelector('.markdown-content').innerHTML = html;
    }

    // Text-to-Speech
    btnTTS.addEventListener('click', () => {
        if (!currentSummaryText) return;

        if (window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
            return;
        }

        const utterance = new SpeechSynthesisUtterance(currentSummaryText.replace(/[#*]/g, ''));
        utterance.lang = 'vi-VN';
        window.speechSynthesis.speak(utterance);
    });

    // --- 4. Chat Widget ---
    chatToggle.addEventListener('click', () => chatWindow.classList.toggle('hidden'));
    closeChat.addEventListener('click', () => chatWindow.classList.add('hidden'));

    async function sendUserMessage() {
        const text = chatInput.value.trim();
        if (!text) return;

        addMessage(text, 'user');
        chatInput.value = '';

        addMessage('...', 'bot', true); // Loading placeholder

        try {
            const res = await fetch('/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question: text, context: currentContext })
            });
            const data = await res.json();

            // Remove loading
            document.querySelector('.chat-msg.bot:last-child').remove();

            addMessage(data.answer, 'bot');
        } catch (e) {
            document.querySelector('.chat-msg.bot:last-child').innerText = "Lỗi kết nối server.";
            console.error(e);
        }
    }

    sendChat.addEventListener('click', sendUserMessage);
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendUserMessage();
    });

    function addMessage(text, sender, isLoading = false) {
        const div = document.createElement('div');
        div.className = `chat-msg ${sender}`;
        div.innerText = text;
        chatMessages.appendChild(div);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    // --- 5. Navigation & Dashboard ---
    const toggleBtns = document.querySelectorAll('.toggle-btn');
    const mainGrid = document.getElementById('main-grid');
    const dashboardView = document.getElementById('dashboard-view');

    toggleBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            toggleBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const view = btn.dataset.view;
            if (view === 'dashboard') {
                mainGrid.classList.add('hidden');
                dashboardView.classList.remove('hidden');
                loadFileList();
            } else {
                mainGrid.classList.remove('hidden');
                dashboardView.classList.add('hidden');
                // Could implement scroll to ID logic for mobile summary/quiz switch
                if (window.innerWidth < 900) {
                    // For mobile tab switching logic (Summary vs Quiz) if needed
                }
            }
        });
    });

    // --- 6. Dashboard: File List & Chart ---
    async function loadFileList() {
        const container = document.getElementById('file-list-container');
        try {
            const res = await fetch('/files');
            const data = await res.json();

            if (data.files.length === 0) {
                container.innerHTML = '<p style="text-align:center; color: #999">Chưa có file nào.</p>';
                return;
            }

            container.innerHTML = '';
            data.files.forEach(f => {
                const date = new Date(f.created * 1000).toLocaleDateString('vi-VN');
                const size = (f.size / 1024).toFixed(1) + ' KB';

                container.innerHTML += `
                    <div class="file-item">
                        <div>
                            <strong>${f.name}</strong><br>
                            <small class="text-secondary">${date} - ${size}</small>
                        </div>
                        <i class="ri-file-download-line" style="cursor:pointer" title="Tải xuống"></i>
                    </div>
                `;
            });

        } catch (e) {
            container.innerHTML = '<p style="text-align:center; color: red">Lỗi tải danh sách.</p>';
        }
    }

    let learningChart = null;
    function initChart() {
        const ctx = document.getElementById('learningChart');
        if (!ctx) return;

        // Destroy old if exists
        if (learningChart) learningChart.destroy();

        const isDark = document.body.classList.contains('dark-mode');
        const textColor = isDark ? '#cbd5e1' : '#475569';

        learningChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Hiểu bài', 'Cần ôn lại', 'Chưa học'],
                datasets: [{
                    data: [65, 25, 10], // Dummy data
                    backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: textColor }
                    }
                }
            }
        });
    }

    function updateChartTheme() {
        if (learningChart) initChart();
    }

});

// Global Quiz Helper
window.selectOption = function (element, isCorrect) {
    const parent = element.parentElement;
    const options = parent.querySelectorAll('.option');
    options.forEach(opt => {
        opt.onclick = null;
        opt.style.cursor = 'default';
        if (opt !== element) opt.style.opacity = '0.6';
    });
    // Add classes
    element.classList.add(isCorrect ? 'correct' : 'wrong');
    // Show feedback
    const feedback = parent.parentElement.querySelector('.quiz-feedback');
    if (feedback) feedback.classList.remove('hidden');
};
