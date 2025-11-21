// Utility fixes for El Mentiroso game
// This file contains helper functions to fix UI display issues

// Helper - Spanish number words
const SPANISH_NUMBERS = {
    1: 'Un',
    2: 'Dos',
    3: 'Tres',
    4: 'Cuatro',
    5: 'Cinco',
    6: 'Seis',
    7: 'Siete',
    8: 'Ocho'
};

// Helper - Format card play messages with proper pluralization
function formatCardPlay(count, rankName) {
    if (!rankName || rankName === 'undefined') {
        return count === 1 ? '¡Una carta!' : `¡${count} cartas!`;
    }

    const numWord = SPANISH_NUMBERS[count] || count;

    // Pluralization
    if (count === 1) {
        return `${numWord} ${rankName}`;
    } else {
        // Handle irregular plurals
        if (rankName === 'Dos') return `${numWord} Doses`;
        if (rankName === 'Tres') return `${numWord} Treses`;
        if (rankName === 'Seis') return `${numWord} Seises`;
        // Regular plurals
        return `${numWord} ${rankName}es`;
    }
}
