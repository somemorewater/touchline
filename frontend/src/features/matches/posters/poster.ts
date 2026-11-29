import { DISPLAY_TIME_ZONE } from '@/types';

export type PosterKind = 'matchday' | 'fulltime';

export interface PosterData {
  home: string;
  homeShort?: string;
  away: string;
  awayShort?: string;
  competition: string;
  dateTime?: string;
  venue?: string;
  round?: number;
  score?: { home: number; away: number };
  scorers?: { side: 'home' | 'away'; minute: number; addedMinutes?: number; name: string }[];
  publicUrl: string;
}

const TEMPLATE: Record<PosterKind, string> = {
  matchday: '/posters/matchday.svg',
  fulltime: '/posters/fulltime.svg',
};

function textNodes(root: Document): SVGTextElement[] {
  return Array.from(root.querySelectorAll('text'));
}

function setTextByValue(root: Document, current: string, value: string): SVGTextElement | undefined {
  const node = textNodes(root).find((item) => item.textContent?.trim() === current);
  if (node) {
    node.replaceChildren(root.createTextNode(value));
    return node;
  }
  return undefined;
}

function setTextAt(root: Document, x: string, y: string, value: string, length?: number): SVGTextElement | undefined {
  const node = textNodes(root).find((item) => item.getAttribute('x') === x && item.getAttribute('y') === y);
  if (!node) return undefined;
  node.replaceChildren(root.createTextNode(value));
  if (length) node.setAttribute('textLength', String(length));
  return node;
}

function wordsInLines(value: string, maxChars: number, maxLines: number): string[] {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && next.length > maxChars && lines.length < maxLines - 1) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  lines.push(line);
  return lines.slice(0, maxLines);
}

function formatPosterDate(value?: string): string {
  if (!value) return 'DATE TO BE CONFIRMED';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'DATE TO BE CONFIRMED';
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    timeZone: DISPLAY_TIME_ZONE,
  }).format(date).toUpperCase();
}

function formatPosterTime(value?: string): string {
  if (!value) return 'TIME TBC';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'TIME TBC';
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: DISPLAY_TIME_ZONE }).format(date);
}

function setMatchdayFields(root: Document, data: PosterData): void {
  setTextByValue(root, 'VOL. 04 / ISSUE 18', '');
  setTextAt(root, '815', '189', data.round !== undefined ? `MD.${data.round}` : 'MATCH', 84);

  setTextAt(root, '48', '655', data.home.toUpperCase(), 440);
  const awayLines = wordsInLines(data.away.toUpperCase(), 15, 2);
  setTextAt(root, '48', '866', awayLines[0] ?? '', 397);
  setTextAt(root, '48', '950', awayLines[1] ?? '', 224);
  setTextAt(root, '146', '681', data.homeShort?.toUpperCase() ?? '', 72);
  setTextAt(root, '146', '977', data.awayShort?.toUpperCase() ?? '', 72);
  setTextAt(root, '48', '1104', data.competition.toUpperCase(), 180);
  setTextAt(root, '240', '1104', `${formatPosterDate(data.dateTime)} / ${formatPosterTime(data.dateTime)}`, 180);
  setTextAt(root, '432', '1104', data.venue?.trim() || 'VENUE TO BE CONFIRMED', 170);
  setTextByValue(root, 'VENUE & CAPACITY', 'VENUE');
  setTextByValue(root, 'BROADCAST / TICKETING', '');
  setTextByValue(root, 'LIVE ON TOUCHLINE TV  •  ALL ACCESS', '');
  setTextByValue(root, 'DIGITAL TICKET', 'MATCH DETAILS');
}

