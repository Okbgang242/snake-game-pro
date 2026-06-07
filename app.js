// js/app.js
let canvas, ctx;
let snake, food;
let isPaused = false;
let gameOverFlag = false;
let lastTime = 0;
let scoreMultiplier = 1;
let wallsEnabled = true;
let difficulty = 'normal';
let gridSize = 20;
let gridWidth, gridHeight;
let currentPlayerName = "PLAYER 1";

// Variables pour le système Audio et Musique
let audioContext = null;
let musicInterval = null; 
let musicTempo = 250;     
let beatCount = 0;        
let musicGainNode = null; 

function initAudio() {
    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        
        // Configuration du canal de la musique de fond
        musicGainNode = audioContext.createGain();
        musicGainNode.gain.setValueAtTime(0.15, audioContext.currentTime); // Volume doux à 15%
        musicGainNode.connect(audioContext.destination);
        
        console.log("Audio et canal musique initialisés avec succès !");
    } catch (e) {
        console.error("L'API Web Audio n'est pas supportée par ce navigateur", e);
    }
}

/**
 * GENERATEUR DE MUSIQUE ALGORITHMIQUE TRADITIONNELLE CHINOISE
 * Génère en temps réel une mélodie infinie basée sur la gamme pentatonique.
 */
function playChineseBackgroundMusic() {
    // Sécurité : On ne joue rien si l'audio n'est pas prêt, ou si le jeu est en pause / arrêté
    if (!audioContext || !musicGainNode || isPaused || gameOverFlag) return;

    // Définition des fréquences de la gamme pentatonique traditionnelle (Do, Ré, Mi, Sol, La)
    // Ces notes imitent les cordes en soie pincées du Guzheng (cithare chinoise)
    const guzhengNotes = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00];
    
    // Structure de la mélodie : On joue sur les pulsations paires ou de manière semi-aléatoire
    if (beatCount % 2 === 0 || Math.random() > 0.6) {
        const oscNode = audioContext.createOscillator(); // Crée le générateur d'onde sonore
        const gainNode = audioContext.createGain();       // Crée le contrôleur de volume individuel de la note
        
        // Sélection d'une note au hasard dans notre gamme pentatonique
        let note = guzhengNotes[Math.floor(Math.random() * guzhengNotes.length)];
        
        // Un battement sur quatre, on a une chance de faire jouer la flûte en bambou (Dizi)
        if (beatCount % 4 === 0 && Math.random() > 0.5) {
            oscNode.type = 'sine'; // Onde sinusoïdale pure pour imiter le sifflement d'une flûte
            note = note * 2;       // On double la fréquence pour jouer une octave plus aiguë
            
            // Configuration du volume de la flûte (attaque rapide, extinction lente)
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.6);
            
            // Attribution de la note et connexion au système audio
            oscNode.frequency.setValueAtTime(note, audioContext.currentTime);
            oscNode.connect(gainNode);
            gainNode.connect(musicGainNode); // Connecté au canal général "Musique" (volume réduit)
            
            // Démarrage immédiat et planification de l'arrêt dans 0.6 seconde
            oscNode.start(audioContext.currentTime);
            oscNode.stop(audioContext.currentTime + 0.6);
        } else {
            // Sinon, on joue une corde classique de Guzheng
            oscNode.type = 'triangle'; // Onde en triangle pour donner un son de résonance boisée
            
            // Configuration du volume de la corde (pincement sec qui s'estompe vite)
            gainNode.gain.setValueAtTime(0.5, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.4);
            
            // Attribution de la note et connexion
            oscNode.frequency.setValueAtTime(note, audioContext.currentTime);
            oscNode.connect(gainNode);
            gainNode.connect(musicGainNode); // Connecté au canal général "Musique"
            
            // Démarrage immédiat et arrêt planifié dans 0.4 seconde
            oscNode.start(audioContext.currentTime);
            oscNode.stop(audioContext.currentTime + 0.4);
        }
    }
    
    // SECTION RYTHMIQUE : Petit bloc de bois traditionnel (Style Temple Block / Muyu)
    // Se déclenche régulièrement tous les 4 battements pour donner le tempo
    if (beatCount % 4 === 0) {
        const percOsc = audioContext.createOscillator();
        const percGain = audioContext.createGain();
        
        percOsc.type = 'triangle'; // Son mat
        percOsc.frequency.setValueAtTime(120, audioContext.currentTime); // Note basse de départ
        // La fréquence chute très vite pour simuler l'impact sur un morceau de bois creux
        percOsc.frequency.exponentialRampToValueAtTime(30, audioContext.currentTime + 0.05);
        // Volume très court (effet d'impact)
        percGain.gain.setValueAtTime(0.3, audioContext.currentTime);
        percGain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.05);
        
        // Connexion au canal de musique
        percOsc.connect(percGain);
        percGain.connect(musicGainNode);
        
        // Déclenchement de la percussion flash (durée : 0.05 seconde)
        percOsc.start(audioContext.currentTime);
        percOsc.stop(audioContext.currentTime + 0.05);
    }

    // On incrémente le compteur pour faire avancer le rythme de la chanson
    beatCount++;
}

