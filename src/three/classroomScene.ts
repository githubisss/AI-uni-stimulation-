import * as THREE from 'three';
import type { Room } from '../types/campus';
import {
  createRoomDoorPlate,
  createSignTexture,
  createSmartboardTexture,
  createTerrazzoFloorTexture,
  createWoodPanelTexture,
} from './textures';
import { STATUS_COLORS } from './models';

export interface ClassroomRig {
  group: THREE.Group;
  fans: THREE.Group[];
  studentsGroup: THREE.Group;
  teacherGroup: THREE.Group;
  projectorCone: THREE.Mesh;
  screenMat: THREE.MeshStandardMaterial;
  doorPlateMat: THREE.MeshBasicMaterial;
  statusLightMat: THREE.MeshStandardMaterial;
  updateOccupancy: (room: Room) => void;
  dispose: () => void;
}

const TOP_COLORS = ['#3b82f6', '#ec4899', '#8b5cf6', '#0d9488', '#f59e0b', '#6366f1', '#10b981', '#e11d48', '#0284c7', '#64748b'];
const BOTTOM_COLORS = ['#1e293b', '#334155', '#475569', '#312e81', '#3f3f46', '#1e3a5f'];
const SKIN_TONES = ['#c68642', '#b97745', '#d49a6a', '#a86b3f', '#e0ac69', '#8d5524'];
const HAIR_COLORS = ['#1c1917', '#292524', '#31241c', '#18181b'];

function createStudentFigure(seed: number, withLaptop: boolean): THREE.Group {
  const g = new THREE.Group();
  const topColor = TOP_COLORS[seed % TOP_COLORS.length];
  const botColor = BOTTOM_COLORS[(seed * 3) % BOTTOM_COLORS.length];
  const skinColor = SKIN_TONES[(seed * 7) % SKIN_TONES.length];
  const hairColor = HAIR_COLORS[seed % HAIR_COLORS.length];

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72 });
  const topMat = new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.8 });
  const botMat = new THREE.MeshStandardMaterial({ color: botColor, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.65 });

  // Seated lap / thighs
  const thighs = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.34), botMat);
  thighs.position.set(0, 0.46, 0.08);
  thighs.castShadow = true;
  g.add(thighs);

  // Lower legs resting under desk
  [-0.1, 0.1].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.4, 8), botMat);
    leg.position.set(lx, 0.24, 0.24);
    g.add(leg);
  });

  // Torso (kurta / shirt silhouette)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.46, 10), topMat);
  torso.position.set(0, 0.74, -0.02);
  torso.castShadow = true;
  g.add(torso);

  // Shoulders
  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.18), topMat);
  shoulders.position.set(0, 0.9, -0.02);
  g.add(shoulders);

  // Arms angled forward onto the desk
  [-0.17, 0.17].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.36, 8), skinMat);
    arm.rotation.x = Math.PI / 2.6;
    arm.position.set(ax, 0.79, 0.14);
    g.add(arm);
  });

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), skinMat);
  head.position.set(0, 1.12, 0.0);
  head.castShadow = true;
  g.add(head);

  // Hair cap + neat bun/ponytail
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.position.set(0, 1.135, -0.01);
  g.add(hairCap);

  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), hairMat);
  bun.position.set(0, 1.1, -0.135);
  g.add(bun);

  // Subtle laptop or notebook on desk surface in front of student
  if (withLaptop) {
    const laptopBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.02, 0.22),
      new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.65, roughness: 0.35 }),
    );
    laptopBase.position.set(0, 0.74, 0.44);
    g.add(laptopBase);

    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.21, 0.018),
      new THREE.MeshStandardMaterial({
        color: '#1e293b',
        emissive: '#3b82f6',
        emissiveIntensity: 0.45,
        roughness: 0.25,
      }),
    );
    screen.rotation.x = -0.22;
    screen.position.set(0, 0.84, 0.54);
    g.add(screen);
  } else if (seed % 2 === 0) {
    const notebook = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.018, 0.19),
      new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.9 }),
    );
    notebook.position.set(0, 0.74, 0.42);
    g.add(notebook);
  }

  return g;
}

