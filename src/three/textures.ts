import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createGrassTexture(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#7ba864';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle lawn mowing stripes
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,240,0.055)' : 'rgba(20,45,15,0.045)';
    ctx.fillRect(i * 64, 0, 64, 512);
  }

  // Soft organic speckling
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 3200; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 1 + rand() * 2.5;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(162, 200, 120, 0.16)' : 'rgba(72, 108, 54, 0.14)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(c, 16, 16, anisotropy);
}

export function createAsphaltTexture(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#535b66';
  ctx.fillRect(0, 0, 256, 256);
  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 2400; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const v = 65 + Math.floor(rand() * 38);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 6},0.35)`;
    ctx.fillRect(x, y, 2, 2);
  }
  return finalizeTexture(c, 6, 6, anisotropy);
}

export function createPavingTexture(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#e7dfd1';
  ctx.fillRect(0, 0, 256, 256);
  const step = 32;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const shade = ((x / step + y / step) % 2) * 6;
      ctx.fillStyle = `rgb(${232 - shade}, ${224 - shade}, ${209 - shade})`;
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
    }
  }
  return finalizeTexture(c, 6, 6, anisotropy);
}

export function createTerrazzoFloorTexture(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#ece6dc';
  ctx.fillRect(0, 0, 512, 512);
  // Subtle square floor tile seams
  ctx.strokeStyle = 'rgba(130, 120, 108, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  let seed = 8899;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const specks = ['#c6b8a2', '#9ea8b5', '#b98f70', '#ffffff'];
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = specks[Math.floor(rand() * specks.length)];
    ctx.globalAlpha = 0.22;
    ctx.fillRect(rand() * 512, rand() * 512, 2 + rand() * 3, 2 + rand() * 3);
  }
  ctx.globalAlpha = 1;
  return finalizeTexture(c, 4, 4, anisotropy);
}

export function createWoodPanelTexture(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512, 256);
  const tones = ['#d5b48c', '#c8a378', '#b99368', '#d9bc97', '#c19a70', '#d0ab82'];
  const panelW = 64;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = tones[i % tones.length];
    ctx.fillRect(i * panelW, 0, panelW, 256);
    ctx.fillStyle = 'rgba(70,45,20,0.22)';
    ctx.fillRect(i * panelW, 0, 2, 256);
    // Subtle wood grain lines
    ctx.fillStyle = 'rgba(255,245,230,0.08)';
    for (let g = 0; g < 6; g++) {
      ctx.fillRect(i * panelW + 8 + g * 8, 0, 2, 256);
    }
  }
  return finalizeTexture(c, 2, 1, anisotropy);
}

export function createSportsCourtTexture(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512, 300);
  // Bright amber-orange outer surround inspired by reference
  ctx.fillStyle = '#f5a623';
  ctx.fillRect(0, 0, 512, 300);

  // Subtle inner turf border
  ctx.fillStyle = '#5eb83b';
  ctx.fillRect(22, 22, 468, 256);

  // Alternating fresh lime turf stripes
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,230,0.08)' : 'rgba(20,65,10,0.06)';
    ctx.fillRect(22 + i * 58.5, 22, 58.5, 256);
  }

  // Crisp white court markings
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.strokeRect(32, 30, 448, 240);

  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(256, 30);
  ctx.lineTo(256, 270);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 150, 36, 0, Math.PI * 2);
  ctx.stroke();

  // Penalty boxes & arcs
  ctx.strokeRect(32, 92, 72, 116);
  ctx.strokeRect(408, 92, 72, 116);
  ctx.beginPath();
  ctx.arc(104, 150, 32, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(408, 150, 32, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createRoadDashTexture(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#6c747e';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle aggregate grain
  for (let i = 0; i < 600; i++) {
    const v = 96 + (i * 19) % 28;
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 6},0.22)`;
    ctx.fillRect((i * 53) % 256, (i * 97) % 256, 3, 3);
  }
  // Crisp white edge lines
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(10, 0, 6, 256);
  ctx.fillRect(240, 0, 6, 256);
  // Center dashed line
  ctx.fillRect(123, 18, 10, 88);
  ctx.fillRect(123, 146, 10, 88);
  return finalizeTexture(c, 1, 5, anisotropy);
}

