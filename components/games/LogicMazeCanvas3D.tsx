"use client";

import * as React from "react";
import * as THREE from "three";
import { Compass, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import {
  parseLevelGrid,
  starKey,
  type MazeDirection,
  type MazeExecutionFrame,
  type MazeLevelDef,
} from "@/lib/logic-maze-engine";

interface LogicMazeCanvas3DProps {
  level: MazeLevelDef;
  frame: MazeExecutionFrame;
}

const TILE_SIZE = 1.2;

function dirToYaw(dir: MazeDirection): number {
  if (dir === 0) return Math.PI;
  if (dir === 1) return Math.PI / 2;
  if (dir === 2) return 0;
  return -Math.PI / 2;
}

function shortestAngleDiff(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function LogicMazeCanvas3D({ level, frame }: LogicMazeCanvas3DProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [cameraMode, setCameraMode] = React.useState<"isometric" | "top">(
    "isometric"
  );

  const cameraCtrlRef = React.useRef({
    azimuth: 0.58,
    polar: 0.84,
    distance: 10.5,
    isDragging: false,
    lastX: 0,
    lastY: 0,
  });

  const frameRef = React.useRef<MazeExecutionFrame>(frame);
  React.useEffect(() => {
    frameRef.current = frame;
  }, [frame]);

  const stageObstacles = React.useMemo(() => {
    const joined = level.grid.join("");
    return {
      hasLava: joined.includes("X"),
      hasSpikes: joined.includes("T"),
      hasLaser: joined.includes("L"),
      hasBoulder: joined.includes("P"),
    };
  }, [level]);

  React.useEffect(() => {
    const parsed = parseLevelGrid(level);
    const maxDim = Math.max(parsed.rows, parsed.cols);
    cameraCtrlRef.current.distance = Math.max(8.5, maxDim * 1.44);
    if (cameraMode === "top") {
      cameraCtrlRef.current.polar = 0.14;
      cameraCtrlRef.current.azimuth = 0;
    } else {
      cameraCtrlRef.current.polar = 0.84;
      cameraCtrlRef.current.azimuth = 0.52;
    }
  }, [level, cameraMode]);

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const parsed = parseLevelGrid(level);
    const centerOffsetX = ((parsed.cols - 1) * TILE_SIZE) / 2;
    const centerOffsetZ = ((parsed.rows - 1) * TILE_SIZE) / 2;

    const gridToWorld = (row: number, col: number) => ({
      x: col * TILE_SIZE - centerOffsetX,
      z: row * TILE_SIZE - centerOffsetZ,
    });

    // Scene & Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(level.theme.skyHex);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.05);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.15);
    dirLight.position.set(10, 18, 11);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 60;
    const shadowExtent = Math.max(parsed.rows, parsed.cols) * TILE_SIZE;
    dirLight.shadow.camera.left = -shadowExtent;
    dirLight.shadow.camera.right = shadowExtent;
    dirLight.shadow.camera.top = shadowExtent;
    dirLight.shadow.camera.bottom = -shadowExtent;
    scene.add(dirLight);

    // Track disposable geometries & materials
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    // Base Floating Platform
    const baseGeo = trackGeo(
      new THREE.BoxGeometry(
        parsed.cols * TILE_SIZE + 0.6,
        0.45,
        parsed.rows * TILE_SIZE + 0.6
      )
    );
    const baseMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.55,
        metalness: 0.15,
      })
    );
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.set(0, -0.32, 0);
    baseMesh.receiveShadow = true;
    scene.add(baseMesh);

    // Shared Floor & Wall Geometries/Materials
    const tileGeo = trackGeo(
      new THREE.BoxGeometry(TILE_SIZE * 0.94, 0.16, TILE_SIZE * 0.94)
    );
    const floorLightMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: level.theme.floorLightHex,
        roughness: 0.4,
      })
    );
    const floorDarkMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: level.theme.floorDarkHex,
        roughness: 0.45,
      })
    );
    const startPadMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x6366f1,
        emissive: 0x4338ca,
        emissiveIntensity: 0.3,
        roughness: 0.35,
      })
    );
    const goalPadMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.45,
        roughness: 0.25,
      })
    );
    const darkTrapPadMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.5,
        metalness: 0.35,
      })
    );
    const lavaMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xdc2626,
        emissiveIntensity: 0.8,
        roughness: 0.25,
      })
    );
    const lavaBubbleGeo = trackGeo(new THREE.SphereGeometry(0.11, 10, 10));
    const lavaBubbleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf97316,
        emissiveIntensity: 0.95,
      })
    );

    // Wall Geometries/Materials
    const wallGeo = trackGeo(
      new THREE.BoxGeometry(TILE_SIZE * 0.92, 0.88, TILE_SIZE * 0.92)
    );
    const wallCapGeo = trackGeo(
      new THREE.BoxGeometry(TILE_SIZE * 0.96, 0.12, TILE_SIZE * 0.96)
    );
    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: level.theme.wallHex,
        roughness: 0.35,
        metalness: 0.15,
      })
    );
    const wallCapMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: level.theme.wallCapHex,
        roughness: 0.25,
        metalness: 0.2,
      })
    );

    // Obstacle 2: Crystal Spikes (T)
    const spikeGeo = trackGeo(new THREE.ConeGeometry(0.13, 0.48, 6));
    const spikeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe11d48,
        emissive: 0x9f1239,
        emissiveIntensity: 0.35,
        roughness: 0.22,
        metalness: 0.55,
      })
    );

    // Obstacle 3: Laser Barrier (L)
    const laserPillarGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.12, 0.82, 10));
    const laserPillarMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.3,
        metalness: 0.65,
      })
    );
    const laserBeamGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, TILE_SIZE * 0.86, 8));
    const laserBeamMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff2a55,
        emissive: 0xff1e42,
        emissiveIntensity: 1.15,
        transparent: true,
        opacity: 0.88,
      })
    );

    // Obstacle 4: 3D Crystal Boulder / Pylon (P)
    const boulderGeo = trackGeo(new THREE.DodecahedronGeometry(0.42, 0));
    const boulderMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.55,
        metalness: 0.2,
      })
    );
    const boulderRingGeo = trackGeo(new THREE.TorusGeometry(0.46, 0.035, 8, 20));
    const boulderRingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: level.theme.accentHex,
        emissive: level.theme.accentHex,
        emissiveIntensity: 0.65,
        roughness: 0.2,
      })
    );

    // Stars
    const starGeo = trackGeo(new THREE.OctahedronGeometry(0.28, 0));
    const starMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.55,
        roughness: 0.18,
        metalness: 0.65,
      })
    );

    const starMeshes = new Map<string, THREE.Mesh>();
    const lavaBubbles: Array<{ mesh: THREE.Mesh; phase: number }> = [];
    const spikeGroups: Array<{ group: THREE.Group; phase: number }> = [];
    const boulderRings: THREE.Mesh[] = [];
    let hasLasers = false;
    let hasLava = false;
    let goalRingOuter: THREE.Mesh | null = null;
    let goalRingInner: THREE.Mesh | null = null;

    // Build Maze Grid & All 3D Obstacles
    for (let r = 0; r < parsed.rows; r += 1) {
      for (let c = 0; c < parsed.cols; c += 1) {
        const ch = level.grid[r][c];
        const pos = gridToWorld(r, c);

        const tileMat =
          ch === "S"
            ? startPadMat
            : ch === "G"
            ? goalPadMat
            : ch === "X"
            ? lavaMat
            : ch === "T" || ch === "L"
            ? darkTrapPadMat
            : (r + c) % 2 === 0
            ? floorLightMat
            : floorDarkMat;

        const tile = new THREE.Mesh(tileGeo, tileMat);
        tile.position.set(pos.x, ch === "X" ? -0.04 : 0, pos.z);
        tile.receiveShadow = true;
        scene.add(tile);

        // 1. Lava Pit (X) — Glowing molten bubbles
        if (ch === "X") {
          hasLava = true;
          const offsets = [
            [-0.22, -0.18],
            [0.24, 0.12],
            [-0.05, 0.25],
          ];
          offsets.forEach(([ox, oz], idx) => {
            const bubble = new THREE.Mesh(lavaBubbleGeo, lavaBubbleMat);
            bubble.position.set(pos.x + ox, 0.08, pos.z + oz);
            scene.add(bubble);
            lavaBubbles.push({
              mesh: bubble,
              phase: r * 1.3 + c * 0.9 + idx * 2.1,
            });
          });
        }

        // 2. Crystal Spikes (T) — 4 animated popping metallic spikes
        if (ch === "T") {
          const spikeGroup = new THREE.Group();
          spikeGroup.position.set(pos.x, 0.18, pos.z);
          const spikeOffsets = [
            [-0.24, -0.24],
            [0.24, -0.24],
            [-0.24, 0.24],
            [0.24, 0.24],
          ];
          spikeOffsets.forEach(([sx, sz]) => {
            const cone = new THREE.Mesh(spikeGeo, spikeMat);
            cone.position.set(sx, 0.14, sz);
            cone.castShadow = true;
            spikeGroup.add(cone);
          });
          scene.add(spikeGroup);
          spikeGroups.push({ group: spikeGroup, phase: r * 0.8 + c * 1.1 });
        }

        // 3. Laser Barrier (L) — Twin sci-fi emitter pillars + 3 neon laser beams
        if (ch === "L") {
          hasLasers = true;
          const laserGroup = new THREE.Group();
          laserGroup.position.set(pos.x, 0.08, pos.z);

          const pLeft = new THREE.Mesh(laserPillarGeo, laserPillarMat);
          pLeft.position.set(-TILE_SIZE * 0.38, 0.41, 0);
          pLeft.castShadow = true;
          const pRight = new THREE.Mesh(laserPillarGeo, laserPillarMat);
          pRight.position.set(TILE_SIZE * 0.38, 0.41, 0);
          pRight.castShadow = true;
          laserGroup.add(pLeft, pRight);

          [0.22, 0.44, 0.66].forEach((beamY) => {
            const beam = new THREE.Mesh(laserBeamGeo, laserBeamMat);
            beam.rotation.z = Math.PI / 2;
            beam.position.set(0, beamY, 0);
            laserGroup.add(beam);
          });

          scene.add(laserGroup);
        }

        // 4. Crystal Boulder / Energy Pylon (P)
        if (ch === "P") {
          const boulder = new THREE.Mesh(boulderGeo, boulderMat);
          boulder.position.set(pos.x, 0.44, pos.z);
          boulder.rotation.set(r * 0.4, c * 0.7, 0.2);
          boulder.castShadow = true;
          boulder.receiveShadow = true;
          scene.add(boulder);

          const ring = new THREE.Mesh(boulderRingGeo, boulderRingMat);
          ring.position.set(pos.x, 0.48, pos.z);
          ring.rotation.x = Math.PI / 2.4;
          scene.add(ring);
          boulderRings.push(ring);
        }

        // Walls (#)
        if (ch === "#") {
          const wall = new THREE.Mesh(wallGeo, wallMat);
          wall.position.set(pos.x, 0.48, pos.z);
          wall.castShadow = true;
          wall.receiveShadow = true;
          scene.add(wall);

          const cap = new THREE.Mesh(wallCapGeo, wallCapMat);
          cap.position.set(pos.x, 0.96, pos.z);
          cap.castShadow = true;
          scene.add(cap);
        }

        // Stars (*)
        if (ch === "*") {
          const star = new THREE.Mesh(starGeo, starMat);
          star.position.set(pos.x, 0.56, pos.z);
          star.castShadow = true;
          scene.add(star);
          starMeshes.set(starKey(r, c), star);
        }

        // Goal Portal (G)
        if (ch === "G") {
          const outerGeo = trackGeo(new THREE.TorusGeometry(0.42, 0.06, 12, 28));
          const outerMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x34d399,
              emissive: 0x10b981,
              emissiveIntensity: 0.7,
              roughness: 0.2,
            })
          );
          goalRingOuter = new THREE.Mesh(outerGeo, outerMat);
          goalRingOuter.position.set(pos.x, 0.52, pos.z);
          scene.add(goalRingOuter);

          const innerGeo = trackGeo(new THREE.TorusGeometry(0.28, 0.045, 10, 24));
          const innerMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x38bdf8,
              emissive: 0x0ea5e9,
              emissiveIntensity: 0.7,
              roughness: 0.2,
            })
          );
          goalRingInner = new THREE.Mesh(innerGeo, innerMat);
          goalRingInner.position.set(pos.x, 0.52, pos.z);
          scene.add(goalRingInner);
        }
      }
    }

    // Build Adorable 3D Student Robot
    const robot = new THREE.Group();
    const bodyGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.56, 0.54));
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.25,
        metalness: 0.1,
      })
    );
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.44;
    body.castShadow = true;
    robot.add(body);

    const visorGeo = trackGeo(new THREE.BoxGeometry(0.48, 0.22, 0.08));
    const visorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.15,
        metalness: 0.5,
      })
    );
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0, 0.48, 0.26);
    robot.add(visor);

    const eyeGeo = trackGeo(new THREE.SphereGeometry(0.055, 12, 12));
    const eyeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.9,
      })
    );
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.11, 0.48, 0.3);
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.11, 0.48, 0.3);
    robot.add(leftEye, rightEye);

    const hoverGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.16, 16));
    const hoverMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x4f46e5,
        roughness: 0.3,
        metalness: 0.3,
      })
    );
    const hoverBase = new THREE.Mesh(hoverGeo, hoverMat);
    hoverBase.position.y = 0.12;
    hoverBase.castShadow = true;
    robot.add(hoverBase);

    const stemGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 8));
    const stemMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6 })
    );
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.y = 0.82;
    robot.add(stem);

    const bulbGeo = trackGeo(new THREE.SphereGeometry(0.08, 12, 12));
    const bulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.8,
      })
    );
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.y = 0.94;
    robot.add(bulb);

    const arrowGeo = trackGeo(new THREE.ConeGeometry(0.12, 0.24, 10));
    const arrowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.65,
      })
    );
    const arrow = new THREE.Mesh(arrowGeo, arrowMat);
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 0.14, 0.44);
    robot.add(arrow);

    const initWorld = gridToWorld(parsed.start.row, parsed.start.col);
    robot.position.set(initWorld.x, 0.08, initWorld.z);
    robot.rotation.y = dirToYaw(level.startDir);
    scene.add(robot);

    // Pointer Orbit Drag Listeners
    const canvasEl = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      cameraCtrlRef.current.isDragging = true;
      cameraCtrlRef.current.lastX = e.clientX;
      cameraCtrlRef.current.lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!cameraCtrlRef.current.isDragging) return;
      const dx = e.clientX - cameraCtrlRef.current.lastX;
      const dy = e.clientY - cameraCtrlRef.current.lastY;
      cameraCtrlRef.current.lastX = e.clientX;
      cameraCtrlRef.current.lastY = e.clientY;
      cameraCtrlRef.current.azimuth -= dx * 0.008;
      cameraCtrlRef.current.polar = Math.max(
        0.12,
        Math.min(1.25, cameraCtrlRef.current.polar - dy * 0.006)
      );
    };
    const onPointerUp = () => {
      cameraCtrlRef.current.isDragging = false;
    };

    canvasEl.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 280);
        const h = Math.max(entry.contentRect.height, 260);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Animation Loop
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const curFrame = frameRef.current;

      const ctrl = cameraCtrlRef.current;
      const camX = ctrl.distance * Math.sin(ctrl.polar) * Math.sin(ctrl.azimuth);
      const camY = ctrl.distance * Math.cos(ctrl.polar);
      const camZ = ctrl.distance * Math.sin(ctrl.polar) * Math.cos(ctrl.azimuth);
      camera.position.set(camX, camY, camZ);
      camera.lookAt(0, 0.2, 0);

      // Robot Movement
      const targetPos = gridToWorld(curFrame.row, curFrame.col);
      const distSq =
        (targetPos.x - robot.position.x) ** 2 +
        (targetPos.z - robot.position.z) ** 2;
      robot.position.x += (targetPos.x - robot.position.x) * 0.18;
      robot.position.z += (targetPos.z - robot.position.z) * 0.18;

      const hop = Math.min(0.28, Math.sqrt(distSq) * 0.35);
      const idleBob = Math.sin(t * 3.2) * 0.03;
      const winJump =
        curFrame.status === "won" ? Math.abs(Math.sin(t * 6)) * 0.32 : 0;
      robot.position.y = 0.08 + hop + idleBob + winJump;

      if (curFrame.status === "won") {
        robot.rotation.y += 0.08;
      } else {
        const targetYaw = dirToYaw(curFrame.dir);
        robot.rotation.y += shortestAngleDiff(robot.rotation.y, targetYaw) * 0.22;
      }

      if (
        curFrame.status === "crashed-wall" ||
        curFrame.status === "crashed-hazard"
      ) {
        robot.position.x += Math.sin(t * 42) * 0.02;
      }

      // Animate Stars
      const collectedSet = new Set(curFrame.collectedStars);
      starMeshes.forEach((mesh, key) => {
        const isCollected = collectedSet.has(key);
        if (isCollected) {
          mesh.scale.lerp(new THREE.Vector3(0.001, 0.001, 0.001), 0.25);
          mesh.visible = mesh.scale.x > 0.02;
        } else {
          mesh.visible = true;
          mesh.scale.lerp(new THREE.Vector3(1, 1, 1), 0.2);
          mesh.rotation.y = t * 2.2;
          mesh.position.y = 0.56 + Math.sin(t * 3.1 + mesh.position.x) * 0.08;
        }
      });

      // Animate Goal Portal Rings
      if (goalRingOuter && goalRingInner) {
        goalRingOuter.rotation.y = t * 1.4;
        goalRingOuter.rotation.x = Math.sin(t * 0.9) * 0.35;
        goalRingInner.rotation.y = -t * 2.1;
        goalRingInner.rotation.z = t * 1.1;
      }

      // Animate 3D Obstacles
      if (hasLava) {
        lavaMat.emissiveIntensity = 0.65 + Math.sin(t * 4.5) * 0.25;
        lavaBubbles.forEach(({ mesh, phase }) => {
          const wave = (Math.sin(t * 3.2 + phase) + 1) * 0.5;
          mesh.position.y = 0.04 + wave * 0.14;
          const s = 0.6 + wave * 0.65;
          mesh.scale.set(s, s, s);
        });
      }

      if (spikeGroups.length > 0) {
        spikeGroups.forEach(({ group, phase }) => {
          group.position.y = 0.12 + Math.abs(Math.sin(t * 3.4 + phase)) * 0.14;
        });
      }

      if (hasLasers) {
        laserBeamMat.emissiveIntensity = 0.9 + Math.sin(t * 10) * 0.35;
        laserBeamMat.opacity = 0.72 + Math.sin(t * 10) * 0.2;
      }

      if (boulderRings.length > 0) {
        boulderRings.forEach((ring, idx) => {
          ring.rotation.z = t * (1.2 + (idx % 2) * 0.4);
        });
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      canvasEl.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, [level]);

  return (
    <div className="relative h-[340px] w-full overflow-hidden rounded-[26px] border-2 border-slate-200/90 bg-sky-100 shadow-inner sm:h-[420px]">
      <div
        ref={containerRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Compact 3D Obstacles Legend in Current Stage */}
      <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1">
        {stageObstacles.hasLava && (
          <span className="rounded-full bg-slate-900/75 px-2.5 py-1 text-[10px] font-extrabold text-orange-300 backdrop-blur-sm">
            🔥 ลาวา
          </span>
        )}
        {stageObstacles.hasSpikes && (
          <span className="rounded-full bg-slate-900/75 px-2.5 py-1 text-[10px] font-extrabold text-rose-300 backdrop-blur-sm">
            ⚠️ หนาม
          </span>
        )}
        {stageObstacles.hasLaser && (
          <span className="rounded-full bg-slate-900/75 px-2.5 py-1 text-[10px] font-extrabold text-pink-300 backdrop-blur-sm">
            ⚡ เลเซอร์
          </span>
        )}
        {stageObstacles.hasBoulder && (
          <span className="rounded-full bg-slate-900/75 px-2.5 py-1 text-[10px] font-extrabold text-sky-200 backdrop-blur-sm">
            🪨 หินคริสตัล
          </span>
        )}
      </div>

      {/* Compact Camera Controls */}
      <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-2xl border border-white/60 bg-white/85 p-1 shadow-sm backdrop-blur-md">
        <button
          type="button"
          onClick={() =>
            setCameraMode((prev) => (prev === "isometric" ? "top" : "isometric"))
          }
          title="สลับมุมกล้อง 3D / มุมบน"
          className="inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-[11px] font-extrabold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
        >
          <Compass className="h-3.5 w-3.5 text-indigo-600" />
          <span>{cameraMode === "isometric" ? "3D" : "Top"}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            cameraCtrlRef.current.distance = Math.max(
              5.5,
              cameraCtrlRef.current.distance - 1.2
            );
          }}
          aria-label="ซูมเข้า"
          className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            cameraCtrlRef.current.distance = Math.min(
              26,
              cameraCtrlRef.current.distance + 1.4
            );
          }}
          aria-label="ซูมออก"
          className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setCameraMode("isometric");
            cameraCtrlRef.current.azimuth = 0.52;
            cameraCtrlRef.current.polar = 0.84;
          }}
          aria-label="รีเซ็ตมุมกล้อง"
          className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Live Execution Status Pill */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex justify-center">
        <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full border border-white/50 bg-slate-900/80 px-3.5 py-1.5 text-xs font-bold text-white shadow-md backdrop-blur-md">
          {frame.message}
        </span>
      </div>
    </div>
  );
}
