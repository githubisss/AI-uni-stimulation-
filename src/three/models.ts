import * as THREE from 'three';
import type { Building, Room, RoomStatus } from '../types/campus';
import {
  createBillboardTexture,
  createBuildingPinSprite,
  createClockTexture,
  createNoticeBoardTexture,
  createRoomDoorPlate,
  createSignTexture,
  createSportsCourtTexture,
  createStripedAwningTexture,
} from './textures';

export const STATUS_COLORS: Record<RoomStatus, string> = {
  available: '#16a34a',
  partial: '#d97706',
  occupied: '#dc2626',
  reserved: '#7c3aed',
};

export const FLOOR_HEIGHT = 4.1;

/**
 * Iconic white circular campus landmark pavilion at the heart of the courtyard.
 */
export function createCircularLandmark(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'circular_landmark';

  const whiteMarble = new THREE.MeshStandardMaterial({ color: '#f9f8f5', roughness: 0.34, metalness: 0.04 });
  const creamStone = new THREE.MeshStandardMaterial({ color: '#ece5d8', roughness: 0.72, metalness: 0.0 });
  const lawnMat = new THREE.MeshStandardMaterial({ color: '#78bf4e', roughness: 0.88, flatShading: true });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#4fc7e3',
    roughness: 0.14,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e0ad3e', roughness: 0.24, metalness: 0.82 });

  // Outer stepped circular plaza
  const outerBase = new THREE.Mesh(new THREE.CylinderGeometry(11.4, 12.2, 0.28, 40), creamStone);
  outerBase.position.y = 0.14;
  outerBase.receiveShadow = true;
  g.add(outerBase);

  // Manicured bright lime grass ring
  const grassRing = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.4, 0.38, 36), lawnMat);
  grassRing.position.y = 0.22;
  grassRing.receiveShadow = true;
  g.add(grassRing);

  // Crisp low-poly flower clusters around the lawn ring
  const flowerColors = ['#fb7185', '#facc15', '#ffffff', '#a78bfa', '#38bdf8'];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const f = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.36, 0),
      new THREE.MeshStandardMaterial({
        color: flowerColors[i % flowerColors.length],
        roughness: 0.78,
        flatShading: true,
      }),
    );
    f.position.set(Math.cos(a) * 8.15, 0.5, Math.sin(a) * 8.15);
    f.scale.y = 0.7;
    g.add(f);
  }

  // Shallow circular reflecting pool
  const poolRim = new THREE.Mesh(new THREE.TorusGeometry(6.3, 0.4, 10, 40), whiteMarble);
  poolRim.rotation.x = Math.PI / 2;
  poolRim.position.y = 0.58;
  poolRim.castShadow = true;
  poolRim.receiveShadow = true;
  g.add(poolRim);

  const water = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.1, 0.38, 40), waterMat);
  water.position.y = 0.38;
  water.receiveShadow = true;
  g.add(water);

  // Stepped circular white podium inside pool
  const podium1 = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.4, 0.58, 28), whiteMarble);
  podium1.position.y = 0.66;
  podium1.castShadow = true;
  podium1.receiveShadow = true;
  g.add(podium1);

  const podium2 = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.36, 28), whiteMarble);
  podium2.position.y = 1.08;
  podium2.castShadow = true;
  g.add(podium2);

  // 8 classical white columns supporting the circular rotunda ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const colGroup = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.5, 10), whiteMarble);
    shaft.position.y = 2.95;
    shaft.castShadow = true;
    colGroup.add(shaft);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.24, 0.28, 10), whiteMarble);
    cap.position.y = 4.75;
    colGroup.add(cap);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.22, 10), whiteMarble);
    base.position.y = 1.3;
    colGroup.add(base);

    colGroup.position.set(Math.cos(a) * 2.75, 0, Math.sin(a) * 2.75);
    g.add(colGroup);
  }

  // Entablature ring
  const entablature = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.4, 0.62, 32), whiteMarble);
  entablature.position.y = 5.15;
  entablature.castShadow = true;
  g.add(entablature);

  // Gold accent ring band
  const goldBand = new THREE.Mesh(new THREE.TorusGeometry(3.52, 0.09, 8, 36), goldMat);
  goldBand.rotation.x = Math.PI / 2;
  goldBand.position.y = 5.45;
  g.add(goldBand);

  // Sculpted white dome
  const domePoints: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const ang = t * (Math.PI / 2);
    domePoints.push(new THREE.Vector2(Math.cos(ang) * 3.1, Math.sin(ang) * 2.55));
  }
  const dome = new THREE.Mesh(new THREE.LatheGeometry(domePoints, 28), whiteMarble);
  dome.position.y = 5.4;
  dome.castShadow = true;
  g.add(dome);

  // Finial spire
  const spireBase = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), goldMat);
  spireBase.position.y = 8.15;
  g.add(spireBase);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.35, 10), goldMat);
  spire.position.y = 8.95;
  g.add(spire);

  // Central inner globe sculpture
  const globePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 1.4, 12), whiteMarble);
  globePedestal.position.y = 1.9;
  g.add(globePedestal);
  const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 1), goldMat);
  globe.position.y = 2.95;
  g.add(globe);

  return g;
}

/**
 * Stylized low-poly faceted tropical tree (inspired directly by reference diorama).
 */
