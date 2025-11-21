// Multiplayer Client Logic for El Mentiroso

class MultiplayerClient {
    constructor() {
        this.socket = null;
        this.roomId = null;
        this.playerName = null;
        this.isHost = false;
        this.players = [];
        this.gameState = null;
        this.myPlayerId = null;

        this.setupUI();
    }

    setupUI() {
        // Mode selection
        document.getElementById('singleplayer-btn')?.addEventListener('click', () => {
            this.showScreen('singleplayer-screen');
        });

        document.getElementById('multiplayer-btn')?.addEventListener('click', () => {
            this.showScreen('lobby-screen');
        });

        // Back buttons
        document.getElementById('back-from-single-btn')?.addEventListener('click', () => {
            this.showScreen('mode-screen');
        });

        document.getElementById('back-from-lobby-btn')?.addEventListener('click', () => {
            this.disconnect();
            this.showScreen('mode-screen');
        });

        // Lobby actions
        document.getElementById('host-btn')?.addEventListener('click', () => this.hostGame());
        document.getElementById('join-btn')?.addEventListener('click', () => this.joinGame());
        document.getElementById('leave-room-btn')?.addEventListener('click', () => this.leaveRoom());
        document.getElementById('start-multiplayer-btn')?.addEventListener('click', () => this.startMultiplayerGame());
    }

    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(s => {
            s.classList.remove('active');
            s.classList.add('hidden');
        });
        const screen = document.getElementById(screenId);
        if (screen) {
            screen.classList.remove('hidden');
            screen.classList.add('active');
        }
    }

    connect() {
        if (this.socket) return;

        // Socket.io client is loaded from /socket.io/socket.io.js
        if (typeof io === 'undefined') {
            alert('Error: Socket.IO no está disponible. ¿Está el servidor corriendo?');
            return false;
        }

        this.socket = io();

        this.socket.on('connect', () => {
            console.log('Conectado al servidor');
        });

        this.socket.on('disconnect', () => {
            console.log('Desconectado del servidor');
            alert('Conexión perdida con el servidor');
            this.showScreen('mode-screen');
        });

        this.socket.on('error', (message) => {
            alert('Error: ' + message);
        });

        this.socket.on('room_created', ({ roomId, players }) => {
            this.roomId = roomId;
            this.isHost = true;
            this.players = players;
            this.myPlayerId = this.socket.id;
            this.showWaitingRoom();
        });

        this.socket.on('player_joined', ({ players }) => {
            this.players = players;
            this.updatePlayerList();
        });

        this.socket.on('player_left', ({ players }) => {
            this.players = players;
            this.updatePlayerList();
            // If we became host
            const me = players.find(p => p.id === this.socket.id);
            if (me && me.isHost) {
                this.isHost = true;
                document.getElementById('start-multiplayer-btn').classList.remove('hidden');
            }
        });

        this.socket.on('game_started', (gameState) => {
            this.gameState = gameState;
            this.myPlayerId = this.socket.id;
            this.startMultiplayerGameView();
        });

        this.socket.on('game_update', (gameState) => {
            this.gameState = gameState;
            this.updateGameView();
        });

        this.socket.on('challenge_result', (result) => {
            this.handleChallengeResult(result);
        });

        return true;
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
        this.roomId = null;
        this.players = [];
        this.isHost = false;
        document.getElementById('lobby-options').classList.remove('hidden');
        document.getElementById('waiting-room').classList.add('hidden');
    }

    hostGame() {
        const nameInput = document.getElementById('player-name');
        this.playerName = nameInput.value.trim() || 'Jugador';

        if (!this.connect()) return;

        this.socket.emit('create_room', this.playerName);
    }

    joinGame() {
        const nameInput = document.getElementById('player-name');
        const roomInput = document.getElementById('room-code');

        this.playerName = nameInput.value.trim() || 'Jugador';
        const roomId = roomInput.value.trim().toUpperCase();

        if (!roomId) {
            alert('Ingresa un código de sala');
            return;
        }

        if (!this.connect()) return;

        this.socket.emit('join_room', { roomId, playerName: this.playerName });
        this.roomId = roomId;
        this.showWaitingRoom();
    }

    leaveRoom() {
        this.disconnect();
        document.getElementById('lobby-options').classList.remove('hidden');
        document.getElementById('waiting-room').classList.add('hidden');
    }

    showWaitingRoom() {
        document.getElementById('lobby-options').classList.add('hidden');
        document.getElementById('waiting-room').classList.remove('hidden');
        document.getElementById('current-room-id').textContent = this.roomId;

        if (this.isHost) {
            document.getElementById('start-multiplayer-btn').classList.remove('hidden');
        }

        this.updatePlayerList();
    }

    updatePlayerList() {
        const list = document.getElementById('player-list');
        list.innerHTML = '';

        this.players.forEach(player => {
            const div = document.createElement('div');
            div.className = 'player-item';
            if (player.isHost) div.classList.add('host');

            div.innerHTML = `
                <span>${player.name}</span>
                ${player.isHost ? '<span class="player-badge">Anfitrión</span>' : ''}
            `;
            list.appendChild(div);
        });

        const count = this.players.length;
        document.getElementById('player-count-info').textContent =
            `${count} jugador${count !== 1 ? 'es' : ''} conectado${count !== 1 ? 's' : ''}`;
    }

    startMultiplayerGame() {
        if (!this.isHost) return;
        this.socket.emit('start_game');
    }

    startMultiplayerGameView() {
        this.showScreen('game-screen');
        this.updateGameView();
    }

    updateGameView() {
        if (!this.gameState) return;

        const myPlayerIndex = this.gameState.players.findIndex(p => p.id === this.myPlayerId);
        if (myPlayerIndex === -1) return;

        const myPlayer = this.gameState.players[myPlayerIndex];
        const opponents = this.gameState.players.filter(p => p.id !== this.myPlayerId);

        // Update opponents
        const oppContainer = document.getElementById('opponents-container');
        oppContainer.innerHTML = '';

        const numOpponents = opponents.length;
        const startAngle = 190;
        const endAngle = 350;
        const angleStep = (endAngle - startAngle) / (numOpponents + 1);
        const radiusX = 40;
        const radiusY = 35;

        opponents.forEach((p, i) => {
            const angleDeg = startAngle + (angleStep * (i + 1));
            const angleRad = angleDeg * (Math.PI / 180);
            const left = 50 + radiusX * Math.cos(angleRad);
            const top = 50 + radiusY * Math.sin(angleRad);

            const oppDiv = document.createElement('div');
            oppDiv.className = 'opponent';
            oppDiv.id = `player-${p.id}`;
            oppDiv.style.left = `${left}%`;
            oppDiv.style.top = `${top}%`;

            const rotation = angleDeg - 270;
            oppDiv.style.transform = `translate(-50%, -50%) rotate(${rotation}deg)`;

            const handHtml = Array(p.handSize).fill(0).map((_, idx) => {
                const totalCards = p.handSize;
                const maxSpread = 30;
                const spreadAngle = Math.min(totalCards * 5, maxSpread);
                const startRot = -(spreadAngle / 2);
                const step = spreadAngle / (totalCards - 1 || 1);
                const rot = startRot + (idx * step);
                const transY = Math.abs(rot) * 0.3;
                return `<div class="card-back-3d" style="transform: rotate(${rot}deg) translateY(${transY}px) translateZ(${idx}px)"></div>`;
            }).join('');

            const isCurrentPlayer = this.gameState.currentPlayerIndex === this.gameState.players.indexOf(p);
            oppDiv.innerHTML = `
                <div class="opponent-avatar" style="border-color: #d63031; ${isCurrentPlayer ? 'box-shadow: 0 0 15px #d63031' : ''}">
                    ${p.name}
                </div>
                <div class="opponent-hand">${handHtml}</div>
            `;
            oppContainer.appendChild(oppDiv);
        });

        // Update center pile
        const deckPile = document.getElementById('deck-pile');
        deckPile.innerHTML = '';
        this.gameState.centerPile.forEach((item, idx) => {
            const cardDiv = document.createElement('div');
            cardDiv.className = 'played-card';
            cardDiv.style.backgroundImage = `url('imagenes/Trasera.jpg')`;
            cardDiv.style.transform = `rotate(${item.rotation}deg) translate(${item.offsetX}px, ${item.offsetY}px)`;
            cardDiv.style.zIndex = idx;
            deckPile.appendChild(cardDiv);
        });

        // Update player hand
        const playerHand = document.getElementById('player-hand');
        playerHand.innerHTML = '';
        const totalCards = myPlayer.hand.length;
        const spacing = 80;
        const startX = -((totalCards - 1) * spacing) / 2;

        myPlayer.hand.forEach((card, idx) => {
            const cDiv = document.createElement('div');
            cDiv.className = 'card';
            cDiv.style.backgroundImage = `url('${card.imagePath}')`;
            cDiv.dataset.index = idx;

            const transX = startX + (idx * spacing);
            const baseTransform = `translateX(${transX}px)`;
            cDiv.style.transform = baseTransform;
            cDiv.dataset.baseTransform = baseTransform;

            cDiv.onclick = () => this.toggleCardSelection(cDiv);
            cDiv.onmouseenter = () => {
                if (!cDiv.classList.contains('selected')) {
                    cDiv.style.transform = `translateX(${transX}px) translateY(-30px) scale(1.1)`;
                    cDiv.style.zIndex = 1000;
                }
            };
            cDiv.onmouseleave = () => {
                if (!cDiv.classList.contains('selected')) {
                    cDiv.style.transform = baseTransform;
                    cDiv.style.zIndex = idx;
                }
            };

            playerHand.appendChild(cDiv);
        });

        // Update info
        const currentPlayerObj = this.gameState.players[this.gameState.currentPlayerIndex];
        document.getElementById('turn-indicator').innerText = `Turno de: ${currentPlayerObj.name}`;

        const RANK_DISPLAY = { 'as': 'As', '2': '2', '3': '3', '4': '4', '6': '6', '7': '7', 'sota': 'Sota', 'rey': 'Rey' };
        const rankName = this.gameState.currentClaim ? RANK_DISPLAY[this.gameState.currentClaim] : 'Nada';
        document.getElementById('current-claim').innerText = `Jugando a: ${rankName} (${this.gameState.centerPile.length} cartas)`;

        // Update controls
        this.updateControls();

        // Check for game over
        if (this.gameState.gameOver) {
            document.getElementById('winner-message').textContent = `¡${this.gameState.winner.name} ha ganado!`;
            this.showScreen('game-over-screen');
        }
    }

    toggleCardSelection(cardDiv) {
        const isMyTurn = this.gameState.currentPlayerIndex === this.gameState.players.findIndex(p => p.id === this.myPlayerId);
        if (!isMyTurn) return;

        cardDiv.classList.toggle('selected');

        if (cardDiv.classList.contains('selected')) {
            const base = cardDiv.dataset.baseTransform;
            cardDiv.style.transform = `${base} translateY(-50px) scale(1.1)`;
            cardDiv.style.zIndex = 1000;
            cardDiv.style.borderColor = 'var(--accent-color)';
        } else {
            cardDiv.style.transform = cardDiv.dataset.baseTransform;
            cardDiv.style.zIndex = cardDiv.dataset.index;
            cardDiv.style.borderColor = 'transparent';
        }
        this.updateControls();
    }

    updateControls() {
        const selected = document.querySelectorAll('.card.selected');
        const myPlayerIndex = this.gameState.players.findIndex(p => p.id === this.myPlayerId);
        const isMyTurn = this.gameState.currentPlayerIndex === myPlayerIndex;

        const playBtn = document.getElementById('play-btn');
        const challengeBtn = document.getElementById('challenge-btn');
        const claimSelect = document.getElementById('claim-rank');

        playBtn.disabled = !isMyTurn || selected.length === 0;

        const canChallenge = isMyTurn && this.gameState.currentClaim !== null &&
            this.gameState.lastPlayerId !== this.myPlayerId;
        challengeBtn.disabled = !canChallenge;

        if (this.gameState.currentClaim) {
            claimSelect.value = this.gameState.currentClaim;
            claimSelect.disabled = true;
        } else {
            claimSelect.disabled = !isMyTurn;
        }

        // Update button handlers
        playBtn.onclick = () => this.handleMultiplayerPlay();
        challengeBtn.onclick = () => this.handleMultiplayerChallenge();
    }

    handleMultiplayerPlay() {
        const selectedDivs = document.querySelectorAll('.card.selected');
        const cardIndices = Array.from(selectedDivs).map(div => parseInt(div.dataset.index));
        const claim = document.getElementById('claim-rank').value;

        if (cardIndices.length === 0) return;

        this.socket.emit('play_cards', { cardIndices, claim });

        // Deselect cards
        selectedDivs.forEach(div => div.classList.remove('selected'));
    }

    handleMultiplayerChallenge() {
        this.socket.emit('challenge');
    }

    handleChallengeResult(result) {
        const RANK_DISPLAY = { 'as': 'As', '2': '2', '3': '3', '4': '4', '6': '6', '7': '7', 'sota': 'Sota', 'rey': 'Rey' };
        const cardsText = result.cards.map(c => RANK_DISPLAY[c.rank]).join(', ');
        const verdict = result.wasTruth ? 'VERDAD' : 'MENTIRA';

        alert(`Cartas reveladas: ${cardsText}\n${verdict}\n${result.loser} se lleva el mazo.`);
    }
}

// Initialize multiplayer client when page loads
let multiplayerClient;
window.addEventListener('DOMContentLoaded', () => {
    multiplayerClient = new MultiplayerClient();
});
