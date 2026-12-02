"use client";

import * as React from "react";
import * as THREE from "three";

export type AdventureCameraFocus =
  | "menu"
  | "island1-zoom"
  | "briefing"
  | "mission1"
  | "mission2"
  | "mission3"
  | "celebrate";

export type CharacterMood = "idle" | "walk" | "jump" | "celebrate" | "hint";

interface FlowchartAdventureCanvas3DProps {
  focus: AdventureCameraFocus;
  mood: CharacterMood;
  className?: string;
}

function hasWebGL(): boolean {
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

const CAMERA_PRESETS: Record<
  AdventureCameraFocus,
  { pos: [number, number, number]; look: [number, number, number] }
> = {
  menu: { pos: [0, 7.5, 19.5], look: [0, 0.8, 0] },
  "island1-zoom": { pos: [-5.8, 4.4, 9.2], look: [-5.2, 1.3, 0.4] },
  briefing: { pos: [-4.6, 3.6, 7.4], look: [-5.2, 1.6, 0.6] },
  mission1: { pos: [-6.8, 4.2, 8.8], look: [-5.2, 1.2, 0.2] },
  mission2: { pos: [-3.4, 4.5, 8.6], look: [-5.2, 1.2, 0.2] },
  mission3: { pos: [-5.2, 5.2, 8.2], look: [-5.2, 1.4, 0.2] },
  celebrate: { pos: [-5.2, 3.2, 6.4], look: [-5.2, 1.8, 0.4] },
};

export function FlowchartAdventureCanvas3D({
  focus,
  mood,
  className = "h-full w-full",
}: FlowchartAdventureCanvas3DProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [webglSupported] = React.useState<boolean>(() => hasWebGL());
  const [isLoaded, setIsLoaded] = React.useState(false);

  const liveRef = React.useRef({ focus, mood, yawOffset: 0, isDragging: false, lastX: 0 });
  React.useEffect(() => {
    liveRef.current.focus = focus;
    liveRef.current.mood = mood;
  }, [focus, mood]);

  React.useEffect(() => {
    if (!webglSupported) return;
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#49B9F5");
    scene.fog = new THREE.Fog("#EAF6FF", 26, 62);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 260);
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 7.5, 19.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const tMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    // Lighting
    scene.add(new THREE.HemisphereLight(0xffffff, 0x38b77b, 1.15));
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.25);
    sun.position.set(14, 22, 16);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -18;
    sun.shadow.camera.right = 18;
    sun.shadow.camera.top = 14;
    sun.shadow.camera.bottom = -14;
    scene.add(sun);

    // Helper: Floating Island Builder
    const buildFloatingIsland = (
      x: number,
      y: number,
      z: number,
      radius: number,
      grassColor: number,
      locked: boolean
    ) => {
      const group = new THREE.Group();
      group.position.set(x, y, z);

      // Rock underside cone
      const rockMesh = new THREE.Mesh(
        tGeo(new THREE.ConeGeometry(radius * 0.96, radius * 1.15, 10)),
        tMat(
          new THREE.MeshStandardMaterial({
            color: locked ? 0x64748b : 0x92400e,
            roughness: 0.85,
            flatShading: true,
          })
        )
      );
      rockMesh.rotation.x = Math.PI;
      rockMesh.position.y = -radius * 0.58;
      rockMesh.castShadow = true;
      group.add(rockMesh);

      // Lush grass cap
      const capMesh = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(radius, radius * 0.94, 0.65, 16)),
        tMat(
          new THREE.MeshStandardMaterial({
            color: grassColor,
            roughness: 0.6,
          })
        )
      );
      capMesh.position.y = 0.25;
      capMesh.receiveShadow = true;
      group.add(capMesh);

      // Locked golden padlock monument
      if (locked) {
        const lockBody = new THREE.Mesh(
          tGeo(new THREE.BoxGeometry(1.1, 1.0, 0.45)),
          tMat(
            new THREE.MeshStandardMaterial({
              color: 0xffc83d,
              emissive: new THREE.Color(0xd97706),
              emissiveIntensity: 0.35,
              metalness: 0.45,
              roughness: 0.25,
            })
          )
        );
        lockBody.position.set(0, 1.35, 0);
        group.add(lockBody);

        const shackle = new THREE.Mesh(
          tGeo(new THREE.TorusGeometry(0.38, 0.11, 10, 20, Math.PI)),
          tMat(
            new THREE.MeshStandardMaterial({
              color: 0xfef08a,
              metalness: 0.6,
              roughness: 0.2,
            })
          )
        );
        shackle.position.set(0, 1.85, 0);
        group.add(shackle);
      }

      scene.add(group);
      return group;
    };

    // 3 Floating Islands
    const island1 = buildFloatingIsland(-5.2, 0, 0.2, 4.4, 0x38b77b, false);
    const island2 = buildFloatingIsland(2.4, 0.9, -2.5, 3.1, 0x94a3b8, true);
    const island3 = buildFloatingIsland(8.2, 1.7, 0.6, 2.9, 0x94a3b8, true);

    // Wooden Bridge connecting Island 1 -> Island 2
    const bridgeGroup = new THREE.Group();
    const plankGeo = tGeo(new THREE.BoxGeometry(0.42, 0.1, 1.15));
    const plankMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 })
    );
    for (let i = 0; i < 8; i += 1) {
      const plank = new THREE.Mesh(plankGeo, plankMat);
      const frac = i / 7;
      plank.position.set(
        THREE.MathUtils.lerp(-1.1, -0.3, frac) + frac * 1.1,
        0.52 + Math.sin(frac * Math.PI) * 0.28 + frac * 0.6,
        THREE.MathUtils.lerp(-0.2, -1.6, frac)
      );
      plank.rotation.y = 0.42;
      bridgeGroup.add(plank);
    }
    scene.add(bridgeGroup);

    // Fantasy Castle on Island 1
    const castleGroup = new THREE.Group();
    castleGroup.position.set(-1.3, 0.58, -1.8);
    const castleWallMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
    );
    const roofMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0x2463b7, roughness: 0.35 })
    );
    const goldMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xffc83d,
        emissive: new THREE.Color(0xd97706),
        emissiveIntensity: 0.25,
        metalness: 0.5,
        roughness: 0.25,
      })
    );

    const keep = new THREE.Mesh(tGeo(new THREE.BoxGeometry(1.7, 1.8, 1.4)), castleWallMat);
    keep.position.y = 0.9;
    keep.castShadow = true;
    castleGroup.add(keep);

    const towerPositions: Array<[number, number, number]> = [
      [-0.85, 1.15, 0.65],
      [0.85, 1.15, 0.65],
      [0, 1.65, -0.2],
    ];
    towerPositions.forEach(([tx, ty, tz]) => {
      const tower = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.36, 0.4, ty * 1.4, 12)),
        castleWallMat
      );
      tower.position.set(tx, ty * 0.7, tz);
      tower.castShadow = true;
      castleGroup.add(tower);

      const roof = new THREE.Mesh(
        tGeo(new THREE.ConeGeometry(0.48, 0.9, 12)),
        roofMat
      );
      roof.position.set(tx, ty * 1.4 + 0.42, tz);
      castleGroup.add(roof);

      const spire = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.11, 10, 10)), goldMat);
      spire.position.set(tx, ty * 1.4 + 0.9, tz);
      castleGroup.add(spire);
    });
    island1.add(castleGroup);

    // Waterfall pouring off Island 1 edge
    const waterfallDrops: THREE.Mesh[] = [];
    const waterMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(0x0284c7),
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.82,
      })
    );
    const waterfallStrip = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(0.95, 3.8, 0.22)),
      waterMat
    );
    waterfallStrip.position.set(2.9, -1.35, 2.3);
    waterfallStrip.rotation.y = 0.65;
    island1.add(waterfallStrip);

    const dropGeo = tGeo(new THREE.SphereGeometry(0.14, 8, 8));
    for (let i = 0; i < 8; i += 1) {
      const drop = new THREE.Mesh(dropGeo, waterMat);
      drop.position.set(2.85 + (i % 3) * 0.18 - 0.18, 0.2 - i * 0.45, 2.35);
      island1.add(drop);
      waterfallDrops.push(drop);
    }

    // Treasure Chest on Island 1
    const chestGroup = new THREE.Group();
    chestGroup.position.set(1.9, 0.82, 0.8);
    const chestBase = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(0.75, 0.46, 0.52)),
      plankMat
    );
    chestGroup.add(chestBase);
    const chestTrim = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(0.79, 0.1, 0.56)),
      goldMat
    );
    chestTrim.position.y = 0.14;
    chestGroup.add(chestTrim);
    island1.add(chestGroup);

    // Instanced Trees & Rocks on Island 1
    const treeCoords: Array<[number, number]> = [
      [-3.1, -0.6],
      [-2.7, 1.5],
      [2.6, -1.3],
      [1.2, -2.8],
      [-0.3, 2.9],
      [-2.2, -2.5],
    ];
    const trunkInst = new THREE.InstancedMesh(
      tGeo(new THREE.CylinderGeometry(0.11, 0.15, 0.72, 8)),
      plankMat,
      treeCoords.length
    );
    const crownInst = new THREE.InstancedMesh(
      tGeo(new THREE.ConeGeometry(0.55, 1.2, 8)),
      tMat(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 })),
      treeCoords.length
    );
    const dummy = new THREE.Object3D();
    treeCoords.forEach(([tx, tz], i) => {
      dummy.position.set(tx, 0.92, tz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 1.65, tz);
      dummy.updateMatrix();
      crownInst.setMatrixAt(i, dummy.matrix);
    });
    island1.add(trunkInst);
    island1.add(crownInst);

    // Spinning Gold Coins & Floating Stars on Island 1
    const coins: THREE.Mesh[] = [];
    const coinGeo = tGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 16));
    const coinSpots: Array<[number, number]> = [
      [-1.5, 1.8],
      [0.6, 2.1],
      [2.2, -0.1],
    ];
    coinSpots.forEach(([cx, cz]) => {
      const c = new THREE.Mesh(coinGeo, goldMat);
      c.rotation.x = Math.PI / 2;
      c.position.set(cx, 1.2, cz);
      island1.add(c);
      coins.push(c);
    });

    // Floating Flowchart Crystal (Hero Artifact on Island 1)
    const crystalMesh = new THREE.Mesh(
      tGeo(new THREE.OctahedronGeometry(0.45, 0)),
      tMat(
        new THREE.MeshStandardMaterial({
          color: 0x9865d8,
          emissive: new THREE.Color(0x9865d8),
          emissiveIntensity: 0.55,
          roughness: 0.15,
          metalness: 0.25,
        })
      )
    );
    crystalMesh.position.set(0, 2.25, 0.2);
    island1.add(crystalMesh);

    // Stylized 3D Adventurer Character
    const adventurer = new THREE.Group();
    adventurer.position.set(-0.85, 0.6, 0.95);
    const bodyMat = tMat(new THREE.MeshStandardMaterial({ color: 0x2463b7, roughness: 0.4 }));
    const skinMat = tMat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.5 }));
    const hairMat = tMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
    const scarfMat = tMat(new THREE.MeshStandardMaterial({ color: 0xff914d, roughness: 0.4 }));

    const torso = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.24, 0.36, 8, 12)), bodyMat);
    torso.position.y = 0.52;
    torso.castShadow = true;
    adventurer.add(torso);

    const scarf = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.23, 0.06, 8, 16)), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.78;
    adventurer.add(scarf);

    const head = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.26, 16, 16)), skinMat);
    head.position.y = 1.04;
    head.castShadow = true;
    adventurer.add(head);

    const cap = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.27, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)), hairMat);
    cap.position.y = 1.08;
    adventurer.add(cap);

    const leftArm = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.08, 0.28, 6, 8)), bodyMat);
    leftArm.position.set(-0.34, 0.58, 0);
    adventurer.add(leftArm);

    const rightArm = new THREE.Mesh(tGeo(new THREE.CapsuleGeometry(0.08, 0.28, 6, 8)), bodyMat);
    rightArm.position.set(0.34, 0.58, 0);
    adventurer.add(rightArm);

    island1.add(adventurer);

    // Stylized 3D Logic Bot Companion
    const logicBot = new THREE.Group();
    logicBot.position.set(0.95, 1.55, 0.85);
    const botBody = new THREE.Mesh(
      tGeo(new THREE.SphereGeometry(0.32, 18, 18)),
      tMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.15 }))
    );
    logicBot.add(botBody);

    const visor = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(0.42, 0.18, 0.14)),
      tMat(
        new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          emissive: new THREE.Color(0x49b9f5),
          emissiveIntensity: 0.65,
        })
      )
    );
    visor.position.set(0, 0.04, 0.26);
    logicBot.add(visor);

    const antenna = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 8)),
      goldMat
    );
    antenna.position.set(0, 0.4, 0);
    logicBot.add(antenna);

    const antennaTip = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.075, 10, 10)), goldMat);
    antennaTip.position.set(0, 0.55, 0);
    logicBot.add(antennaTip);

    island1.add(logicBot);

    // Fluffy Animated Clouds
    const clouds: Array<{ group: THREE.Group; speed: number; baseX: number }> = [];
    const cloudMat = tMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));
    const cloudGeo = tGeo(new THREE.SphereGeometry(0.75, 10, 10));
    for (let i = 0; i < 7; i += 1) {
      const cg = new THREE.Group();
      for (let j = 0; j < 3; j += 1) {
        const puff = new THREE.Mesh(cloudGeo, cloudMat);
        puff.position.set((j - 1) * 0.72, j === 1 ? 0.28 : 0, 0);
        puff.scale.setScalar(j === 1 ? 1.1 : 0.78);
        cg.add(puff);
      }
      const bx = -14 + i * 4.8;
      cg.position.set(bx, 5.2 + (i % 3) * 1.4, -7 - (i % 3) * 2.5);
      scene.add(cg);
      clouds.push({ group: cg, speed: 0.35 + (i % 3) * 0.12, baseX: bx });
    }

    // Gentle child-friendly drag orbit (clamped so it never makes kids dizzy)
    const canvasEl = renderer.domElement;
    const onDown = (e: PointerEvent) => {
      liveRef.current.isDragging = true;
      liveRef.current.lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!liveRef.current.isDragging) return;
      const dx = e.clientX - liveRef.current.lastX;
      liveRef.current.lastX = e.clientX;
      liveRef.current.yawOffset = Math.max(
        -0.55,
        Math.min(0.55, liveRef.current.yawOffset - dx * 0.004)
      );
    };
    const onUp = () => {
      liveRef.current.isDragging = false;
    };
    canvasEl.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 260);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();
    const currentLook = new THREE.Vector3(0, 0.8, 0);
    const clock = new THREE.Clock();
    let rafId = 0;

    setIsLoaded(true);

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const { focus: curFocus, mood: curMood, yawOffset } = liveRef.current;

      // Floating island bobbing
      island1.position.y = Math.sin(t * 0.9) * 0.14;
      island2.position.y = 0.9 + Math.sin(t * 0.8 + 1.4) * 0.18;
      island3.position.y = 1.7 + Math.sin(t * 0.85 + 2.7) * 0.18;

      // Clouds drift
      clouds.forEach((c) => {
        c.group.position.x = ((c.baseX + t * c.speed + 18) % 36) - 18;
      });

      // Waterfall droplets
      waterfallDrops.forEach((d, idx) => {
        const cyc = (t * 2.2 + idx * 0.35) % 3.4;
        d.position.y = 0.25 - cyc;
      });

      // Coins & Crystal
      coins.forEach((c, idx) => {
        c.rotation.z = t * 2.2 + idx;
        c.position.y = 1.15 + Math.sin(t * 2.8 + idx) * 0.12;
      });
      crystalMesh.rotation.y = t * 1.3;
      crystalMesh.position.y = 2.25 + Math.sin(t * 2.2) * 0.15;

      // Adventurer animation
      if (curMood === "celebrate" || curMood === "jump") {
        adventurer.position.y = 0.6 + Math.abs(Math.sin(t * 6)) * 0.45;
        leftArm.rotation.z = 2.4 + Math.sin(t * 10) * 0.25;
        rightArm.rotation.z = -2.4 - Math.sin(t * 10) * 0.25;
      } else if (curMood === "walk") {
        adventurer.position.y = 0.6 + Math.abs(Math.sin(t * 5)) * 0.1;
        leftArm.rotation.x = Math.sin(t * 5) * 0.4;
        rightArm.rotation.x = -Math.sin(t * 5) * 0.4;
      } else {
        adventurer.position.y = 0.6 + Math.sin(t * 2.4) * 0.04;
        leftArm.rotation.z = 0.15;
        rightArm.rotation.z = -0.15;
        leftArm.rotation.x = 0;
        rightArm.rotation.x = 0;
      }

      // Logic Bot hover animation
      logicBot.position.y = 1.55 + Math.sin(t * 3.1) * 0.16;
      logicBot.rotation.y =
        curMood === "hint"
          ? Math.sin(t * 6) * 0.35
          : Math.sin(t * 1.4) * 0.25;

      // Smooth Camera Transition
      const preset = CAMERA_PRESETS[curFocus];
      desiredPos.set(
        preset.pos[0] + Math.sin(yawOffset) * 3.5,
        preset.pos[1],
        preset.pos[2] + (Math.cos(yawOffset) - 1) * 2.0
      );
      desiredLook.set(preset.look[0], preset.look[1], preset.look[2]);
      camera.position.lerp(desiredPos, 0.065);
      currentLook.lerp(desiredLook, 0.065);
      camera.lookAt(currentLook);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      canvasEl.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, [webglSupported]);

  if (!webglSupported) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-3xl border-2 border-[#FFC83D] bg-gradient-to-b from-[#49B9F5] to-[#EAF6FF] p-6 text-center ${className}`}
      >
        <p className="text-base font-extrabold text-[#2463B7]">
          🏝️ โลกผังงาน 2D Fallback Mode
        </p>
        <p className="mt-1 text-xs font-semibold text-slate-700">
          อุปกรณ์นี้ไม่รองรับ WebGL — สามารถเล่นครบทั้ง 3 ภารกิจได้ตามปกติ!
        </p>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div
        ref={containerRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#49B9F5]/80 text-white font-bold">
          กำลังโหลดโลก 3D แห่งผังงาน...
        </div>
      )}
    </div>
  );
}