export function createFacetedTree(scale = 1, variant = 0): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#7c5c3e', roughness: 0.92, flatShading: true });
  const greens = ['#7ec845', '#58a83e', '#97d354', '#3d8f44'];
  const c1 = greens[variant % greens.length];
  const c2 = greens[(variant + 1) % greens.length];

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 3.0, 6), trunkMat);
  trunk.position.y = 1.5;
  trunk.castShadow = true;
  g.add(trunk);

  if (variant % 3 === 0) {
    // Tall vibrant single-crown icosahedron tree
    const crown = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.15, 0),
      new THREE.MeshStandardMaterial({ color: c1, roughness: 0.84, flatShading: true }),
    );
    crown.position.y = 4.35;
    crown.scale.set(1.0, 1.18, 1.0);
    crown.castShadow = true;
    crown.receiveShadow = true;
    g.add(crown);
  } else if (variant % 3 === 1) {
    // Twin-puff stylized deciduous tree
    const main = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.9, 0),
      new THREE.MeshStandardMaterial({ color: c1, roughness: 0.84, flatShading: true }),
    );
    main.position.set(0, 4.1, 0);
    main.castShadow = true;
    main.receiveShadow = true;
    g.add(main);

    const side = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.25, 0),
      new THREE.MeshStandardMaterial({ color: c2, roughness: 0.84, flatShading: true }),
    );
    side.position.set(1.15, 3.65, 0.45);
    side.castShadow = true;
    g.add(side);
  } else {
    // Crisp layered low-poly conifer / ashoka tree
    const tier1 = new THREE.Mesh(
      new THREE.ConeGeometry(1.85, 3.2, 6),
      new THREE.MeshStandardMaterial({ color: '#428e45', roughness: 0.85, flatShading: true }),
    );
    tier1.position.y = 3.2;
    tier1.castShadow = true;
    g.add(tier1);

    const tier2 = new THREE.Mesh(
      new THREE.ConeGeometry(1.38, 2.8, 6),
      new THREE.MeshStandardMaterial({ color: '#61ae42', roughness: 0.85, flatShading: true }),
    );
    tier2.position.y = 4.85;
    tier2.castShadow = true;
    g.add(tier2);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Stylized tropical coconut palm tree with curved ringed trunk and arched fronds.
 */
export function createCoconutTree(height = 9.5, lean = 0.25): THREE.Group {
  const g = new THREE.Group();

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(lean * 1.4, height * 0.35, lean * 0.6),
    new THREE.Vector3(lean * 2.5, height * 0.72, lean * 1.0),
    new THREE.Vector3(lean * 3.1, height, lean * 1.15),
  ]);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#a17a52', roughness: 0.9, flatShading: true });
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.26, 6, false), trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const top = trunkCurve.getPoint(1);
  const crown = new THREE.Group();
  crown.position.copy(top);

  const coconutMat = new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.85, flatShading: true });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const nut = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), coconutMat);
    nut.position.set(Math.cos(a) * 0.3, -0.25, Math.sin(a) * 0.3);
    crown.add(nut);
  }

  const frondMat = new THREE.MeshStandardMaterial({
    color: '#5fb543',
    roughness: 0.76,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  frondShape.quadraticCurveTo(1.5, 0.56, 3.7, 0);
  frondShape.quadraticCurveTo(1.5, -0.56, 0, 0);
  const frondGeo = new THREE.ShapeGeometry(frondShape, 5);
  const pos = frondGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, -(x * x) * 0.14);
  }
  frondGeo.computeVertexNormals();

  const frondCount = 8;
  for (let i = 0; i < frondCount; i++) {
    const f = new THREE.Mesh(frondGeo, frondMat);
    f.rotation.order = 'YXZ';
    f.rotation.y = (i / frondCount) * Math.PI * 2;
    f.rotation.x = Math.PI / 2 - 0.18 - (i % 2) * 0.25;
    f.castShadow = true;
    crown.add(f);
  }

  g.add(crown);
  return g;
}

/**
 * Charming low-poly miniature campus student for bustling outdoor diorama life.
 */
const MINI_SHIRTS = ['#ef4444', '#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316', '#facc15'];
const MINI_SKIN = ['#e0ac69', '#c68642', '#d49a6a', '#f1c27d', '#b97745'];

export function createMiniStudent(seed: number): THREE.Group {
  const g = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({
    color: MINI_SHIRTS[seed % MINI_SHIRTS.length],
    roughness: 0.72,
    flatShading: true,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: seed % 2 === 0 ? '#1e293b' : '#3b5b92',
    roughness: 0.8,
    flatShading: true,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: MINI_SKIN[(seed * 3) % MINI_SKIN.length],
    roughness: 0.75,
    flatShading: true,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.7, flatShading: true });

  // Legs
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), pantsMat);
  leftLeg.position.set(-0.1, 0.28, 0);
  leftLeg.name = 'leg_l';
  leftLeg.castShadow = true;
  g.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), pantsMat);
  rightLeg.position.set(0.1, 0.28, 0);
  rightLeg.name = 'leg_r';
  rightLeg.castShadow = true;
  g.add(rightLeg);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), shirtMat);
  torso.position.y = 0.84;
  torso.castShadow = true;
  g.add(torso);

  // Backpack on half the students
  if (seed % 2 === 0) {
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.36, 0.16),
      new THREE.MeshStandardMaterial({ color: seed % 4 === 0 ? '#f59e0b' : '#0ea5e9', flatShading: true }),
    );
    pack.position.set(0, 0.86, -0.18);
    g.add(pack);
  }

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.28), skinMat);
  head.position.y = 1.3;
  head.castShadow = true;
  g.add(head);

  // Hair cap
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.14, 0.31), hairMat);
  hair.position.y = 1.44;
  g.add(hair);

  g.scale.setScalar(1.18);
  return g;
}

