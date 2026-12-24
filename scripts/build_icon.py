"""Generate matching vector, browser fallback and touch study-book icons."""
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[1] / 'public'
scale = 8
background = '#0064d9'
radius = 17
# Match the open book in src/shared/theme.css, including the center gutter.
shapes = [
    ([(11, 14), (26, 16), (30, 19), (30, 49), (11, 46)], '#ffffff'),
    ([(34, 19), (38, 16), (53, 14), (53, 46), (34, 49)], '#cde7ff'),
]
svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">',
    f'  <rect width="64" height="64" rx="{radius}" fill="{background}"/>',
]
image = Image.new('RGBA', (64 * scale, 64 * scale))
draw = ImageDraw.Draw(image)
draw.rounded_rectangle((0, 0, 64 * scale - 1, 64 * scale - 1), radius=radius * scale, fill=background)
for points, color in shapes:
    coordinates = ' '.join(f'{x},{y}' for x, y in points)
    svg.append(f'  <polygon points="{coordinates}" fill="{color}"/>')
    draw.polygon([(x * scale, y * scale) for x, y in points], fill=color)
svg.append('</svg>')
(root / 'assets/favicon.svg').write_text('\n'.join(svg) + '\n', encoding='utf-8')
image.resize((180, 180), Image.Resampling.LANCZOS).save(root / 'assets/apple-touch-icon.png')
image.save(root / 'assets/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
print('Generated study-book SVG, 16/32/48px favicon and 180px touch icon.')
