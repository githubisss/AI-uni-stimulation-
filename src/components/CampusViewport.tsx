import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Building, LightingMood, Room, SceneMode } from '../types/campus';
import {
  createCrosswalkTexture,
  createContactShadowTexture,
  createPavingTexture,
  createRoadDashTexture,
  createSkyGradientTexture,
} from '../three/textures';
import {
  FLOOR_HEIGHT,
  createBikeRack,
  createBookshopPavilion,
  createCampusBuilding,
  createCircularLandmark,
  createCoconutTree,
  createCollegeBus,
  createEntranceArch,
  createFacetedTree,
  createFlowerPlanter,
  createGradCapPavilion,
  createMiniStudent,
  createNoticeBoard,
  createParkBench,
  createRecycleBins,
  createSportsArea,
  createStreetLamp,
  type BuildingRig,
} from '../three/models';
import { createClassroomInterior, type ClassroomRig } from '../three/classroomScene';

export interface CampusViewportHandle {
  moveCorridor: (forward: number, strafe: number) => void;
  resetView: () => void;
}

interface CampusViewportProps {
  buildings: Building[];
  rooms: Room[];
  mode: SceneMode;
  selectedBuildingId: string | null;
  selectedFloorIndex: number | null;
  selectedRoomId: string | null;
  highlightedRoomIds: string[];
  lightingMood: LightingMood;
  onSelectBuilding: (buildingId: string) => void;
  onSelectRoom: (roomId: string) => void;
  onHoverInfo: (info: { label: string; sublabel: string } | null) => void;
}

