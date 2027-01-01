"""Puts pictures on one sheet. Usage: sheet.py out.png width height columns picture..."""
import sys, os
from PIL import Image
o, w, h, c = sys.argv[1], *map(int, sys.argv[2:5]); f = [x for x in sys.argv[5:] if os.path.exists(x)]
S = Image.new('RGB', (w * c, h * -(-len(f) // c)))
for i, x in enumerate(f): S.paste(Image.open(x).convert('RGB').resize((w, h)), (i % c * w, i // c * h))
S.save(o)
