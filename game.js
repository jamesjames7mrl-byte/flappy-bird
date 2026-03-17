const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const finalScoreEl = document.getElementById('finalScore');
const bestScoreEl = document.getElementById('bestScore');

const W = canvas.width;
const H = canvas.height;

// Game state
let gameState = 'start'; // start, playing, gameover
let score = 0;
let bestScore = parseInt(localStorage.getItem('flappyDogBest') || '0');
let frameCount = 0;

// Dog
const dog = {
    x: 80,
    y: H / 2,
    w: 40,
    h: 32,
    vy: 0,
    gravity: 0.45,
    jumpForce: -7.5,
    rotation: 0,
    flapFrame: 0,
    tailWag: 0,
};

// Pipes (fire hydrants / fences)
let pipes = [];
const pipeWidth = 60;
const pipeGap = 150;
const pipeSpeed = 2.5;
const pipeSpawnInterval = 90; // frames
let pipeTimer = 0;

// Particles (for trail)
let particles = [];

// Ground
const groundHeight = 80;
const groundY = H - groundHeight;
let groundOffset = 0;

// Colors
const SKY_TOP = '#87CEEB';
const SKY_BOTTOM = '#E0F0FF';
const GROUND_COLOR = '#7EC850';
const GROUND_DARK = '#5DA638';
const DIRT_COLOR = '#C4A265';

// ---- Drawing Functions ----

function drawBackground() {
    // Sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, SKY_TOP);
    grad.addColorStop(1, SKY_BOTTOM);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, groundY);

    // Clouds
    drawClouds();
}

let clouds = [];
for (let i = 0; i < 5; i++) {
    clouds.push({
        x: Math.random() * W,
        y: 30 + Math.random() * 120,
        size: 30 + Math.random() * 40,
        speed: 0.3 + Math.random() * 0.3,
    });
}

function drawClouds() {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (const c of clouds) {
        drawCloud(c.x, c.y, c.size);
    }
}

function drawCloud(x, y, size) {
    ctx.beginPath();
    ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
    ctx.arc(x + size * 0.4, y - size * 0.2, size * 0.4, 0, Math.PI * 2);
    ctx.arc(x + size * 0.7, y, size * 0.35, 0, Math.PI * 2);
    ctx.arc(x + size * 0.35, y + size * 0.15, size * 0.3, 0, Math.PI * 2);
    ctx.fill();
}

function drawGround() {
    // Dirt layer
    ctx.fillStyle = DIRT_COLOR;
    ctx.fillRect(0, groundY, W, groundHeight);

    // Grass
    ctx.fillStyle = GROUND_COLOR;
    ctx.fillRect(0, groundY, W, 20);

    // Grass detail lines
    ctx.fillStyle = GROUND_DARK;
    for (let i = 0; i < W + 20; i += 20) {
        const gx = ((i - groundOffset % 20) + W + 20) % (W + 20) - 10;
        ctx.fillRect(gx, groundY, 2, 20);
    }
}