const CLASSROOM_STAGE_ORIGIN = new THREE.Vector3(240, 0, 0);

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const CampusViewport = forwardRef<CampusViewportHandle, CampusViewportProps>(
  function CampusViewport(
    {
      buildings,
      rooms,
      mode,
      selectedBuildingId,
      selectedFloorIndex,
      selectedRoomId,
      highlightedRoomIds,
      lightingMood,
      onSelectBuilding,
      onSelectRoom,
      onHoverInfo,
    },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [contextLost, setContextLost] = useState(false);

    // Refs to keep Three.js loop synced with React state without tearing down WebGL
    const stateRef = useRef({
      mode,
      selectedBuildingId,
      selectedFloorIndex,
      selectedRoomId,
      highlightedRoomIds,
      lightingMood,
      rooms,
      buildings,
      onSelectBuilding,
      onSelectRoom,
      onHoverInfo,
    });

    const engineRef = useRef<{
      cameraGoalPos: THREE.Vector3;
      cameraGoalTarget: THREE.Vector3;
      transitionActive: boolean;
      applyLighting: (mood: LightingMood) => void;
      rebuildClassroom: (room: Room | null) => void;
      syncRoomColors: () => void;
      nudgeWalk: (forward: number, strafe: number) => void;
      triggerViewTransition: () => void;
    } | null>(null);

    useEffect(() => {
      stateRef.current = {
        mode,
        selectedBuildingId,
        selectedFloorIndex,
        selectedRoomId,
        highlightedRoomIds,
        lightingMood,
        rooms,
        buildings,
        onSelectBuilding,
        onSelectRoom,
        onHoverInfo,
      };
    });

    useImperativeHandle(ref, () => ({
      moveCorridor: (forward: number, strafe: number) => {
        engineRef.current?.nudgeWalk(forward, strafe);
      },
      resetView: () => {
        engineRef.current?.triggerViewTransition();
      },
    }));

    // Mount Three.js scene ONCE
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareGl();

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(container.clientWidth, container.clientHeight);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => {
        setContextLost(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      const scene = new THREE.Scene();
      const skyDay = createSkyGradientTexture('#aef0e6', '#dffbf3');
      const skyGolden = createSkyGradientTexture('#f7cf9c', '#fdebd0');
      const skyMorning = createSkyGradientTexture('#b9e4fa', '#e5f5fd');
      scene.background = skyDay;
      scene.fog = new THREE.Fog('#e4f9f1', 105, 240);

      const maxAniso = renderer.capabilities.getMaxAnisotropy();

      // Studio PBR Environment reflection
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      pmremGenerator.dispose();

      // Crisp diorama-feel PerspectiveCamera (narrower FOV matching architectural reference)
      const camera = new THREE.PerspectiveCamera(
        36,
        Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
        0.2,
        460,
      );
      camera.position.set(62, 54, 88);

      // OrbitControls
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.minDistance = 4;
      controls.maxDistance = 145;
      controls.maxPolarAngle = Math.PI / 2 - 0.06;
      controls.target.set(0, 2, 0);
      controls.update();

      // Lights (3-point balanced daylight rig)
      const hemiLight = new THREE.HemisphereLight('#d6eeff', '#7b9c63', 0.85);
      hemiLight.position.set(0, 80, 0);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight('#fff2d6', 2.0);
      sunLight.position.set(58, 78, 48);
      sunLight.castShadow = !isSoftwareGl;
      sunLight.shadow.mapSize.width = 2048;
      sunLight.shadow.mapSize.height = 2048;
      sunLight.shadow.camera.near = 10;
      sunLight.shadow.camera.far = 210;
      sunLight.shadow.camera.left = -75;
      sunLight.shadow.camera.right = 75;
      sunLight.shadow.camera.top = 75;
      sunLight.shadow.camera.bottom = -75;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.025;
      scene.add(sunLight);
      scene.add(sunLight.target);

      const rimLight = new THREE.DirectionalLight('#bad7f5', 0.55);
      rimLight.position.set(-45, 32, -55);
      scene.add(rimLight);

      // Dedicated classroom local sun/interior fill light
      const roomLight = new THREE.DirectionalLight('#fff6e0', 1.45);
      roomLight.position.set(CLASSROOM_STAGE_ORIGIN.x - 10, 12, CLASSROOM_STAGE_ORIGIN.z + 8);
      roomLight.target.position.copy(CLASSROOM_STAGE_ORIGIN);
      scene.add(roomLight);
      scene.add(roomLight.target);

      const roomPointLight = new THREE.PointLight('#fffaf0', 16, 26, 1.5);
      roomPointLight.position.set(CLASSROOM_STAGE_ORIGIN.x, 3.9, CLASSROOM_STAGE_ORIGIN.z);
      scene.add(roomPointLight);

      // --- BUILD CAMPUS WORLD ---
      const campusGroup = new THREE.Group();
      campusGroup.name = 'campus_world';
      scene.add(campusGroup);

      // Bright fresh low-poly campus meadow extending smoothly into horizon fog
      const ground = new THREE.Mesh(
        new THREE.CircleGeometry(210, 64),
        new THREE.MeshStandardMaterial({ color: '#9ed96b', roughness: 0.92, metalness: 0.0 }),
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = 0;
      ground.receiveShadow = true;
      campusGroup.add(ground);

      // Crisp light concrete pedestrian campus plaza slab around central quad
      const sidewalkMat = new THREE.MeshStandardMaterial({
        color: '#dde2e7',
        roughness: 0.8,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      const quadPlaza = new THREE.Mesh(new THREE.PlaneGeometry(92, 86), sidewalkMat);
      quadPlaza.rotation.x = -Math.PI / 2;
      quadPlaza.position.set(0, 0.02, 4);
      quadPlaza.receiveShadow = true;
      campusGroup.add(quadPlaza);

      // Recessed inner bright green lawn pockets around the central landmark
      const lawnPocketMat = new THREE.MeshStandardMaterial({ color: '#84c94f', roughness: 0.9 });
      [
        [-22, -22, 16, 12],
        [22, -22, 16, 12],
      ].forEach(([lx, lz, lw, ld]) => {
        const lawn = new THREE.Mesh(new THREE.PlaneGeometry(lw, ld), lawnPocketMat);
        lawn.rotation.x = -Math.PI / 2;
        lawn.position.set(lx, 0.032, lz);
        lawn.receiveShadow = true;
        campusGroup.add(lawn);
      });

      // Dashed Asphalt Roads & Crisp Zebra Crosswalk
      const roadDashTex = createRoadDashTexture(maxAniso);
      const roadMat = new THREE.MeshStandardMaterial({
        map: roadDashTex,
        roughness: 0.86,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      const roadPlainMat = new THREE.MeshStandardMaterial({
        color: '#6c747e',
        roughness: 0.88,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });

      // Main South Entrance Boulevard (dashed)
      const southRoad = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 42), roadMat);
      southRoad.rotation.x = -Math.PI / 2;
      southRoad.position.set(0, 0.04, 34);
      southRoad.receiveShadow = true;
      campusGroup.add(southRoad);

      // Outer East-West Highway road at south edge (dashed horizontally)
      const outerTex = roadDashTex.clone();
      outerTex.needsUpdate = true;
      outerTex.repeat.set(1, 14);
      const outerRoad = new THREE.Mesh(
        new THREE.PlaneGeometry(11.2, 178),
        new THREE.MeshStandardMaterial({ map: outerTex, roughness: 0.86, polygonOffset: true, polygonOffsetFactor: -1 }),
      );
      outerRoad.rotation.x = -Math.PI / 2;
      outerRoad.rotation.z = Math.PI / 2;
      outerRoad.position.set(0, 0.035, 58.5);
      outerRoad.receiveShadow = true;
      campusGroup.add(outerRoad);

      // Crisp Zebra Crosswalk right at the entrance intersection!
      const crosswalkTex = createCrosswalkTexture(maxAniso);
      const crosswalk = new THREE.Mesh(
        new THREE.PlaneGeometry(11.6, 5.2),
        new THREE.MeshStandardMaterial({ map: crosswalkTex, roughness: 0.82 }),
      );
      crosswalk.rotation.x = -Math.PI / 2;
      crosswalk.position.set(0, 0.055, 54.0);
      campusGroup.add(crosswalk);

      // Circular ring road around the iconic white landmark
      const ringRoad = new THREE.Mesh(new THREE.RingGeometry(12.2, 17.6, 48), roadPlainMat);
      ringRoad.rotation.x = -Math.PI / 2;
      ringRoad.position.set(0, 0.04, 0);
      ringRoad.receiveShadow = true;
      campusGroup.add(ringRoad);

      // Bus parking bay (South-East near entrance)
      const busBay = new THREE.Mesh(new THREE.PlaneGeometry(25, 12.2), roadPlainMat);
      busBay.rotation.x = -Math.PI / 2;
      busBay.position.set(27, 0.04, 42);
      busBay.receiveShadow = true;
      campusGroup.add(busBay);

      // Yellow painted parking bay lines
      const lineMat = new THREE.MeshBasicMaterial({ color: '#fde047' });
      for (let i = 0; i < 4; i++) {
        const div = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 9.2), lineMat);
        div.rotation.x = -Math.PI / 2;
        div.position.set(17.5 + i * 6.2, 0.06, 42);
        campusGroup.add(div);
      }

      // Yellow curb bumpers
      for (let i = 0; i < 3; i++) {
        const curb = new THREE.Mesh(
          new THREE.BoxGeometry(3.2, 0.24, 0.45),
          new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.6 }),
        );
        curb.position.set(20.6 + i * 6.2, 0.12, 47.4);
        campusGroup.add(curb);
      }

      // Stylized College Buses
      [20.6, 26.8, 33.0].forEach((bx) => {
        const bus = createCollegeBus();
        bus.position.set(bx, 0.04, 42);
        campusGroup.add(bus);
      });

      // Pedestrian paved walkways radiating to academic blocks
      const pavingTex = createPavingTexture(maxAniso);
      const pavingMat = new THREE.MeshStandardMaterial({
        map: pavingTex,
        roughness: 0.78,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });

      const walkNorth = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 12), pavingMat);
      walkNorth.rotation.x = -Math.PI / 2;
      walkNorth.position.set(0, 0.055, -16);
      campusGroup.add(walkNorth);

      const walkWest = new THREE.Mesh(new THREE.PlaneGeometry(12, 5.2), pavingMat);
      walkWest.rotation.x = -Math.PI / 2;
      walkWest.position.set(-19, 0.055, -2);
      campusGroup.add(walkWest);

      const walkEast = new THREE.Mesh(new THREE.PlaneGeometry(12, 5.2), pavingMat);
      walkEast.rotation.x = -Math.PI / 2;
      walkEast.position.set(19, 0.055, -2);
      campusGroup.add(walkEast);

      // Central Iconic White Circular Campus Landmark
      const landmark = createCircularLandmark();
      campusGroup.add(landmark);

      // Soft contact shadow below landmark
      const contactTex = createContactShadowTexture();
      const landmarkShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(29, 29),
        new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, opacity: 0.32, depthWrite: false }),
      );
      landmarkShadow.rotation.x = -Math.PI / 2;
      landmarkShadow.position.y = 0.025;
      campusGroup.add(landmarkShadow);

      // Grand Entrance Arch
      const entranceArch = createEntranceArch();
      entranceArch.position.set(0, 0, 50);
      campusGroup.add(entranceArch);

      // Upgraded Sports Arena (orange-bordered green/lime pitch + twin white-canopy bleachers!)
      const sports = createSportsArea();
      sports.position.set(-22, 0.03, 41);
      campusGroup.add(sports);

      // Whimsical Diorama Campus Pavilions (Bookshop with Giant 3D Books & Graduation Cap Monument!)
      const bookshop = createBookshopPavilion();
      bookshop.position.set(20, 0, 32.5);
      campusGroup.add(bookshop);

      const gradCap = createGradCapPavilion();
      gradCap.position.set(36.5, 0, 22);
      campusGroup.add(gradCap);

      // Bustling Street Props: benches, streetlamps, recycling bins, notice boards, bike racks, planters
      const benchCoords: Array<[number, number, number]> = [
        [-13.5, 29, Math.PI / 2],
        [13.5, 29, -Math.PI / 2],
        [-14.5, -13, 0.6],
        [14.5, -13, -0.6],
        [-11, 15, 0],
        [11, 15, 0],
      ];
      benchCoords.forEach(([x, z, r]) => {
        const b = createParkBench();
        b.position.set(x, 0.04, z);
        b.rotation.y = r;
        campusGroup.add(b);
      });

      const lampCoords: Array<[number, number]> = [
        [-7.5, 44], [7.5, 44],
        [-7.5, 32], [7.5, 32],
        [-7.5, 20], [7.5, 20],
        [-18.5, 10], [18.5, 10],
        [-18.5, -11], [18.5, -11],
        [-6, -15], [6, -15],
        [-34, 48], [34, 48],
      ];
      lampCoords.forEach(([x, z]) => {
        const l = createStreetLamp();
        l.position.set(x, 0.04, z);
        campusGroup.add(l);
      });

      [
        [13, 35.5],
        [-12, 22],
        [30, 26],
      ].forEach(([x, z]) => {
        const bins = createRecycleBins();
        bins.position.set(x, 0.04, z);
        campusGroup.add(bins);
      });

      [
        [9.5, 19.5, -0.35],
        [-9.5, 19.5, 0.35],
      ].forEach(([x, z, r]) => {
        const nb = createNoticeBoard();
        nb.position.set(x, 0.04, z);
        nb.rotation.y = r;
        campusGroup.add(nb);
      });

      [
        [-13.5, 17, 0.4],
        [27.5, 31, 0],
      ].forEach(([x, z, r]) => {
        const rack = createBikeRack();
        rack.position.set(x, 0.04, z);
        rack.rotation.y = r;
        campusGroup.add(rack);
      });

      [
        [-9.5, 48], [9.5, 48],
        [14.5, 36.5], [-14.5, 36.5],
      ].forEach(([x, z]) => {
        const fp = createFlowerPlanter();
        fp.position.set(x, 0.04, z);
        campusGroup.add(fp);
      });

      // Graceful Tropical Coconut Palms lining central Arunachala avenues
      const palmCoords: Array<[number, number, number, number]> = [
        [-9.5, 41, 10.2, 0.28],
        [9.5, 41, 9.5, -0.25],
        [-9.5, 29, 9.8, -0.2],
        [9.5, 29, 10.4, 0.24],
        [-18.5, -14.5, 11.0, 0.3],
        [18.5, -14.5, 10.6, -0.26],
        [-41, -16, 11.2, 0.32],
        [41, -16, 10.4, -0.28],
      ];
      palmCoords.forEach(([x, z, h, lean]) => {
        const palm = createCoconutTree(h, lean);
        palm.position.set(x, 0, z);
        palm.rotation.y = (x * 0.7 + z * 0.4) % (Math.PI * 2);
        campusGroup.add(palm);
      });

      // Dense Low-Poly Stylized Forest Ring framing the entire campus diorama!
      const forestSpecs: Array<[number, number, number, number]> = [
        // Back north forest wall
        [-52, -40, 1.35, 0], [-42, -43, 1.2, 1], [-32, -40, 1.4, 2], [-22, -42, 1.25, 0],
        [-11, -43, 1.3, 2], [0, -45, 1.45, 1], [11, -43, 1.28, 0], [22, -42, 1.35, 2],
        [33, -41, 1.22, 1], [44, -42, 1.4, 0], [54, -39, 1.25, 2],
        [-48, -32, 1.18, 2], [-38, -34, 1.1, 0], [38, -34, 1.15, 1], [49, -31, 1.25, 0],
        // West forest flank
        [-52, -24, 1.3, 1], [-49, -12, 1.25, 0], [-51, 0, 1.4, 2], [-48, 12, 1.18, 1],
        [-51, 24, 1.32, 0], [-49, 36, 1.26, 2], [-50, 48, 1.2, 1],
        [-42, 5, 1.05, 0], [-41, 18, 1.1, 2], [-41, 31, 1.08, 1], [-42, 44, 1.15, 0],
        // East forest flank
        [52, -24, 1.3, 2], [49, -12, 1.22, 1], [52, 0, 1.35, 0], [49, 12, 1.2, 2],
        [52, 24, 1.32, 1], [49, 36, 1.24, 0], [51, 48, 1.22, 2],
        [43, 5, 1.08, 2], [44, 17, 1.0, 0], [45, 31, 1.12, 1], [45, 44, 1.15, 2],
        // Courtyard pocket accent trees
        [-15, 11, 0.78, 0], [15, 11, 0.82, 1], [-28, -24, 0.9, 2], [28, -24, 0.88, 0],
        [-34, 10, 0.85, 1], [36, 10, 0.8, 2],
        // South boulevard greenery
        [-38, 68, 1.2, 0], [-20, 69, 1.15, 2], [-6, 68, 1.0, 1], [10, 68, 1.08, 0],
        [26, 69, 1.22, 2], [42, 68, 1.18, 1],
      ];
      forestSpecs.forEach(([x, z, s, variant]) => {
        const tree = createFacetedTree(s, variant);
        tree.position.set(x, 0, z);
        tree.rotation.y = (x * 0.37 + z * 0.29) % (Math.PI * 2);
        campusGroup.add(tree);
      });

      // Animated Lively Campus Students strolling walkways & chatting in the plaza!
      interface Walker {
        mesh: THREE.Group;
        start: THREE.Vector3;
        end: THREE.Vector3;
        speed: number;
        phase: number;
      }
      const walkers: Walker[] = [];
      const walkerPaths: Array<[[number, number], [number, number], number]> = [
        [[-3.2, 47], [-3.2, 18], 0.08],
        [[3.2, 19], [3.2, 48], 0.075],
        [[-22, 10], [-14, 10], 0.09],
        [[14, 10], [26, 10], 0.085],
        [[-17, -14], [17, -14], 0.06],
        [[-12, 34], [12, 34], 0.07],
        [[-30, 52], [-4, 52], 0.055],
        [[4, 52], [32, 52], 0.06],
        [[13, 27], [13, 14], 0.08],
        [[-13, 14], [-13, 27], 0.075],
      ];
      walkerPaths.forEach(([a, b, spd], idx) => {
        const sMesh = createMiniStudent(idx + 3);
        sMesh.position.set(a[0], 0.04, a[1]);
        campusGroup.add(sMesh);
        walkers.push({
          mesh: sMesh,
          start: new THREE.Vector3(a[0], 0.04, a[1]),
          end: new THREE.Vector3(b[0], 0.04, b[1]),
          speed: spd,
          phase: (idx * 0.27) % 1,
        });
      });

      // Small friendly clusters chatting near landmark & bookshop
      const hangoutCoords: Array<[number, number, number]> = [
        [-10.5, 13.5, 11], [-9.2, 14.2, 12],
        [10.2, 13.8, 13], [11.6, 12.9, 14],
        [18.5, 38.0, 15], [20.1, 38.4, 16],
        [0, 18.8, 17], [1.4, 19.2, 18],
        [-3.5, 45.2, 19], [3.6, 44.5, 20],
        [33.5, 26.8, 21], [35.2, 26.2, 22],
      ];
      hangoutCoords.forEach(([x, z, seed]) => {
        const st = createMiniStudent(seed);
        st.position.set(x, 0.04, z);
        st.rotation.y = (seed * 1.1) % (Math.PI * 2);
        campusGroup.add(st);
      });

      // --- BUILD ACADEMIC BUILDINGS ---
      const buildingRigs = new Map<string, BuildingRig>();
      const cutawayProgress = new Map<string, number>();

      stateRef.current.buildings.forEach((bldg) => {
        const rig = createCampusBuilding(bldg, stateRef.current.rooms);
        campusGroup.add(rig.group);
        buildingRigs.set(bldg.id, rig);
        cutawayProgress.set(bldg.id, 0);
      });

      // Dedicated Classroom Stage Group (isolated cleanly from campus geometry)
      const classroomStage = new THREE.Group();
      classroomStage.position.copy(CLASSROOM_STAGE_ORIGIN);
      classroomStage.visible = false;
      scene.add(classroomStage);

      // Soft studio floor halo beneath classroom cutaway
      const stageFloor = new THREE.Mesh(
        new THREE.CircleGeometry(32, 48),
        new THREE.MeshStandardMaterial({ color: '#dbe7f3', roughness: 0.92 }),
      );
      stageFloor.rotation.x = -Math.PI / 2;
      stageFloor.position.y = -0.36;
      stageFloor.receiveShadow = true;
      classroomStage.add(stageFloor);

      let activeClassroomRig: ClassroomRig | null = null;
      let activeClassroomId: string | null = null;

      const rebuildClassroom = (room: Room | null) => {
        if (!room) {
          if (activeClassroomRig) {
            classroomStage.remove(activeClassroomRig.group);
            activeClassroomRig.dispose();
            activeClassroomRig = null;
            activeClassroomId = null;
          }
          classroomStage.visible = false;
          campusGroup.visible = true;
          return;
        }
        campusGroup.visible = false;
        classroomStage.visible = true;

        if (activeClassroomRig && activeClassroomId === room.id) {
          activeClassroomRig.updateOccupancy(room);
          return;
        }
        if (activeClassroomRig) {
          classroomStage.remove(activeClassroomRig.group);
          activeClassroomRig.dispose();
        }
        activeClassroomRig = createClassroomInterior(room, maxAniso);
        activeClassroomId = room.id;
        classroomStage.add(activeClassroomRig.group);
      };

      const syncRoomColors = () => {
        const { rooms: currentRooms, highlightedRoomIds: hl } = stateRef.current;
        const hlSet = new Set(hl);
        const hlBuildingSet = new Set<string>();

        currentRooms.forEach((r) => {
          const rig = buildingRigs.get(r.buildingId);
          const isHl = hlSet.has(r.id);
          if (isHl) hlBuildingSet.add(r.buildingId);
          rig?.setRoomStatusColor(r.id, r.status, isHl);
        });

        buildingRigs.forEach((rig, id) => {
          const isSelected = stateRef.current.selectedBuildingId === id && stateRef.current.mode !== 'campus';
          const isHl = hlBuildingSet.has(id);
          const mat = rig.highlightRing.material as THREE.MeshBasicMaterial;
          if (isHl) {
            mat.color.set('#2563eb');
            mat.opacity = 0.34;
          } else if (isSelected) {
            mat.color.set('#3b82f6');
            mat.opacity = 0.16;
          } else {
            mat.opacity = 0;
          }
        });
      };
      syncRoomColors();

      const applyLighting = (mood: LightingMood) => {
        if (mood === 'golden') {
          scene.background = skyGolden;
          scene.fog = new THREE.Fog('#f9e3c6', 105, 235);
          sunLight.color.set('#ffd296');
          sunLight.intensity = 2.2;
          sunLight.position.set(78, 38, 46);
          hemiLight.color.set('#fde8c8');
          hemiLight.groundColor.set('#7a8e58');
          hemiLight.intensity = 0.82;
          renderer.toneMappingExposure = 1.04;
        } else if (mood === 'morning') {
          scene.background = skyMorning;
          scene.fog = new THREE.Fog('#dcf0fc', 105, 240);
          sunLight.color.set('#edf6ff');
          sunLight.intensity = 1.95;
          sunLight.position.set(-48, 56, 58);
          hemiLight.color.set('#e0f4ff');
          hemiLight.groundColor.set('#73a860');
          hemiLight.intensity = 0.96;
          renderer.toneMappingExposure = 1.06;
        } else {
          scene.background = skyDay;
          scene.fog = new THREE.Fog('#e4f9f1', 105, 240);
          sunLight.color.set('#fff5dc');
          sunLight.intensity = 2.08;
          sunLight.position.set(58, 82, 52);
          hemiLight.color.set('#d9f7f2');
          hemiLight.groundColor.set('#84b85e');
          hemiLight.intensity = 0.95;
          renderer.toneMappingExposure = 1.08;
        }
      };
      applyLighting(stateRef.current.lightingMood);

      // Camera Goals
      const cameraGoalPos = new THREE.Vector3(62, 54, 88);
      const cameraGoalTarget = new THREE.Vector3(0, 2, 4);
      let transitionActive = false;

      const triggerViewTransition = () => {
        const s = stateRef.current;
        if (s.mode === 'campus') {
          cameraGoalPos.set(62, 54, 88);
          cameraGoalTarget.set(0, 2, 4);
          controls.minDistance = 16;
          controls.maxDistance = 165;
          transitionActive = true;
        } else if (s.mode === 'building' && s.selectedBuildingId) {
          const bldg = s.buildings.find((b) => b.id === s.selectedBuildingId);
          if (bldg) {
            const [bx, , bz] = bldg.position;
            const totalH = bldg.floors * FLOOR_HEIGHT;
            _vecA.set(0, totalH * 0.85 + 8, 30);
            _vecA.applyAxisAngle(THREE.Object3D.DEFAULT_UP, bldg.rotationY);
            cameraGoalPos.set(bx + _vecA.x, _vecA.y, bz + _vecA.z);
            cameraGoalTarget.set(bx, totalH * 0.42, bz);
            controls.minDistance = 6;
            controls.maxDistance = 90;
            transitionActive = true;
          }
        } else if (s.mode === 'corridor' && s.selectedBuildingId) {
          const bldg = s.buildings.find((b) => b.id === s.selectedBuildingId);
          const fIdx = s.selectedFloorIndex ?? 0;
          if (bldg) {
            const [bx, , bz] = bldg.position;
            const fy = 0.36 + fIdx * FLOOR_HEIGHT;
            // Inside elevated architectural cutaway corridor view
            _vecA.set(-10.5, fy + 6.8, 12.5);
            _vecA.applyAxisAngle(THREE.Object3D.DEFAULT_UP, bldg.rotationY);
            _vecB.set(1.5, fy + 1.5, 0);
            _vecB.applyAxisAngle(THREE.Object3D.DEFAULT_UP, bldg.rotationY);
            cameraGoalPos.set(bx + _vecA.x, _vecA.y, bz + _vecA.z);
            cameraGoalTarget.set(bx + _vecB.x, _vecB.y, bz + _vecB.z);
            controls.minDistance = 4;
            controls.maxDistance = 55;
            transitionActive = true;
          }
        } else if (s.mode === 'classroom') {
          // Crisp cozy 3/4 view inside the detailed classroom interior
          cameraGoalPos.set(
            CLASSROOM_STAGE_ORIGIN.x + 8.6,
            CLASSROOM_STAGE_ORIGIN.y + 6.4,
            CLASSROOM_STAGE_ORIGIN.z + 10.6,
          );
          cameraGoalTarget.set(
            CLASSROOM_STAGE_ORIGIN.x - 0.3,
            CLASSROOM_STAGE_ORIGIN.y + 1.35,
            CLASSROOM_STAGE_ORIGIN.z - 0.6,
          );
          controls.minDistance = 4;
          controls.maxDistance = 26;
          transitionActive = true;
        }
      };

      const nudgeWalk = (forward: number, strafe: number) => {
        if (stateRef.current.mode === 'campus') return;
        const dir = _vecA.subVectors(controls.target, camera.position);
        dir.y = 0;
        if (dir.lengthSq() < 0.001) return;
        dir.normalize();
        const right = _vecB.crossVectors(dir, THREE.Object3D.DEFAULT_UP).normalize();
        const stepF = forward * 2.2;
        const stepS = strafe * 2.2;
        camera.position.addScaledVector(dir, stepF).addScaledVector(right, stepS);
        controls.target.addScaledVector(dir, stepF).addScaledVector(right, stepS);
        transitionActive = false;
      };

      // Cancel automatic camera glide if user grabs mouse/touch
      controls.addEventListener('start', () => {
        transitionActive = false;
      });

      // Keyboard navigation (W/A/S/D or Arrows)
      const handleKeyDown = (e: KeyboardEvent) => {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') nudgeWalk(1, 0);
        else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') nudgeWalk(-1, 0);
        else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') nudgeWalk(0, -1);
        else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') nudgeWalk(0, 1);
      };
      window.addEventListener('keydown', handleKeyDown);

      // Raycasting on dedicated layer 1
      const raycaster = new THREE.Raycaster();
      raycaster.layers.set(1);
      const pointer = new THREE.Vector2();
      let pointerDownX = 0;
      let pointerDownY = 0;
      let lastHoverCheck = 0;
      let hoveredBuildingId: string | null = null;

      const getRaycastHits = (clientX: number, clientY: number) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        const s = stateRef.current;
        if (s.mode === 'campus') {
          const targets: THREE.Object3D[] = [];
          buildingRigs.forEach((rig) => {
            targets.push(rig.hitBox, rig.pinSprite);
          });
          return raycaster.intersectObjects(targets, false);
        }
        if ((s.mode === 'building' || s.mode === 'corridor') && s.selectedBuildingId) {
          const rig = buildingRigs.get(s.selectedBuildingId);
          if (!rig) return [];
          const targets: THREE.Object3D[] = [];
          rig.floorGroups.forEach((fg, fIdx) => {
            if (s.selectedFloorIndex !== null && fIdx > s.selectedFloorIndex) return;
            fg.traverse((obj) => {
              if (obj.userData?.kind === 'room') targets.push(obj);
            });
          });
          return raycaster.intersectObjects(targets, false);
        }
        return [];
      };

      const onPointerMove = (e: PointerEvent) => {
        const now = performance.now();
        if (now - lastHoverCheck < 50) return;
        lastHoverCheck = now;

        const hits = getRaycastHits(e.clientX, e.clientY);
        if (hits.length === 0) {
          renderer.domElement.style.cursor = 'grab';
          if (hoveredBuildingId) {
            hoveredBuildingId = null;
            syncRoomColors();
          }
          stateRef.current.onHoverInfo(null);
          return;
        }

        const data = hits[0].object.userData;
        renderer.domElement.style.cursor = 'pointer';

        if (data.kind === 'building') {
          const bldg = stateRef.current.buildings.find((b) => b.id === data.buildingId);
          if (bldg) {
            if (hoveredBuildingId !== bldg.id) {
              hoveredBuildingId = bldg.id;
              buildingRigs.forEach((rig, id) => {
                const mat = rig.highlightRing.material as THREE.MeshBasicMaterial;
                if (id === bldg.id) {
                  mat.color.set(bldg.pinColor);
                  mat.opacity = 0.28;
                }
              });
            }
            const bRooms = stateRef.current.rooms.filter((r) => r.buildingId === bldg.id);
            const avail = bRooms.filter((r) => r.occupancy === 0).length;
            stateRef.current.onHoverInfo({
              label: bldg.name,
              sublabel: `${bldg.floors} floors · ${avail} empty rooms · Click to enter`,
            });
          }
        } else if (data.kind === 'room') {
          const room = stateRef.current.rooms.find((r) => r.id === data.roomId);
          if (room) {
            stateRef.current.onHoverInfo({
              label: `${room.number} · ${room.name}`,
              sublabel: `${room.occupancy}/${room.capacity} students · Click door to enter`,
            });
          }
        }
      };

      const onPointerDown = (e: PointerEvent) => {
        pointerDownX = e.clientX;
        pointerDownY = e.clientY;
      };

      const onPointerUp = (e: PointerEvent) => {
        const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
        if (dist > 6) return; // Ignore orbit drags
        const hits = getRaycastHits(e.clientX, e.clientY);
        if (hits.length === 0) return;
        const data = hits[0].object.userData;
        if (data.kind === 'building' && typeof data.buildingId === 'string') {
          stateRef.current.onSelectBuilding(data.buildingId);
        } else if (data.kind === 'room' && typeof data.roomId === 'string') {
          stateRef.current.onSelectRoom(data.roomId);
        }
      };

      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      // Resize handler
      const resizeObserver = new ResizeObserver(() => {
        const w = Math.max(container.clientWidth, 1);
        const h = Math.max(container.clientHeight, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      resizeObserver.observe(container);

      // Expose imperative bridge
      engineRef.current = {
        cameraGoalPos,
        cameraGoalTarget,
        transitionActive,
        applyLighting,
        rebuildClassroom,
        syncRoomColors,
        nudgeWalk,
        triggerViewTransition,
      };

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Animation Loop with software-WebGL pacing via fenceSync + afterDraw
      let frameId = 0;
      let disposed = false;
      const clock = new THREE.Clock();

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      function tick() {
        if (disposed) return;
        const delta = Math.min(clock.getDelta(), 0.08);
        const s = stateRef.current;

        // Smooth camera transitions using exponential damping
        if (transitionActive) {
          const dampK = 5.2;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, cameraGoalPos.x, dampK, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, cameraGoalPos.y, dampK, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, cameraGoalPos.z, dampK, delta);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, cameraGoalTarget.x, dampK, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, cameraGoalTarget.y, dampK, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, cameraGoalTarget.z, dampK, delta);

          _targetPos.copy(cameraGoalPos);
          _targetLook.copy(cameraGoalTarget);
          if (
            camera.position.distanceTo(_targetPos) < 0.08 &&
            controls.target.distanceTo(_targetLook) < 0.08
          ) {
            camera.position.copy(_targetPos);
            controls.target.copy(_targetLook);
            transitionActive = false;
          }
        }

        // Smooth exterior -> cutaway building morph
        if (s.mode !== 'classroom') {
          buildingRigs.forEach((rig, id) => {
            const targetCut =
              (s.mode === 'building' || s.mode === 'corridor') && s.selectedBuildingId === id ? 1 : 0;
            const cur = cutawayProgress.get(id) ?? 0;
            const next = THREE.MathUtils.damp(cur, targetCut, 4.8, delta);
            cutawayProgress.set(id, next);
            const activeFloor =
              s.selectedBuildingId === id ? s.selectedFloorIndex : null;
            rig.setCutawayProgress(next, activeFloor);
          });
        }

        // Animate bustling mini students strolling campus walkways
        if (s.mode !== 'classroom') {
          const tNow = clock.elapsedTime;
          for (let i = 0; i < walkers.length; i++) {
            const w = walkers[i];
            const cycle = (tNow * w.speed + w.phase) % 2;
            const forward = cycle <= 1;
            const u = forward ? cycle : 2 - cycle;
            w.mesh.position.lerpVectors(w.start, w.end, u);
            w.mesh.position.y = 0.04 + Math.abs(Math.sin(tNow * 8 + i)) * 0.06;
            const targetPt = forward ? w.end : w.start;
            w.mesh.lookAt(targetPt.x, w.mesh.position.y, targetPt.z);
            const lLeg = w.mesh.getObjectByName('leg_l');
            const rLeg = w.mesh.getObjectByName('leg_r');
            const swing = Math.sin(tNow * 8 + i) * 0.4;
            if (lLeg) lLeg.rotation.x = swing;
            if (rLeg) rLeg.rotation.x = -swing;
          }
        }

        // Spin ceiling fans inside active classroom when students are present
        if (s.mode === 'classroom' && activeClassroomRig) {
          const curRoom = s.rooms.find((r) => r.id === s.selectedRoomId);
          const speed = curRoom && curRoom.occupancy > 0 ? 6.5 : 0.8;
          activeClassroomRig.fans.forEach((fan) => {
            const rotor = fan.getObjectByName('fan_rotor');
            if (rotor) rotor.rotation.y += delta * speed;
          });
        }

        controls.update();
        renderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      }

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('keydown', handleKeyDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        resizeObserver.disconnect();
        controls.dispose();
        activeClassroomRig?.dispose();
        renderer.dispose();
      };
    }, []);

    // Trigger camera transition whenever view state changes
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      if (mode === 'classroom' && selectedRoomId) {
        const room = rooms.find((r) => r.id === selectedRoomId) ?? null;
        eng.rebuildClassroom(room);
      } else {
        eng.rebuildClassroom(null);
      }
      eng.syncRoomColors();
      eng.triggerViewTransition();
    }, [mode, selectedBuildingId, selectedFloorIndex, selectedRoomId]);

    // Update live classroom occupancy & colors immediately when simulation data mutates
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.syncRoomColors();
      if (mode === 'classroom' && selectedRoomId) {
        const room = rooms.find((r) => r.id === selectedRoomId) ?? null;
        eng.rebuildClassroom(room);
      }
    }, [rooms, highlightedRoomIds]);

    // Apply lighting mood changes
    useEffect(() => {
      engineRef.current?.applyLighting(lightingMood);
    }, [lightingMood]);

    if (contextLost) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-[#d7ecfb] text-[#182230] p-6">
          <div className="bg-[#fffdf9] rounded-2xl p-6 max-w-md text-center shadow-lg border border-black/10">
            <h2 className="font-display text-lg font-semibold mb-2">3D Viewport Paused</h2>
            <p className="text-sm text-slate-600">
              WebGL context was interrupted by your browser. Reload the page to restore the 3D campus simulation.
            </p>
          </div>
        </div>
      );
    }

    return <div ref={mountRef} className="w-full h-full select-none cursor-grab active:cursor-grabbing" />;
  },
);
