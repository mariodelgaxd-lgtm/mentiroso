# Fix index.html - add caballo option
import re

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Add caballo option before rey
content = content.replace(
    '<option value="sota">Sota</option>\r\n                                <option value="rey">Rey</option>',
    '<option value="sota">Sota</option>\r\n                                <option value="caballo">Caballo</option>\r\n                                <option value="rey">Rey</option>'
)

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(content)

print("Caballo added to index.html!")
