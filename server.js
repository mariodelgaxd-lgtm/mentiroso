const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const path = require('path');
const os = require('os');

const app = express();
const server = http.createServer(app);
const io = socketIO(server);

const PORT = 3000;

// Serve static files
app.use(express.static(__dirname));

// Game state management
const rooms = new Map();

// Get local IP
function getLocalIP() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}

io.on('connection', (socket) => {
    console.log(`Nueva conexión: ${socket.id}`);

    socket.on('create_room', (playerName) => {
        const roomId = generateRoomId();
        const room = {
            id: roomId,
            players: [{
                id: socket.id,
                name: playerName,
                isHost: true
            }],
            gameState: null,
            started: false
        };

        rooms.set(roomId, room);
        socket.join(roomId);
        socket.roomId = roomId;

        socket.emit('room_created', { roomId, players: room.players });
        console.log(`Sala creada: ${roomId} por ${playerName}`);
    });

    socket.on('join_room', ({ roomId, playerName }) => {
        const room = rooms.get(roomId);

        if (!room) {
            socket.emit('error', 'Sala no encontrada');
            return;
        }

        if (room.started) {
            socket.emit('error', 'La partida ya ha comenzado');
            return;
        }

        if (room.players.length >= 6) {
            socket.emit('error', 'Sala llena');
            return;
        }

        room.players.push({
            id: socket.id,
            name: playerName,
            isHost: false
        });

        socket.join(roomId);
        socket.roomId = roomId;

        io.to(roomId).emit('player_joined', { players: room.players });
        console.log(`${playerName} se unió a la sala ${roomId}`);
    });

    socket.on('start_game', () => {
        const room = rooms.get(socket.roomId);
        if (!room) return;

        const host = room.players.find(p => p.id === socket.id);
        if (!host || !host.isHost) {
            socket.emit('error', 'Solo el anfitrión puede iniciar');
            return;
        }

        if (room.players.length < 2) {
            socket.emit('error', 'Se necesitan al menos 2 jugadores');
            return;
        }

        room.started = true;
        room.gameState = initializeGame(room.players);

        io.to(socket.roomId).emit('game_started', room.gameState);
        console.log(`Partida iniciada en sala ${socket.roomId}`);
    });

    socket.on('play_cards', ({ cardIndices, claim }) => {
        const room = rooms.get(socket.roomId);
        if (!room || !room.gameState) return;

        const result = handlePlayCards(room.gameState, socket.id, cardIndices, claim);

        if (result.success) {
            io.to(socket.roomId).emit('game_update', room.gameState);
        } else {
            socket.emit('error', result.error);
        }
    });

    socket.on('challenge', () => {
        const room = rooms.get(socket.roomId);
        if (!room || !room.gameState) return;

        const result = handleChallenge(room.gameState, socket.id);

        io.to(socket.roomId).emit('challenge_result', result);
        io.to(socket.roomId).emit('game_update', room.gameState);
    });

    socket.on('disconnect', () => {
        console.log(`Desconexión: ${socket.id}`);

        if (socket.roomId) {
            const room = rooms.get(socket.roomId);
            if (room) {
                room.players = room.players.filter(p => p.id !== socket.id);

                if (room.players.length === 0) {
                    rooms.delete(socket.roomId);
                    console.log(`Sala ${socket.roomId} eliminada`);
                } else {
                    // Si era el host, asignar nuevo host
                    if (!room.players.some(p => p.isHost)) {
                        room.players[0].isHost = true;
                    }
                    io.to(socket.roomId).emit('player_left', { players: room.players });
                }
            }
        }
    });
});

