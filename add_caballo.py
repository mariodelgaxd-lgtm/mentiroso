# Complete fix for script.js - add caballo
import re

with open('script.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Fix 1: Add caballo to RANKS
content = content.replace(
    "const RANKS = ['as', '2', '3', '4', '6', '7', 'sota', 'rey'];",
    "const RANKS = ['as', '2', '3', '4', '6', '7', 'sota', 'caballo', 'rey'];"
)

# Fix 2: Add caballo to RANK_DISPLAY  
content = content.replace(
    "'as': 'As', '2': 'Dos', '3': 'Tres', '4': 'Cuatro', '6': 'Seis', '7': 'Siete', 'sota': 'Sota', 'rey': 'Rey'",
    "'as': 'As', '2': 'Dos', '3': 'Tres', '4': 'Cuatro', '6': 'Seis', '7': 'Siete', 'sota': 'Sota', 'caballo': 'Caballo', 'rey': 'Rey'"
)

with open('script.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("Caballo added to script.js!")
