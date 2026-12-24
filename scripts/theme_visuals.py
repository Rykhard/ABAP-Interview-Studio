"""Pair the print and Horizon dark palettes for diagrams, exports and embedded SVG."""
import re
from pathlib import Path


def svg_color(rgb):
    # ReportLab serializes the 8-bit channels as truncated percentages.
    channels = [int(rgb[i:i + 2], 16) for i in (1, 3, 5)]
    return 'rgb(%d%%,%d%%,%d%%)' % tuple(c * 100 // 255 for c in channels)


# Every color in the drawings has a dark counterpart. Keep white-on-blue labels
# readable by swapping their foreground and background luminance together.
COLORS = {
    '#142d44': '#edf4fc',  # text
    '#ffffff': '#1d2b3a',  # surface
    '#0755b5': '#97caff',  # accent
    '#455e77': '#c3d6ec',  # secondary text and arrows
    '#ecf4ff': '#203f63',  # selected row
    '#924008': '#ffc585',  # warning
    '#f4f6fa': '#121b25',  # canvas
    '#c6d5e7': '#627c98',
    '#fff3e7': '#442d1c',
    '#abc0d8': '#7694b3',
    '#d7e3ef': '#4d6178',
    '#ffe8ce': '#4a311b',
    '#deebf9': '#253952',
    '#18395c': '#cbe5ff',  # Clean Core A through D
    '#086391': '#8edaff',
    '#914800': '#ffc87c',
    '#a02e37': '#ffadb4',
}
PALETTE = {svg_color(light): dark for light, dark in COLORS.items()}


def build_dark_visuals(root: Path, metadata):
    output = root / 'assets' / 'dark-diagrams'
    output.mkdir(parents=True, exist_ok=True)
    for visual in metadata:
        source = root / visual['image']
        if source.suffix != '.svg':
            # Raster illustrations keep their authored colors, like photos in a dark reader.
            continue
        text = source.read_text(encoding='utf-8')
        colors = set(re.findall(r'rgb\([^)]*\)|#[0-9a-fA-F]{3,8}\b', text))
        unknown = colors - PALETTE.keys()
        if unknown:
            raise ValueError(f'Unmapped diagram colors in {source.name}: {unknown}')
        dark = re.sub(r'rgb\([^)]*\)', lambda match: PALETTE[match[0]], text)
        target = output / source.name
        target.write_text(dark, encoding='utf-8', newline='\n')
        visual['darkImage'] = target.relative_to(root).as_posix()