function createTeacherFigure(): THREE.Group {
  const g = new THREE.Group();
  const sareeMat = new THREE.MeshStandardMaterial({ color: '#1e40af', roughness: 0.68 });
  const borderMat = new THREE.MeshStandardMaterial({ color: '#d4a64a', roughness: 0.45, metalness: 0.3 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#c68642', roughness: 0.7 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.65 });

  // Lower drape
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.9, 12), sareeMat);
  skirt.position.y = 0.45;
  skirt.castShadow = true;
  g.add(skirt);

  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.243, 0.246, 0.08, 12), borderMat);
  hem.position.y = 0.08;
  g.add(hem);

  // Upper torso + diagonal sash accent
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.5, 12), sareeMat);
  torso.position.y = 1.12;
  torso.castShadow = true;
  g.add(torso);

  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.28), borderMat);
  sash.rotation.z = 0.42;
  sash.position.set(0.02, 1.14, 0.04);
  g.add(sash);

  // Arms
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.45, 8), skinMat);
  armL.rotation.z = 0.25;
  armL.position.set(-0.22, 1.1, 0.04);
  g.add(armL);

  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.46, 8), skinMat);
  armR.rotation.x = -0.85;
  armR.position.set(0.22, 1.18, 0.18);
  g.add(armR);

  // Head & hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), skinMat);
  head.position.set(0, 1.54, 0);
  head.castShadow = true;
  g.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.142, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat,
  );
  hair.position.set(0, 1.56, -0.01);
  g.add(hair);

  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), hairMat);
  bun.position.set(0, 1.51, -0.14);
  g.add(bun);

  return g;
}

function createCeilingFan(): THREE.Group {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.35, metalness: 0.55 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 8), metalMat);
  rod.position.y = -0.28;
  g.add(rod);

  const rotor = new THREE.Group();
  rotor.position.y = -0.58;
  rotor.name = 'fan_rotor';

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.09, 14), metalMat);
  rotor.add(hub);

  const bladeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4, metalness: 0.35 });
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.02, 0.16), bladeMat);
    const a = (i / 3) * Math.PI * 2;
    blade.position.set(Math.cos(a) * 0.52, 0, Math.sin(a) * 0.52);
    blade.rotation.y = -a;
    blade.rotation.x = 0.12;
    rotor.add(blade);
  }
  g.add(rotor);
  return g;
}

function createPottedPlant(): THREE.Group {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.19, 0.48, 12),
    new THREE.MeshStandardMaterial({ color: '#c27a56', roughness: 0.78 }),
  );
  pot.position.y = 0.24;
  pot.castShadow = true;
  g.add(pot);

  const leafMat = new THREE.MeshStandardMaterial({ color: '#4d8d4a', roughness: 0.75 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), leafMat);
    leaf.position.set(Math.cos(a) * 0.14, 0.65 + (i % 2) * 0.18, Math.sin(a) * 0.14);
    leaf.scale.set(0.75, 1.35, 0.75);
    leaf.castShadow = true;
    g.add(leaf);
  }
  return g;
}

/**
 * Full, detailed, interactive 3D classroom interior inspired by reference images 1 & 4.
 * Dynamically populates students, teacher, projector beam, smartboard slide, and status beacons.
 */