function setFulltimeFields(root: Document, data: PosterData): void {
  setTextAt(root, '245', '86', data.competition.toUpperCase(), 180);
  setTextAt(root, '443', '86', data.venue?.trim() || 'VENUE TO BE CONFIRMED', 180);
  setTextByValue(root, 'ATTENDANCE', '');
  setTextByValue(root, 'SATURDAY 18.10.2024', formatPosterDate(data.dateTime));
  setTextByValue(root, '21,840', '');

  setTextAt(root, '48', '745', String(data.score?.home ?? 0), 252);
  // The template's away score is a single decorative path. Replace that score
  // glyph in-place with a text node so every confirmed score can be represented.
  const oldAwayScore = Array.from(root.querySelectorAll('polygon')).find((item) => item.getAttribute('points')?.startsWith('660,490'));
  if (oldAwayScore) {
    const score = root.createElementNS('http://www.w3.org/2000/svg', 'text');
    score.setAttribute('x', '563');
    score.setAttribute('y', '745');
    score.setAttribute('class', 'h w');
    score.setAttribute('font-size', '455');
    score.setAttribute('textLength', '252');
    score.setAttribute('lengthAdjust', 'spacingAndGlyphs');
    score.textContent = String(data.score?.away ?? 0);
    oldAwayScore.replaceWith(score);
  }

  setTextAt(root, '48', '871', data.home.toUpperCase(), 321);
  setTextAt(root, '445', '871', data.away.toUpperCase(), 232);
  setTextByValue(root, 'HOME • 3', `HOME • ${data.score?.home ?? ''}`);
  setTextByValue(root, 'AWAY • 1', `AWAY • ${data.score?.away ?? ''}`);
  setTextByValue(root, 'SCAN FOR REPORT', 'SCAN FOR MATCH');
  const homeScorers = data.scorers?.filter((scorer) => scorer.side === 'home') ?? [];
  const awayScorers = data.scorers?.filter((scorer) => scorer.side === 'away') ?? [];
  const scorerRows = [
    { scorers: homeScorers, index: 0, timeX: '48', nameX: '78', y: '908' },
    { scorers: homeScorers, index: 1, timeX: '48', nameX: '78', y: '929' },
    { scorers: homeScorers, index: 2, timeX: '48', nameX: '78', y: '950' },
    { scorers: awayScorers, index: 0, timeX: '443', nameX: '474', y: '908' },
  ];
  for (const row of scorerRows) {
    const scorer = row.scorers[row.index];
    setTextAt(root, row.timeX, row.y, scorer ? `${scorer.minute}${scorer.addedMinutes ? `+${scorer.addedMinutes}` : ''}'` : '');
    setTextAt(root, row.nameX, row.y, scorer?.name.toUpperCase() ?? '', 330);
  }
  if (awayScorers[1]) {
    for (const [x, value, length] of [
      ['443', `${awayScorers[1].minute}${awayScorers[1].addedMinutes ? `+${awayScorers[1].addedMinutes}` : ''}'`, undefined],
      ['474', awayScorers[1].name.toUpperCase(), 330],
    ] as const) {
      const reference = textNodes(root).find((node) => node.getAttribute('x') === x && node.getAttribute('y') === '908');
      if (!reference) continue;
      const row = reference.cloneNode(false) as SVGTextElement;
      row.setAttribute('y', '929');
      if (length) row.setAttribute('textLength', String(length));
      row.textContent = value;
      reference.parentElement?.append(row);
    }
  }
  for (const sample of ['56% — 42%', '14(7) — 6(2)', 'POSTER SERIES NO. 08', 'DIGITAL MATCHDAY', '9 — 11', '6 — 3', '© 2024 TOUCHLINE FOOTBALL', 'ALL RIGHTS RESERVED']) {
    setTextByValue(root, sample, '');
  }
}

function gfMultiply(a: number, b: number): number {
  let product = 0;
  for (let i = 0; i < 8; i += 1) {
    if ((b & 1) !== 0) product ^= a;
    const high = a & 0x80;
    a = (a << 1) & 0xff;
    if (high) a ^= 0x1d;
    b >>>= 1;
  }
  return product;
}

function reedSolomon(data: number[], degree: number): number[] {
  let generator = [1];
  let root = 1;
  for (let i = 0; i < degree; i += 1) {
    const next = Array(generator.length + 1).fill(0) as number[];
    generator.forEach((coefficient, index) => {
      next[index] = next[index]! ^ coefficient;
      next[index + 1] = next[index + 1]! ^ gfMultiply(coefficient, root);
    });
    generator = next;
    root = gfMultiply(root, 2);
  }
  const result = [...data, ...Array(degree).fill(0)] as number[];
  for (let i = 0; i < data.length; i += 1) {
    const factor = result[i]!;
    if (factor) generator.forEach((coefficient, index) => { result[i + index] = result[i + index]! ^ gfMultiply(coefficient, factor); });
  }
  return result.slice(data.length);
}