/**
 * GESTIONNAIRE DES BRUITAGES (PRIORITÉ ABSOLUE)
 * Déclenche les effets sonores instantanés lors des actions du joueur.
 * @param {string} type - Le type d'événement ('eat', 'gold', 'gameover')
 */
function playSound(type) {
    if (!audioContext) return; // Si l'audio n'est pas initialisé, on ignore
    
    // Sortie de veille de l'audio si le navigateur l'avait bloqué
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    // Sécurité anti-bug : On force une valeur de départ infime (> 0) pour éviter que le moteur audio plante
    gainNode.gain.setValueAtTime(0.001, audioContext.currentTime);

    // EFFET 1 : Le serpent mange une pomme normale
    if (type === 'eat') {
        // Sélection d'une note harmonieuse dans la gamme pentatonique pour s'accorder avec la musique
        const notesChinoises = [392.00, 440.00, 523.25, 587.33, 659.25];
        const frequenceChoisie = notesChinoises[Math.floor(Math.random() * notesChinoises.length)];

        oscillator.type = 'triangle'; // Son de corde pincée
        oscillator.frequency.setValueAtTime(frequenceChoisie, audioContext.currentTime);

        // Volume fort et extinction rapide pour détacher le bruitage du fond musical
        gainNode.gain.setValueAtTime(0.4, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.4);
        
        // Connexion DIRECTE aux haut-parleurs (audioContext.destination) pour un son fort et clair
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination); 
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.4);

    // EFFET 2 : Le serpent mange une pomme dorée
    } else if (type === 'gold') {
        oscillator.type = 'sine'; // Son pur
        oscillator.frequency.setValueAtTime(880, audioContext.currentTime); // Note aiguë
        
        // Effet d'envolée et de vibration de flûte asiatique sacrée (glissando rapide)
        if (oscillator.frequency.linearRampToValueAtTime) {
            oscillator.frequency.linearRampToValueAtTime(987, audioContext.currentTime + 0.08);
            oscillator.frequency.linearRampToValueAtTime(880, audioContext.currentTime + 0.15);
        }

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.3);

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.3);

    // EFFET 3 : Game Over (Impact de Grand Gong de temple)
    } else if (type === 'gameover') {
        oscillator.type = 'sawtooth'; // Onde en dents de scie pour un son lourd et texturé
        oscillator.frequency.setValueAtTime(180, audioContext.currentTime); // Fréquence de base basse
        
        // Le son descend lourdement dans les graves, simulant la résonance métallique d'un Gong frappé
        if (oscillator.frequency.exponentialRampToValueAtTime) {
            oscillator.frequency.exponentialRampToValueAtTime(50, audioContext.currentTime + 0.8);
        }        
    
    // Petite percussion boisée traditionnelle en arrière-plan
    if (beatCount % 4 === 0) {
        const percOsc = audioContext.createOscillator();
        const percGain = audioContext.createGain();
        
        percOsc.type = 'triangle';
        percOsc.frequency.setValueAtTime(120, audioContext.currentTime);
        percOsc.frequency.exponentialRampToValueAtTime(30, audioContext.currentTime + 0.05);
        
        percGain.gain.setValueAtTime(0.3, audioContext.currentTime);
        percGain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.05);
        
        percOsc.connect(percGain);
        percGain.connect(musicGainNode);
        
        // CORRECTION : Toujours start AVANT de planifier le stop
        percOsc.start(audioContext.currentTime);
        percOsc.stop(audioContext.currentTime + 0.05);
    }

    beatCount++;
