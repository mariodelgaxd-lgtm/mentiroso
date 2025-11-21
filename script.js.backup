/**
 * Mentiroso Card Game Logic
 */

// --- Constants & Config ---
const SUITS = ['bastos', 'copas', 'espadas', 'oros'];
const RANKS = ['as', '2', '3', '4', '6', '7', 'sota', 'rey'];
const RANK_DISPLAY = {
    'as': 'As', '2': '2', '3': '3', '4': '4', '6': '6', '7': '7', 'sota': 'Sota', 'rey': 'Rey'
};
const PLAYER_COLORS = [
    '#0984e3', // Blue (Human)
    '#d63031', // Red
    '#fdcb6e', // Yellow
    '#00b894', // Green
    '#6c5ce7', // Purple
    '#e17055'  // Orange
];

// --- Classes ---

class Card {
    constructor(suit, rank) {
        this.suit = suit;
        this.rank = rank;
        this.imagePath = `imagenes/${rank} de ${suit}.jpg`;
        this.backPath = 'imagenes/Trasera.jpg';
    }
}

class Deck {
    constructor() {
        this.cards = [];
        this.initialize();
    }

    initialize() {
        this.cards = [];
        for (let suit of SUITS) {
            for (let rank of RANKS) {
                this.cards.push(new Card(suit, rank));
            }
        }
    }

    shuffle() {
        for (let i = this.cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
        }
    }

    deal(numPlayers) {
        const hands = Array(numPlayers).fill().map(() => []);
        let playerIndex = 0;
        while (this.cards.length > 0) {
            hands[playerIndex].push(this.cards.pop());
            playerIndex = (playerIndex + 1) % numPlayers;
        }
        return hands;
    }
}

class Player {
    constructor(id, name, isHuman = false, color) {
        this.id = id;
        this.name = name;
        this.isHuman = isHuman;
        this.color = color;
        this.hand = [];
    }

    addCards(cards) {
        this.hand.push(...cards);
        this.sortHand();
    }

    removeCards(cardsToRemove) {
        this.hand = this.hand.filter(c => !cardsToRemove.includes(c));
    }

    sortHand() {
        this.hand.sort((a, b) => RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank));
    }
}

class AIPlayer extends Player {
    constructor(id, name, difficulty, color) {
        super(id, name, false, color);
        this.difficulty = difficulty;
    }

    decideMove(gameState) {
        const currentClaim = gameState.currentClaim;

        // 1. Decision: Challenge?
        if (currentClaim && gameState.lastPlayerId !== this.id) {
            if (this.shouldChallenge(gameState)) {
                return { action: 'challenge' };
            }
        }

        // 2. Decision: Play
        let targetRank = currentClaim ? currentClaim : this.chooseOpeningRank();
        const matchingCards = this.hand.filter(c => c.rank === targetRank);

        let cardsToPlay = [];
        let isLie = false;

        if (matchingCards.length > 0) {
            if (Math.random() > 0.8 && this.hand.length > 3) {
                cardsToPlay = this.selectCardsToPlay(matchingCards);
            } else {
                cardsToPlay = this.selectCardsToPlay(matchingCards);
            }
        } else {
            isLie = true;
            cardsToPlay = this.selectCardsToPlay(this.hand, true);
        }

        return {
            action: 'play',
            cards: cardsToPlay,
            claim: targetRank
        };
    }

    shouldChallenge(gameState) {
        const currentClaim = gameState.currentClaim;
        const lastPlaySize = gameState.lastPlaySize;

        // Aggressive AI: More likely to challenge if it suspects a lie
        // Even on Easy, we want some action.

        const myCount = this.hand.filter(c => c.rank === currentClaim).length;
        const totalInDeck = 4;

        // Impossible claim check (Always challenge)
        if (myCount + lastPlaySize > totalInDeck) return true;

        // Probability check
        let challengeProb = 0;

        if (this.difficulty === 'easy') {
            challengeProb = 0.15;
        } else if (this.difficulty === 'medium') {
            challengeProb = 0.3;
            if (gameState.centerPile.length > 8) challengeProb += 0.2;
        } else { // Hard
            challengeProb = 0.4;
            if (gameState.centerPile.length > 5) challengeProb += 0.3;
        }

        // Increase probability if last player played many cards (suspicious)
        if (lastPlaySize === 3) challengeProb += 0.2;

        return Math.random() < challengeProb;
    }