/**
 * Sidewalk props: benches, streetlamps, recycling bins, notice board, bike rack, flower planters.
 */
export function createParkBench(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#c48f5a', roughness: 0.72, flatShading: true });
  const iron = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.6 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.56), wood);
  seat.position.y = 0.48;
  seat.castShadow = true;
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.46, 0.08), wood);
  back.position.set(0, 0.82, -0.24);
  back.rotation.x = -0.18;
  back.castShadow = true;
  g.add(back);
  [-0.78, 0.78].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.52), iron);
    leg.position.set(lx, 0.24, 0);
    g.add(leg);
  });
  return g;
}

export function createStreetLamp(): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.6, roughness: 0.38 });
  const globeMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde68a', emissiveIntensity: 0.55 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.45, 8), poleMat);
  base.position.y = 0.225;
  g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.1, 8), poleMat);
  pole.position.y = 2.4;
  pole.castShadow = true;
  g.add(pole);
  const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), globeMat);
  globe.position.y = 4.58;
  g.add(globe);
  return g;
}

export function createRecycleBins(): THREE.Group {
  const g = new THREE.Group();
  const colors = ['#16a34a', '#eab308', '#ef4444'];
  colors.forEach((c, i) => {
    const bin = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.88, 0.55),
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, flatShading: true }),
    );
    bin.position.set((i - 1) * 0.7, 0.44, 0);
    bin.castShadow = true;
    g.add(bin);
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.12, 0.6),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 }),
    );
    lid.position.set((i - 1) * 0.7, 0.92, 0);
    g.add(lid);
  });
  return g;
}

export function createNoticeBoard(): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5 });
  [-1.05, 1.05].forEach((x) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6), frameMat);
    post.position.set(x, 1.1, 0);
    post.castShadow = true;
    g.add(post);
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.28, 0.12), frameMat);
  board.position.y = 1.55;
  board.castShadow = true;
  g.add(board);
  const paperTex = createNoticeBoardTexture();
  const paperMat = new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.7 });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.08), paperMat);
  front.position.set(0, 1.55, 0.07);
  g.add(front);
  const back = front.clone();
  back.rotation.y = Math.PI;
  back.position.z = -0.07;
  g.add(back);
  return g;
}

export function createFlowerPlanter(): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 0.52, 0.75),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.75, flatShading: true }),
  );
  box.position.y = 0.26;
  box.castShadow = true;
  g.add(box);
  const bushColors = ['#58a83e', '#facc15', '#fb7185', '#7ec845'];
  for (let i = 0; i < 4; i++) {
    const bush = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: bushColors[i], roughness: 0.8, flatShading: true }),
    );
    bush.position.set(-0.62 + i * 0.42, 0.65, 0);
    g.add(bush);
  }
  return g;
}

export function createBikeRack(): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.3 });
  const bikeColors = ['#06b6d4', '#f97316', '#ec4899'];
  for (let i = 0; i < 3; i++) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 10, Math.PI), frameMat);
    hoop.position.set((i - 1) * 0.9, 0.05, 0);
    g.add(hoop);
    // Tiny stylized bicycle
    const bColor = new THREE.MeshStandardMaterial({ color: bikeColors[i], roughness: 0.4, metalness: 0.3 });
    const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 6, 10), new THREE.MeshStandardMaterial({ color: '#1e293b' }));
    w1.position.set((i - 1) * 0.9, 0.28, 0.45);
    w1.rotation.y = Math.PI / 2;
    g.add(w1);
    const w2 = w1.clone();
    w2.position.z = -0.35;
    g.add(w2);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.85), bColor);
    bar.position.set((i - 1) * 0.9, 0.56, 0.05);
    g.add(bar);
  }
  return g;
}

/**
 * Charming corner campus Bookshop Pavilion with striped teal awning & giant 3D books on roof!
 */
export function createBookshopPavilion(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 4.4, 7.6),
    new THREE.MeshStandardMaterial({ color: '#f8f7f3', roughness: 0.65 }),
  );
  body.position.y = 2.2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Glass storefront
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 2.35, 0.2),
    new THREE.MeshPhysicalMaterial({ color: '#4589b0', roughness: 0.12, metalness: 0.2, clearcoat: 0.9 }),
  );
  glass.position.set(0, 1.35, 3.82);
  g.add(glass);

  // Striped teal/white awning
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.18, 2.35),
    new THREE.MeshStandardMaterial({ map: createStripedAwningTexture('#0d9488', '#ffffff'), roughness: 0.55 }),
  );
  awning.position.set(0, 2.75, 4.75);
  awning.rotation.x = 0.28;
  awning.castShadow = true;
  g.add(awning);

  // Signage bar
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 1.15, 0.35),
    new THREE.MeshStandardMaterial({ map: createBillboardTexture('BOOKSHOP', 'CAMPUS STORE', '#0f766e') }),
  );
  sign.position.set(0, 4.9, 3.5);
  sign.castShadow = true;
  g.add(sign);

  // Giant whimsical 3D row of books on top of the roof (from reference!)
  const bookSpecs = [
    ['#0d9488', 0],
    ['#2dd4bf', 1],
    ['#1e3a8a', 2],
    ['#0284c7', 3],
  ] as const;
  bookSpecs.forEach(([col, idx]) => {
    const bk = new THREE.Group();
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 3.6, 3.1),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, flatShading: true }),
    );
    cover.position.y = 1.8;
    cover.castShadow = true;
    bk.add(cover);
    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 3.4, 2.86),
      new THREE.MeshStandardMaterial({ color: '#fef9e7', roughness: 0.85 }),
    );
    pages.position.set(0, 1.8, 0.14);
    bk.add(pages);
    bk.position.set(-2.4 + idx * 1.6, 4.4, -0.35);
    g.add(bk);
  });

  return g;
}

