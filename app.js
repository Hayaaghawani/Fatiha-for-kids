// Core Interactive Logic for Children Speech Learning App

// State variables
let lastSpokenText = "";
let selectedArabicVoice = null;
let synth = window.speechSynthesis;
let speechUtterance = null;
const repeatAudio = new Audio('WhatsApp Audio 2026-06-16 at 17.35.52.mp4');
let currentAudio = null;
let animationFrameId = null;

// DOM Elements
const character = document.getElementById('character');
const characterSvg = character.querySelector('.character-svg');
const speechBubble = document.getElementById('speech-bubble');
const bubbleText = document.getElementById('bubble-text');
const cards = document.querySelectorAll('.option-card');
const btnReplay = document.getElementById('btn-replay');
const confettiCanvas = document.getElementById('confetti-canvas');
const ctx = confettiCanvas.getContext('2d');

// --- Web Audio API for Custom Sound Effects ---
let audioCtx = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
}

// Play a cute pop sound when buttons are clicked
function playPopSound() {
    initAudio();
    if (!audioCtx) return;

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.type = 'sine';
    // Frequency sweep from 300Hz to 900Hz for a bouncy "pop" sound
    osc.frequency.setValueAtTime(300, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(900, audioCtx.currentTime + 0.15);

    gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.15);
}

// Play a triumphant fanfare melody for the winning card
function playWinFanfare() {
    initAudio();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const notes = [
        { note: 523.25, time: 0 },    // C5
        { note: 659.25, time: 0.12 }, // E5
        { note: 783.99, time: 0.24 }, // G5
        { note: 1046.50, time: 0.36 } // C6
    ];

    notes.forEach(item => {
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(item.note, now + item.time);

        gainNode.gain.setValueAtTime(0.15, now + item.time);
        gainNode.gain.setValueAtTime(0.15, now + item.time + 0.15);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + item.time + 0.25);

        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        osc.start(now + item.time);
        osc.stop(now + item.time + 0.25);
    });
}

// --- Web Speech API (Text-To-Speech) ---
function loadVoices() {
    if (!synth) {
        return;
    }

    const voices = synth.getVoices();
    // Search for Arabic voices
    const arabicVoices = voices.filter(voice => voice.lang.startsWith('ar'));

    if (arabicVoices.length > 0) {
        // Prefer a local voice if available, otherwise pick the first Arabic voice
        selectedArabicVoice = arabicVoices.find(v => v.localService) || arabicVoices[0];
    } else {
        selectedArabicVoice = null;
    }
}

// Initialize speech synthesis
if (synth) {
    loadVoices();
    if (synth.onvoiceschanged !== undefined) {
        synth.onvoiceschanged = loadVoices;
    }
}

// Global stop function to clean up all active speech/audio and reset classes
function stopAllAudio() {
    if (synth) {
        synth.cancel();
    }
    if (repeatAudio) {
        repeatAudio.pause();
        repeatAudio.currentTime = 0;
    }
    if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
    }
    characterSvg.classList.remove('talking', 'happy');
}

// Play the custom local audio file for Option 2
function playLocalAudio() {
    stopAllAudio();
    
    // Update bubble text immediately for instant feedback
    bubbleText.innerText = "لم أسمع، ارفع صوتك قليلا!";

    // Sync mouth-talking animation during audio playback
    repeatAudio.onplay = () => {
        characterSvg.classList.add('talking');
    };
    
    repeatAudio.onended = () => {
        characterSvg.classList.remove('talking');
    };
    
    repeatAudio.onerror = (e) => {
        console.error("Audio playback error:", e);
        characterSvg.classList.remove('talking');
    };

    repeatAudio.play().catch(err => {
        console.error("Error playing local audio file:", err);
    });
}

// Play audio file
function playAudioFile(audioFile, bubbleMessage = "") {
    stopAllAudio();
    
    // Create new audio element
    currentAudio = new Audio(audioFile);
    
    if (bubbleMessage) {
        bubbleText.innerText = bubbleMessage;
    }
    
    // Sync mouth-talking animation during audio playback
    currentAudio.onplay = () => {
        characterSvg.classList.add('talking');
    };
    
    currentAudio.onended = () => {
        characterSvg.classList.remove('talking');
    };
    
    currentAudio.onerror = (e) => {
        console.error("Audio playback error:", e);
        characterSvg.classList.remove('talking');
    };
    
    currentAudio.play().catch(err => {
        console.error("Error playing audio file:", err);
    });
}