// Volume très court (effet d'impact)
        percGain.gain.setValueAtTime(0.3, audioContext.currentTime);
        percGain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.05);
        
        // Connexion au canal de musique
        percOsc.connect(percGain);
        percGain.connect(musicGainNode);
        
        // Déclenchement de la percussion flash (durée : 0.05 seconde)
        percOsc.start(audioContext.currentTime);
        percOsc.stop(audioContext.currentTime + 0.05);
    }

    // On incrémente le compteur pour faire avancer le rythme de la chanson
    beatCount++;
}
/**
 * GESTIONNAIRE DES BRUITAGES (PRIORITÉ ABSOLUE)
 * Déclenche les effets sonores instantanés lors des actions du joueur.
 * @param {string} type - Le type d'événement ('eat', 'gold', 'gameover')
 */
function playSound(type) {
    if (!audioContext) return; // Si l'audio n'est pas initialisé, on ne fait rien
    
    // Sortie de veille de l'audio si le navigateur l'avait bloqué par sécurité
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }

    // --- EFFET : LE SERPENT MANGE UNE POMME NORMALE (BRUIT DE CROQUEMENT "CRUNCH") ---
    if (type === 'eat') {
        // 1. CRÉATION DU BRUIT CRUNCHY (Bruit blanc filtré)
        // On crée un petit tampon de mémoire pour stocker des données audio aléatoires
        const bufferSize = audioContext.sampleRate * 0.05; // Durée ultra courte : 0.05 seconde
        const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
        const data = buffer.getChannelData(0);
        
        // On remplit le tampon avec des nombres aléatoires pour créer du bruit pur
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        // On crée le lecteur pour ce bruit
        const noiseNode = audioContext.createBufferSource();
        noiseNode.buffer = buffer;

        // On applique un filtre pour enlever les sons trop aigus et garder le "bruit de craquement"
        const filterNode = audioContext.createBiquadFilter();
        filterNode.type = 'bandpass';
        filterNode.frequency.setValueAtTime(1000, audioContext.currentTime);

        // Gestion du volume du croquement (Attaque flash et extinction immédiate)
        const noiseGain = audioContext.createGain();
        noiseGain.gain.setValueAtTime(0.3, audioContext.currentTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.05);

        // Connexion du module de bruit
        noiseNode.connect(filterNode);
        filterNode.connect(noiseGain);
        noiseGain.connect(audioContext.destination);

        // 2. CRÉATION DE L'IMPACT DE MÂCHOIRE (Onde basse descendante)
        const osc = audioContext.createOscillator();
        const oscGain = audioContext.createGain();
        
        osc.type = 'triangle'; // Son doux et boisé
        osc.frequency.setValueAtTime(150, audioContext.currentTime); // Fréquence de départ moyenne
        // La fréquence chute instantanément à 40Hz (très grave) pour simuler la fermeture des mâchoires
        osc.frequency.exponentialRampToValueAtTime(40, audioContext.currentTime + 0.06);

        // Volume de l'impact
        oscGain.gain.setValueAtTime(0.4, audioContext.currentTime);
        oscGain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.06);

        // Connexion de l'impact
        osc.connect(oscGain);
        oscGain.connect(audioContext.destination);

        // 3. DÉCLENCHEMENT SIMULTANÉ DES DEUX SONS
        noiseNode.start(audioContext.currentTime);
        noiseNode.stop(audioContext.currentTime + 0.05);
        
        osc.start(audioContext.currentTime);
        osc.stop(audioContext.currentTime + 0.06);

    // --- EFFET : LE SERPENT MANGE UNE POMME DORÉE (FLÛTE TRADITIONNELLE SACRÉE) ---
    } else if (type === 'gold') {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        gainNode.gain.setValueAtTime(0.001, audioContext.currentTime);
        oscillator.type = 'sine'; // Son pur de flûte en bambou Dizi
        oscillator.frequency.setValueAtTime(880, audioContext.currentTime); 
        
        // Effet d'envolée et de vibration rapide typique de la flûte asiatique
        if (oscillator.frequency.linearRampToValueAtTime) {
            oscillator.frequency.linearRampToValueAtTime(987, audioContext.currentTime + 0.08);
            oscillator.frequency.linearRampToValueAtTime(880, audioContext.currentTime + 0.15);
        }
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.3);

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.3);

    // --- EFFET : GAME OVER (IMPACT DE GRAND GONG TRADITIONNEL) ---
    } else if (type === 'gameover') {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        gainNode.gain.setValueAtTime(0.001, audioContext.currentTime);
        oscillator.type = 'sawtooth'; // Onde riche en texture pour imiter le métal qui vibre
        oscillator.frequency.setValueAtTime(180, audioContext.currentTime);
        
        // Le son descend lourdement dans les graves (résonance du Gong du temple)
        if (oscillator.frequency.exponentialRampToValueAtTime) {
            oscillator.frequency.exponentialRampToValueAtTime(50, audioContext.currentTime + 0.8);
        }

        gainNode.gain.setValueAtTime(0.6, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.8);

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.8);
    }
}        
function changeDirection(dx, dy) {
    if (snake && !isPaused && !gameOverFlag) {
        if (dx === -snake.direction.x && dy === -snake.direction.y) return;
        snake.nextDirection = { x: dx, y: dy };
    }
}

