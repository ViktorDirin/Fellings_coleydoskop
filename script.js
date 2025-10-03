// Interactive Image App - Main JavaScript
class InteractiveImageApp {
    constructor() {
        this.images = [];
        this.rotationAnimations = [];
        this.waveAnimations = [];
        this.isRotating = false;
        this.isMusicPlaying = false;
        this.audio = null;
        this.scale = 1;
        this.initialDistance = 0;
        this.lastCenter = { x: 0, y: 0 };
        this.lastTap = 0;

        this.rainbowColors = [
            'rgba(255, 0, 0, 0.3)',     // Red
            'rgba(255, 165, 0, 0.3)',   // Orange
            'rgba(255, 255, 0, 0.3)',   // Yellow
            'rgba(0, 255, 0, 0.3)',     // Green
            'rgba(0, 255, 255, 0.3)',   // Cyan
            'rgba(0, 0, 255, 0.3)',     // Blue
            'rgba(128, 0, 128, 0.3)'    // Purple
        ];

        this.init();
    }

    init() {
        this.setupDOM();
        this.setupEventListeners();
        this.setupAudio();
        this.showTouchIndicator();
    }

    setupDOM() {
        // Get DOM elements
        this.container = document.querySelector('.app-container');
        this.imagesContainer = document.getElementById('imagesContainer');
        this.images = document.querySelectorAll('.rotating-image');
        this.wavesContainers = document.querySelectorAll('.waves-wrapper');
        this.touchIndicator = document.getElementById('touchIndicator');
        this.audio = document.getElementById('backgroundMusic');

        // Setup image data
        this.imageData = [
            { element: this.images[0], direction: 1, speed: 0.5, wavesContainer: this.wavesContainers[0] },   // FC-x-1: clockwise, half speed
            { element: this.images[1], direction: -1, speed: 0.5, wavesContainer: this.wavesContainers[1] },  // FC-x-2: counter-clockwise, half speed
            { element: this.images[2], direction: 1, speed: 1, wavesContainer: this.wavesContainers[2] },    // FC-o-1: clockwise, normal speed
            { element: this.images[3], direction: -1, speed: 1, wavesContainer: this.wavesContainers[3] }    // FC-o-2: counter-clockwise, normal speed
        ];
    }

