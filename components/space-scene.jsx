"use client";

import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AdaptiveDpr, Float, Html, Line, OrbitControls, PerspectiveCamera, Sparkles, Stars } from "@react-three/drei";
import { Bloom, DepthOfField, EffectComposer } from "@react-three/postprocessing";
import * as THREE from "three";
import { planetData } from "@/components/planet-data";

export default function SpaceScene({ activeKey, storyProgress }) {
  const activePlanet = useMemo(
    () => planetData.find((planet) => planet.key === activeKey) ?? planetData[0],
    [activeKey]
  );

  return (
    <div className="fixed inset-0 z-0">
      <Canvas
        dpr={[1, 1.8]}
        gl={{ antialias: true, alpha: true }}
        shadows
        onCreated={({ gl }) => {
          gl.domElement.oncontextmenu = () => false;
        }}
      >
        <Suspense fallback={null}>
          <Scene activePlanet={activePlanet} storyProgress={storyProgress} />
        </Suspense>
      </Canvas>
    </div>
  );
}

function Scene({ activePlanet, storyProgress }) {
  const starCount = typeof window !== "undefined" && window.innerWidth < 768 ? 2200 : 4800;
  const controlsRef = useRef();
  const userControlRef = useRef(false);
  const userReleaseTimeoutRef = useRef();

  return (
    <>
      <color attach="background" args={["#02040a"]} />
      <fog attach="fog" args={["#02040a", 18, 260]} />
      <PerspectiveCamera makeDefault position={[0, 0.4, 10]} fov={40} />
      <ambientLight intensity={0.18} color="#a9cfff" />
      <directionalLight position={[8, 6, 8]} intensity={1.2} color="#ffe1ac" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <pointLight position={activePlanet.spotlight} intensity={activePlanet.isStar ? 4 : 1.6} distance={90} color="#ffd48b" />

      <CameraRig activePlanet={activePlanet} storyProgress={storyProgress} controlsRef={controlsRef} userControlRef={userControlRef} />
      <ConstellationField count={starCount} />
      <SubtleFlybyParticles progress={storyProgress} />
      <OrbitalSpline />

      {planetData.map((planet, index) => (
        <PlanetAnchor key={planet.key} planet={planet} activeKey={activePlanet.key} index={index} />
      ))}

      <Sparkles count={60} scale={[120, 70, 160]} size={2.2} speed={0.25} opacity={0.6} color="#9ed4ff" />
      <Stars radius={180} depth={80} count={starCount} factor={4} saturation={0} fade speed={0.6} />

      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableZoom
        minDistance={3.2}
        maxDistance={28}
        dampingFactor={0.06}
        enableDamping
        rotateSpeed={0.55}
        zoomSpeed={0.9}
        minPolarAngle={0.08}
        maxPolarAngle={Math.PI - 0.08}
        mouseButtons={{
          LEFT: THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.ROTATE
        }}
        touches={{
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_PAN
        }}
        onStart={() => {
          userControlRef.current = true;
          if (userReleaseTimeoutRef.current) {
            window.clearTimeout(userReleaseTimeoutRef.current);
          }
        }}
        onEnd={() => {
          userReleaseTimeoutRef.current = window.setTimeout(() => {
            userControlRef.current = false;
          }, 1800);
        }}
      />

      <EffectComposer multisampling={0}>
        <Bloom intensity={1.15} luminanceThreshold={0.18} luminanceSmoothing={0.4} mipmapBlur />
        <DepthOfField focusDistance={0.01} focalLength={0.018} bokehScale={1.8} height={480} />
      </EffectComposer>
      <AdaptiveDpr pixelated />
    </>
  );
}