export function createClassroomInterior(initialRoom: Room, anisotropy = 4): ClassroomRig {
  const group = new THREE.Group();
  group.name = 'classroom_interior';

  const roomW = 14.4;
  const roomD = 11.4;
  const roomH = 4.35;

  const floorTex = createTerrazzoFloorTexture(anisotropy);
  const woodPanelTex = createWoodPanelTexture(anisotropy);

  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.58, metalness: 0.04 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.78 });
  const woodWallMat = new THREE.MeshStandardMaterial({ map: woodPanelTex, roughness: 0.62 });
  const woodDeskMat = new THREE.MeshStandardMaterial({ color: '#c99763', roughness: 0.56 });
  const chairMat = new THREE.MeshStandardMaterial({ color: '#4b5563', roughness: 0.65, metalness: 0.1 });
  const metalFrameMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35, metalness: 0.72 });

  // Outer floor base
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Subtle architectural base slab underneath for crisp cutaway edges
  const baseSlab = new THREE.Mesh(
    new THREE.BoxGeometry(roomW + 0.5, 0.32, roomD + 0.5),
    new THREE.MeshStandardMaterial({ color: '#d8d2c6', roughness: 0.8 }),
  );
  baseSlab.position.y = -0.17;
  baseSlab.receiveShadow = true;
  group.add(baseSlab);

  // Front Teaching Wall (-Z) with acoustic vertical wood paneling
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(roomW, roomH, 0.28), creamWallMat);
  frontWall.position.set(0, roomH / 2, -roomD / 2);
  frontWall.receiveShadow = true;
  group.add(frontWall);

  const woodBand = new THREE.Mesh(new THREE.PlaneGeometry(roomW - 0.8, 3.3), woodWallMat);
  woodBand.position.set(0, 1.95, -roomD / 2 + 0.16);
  woodBand.receiveShadow = true;
  group.add(woodBand);

  // Left Wall (-X) with tall sunlit mullioned windows
  const leftBack = new THREE.Mesh(new THREE.BoxGeometry(0.28, roomH, roomD), creamWallMat);
  leftBack.position.set(-roomW / 2, roomH / 2, 0);
  leftBack.receiveShadow = true;
  group.add(leftBack);

  const glassWindowMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    emissive: '#e0f2fe',
    emissiveIntensity: 0.55,
    roughness: 0.08,
    metalness: 0.1,
  });
  const winFrameMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.4, metalness: 0.6 });
  [-2.6, 0.6, 3.6].forEach((wz) => {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.35), glassWindowMat);
    pane.rotation.y = Math.PI / 2;
    pane.position.set(-roomW / 2 + 0.16, 2.35, wz);
    group.add(pane);

    // Cross mullions
    const mH = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.2), winFrameMat);
    mH.position.set(-roomW / 2 + 0.18, 2.35, wz);
    group.add(mH);
    const mV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 0.08), winFrameMat);
    mV.position.set(-roomW / 2 + 0.18, 2.35, wz);
    group.add(mV);

    // Soft sunlit diagonal beam on floor (FocusTown vibe)
    const beam = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 4.0),
      new THREE.MeshBasicMaterial({
        color: '#fef3c7',
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(-roomW / 2 + 2.2, 0.02, wz);
    group.add(beam);
  });

  // Right Wall (+X) kept lower/cutaway or subtle translucent trim for effortless viewing?
  // Full wall with cutaway upper lip + double entry door near front-right
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, roomH, roomD), creamWallMat);
  rightWall.position.set(roomW / 2, roomH / 2, 0);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  // Subtle wood wall accent strip along right side
  const rightPanel = new THREE.Mesh(new THREE.PlaneGeometry(roomD - 1.2, 1.55), woodWallMat);
  rightPanel.rotation.y = -Math.PI / 2;
  rightPanel.position.set(roomW / 2 - 0.16, 0.85, 0);
  group.add(rightPanel);

  // Double Classroom Entry Door on right wall
  const doorGroup = new THREE.Group();
  const doorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 2.3, 1.65),
    new THREE.MeshStandardMaterial({ color: '#c49a6c', roughness: 0.5 }),
  );
  doorMesh.position.set(roomW / 2 - 0.14, 1.15, -2.9);
  doorGroup.add(doorMesh);

  const doorGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.85, 0.38),
    new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.15 }),
  );
  doorGlass.position.set(roomW / 2 - 0.14, 1.48, -2.9);
  doorGroup.add(doorGlass);

  // Door room number plaque
  const doorPlateMat = new THREE.MeshBasicMaterial({
    map: createRoomDoorPlate(initialRoom.number, STATUS_COLORS[initialRoom.status]),
  });
  const doorPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.42), doorPlateMat);
  doorPlate.rotation.y = -Math.PI / 2;
  doorPlate.position.set(roomW / 2 - 0.17, 2.65, -2.9);
  doorGroup.add(doorPlate);

  // Illuminated status light strip above door
  const statusLightMat = new THREE.MeshStandardMaterial({
    color: STATUS_COLORS[initialRoom.status],
    emissive: STATUS_COLORS[initialRoom.status],
    emissiveIntensity: 0.85,
  });
  const statusLight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 1.45), statusLightMat);
  statusLight.position.set(roomW / 2 - 0.16, 2.98, -2.9);
  doorGroup.add(statusLight);

  // Green EXIT sign
  const exitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.24),
    new THREE.MeshBasicMaterial({ map: createSignTexture('EXIT', undefined, '#166534', '#ffffff', '#22c55e') }),
  );
  exitSign.rotation.y = -Math.PI / 2;
  exitSign.position.set(roomW / 2 - 0.17, 3.28, -2.9);
  doorGroup.add(exitSign);
  group.add(doorGroup);

  // Low cutaway back lip (+Z) so camera looking from behind never clips through a wall
  const backCurb = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.28, 0.55, 0.28), creamWallMat);
  backCurb.position.set(0, 0.275, roomD / 2);
  group.add(backCurb);

  // Raised Stage / Teacher Podium Platform (inspired by reference image 1)
  const stage = new THREE.Mesh(
    new THREE.BoxGeometry(roomW - 0.6, 0.22, 2.55),
    new THREE.MeshStandardMaterial({ color: '#d8d2c6', roughness: 0.62 }),
  );
  stage.position.set(0, 0.11, -roomD / 2 + 1.4);
  stage.receiveShadow = true;
  group.add(stage);

  // Smartboard / Projector Screen Frame
  const frameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.38, metalness: 0.5 });
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.65, 0.12), frameMat);
  boardFrame.position.set(0, 2.28, -roomD / 2 + 0.22);
  group.add(boardFrame);

  const screenMat = new THREE.MeshStandardMaterial({
    map: createSmartboardTexture(initialRoom.number, null, 'Ready for next class', initialRoom.occupancy > 0),
    roughness: 0.28,
    emissive: '#ffffff',
    emissiveIntensity: 0.12,
  });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.32, 2.38), screenMat);
  screenMesh.position.set(0, 2.28, -roomD / 2 + 0.29);
  group.add(screenMesh);

  // Teacher's Desk / Lectern Podium
  const lectern = new THREE.Group();
  const lecBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.05, 0.65), woodDeskMat);
  lecBody.position.y = 0.525;
  lecBody.castShadow = true;
  lectern.add(lecBody);
  const lecTop = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.76), woodDeskMat);
  lecTop.rotation.x = 0.12;
  lecTop.position.y = 1.08;
  lectern.add(lecTop);
  lectern.position.set(-1.35, 0.22, -roomD / 2 + 1.75);
  group.add(lectern);

  // Split AC Units mounted high on right wall
  [-0.2, 3.1].forEach((az) => {
    const ac = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.36, 1.35),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }),
    );
    ac.position.set(roomW / 2 - 0.3, 3.55, az);
    group.add(ac);
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 1.15), metalFrameMat);
    vent.position.set(roomW / 2 - 0.43, 3.44, az);
    group.add(vent);
  });

  // Ceiling Projector + Soft Light Cone
  const projBody = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.38), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.3 }));
  projBody.position.set(0, 3.88, -1.0);
  group.add(projBody);
  const projMount = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), metalFrameMat);
  projMount.position.set(0, 4.12, -1.0);
  group.add(projMount);

  const coneGeo = new THREE.ConeGeometry(2.6, 4.5, 24, 1, true);
  coneGeo.translate(0, -2.25, 0);
  const projectorCone = new THREE.Mesh(
    coneGeo,
    new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.07,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  projectorCone.position.set(0, 3.84, -1.0);
  projectorCone.rotation.x = Math.PI / 2 - 0.35;
  group.add(projectorCone);

  // Recessed Ceiling Light Panels & Spinning Ceiling Fans
  const lightPanelMat = new THREE.MeshBasicMaterial({ color: '#fffdf7' });
  [-3.8, 0, 3.8].forEach((lx) => {
    [-1.4, 2.2].forEach((lz) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.42), lightPanelMat);
      panel.position.set(lx, 4.18, lz);
      group.add(panel);
    });
  });

  const fans: THREE.Group[] = [];
  [
    [-3.1, -0.5],
    [3.1, -0.5],
    [-3.1, 2.8],
    [3.1, 2.8],
  ].forEach(([fx, fz]) => {
    const fan = createCeilingFan();
    fan.position.set(fx, 4.25, fz);
    group.add(fan);
    fans.push(fan);
  });

  // Cozy Potted Plants & Bookshelf near window corner
  const plant1 = createPottedPlant();
  plant1.position.set(-roomW / 2 + 0.9, 0.22, -roomD / 2 + 1.0);
  group.add(plant1);

  const plant2 = createPottedPlant();
  plant2.position.set(-roomW / 2 + 0.9, 0, roomD / 2 - 1.1);
  group.add(plant2);

  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.75, 1.9), woodDeskMat);
  shelf.position.set(roomW / 2 - 0.45, 0.875, 2.5);
  shelf.castShadow = true;
  group.add(shelf);
  // Colorful book spines on shelf
  const bookColors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];
  for (let b = 0; b < 5; b++) {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.34, 0.24),
      new THREE.MeshStandardMaterial({ color: bookColors[b], roughness: 0.7 }),
    );
    book.position.set(roomW / 2 - 0.5, 1.35, 1.85 + b * 0.32);
    group.add(book);
  }

  // --- FURNITURE SLOTS & SEAT ANCHORS ---
  const seatPositions: Array<{ x: number; y: number; z: number }> = [];
  const isLab = initialRoom.type === 'computer_lab';
  const isSeminar = initialRoom.type === 'seminar_hall';

  const cols = isSeminar ? 8 : isLab ? 6 : 6;
  const rows = isSeminar ? 5 : 4;
  const colSpacing = isSeminar ? 1.35 : 1.78;
  const rowSpacing = isSeminar ? 1.38 : 1.78;
  const startZ = -1.6;

  for (let r = 0; r < rows; r++) {
    const elev = isSeminar ? r * 0.16 : 0;
    const rz = startZ + r * rowSpacing;

    if (isSeminar && r > 0) {
      const riser = new THREE.Mesh(
        new THREE.BoxGeometry(roomW - 1.6, elev, rowSpacing - 0.04),
        new THREE.MeshStandardMaterial({ color: '#e2ddd4', roughness: 0.7 }),
      );
      riser.position.set(0, elev / 2, rz + 0.1);
      riser.receiveShadow = true;
      group.add(riser);
    }

    for (let c = 0; c < cols; c++) {
      // Leave clean center aisle
      const aisleOffset = c >= cols / 2 ? 0.55 : -0.55;
      const dx = (c - (cols - 1) / 2) * colSpacing + aisleOffset;

      // Desk unit (wooden desk + steel frame)
      const deskW = isSeminar ? 1.15 : 1.28;
      const deskTop = new THREE.Mesh(new THREE.BoxGeometry(deskW, 0.055, 0.54), woodDeskMat);
      deskTop.position.set(dx, elev + 0.72, rz - 0.36);
      deskTop.castShadow = true;
      deskTop.receiveShadow = true;
      group.add(deskTop);

      // Desk legs
      [-deskW / 2 + 0.1, deskW / 2 - 0.1].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.05), metalFrameMat);
        leg.position.set(dx + lx, elev + 0.36, rz - 0.52);
        group.add(leg);
      });

      // Fixed computer monitor for computer labs
      if (isLab) {
        const mon = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.3, 0.04),
          new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3 }),
        );
        mon.position.set(dx, elev + 0.94, rz - 0.54);
        group.add(mon);
        const stand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.08), metalFrameMat);
        stand.position.set(dx, elev + 0.79, rz - 0.54);
        group.add(stand);
      }

      // Chair seat & backrest
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.055, 0.42), chairMat);
      seat.position.set(dx, elev + 0.43, rz + 0.06);
      seat.castShadow = true;
      group.add(seat);

      const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.05), chairMat);
      back.position.set(dx, elev + 0.65, rz + 0.25);
      back.castShadow = true;
      group.add(back);

      seatPositions.push({ x: dx, y: elev, z: rz + 0.08 });
    }
  }

  // Dynamic students group & teacher group
  const studentsGroup = new THREE.Group();
  studentsGroup.name = 'students_group';
  group.add(studentsGroup);

  const teacherGroup = new THREE.Group();
  teacherGroup.name = 'teacher_group';
  const teacher = createTeacherFigure();
  teacher.position.set(0.35, 0.22, -roomD / 2 + 1.8);
  teacherGroup.add(teacher);
  group.add(teacherGroup);

  const updateOccupancy = (room: Room) => {
    // Clear existing student meshes cleanly
    while (studentsGroup.children.length > 0) {
      const child = studentsGroup.children[0];
      studentsGroup.remove(child);
    }

    const totalSeats = seatPositions.length;
    // Proportional visual count mapped smoothly across available 3D desks
    const ratio = room.capacity > 0 ? Math.min(room.occupancy / room.capacity, 1) : 0;
    const visualCount =
      room.occupancy <= 0
        ? 0
        : Math.max(1, Math.min(totalSeats, Math.round(ratio * totalSeats)));

    // Deterministic spread across desks so partial occupancy feels natural (not packed only in one corner)
    const indices: number[] = [];
    if (visualCount === totalSeats) {
      for (let i = 0; i < totalSeats; i++) indices.push(i);
    } else if (visualCount > 0) {
      const step = totalSeats / visualCount;
      for (let i = 0; i < visualCount; i++) {
        indices.push(Math.min(totalSeats - 1, Math.floor(i * step + 0.15)));
      }
    }

    const used = new Set<number>();
    indices.forEach((rawIdx, i) => {
      let idx = rawIdx;
      while (used.has(idx) && idx < totalSeats - 1) idx++;
      used.add(idx);
      const seat = seatPositions[idx];
      if (!seat) return;
      const student = createStudentFigure(i + room.number.charCodeAt(0), !isLab && i % 3 === 0);
      student.rotation.y = Math.PI; // Face toward the whiteboard (-Z)
      student.position.set(seat.x, seat.y, seat.z);
      studentsGroup.add(student);
    });

    const isOccupied = room.occupancy > 0;
    teacherGroup.visible = isOccupied;
    projectorCone.visible = isOccupied && room.equipment.projector;

    // Refresh smartboard lecture screen
    const currentClass = room.timetable[0];
    const nextTex = createSmartboardTexture(
      room.number,
      currentClass ? `${currentClass.subject} (${currentClass.faculty})` : 'Active Lecture Session',
      isOccupied
        ? `${room.occupancy} of ${room.capacity} seats occupied`
        : `Empty · ${room.capacity} seats available`,
      isOccupied,
    );
    screenMat.map?.dispose();
    screenMat.map = nextTex;
    screenMat.needsUpdate = true;

    // Refresh door status plaque & glowing strip
    const statusHex = STATUS_COLORS[room.status];
    const plateTex = createRoomDoorPlate(room.number, statusHex);
    doorPlateMat.map?.dispose();
    doorPlateMat.map = plateTex;
    doorPlateMat.needsUpdate = true;

    statusLightMat.color.set(statusHex);
    statusLightMat.emissive.set(statusHex);
  };

  updateOccupancy(initialRoom);

  const dispose = () => {
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    });
  };

  return {
    group,
    fans,
    studentsGroup,
    teacherGroup,
    projectorCone,
    screenMat,
    doorPlateMat,
    statusLightMat,
    updateOccupancy,
    dispose,
  };
}
