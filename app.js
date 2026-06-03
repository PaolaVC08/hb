const welcomeScreen = document.getElementById('welcome-screen');
const mainSection = document.getElementById('main-section');
const letterContainer = document.getElementById('letter-container');
const openGiftBtn = document.getElementById('open-gift-btn');
const microphoneBtn = document.getElementById('microphone-btn');
const replayBtn = document.getElementById('replay-btn');
const flame = document.querySelector('.flame');
const birthdayMusic = document.getElementById('birthday-music');
const instructionMsg = document.getElementById('instruction-msg'); // El contenedor de textos guía

let isRecording = false;
let audioContext = null;
let analyser = null;
let microphone = null;
let animationId = null;
let flameExtinguished = false;

// EVENTO: ABRIR REGALO
openGiftBtn.addEventListener('click', () => {
    welcomeScreen.classList.add('hidden');
    mainSection.classList.remove('hidden');
    instructionMsg.innerText = "Dale permiso e inicia el micrófono ";
});

// EVENTO: BOTÓN DE MICRÓFONO
microphoneBtn.addEventListener('click', async () => {
    if (flameExtinguished) return; // Si ya se apagó, no hace nada

    if (!isRecording) {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
            });
            
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            analyser = audioContext.createAnalyser();
            analyser.fftSize = 1024;
            
            microphone = audioContext.createMediaStreamSource(stream);
            microphone.connect(analyser);
            
            isRecording = true;
            microphoneBtn.classList.add('recording');
            
            // Actualiza mensajito en pantalla
            instructionMsg.innerText = "¡Acércate y sopla la vela con fuerza! 💨";
            
            detectBlowSound();
            
        } catch (error) {
            console.error('Error al acceder al micrófono:', error);
            instructionMsg.innerText = "Usa el botón de respaldo: ¡Toca la flama! 👇";
            alert('Por favor, permite el acceso al micrófono o haz clic directo en la flama.');
        }
    } else {
        stopMicrophoneRecording();
        instructionMsg.innerText = "Micrófono pausado. Pícale para reintentar";
    }
});

// DETECTAR SOPLIDO
function detectBlowSound() {
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    let blowDetectedCount = 0;
    
    function checkAudio() {
        if (!isRecording) return;
        
        analyser.getByteFrequencyData(dataArray);
        const total = dataArray.reduce((a, b) => a + b, 0);
        const average = total / dataArray.length;
        const lowFreq = dataArray.slice(0, 15).reduce((a, b) => a + b, 0) / 15;
        
        // Umbral de soplido
        if (average > 38 && lowFreq > 30) {
            blowDetectedCount++;
            if (blowDetectedCount > 3) {
                extinguishFlame();
                stopMicrophoneRecording();
                return;
            }
        } else {
            blowDetectedCount = Math.max(0, blowDetectedCount - 1);
        }
        
        animationId = requestAnimationFrame(checkAudio);
    }
    
    checkAudio();
}

// APAGAR LA VELA
function extinguishFlame() {
    if (flameExtinguished) return;
    flameExtinguished = true;
    
    flame.classList.add('apagada');
    instructionMsg.innerText = "¡Pide un deseo! ✨";
    createFireworks();
    
    setTimeout(() => {
        showLetterContainer();
    }, 1200);
}

function stopMicrophoneRecording() {
    if (!isRecording) return;
    isRecording = false;
    microphoneBtn.classList.remove('recording');
    
    if (microphone) {
        try { microphone.mediaStream.getTracks().forEach(track => track.stop()); } catch(e){}
    }
    if (animationId) cancelAnimationFrame(animationId);
    if (audioContext && audioContext.state !== 'closed') audioContext.close();
    
    audioContext = null;
    microphone = null;
}

// MOSTRAR CARTA
function showLetterContainer() {
    letterContainer.classList.remove('hidden');
    instructionMsg.innerText = "¡Felicidades!";
    
    setTimeout(() => {
        birthdayMusic.currentTime = 0;
        birthdayMusic.play().catch(e => console.log('Música bloqueada:', e));
        
        birthdayMusic.onended = () => {
            replayBtn.classList.remove('hidden'); // Muestra icono de replay al terminar
        };
    }, 400);
}

// REPRODUCIR OTRA VEZ (REPLAY)
replayBtn.addEventListener('click', () => {
    birthdayMusic.currentTime = 0;
    birthdayMusic.play().catch(e => console.log(e));
    replayBtn.classList.add('hidden'); // Se oculta mientras suena otra vez
    
    birthdayMusic.onended = () => {
        replayBtn.classList.remove('hidden');
    };
});

// RESPALDO: CLIC DIRECTO EN LA FLAMA
flame.addEventListener('click', () => {
    if (!flameExtinguished) {
        extinguishFlame();
        stopMicrophoneRecording();
    }
});

// FUEGOS ARTIFICIALES
function createFireworks() {
    const container = document.getElementById('fireworks-container');
    container.innerHTML = '';
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;
    const colors = ['#00D9FF', '#FF006E', '#FF1493', '#FFD700', '#B700FF'];
    
    for (let i = 0; i < 40; i++) {
        setTimeout(() => {
            const angle = (Math.random() * Math.PI * 2);
            const velocity = 4 + Math.random() * 6;
            const size = 6 + Math.random() * 8;
            const color = colors[Math.floor(Math.random() * colors.length)];
            
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = centerX + 'px';
            particle.style.top = centerY + 'px';
            particle.style.width = size + 'px';
            particle.style.height = size + 'px';
            particle.style.backgroundColor = color;
            particle.style.boxShadow = `0 0 ${size}px ${color}`;
            
            container.appendChild(particle);
            
            // Animación física
            const startTime = Date.now();
            function animate() {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / 1500, 1);
                const distance = velocity * progress * 70;
                const x = Math.cos(angle) * distance;
                const y = Math.sin(angle) * distance - (progress * progress * 120);
                
                particle.style.transform = `translate(${x}px, ${y}px)`;
                particle.style.opacity = 1 - progress;
                
                if (progress < 1) requestAnimationFrame(animate);
                else particle.remove();
            }
            animate();
        }, i * 15);
    }
}

// CERRAR CARTA AL DAR CLIC AFUERA
letterContainer.addEventListener('click', (e) => {
    if (e.target === letterContainer) {
        letterContainer.classList.add('hidden');
        replayBtn.classList.remove('hidden'); // Asegura que el botón de música quede visible al cerrar la carta
    }
});

window.addEventListener('load', () => {
    birthdayMusic.loop = false;
    birthdayMusic.volume = 0.7;
});