function CameraRig({ activePlanet, storyProgress, controlsRef, userControlRef }) {
  const { camera } = useThree();
  const targetRef = useRef(new THREE.Vector3());
  const driftRef = useRef(new THREE.Vector3());
  const lookTargetRef = useRef(new THREE.Vector3());
  const desiredPositionRef = useRef(new THREE.Vector3());

  useFrame((state) => {
    if (userControlRef?.current) {
      controlsRef?.current?.update();
      return;
    }

    const time = state.clock.elapsedTime;
    const idleX = Math.sin(time * 0.15 + storyProgress * Math.PI * 2) * 0.16;
    const idleY = Math.cos(time * 0.2) * 0.1;
    const driftZ = Math.sin(time * 0.12) * 0.22;

    const segmentCount = planetData.length - 1;
    const progress = THREE.MathUtils.clamp(storyProgress, 0, 0.9999) * segmentCount;
    const currentIndex = Math.floor(progress);
    const nextIndex = Math.min(currentIndex + 1, planetData.length - 1);
    const blend = progress - currentIndex;
    const fromPlanet = planetData[currentIndex];
    const toPlanet = planetData[nextIndex];

    driftRef.current.set(idleX, idleY, driftZ);
    targetRef.current
      .set(
        THREE.MathUtils.lerp(fromPlanet.camera[0], toPlanet.camera[0], blend),
        THREE.MathUtils.lerp(fromPlanet.camera[1], toPlanet.camera[1], blend),
        THREE.MathUtils.lerp(fromPlanet.camera[2], toPlanet.camera[2], blend)
      )
      .add(driftRef.current);
    lookTargetRef.current
      .set(
        THREE.MathUtils.lerp(fromPlanet.target[0], toPlanet.target[0], blend),
        THREE.MathUtils.lerp(fromPlanet.target[1], toPlanet.target[1], blend),
        THREE.MathUtils.lerp(fromPlanet.target[2], toPlanet.target[2], blend)
      )
      .add(new THREE.Vector3(Math.sin(time * 0.08) * 0.08, Math.cos(time * 0.09) * 0.06, 0));

    if (controlsRef?.current) {
      controlsRef.current.target.lerp(lookTargetRef.current, 0.075);
      desiredPositionRef.current.copy(targetRef.current);
      camera.position.lerp(desiredPositionRef.current, 0.06);
      controlsRef.current.update();
    } else {
      camera.position.lerp(targetRef.current, 0.06);
      camera.lookAt(lookTargetRef.current);
    }
  });

  return null;
}

function PlanetAnchor({ planet, activeKey, index }) {
  return (
    <group position={planet.position} scale={planet.sceneScale * 0.68}>
      <Float speed={1.2 + index * 0.03} rotationIntensity={0.1} floatIntensity={0.18}>
        <PlanetBody planet={planet} active={activeKey === planet.key} />
      </Float>
      <LabelPin planet={planet} active={activeKey === planet.key} />
    </group>
  );
}