function drawDog(x, y, rotation, flapFrame) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);

    // Tail (wagging)
    const tailAngle = Math.sin(dog.tailWag) * 0.4;
    ctx.save();
    ctx.translate(-18, -4);
    ctx.rotate(tailAngle - 0.3);
    ctx.fillStyle = '#D4943A';
    ctx.beginPath();
    ctx.ellipse(0, 0, 4, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Body
    ctx.fillStyle = '#E8A84C';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Belly
    ctx.fillStyle = '#F5D6A0';
    ctx.beginPath();
    ctx.ellipse(2, 4, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs (running animation)
    const legAnim = Math.sin(flapFrame * 0.3) * 4;
    ctx.fillStyle = '#D4943A';
    // Front legs
    ctx.fillRect(8, 10 + legAnim, 5, 8);
    ctx.fillRect(14, 10 - legAnim, 5, 8);
    // Back legs
    ctx.fillRect(-12, 10 - legAnim, 5, 8);
    ctx.fillRect(-6, 10 + legAnim, 5, 8);

    // Head
    ctx.fillStyle = '#E8A84C';
    ctx.beginPath();
    ctx.arc(18, -6, 12, 0, Math.PI * 2);
    ctx.fill();

    // Ear (floppy)
    ctx.fillStyle = '#D4943A';
    ctx.beginPath();
    ctx.ellipse(12, -14, 5, 9, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Snout
    ctx.fillStyle = '#F5D6A0';
    ctx.beginPath();
    ctx.ellipse(26, -3, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Nose
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.ellipse(31, -4, 3, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(22, -9, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Eye highlight
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(22.8, -10, 1, 0, Math.PI * 2);
    ctx.fill();

    // Tongue (when jumping up)
    if (dog.vy < -2) {
        ctx.fillStyle = '#FF6B8A';
        ctx.beginPath();
        ctx.ellipse(28, 2, 3, 5, 0.2, 0, Math.PI * 2);
        ctx.fill();
    }

    // Cape / bandana
    ctx.fillStyle = '#E74C3C';
    ctx.beginPath();
    ctx.moveTo(6, -12);
    ctx.lineTo(-8, -6);
    ctx.lineTo(-14, -14);
    ctx.lineTo(-6, -8);
    ctx.lineTo(6, -14);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

function drawPipe(pipe) {
    const x = pipe.x;
    const topH = pipe.topH;
    const bottomY = topH + pipeGap;

    // Draw as fence posts / bones
    // Top pipe
    drawFencePost(x, 0, pipeWidth, topH, false);
    // Bottom pipe
    drawFencePost(x, bottomY, pipeWidth, H - bottomY - groundHeight, true);
}

function drawFencePost(x, y, w, h, fromTop) {
    if (h <= 0) return;

    // Main post
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#8B6914');
    grad.addColorStop(0.3, '#C49A2A');
    grad.addColorStop(0.7, '#C49A2A');
    grad.addColorStop(1, '#8B6914');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Bone cap
    ctx.fillStyle = '#F5F5DC';
    const capH = 16;
    const capY = fromTop ? y : y + h - capH;
    const capExtra = 8;

    // Bone shape cap
    ctx.fillRect(x - capExtra / 2, capY, w + capExtra, capH);

    // Bone ends (circles)
    ctx.beginPath();
    ctx.arc(x - capExtra / 2 + 4, capY + 3, 5, 0, Math.PI * 2);
    ctx.arc(x - capExtra / 2 + 4, capY + capH - 3, 5, 0, Math.PI * 2);
    ctx.arc(x + w + capExtra / 2 - 4, capY + 3, 5, 0, Math.PI * 2);
    ctx.arc(x + w + capExtra / 2 - 4, capY + capH - 3, 5, 0, Math.PI * 2);
    ctx.fill();

    // Wood grain lines
    ctx.strokeStyle = 'rgba(100, 60, 0, 0.2)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
        const lx = x + 10 + i * 18;
        ctx.beginPath();
        ctx.moveTo(lx, y);
        ctx.lineTo(lx, y + h);
        ctx.stroke();
    }
}

function drawScore() {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 4;
    ctx.font = 'bold 48px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText(score, W / 2, 60);
    ctx.fillText(score, W / 2, 60);
}

function drawParticles() {
    for (const p of particles) {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

// ---- Game Logic ----

function spawnPipe() {
    const minTop = 60;
    const maxTop = groundY - pipeGap - 60;
    const topH = minTop + Math.random() * (maxTop - minTop);
    pipes.push({ x: W + 10, topH, scored: false });
}

function spawnParticle() {
    particles.push({
        x: dog.x - 15,
        y: dog.y + Math.random() * 10 - 5,
        vx: -1 - Math.random(),
        vy: Math.random() * 2 - 1,
        size: 2 + Math.random() * 2,
        life: 1,
        color: Math.random() > 0.5 ? '#FFD700' : '#FFA500',
    });
}

function jump() {
    dog.vy = dog.jumpForce;
    dog.flapFrame += 10;
    // Spawn jump particles
    for (let i = 0; i < 5; i++) {
        spawnParticle();
    }
}

function resetGame() {
    dog.y = H / 2;
    dog.vy = 0;
    dog.rotation = 0;
    dog.flapFrame = 0;
    pipes = [];
    particles = [];
    score = 0;
    pipeTimer = 0;
    frameCount = 0;
}

function checkCollision() {
    // Ground / ceiling
    if (dog.y + dog.h / 2 >= groundY || dog.y - dog.h / 2 <= 0) {
        return true;
    }

    // Pipes
    const dogLeft = dog.x - 16;
    const dogRight = dog.x + 20;
    const dogTop = dog.y - 12;
    const dogBottom = dog.y + 12;

    for (const pipe of pipes) {
        const pipeLeft = pipe.x;
        const pipeRight = pipe.x + pipeWidth;
        const gapTop = pipe.topH;
        const gapBottom = pipe.topH + pipeGap;

        if (dogRight > pipeLeft && dogLeft < pipeRight) {
            if (dogTop < gapTop || dogBottom > gapBottom) {
                return true;
            }
        }
    }
    return false;
}

function update() {
    frameCount++;

    if (gameState !== 'playing') return;

    // Dog physics
    dog.vy += dog.gravity;
    dog.y += dog.vy;
    dog.tailWag += 0.2;
    dog.flapFrame++;

    // Rotation based on velocity
    const targetRot = Math.min(Math.max(dog.vy * 0.06, -0.5), Math.PI / 2.5);
    dog.rotation += (targetRot - dog.rotation) * 0.1;

    // Pipes
    pipeTimer++;
    if (pipeTimer >= pipeSpawnInterval) {
        spawnPipe();
        pipeTimer = 0;
    }

    for (let i = pipes.length - 1; i >= 0; i--) {
        pipes[i].x -= pipeSpeed;

        // Score
        if (!pipes[i].scored && pipes[i].x + pipeWidth < dog.x) {
            pipes[i].scored = true;
            score++;
        }

        // Remove offscreen
        if (pipes[i].x + pipeWidth < -10) {
            pipes.splice(i, 1);
        }
    }

    // Ground scroll
    groundOffset += pipeSpeed;

    // Clouds
    for (const c of clouds) {
        c.x -= c.speed;
        if (c.x + c.size < 0) {
            c.x = W + c.size;
            c.y = 30 + Math.random() * 120;
        }
    }

    // Particles
    if (frameCount % 3 === 0) spawnParticle();
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.02;
        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }

    // Collision
    if (checkCollision()) {
        gameState = 'gameover';
        if (score > bestScore) {
            bestScore = score;
            localStorage.setItem('flappyDogBest', bestScore.toString());
        }
        finalScoreEl.textContent = score;
        bestScoreEl.textContent = 'Best: ' + bestScore;
        gameOverScreen.style.display = 'flex';
    }
}

function draw() {
    ctx.clearRect(0, 0, W, H);
    drawBackground();
    drawParticles();

    for (const pipe of pipes) {
        drawPipe(pipe);
    }

    drawGround();
    drawDog(dog.x, dog.y, dog.rotation, dog.flapFrame);

    if (gameState === 'playing') {
        drawScore();
    }
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// ---- Input ----

function handleInput() {
    if (gameState === 'start') {
        gameState = 'playing';
        startScreen.style.display = 'none';
        resetGame();
        jump();
    } else if (gameState === 'playing') {
        jump();
    } else if (gameState === 'gameover') {
        gameOverScreen.style.display = 'none';
        gameState = 'playing';
        resetGame();
        jump();
    }
}

document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        handleInput();
    }
});

canvas.addEventListener('click', handleInput);
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    handleInput();
});

// Start the game loop
gameLoop();