document.addEventListener('keydown', e => {
    if (!snake || isPaused || gameOverFlag) return;

    switch(e.key.toLowerCase()) {
        case 'arrowup':
        case 'z': changeDirection(0, -1); break;
        case 'arrowdown':
        case 's': changeDirection(0, 1); break;
        case 'arrowleft':
        case 'q': changeDirection(-1, 0); break;
        case 'arrowright':
        case 'd': changeDirection(1, 0); break;
        case ' ': pauseGame(); break;
    }
});

function initGame() {
    canvas = document.getElementById('game-canvas');
    ctx = canvas.getContext('2d');
    
    gridWidth = canvas.width / gridSize;
    gridHeight = canvas.height / gridSize;

    snake = new Snake(gridSize);
    food = new Food(gridSize);
    food.generate(snake.body, canvas.width, canvas.height);

    document.getElementById('score').textContent = '0';
    
    if (window.Storage && typeof Storage.getHighScore === 'function') {
        document.getElementById('highscore').textContent = Storage.getHighScore();
    } else {
        document.getElementById('highscore').textContent = '0';
    }

    isPaused = false;
    gameOverFlag = false;
    scoreMultiplier = 1;
}

function gameLoop(timestamp) {
    if (!snake || isPaused || gameOverFlag) return;

    if (!lastTime) lastTime = timestamp;
    const delta = timestamp - lastTime;

    if (delta > snake.speed) {
        updateGame();
        lastTime = timestamp;
    }

    requestAnimationFrame(gameLoop);
}

function updateGame() {
    if (!snake || !food) return;
    snake.update();

    const head = snake.body[0];
    if (head.x === food.position.x && head.y === food.position.y) {
        let points = (food.type === 'gold') ? 5 : 1;
        if (food.type === 'gold') {
            playSound('gold');
            scoreMultiplier = 1.5;
            setTimeout(() => scoreMultiplier = 1, 3000);
        } else {
            playSound('eat');
        }

        snake.score += Math.floor(points * scoreMultiplier);
        snake.growing = true;
        document.getElementById('score').textContent = snake.score;
if (snake.score % 5 === 0) {
            snake.speed = Math.max(60, snake.speed - 12);
        }

        food.generate(snake.body, canvas.width, canvas.height);
    } else {
        snake.move();
    }

    if (snake.checkCollision(wallsEnabled, gridWidth, gridHeight)) {
        endGame();
        return;
    }

    draw();
}

function draw() {
    if (!ctx || !canvas) return;
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(0, 255, 204, 0.08)';
    for (let x = 0; x < canvas.width; x += gridSize) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += gridSize) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }

    snake.draw(ctx, gridSize);
    food.draw(ctx, gridSize);
}

function startGame() {
    if (!audioContext) {
        initAudio();
    } else if (audioContext.state === 'suspended') {
        audioContext.resume();
    }

    const nameInput = document.getElementById('player-name');
    currentPlayerName = nameInput && nameInput.value.trim() ? nameInput.value.toUpperCase() : "PLAYER 1";

    const diffElem = document.getElementById('difficulty');
    const wallsElem = document.getElementById('walls');
    
    difficulty = diffElem ? diffElem.value : 'normal';
    wallsEnabled = wallsElem ? wallsElem.checked : true;

    const speeds = { slow: 220, normal: 160, fast: 100 };

    hideAllScreens();
    const gameScreen = document.getElementById('game-screen');
    if (gameScreen) gameScreen.classList.add('active');

    initGame();
    snake.speed = speeds[difficulty] || 160;
    
    beatCount = 0;
    if (musicInterval) clearInterval(musicInterval);
    musicInterval = setInterval(playChineseBackgroundMusic, musicTempo);

    lastTime = 0;
    draw();
    requestAnimationFrame(gameLoop);
}