function PlanetBody({ planet, active }) {
  const group = useRef();
  const cloudRef = useRef();
  const moonRef = useRef();
  const moonPivotRef = useRef();
  const ringRef = useRef();
  const material = useMemo(() => createPlanetMaterial(planet), [planet]);
  const cloudTexture = useMemo(() => createCloudTexture(planet.accent), [planet.accent]);
  const atmosphereMaterial = useMemo(() => createAtmosphereMaterial(planet.accent), [planet.accent]);
  const ringTexture = useMemo(() => (planet.hasRing ? createRingTexture(planet.accent) : null), [planet.accent, planet.hasRing]);
  const cometTexture = useMemo(() => (planet.isComet ? createCometTailTexture() : null), [planet.isComet]);

  useFrame((state, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * (planet.isStar ? 0.12 : 0.22);
    }
    if (cloudRef.current) {
      cloudRef.current.rotation.y += delta * 0.08;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.01;
    }
    if (moonRef.current) {
      moonRef.current.rotation.y += delta * 0.35;
    }
    if (moonPivotRef.current && planet.hasMoon) {
      moonPivotRef.current.children.forEach((child, index) => {
        const speed = planet.moonSystem?.[index]?.speed ?? 0.35;
        child.rotation.y += delta * speed;
      });
    }
  });

  return (
    <group ref={group}>
      {planet.isBlackHole ? (
        <>
          <mesh>
            <sphereGeometry args={[planet.radius * 0.72, 96, 96]} />
            <meshBasicMaterial color="#020202" />
          </mesh>
          <mesh ref={ringRef} rotation={[Math.PI / 2.45, 0.25, 0.1]}>
            <torusGeometry args={[planet.radius * 1.12, planet.radius * 0.26, 32, 180]} />
            <meshBasicMaterial color="#ffb870" transparent opacity={0.82} />
          </mesh>
          <mesh scale={1.45}>
            <sphereGeometry args={[planet.radius, 64, 64]} />
            <meshBasicMaterial color="#ffb870" transparent opacity={0.08} depthWrite={false} />
          </mesh>
        </>
      ) : planet.isBelt ? (
        <>
          <mesh rotation={[Math.PI / 2.2, 0.2, 0.1]}>
            <torusGeometry args={[planet.radius * 1.6, planet.radius * 0.42, 24, 220]} />
            <meshBasicMaterial color={planet.accent} transparent opacity={planet.icy ? 0.26 : 0.18} />
          </mesh>
          {Array.from({ length: 48 }).map((_, index) => (
            <mesh
              key={`${planet.key}-rock-${index}`}
              position={[
                Math.cos((index / 48) * Math.PI * 2) * (planet.radius * 2 + (index % 5) * 0.16),
                ((index % 7) - 3) * 0.04,
                Math.sin((index / 48) * Math.PI * 2) * (planet.radius * 2 + (index % 5) * 0.16)
              ]}
            >
              <icosahedronGeometry args={[0.03 + (index % 3) * 0.02, 1]} />
              <meshStandardMaterial color={planet.secondary} roughness={1} metalness={0.02} />
            </mesh>
          ))}
        </>
      ) : planet.isCloud ? (
        <>
          <mesh>
            <sphereGeometry args={[planet.radius, 64, 64]} />
            <meshBasicMaterial color="#cfe8ff" transparent opacity={0.05} depthWrite={false} />
          </mesh>
          {Array.from({ length: 70 }).map((_, index) => (
            <mesh
              key={`${planet.key}-ice-${index}`}
              position={[
                Math.cos((index / 70) * Math.PI * 2) * (planet.radius * (0.9 + (index % 5) * 0.09)),
                Math.sin((index / 35) * Math.PI) * planet.radius * 0.42,
                Math.sin((index / 70) * Math.PI * 2) * (planet.radius * (0.9 + (index % 5) * 0.09))
              ]}
            >
              <sphereGeometry args={[0.025 + (index % 3) * 0.015, 10, 10]} />
              <meshBasicMaterial color="#d7ecff" transparent opacity={0.42} />
            </mesh>
          ))}
        </>
      ) : planet.isComet ? (
        <>
          <mesh castShadow receiveShadow material={material}>
            <icosahedronGeometry args={[planet.radius, 6]} />
          </mesh>
          <mesh rotation={[0, 0, -0.28]} position={[planet.radius * 1.9, 0, 0]}>
            <planeGeometry args={[planet.radius * 8, planet.radius * 1.8]} />
            <meshBasicMaterial map={cometTexture} transparent opacity={0.55} color="#bce7ff" depthWrite={false} />
          </mesh>
        </>
      ) : (
        <mesh castShadow receiveShadow material={material}>
          <sphereGeometry args={[planet.radius, 128, 128]} />
        </mesh>
      )}

      {planet.hasClouds && !planet.isComet && !planet.isBelt && !planet.isCloud && !planet.isBlackHole ? (
        <mesh ref={cloudRef}>
          <sphereGeometry args={[planet.radius * 1.02, 96, 96]} />
          <meshStandardMaterial map={cloudTexture} transparent opacity={planet.key === "earth" ? 0.28 : 0.2} roughness={1} depthWrite={false} />
        </mesh>
      ) : null}

      {!planet.isComet && !planet.isBelt && !planet.isCloud && !planet.isBlackHole ? (
        <mesh scale={active ? 1.12 : 1.08}>
          <sphereGeometry args={[planet.radius, 64, 64]} />
          <primitive object={atmosphereMaterial} attach="material" />
        </mesh>
      ) : null}

      {planet.hasAurora && !planet.isCloud && !planet.isBlackHole ? (
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[planet.radius * 0.88, planet.radius * 0.05, 16, 120]} />
          <meshBasicMaterial color="#6effd4" transparent opacity={0.12} depthWrite={false} />
        </mesh>
      ) : null}

      {planet.hasRing && !planet.isBlackHole ? (
        <mesh ref={ringRef} rotation={[Math.PI / 2.75, 0.15, 0.2]} receiveShadow>
          <ringGeometry args={[planet.radius * 1.35, planet.radius * 2.35, 180]} />
          <meshStandardMaterial map={ringTexture} transparent opacity={0.62} side={THREE.DoubleSide} roughness={0.78} metalness={0.05} color={planet.accent} />
        </mesh>
      ) : null}

      {planet.hasMoon && !planet.isCloud && !planet.isBlackHole && !planet.isBelt ? (
        <group ref={moonPivotRef}>
          {(planet.moonSystem ?? [{ radius: planet.radius * 0.18, distance: planet.radius * 2.4, speed: 0.35, color: "#cfd6de" }]).map(
            (moon, index) => (
              <group
                key={`${planet.key}-moon-${index}`}
                rotation={[0, (index / Math.max(1, (planet.moonSystem ?? []).length || 1)) * Math.PI * 2, index * 0.1]}
              >
                <mesh ref={index === 0 ? moonRef : undefined} position={[moon.distance, 0.2 + index * 0.1, 0]} castShadow receiveShadow>
                  <sphereGeometry args={[moon.radius, 32, 32]} />
                  <meshStandardMaterial color={moon.color} roughness={1} metalness={0.02} />
                </mesh>
              </group>
            )
          )}
        </group>
      ) : null}
    </group>
  );
}

