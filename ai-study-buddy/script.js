document.addEventListener('DOMContentLoaded', () => {
    // Elements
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

    // Drag & Drop Interaction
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
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFile(files[0]);
        }
    });

    dropZone.addEventListener('click', () => {
        if (!filePreview.classList.contains('hidden') || !processingState.classList.contains('hidden')) return;
        fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFile(e.target.files[0]);
        }
    });

    // Remove file
    btnRemoveFile.addEventListener('click', (e) => {
        e.stopPropagation();
        filePreview.classList.add('hidden');
        uploadContent.classList.remove('hidden');
        fileInput.value = '';
    });

    function handleFile(file) {
        // Update UI
        uploadContent.classList.add('hidden');
        filePreview.classList.remove('hidden');
        filenameDisplay.textContent = file.name;

        // Start Real Processing
        startProcessing(file);
    }

    async function startProcessing(file) {
        filePreview.classList.add('hidden');
        processingState.classList.remove('hidden');

        // 1. Get Summary First
        updateStatus("Đang đọc và tóm tắt tài liệu...");
        try {
            // Call API for Summary
            const summaryData = await callApi(file, 'summary');
            updateProgress(50);

            // Render Summary
            renderSummary(summaryData.result);

            // 2. Get Quiz (Auto trigger)
            updateStatus("Đang tạo câu hỏi ôn tập...");
            const quizData = await callApi(file, 'quiz');
            updateProgress(100);

            // Render Quiz
            renderQuiz(quizData.result);

            // Finish
            setTimeout(() => {
                finishProcessing();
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

        const response = await fetch('/upload', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.statusText}`);
        }

        return await response.json();
    }

    function updateStatus(text) {
        document.querySelector('.processing-text').textContent = text;
    }

    function updateProgress(percent) {
        progressBar.style.width = percent + '%';
    }

    function renderSummary(markdownText) {
        // Simple Markdown replacement for demo
        // In production, use a library like marked.js
        const htmlContent = markdownText
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            .replace(/^## (.*$)/gim, '<h2>$1</h2>')
            .replace(/^# (.*$)/gim, '<h1>$1</h1>')
            .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
            .replace(/\n/gim, '<br>');

        document.querySelector('.markdown-content').innerHTML = htmlContent;
    }

    function renderQuiz(quizJsonString) {
        try {
            console.log("Raw Quiz Data:", quizJsonString);
            // Clean up json string if needed (sometimes LLM adds markdown blocks)
            const cleanJson = quizJsonString.replace(/```json/g, '').replace(/```/g, '').trim();
            const questions = JSON.parse(cleanJson);

            const quizContainer = document.querySelector('.quiz-view');
            quizContainer.innerHTML = ''; // Clear default demo

            questions.forEach((q, index) => {
                const qHtml = buildQuestionHtml(q, index, questions.length);
                quizContainer.innerHTML += qHtml;
            });

            // Re-attach global handlers or use event delegation if needed
            // For now, our onclick="selectOption" works via window scope

        } catch (e) {
            console.error("Failed to parse quiz", e);
        }
    }

    function buildQuestionHtml(q, index, total) {
        let optionsHtml = '';
        q.options.forEach((opt, i) => {
            // Determine simplicity for parsing: "A. Text"
            const label = String.fromCharCode(65 + i); // A, B, C...
            const isCorrect = i === q.correct_index;
            optionsHtml += `
            <button class="option" onclick="selectOption(this, ${isCorrect})">
                <span class="opt-label">${label}</span>
                <span class="opt-text">${opt}</span>
            </button>`;
        });

        return `
        <div class="quiz-card mb-4" style="border-bottom: 1px solid #eee; padding-bottom: 2rem;">
            <div class="quiz-progress">
                <span>Câu hỏi ${index + 1}/${total}</span>
            </div>
            <div class="question">${q.question}</div>
            <div class="options">${optionsHtml}</div>
            <div class="quiz-feedback hidden">
                <div class="feedback-msg ${q.correct_index >= 0 ? 'success' : 'info'}">
                    <i class="ri-check-line"></i> ${q.explanation || 'Đúng rồi!'}
                </div>
            </div>
        </div>
        `;
    }

    function resetUI() {
        processingState.classList.add('hidden');
        uploadContent.classList.remove('hidden');
        progressBar.style.width = '0%';
    }

    function finishProcessing() {
        // Transition to Workspace
        heroSection.style.opacity = '0';
        setTimeout(() => {
            heroSection.classList.add('hidden');
            workspaceSection.classList.remove('hidden');

            // Force redraw/scroll check
            window.dispatchEvent(new Event('resize'));
        }, 500);
    }

    // Workspace Toggles
    const toggleBtns = document.querySelectorAll('.toggle-btn');
    toggleBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            toggleBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            // Logic to switch view content could go here
            // distinct from the layout columns, strictly mobile view-switching or extra panels
        });
    });

});

// Global function for Quiz interaction (window scope)
window.selectOption = function (element, isCorrect) {
    // Disable all options in this card
    const parent = element.parentElement;
    const options = parent.querySelectorAll('.option');
    options.forEach(opt => {
        opt.onclick = null; // Disable click
        opt.style.cursor = 'default';
        if (opt !== element) opt.style.opacity = '0.6';
    });

    // Show result
    if (isCorrect) {
        element.classList.add('correct');
        // Show feedback
        const feedback = parent.parentElement.querySelector('.quiz-feedback');
        if (feedback) feedback.classList.remove('hidden');
    } else {
        element.classList.add('wrong');
        // Find and highlight correct one
        // For demo purposes, we assume element with onclick containing 'true' is correct
        // But the onclick is already gone. 
        // In a real app we'd track IDs.
        // Let's just animate shake or something.
    }
};