function qrVersion4L(value: string): boolean[][] {
  const bytes = new TextEncoder().encode(value);
  if (bytes.length > 78) throw new Error('The public match URL is too long to encode in this poster QR code.');
  const bits: number[] = [];
  const append = (number: number, count: number) => {
    for (let bit = count - 1; bit >= 0; bit -= 1) bits.push((number >>> bit) & 1);
  };
  append(0b0100, 4);
  append(bytes.length, 8);
  bytes.forEach((byte) => append(byte, 8));
  const capacity = 80 * 8;
  append(0, Math.min(4, capacity - bits.length));
  while (bits.length % 8) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((byte, bit) => (byte << 1) | bit, 0));
  for (let pad = 0; data.length < 80; pad += 1) data.push(pad % 2 === 0 ? 0xec : 0x11);
  const codewords = [...data, ...reedSolomon(data, 20)];
  const size = 33;
  const matrix: (boolean | null)[][] = Array.from({ length: size }, () => Array(size).fill(null));
  const finder = (cx: number, cy: number) => {
    for (let dy = -1; dy <= 7; dy += 1) for (let dx = -1; dx <= 7; dx += 1) {
      const x = cx + dx; const y = cy + dy;
      if (x >= 0 && x < size && y >= 0 && y < size) {
        matrix[y]![x] = dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6 &&
          (dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4));
      }
    }
  };
  finder(0, 0); finder(size - 7, 0); finder(0, size - 7);
  for (let i = 8; i < size - 8; i += 1) {
    matrix[6]![i] = i % 2 === 0;
    matrix[i]![6] = i % 2 === 0;
  }
  for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) {
    matrix[26 + dy]![26 + dx] = Math.max(Math.abs(dx), Math.abs(dy)) !== 1;
  }
  const format = (() => {
    const dataBits = 0b01000; // low error correction, mask 0
    let remainder = dataBits << 10;
    for (let bit = 14; bit >= 10; bit -= 1) if (((remainder >>> bit) & 1) !== 0) remainder ^= 0x537 << (bit - 10);
    return ((dataBits << 10) | remainder) ^ 0x5412;
  })();
  for (let i = 0; i <= 5; i += 1) matrix[i]![8] = ((format >>> i) & 1) !== 0;
  matrix[7]![8] = ((format >>> 6) & 1) !== 0;
  matrix[8]![8] = ((format >>> 7) & 1) !== 0;
  matrix[8]![7] = ((format >>> 8) & 1) !== 0;
  for (let i = 9; i < 15; i += 1) matrix[8]![14 - i] = ((format >>> i) & 1) !== 0;
  for (let i = 0; i < 8; i += 1) matrix[8]![size - 1 - i] = ((format >>> i) & 1) !== 0;
  for (let i = 8; i < 15; i += 1) matrix[size - 15 + i]![8] = ((format >>> i) & 1) !== 0;
  matrix[size - 8]![8] = true;

  const stream = codewords.flatMap((byte) => Array.from({ length: 8 }, (_, i) => (byte >>> (7 - i)) & 1));
  let bitIndex = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right -= 1;
    for (let vert = 0; vert < size; vert += 1) {
      const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
      for (let j = 0; j < 2; j += 1) {
        const x = right - j;
        if (matrix[y]![x] !== null) continue;
        const raw = stream[bitIndex++] ?? 0;
        matrix[y]![x] = (raw ^ (((x + y) % 2 === 0) ? 1 : 0)) !== 0;
      }
    }
  }
  return matrix.map((row) => row.map((cell) => Boolean(cell)));
}

function createQrGroup(root: Document, kind: PosterKind, publicUrl: string): void {
  const group = Array.from(root.querySelectorAll('g[transform]')).find((item) =>
    kind === 'matchday'
      ? item.getAttribute('transform') === 'translate(773 1060)'
      : item.getAttribute('transform') === 'translate(757 1042)',
  );
  if (!group) throw new Error('The QR placeholder was not found in the supplied poster template.');
  const frame = group.querySelector('g[fill="none"]')?.cloneNode(true);
  const matrix = qrVersion4L(publicUrl);
  const ns = 'http://www.w3.org/2000/svg';
  const origin = kind === 'matchday' ? 6 : 12.5;
  const moduleSize = 1;
  group.replaceChildren();
  const background = root.createElementNS(ns, 'rect');
  background.setAttribute('x', '0'); background.setAttribute('y', '0');
  background.setAttribute('width', kind === 'matchday' ? '44' : '58');
  background.setAttribute('height', kind === 'matchday' ? '44' : '58');
  background.setAttribute('fill', '#fff');
  group.append(background);
  const commands: string[] = [];
  matrix.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) commands.push(`M${origin + x * moduleSize} ${origin + y * moduleSize}h${moduleSize}v${moduleSize}h-${moduleSize}z`);
  }));
  const path = root.createElementNS(ns, 'path');
  path.setAttribute('d', commands.join(''));
  path.setAttribute('fill', kind === 'matchday' ? '#143324' : '#173a28');
  group.append(path);
  if (frame) group.append(frame);
}

export async function createPosterSvg(kind: PosterKind, data: PosterData): Promise<string> {
  const response = await fetch(TEMPLATE[kind], { cache: 'no-store' });
  if (!response.ok) throw new Error('Could not load the approved poster template.');
  const source = await response.text();
  const parsed = new DOMParser().parseFromString(source, 'image/svg+xml');
  if (parsed.querySelector('parsererror') || parsed.documentElement.localName !== 'svg') {
    throw new Error('The poster template could not be read as a valid SVG.');
  }
  const title = parsed.querySelector('title');
  if (title) {
    title.textContent = kind === 'matchday'
      ? `Matchday – ${data.home} vs ${data.away}`
      : `Full-Time – ${data.home} ${data.score?.home ?? ''}–${data.score?.away ?? ''} ${data.away}`;
  }
  if (kind === 'matchday') setMatchdayFields(parsed, data);
  else setFulltimeFields(parsed, data);
  createQrGroup(parsed, kind, data.publicUrl);
  return new XMLSerializer().serializeToString(parsed.documentElement);
}

export async function renderPosterPng(svg: string): Promise<Blob> {
  const imageUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const image = new Image();
    image.decoding = 'sync';
    image.src = imageUrl;
    await image.decode();
    await document.fonts.ready;
    const canvas = document.createElement('canvas');
    canvas.width = 3456;
    canvas.height = 4608;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('PNG rendering is not available in this browser.');
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('PNG export failed.')), 'image/png'));
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

export function posterFileName(kind: PosterKind, home: string, away: string): string {
  const slug = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `touchline-${kind}-${slug(home)}-vs-${slug(away)}.png`;
}

export async function createPosterPreview(kind: PosterKind, data: PosterData): Promise<string> {
  const svg = await createPosterSvg(kind, data);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