function endGame() {
    gameOverFlag = true;
    playSound('gameover');
    
    if (musicInterval) {
        clearInterval(musicInterval);
        musicInterval = null;
    }
    
    if (window.Storage && typeof Storage.saveHighScore === 'function') {
        Storage.saveHighScore(currentPlayerName, snake.score);
    }

    hideAllScreens();
    const gameOverScreen = document.getElementById('game-over');
    if (gameOverScreen) {
        gameOverScreen.classList.add('active');
        document.getElementById('final-score').textContent = `${snake.score} (${currentPlayerName})`;
    }
}

function pauseGame() {
    isPaused = !isPaused;
    if (!isPaused) {
        lastTime = 0;
        if (!musicInterval) musicInterval = setInterval(playChineseBackgroundMusic, musicTempo);
        requestAnimationFrame(gameLoop);
    } else {
        if (musicInterval) {
            clearInterval(musicInterval);
            musicInterval = null;
        }
    }
}

function restartGame() {
    hideAllScreens();
    const gameScreen = document.getElementById('game-screen');
    if (gameScreen) gameScreen.classList.add('active');
    initGame();
    
    beatCount = 0;
    if (musicInterval) clearInterval(musicInterval);
    musicInterval = setInterval(playChineseBackgroundMusic, musicTempo);
    
    lastTime = 0;
    draw();
    requestAnimationFrame(gameLoop);
}

function hideAllScreens() {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
}

function backToMenu() {
    if (musicInterval) {
        clearInterval(musicInterval);
        musicInterval = null;
    }
    hideAllScreens();
    const menuScreen = document.getElementById('menu');
    if (menuScreen) menuScreen.classList.add('active');
}

function backToMenuFromGameOver() {
    backToMenu();
}

function showOptions() {
    hideAllScreens();
    const optionsScreen = document.getElementById('options');
    if (optionsScreen) optionsScreen.classList.add('active');
}

function saveOptionsAndBack() {
    backToMenu();
}  
function showHighScores() {
    hideAllScreens();
    const list = document.getElementById('scores-list');
    const scores = (window.Storage && typeof Storage.getHighScores === 'function') ? Storage.getHighScores() : [];
    
    if (list) {
        if (scores.length === 0) {
            list.innerHTML = `<p style="font-size:1.2em; margin:20px; color:#ff00ff;">Aucun score enregistré !</p>`;
        } else {
            let htmlTable = `<table style="width:100%; font-size:1.2em; margin:20px 0; border-collapse: collapse;">`;
            htmlTable += `<tr style="color:#ff00ff; border-bottom: 2px solid #00ffcc;"><th style="padding:10px;">RANG</th><th style="padding:10px;">JOUEUR</th><th style="padding:10px;">SCORE</th></tr>`;
            
            scores.forEach((entry, index) => {
                htmlTable += `<tr style="border-bottom: 1px solid rgba(0,255,204,0.2);">
                    <td style="padding:12px; font-weight:bold;">#${index + 1}</td>
                    <td style="padding:12px; text-transform:uppercase;">${entry.name}</td>
                    <td style="padding:12px; color:#fff; text-shadow:0 0 5px #00ffcc;">${entry.score} pts</td>
                </tr>`;
            });
            
            htmlTable += `</table>`;
            list.innerHTML = htmlTable;
        }
    }
    const highscoresScreen = document.getElementById('highscores');
    if (highscoresScreen) highscoresScreen.classList.add('active');
}

window.startGame = startGame;
window.showOptions = showOptions;
window.showHighScores = showHighScores;
window.saveOptionsAndBack = saveOptionsAndBack;
window.backToMenu = backToMenu;
window.backToMenuFromGameOver = backToMenuFromGameOver;
window.pauseGame = pauseGame;
window.restartGame = restartGame;
window.changeDirection = changeDirection;              