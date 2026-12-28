// The same print series is used on the monitor, lightboxes and collectibles.
// Draw on demand so existing saves do not pay for a second sample room.
const prints = new Map<number, string>();
export function moonHarbor(index: number) {
  const key = index % 8;
  if (prints.has(key)) return prints.get(key)!;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 640;
  const g = canvas.getContext('2d')!;
  g.scale(1.25, 1.25);
  const gold = '#ffe4a4',
    paper = '#fff4dd',
    ink = '#183349';
  const sky = g.createLinearGradient(0, 0, 0, 450);
  const [top, bottom, sea] = [
    ['#10243f', '#549aa1', '#145370'],
    ['#175769', '#b9dec8', '#236176'],
    ['#384068', '#efa692', '#394873'],
    ['#20667b', '#83c9be', '#16536a'],
  ][key % 4];
  sky.addColorStop(0, top);
  sky.addColorStop(0.75, bottom);
  sky.addColorStop(1, sea);
  g.fillStyle = sky;
  g.fillRect(0, 0, 512, 512);
  function dot(x: number, y: number, r: number, c: string, h = r) {
    g.beginPath();
    g.ellipse(x, y, r, h, 0, 0, 2 * Math.PI);
    g.fillStyle = c;
    g.fill();
  }
  function path(data: string, c: string) {
    g.fillStyle = c;
    g.fill(new Path2D(data));
  }
  function star(x: number, y: number, r: number) {
    g.save();
    g.translate(x, y);
    g.scale(r, r);
    path('M0 -1.5 Q.08 -.08 1 0 Q.08 .08 0 1.5 Q-.08 .08 -1 0 Q-.08 -.08 0 -1.5', gold);
    g.restore();
  }
  for (let i = 1; i < 95; i++) {
    const x = (i * 331 + key * 37) % 505,
      y = (i * i * 147 + key * 113 + i * 92) % 312;
    if (i % 9 === 0) star(x, y, 4 + (i % 7));
    else dot(x, y, 0.7 + (i % 3) * 0.46, paper);
  }
  const landscape = key >= 5;
  const moonX = landscape ? 210 + key * 11 : 256;
  dot(moonX, 196, landscape ? 87 : 148, '#fff1bd25');
  dot(moonX, 196, landscape ? 72 : 136, gold);
  g.strokeStyle = gold;
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(moonX, 196, landscape ? 96 : 163, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.moveTo(0, 512);
    for (let x = 0; x <= 516; x += 4)
      g.lineTo(x, 284 + 36 * i + Math.sin(x * 0.009 + i * 3 + key) * 46 + Math.sin(x * 0.04 + i) * 7);
    g.lineTo(512, 512);
    g.fillStyle = [bottom, sea, ink][i];
    g.fill();
  }
  g.fillStyle = sea;
  g.fillRect(0, 366, 512, 146);
  for (let i = 0; i < 85; i++) {
    const y = 370 + i * 1.7;
    dot(moonX + Math.sin(i * 34) * (22 + i * 1.6), y, 4 + (i % 24), i % 3 ? gold : '#add8ce', 1.4);
    dot((i * 173) % 512, y, 8 + (i % 35), '#bbf9ef55', 1);
  }
  if (landscape) {
    g.save();
    g.translate(key === 5 ? 345 : 158, 344);
    path('M-26 0 L-14 -117 H14 L27 0', paper);
    path('M-20 -70 L17 -91 L20 -59 L-23 -38', '#d7664a');
    path('M-18 -117 V-152 L0 -171 L18 -152 V-117', ink);
    g.fillStyle = gold;
    g.fillRect(-11, -148, 22, 21);
    path('M-89 22 Q-6 -25 35 -4 L115 22', ink);
    g.restore();
    for (const x of [236, 287, 314]) {
      const y = 210 + Math.sin(x) * 18;
      g.fillStyle = ink;
      path('M' + x + ' ' + y + 'q7 -3 12 4 q6 -10 16 -7q-10 4 -16 13q-5 -6 -12 -10', ink);
    }
    star(365, 106, 12);
  } else {
    const fur = [paper, ink, '#d9874a', paper, ink][key],
      dark = fur === ink;
    g.save();
    g.translate(256, 260);
    g.rotate((key - 2) * 0.042);
    path('M-98 196 Q-93 41 0 49 Q98 48 100 196', fur);
    path(
      'M-130 -26 Q-133 -95 -106 -146 Q-78 -139 -39 -102 Q0 -111 39 -102 Q87 -144 110 -146 Q129 -112 128 -32 C162 121 -164 121 -130 -26',
      fur,
    );
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      path('M60 -95 L103 -126 L113 -65', dark ? '#b67975' : '#eeaf97');
      if (key === 3 && side < 0) dot(57, -30, 40, '#ce8148', 56);
      dot(54, -12, 13, dark ? gold : ink, 18);
      dot(51, -19, 4, paper);
      dot(82, 15, 16, '#ef9a8380', 8);
      g.strokeStyle = dark ? paper : ink;
      g.lineWidth = 3;
      g.stroke(new Path2D('M0 6 Q5 22 19 10 M94 0 L149 -10 M95 10 L146 19'));
      g.restore();
    }
    path('M-10 -1 Q0 -6 10 -1 L0 9', '#e48b72');
    path('M-93 67 Q0 98 90 67 L79 94 L0 139 L-85 95', key % 2 ? '#cf5e49' : '#237c81');
    star(0, 106, 15);
    star(0, -71, 13);
    g.restore();
    path('M0 408 Q256 496 512 408 V512 H0', ink);
    dot(192, 437, 32, fur, 17);
    dot(310, 437, 32, fur, 17);
  }
  const url = canvas.toDataURL('image/webp', 0.94);
  prints.set(key, url);
  return url;
}