/**
 * Iconic miniature graduation-cap monument pavilion inspired directly by reference image!
 */
export function createGradCapPavilion(): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: '#edeae4', roughness: 0.65 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.5 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(6.2, 4.5, 6.2), baseMat);
  body.position.y = 2.25;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.45, 6.8), trimMat);
  roof.position.y = 4.7;
  g.add(roof);

  // Giant stylized blue & gold graduation cap sculpture
  const capBlue = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.42, flatShading: true });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.25, metalness: 0.65 });

  const skull = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.85, 1.35, 12), capBlue);
  skull.position.y = 5.6;
  skull.castShadow = true;
  g.add(skull);

  const board = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.24, 4.6), capBlue);
  board.position.y = 6.32;
  board.rotation.y = Math.PI / 4;
  board.castShadow = true;
  g.add(board);

  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.28, 10), goldMat);
  button.position.y = 6.5;
  g.add(button);

  const cord = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 2.3), goldMat);
  cord.position.set(0.85, 6.46, 0.85);
  cord.rotation.y = -Math.PI / 4;
  g.add(cord);

  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, 1.15, 8), goldMat);
  tassel.position.set(1.75, 5.85, 1.75);
  g.add(tassel);

  return g;
}

/**
 * Stylized yellow & cream Indian college bus parked at the campus bus bay.
 */
export function createCollegeBus(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#f5b82e', roughness: 0.42, metalness: 0.1 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.45 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#2c4a66',
    roughness: 0.12,
    metalness: 0.3,
    clearcoat: 0.9,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#242933', roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.25, metalness: 0.8 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.35, 8.2), bodyMat);
  chassis.position.y = 1.65;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.24, 7.9),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 }),
  );
  roof.position.y = 2.94;
  g.add(roof);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.32, 8.24), stripeMat);
  stripe.position.y = 1.32;
  g.add(stripe);

  const winL = new THREE.Mesh(new THREE.BoxGeometry(2.53, 0.82, 6.8), glassMat);
  winL.position.set(0, 2.15, -0.1);
  g.add(winL);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.05, 0.12), glassMat);
  windshield.position.set(0, 2.08, 4.1);
  g.add(windshield);

  const wheelCoords: Array<[number, number]> = [
    [-1.22, 2.55],
    [1.22, 2.55],
    [-1.22, -2.35],
    [1.22, -2.35],
  ];
  wheelCoords.forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.34, 12), wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.5, wz);
    wheel.castShadow = true;
    g.add(wheel);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.36, 8), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 0.5, wz);
    g.add(rim);
  });

  return g;
}

/**
 * Grand arched campus entrance gate inspired directly by reference image ("ARUNACHALA").
 */
export function createEntranceArch(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#f3eee4', roughness: 0.55, flatShading: true });
  const accentMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.48 });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 0.65 });

  [-7.2, 7.2].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 6.2, 2.2), stoneMat);
    pillar.position.set(px, 3.1, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    g.add(pillar);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.5, 2.7), accentMat);
    cap.position.set(px, 6.42, 0);
    g.add(cap);

    // Classic spherical gate finial lamp
    const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), lampMat);
    globe.position.set(px, 7.1, 0);
    g.add(globe);
  });

  // Curved overhead arch beam
  const beam = new THREE.Mesh(new THREE.BoxGeometry(17.4, 1.9, 1.8), stoneMat);
  beam.position.set(0, 5.75, 0);
  beam.castShadow = true;
  g.add(beam);

  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(18.2, 0.42, 2.4), accentMat);
  roofTrim.position.set(0, 6.85, 0);
  g.add(roofTrim);

  // Bold signage board front & back
  const signTex = createSignTexture(
    'ARUNACHALA COLLEGE',
    'OF ENGINEERING FOR WOMEN',
    '#1e293b',
    '#facc15',
    '#facc15',
  );
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 });
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(11.8, 2.05), signMat);
  signFront.position.set(0, 5.75, 0.94);
  g.add(signFront);

  const signBack = signFront.clone();
  signBack.rotation.y = Math.PI;
  signBack.position.z = -0.94;
  g.add(signBack);

  // Guard booth
  const booth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.6, 2.8), stoneMat);
  booth.position.set(10.8, 1.3, 0.2);
  booth.castShadow = true;
  g.add(booth);
  const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.3, 3.4), accentMat);
  boothRoof.position.set(10.8, 2.75, 0.2);
  g.add(boothRoof);

  return g;
}

/**
 * Upgraded Sports Arena with bright orange-bordered green/lime pitch, twin white-canopy stadium bleachers,
 * goalposts, orange training cones, and active players (directly inspired by reference!).
 */