// Game logic functions
function generateRoomId() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function initializeGame(players) {
    const SUITS = ['bastos', 'copas', 'espadas', 'oros'];
    const RANKS = ['as', '2', '3', '4', '6', '7', 'sota', 'rey'];

    // Create deck
    const deck = [];
    for (let suit of SUITS) {
        for (let rank of RANKS) {
            deck.push({ suit, rank, imagePath: `imagenes/${rank} de ${suit}.jpg` });
        }
    }

    // Shuffle
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    // Deal cards
    const hands = players.map(() => []);
    let playerIndex = 0;
    while (deck.length > 0) {
        hands[playerIndex].push(deck.pop());
        playerIndex = (playerIndex + 1) % players.length;
    }

    // Check for initial 4-of-a-kind and remove them
    hands.forEach(hand => {
        hand.sort((a, b) => RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank));
        const counts = {};
        hand.forEach(c => counts[c.rank] = (counts[c.rank] || 0) + 1);

        for (const rank in counts) {
            if (counts[rank] === 4 && rank !== 'as') {
                const toRemove = hand.filter(c => c.rank === rank);
                toRemove.forEach(card => {
                    const idx = hand.indexOf(card);
                    if (idx > -1) hand.splice(idx, 1);
                });
            }
        }
    });

    return {
        players: players.map((p, i) => ({
            id: p.id,
            name: p.name,
            hand: hands[i],
            handSize: hands[i].length
        })),
        centerPile: [],
        currentPlayerIndex: 0,
        currentClaim: null,
        lastPlayerId: null,
        lastPlaySize: 0,
        gameOver: false
    };
}

function handlePlayCards(gameState, playerId, cardIndices, claim) {
    const playerIndex = gameState.players.findIndex(p => p.id === playerId);
    if (playerIndex === -1) return { success: false, error: 'Jugador no encontrado' };
    if (playerIndex !== gameState.currentPlayerIndex) return { success: false, error: 'No es tu turno' };

    const player = gameState.players[playerIndex];
    const cards = cardIndices.map(i => player.hand[i]);

    // Remove cards from hand
    cards.forEach(card => {
        const idx = player.hand.indexOf(card);
        if (idx > -1) player.hand.splice(idx, 1);
    });

    // Add to center pile
    cards.forEach(c => {
        gameState.centerPile.push({
            card: c,
            playerId: player.id,
            rotation: Math.random() * 20 - 10,
            offsetX: Math.random() * 10 - 5,
            offsetY: Math.random() * 10 - 5
        });
    });

    gameState.currentClaim = claim;
    gameState.lastPlayerId = player.id;
    gameState.lastPlaySize = cards.length;
    gameState.currentPlayerIndex = (gameState.currentPlayerIndex + 1) % gameState.players.length;

    return { success: true };
}

function handleChallenge(gameState, challengerId) {
    const challenger = gameState.players.find(p => p.id === challengerId);
    const accused = gameState.players.find(p => p.id === gameState.lastPlayerId);

    if (!accused) return { success: false };

    const revealedCards = gameState.centerPile.slice(-gameState.lastPlaySize);
    const isTruth = revealedCards.every(item =>
        item.card.rank === gameState.currentClaim || item.card.rank === 'as'
    );

    const loser = isTruth ? challenger : accused;

    // Give all cards to loser
    const cardsToTake = gameState.centerPile.map(i => i.card);
    loser.hand.push(...cardsToTake);

    // Check for 4-of-a-kind
    const counts = {};
    loser.hand.forEach(c => counts[c.rank] = (counts[c.rank] || 0) + 1);
    for (const rank in counts) {
        if (counts[rank] === 4 && rank !== 'as') {
            loser.hand = loser.hand.filter(c => c.rank !== rank);
        }
    }

    gameState.centerPile = [];
    gameState.currentClaim = null;
    gameState.lastPlayerId = null;
    gameState.lastPlaySize = 0;
    gameState.currentPlayerIndex = gameState.players.indexOf(loser);

    // Check for winner
    const winner = gameState.players.find(p => p.hand.length === 0);
    if (winner) {
        gameState.gameOver = true;
        gameState.winner = winner;
    }

    return {
        success: true,
        wasTruth: isTruth,
        loser: loser.name,
        cards: revealedCards.map(i => i.card)
    };
}

server.listen(PORT, () => {
    const localIP = getLocalIP();
    console.log('='.repeat(60));
    console.log('   EL MENTIROSO - Servidor Multiplayer LAN');
    console.log('='.repeat(60));
    console.log(`\n✓ Servidor iniciado en el puerto ${PORT}\n`);
    console.log('Accede desde:');
    console.log(`  - Este PC:        http://localhost:${PORT}`);
    console.log(`  - Otros en LAN:   http://${localIP}:${PORT}\n`);
    console.log('Comparte la IP con otros jugadores para que se unan.');
    console.log('Presiona Ctrl+C para detener el servidor.');
    console.log('='.repeat(60));
});