    setupEventListeners() {
        // Touch events for mobile
        this.container.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: false });
        this.container.addEventListener('touchmove', this.handleTouchMove.bind(this), { passive: false });
        this.container.addEventListener('touchend', this.handleTouchEnd.bind(this), { passive: false });

        // Additional mobile touch events
        this.container.addEventListener('pointerdown', this.handlePointerDown.bind(this));
        this.container.addEventListener('pointerup', this.handlePointerUp.bind(this));

        // Mouse events for desktop
        this.container.addEventListener('mousedown', this.handleMouseDown.bind(this));
        this.container.addEventListener('mousemove', this.handleMouseMove.bind(this));
        this.container.addEventListener('mouseup', this.handleMouseUp.bind(this));
        this.container.addEventListener('wheel', this.handleWheel.bind(this), { passive: false });

        // Click events
        this.container.addEventListener('click', this.handleSingleClick.bind(this));
        this.container.addEventListener('dblclick', this.handleDoubleClick.bind(this));

        // Prevent context menu
        this.container.addEventListener('contextmenu', (e) => e.preventDefault());

        // Keyboard accessibility
        this.container.addEventListener('keydown', this.handleKeyDown.bind(this));
        this.container.tabIndex = 0;
        this.container.focus();
    }

    setupAudio() {
        // Audio context for better mobile support
        this.audioContext = null;
        this.gainNode = null;

        if (this.audio) {
            this.audio.volume = 0.3; // Set initial volume

            // Handle audio loading
            this.audio.addEventListener('canplaythrough', () => {
                console.log('Audio loaded successfully');
            });

            this.audio.addEventListener('error', () => {
                console.warn('Audio file not found, continuing without music');
            });
        }
    }

    // Touch handling for pinch-to-zoom and gestures
    handleTouchStart(e) {
        e.preventDefault();

        if (e.touches.length === 2) {
            this.handlePinchStart(e);
        } else if (e.touches.length === 1) {
            this.lastTouch = {
                x: e.touches[0].clientX,
                y: e.touches[0].clientY
            };
        }
    }

    handleTouchMove(e) {
        e.preventDefault();

        if (e.touches.length === 2) {
            this.handlePinchMove(e);
        } else if (e.touches.length === 1 && this.lastTouch) {
            // Handle single touch drag if needed
            const deltaX = e.touches[0].clientX - this.lastTouch.x;
            const deltaY = e.touches[0].clientY - this.lastTouch.y;

            // Update last touch position
            this.lastTouch = {
                x: e.touches[0].clientX,
                y: e.touches[0].clientY
            };
        }
    }

    handleTouchEnd(e) {
        e.preventDefault();
        this.lastTouch = null;
        this.initialDistance = 0;
    }

    handlePinchStart(e) {
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];

        this.initialDistance = this.getDistance(touch1, touch2);
        this.lastCenter = this.getCenter(touch1, touch2);
    }

    handlePinchMove(e) {
        if (this.initialDistance === 0) return;

        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        const currentDistance = this.getDistance(touch1, touch2);
        const currentCenter = this.getCenter(touch1, touch2);

        // Calculate scale change
        const scaleChange = currentDistance / this.initialDistance;
        const newScale = this.scale * scaleChange;

        // Limit scale between 0.5 and 3
        this.scale = Math.max(0.5, Math.min(3, newScale));

        // Apply scale transform
        this.imagesContainer.style.transform = `scale(${this.scale})`;
        this.imagesContainer.style.transformOrigin = 'center center';

        this.initialDistance = currentDistance;
        this.lastCenter = currentCenter;
    }

    getDistance(touch1, touch2) {
        const dx = touch1.clientX - touch2.clientX;
        const dy = touch1.clientY - touch2.clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }

    getCenter(touch1, touch2) {
        return {
            x: (touch1.clientX + touch2.clientX) / 2,
            y: (touch1.clientY + touch2.clientY) / 2
        };
    }

    // Mouse handling for desktop
    handleMouseDown(e) {
        this.isMouseDown = true;
        this.lastMousePos = { x: e.clientX, y: e.clientY };
    }

    handleMouseMove(e) {
        if (!this.isMouseDown) return;

        const deltaX = e.clientX - this.lastMousePos.x;
        const deltaY = e.clientY - this.lastMousePos.y;

        this.lastMousePos = { x: e.clientX, y: e.clientY };
    }

    handleMouseUp() {
        this.isMouseDown = false;
    }

    handleWheel(e) {
        e.preventDefault();

        const zoomIntensity = 0.001;
        const scaleChange = e.deltaY > 0 ? -zoomIntensity : zoomIntensity;
        const newScale = this.scale + scaleChange;

        this.scale = Math.max(0.5, Math.min(3, newScale));
        this.imagesContainer.style.transform = `scale(${this.scale})`;
    }

    // Pointer events for better mobile compatibility
    handlePointerDown(e) {
        e.preventDefault();
        if (e.pointerType === 'touch' || e.pointerType === 'pen') {
            this.handleSingleClick(e);
        }
    }

    handlePointerUp(e) {
        e.preventDefault();
        // Handle double tap for mobile
        if (e.pointerType === 'touch' || e.pointerType === 'pen') {
            const now = Date.now();
            if (now - this.lastTap < 300) {
                this.handleDoubleClick(e);
            }
            this.lastTap = now;
        }
    }

    // Click handling
    handleSingleClick(e) {
        if (this.isDoubleClick) return;

        if (!this.isRotating) {
            this.startRotation();
            // this.startWaves(); // Отключено по требованию пользователя
            this.startBackgroundAnimation();
            this.playMusic();
            this.hideTouchIndicator();
            // Скрываем индикатор навсегда после первого запуска
            this.touchIndicator.style.display = 'none';
        } else {
            this.modifyRotation();
        }
    }

    handleDoubleClick(e) {
        this.isDoubleClick = true;
        setTimeout(() => { this.isDoubleClick = false; }, 300);

        this.stopAll();
    }

    handleKeyDown(e) {
        switch(e.key) {
            case ' ':
            case 'Enter':
                e.preventDefault();
                this.handleSingleClick();
                break;
            case 'Escape':
                e.preventDefault();
                this.stopAll();
                break;
        }
    }

    // Rotation functionality
    startRotation() {
        this.isRotating = true;
        this.rotationStartTime = Date.now();

        this.imageData.forEach((data, index) => {
            const baseRotation = data.direction * data.speed * 72; // 72 degrees per second for 5-second full rotation, with speed multiplier
            const randomOffset = (Math.random() - 0.5) * 20; // Small random variation

            const animate = () => {
                if (!this.isRotating) return;

                const elapsed = (Date.now() - this.rotationStartTime) / 1000;
                const currentRotation = (baseRotation + randomOffset) * elapsed;

                data.element.style.transform = `rotate(${currentRotation}deg)`;
                requestAnimationFrame(animate);
            };

            animate();
        });
    }

    modifyRotation() {
        // Add slight variation to rotation on each click
        this.rotationStartTime = Date.now(); // Reset timing for variation
        this.imageData.forEach((data) => {
            const randomOffset = (Math.random() - 0.5) * 15;
            // Store the new offset for continuous animation
            data.currentOffset = randomOffset;
        });
    }

    stopRotation() {
        this.isRotating = false;
        this.imageData.forEach((data) => {
            data.element.style.transform = 'rotate(0deg)';
        });
    }

    // Waves functionality
    startWaves() {
        this.waveAnimations.forEach(animation => clearInterval(animation));
        this.waveAnimations = [];

        // Use only the first image container for waves
        const firstImageData = this.imageData[0];
        let waveCounter = 0;

        const createWave = () => {
            const wave = document.createElement('div');
            wave.className = `wave-circle wave-${(waveCounter % 7) + 1}`;

            // Use rainbow colors for border
            const colorIndex = waveCounter % this.rainbowColors.length;
            wave.style.borderColor = this.rainbowColors[colorIndex];

            // Add to the first image container only
            firstImageData.wavesContainer.appendChild(wave);

            waveCounter++;

            // Remove wave after animation
            setTimeout(() => {
                if (wave.parentNode) {
                    wave.parentNode.removeChild(wave);
                }
            }, 5000);
        };

        // Create waves every 600ms
        const animation = setInterval(createWave, 600);
        this.waveAnimations.push(animation);
    }

    stopWaves() {
        this.waveAnimations.forEach(animation => clearInterval(animation));
        this.waveAnimations = [];

        // Clear all existing waves from first container only
        if (this.wavesContainers[0]) {
            const waves = this.wavesContainers[0].querySelectorAll('.wave-circle');
            waves.forEach(wave => {
                if (wave.parentNode) {
                    wave.parentNode.removeChild(wave);
                }
            });
        }
    }

    // Audio functionality
    async playMusic() {
        if (!this.audio) {
            console.warn('Audio element not found');
            return;
        }

        console.log('Starting music playback...');

        try {
            // Reset audio to beginning
            this.audio.currentTime = 0;

            // Play audio directly
            const playPromise = this.audio.play();

            if (playPromise !== undefined) {
                await playPromise;
                console.log('Music started successfully');
                this.isMusicPlaying = true;
            }

        } catch (error) {
            console.warn('Could not play audio:', error);
            // Fallback: try without async/await
            try {
                this.audio.currentTime = 0;
                this.audio.play();
                console.log('Music started with fallback method');
                this.isMusicPlaying = true;
            } catch (fallbackError) {
                console.error('Audio playback failed completely:', fallbackError);
            }
        }
    }

    stopMusic() {
        if (!this.audio) return;

        console.log('Stopping music...');

        try {
            this.audio.pause();
            this.audio.currentTime = 0;
            this.isMusicPlaying = false;
            console.log('Music stopped successfully');
        } catch (error) {
            console.warn('Could not stop audio:', error);
        }
    }

    // Background animation methods
    startBackgroundAnimation() {
        // Круги отключены по требованию пользователя
        console.log('Background animation disabled');
        return;

        // Старый код закомментирован:
        // console.log('Starting background animation');
        // this.circleCounter = 0;
        // this.createBackgroundCircle();
        // // Create circles every 1.5 seconds
        // this.backgroundInterval = setInterval(() => {
        //     this.circleCounter++;
        //     console.log('Creating circle number:', this.circleCounter);
        //     this.createBackgroundCircle();
        // }, 1500);
    }

    createBackgroundCircle() {
        const circle = document.createElement('div');
        circle.className = `background-circle`;
        circle.style.cssText = `
            position: fixed !important;
            left: 50vw !important;
            top: 50vh !important;
            width: 100px !important;
            height: 100px !important;
            border-radius: 50% !important;
            pointer-events: none !important;
            z-index: 9999 !important;
            transform-origin: center center !important;
            transform: translate(-50%, -50%) !important;
        `;

        // Set different colors based on counter
        const colorIndex = this.circleCounter % 3;
        if (colorIndex === 0) {
            circle.style.borderColor = 'red';
            circle.style.backgroundColor = 'rgba(255, 0, 0, 0.1)';
        } else if (colorIndex === 1) {
            circle.style.borderColor = 'blue';
            circle.style.backgroundColor = 'rgba(0, 0, 255, 0.1)';
        } else {
            circle.style.borderColor = 'green';
            circle.style.backgroundColor = 'rgba(0, 255, 0, 0.1)';
        }

        // Store reference for cleanup
        circle.cleanupTimer = null;

        document.body.appendChild(circle);

        // Проверка что круг добавлен в DOM
        if (circle.parentNode) {
            console.log('Circle successfully added to DOM');

            // Проверка размеров и стилей сразу
            const rect = circle.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            console.log('Circle initial position and size:', {
                left: rect.left,
                top: rect.top,
                width: rect.width,
                height: rect.height,
                centerX: centerX,
                centerY: centerY,
                borderColor: circle.style.borderColor,
                zIndex: circle.style.zIndex,
                transform: circle.style.transform
            });

            // Проверка через 100мс после применения стилей
            setTimeout(() => {
                const rect2 = circle.getBoundingClientRect();
                const centerX2 = rect2.left + rect2.width / 2;
                const centerY2 = rect2.top + rect2.height / 2;
                console.log('Circle after 100ms:', {
                    left: rect2.left,
                    top: rect2.top,
                    width: rect2.width,
                    height: rect2.height,
                    centerX: centerX2,
                    centerY: centerY2,
                    opacity: circle.style.opacity,
                    transform: circle.style.transform
                });
            }, 100);
        } else {
            console.error('Failed to add circle to DOM');
        }

        // Start infinite animation
        this.animateInfiniteCircle(circle);

        return circle;
    }

    animateInfiniteCircle(circle) {
        let startTime = Date.now();
        let frameCount = 0;

        const animate = () => {
            const elapsed = (Date.now() - startTime) / 1000;
            frameCount++;

            // Бесконечное увеличение без ограничений
            const scale = elapsed * 2; // Scale увеличивается со временем
            const opacity = 0.8 * Math.max(0, 1 - (elapsed / 10)); // Медленное исчезание через 10 секунд

            circle.style.transform = `scale(${scale})`;
            circle.style.opacity = opacity;

            // Логирование каждые 30 кадров для отслеживания
            if (frameCount % 30 === 0) {
                const rect = circle.getBoundingClientRect();
                console.log(`Circle animation - elapsed: ${elapsed.toFixed(1)}s, scale: ${scale.toFixed(2)}, opacity: ${opacity.toFixed(2)}, position: (${rect.left.toFixed(0)}, ${rect.top.toFixed(0)}), size: ${rect.width.toFixed(0)}x${rect.height.toFixed(0)}`);
            }

            // Продолжать анимацию всегда (бесконечное увеличение)
            requestAnimationFrame(animate);
        };

        animate();
    }

    stopBackgroundAnimation() {
        if (this.backgroundInterval) {
            clearInterval(this.backgroundInterval);
            this.backgroundInterval = null;
        }
        // Remove all existing background circles
        const circles = document.querySelectorAll('.background-circle');
        circles.forEach(circle => {
            if (circle.parentNode) {
                circle.parentNode.removeChild(circle);
            }
        });
        console.log('All background circles removed');
    }

    // Control functions
    stopAll() {
        this.isRotating = false;
        // Волны больше не используются
        // this.waveAnimations.forEach(animation => clearInterval(animation));
        // this.waveAnimations = [];
        this.stopBackgroundAnimation();
        this.imageData.forEach((data) => {
            data.element.style.transform = 'rotate(0deg)';
        });
        // Очистка волн больше не нужна
        // if (this.wavesContainers[0]) {
        //     this.wavesContainers[0].innerHTML = '';
        // }
        this.stopMusic();
        // Не показываем индикатор после остановки - он скрыт навсегда
        // this.showTouchIndicator();
    }

    hideTouchIndicator() {
        if (this.touchIndicator) {
            this.touchIndicator.style.opacity = '0';
            this.touchIndicator.style.pointerEvents = 'none';
        }
    }

    showTouchIndicator() {
        if (this.touchIndicator) {
            this.touchIndicator.style.opacity = '1';
            this.touchIndicator.style.pointerEvents = 'none';
        }
    }

    // Utility functions
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.interactiveApp = new InteractiveImageApp();
});

// Handle page visibility changes (pause/resume audio)
document.addEventListener('visibilitychange', () => {
    if (window.interactiveApp) {
        if (document.hidden && window.interactiveApp.isMusicPlaying) {
            window.interactiveApp.audio?.pause();
        } else if (!document.hidden && window.interactiveApp.isRotating) {
            window.interactiveApp.audio?.play().catch(console.warn);
        }
    }
});

// Service Worker registration for PWA
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('service-worker.js', { scope: '/' })
            .then((registration) => {
                console.log('SW registered successfully');
            })
            .catch((registrationError) => {
                console.warn('SW registration failed:', registrationError.message);
            });
    });
}