export function createSportsArea(): THREE.Group {
  const g = new THREE.Group();
  const courtTex = createSportsCourtTexture();
  const court = new THREE.Mesh(
    new THREE.PlaneGeometry(25, 14.8),
    new THREE.MeshStandardMaterial({ map: courtTex, roughness: 0.72 }),
  );
  court.rotation.x = -Math.PI / 2;
  court.position.y = 0.09;
  court.receiveShadow = true;
  g.add(court);

  // Goals on east/west ends
  const goalMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.38 });
  [-11.2, 11.2].forEach((gx) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 3.8), goalMat);
    bar.position.set(gx, 2.0, 0);
    g.add(bar);
    [-1.8, 1.8].forEach((gz) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.0, 0.18), goalMat);
      post.position.set(gx, 1.0, gz);
      g.add(post);
    });
  });

  // Orange training cones on pitch
  const coneMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.5, flatShading: true });
  [
    [-3.5, -2.2],
    [-1.2, 1.8],
    [1.8, -1.6],
    [3.8, 2.2],
    [0, 0.3],
  ].forEach(([cx, cz]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 6), coneMat);
    cone.position.set(cx, 0.36, cz);
    g.add(cone);
  });

  // Active players on court
  const players: Array<[number, number, number]> = [
    [-6.2, 0.4, 21],
    [-2.8, -3.1, 22],
    [2.4, 2.8, 23],
    [6.5, -1.2, 24],
    [0.5, -0.4, 25],
  ];
  players.forEach(([px, pz, seed]) => {
    const p = createMiniStudent(seed);
    p.position.set(px, 0.09, pz);
    p.rotation.y = (seed * 1.4) % (Math.PI * 2);
    g.add(p);
  });

  // Twin Angled White-Canopy Stadium Bleachers!
  const stepMat = new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.72, flatShading: true });
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42, flatShading: true });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.6, roughness: 0.35 });

  const buildStand = (w: number, x: number, z: number, rotY: number) => {
    const stand = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(w, 0.75 * (i + 1), 1.05), stepMat);
      step.position.set(0, 0.375 * (i + 1), -i * 1.05);
      step.castShadow = true;
      step.receiveShadow = true;
      stand.add(step);
    }
    // Back wall
    const back = new THREE.Mesh(new THREE.BoxGeometry(w, 4.4, 0.35), stepMat);
    back.position.set(0, 2.2, -3.95);
    back.castShadow = true;
    stand.add(back);
    // Support columns
    [-w / 2 + 0.6, 0, w / 2 - 0.6].forEach((sx) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.5, 6), steelMat);
      p.position.set(sx, 5.2, -3.8);
      stand.add(p);
    });
    // Crisp cantilevered white roof canopy
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.28, 5.4), canopyMat);
    roof.position.set(0, 6.25, -1.8);
    roof.rotation.x = -0.22;
    roof.castShadow = true;
    stand.add(roof);

    stand.position.set(x, 0.04, z);
    stand.rotation.y = rotY;
    g.add(stand);
  };

  buildStand(21, 0, -8.8, 0);

  return g;
}

function addRooftopAC(parent: THREE.Group, x: number, y: number, z: number) {
  const unit = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.95, 1.1),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.45, flatShading: true }),
  );
  unit.position.set(x, y + 0.475, z);
  unit.castShadow = true;
  parent.add(unit);

  const fan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 0.08, 10),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 }),
  );
  fan.rotation.x = Math.PI / 2;
  fan.position.set(x - 0.32, y + 0.48, z + 0.57);
  parent.add(fan);
}

export interface BuildingRig {
  group: THREE.Group;
  exteriorGroup: THREE.Group;
  interiorGroup: THREE.Group;
  hitBox: THREE.Mesh;
  pinSprite: THREE.Sprite;
  roofGroup: THREE.Group;
  highlightRing: THREE.Mesh;
  floorGroups: Map<number, THREE.Group>;
  roomMeshes: Map<string, { box: THREE.Mesh; statusStrip: THREE.Mesh; beacon: THREE.Mesh }>;
  setRoomStatusColor: (roomId: string, status: RoomStatus, highlighted: boolean) => void;
  setCutawayProgress: (t: number, activeFloor: number | null) => void;
}

const BUILDING_BILLBOARD_META: Record<string, { l1: string; l2: string; bg: string; awning: string; vertical?: boolean }> = {
  'main-academic': { l1: 'MAIN BLOCK', l2: 'ARUNACHALA COLLEGE', bg: '#2563eb', awning: '#2563eb' },
  'cse-it': { l1: 'CS & IT LABS', l2: 'INNOVATION WING', bg: '#7c3aed', awning: '#7c3aed', vertical: true },
  'ece-eee': { l1: 'ECE & EEE', l2: 'ELECTRONICS', bg: '#0d9488', awning: '#0d9488', vertical: true },
  'science-humanities': { l1: 'SCIENCES', l2: 'FIRST YEAR BLOCK', bg: '#ea580c', awning: '#f59e0b' },
  'library-centre': { l1: 'LIBRARY', l2: 'SEMINAR CENTRE', bg: '#0284c7', awning: '#0ea5e9' },
};

/**
 * Modular multi-storey building with bold diorama signage, awnings, clock, rooftop sculptures,
 * AND seamless exterior -> architectural cutaway transition with clickable per-floor rooms!
 */
