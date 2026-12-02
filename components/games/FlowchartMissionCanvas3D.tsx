"use client";

import * as React from "react";
import * as THREE from "three";
import { Compass, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import {
  NODE_KIND_META,
  type FlowchartMissionLevel,
  type FlowchartTraceFrame,
} from "@/lib/flowchart-mission-engine";

interface FlowchartMissionCanvas3DProps {
  level: FlowchartMissionLevel;
  placements: Record<string, string>;
  activeFrame: FlowchartTraceFrame | null;
  selectedSlotId: string | null;
  onSelectSlot?: (slotId: string) => void;
}

const SPACING_X = 2.05;
const SPACING_Z = 1.85;

function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

export function FlowchartMissionCanvas3D({
  level,
  placements,
  activeFrame,
  selectedSlotId,
}: FlowchartMissionCanvas3DProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [cameraMode, setCameraMode] = React.useState<"isometric" | "top">(
    "isometric"
  );
  const [webglReady] = React.useState<boolean>(() => detectWebGLSupport());

  const stateRef = React.useRef({
    placements,
    activeFrame,
    selectedSlotId,
  });

  React.useEffect(() => {
    stateRef.current = { placements, activeFrame, selectedSlotId };
  }, [placements, activeFrame, selectedSlotId]);

  const cameraCtrlRef = React.useRef({
    azimuth: 0.42,
    polar: 0.88,
    distance: 13.5,
    isDragging: false,
    lastX: 0,
    lastY: 0,
  });

  React.useEffect(() => {
    const maxZ = Math.max(...level.slots.map((s) => s.gridZ), 4);
    cameraCtrlRef.current.distance = Math.max(11.5, maxZ * 2.45);
    if (cameraMode === "top") {
      cameraCtrlRef.current.polar = 0.14;
      cameraCtrlRef.current.azimuth = 0;
    } else {
      cameraCtrlRef.current.polar = 0.86;
      cameraCtrlRef.current.azimuth = 0.42;
    }
  }, [level, cameraMode]);

  React.useEffect(() => {
    if (!webglReady) return;
    const container = containerRef.current;
    if (!container) return;

    const minX = Math.min(...level.slots.map((s) => s.gridX));
    const maxX = Math.max(...level.slots.map((s) => s.gridX));
    const minZ = Math.min(...level.slots.map((s) => s.gridZ));
    const maxZ = Math.max(...level.slots.map((s) => s.gridZ));
    const centerX = ((minX + maxX) / 2) * SPACING_X;
    const centerZ = ((minZ + maxZ) / 2) * SPACING_Z;

    const slotToWorld = (gridX: number, gridZ: number) =>
      new THREE.Vector3(
        gridX * SPACING_X - centerX,
        0.72,
        gridZ * SPACING_Z - centerZ
      );

    // Scene & Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(level.theme.skyHex);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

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

    // Lights
    scene.add(new THREE.HemisphereLight(0xffffff, 0x94a3b8, 1.1));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(10, 18, 12);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 55;
    dirLight.shadow.camera.left = -12;
    dirLight.shadow.camera.right = 12;
    dirLight.shadow.camera.top = 12;
    dirLight.shadow.camera.bottom = -12;
    scene.add(dirLight);

    // Floating Cyber Platform
    const boardW = Math.max(7.6, (maxX - minX) * SPACING_X + 4.4);
    const boardD = Math.max(9.2, (maxZ - minZ) * SPACING_Z + 3.8);

    const deckGeo = trackGeo(new THREE.BoxGeometry(boardW, 0.52, boardD));
    const deckMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: level.theme.platformHex,
        roughness: 0.42,
        metalness: 0.25,
      })
    );
    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.position.set(0, -0.32, 0);
    deckMesh.receiveShadow = true;
    scene.add(deckMesh);

    // Glowing Rim Frame
    const rimGeo = trackGeo(
      new THREE.BoxGeometry(boardW + 0.16, 0.12, boardD + 0.16)
    );
    const rimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: level.theme.accentHex,
        emissive: new THREE.Color(level.theme.glowHex),
        emissiveIntensity: 0.45,
        roughness: 0.3,
      })
    );
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.position.set(0, -0.05, 0);
    scene.add(rimMesh);

    // Holographic Grid Overlay
    const gridHelper = new THREE.GridHelper(
      Math.max(boardW, boardD) * 0.92,
      14,
      new THREE.Color(level.theme.gridHex),
      new THREE.Color(level.theme.accentHex)
    );
    gridHelper.position.set(0, -0.04, 0);
    scene.add(gridHelper);

    // Ambient Floating Crystals (InstancedMesh for performance)
    const crystalCount = 24;
    const crystalGeo = trackGeo(new THREE.OctahedronGeometry(0.16, 0));
    const crystalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: level.theme.glowHex,
        emissive: new THREE.Color(level.theme.accentHex),
        emissiveIntensity: 0.5,
        roughness: 0.2,
      })
    );
    const crystalInst = new THREE.InstancedMesh(
      crystalGeo,
      crystalMat,
      crystalCount
    );
    const crystalSeeds = Array.from({ length: crystalCount }, (_, i) => {
      const angle = (i / crystalCount) * Math.PI * 2;
      const radius = Math.max(boardW, boardD) * 0.58 + (i % 3) * 0.9;
      return {
        angle,
        radius,
        yBase: 0.4 + (i % 4) * 0.65,
        speed: 0.5 + (i % 5) * 0.18,
      };
    });
    scene.add(crystalInst);

    // Build 3D Flowchart Nodes
    const slotPositions = new Map<string, THREE.Vector3>();
    const nodeGroups = new Map<
      string,
      {
        group: THREE.Group;
        coreMat: THREE.MeshStandardMaterial;
        ringMesh: THREE.Mesh;
        ringMat: THREE.MeshStandardMaterial;
        expectedKind: FlowchartMissionLevel["slots"][number]["expectedKind"];
        baseY: number;
      }
    >();

    const pedestalGeo = trackGeo(new THREE.CylinderGeometry(0.58, 0.68, 0.14, 24));
    const pedestalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.5,
        metalness: 0.35,
      })
    );

    const ringGeo = trackGeo(new THREE.TorusGeometry(0.72, 0.045, 10, 32));

    for (const slot of level.slots) {
      const pos = slotToWorld(slot.gridX, slot.gridZ);
      slotPositions.set(slot.id, pos);

      // Pedestal on deck
      const ped = new THREE.Mesh(pedestalGeo, pedestalMat);
      ped.position.set(pos.x, 0.02, pos.z);
      ped.receiveShadow = true;
      scene.add(ped);

      const group = new THREE.Group();
      group.position.copy(pos);

      const meta = NODE_KIND_META[slot.expectedKind];
      const coreMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(meta.colorHex),
          emissive: new THREE.Color(meta.colorHex),
          emissiveIntensity: 0.2,
          roughness: 0.28,
          metalness: 0.18,
          transparent: true,
          opacity: 0.95,
        })
      );

      let coreGeo: THREE.BufferGeometry;
      if (slot.expectedKind === "start" || slot.expectedKind === "end") {
        coreGeo = trackGeo(new THREE.CylinderGeometry(0.52, 0.52, 0.32, 28));
      } else if (slot.expectedKind === "decision") {
        coreGeo = trackGeo(new THREE.OctahedronGeometry(0.56, 0));
      } else if (slot.expectedKind === "input" || slot.expectedKind === "output") {
        coreGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.34, 0.66));
      } else {
        coreGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.42, 0.72));
      }

      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      if (slot.expectedKind === "input" || slot.expectedKind === "output") {
        coreMesh.rotation.y = 0.26;
      }
      coreMesh.castShadow = true;
      coreMesh.receiveShadow = true;
      group.add(coreMesh);

      // Selection / Active Halo Ring
      const ringMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(meta.colorHex),
          emissive: new THREE.Color(meta.colorHex),
          emissiveIntensity: 0.6,
          roughness: 0.25,
          transparent: true,
          opacity: 0.65,
        })
      );
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.y = -0.35;
      group.add(ringMesh);

      scene.add(group);
      nodeGroups.set(slot.id, {
        group,
        coreMat,
        ringMesh,
        ringMat,
        expectedKind: slot.expectedKind,
        baseY: pos.y,
      });
    }

    // Build 3D Flowline Connectors with Arrowheads
    const addConnector = (
      fromId: string,
      toId: string,
      colorHex: number
    ) => {
      const a = slotPositions.get(fromId);
      const b = slotPositions.get(toId);
      if (!a || !b) return;

      const start = new THREE.Vector3(a.x, 0.22, a.z);
      const end = new THREE.Vector3(b.x, 0.22, b.z);
      const mid = start.clone().lerp(end, 0.5);
      mid.y = 0.32;

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 16, 0.055, 8, false));
      const tubeMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: new THREE.Color(colorHex),
          emissiveIntensity: 0.45,
          roughness: 0.3,
        })
      );
      scene.add(new THREE.Mesh(tubeGeo, tubeMat));

      // Arrow cone near target
      const arrowPos = curve.getPoint(0.72);
      const tangent = curve.getTangent(0.72).normalize();
      const coneGeo = trackGeo(new THREE.ConeGeometry(0.13, 0.28, 10));
      const coneMesh = new THREE.Mesh(coneGeo, tubeMat);
      coneMesh.position.copy(arrowPos);
      coneMesh.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        tangent
      );
      scene.add(coneMesh);
    };

    for (const slot of level.slots) {
      if (slot.nextSlotId) addConnector(slot.id, slot.nextSlotId, 0x38bdf8);
      if (slot.yesSlotId) addConnector(slot.id, slot.yesSlotId, 0x10b981);
      if (slot.noSlotId) addConnector(slot.id, slot.noSlotId, 0xf43f5e);
    }

    // Glowing Energy Data Orb (travels along active trace)
    const orbGroup = new THREE.Group();
    const orbGeo = trackGeo(new THREE.SphereGeometry(0.24, 20, 20));
    const orbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: new THREE.Color(0x38bdf8),
        emissiveIntensity: 1.4,
        roughness: 0.1,
      })
    );
    const orbMesh = new THREE.Mesh(orbGeo, orbMat);
    orbGroup.add(orbMesh);
    const orbLight = new THREE.PointLight(0x38bdf8, 1.8, 5);
    orbGroup.add(orbLight);
    orbGroup.visible = false;
    scene.add(orbGroup);

    const orbTarget = new THREE.Vector3(0, 1.35, 0);

    // Orbit Drag Controls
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
        0.16,
        Math.min(1.22, cameraCtrlRef.current.polar - dy * 0.006)
      );
    };
    const onPointerUp = () => {
      cameraCtrlRef.current.isDragging = false;
    };

    canvasEl.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const dummy = new THREE.Object3D();
    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Update Camera
      const ctrl = cameraCtrlRef.current;
      camera.position.set(
        ctrl.distance * Math.sin(ctrl.polar) * Math.sin(ctrl.azimuth),
        ctrl.distance * Math.cos(ctrl.polar),
        ctrl.distance * Math.sin(ctrl.polar) * Math.cos(ctrl.azimuth)
      );
      camera.lookAt(0, 0.35, 0);

      // Update Instanced Crystals
      crystalSeeds.forEach((seed, idx) => {
        const ang = seed.angle + t * 0.14 * seed.speed;
        dummy.position.set(
          Math.cos(ang) * seed.radius,
          seed.yBase + Math.sin(t * 1.8 + idx) * 0.22,
          Math.sin(ang) * seed.radius
        );
        dummy.rotation.set(t * 0.6 + idx, t * 0.9, 0);
        dummy.updateMatrix();
        crystalInst.setMatrixAt(idx, dummy.matrix);
      });
      crystalInst.instanceMatrix.needsUpdate = true;

      // Update Node Visual States
      const {
        placements: curPlace,
        activeFrame: curFrame,
        selectedSlotId: curSel,
      } = stateRef.current;

      for (const slot of level.slots) {
        const entry = nodeGroups.get(slot.id);
        if (!entry) continue;
        const isFilled = Boolean(slot.lockedBlockId ?? curPlace[slot.id]);
        const isActive = curFrame?.slotId === slot.id;
        const isError = isActive && curFrame?.status === "error";
        const isPassed = isActive && curFrame?.status === "passed";
        const isSelected = curSel === slot.id;

        entry.coreMat.opacity = isFilled ? 0.96 : 0.32;
        entry.coreMat.wireframe = !isFilled;

        if (isError) {
          entry.coreMat.emissive.setHex(0xef4444);
          entry.coreMat.emissiveIntensity = 0.9 + Math.sin(t * 14) * 0.35;
          entry.ringMat.color.setHex(0xef4444);
          entry.ringMat.emissive.setHex(0xef4444);
        } else if (isPassed || isActive) {
          entry.coreMat.emissive.setHex(0x38bdf8);
          entry.coreMat.emissiveIntensity = 0.85 + Math.sin(t * 8) * 0.25;
          entry.ringMat.color.setHex(0xfbbf24);
          entry.ringMat.emissive.setHex(0xfbbf24);
        } else if (isSelected) {
          entry.coreMat.emissive.setHex(0xfbbf24);
          entry.coreMat.emissiveIntensity = 0.65;
          entry.ringMat.color.setHex(0xfbbf24);
          entry.ringMat.emissive.setHex(0xfbbf24);
        } else {
          const baseHex = NODE_KIND_META[entry.expectedKind].colorHex;
          entry.coreMat.emissive.set(baseHex);
          entry.coreMat.emissiveIntensity = isFilled ? 0.24 : 0.1;
          entry.ringMat.color.set(baseHex);
          entry.ringMat.emissive.set(baseHex);
        }

        const bob =
          entry.expectedKind === "decision"
            ? Math.sin(t * 2.6 + slot.gridZ) * 0.08
            : Math.sin(t * 1.9 + slot.gridZ) * 0.04;
        entry.group.position.y = entry.baseY + bob + (isActive ? 0.18 : 0);
        if (entry.expectedKind === "decision") {
          entry.group.children[0].rotation.y = t * 0.9;
        }
        const ringScale = isActive || isSelected ? 1.18 + Math.sin(t * 6) * 0.08 : 1;
        entry.ringMesh.scale.set(ringScale, ringScale, 1);
      }

      // Animate Data Orb
      if (curFrame) {
        const targetPos = slotPositions.get(curFrame.slotId);
        if (targetPos) {
          orbGroup.visible = true;
          orbTarget.set(targetPos.x, targetPos.y + 0.72, targetPos.z);
          orbGroup.position.lerp(orbTarget, 0.18);
          const orbColor =
            curFrame.status === "error"
              ? 0xef4444
              : curFrame.status === "passed"
              ? 0x10b981
              : 0x38bdf8;
          orbMat.emissive.setHex(orbColor);
          orbLight.color.setHex(orbColor);
        }
      } else {
        orbGroup.visible = false;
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
  }, [level, webglReady]);

  if (!webglReady) {
    return (
      <div className="flex h-[320px] w-full flex-col items-center justify-center rounded-[26px] border-2 border-indigo-200 bg-gradient-to-br from-sky-50 to-indigo-100 p-6 text-center">
        <p className="text-sm font-extrabold text-indigo-800">
          โหมดแสดงผล 2D (อุปกรณ์ไม่รองรับ WebGL)
        </p>
        <p className="mt-1 text-xs font-medium text-slate-600">
          คุณยังสามารถออกแบบผังงานและทดสอบ Run ได้ครบทุกฟังก์ชันด้านล่าง
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-[320px] w-full overflow-hidden rounded-[26px] border-2 border-slate-200/90 bg-sky-100 shadow-inner sm:h-[380px]">
      <div
        ref={containerRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Legend */}
      <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1">
        <span className="rounded-full bg-slate-900/75 px-2.5 py-1 text-[10px] font-extrabold text-emerald-300 backdrop-blur-sm">
          🟢 Yes
        </span>
        <span className="rounded-full bg-slate-900/75 px-2.5 py-1 text-[10px] font-extrabold text-rose-300 backdrop-blur-sm">
          🔴 No
        </span>
        <span className="rounded-full bg-slate-900/75 px-2.5 py-1 text-[10px] font-extrabold text-amber-300 backdrop-blur-sm">
          ◇ Decision 3D
        </span>
      </div>

      {/* Camera Controls */}
      <div className="absolute right-3 top-3 flex items-center gap-1 rounded-2xl border border-white/60 bg-white/85 p-1 shadow-sm backdrop-blur-md">
        <button
          type="button"
          onClick={() =>
            setCameraMode((prev) => (prev === "isometric" ? "top" : "isometric"))
          }
          className="inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-[11px] font-extrabold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
        >
          <Compass className="h-3.5 w-3.5 text-indigo-600" />
          <span>{cameraMode === "isometric" ? "3D" : "Top"}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            cameraCtrlRef.current.distance = Math.max(
              7,
              cameraCtrlRef.current.distance - 1.4
            );
          }}
          aria-label="ซูมเข้า"
          className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-700 hover:bg-indigo-50 cursor-pointer"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            cameraCtrlRef.current.distance = Math.min(
              24,
              cameraCtrlRef.current.distance + 1.4
            );
          }}
          aria-label="ซูมออก"
          className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-700 hover:bg-indigo-50 cursor-pointer"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setCameraMode("isometric");
            cameraCtrlRef.current.azimuth = 0.42;
            cameraCtrlRef.current.polar = 0.86;
          }}
          aria-label="รีเซ็ตมุมกล้อง"
          className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-700 hover:bg-indigo-50 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Live Execution Message */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex justify-center">
        <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full border border-white/50 bg-slate-900/80 px-3.5 py-1.5 text-xs font-bold text-white shadow-md backdrop-blur-md">
          {activeFrame
            ? activeFrame.message
            : "เลือกช่องผังงานด้านล่าง แล้วกด ▶ Run เพื่อดูลูกบอลพลังงาน 3D วิ่งจำลอง"}
        </span>
      </div>
    </div>
  );
}
