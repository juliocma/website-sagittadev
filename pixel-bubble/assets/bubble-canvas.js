const tile = 16;
const margin = 5;
const textPadding = 5;
const lineHeight = 16;
const fontSize = 16;

const tails = {
  'top-left': { column: 1, row: 0, x: width => tile, y: height => 0 },
  'top-right': { column: 0, row: 0, x: width => width, y: height => 0 },
  'right-top': { column: 1, row: 3, x: width => width + tile, y: height => tile },
  'right-bottom': { column: 1, row: 2, x: width => width + tile, y: height => height },
  'bottom-left': { column: 1, row: 1, x: width => tile, y: height => height + tile },
  'bottom-right': { column: 0, row: 1, x: width => width, y: height => height + tile },
  'left-bottom': { column: 0, row: 2, x: width => 0, y: height => height },
  'left-top': { column: 0, row: 3, x: width => 0, y: height => tile },
};

function rgb(color) {
  return color.slice(1).match(/../g).map(channel => parseInt(channel, 16));
}

function font(run) {
  return `${run.italic ? 'italic' : 'normal'} ${run.bold ? '700' : '400'} ${fontSize}px "Pixel Operator", monospace`;
}

export class BubbleCanvas {
  constructor(canvas, sprite) {
    this.canvas = canvas;
    this.sprite = sprite;
    this.tiles = document.createElement('canvas');
    this.frame = document.createElement('canvas');
  }

  recolor(background, border) {
    const key = background + border;
    if (this.tileColors === key) return;
    this.tileColors = key;
    const { tiles, sprite } = this;
    tiles.width = sprite.naturalWidth;
    tiles.height = sprite.naturalHeight;
    const ctx = tiles.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(sprite, 0, 0);
    const pixels = ctx.getImageData(0, 0, tiles.width, tiles.height);
    const data = pixels.data;
    const fill = rgb(background);
    const edge = rgb(border);
    for (let offset = 0; offset < data.length; offset += 4) {
      if (!data[offset + 3]) continue;
      const color = data[offset] === 255 && data[offset + 1] === 255 && data[offset + 2] === 255 ? fill : edge;
      data.set(color, offset);
    }
    ctx.putImageData(pixels, 0, 0);
  }

  draw(lines, settings) {
    const { canvas, frame, tiles } = this;
    const zoom = settings.zoomLevel;
    const ctx = frame.getContext('2d');
    ctx.fontKerning = 'none';
    const measured = lines.map(line => {
      let width = 0;
      const runs = line.runs.map(run => {
        ctx.font = font(run);
        const start = width;
        width += ctx.measureText(run.text).width;
        return { ...run, start, width: width - start };
      });
      return { align: line.align, runs, width };
    });
    const textWidth = Math.ceil(measured.reduce((maximum, line) => Math.max(maximum, line.width), 0));
    const innerWidth = Math.max(tile * 2, textWidth + textPadding * 2);
    const innerHeight = lines.length * lineHeight;
    const width = innerWidth + (tile + margin) * 2;
    const height = innerHeight + (tile + margin) * 2;
    if (width * zoom > 16384 || height * zoom > 16384 || width * height * zoom ** 2 > 16_000_000) return false;

    this.recolor(settings.bgColor, settings.borderColor);
    frame.width = width;
    frame.height = height;
    ctx.imageSmoothingEnabled = false;
    const drawTile = (column, row, x, y, w = tile, h = tile) => {
      ctx.drawImage(tiles, column * tile, row * tile, tile, tile, margin + x, margin + y, w, h);
    };
    drawTile(5, 0, 0, 0);
    drawTile(4, 0, tile, 0, innerWidth);
    drawTile(6, 0, tile + innerWidth, 0);
    drawTile(4, 2, 0, tile, tile, innerHeight);
    drawTile(4, 3, tile, tile, innerWidth, innerHeight);
    drawTile(5, 2, tile + innerWidth, tile, tile, innerHeight);
    drawTile(5, 1, 0, tile + innerHeight);
    drawTile(4, 1, tile, tile + innerHeight, innerWidth);
    drawTile(6, 1, tile + innerWidth, tile + innerHeight);

    const tail = tails[settings.position];
    const column = tail.column + (settings.bubbleType === 'speech' ? 2 : 0);
    drawTile(column, tail.row, tail.x(innerWidth), tail.y(innerHeight));

    canvas.width = width * zoom;
    canvas.height = height * zoom;
    const output = canvas.getContext('2d');
    if (!output) return false;
    output.scale(zoom, zoom);
    output.imageSmoothingEnabled = false;
    if (settings.shadow && settings.shadowStrength) {
      output.drawImage(frame, settings.shadowOffsetX, settings.shadowOffsetY);
      output.globalCompositeOperation = 'source-in';
      output.fillStyle = `rgb(0 0 0 / ${settings.shadowStrength / 100})`;
      output.fillRect(0, 0, width, height);
      output.globalCompositeOperation = 'source-over';
    }

    ctx.textBaseline = 'alphabetic';
    ctx.direction = 'ltr';
    ctx.fontKerning = 'none';
    const availableWidth = innerWidth - textPadding * 2;
    measured.forEach((line, index) => {
      const space = availableWidth - line.width;
      const inset = line.align === 'center' ? space / 2 : line.align === 'right' ? space : 0;
      const x = margin + tile + textPadding + Math.round(inset);
      const baseline = margin + tile + 12 + index * lineHeight;
      for (const run of line.runs) {
        ctx.font = font(run);
        ctx.fillStyle = run.color ?? settings.textColor;
        const start = x + Math.round(run.start);
        const end = x + Math.round(run.start + run.width);
        ctx.fillText(run.text, start, baseline);
        if (run.underline) ctx.fillRect(start, baseline + 2, end - start, 1);
        if (run.strike) ctx.fillRect(start, baseline - 5, end - start, 1);
      }
    });
    output.drawImage(frame, 0, 0);
    return true;
  }
}