export function createCampusBuilding(building: Building, rooms: Room[]): BuildingRig {
  const group = new THREE.Group();
  group.position.set(building.position[0], building.position[1], building.position[2]);
  group.rotation.y = building.rotationY;
  group.name = `building_${building.id}`;

  const [w, d] = building.size;
  const totalH = building.floors * FLOOR_HEIGHT;
  const meta = BUILDING_BILLBOARD_META[building.id] ?? {
    l1: building.shortName.toUpperCase(),
    l2: building.code,
    bg: building.pinColor,
    awning: building.pinColor,
  };

  const wallMat = new THREE.MeshStandardMaterial({
    color: building.wallColor,
    roughness: 0.68,
    transparent: true,
    opacity: 1,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: building.accentColor,
    roughness: 0.52,
    transparent: true,
    opacity: 1,
  });
  const slabMat = new THREE.MeshStandardMaterial({
    color: '#e6e2da',
    roughness: 0.68,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: building.roofColor,
    roughness: 0.72,
    transparent: true,
    opacity: 1,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#5fa4cc',
    roughness: 0.12,
    metalness: 0.25,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.9,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45, transparent: true, opacity: 1 });

  // Ground plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 1.8, 0.36, d + 1.8), slabMat);
  plinth.position.y = 0.18;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Subtle selection / AI highlight footprint ring
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#3b82f6',
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const highlightRing = new THREE.Mesh(new THREE.PlaneGeometry(w + 4.0, d + 4.0), ringMat);
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.09;
  group.add(highlightRing);

  // --- EXTERIOR SHELL ---
  const exteriorGroup = new THREE.Group();
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, 0.45), wallMat);
  frontWall.position.set(0, totalH / 2 + 0.36, d / 2 - 0.22);
  frontWall.castShadow = true;
  frontWall.receiveShadow = true;
  exteriorGroup.add(frontWall);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, 0.45), wallMat);
  backWall.position.set(0, totalH / 2 + 0.36, -d / 2 + 0.22);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  exteriorGroup.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, totalH, d), wallMat);
  leftWall.position.set(-w / 2 + 0.22, totalH / 2 + 0.36, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  exteriorGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, totalH, d), wallMat);
  rightWall.position.set(w / 2 - 0.22, totalH / 2 + 0.36, 0);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  exteriorGroup.add(rightWall);

  // Crisp framed windows + projecting sunshades per floor
  const windowCols = Math.max(4, Math.floor(w / 4.2));
  const winW = 2.45;
  const winH = 1.95;
  for (let f = 0; f < building.floors; f++) {
    const fy = 0.36 + f * FLOOR_HEIGHT;
    const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, 0.42, d + 0.55), accentMat);
    band.position.y = fy + FLOOR_HEIGHT;
    band.castShadow = true;
    exteriorGroup.add(band);

    for (let c = 0; c < windowCols; c++) {
      const wx = -w / 2 + (w / windowCols) * (c + 0.5);
      // White window frame surround (gives that charming diorama pop!)
      const frame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.28, winH + 0.28, 0.16), frameMat);
      frame.position.set(wx, fy + 2.12, d / 2 + 0.02);
      exteriorGroup.add(frame);

      const wf = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.2), glassMat);
      wf.position.set(wx, fy + 2.12, d / 2 + 0.05);
      exteriorGroup.add(wf);

      // Cute center mullion
      const mul = new THREE.Mesh(new THREE.BoxGeometry(0.1, winH, 0.22), frameMat);
      mul.position.set(wx, fy + 2.12, d / 2 + 0.06);
      exteriorGroup.add(mul);

      const shade = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.55, 0.16, 0.62), accentMat);
      shade.position.set(wx, fy + 3.22, d / 2 + 0.28);
      exteriorGroup.add(shade);

      // Back window
      const wb = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.16), glassMat);
      wb.position.set(wx, fy + 2.12, -d / 2 - 0.04);
      exteriorGroup.add(wb);
    }
  }

  // Flagship Entrance Portico + Striped Awning (inspired by reference!)
  const porticoRoof = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 0.35, 3.6),
    new THREE.MeshStandardMaterial({ map: createStripedAwningTexture(meta.awning, '#ffffff'), roughness: 0.5 }),
  );
  porticoRoof.position.set(0, 4.1, d / 2 + 1.8);
  porticoRoof.rotation.x = 0.22;
  porticoRoof.castShadow = true;
  exteriorGroup.add(porticoRoof);

  [-3.2, 3.2].forEach((cx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 3.8, 10), wallMat);
    col.position.set(cx, 2.05, d / 2 + 3.15);
    col.castShadow = true;
    exteriorGroup.add(col);
  });

  // Entrance glass double doors
  const entDoor = new THREE.Mesh(new THREE.BoxGeometry(4.0, 3.1, 0.24), glassMat);
  entDoor.position.set(0, 1.9, d / 2 + 0.08);
  exteriorGroup.add(entDoor);

  // Entrance flower planters flanking portico
  [-4.8, 4.8].forEach((px) => {
    const p = createFlowerPlanter();
    p.position.set(px, 0.36, d / 2 + 1.0);
    exteriorGroup.add(p);
  });

  // Architectural Rooftop Group (lifts & fades smoothly on cutaway!)
  const roofGroup = new THREE.Group();
  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.52, d + 0.7), roofMat);
  roofSlab.position.y = totalH + 0.6;
  roofSlab.castShadow = true;
  roofSlab.receiveShadow = true;
  roofGroup.add(roofSlab);

  // Crisp parapet walls
  const parapetH = 0.9;
  const pf = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, parapetH, 0.34), wallMat);
  pf.position.set(0, totalH + 0.86 + parapetH / 2, d / 2 + 0.14);
  roofGroup.add(pf);
  const pb = pf.clone();
  pb.position.z = -d / 2 - 0.14;
  roofGroup.add(pb);

  // AC condenser units on roof
  addRooftopAC(roofGroup, -w / 2 + 3.2, totalH + 0.86, -1.6);
  addRooftopAC(roofGroup, -w / 2 + 5.6, totalH + 0.86, -1.6);

  // Rooftop colorful floral garden bed
  for (let i = 0; i < 3; i++) {
    const planter = createFlowerPlanter();
    planter.position.set(w / 2 - 4.2 - i * 2.1, totalH + 0.86, 2.2);
    roofGroup.add(planter);
  }

  // Solar panel array
  const solarMat = new THREE.MeshPhysicalMaterial({ color: '#1d4ed8', roughness: 0.22, metalness: 0.62, clearcoat: 0.85 });
  const solarCount = Math.max(2, Math.floor(w / 10));
  for (let s = 0; s < solarCount; s++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 2.1), solarMat);
    panel.rotation.x = 0.28;
    panel.position.set(-2 + s * 4.8, totalH + 1.48, -1.8);
    roofGroup.add(panel);
  }

  // BOLD ARCHITECTURAL BILLBOARDS & ICONIC DETAILS (directly inspired by reference!)
  if (meta.vertical) {
    const bbTex = createBillboardTexture(meta.l1, meta.l2, meta.bg, '#ffffff', true);
    const bb = new THREE.Mesh(
      new THREE.BoxGeometry(3.1, totalH * 0.68, 0.42),
      new THREE.MeshStandardMaterial({ map: bbTex, roughness: 0.45 }),
    );
    bb.position.set(-w / 2 + 2.8, totalH * 0.56, d / 2 + 0.52);
    bb.castShadow = true;
    exteriorGroup.add(bb);
  } else {
    const bbTex = createBillboardTexture(meta.l1, meta.l2, meta.bg, '#ffffff', false);
    const bb = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(11.8, w * 0.6), 4.1, 0.46),
      new THREE.MeshStandardMaterial({ map: bbTex, roughness: 0.45 }),
    );
    bb.position.set(0, totalH + 3.45, d / 2 - 1.2);
    bb.castShadow = true;
    roofGroup.add(bb);
  }

  // Iconic Clock on Main Academic Block!
  if (building.id === 'main-academic') {
    const clock = new THREE.Mesh(
      new THREE.CylinderGeometry(1.7, 1.7, 0.28, 24),
      new THREE.MeshStandardMaterial({ map: createClockTexture(), roughness: 0.3 }),
    );
    clock.rotation.x = Math.PI / 2;
    clock.position.set(-w / 2 + 4.4, totalH - 1.9, d / 2 + 0.34);
    exteriorGroup.add(clock);
  }

  // Whimsical giant open-book curved sculpture on Central Library roof!
  if (building.id === 'library-centre') {
    const pageMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45, side: THREE.DoubleSide });
    const spineMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.45 });
    const bookGroup = new THREE.Group();
    const pageL = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.8, 0.28), pageMat);
    pageL.position.set(-1.9, 1.9, 0);
    pageL.rotation.y = 0.36;
    pageL.castShadow = true;
    bookGroup.add(pageL);
    const pageR = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.8, 0.28), pageMat);
    pageR.position.set(1.9, 1.9, 0);
    pageR.rotation.y = -0.36;
    pageR.castShadow = true;
    bookGroup.add(pageR);
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 4.0, 10), spineMat);
    spine.position.set(0, 1.9, -0.55);
    bookGroup.add(spine);
    bookGroup.position.set(4.2, totalH + 0.85, 0.8);
    roofGroup.add(bookGroup);
  }

  exteriorGroup.add(roofGroup);
  group.add(exteriorGroup);

  // --- CUTAWAY INTERIOR (Multi-floor rooms, corridors, stairs, doors) ---
  const interiorGroup = new THREE.Group();
  interiorGroup.visible = false;

  const floorGroups = new Map<number, THREE.Group>();
  const roomMeshes = new Map<string, { box: THREE.Mesh; statusStrip: THREE.Mesh; beacon: THREE.Mesh }>();

  for (let f = 0; f < building.floors; f++) {
    const fg = new THREE.Group();
    const fy = 0.36 + f * FLOOR_HEIGHT;
    fg.position.y = fy;

    const floorSlab = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.2, 0.24, d - 0.2),
      new THREE.MeshStandardMaterial({ color: '#f3efe8', roughness: 0.7 }),
    );
    floorSlab.position.y = 0.12;
    floorSlab.receiveShadow = true;
    fg.add(floorSlab);

    const corridor = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 1.2, 3.0),
      new THREE.MeshStandardMaterial({ color: '#dbeafe', roughness: 0.82, polygonOffset: true, polygonOffsetFactor: -1 }),
    );
    corridor.rotation.x = -Math.PI / 2;
    corridor.position.y = 0.25;
    fg.add(corridor);

    const stairBlock = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 3.4, 2.6),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.6 }),
    );
    stairBlock.position.set(-w / 2 + 1.8, 1.85, 0);
    fg.add(stairBlock);

    const floorRooms = rooms.filter((r) => r.buildingId === building.id && r.floorIndex === f);
    const northRooms = floorRooms.filter((r) => r.corridorSide === 'north').sort((a, b) => a.corridorSlot - b.corridorSlot);
    const southRooms = floorRooms.filter((r) => r.corridorSide === 'south').sort((a, b) => a.corridorSlot - b.corridorSlot);

    const placeRow = (row: Room[], zSign: number) => {
      if (row.length === 0) return;
      const usableW = w - 5.2;
      const roomW = Math.min(8.2, usableW / row.length - 0.65);
      const roomD = (d - 4.0) / 2;
      row.forEach((room, idx) => {
        const rx = -w / 2 + 4.0 + (usableW / row.length) * (idx + 0.5);
        const rz = zSign * (1.7 + roomD / 2);
        const statusHex = STATUS_COLORS[room.status];

        const roomMat = new THREE.MeshStandardMaterial({
          color: '#faf8f4',
          roughness: 0.65,
          transparent: true,
          opacity: 0.94,
        });
        const box = new THREE.Mesh(new THREE.BoxGeometry(roomW, 2.95, roomD), roomMat);
        box.position.set(rx, 1.72, rz);
        box.userData = { kind: 'room', roomId: room.id, buildingId: building.id, floorIndex: f };
        box.layers.enable(1);
        fg.add(box);

        const statusStrip = new THREE.Mesh(
          new THREE.BoxGeometry(roomW - 0.3, 0.32, 0.14),
          new THREE.MeshStandardMaterial({
            color: statusHex,
            emissive: statusHex,
            emissiveIntensity: 0.25,
            roughness: 0.4,
          }),
        );
        statusStrip.position.set(rx, 3.05, rz - zSign * (roomD / 2 + 0.05));
        fg.add(statusStrip);

        const door = new THREE.Mesh(
          new THREE.BoxGeometry(1.3, 2.15, 0.16),
          new THREE.MeshStandardMaterial({ color: '#9a714c', roughness: 0.55 }),
        );
        door.position.set(rx, 1.32, rz - zSign * (roomD / 2 + 0.04));
        door.userData = { kind: 'room', roomId: room.id, buildingId: building.id, floorIndex: f };
        door.layers.enable(1);
        fg.add(door);

        const plate = new THREE.Mesh(
          new THREE.PlaneGeometry(1.75, 0.65),
          new THREE.MeshBasicMaterial({ map: createRoomDoorPlate(room.number, statusHex) }),
        );
        plate.position.set(rx, 2.55, rz - zSign * (roomD / 2 + 0.14));
        plate.rotation.y = zSign < 0 ? 0 : Math.PI;
        fg.add(plate);

        const beacon = new THREE.Mesh(
          new THREE.BoxGeometry(roomW * 0.55, 0.22, roomD * 0.55),
          new THREE.MeshBasicMaterial({ color: statusHex, transparent: true, opacity: 0.68 }),
        );
        beacon.position.set(rx, 3.3, rz);
        beacon.userData = { kind: 'room', roomId: room.id, buildingId: building.id, floorIndex: f };
        beacon.layers.enable(1);
        fg.add(beacon);

        roomMeshes.set(room.id, { box, statusStrip, beacon });
      });
    };

    placeRow(northRooms, -1);
    placeRow(southRooms, 1);

    interiorGroup.add(fg);
    floorGroups.set(f, fg);
  }
  group.add(interiorGroup);

  // Raycast proxy hitBox for exterior click/hover
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(w + 1, totalH + 2.5, d + 1),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitBox.position.y = (totalH + 2.5) / 2;
  hitBox.userData = { kind: 'building', buildingId: building.id };
  hitBox.layers.enable(1);
  group.add(hitBox);

  // Floating campus-map style label pin (tucked slightly higher above bold billboard)
  const pinSprite = createBuildingPinSprite(building.shortName, building.pinColor);
  pinSprite.position.set(0, totalH + 8.1, 0);
  pinSprite.userData = { kind: 'building', buildingId: building.id };
  pinSprite.layers.enable(1);
  group.add(pinSprite);

  const setRoomStatusColor = (roomId: string, status: RoomStatus, highlighted: boolean) => {
    const entry = roomMeshes.get(roomId);
    if (!entry) return;
    const hex = STATUS_COLORS[status];
    const stripMat = entry.statusStrip.material as THREE.MeshStandardMaterial;
    stripMat.color.set(highlighted ? '#2563eb' : hex);
    stripMat.emissive.set(highlighted ? '#2563eb' : hex);
    stripMat.emissiveIntensity = highlighted ? 0.9 : 0.25;

    const beaconMat = entry.beacon.material as THREE.MeshBasicMaterial;
    beaconMat.color.set(highlighted ? '#2563eb' : hex);
    beaconMat.opacity = highlighted ? 0.95 : 0.65;

    const boxMat = entry.box.material as THREE.MeshStandardMaterial;
    boxMat.emissive.set(highlighted ? '#3b82f6' : '#000000');
    boxMat.emissiveIntensity = highlighted ? 0.35 : 0;
  };

  const setCutawayProgress = (t: number, activeFloor: number | null) => {
    const clamped = THREE.MathUtils.clamp(t, 0, 1);
    const showCutaway = clamped > 0.08;
    interiorGroup.visible = showCutaway;
    exteriorGroup.visible = clamped < 0.95;

    const extOpacity = 1 - clamped;
    wallMat.opacity = extOpacity;
    accentMat.opacity = extOpacity;
    roofMat.opacity = extOpacity;
    glassMat.opacity = 0.9 * extOpacity;
    frameMat.opacity = extOpacity;
    roofGroup.position.y = clamped * 7.5;

    floorGroups.forEach((fg, idx) => {
      if (activeFloor === null) {
        fg.visible = true;
        fg.position.y = 0.36 + idx * FLOOR_HEIGHT;
      } else {
        fg.visible = idx <= activeFloor;
        fg.position.y = 0.36 + idx * FLOOR_HEIGHT;
      }
    });

    pinSprite.visible = clamped < 0.35;
  };

  return {
    group,
    exteriorGroup,
    interiorGroup,
    hitBox,
    pinSprite,
    roofGroup,
    highlightRing,
    floorGroups,
    roomMeshes,
    setRoomStatusColor,
    setCutawayProgress,
  };
}
