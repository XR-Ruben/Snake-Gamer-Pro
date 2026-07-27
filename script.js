class SnakeGame {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.scoreEl = document.getElementById('score');
    this.highScoreEl = document.getElementById('high-score');
    this.overlay = document.getElementById('overlay');
    this.overlayTitle = document.getElementById('overlay-title');
    this.overlayMessage = document.getElementById('overlay-message');
    this.startBtn = document.getElementById('start-btn');
    this.container = document.querySelector('.container');

    // Settings elements
    this.settingsPanel = document.getElementById('settings-panel');
    this.settingsBtn = document.getElementById('settings-btn');
    this.closeSettingsBtn = document.getElementById('close-settings');
    this.toggleSoundBtn = document.getElementById('toggle-sound');
    this.toggleMusicBtn = document.getElementById('toggle-music');
    this.soundStatus = document.getElementById('sound-status');
    this.musicStatus = document.getElementById('music-status');
    this.settingsScore = document.getElementById('settings-score');
    this.settingsHighScore = document.getElementById('settings-high-score');
    this.exitBtn = document.getElementById('exit-game');

    // Difficulty elements
    this.diffButtons = document.querySelectorAll('.diff-btn');
    this.selectedDifficulty = 180; // Default: Medio (más lento)

    // Audio elements
    this.audio = {
      eat: document.getElementById('audio-eat'),
      gameOver: document.getElementById('audio-game-over'),
      background: document.getElementById('audio-background')
    };
    
    // Audio state
    this.isMuted = false;
    this.isMusicMuted = false;

    this.GRID_SIZE = 25;
    
    this.COLORS = {
      grid: 'rgba(0, 240, 255, 0.03)',
      snakeHead: '#00f0ff',
      snakeBody: '#00c8e0',
      snakeBodyAlt: '#0098b8',
      snakeGlow: 'rgba(0, 240, 255, 0.5)',
      food: '#ff2d6a',
      foodGlow: 'rgba(255, 45, 106, 0.6)',
      eye: '#0a0a0f',
      eyeHighlight: '#ffffff'
    };

    this.highScore = parseInt(localStorage.getItem('snakeHighScore') || '0', 10);
    this.highScoreEl.textContent = this.highScore;

    this.initEventListeners();
    this.setupDifficulty();
    this.setupTouchControls();
    this.resize();
  }

  initEventListeners() {
    this.startBtn.addEventListener('click', () => this.handleStartClick());
    document.addEventListener('keydown', (e) => this.handleKeydown(e));
    window.addEventListener('resize', () => this.resize());
    
    this.settingsBtn.addEventListener('click', () => this.openSettings());
    this.closeSettingsBtn.addEventListener('click', () => this.closeSettings());
    this.toggleSoundBtn.addEventListener('click', () => this.toggleSound());
    this.toggleMusicBtn.addEventListener('click', () => this.toggleMusic());
    this.exitBtn.addEventListener('click', () => this.exitGame());
    
    this.settingsPanel.addEventListener('click', (e) => {
      if (e.target === this.settingsPanel) {
        this.closeSettings();
      }
    });
  }

  setupDifficulty() {
    this.diffButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        this.diffButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.selectedDifficulty = parseInt(btn.dataset.speed);
      });
    });
    
    // Actualizar velocidades más lentas
    this.diffButtons[0].dataset.speed = '250'; // Fácil
    this.diffButtons[1].dataset.speed = '180'; // Medio
    this.diffButtons[2].dataset.speed = '120'; // Difícil
  }

  setupTouchControls() {
    const touchButtons = document.querySelectorAll('.touch-btn[data-dir]');
    touchButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const dir = btn.dataset.dir;
        const directions = {
          up: { x: 0, y: -1 },
          down: { x: 0, y: 1 },
          left: { x: -1, y: 0 },
          right: { x: 1, y: 0 }
        };
        
        if (this.gameState === 'playing' && directions[dir]) {
          const newDir = directions[dir];
          const isOpposite = this.direction.x !== 0 && newDir.x === -this.direction.x;
          const isOppositeY = this.direction.y !== 0 && newDir.y === -this.direction.y;
          
          if (!isOpposite && !isOppositeY) {
            this.nextDirection = newDir;
          }
        }
      });
    });
  }

  resize() {
    const maxW = window.innerWidth;
    const maxH = window.innerHeight;
    
    // Ajustar tamaño según dispositivo
    if (maxW <= 600) {
      this.GRID_SIZE = 20;
    } else {
      this.GRID_SIZE = 25;
    }
    
    // Calcular tiles para que el canvas use más espacio
    const headerHeight = 120;
    const footerHeight = maxW <= 600 ? 180 : 100;
    const padding = 20;
    
    this.tileCountX = Math.floor((maxW - padding * 2) / this.GRID_SIZE);
    this.tileCountY = Math.floor((maxH - headerHeight - footerHeight - padding * 2) / this.GRID_SIZE);

    // Asegurar tamaño mínimo
    this.tileCountX = Math.max(this.tileCountX, 10);
    this.tileCountY = Math.max(this.tileCountY, 10);

    this.canvas.width = this.tileCountX * this.GRID_SIZE;
    this.canvas.height = this.tileCountY * this.GRID_SIZE;

    clearInterval(this.gameLoop);
    this.reset();
    this.initDraw();
    this.showOverlay('🐍 Snake Game', 'Selecciona dificultad y presiona Jugar', 'Jugar');
  }

  reset() {
    this.snake = [];
    this.direction = { x: 1, y: 0 };
    this.nextDirection = { x: 1, y: 0 };
    this.food = { x: 0, y: 0 };
    this.score = 0;
    this.gameLoop = null;
    this.gameState = 'idle';
    this.speed = this.selectedDifficulty;
    this.scoreEl.textContent = '0';
    this.container.classList.remove('game-over-shake');
    this.updateSettingsInfo();
  }

  initDraw() {
    this.initSnake();
    this.spawnFood();
    this.draw();
  }
  
  initSnake() {
    const startX = Math.floor(this.tileCountX / 2);
    const startY = Math.floor(this.tileCountY / 2);
    this.snake = [
      { x: startX, y: startY },
      { x: startX - 1, y: startY },
      { x: startX - 2, y: startY },
    ];
    this.direction = { x: 1, y: 0 };
    this.nextDirection = { x: 1, y: 0 };
  }

  spawnFood() {
    let valid = false;
    while (!valid) {
      this.food.x = Math.floor(Math.random() * this.tileCountX);
      this.food.y = Math.floor(Math.random() * this.tileCountY);
      valid = !this.snake.some(segment => segment.x === this.food.x && segment.y === this.food.y);
    }
  }

  startGame() {
    this.reset();
    this.initSnake();
    this.spawnFood();
    this.gameState = 'playing';
    this.overlay.classList.add('hidden');
    this.playBackgroundMusic();
    this.draw();
    this.gameLoop = setInterval(() => this.update(), this.speed);
  }
  
  update() {
    this.direction = { ...this.nextDirection };
    const head = { x: this.snake[0].x + this.direction.x, y: this.snake[0].y + this.direction.y };

    if (head.x < 0 || head.x >= this.tileCountX || head.y < 0 || head.y >= this.tileCountY) {
      this.gameOver();
      return;
    }

    if (this.snake.some((segment, i) => i > 0 && segment.x === head.x && segment.y === head.y)) {
      this.gameOver();
      return;
    }

    this.snake.unshift(head);

    if (head.x === this.food.x && head.y === this.food.y) {
      this.playSoundEffect(this.audio.eat);
      this.score += 10;
      this.scoreEl.textContent = this.score;
      if (this.score > this.highScore) {
        this.highScore = this.score;
        this.highScoreEl.textContent = this.highScore;
        localStorage.setItem('snakeHighScore', this.highScore);
      }
      if (this.speed > 60) this.speed -= 1.5;
      this.spawnFood();
      this.restartLoop();
    } else {
      this.snake.pop();
    }

    this.draw();
  }

  gameOver() {
    this.playSoundEffect(this.audio.gameOver);
    this.stopBackgroundMusic();
    clearInterval(this.gameLoop);
    this.gameState = 'gameover';
    this.showOverlay('💀 ¡Game Over!', `Tu puntuación final fue: ${this.score}`, 'Reintentar');
    this.container.classList.add('game-over-shake');
  }

  togglePause() {
    if (this.gameState === 'playing') {
      this.stopBackgroundMusic();
      clearInterval(this.gameLoop);
      this.gameState = 'paused';
      this.showOverlay('⏸️ Pausa', 'Presiona ESPACIO o el botón para continuar', 'Continuar');
    } else if (this.gameState === 'paused') {
      this.playBackgroundMusic();
      this.gameState = 'playing';
      this.overlay.classList.add('hidden');
      this.gameLoop = setInterval(() => this.update(), this.speed);
    }
  }

  restartLoop() {
    clearInterval(this.gameLoop);
    this.gameLoop = setInterval(() => this.update(), this.speed);
  }

  handleStartClick() {
    if (this.gameState === 'paused') {
      this.togglePause();
    } else {
      this.startGame();
    }
  }

  handleKeydown(e) {
    const key = e.key.toLowerCase();

    if (key === 'm') {
      this.toggleSound();
      return;
    }

    if (key === 'escape') {
      e.preventDefault();
      if (this.gameState === 'playing' || this.gameState === 'paused') {
        this.openSettings();
      } else if (this.settingsPanel.classList.contains('active')) {
        this.closeSettings();
      }
      return;
    }

    if (key === ' ' || key === 'spacebar') {
      e.preventDefault();
      if (this.settingsPanel.classList.contains('active')) {
        this.closeSettings();
        return;
      }
      if (this.gameState === 'playing' || this.gameState === 'paused') {
        this.togglePause();
      } else if (this.gameState === 'idle' || this.gameState === 'gameover') {
        this.startGame();
      }
      return;
    }

    if (this.gameState !== 'playing') return;

    const directions = {
      arrowup: { x: 0, y: -1 }, arrowdown: { x: 0, y: 1 },
      arrowleft: { x: -1, y: 0 }, arrowright: { x: 1, y: 0 },
      w: { x: 0, y: -1 }, s: { x: 0, y: 1 },
      a: { x: -1, y: 0 }, d: { x: 1, y: 0 },
    };

    const newDir = directions[key];
    const isOpposite = newDir && this.direction.x !== 0 && newDir.x === -this.direction.x;
    const isOppositeY = newDir && this.direction.y !== 0 && newDir.y === -this.direction.y;

    if (newDir && !isOpposite && !isOppositeY) {
      this.nextDirection = newDir;
    }
  }

  showOverlay(title, message, buttonText) {
    this.overlayTitle.textContent = title;
    this.overlayMessage.textContent = message;
    this.startBtn.textContent = buttonText;
    this.overlay.classList.remove('hidden');
  }

  // ===== SETTINGS METHODS =====
  openSettings() {
    this.updateSettingsInfo();
    if (this.gameState === 'playing') {
      this.togglePause();
    }
    this.settingsPanel.classList.add('active');
  }

  closeSettings() {
    this.settingsPanel.classList.remove('active');
  }

  updateSettingsInfo() {
    this.settingsScore.textContent = this.score;
    this.settingsHighScore.textContent = this.highScore;
    this.soundStatus.textContent = this.isMuted ? 'Desactivado' : 'Activado';
    this.musicStatus.textContent = this.isMusicMuted ? 'Desactivada' : 'Activada';
    this.toggleSoundBtn.textContent = this.isMuted ? 'OFF' : 'ON';
    this.toggleSoundBtn.classList.toggle('active', !this.isMuted);
    this.toggleMusicBtn.textContent = this.isMusicMuted ? 'OFF' : 'ON';
    this.toggleMusicBtn.classList.toggle('active', !this.isMusicMuted);
  }

  toggleSound() {
    this.isMuted = !this.isMuted;
    this.updateSettingsInfo();
    
    if (this.isMuted) {
      this.stopBackgroundMusic();
    } else if (this.gameState === 'playing') {
      this.playBackgroundMusic();
    }
  }

  toggleMusic() {
    this.isMusicMuted = !this.isMusicMuted;
    this.updateSettingsInfo();
    
    if (this.isMusicMuted) {
      this.stopBackgroundMusic();
    } else if (this.gameState === 'playing') {
      this.playBackgroundMusic();
    }
  }

  exitGame() {
    this.stopBackgroundMusic();
    clearInterval(this.gameLoop);
    this.gameState = 'idle';
    this.closeSettings();
    this.reset();
    this.initSnake();
    this.spawnFood();
    this.draw();
    this.showOverlay('🐍 Snake Game', 'Selecciona dificultad y presiona Jugar', 'Jugar');
  }

  // ===== AUDIO METHODS =====
  async playSoundEffect(audioElement) {
    if (!audioElement || this.isMuted) {
      return;
    }
    
    try {
      audioElement.currentTime = 0;
      
      if (audioElement.readyState < 2) {
        await new Promise((resolve) => {
          audioElement.addEventListener('canplaythrough', resolve, { once: true });
          audioElement.load();
          setTimeout(resolve, 1000);
        });
      }
      
      const playPromise = audioElement.play();
      if (playPromise !== undefined) {
        await playPromise;
      }
    } catch (err) {
      console.error('Error en efecto de sonido:', err);
    }
  }

  async playBackgroundMusic() {
    if (!this.audio.background || this.isMuted || this.isMusicMuted) {
      return;
    }
    
    try {
      this.audio.background.currentTime = 0;
      
      if (this.audio.background.readyState < 2) {
        await new Promise((resolve) => {
          this.audio.background.addEventListener('canplaythrough', resolve, { once: true });
          this.audio.background.load();
          setTimeout(resolve, 2000);
        });
      }
      
      const playPromise = this.audio.background.play();
      if (playPromise !== undefined) {
        await playPromise;
      }
    } catch (err) {
      console.error('Error en música de fondo:', err);
    }
  }

  stopBackgroundMusic() {
    if (this.audio.background) {
      this.audio.background.pause();
      this.audio.background.currentTime = 0;
    }
  }

  // ===== DRAWING METHODS =====
  draw() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.drawGrid();
    this.drawFood();
    this.drawSnake();
  }

  drawGrid() {
    this.ctx.strokeStyle = this.COLORS.grid;
    this.ctx.lineWidth = 1;
    for (let i = 0; i <= this.tileCountX; i++) {
      this.ctx.beginPath();
      this.ctx.moveTo(i * this.GRID_SIZE, 0);
      this.ctx.lineTo(i * this.GRID_SIZE, this.canvas.height);
      this.ctx.stroke();
    }
    for (let i = 0; i <= this.tileCountY; i++) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, i * this.GRID_SIZE);
      this.ctx.lineTo(this.canvas.width, i * this.GRID_SIZE);
      this.ctx.stroke();
    }
  }
  
  drawSnake() {
    const len = this.snake.length;
    this.snake.forEach((segment, index) => {
      const x = segment.x * this.GRID_SIZE;
      const y = segment.y * this.GRID_SIZE;
      
      const progress = index / len;
      const alpha = 1 - progress * 0.5;
      let color;
      
      if (index === 0) {
        color = this.COLORS.snakeHead;
      } else if (progress < 0.3) {
        color = this.COLORS.snakeBody;
      } else {
        color = this.COLORS.snakeBodyAlt;
      }
      
      this.ctx.shadowColor = this.COLORS.snakeGlow;
      this.ctx.shadowBlur = index === 0 ? 20 : 10;
      
      this.drawFuturisticSegment(x + 1, y + 1, this.GRID_SIZE - 2, color, alpha);
      
      this.ctx.shadowBlur = 0;

      if (index === 0) {
        this.drawEyes(x, y);
      }
    });
  }

  drawFuturisticSegment(x, y, size, color, alpha) {
    const padding = 2;
    const innerSize = size - padding * 2;
    const radius = 6;
    
    const gradient = this.ctx.createLinearGradient(x, y, x + size, y + size);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, this.adjustColor(color, -30));
    
    this.ctx.fillStyle = gradient;
    this.ctx.globalAlpha = alpha;
    
    this.ctx.beginPath();
    this.ctx.moveTo(x + radius + padding, y + padding);
    this.ctx.lineTo(x + innerSize - radius + padding, y + padding);
    this.ctx.quadraticCurveTo(x + innerSize + padding, y + padding, x + innerSize + padding, y + radius + padding);
    this.ctx.lineTo(x + innerSize + padding, y + innerSize - radius + padding);
    this.ctx.quadraticCurveTo(x + innerSize + padding, y + innerSize + padding, x + innerSize - radius + padding, y + innerSize + padding);
    this.ctx.lineTo(x + radius + padding, y + innerSize + padding);
    this.ctx.quadraticCurveTo(x + padding, y + innerSize + padding, x + padding, y + innerSize - radius + padding);
    this.ctx.lineTo(x + padding, y + radius + padding);
    this.ctx.quadraticCurveTo(x + padding, y + padding, x + radius + padding, y + padding);
    this.ctx.closePath();
    this.ctx.fill();
    
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    this.ctx.lineWidth = 1;
    this.ctx.stroke();
    
    this.ctx.globalAlpha = 1;
  }

  drawEyes(x, y) {
    const eyeSize = this.GRID_SIZE / 5;
    const pupilSize = eyeSize / 2;
    const eyeOffset = this.GRID_SIZE / 3.5;
    
    let eye1X, eye1Y, eye2X, eye2Y;
    
    if (this.direction.x === 1) {
      eye1X = eye2X = x + this.GRID_SIZE - eyeOffset;
      eye1Y = y + eyeOffset;
      eye2Y = y + this.GRID_SIZE - eyeOffset;
    } else if (this.direction.x === -1) {
      eye1X = eye2X = x + eyeOffset;
      eye1Y = y + eyeOffset;
      eye2Y = y + this.GRID_SIZE - eyeOffset;
    } else if (this.direction.y === 1) {
      eye1X = x + eyeOffset;
      eye1Y = eye2Y = y + this.GRID_SIZE - eyeOffset;
      eye2X = x + this.GRID_SIZE - eyeOffset;
    } else {
      eye1X = x + eyeOffset;
      eye1Y = eye2Y = y + eyeOffset;
      eye2X = x + this.GRID_SIZE - eyeOffset;
    }

    [
      { x: eye1X, y: eye1Y },
      { x: eye2X, y: eye2Y }
    ].forEach(eye => {
      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      this.ctx.shadowColor = 'rgba(0, 240, 255, 0.8)';
      this.ctx.shadowBlur = 8;
      this.ctx.beginPath();
      this.ctx.arc(eye.x, eye.y, eyeSize, 0, Math.PI * 2);
      this.ctx.fill();
      
      this.ctx.fillStyle = this.COLORS.eye;
      this.ctx.shadowBlur = 0;
      this.ctx.beginPath();
      this.ctx.arc(eye.x, eye.y, pupilSize, 0, Math.PI * 2);
      this.ctx.fill();
      
      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.arc(eye.x - pupilSize/3, eye.y - pupilSize/3, pupilSize/4, 0, Math.PI * 2);
      this.ctx.fill();
    });
  }

  drawFood() {
    const centerX = this.food.x * this.GRID_SIZE + this.GRID_SIZE / 2;
    const centerY = this.food.y * this.GRID_SIZE + this.GRID_SIZE / 2;
    const radius = this.GRID_SIZE / 2 - 4;
    
    const pulse = Math.sin(Date.now() / 200) * 2;
    
    this.ctx.shadowColor = this.COLORS.foodGlow;
    this.ctx.shadowBlur = 20 + pulse;
    
    const gradient = this.ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
    gradient.addColorStop(0, '#ff6b9d');
    gradient.addColorStop(0.5, this.COLORS.food);
    gradient.addColorStop(1, '#cc1a4d');
    
    this.ctx.fillStyle = gradient;
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, radius + pulse * 0.5, 0, Math.PI * 2);
    this.ctx.fill();
    
    this.ctx.shadowBlur = 0;
    
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    this.ctx.beginPath();
    this.ctx.arc(centerX - radius/3, centerY - radius/3, radius/4, 0, Math.PI * 2);
    this.ctx.fill();
  }

  drawRoundedRect(x, y, size, radius, color) {
    const r = Math.min(radius, size / 2);
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.moveTo(x + r, y);
    this.ctx.lineTo(x + size - r, y);
    this.ctx.quadraticCurveTo(x + size, y, x + size, y + r);
    this.ctx.lineTo(x + size, y + size - r);
    this.ctx.quadraticCurveTo(x + size, y + size, x + size - r, y + size);
    this.ctx.lineTo(x + r, y + size);
    this.ctx.quadraticCurveTo(x, y + size, x, y + size - r);
    this.ctx.lineTo(x, y + r);
    this.ctx.quadraticCurveTo(x, y, x + r, y);
    this.ctx.closePath();
    this.ctx.fill();
  }

  adjustColor(color, amount) {
    return color;
  }
}

console.log('🎮 Snake Game JS cargado');
console.log('📱 Ahora con soporte móvil y controles táctiles');
console.log('🎵 Asegúrate de tener los archivos: eat.mp3, over-game.mp3, background.mp3');

window.addEventListener('DOMContentLoaded', () => {
  new SnakeGame('game-canvas');
});