export function createCrosswalkTexture(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 128);
  ctx.fillStyle = '#6c747e';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#f8fafc';
  for (let i = 0; i < 7; i++) {
    ctx.fillRect(12 + i * 35, 16, 20, 96);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createStripedAwningTexture(primary: string, secondary = '#ffffff'): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 128);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? primary : secondary;
    ctx.fillRect(i * 32, 0, 32, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBillboardTexture(
  line1: string,
  line2: string,
  bgColor: string,
  fgColor = '#ffffff',
  vertical = false,
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(vertical ? 192 : 512, vertical ? 448 : 224);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle crisp inner frame
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);

  ctx.fillStyle = fgColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (vertical) {
    ctx.save();
    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(line1, 0, -22);
    ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(line2, 0, 22);
    ctx.restore();
  } else {
    ctx.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(line1, c.width / 2, line2 ? 84 : 112);
    if (line2) {
      ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(line2, c.width / 2, 148);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createClockTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fdfcf8';
  ctx.beginPath();
  ctx.arc(128, 128, 106, 0, Math.PI * 2);
  ctx.fill();

  // Hour ticks
  ctx.strokeStyle = '#1e293b';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.lineWidth = i % 3 === 0 ? 7 : 4;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 80, 128 + Math.sin(a) * 80);
    ctx.lineTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96);
    ctx.stroke();
  }
  // Clock hands (10:10)
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(86, 94);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(182, 86);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createNoticeBoardTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 160);
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 0, 256, 160);
  const flyers = [
    [16, 18, 48, 62, '#fde047'],
    [76, 20, 52, 58, '#ffffff'],
    [140, 16, 44, 68, '#93c5fd'],
    [196, 22, 44, 54, '#fda4af'],
    [24, 92, 58, 52, '#a7f3d0'],
    [94, 88, 66, 56, '#fed7aa'],
    [172, 92, 62, 52, '#ddd6fe'],
  ] as const;
  flyers.forEach(([x, y, w, h, col]) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(30,41,59,0.22)';
    ctx.fillRect(x + 6, y + 10, w - 12, 5);
    ctx.fillRect(x + 6, y + 22, w - 16, 3);
    ctx.fillRect(x + 6, y + 31, w - 14, 3);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyGradientTexture(topHex: string, bottomHex: string): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(64, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.55, bottomHex);
  grad.addColorStop(1, '#f4fbf5');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSignTexture(
  title: string,
  subtitle?: string,
  bg = '#f8f5ef',
  fg = '#1e293b',
  accent = '#2563eb',
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512, 128);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 10);
  ctx.fillRect(0, 118, 512, 10);

  ctx.fillStyle = fg;
  ctx.font = 'bold 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, subtitle ? 52 : 66);

  if (subtitle) {
    ctx.fillStyle = '#475569';
    ctx.font = '600 20px "DM Sans", system-ui, sans-serif';
    ctx.fillText(subtitle, 256, 90);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSmartboardTexture(
  roomNumber: string,
  subject: string | null,
  statusText: string,
  isOccupied: boolean,
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(640, 320);

  // Clean presentation background
  ctx.fillStyle = isOccupied ? '#f8fafc' : '#f1f5f9';
  ctx.fillRect(0, 0, 640, 320);

  // Header strip
  ctx.fillStyle = isOccupied ? '#1e3a8a' : '#0f766e';
  ctx.fillRect(0, 0, 640, 48);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Room ${roomNumber}  ·  ${isOccupied ? 'Lecture in Session' : 'Standby'}`, 24, 24);

  if (isOccupied && subject) {
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(subject.slice(0, 34), 28, 92);

    // Simple visual lecture diagram bars
    ctx.fillStyle = '#dbeafe';
    ctx.fillRect(28, 126, 280, 148);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(58, 210, 36, 48);
    ctx.fillStyle = '#6366f1';
    ctx.fillRect(114, 178, 36, 80);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(170, 160, 36, 98);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(226, 146, 36, 112);

    // Bullet notes
    ctx.fillStyle = '#334155';
    ctx.font = '500 18px "DM Sans", system-ui, sans-serif';
    ctx.fillText('1. Core Concept & Architecture', 332, 148);
    ctx.fillText('2. Worked Example & Analysis', 332, 184);
    ctx.fillText('3. Interactive Q&A Session', 332, 220);
    ctx.fillText('4. Summary & Next Assignment', 332, 256);
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 30px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Classroom Available', 320, 145);
    ctx.fillStyle = '#475569';
    ctx.font = '500 20px "DM Sans", system-ui, sans-serif';
    ctx.fillText(statusText, 320, 190);
    ctx.fillStyle = '#0f766e';
    ctx.font = '600 17px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Arunachala College of Engineering for Women', 320, 240);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createRoomDoorPlate(roomNumber: string, statusHex: string): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 96);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = statusHex;
  ctx.fillRect(0, 0, 22, 96);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 92);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 42px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(roomNumber, 138, 50);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(20, 32, 48, 0.36)');
  grad.addColorStop(0.55, 'rgba(20, 32, 48, 0.14)');
  grad.addColorStop(1, 'rgba(20, 32, 48, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createBuildingPinSprite(label: string, color: string): THREE.Sprite {
  const [c, ctx] = createCanvas(384, 96);
  ctx.clearRect(0, 0, 384, 96);

  // Soft rounded shadow pill for clear floating building identification
  ctx.fillStyle = 'rgba(255, 253, 249, 0.96)';
  ctx.beginPath();
  ctx.roundRect(12, 14, 360, 68, 34);
  ctx.fill();
  ctx.strokeStyle = 'rgba(24, 34, 48, 0.12)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Left color swatch badge
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(52, 48, 20, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.slice(0, 1).toUpperCase(), 52, 49);

  ctx.fillStyle = '#182230';
  ctx.font = 'bold 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, 86, 49);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(11.5, 2.875, 1);
  sprite.renderOrder = 20;
  return sprite;
}
