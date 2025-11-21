# Fix script.js for multiplayer
import re

with open('script.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Fix 1: Change bindEvents to use start-singleplayer-btn
old_bind = """    bindEvents() {
        document.getElementById('start-btn').addEventListener('click', () => this.startGame());
        document.getElementById('restart-btn').addEventListener('click', () => this.resetGame());
        this.ui.board.playBtn.addEventListener('click', () => this.handleHumanPlay());
        this.ui.board.challengeBtn.addEventListener('click', () => this.handleChallenge());
    }"""

new_bind = """    bindEvents() {
        const startBtn = document.getElementById('start-singleplayer-btn');
        if (startBtn) {
            startBtn.addEventListener('click', () => this.startGame());
        }
        document.getElementById('restart-btn').addEventListener('click', () => this.resetGame());
        this.ui.board.playBtn.addEventListener('click', () => this.handleHumanPlay());
        this.ui.board.challengeBtn.addEventListener('click', () => this.handleChallenge());
    }"""

content = content.replace(old_bind, new_bind)

# Fix 2: Update startGame to hide singleplayer-screen
content = content.replace(
    "this.ui.screens.start.classList.remove('active');\r\n        this.ui.screens.start.classList.add('hidden');",
    "// Hide singleplayer screen\r\n        const spScreen = document.getElementById('singleplayer-screen');\r\n        if (spScreen) {\r\n            spScreen.classList.remove('active');\r\n            spScreen.classList.add('hidden');\r\n        }"
)

# Fix 3: Update reset to go to mode-screen
old_reset = """    resetGame() {
        this.ui.screens.over.classList.remove('active');
        this.ui.screens.over.classList.add('hidden');
        this.ui.screens.start.classList.remove('hidden');
        this.ui.screens.start.classList.add('active');
    }"""

new_reset = """    resetGame() {
        this.ui.screens.over.classList.remove('active');
        this.ui.screens.over.classList.add('hidden');
        // Go back to mode selection
        const modeScreen = document.getElementById('mode-screen');
        if (modeScreen) {
            modeScreen.classList.remove('hidden');
            modeScreen.classList.add('active');
        }
    }"""

content = content.replace(old_reset, new_reset)

with open('script.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("script.js updated for multiplayer!")
