# Script to apply UI fixes to script.js
import re

def fix_script_js():
    with open('script.js', 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Fix 1: Update RANK_DISPLAY with Spanish words
    content = content.replace(
        "'as': 'As', '2': '2', '3': '3', '4': '4', '6': '6', '7': '7', 'sota': 'Sota', 'rey': 'Rey'",
        "'as': 'As', '2': 'Dos', '3': 'Tres', '4': 'Cuatro', '6': 'Seis', '7': 'Siete', 'sota': 'Sota', 'rey': 'Rey'"
    )
    
    # Fix 2: Update card count display format
    content = content.replace(
        "this.ui.board.currentClaim.innerText = `Jugando a: ${rankName} (${this.centerPile.length} cartas)`;",
        "const cardCount = this.centerPile.length;\n        this.ui.board.currentClaim.innerText = `Jugando a: ${rankName} | ${cardCount} ${cardCount === 1 ? 'carta' : 'cartas'} en mesa`;"
    )
    
    # Fix 3: Add z-index and null protection to showBubble
    old_bubble = """showBubble(player, text) {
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
    }"""
    
    new_bubble = """showBubble(player, text) {
        const bubble = document.createElement('div');
        bubble.className = `speech-bubble ${player.isHuman ? 'bottom' : 'top'}`;
        bubble.innerText = text || '...';
        bubble.style.zIndex = '150';

        let target;
        if (player.isHuman) {
            target = document.getElementById('player-area');
            bubble.style.bottom = '160px';
            bubble.style.left = '50%';
            bubble.style.transform = 'translateX(-50%)';
            target.appendChild(bubble);
        } else {
            target = document.getElementById(`player-${player.id}`);
            if (target) {
                bubble.style.position = 'absolute';
                bubble.style.bottom = '100%';
                bubble.style.left = '50%';
                bubble.style.transform = 'translateX(-50%)';
                bubble.style.marginBottom = '10px';
                target.style.position = 'relative';
                target.appendChild(bubble);
            }
        }

        setTimeout(() => {
            bubble.remove();
        }, 2000);
    }"""
    
    content = content.replace(old_bubble, new_bubble)
    
    with open('script.js', 'w', encoding='utf-8') as f:
        f.write(content)
    
    print("Fixes applied successfully!")

if __name__ == '__main__':
    fix_script_js()