function LabelPin({ planet, active }) {
  return (
    <group position={[0, planet.radius * 1.65, 0]}>
      <Html center distanceFactor={14} transform sprite>
        <div className={`rounded-full border px-3 py-1 text-[10px] uppercase tracking-[0.3em] text-white transition ${active ? "border-white/20 bg-white/14" : "border-white/10 bg-black/30"}`}>
          {planet.name}
        </div>
      </Html>
    </group>
  );
}

function ConstellationField({ count }) {
  const points = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
      positions[index * 3] = (Math.random() - 0.5) * 180;
      positions[index * 3 + 1] = (Math.random() - 0.5) * 110;
      positions[index * 3 + 2] = -Math.random() * 220;
    }
    return positions;
  }, [count]);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[points, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#d8ecff" size={0.08} transparent opacity={0.95} sizeAttenuation depthWrite={false} />
    </points>
  );
}

function SubtleFlybyParticles({ progress }) {
  const ref = useRef();
  const particles = useMemo(
    () =>
      Array.from({ length: 55 }, () => ({
        position: new THREE.Vector3((Math.random() - 0.5) * 15, (Math.random() - 0.5) * 8, Math.random() * -180),
        speed: 0.03 + Math.random() * 0.08
      })),
    []
  );

  useFrame(() => {
    if (!ref.current) {
      return;
    }
    ref.current.children.forEach((child, index) => {
      const particle = particles[index];
      child.position.z += particle.speed + progress * 0.12;
      if (child.position.z > 6) {
        child.position.z = -180;
      }
    });
  });

  return (
    <group ref={ref}>
      {particles.map((particle, index) => (
        <mesh key={index} position={particle.position.toArray()}>
          <sphereGeometry args={[0.012, 8, 8]} />
          <meshBasicMaterial color="#9fd3ff" transparent opacity={0.55} />
        </mesh>
      ))}
    </group>
  );
}

function OrbitalSpline() {
  const points = useMemo(() => planetData.map((planet) => new THREE.Vector3(planet.position[0], planet.position[1] - 2, planet.position[2])), []);
  return <Line points={points} color="#5ba8ff" transparent opacity={0.18} lineWidth={1.2} dashed dashScale={25} />;
}

function createPlanetMaterial(planet) {
  const texture = createPlanetTexture(planet);
  return new THREE.MeshStandardMaterial({
    map: texture,
    roughness: planet.isStar ? 0.5 : 0.9,
    metalness: 0.04,
    emissive: new THREE.Color(planet.isStar ? planet.accent : "#000000"),
    emissiveIntensity: planet.isStar ? 0.9 : 0.02
  });
}