    chooseOpeningRank() {
        if (this.hand.length === 0) return 'as';
        const randomCard = this.hand[Math.floor(Math.random() * this.hand.length)];
        return randomCard.rank;
    }

    selectCardsToPlay(availableCards, isLie = false) {
        let count = 1;
        if (availableCards.length >= 3) count = 3;
        else if (availableCards.length === 2) count = 2;

        if (isLie) {
            const r = Math.random();
            if (r < 0.6) count = 1;
            else if (r < 0.9) count = 2;
            else count = 3;
            count = Math.min(count, availableCards.length);
        }
        return availableCards.slice(0, count);
    }
}

class Game {
    constructor() {
        this.players = [];
        this.deck = new Deck();
        this.centerPile = [];
        this.currentPlayerIndex = 0;
        this.currentClaim = null;
        this.lastPlayerId = -1;
        this.lastPlaySize = 0;
        this.gameOver = false;

        this.ui = {
            screens: {
                start: document.getElementById('start-screen'),
                game: document.getElementById('game-screen'),
                over: document.getElementById('game-over-screen')
            },
            board: {
                opponents: document.getElementById('opponents-container'),
                deckPile: document.getElementById('deck-pile'),
                playedPile: document.getElementById('played-pile'),
                playerHand: document.getElementById('player-hand'),
                turnIndicator: document.getElementById('turn-indicator'),
                currentClaim: document.getElementById('current-claim'),
                claimSelect: document.getElementById('claim-rank'),
                playBtn: document.getElementById('play-btn'),
                challengeBtn: document.getElementById('challenge-btn')
            }
        };

        this.bindEvents();
    }

    bindEvents() {
        document.getElementById('start-btn').addEventListener('click', () => this.startGame());
        document.getElementById('restart-btn').addEventListener('click', () => this.resetGame());
        this.ui.board.playBtn.addEventListener('click', () => this.handleHumanPlay());
        this.ui.board.challengeBtn.addEventListener('click', () => this.handleChallenge());
    }

    startGame() {
        const playerCount = parseInt(document.getElementById('player-count').value);
        const difficulty = document.getElementById('difficulty').value;

        this.players = [];
        this.players.push(new Player(0, 'Tú', true, PLAYER_COLORS[0]));

        for (let i = 1; i < playerCount; i++) {
            this.players.push(new AIPlayer(i, `IA ${i}`, difficulty, PLAYER_COLORS[i]));
        }

        this.deck.initialize();
        this.deck.shuffle();
        const hands = this.deck.deal(playerCount);
        this.players.forEach((p, i) => p.addCards(hands[i]));

        this.centerPile = [];
        this.currentClaim = null;
        this.lastPlayerId = -1;
        this.currentPlayerIndex = 0;
        this.gameOver = false;

        this.ui.screens.start.classList.remove('active');
        this.ui.screens.start.classList.add('hidden');
        this.ui.screens.game.classList.remove('hidden');
        this.ui.screens.game.classList.add('active');

        this.updateUI();

        // Check for initial discards
        this.checkInitialDiscards().then(() => {
            this.playTurn();
        });
    }

    async checkInitialDiscards() {
        for (const p of this.players) {
            await this.checkAndDiscardFourOfAKind(p);
        }
    }

    resetGame() {
        this.ui.screens.over.classList.remove('active');
        this.ui.screens.over.classList.add('hidden');
        this.ui.screens.start.classList.remove('hidden');
        this.ui.screens.start.classList.add('active');
    }