// Speak function
function speakSentence(text, isWin = false) {
    if (!synth) return;

    // Stop current speech or custom audios
    stopAllAudio();

    // Create new utterance
    speechUtterance = new SpeechSynthesisUtterance(text);
    
    if (selectedArabicVoice) {
        speechUtterance.voice = selectedArabicVoice;
    }
    
    speechUtterance.lang = 'ar';
    speechUtterance.rate = 0.82; // Slower speed so the 3-year-old child can follow easily
    speechUtterance.pitch = 1.35; // Cute child-friendly, slightly high-pitched cartoon voice

    // Update bubble text immediately for instant visual feedback
    bubbleText.innerText = text;

    // Visual updates during speech
    speechUtterance.onstart = () => {
        if (isWin) {
            characterSvg.classList.add('happy');
            playWinFanfare();
            triggerConfetti();
        } else {
            characterSvg.classList.add('talking');
        }
    };

    speechUtterance.onend = () => {
        characterSvg.classList.remove('talking');
        if (!isWin) {
            // Keep the happy state going if it was a win, otherwise clear
            characterSvg.classList.remove('happy');
        }
    };

    speechUtterance.onerror = (e) => {
        console.error("Speech Error:", e);
        characterSvg.classList.remove('talking', 'happy');
    };

    synth.speak(speechUtterance);
}

// --- Interactive Mouse Eyes-Tracking ---
// Make pupils look at the user's cursor
const pupils = document.querySelectorAll('.pupil');
const eyeWhites = document.querySelectorAll('.eye-white');

window.addEventListener('mousemove', (e) => {
    pupils.forEach((pupil) => {
        const eyeBounds = pupil.parentElement.getBoundingClientRect();
        // Calculate center of the individual eye
        const eyeCenterX = eyeBounds.left + eyeBounds.width / 2;
        const eyeCenterY = eyeBounds.top + eyeBounds.height / 2;

        const deltaX = e.clientX - eyeCenterX;
        const deltaY = e.clientY - eyeCenterY;
        const angle = Math.atan2(deltaY, deltaX);

        // Clamp distance to stay inside the eye bounds (max 5px translation)
        const distance = Math.min(5, Math.hypot(deltaX, deltaY) / 30);

        const x = Math.cos(angle) * distance;
        const y = Math.sin(angle) * distance;

        pupil.style.transform = `translate(${x}px, ${y}px)`;
    });
});

// Reset pupil positions if mouse leaves the window
window.addEventListener('mouseleave', () => {
    pupils.forEach((pupil) => {
        pupil.style.transform = 'translate(0px, 0px)';
    });
});

// --- Click Handlers on cards ---
cards.forEach(card => {
    card.addEventListener('click', () => {
        const sentence = card.getAttribute('data-sentence');
        const audioFile = card.getAttribute('data-audio-file');
        
        lastSpokenText = sentence;
        btnReplay.disabled = false;

        playPopSound();

        if (audioFile) {
            // Play audio file
            playAudioFile(audioFile, sentence);
        }
    });
});

// Character giggles/sounds when directly clicked
character.addEventListener('click', () => {
    playPopSound();
    // Make the character wave and jump
    characterSvg.classList.add('happy');
    
    const randomGiggles = [
        "أهلاً بك يا بطل! أنا سعيد جداً بالحديث معك! 😍",
        "أنت ذكي جداً ورائع! 🌟",
        "هيا نلعب ونتعلم سوياً! 🎈"
    ];
    const text = randomGiggles[Math.floor(Math.random() * randomGiggles.length)];
    speakSentence(text, false);
});

// Replay action
btnReplay.addEventListener('click', () => {
    if (lastSpokenText) {
        playPopSound();
        const lastCard = Array.from(cards).find(card => card.getAttribute('data-sentence') === lastSpokenText);
        if (lastCard) {
            const audioFile = lastCard.getAttribute('data-audio-file');
            if (audioFile) {
                playAudioFile(audioFile, lastSpokenText);
            }
        }
    }
});

// --- Canvas Confetti Celebration System ---
let particles = [];
const colors = ['#FFC107', '#FF5722', '#E91E63', '#9C27B0', '#3F51B5', '#00BCD4', '#4CAF50', '#8BC34A'];

function resizeCanvas() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class ConfettiParticle {
    constructor() {
        this.x = Math.random() * confettiCanvas.width;
        this.y = Math.random() * -100 - 20; // Start just above the screen
        this.size = Math.random() * 8 + 6;
        this.color = colors[Math.floor(Math.random() * colors.length)];
        this.speedX = Math.random() * 4 - 2;
        this.speedY = Math.random() * 5 + 4;
        this.rotation = Math.random() * 360;
        this.rotationSpeed = Math.random() * 4 - 2;
    }

    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.rotation += this.rotationSpeed;

        // Oscillate back and forth slightly
        this.speedX += Math.sin(this.y / 30) * 0.05;
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate((this.rotation * Math.PI) / 180);
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
        ctx.restore();
    }
}

function triggerConfetti() {
    // Clear old animation frame if running
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
    }

    particles = [];
    // Spawn 150 particles
    for (let i = 0; i < 150; i++) {
        particles.push(new ConfettiParticle());
    }

    animateConfetti();
}

function animateConfetti() {
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    
    let activeParticles = false;

    particles.forEach(p => {
        p.update();
        p.draw();
        // Keep animating if particles are still visible on screen
        if (p.y < confettiCanvas.height) {
            activeParticles = true;
        }
    });

    if (activeParticles) {
        animationFrameId = requestAnimationFrame(animateConfetti);
    } else {
        ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
}