function createAtmosphereMaterial(colorHex) {
  return new THREE.ShaderMaterial({
    uniforms: { glowColor: { value: new THREE.Color(colorHex) } },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(cameraPosition - worldPosition.xyz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float fresnel = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewDir)), 0.0), 3.2);
        gl_FragColor = vec4(glowColor, fresnel * 0.55);
      }
    `,
    transparent: true,
    side: THREE.BackSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
}

function createPlanetTexture(planet) {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, planet.accent);
  gradient.addColorStop(1, planet.secondary);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  for (let index = 0; index < 18; index += 1) {
    ctx.fillStyle = `rgba(255,255,255,${planet.isStar ? 0.08 : 0.06})`;
    ctx.beginPath();
    ctx.ellipse(size * 0.5, (index / 18) * size, size * 0.48, 18 + (index % 4) * 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let index = 0; index < 120; index += 1) {
    const radius = 6 + (index % 6) * 5;
    const x = (index * 67) % size;
    const y = (index * 37) % size;
    ctx.fillStyle = `rgba(0,0,0,${planet.isStar ? 0.02 : 0.08})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  if (planet.key === "earth") {
    ctx.fillStyle = "rgba(44, 123, 74, 0.85)";
    drawBlob(ctx, size, 0.34, 0.46, 0.22, 0.14, 7);
    drawBlob(ctx, size, 0.64, 0.35, 0.18, 0.12, 9);
    drawBlob(ctx, size, 0.58, 0.68, 0.15, 0.1, 11);
  }

  if (planet.key === "jupiter") {
    ctx.fillStyle = "rgba(151, 88, 61, 0.5)";
    ctx.beginPath();
    ctx.ellipse(size * 0.7, size * 0.56, size * 0.09, size * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (planet.key === "mars") {
    ctx.fillStyle = "rgba(245, 239, 232, 0.8)";
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.11, size * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createCloudTexture(color) {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  for (let index = 0; index < 40; index += 1) {
    ctx.fillStyle = `rgba(255,255,255,${0.03 + (index % 5) * 0.02})`;
    drawBlob(ctx, size, Math.random(), Math.random(), 0.18, 0.07, 9 + (index % 4));
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createRingTexture(colorHex) {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, size, 0);
  gradient.addColorStop(0, "rgba(255,255,255,0)");
  gradient.addColorStop(0.2, hexToCanvas(colorHex, 0.18));
  gradient.addColorStop(0.5, hexToCanvas(colorHex, 0.72));
  gradient.addColorStop(0.8, hexToCanvas(colorHex, 0.18));
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  for (let index = 0; index < 140; index += 1) {
    ctx.strokeStyle = `rgba(255,255,255,${0.02 + (index % 3) * 0.015})`;
    ctx.beginPath();
    ctx.moveTo((index / 140) * size, 0);
    ctx.lineTo((index / 140) * size, size);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createCometTailTexture() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, size, 0);
  gradient.addColorStop(0, "rgba(255,255,255,0.95)");
  gradient.addColorStop(0.25, "rgba(171, 223, 255, 0.45)");
  gradient.addColorStop(1, "rgba(171, 223, 255, 0)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.quadraticCurveTo(size * 0.36, 24, size, 108);
  ctx.lineTo(size, 148);
  ctx.quadraticCurveTo(size * 0.36, 230, 0, 128);
  ctx.closePath();
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function drawBlob(ctx, size, x, y, rx, ry, bumps) {
  ctx.beginPath();
  for (let index = 0; index <= bumps; index += 1) {
    const angle = (index / bumps) * Math.PI * 2;
    const variance = 0.82 + ((index % 3) * 0.08);
    const px = x * size + Math.cos(angle) * rx * size * variance;
    const py = y * size + Math.sin(angle) * ry * size * (1 + (index % 2) * 0.15);
    if (index === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fill();
}

function hexToCanvas(hex, alpha) {
  const cleaned = hex.replace("#", "");
  const num = Number.parseInt(cleaned, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