    updateUI() {
        // Opponents - Circular Layout with 3D Fan
        this.ui.board.opponents.innerHTML = '';

        const opponents = this.players.slice(1);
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

            // Generate 3D Fan for Opponent Hand (Tighter)
            const handHtml = p.hand.map((_, idx) => {
                const totalCards = p.hand.length;
                const maxSpread = 30; // Reduced spread
                const spreadAngle = Math.min(totalCards * 5, maxSpread);
                const startRot = -(spreadAngle / 2);
                const step = spreadAngle / (totalCards - 1 || 1);
                const rot = startRot + (idx * step);
                const transY = Math.abs(rot) * 0.3;

                return `<div class="card-back-3d" style="transform: rotate(${rot}deg) translateY(${transY}px) translateZ(${idx}px)"></div>`;
            }).join('');

            oppDiv.innerHTML = `
                <div class="opponent-avatar" style="border-color: ${p.color}; ${this.currentPlayerIndex === p.id ? 'box-shadow: 0 0 15px ' + p.color : ''}">
                    ${p.name}
                </div>
                <div class="opponent-hand">
                    ${handHtml}
                </div>
            `;
            this.ui.board.opponents.appendChild(oppDiv);
        });

        // Center Pile
        this.ui.board.deckPile.innerHTML = '';
        this.centerPile.forEach((item, idx) => {
            const cardDiv = document.createElement('div');
            cardDiv.className = 'played-card';
            cardDiv.style.backgroundImage = `url('imagenes/Trasera.jpg')`;
            cardDiv.style.transform = `rotate(${item.rotation}deg) translate(${item.offsetX}px, ${item.offsetY}px) translateZ(${idx * 0.5}px)`;
            cardDiv.style.borderColor = item.playerColor;
            cardDiv.style.zIndex = idx;
            this.ui.board.deckPile.appendChild(cardDiv);
        });

        // Player Hand - Flat Layout (No rotation, simple overlap)
        const human = this.players[0];
        this.ui.board.playerHand.innerHTML = '';
        const totalCards = human.hand.length;
        const spacing = 80; // Pixels between cards
        const startX = -((totalCards - 1) * spacing) / 2;

        human.hand.forEach((card, idx) => {
            const cDiv = document.createElement('div');
            cDiv.className = 'card';
            cDiv.style.backgroundImage = `url('${card.imagePath}')`;
            cDiv.style.borderColor = human.color;
            cDiv.dataset.index = idx;

            // Simple horizontal translation
            const transX = startX + (idx * spacing);
            const baseTransform = `translateX(${transX}px)`;

            cDiv.style.transform = baseTransform;
            cDiv.dataset.baseTransform = baseTransform;

            cDiv.onclick = () => this.toggleCardSelection(cDiv);

            // Simple hover effect (pop up)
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

            this.ui.board.playerHand.appendChild(cDiv);
        });

        // Info
        const currentPlayer = this.players[this.currentPlayerIndex];
        this.ui.board.turnIndicator.innerText = `Turno de: ${currentPlayer.name}`;
        const rankName = this.currentClaim ? RANK_DISPLAY[this.currentClaim] : 'Nada';
        this.ui.board.currentClaim.innerText = `Jugando a: ${rankName} (${this.centerPile.length} cartas)`;

        this.updateControls();
    }

    toggleCardSelection(cardDiv) {
        if (this.currentPlayerIndex !== 0) return;

        cardDiv.classList.toggle('selected');

        // Update transform for selected state
        if (cardDiv.classList.contains('selected')) {
            const base = cardDiv.dataset.baseTransform;
            // Just lift up, no rotation needed
            cardDiv.style.transform = `${base} translateY(-50px) scale(1.1)`;
            cardDiv.style.zIndex = 1000;
            cardDiv.style.borderColor = 'var(--accent-color)';
        } else {
            cardDiv.style.transform = cardDiv.dataset.baseTransform;
            cardDiv.style.zIndex = cardDiv.dataset.index; // Restore z-index
            cardDiv.style.borderColor = this.players[0].color;
        }
        this.updateControls();
    }

    updateControls() {
        const selected = document.querySelectorAll('.card.selected');
        const isHumanTurn = this.currentPlayerIndex === 0;

        this.ui.board.playBtn.disabled = !isHumanTurn || selected.length === 0;

        const canChallenge = isHumanTurn && this.currentClaim !== null && this.lastPlayerId !== 0;
        this.ui.board.challengeBtn.disabled = !canChallenge;

        const claimSelect = this.ui.board.claimSelect;
        if (this.currentClaim) {
            claimSelect.value = this.currentClaim;
            claimSelect.disabled = true;
        } else {
            claimSelect.disabled = false;
        }
    }

    async playTurn() {
        if (this.gameOver) return;

        const currentPlayer = this.players[this.currentPlayerIndex];
        this.updateUI();

        if (currentPlayer.isHuman) {
            // Human turn
        } else {
            // AI Turn
            await new Promise(r => setTimeout(r, 1500));

            try {
                const decision = currentPlayer.decideMove({
                    currentClaim: this.currentClaim,
                    centerPile: this.centerPile,
                    lastPlayerId: this.lastPlayerId,
                    lastPlaySize: this.lastPlaySize
                });

                if (decision.action === 'challenge') {
                    this.showBubble(currentPlayer, "¡Mentiroso!");
                    await new Promise(r => setTimeout(r, 1000));
                    await this.handleChallenge();
                } else if (decision.action === 'play') {
                    if (this.currentClaim && this.lastPlayerId !== currentPlayer.id) {
                        const count = decision.cards.length;
                        let text = count === 1 ? "¡Otra!" : `¡Otras ${count}!`;
                        this.showBubble(currentPlayer, text);
                        await new Promise(r => setTimeout(r, 1000));
                    } else {
                        const rankName = RANK_DISPLAY[decision.claim];
                        this.showBubble(currentPlayer, `${decision.cards.length} ${rankName}s`);
                    }

                    await this.executePlay(currentPlayer, decision.cards, decision.claim);
                }
            } catch (error) {
                console.error("Error in AI turn:", error);
                // Recover? Skip turn?
                // For now, just log.
            }
        }
    }

    showBubble(player, text) {
        const bubble = document.createElement('div');
        bubble.className = `speech-bubble ${player.isHuman ? 'bottom' : 'top'}`;
        bubble.innerText = text;

        let target;
        if (player.isHuman) {
            target = document.getElementById('player-area');
            bubble.style.bottom = '160px';
            bubble.style.left = '50%';
            bubble.style.transform = 'translateX(-50%)';
            target.appendChild(bubble);
        } else {
            target = document.getElementById(`player-${player.id}`);
            if (target) target.appendChild(bubble);
        }

        setTimeout(() => {
            bubble.remove();
        }, 2000);
    }

    handleHumanPlay() {
        const selectedDivs = document.querySelectorAll('.card.selected');
        const selectedIndices = Array.from(selectedDivs).map(div => parseInt(div.dataset.index));
        const human = this.players[0];
        const cards = selectedIndices.map(i => human.hand[i]);
        const claim = this.ui.board.claimSelect.value;

        if (this.currentClaim && this.lastPlayerId !== human.id) {
            const count = cards.length;
            let text = count === 1 ? "¡Otra!" : `¡Otras ${count}!`;
            this.showBubble(human, text);
        } else {
            const rankName = RANK_DISPLAY[claim];
            this.showBubble(human, `${cards.length} ${rankName}s`);
        }

        this.executePlay(human, cards, claim);
    }

    async executePlay(player, cards, claim) {
        player.removeCards(cards);
        await this.animateCards(player, cards);

        cards.forEach(c => {
            this.centerPile.push({
                card: c,
                playerId: player.id,
                playerColor: player.color,
                rotation: Math.random() * 20 - 10,
                offsetX: Math.random() * 10 - 5,
                offsetY: Math.random() * 10 - 5
            });
        });

        this.currentClaim = claim;
        this.lastPlayerId = player.id;
        this.lastPlaySize = cards.length;

        this.advanceTurn();
    }

    animateCards(player, cards) {
        return new Promise(resolve => {
            let startX, startY;
            if (player.isHuman) {
                const handRect = document.getElementById('player-hand').getBoundingClientRect();
                startX = handRect.left + handRect.width / 2;
                startY = handRect.top;
            } else {
                const oppDiv = document.getElementById(`player-${player.id}`);
                const rect = oppDiv.getBoundingClientRect();
                startX = rect.left + rect.width / 2;
                startY = rect.top + rect.height / 2;
            }

            const centerRect = document.getElementById('center-pile').getBoundingClientRect();
            const endX = centerRect.left + centerRect.width / 2;
            const endY = centerRect.top + centerRect.height / 2;

            let completed = 0;

            cards.forEach((card, i) => {
                const el = document.createElement('div');
                el.className = 'flying-card';
                el.style.backgroundImage = `url('imagenes/Trasera.jpg')`;
                el.style.left = `${startX}px`;
                el.style.top = `${startY}px`;
                el.style.borderColor = player.color;
                el.style.borderWidth = '2px';
                el.style.borderStyle = 'solid';

                document.body.appendChild(el);
                el.offsetHeight;

                setTimeout(() => {
                    el.style.left = `${endX - 40}px`;
                    el.style.top = `${endY - 60}px`;
                    el.style.transform = `rotate(${Math.random() * 360}deg)`;
                }, i * 100);

                setTimeout(() => {
                    el.remove();
                    completed++;
                    if (completed === cards.length) resolve();
                }, 600 + (cards.length * 100));
            });
        });
    }

    async handleChallenge() {
        try {
            const challenger = this.players[this.currentPlayerIndex];
            const accused = this.players.find(p => p.id === this.lastPlayerId);

            if (!accused) {
                console.error("No accused player found!");
                this.playTurn();
                return;
            }

            const revealedCards = this.centerPile.slice(-this.lastPlaySize);
            // Wildcard Logic: Aces are always true
            const isTruth = revealedCards.every(item => item.card.rank === this.currentClaim || item.card.rank === 'as');

            // 1. Visualize Reveal (Wait for it)
            await this.visualizeReveal(revealedCards);

            // 2. Determine Winner/Loser
            let loser;
            if (isTruth) {
                loser = challenger;
                this.showBubble(accused, "¡Era Verdad!");
            } else {
                loser = accused;
                this.showBubble(accused, "¡Me pillaste!");
            }

            // Small delay to let the user see the cards clearly before the alert/animation
            await new Promise(r => setTimeout(r, 1000));

            const rankName = RANK_DISPLAY[this.currentClaim] || 'Cartas';
            alert(`Cartas: ${revealedCards.map(i => RANK_DISPLAY[i.card.rank]).join(', ')}\n${isTruth ? 'VERDAD' : 'MENTIRA'}\n${loser.name} se lleva el mazo.`);

            // 3. Animate Taking Cards
            const cardsToTake = this.centerPile.map(i => i.card);

            // We pass the revealed items specifically to animate them from their revealed position
            // The rest of the pile comes from the center
            await this.animateCardsTaken(loser, this.centerPile, revealedCards);

            loser.addCards(cardsToTake);

            this.centerPile = [];
            this.currentClaim = null;
            this.lastPlayerId = -1;
            this.lastPlaySize = 0;

            // Update turn to loser immediately
            this.currentPlayerIndex = this.players.indexOf(loser);
            this.updateUI();

            // 4. Check for Discards (4-of-a-kind)
            await this.checkAndDiscardFourOfAKind(loser);

            const winner = this.players.find(p => p.hand.length === 0);
            if (winner) {
                this.endGame(winner);
                return;
            }

            this.playTurn();
        } catch (error) {
            console.error("Error in handleChallenge:", error);
            this.updateUI();
            this.playTurn();
        }
    }

    async visualizeReveal(revealedItems) {
        const pileDiv = document.getElementById('deck-pile');
        const children = pileDiv.children;
        const startIndex = children.length - revealedItems.length;

        // Calculate center position for the reveal
        // We want to spread them out horizontally in the center of the screen
        const totalWidth = revealedItems.length * 90; // 80px card + 10px gap
        const startX = -(totalWidth / 2) + 40; // +40 is half card width

        for (let i = 0; i < revealedItems.length; i++) {
            const el = children[startIndex + i];
            const item = revealedItems[i];

            // Force high z-index and transition
            el.style.zIndex = 1000 + i;
            el.style.transition = 'all 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275)'; // Bouncy effect

            // Calculate target position relative to center
            const offsetX = startX + (i * 90);

            el.style.backgroundImage = `url('${item.card.imagePath}')`;
            // Refined transform:
            el.style.transform = `translate(${offsetX}px, -150px) rotate(0deg) scale(1.5)`;
            el.style.boxShadow = '0 20px 50px rgba(0,0,0,0.5)';
        }

        await new Promise(r => setTimeout(r, 2000)); // Wait for user to see
    }

    animateCardsTaken(player, allPileItems, revealedItems) {
        return new Promise(resolve => {
            // Target position
            let targetX, targetY;
            if (player.isHuman) {
                const handRect = document.getElementById('player-hand').getBoundingClientRect();
                targetX = handRect.left + handRect.width / 2;
                targetY = handRect.top + 50;
            } else {
                const oppDiv = document.getElementById(`player-${player.id}`);
                const rect = oppDiv.getBoundingClientRect();
                targetX = rect.left + rect.width / 2;
                targetY = rect.top + rect.height / 2;
            }

            const pileDiv = document.getElementById('deck-pile');
            const children = Array.from(pileDiv.children);

            let completed = 0;
            const total = children.length;

            if (total === 0) {
                resolve();
                return;
            }

            children.forEach((el, i) => {
                // Get current position of the element to animate from there
                const rect = el.getBoundingClientRect();

                // Create a flying clone
                const flyer = document.createElement('div');
                flyer.className = 'flying-card';
                flyer.style.backgroundImage = el.style.backgroundImage;
                flyer.style.left = `${rect.left}px`;
                flyer.style.top = `${rect.top}px`;
                flyer.style.width = el.offsetWidth + 'px';
                flyer.style.height = el.offsetHeight + 'px';
                flyer.style.transform = el.style.transform; // Keep current scale/rotation initially
                flyer.style.zIndex = 2000;

                document.body.appendChild(flyer);

                // Hide original
                el.style.opacity = '0';

                // Animate to target
                setTimeout(() => {
                    flyer.style.left = `${targetX}px`;
                    flyer.style.top = `${targetY}px`;
                    flyer.style.transform = `scale(0.2) rotate(${Math.random() * 720}deg)`;
                    flyer.style.opacity = '0';
                }, 50 + (i * 20)); // Stagger slightly

                setTimeout(() => {
                    flyer.remove();
                    completed++;
                    if (completed === total) resolve();
                }, 800 + (i * 20));
            });
        });
    }

    async checkAndDiscardFourOfAKind(player) {
        const counts = {};
        player.hand.forEach(c => {
            counts[c.rank] = (counts[c.rank] || 0) + 1;
        });

        for (const rank in counts) {
            if (counts[rank] === 4 && rank !== 'as') {
                // Found 4 of a kind!
                const cardsToDiscard = player.hand.filter(c => c.rank === rank);

                this.showBubble(player, `¡Descarto 4 ${RANK_DISPLAY[rank]}s!`);

                // Animate
                await this.animateDiscard(player, cardsToDiscard);

                // Remove from hand
                player.removeCards(cardsToDiscard);

                // Update UI if it's the human player or to show reduced hand size
                this.updateUI();

                // Small delay
                await new Promise(r => setTimeout(r, 1000));
            }
        }
    }

    animateDiscard(player, cards) {
        return new Promise(resolve => {
            let startX, startY;
            if (player.isHuman) {
                const handRect = document.getElementById('player-hand').getBoundingClientRect();
                startX = handRect.left + handRect.width / 2;
                startY = handRect.top;
            } else {
                const oppDiv = document.getElementById(`player-${player.id}`);
                const rect = oppDiv.getBoundingClientRect();
                startX = rect.left + rect.width / 2;
                startY = rect.top + rect.height / 2;
            }

            // Discard pile position (off-screen or specific area)
            const endX = window.innerWidth + 100;
            const endY = window.innerHeight / 2;

            let completed = 0;

            cards.forEach((card, i) => {
                const el = document.createElement('div');
                el.className = 'flying-card';
                el.style.backgroundImage = `url('${card.imagePath}')`;
                el.style.left = `${startX}px`;
                el.style.top = `${startY}px`;
                el.style.zIndex = 2000;

                document.body.appendChild(el);
                el.offsetHeight; // Trigger reflow

                setTimeout(() => {
                    el.style.left = `${endX}px`;
                    el.style.top = `${endY}px`;
                    el.style.transform = `rotate(${Math.random() * 720}deg) scale(0.5)`;
                    el.style.opacity = '0';
                }, i * 100);

                setTimeout(() => {
                    el.remove();
                    completed++;
                    if (completed === cards.length) resolve();
                }, 800 + (i * 100));
            });
        });
    }

    advanceTurn() {
        const potentialWinner = this.players.find(p => p.hand.length === 0);
        if (potentialWinner && potentialWinner.id !== this.lastPlayerId) {
            this.endGame(potentialWinner);
            return;
        }

        this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
        this.updateUI();
        this.playTurn();
    }

    endGame(winner) {
        this.gameOver = true;
        this.ui.screens.game.classList.remove('active');
        this.ui.screens.game.classList.add('hidden');
        this.ui.screens.over.classList.remove('hidden');
        this.ui.screens.over.classList.add('active');
        document.getElementById('winner-message').innerText = `¡${winner.name} ha ganado!`;
    }
}

const game = new Game();
