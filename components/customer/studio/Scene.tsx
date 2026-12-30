"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei/core/RoundedBox";
import { memo, useEffect, useMemo, useRef } from "react";
import {
  CatmullRomCurve3,
  Vector3,
  BufferGeometry,
  Float32BufferAttribute,
  DoubleSide,
  MathUtils,
  type Group,
  type PerspectiveCamera,
} from "three";
import type { Piece } from "@/lib/shop/studio";

type Props = {
  items: Piece[];
  index: number;
  angle: number;
  over: number | null;
  hover: (i: number | null) => void;
  open: (i: number) => void;
  ready: () => void;
  fail: () => void;
};
const tones = [
  "#eee4d3",
  "#202124",
  "#9b263e",
  "#b69777",
  "#364862",
  "#60332b",
  "#b2a084",
  "#404337",
];
const colours: Record<string, string> = {
  black: "#222126",
  white: "#fff9ef",
  cherry: "#8b1538",
  navy: "#232e4b",
  grey: "#878687",
  olive: "#616244",
};
type Point = [number, number, number];
function Pipe({
  points,
  r = 0.023,
  color = "#aaa9a6",
  metal = 0.65,
}: {
  points: Point[];
  r?: number;
  color?: string;
  metal?: number;
}) {
  const path = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  return (
    <mesh castShadow>
      <tubeGeometry args={[path, points.length * 3, r, 8, false]} />
      <meshStandardMaterial color={color} metalness={metal} roughness={0.4} />
    </mesh>
  );
}
// Loft rings of fabric along a centreline. Folds grow towards each free hem.
function Cloth({
  color,
  width,
  length,
  side = 0,
  leg = false,
  seed,
}: {
  color: string;
  width: number;
  length: number;
  side?: number;
  leg?: boolean;
  seed: number;
}) {
  const geometry = useMemo(() => {
    const grid = new BufferGeometry(),
      verts: number[] = [],
      indices: number[] = [];
    const cols = side ? 28 : 64,
      rows = 26;
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      for (let k = 0; k < cols; k++) {
        const a = (k * Math.PI * 2) / cols;
        const fold =
          Math.sin(10 * a + v * 0.9 + seed) +
          0.48 * Math.sin(16 * a - v * 2 + seed);
        const shoulder = leg
          ? 1
          : side
            ? 1.04 - 0.23 * v
            : 1 -
              0.72 * Math.pow(1 - Math.min(1, v * 9), 2) -
              0.065 * Math.sin(Math.PI * v);
        const x =
          Math.cos(a) * width * shoulder +
          side * (0.48 + 0.21 * (1 - Math.exp(-3 * v)) + 0.065 * v);
        const y =
          -length * v +
          0.018 * Math.sin(5 * a + seed) * v -
          0.032 * Math.cos(2 * a) * (1 - v);
        const z =
          Math.sin(a) * ((side ? 0.11 : 0.145) + 0.022 * fold * (0.24 + v)) +
          0.03 * Math.sin(2 * v + seed) * v;
        verts.push(x, y, z);
        if (j < rows) {
          const i = j * cols + k,
            n = j * cols + ((k + 1) % cols);
          indices.push(i, n, i + cols, n, n + cols, i + cols);
        }
      }
    }
    grid.setAttribute("position", new Float32BufferAttribute(verts, 3));
    grid.setIndex(indices);
    grid.computeVertexNormals();
    return grid;
  }, [width, length, side, leg, seed]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh castShadow receiveShadow geometry={geometry}>
      <meshStandardMaterial color={color} side={DoubleSide} roughness={0.97} />
    </mesh>
  );
}
function GarmentShape({ piece, i }: { piece: Piece; i: number }) {
  const type = piece.kind,
    leg = /jeans|pants|cargos|shorts/.test(type),
    long = /^(shirts|jackets|hoodies)$/.test(type),
    collar = long || type === "polo-t-shirts",
    wide = type === "oversized-t-shirts";
  const color = colours[piece.colour?.toLowerCase() ?? ""] ?? tones[i];
  const width = wide ? 0.7 : long ? 0.62 : 0.57,
    length = wide ? 2.04 : long ? 1.96 : 1.82;
  return (
    <>
      <Pipe
        points={[
          [0.12, 0.38, 0],
          [0.1, 0.49, 0],
          [0, 0.53, 0],
          [-0.105, 0.44, 0],
          [-0.085, 0.35, 0],
          [0, 0.25, 0],
          [0, 0.06, 0],
        ]}
        r={0.018}
      />
      <Pipe
        points={[
          [-0.69, -0.14, 0],
          [-0.6, -0.065, 0],
          [0, 0.102, 0],
          [0.6, -0.065, 0],
          [0.69, -0.14, 0],
        ]}
        color="#955e36"
        metal={0}
        r={0.054}
      />
      <Pipe
        points={[
          [-0.66, -0.14, 0],
          [0.66, -0.14, 0],
        ]}
        r={0.018}
      />
      {leg ? (
        <group position-y={-0.17}>
          {[-1, 1].map((s) => (
            <group key={s} position-x={s * 0.235}>
              <Cloth
                width={0.246}
                length={type === "shorts" ? 0.91 : 2.18}
                seed={i}
                leg
                color={color}
              />
              <Pipe
                points={[
                  [s * 0.18, 0, 0.105],
                  [s * 0.12, -0.23, 0.143],
                  [s * 0.01, -0.3, 0.151],
                ]}
                r={0.008}
                metal={0}
                color="#9a8263"
              />
              <mesh position={[s * 0.12, 0.02, 0.06]}>
                <boxGeometry args={[0.105, 0.15, 0.15]} />
                <meshStandardMaterial color="#878480" metalness={0.6} />
              </mesh>
            </group>
          ))}
          <mesh position-y={-0.066}>
            <boxGeometry args={[0.97, 0.13, 0.27]} />
            <meshStandardMaterial color={color} />
          </mesh>
        </group>
      ) : (
        <>
          <Cloth width={width} length={length} color={color} seed={i} />
          {[-1, 1].map((s) => (
            <group key={s} position={[s * (width - 0.59), -0.155, 0]}>
              <Cloth
                width={wide ? 0.214 : 0.17}
                side={s}
                length={long ? 1.67 : wide ? 0.95 : 0.64}
                color={color}
                seed={i + s}
              />
            </group>
          ))}
          {type === "hoodies" ? (
            <>
              <mesh
                position={[0, -0.04, -0.11]}
                scale={[0.34, 0.25, 0.23]}
                castShadow
              >
                <sphereGeometry args={[1, 20, 14]} />
                <meshStandardMaterial color={color} />
              </mesh>
              {[-1, 1].map((s) => (
                <Pipe
                  key={s}
                  points={[
                    [s * 0.15, 0, 0.13],
                    [s * 0.09, -0.15, 0.19],
                    [s * 0.13, -0.59, 0.2],
                  ]}
                  color="#c4bdb0"
                  r={0.013}
                  metal={0}
                />
              ))}
            </>
          ) : collar ? (
            <>
              <Pipe
                color={color}
                metal={0}
                r={0.075}
                points={[
                  [-0.23, -0.21, 0.155],
                  [-0.18, 0.02, 0.1],
                  [0, 0.04, -0.1],
                  [0.18, 0.02, 0.1],
                  [0.23, -0.21, 0.155],
                ]}
              />
              <Pipe
                color={color}
                metal={0}
                r={0.016}
                points={[
                  [0, -0.035, 0.16],
                  [0, -0.25, 0.166],
                  [0, long ? -length : -0.49, 0.156],
                ]}
              />
              {Array.from({ length: long ? 7 : 2 }, (_, k) => (
                <mesh key={k} position={[0.018, -0.19 - k * 0.25, 0.18]}>
                  <sphereGeometry args={[0.022, 8, 6]} />
                  <meshStandardMaterial color="#b19a80" />
                </mesh>
              ))}
            </>
          ) : (
            <mesh rotation-x={Math.PI / 2}>
              <torusGeometry args={[0.16, 0.025, 8, 28]} />
              <meshStandardMaterial color={color} />
            </mesh>
          )}
        </>
      )}
    </>
  );
}
const Garment = memo(GarmentShape);
function Rail({ items, angle, index, over, hover, open, ready, fail }: Props) {
  const rack = useRef<Group>(null),
    pieces = useRef<(Group | null)[]>([]);
  const { size, camera, gl, invalidate } = useThree();
  const half = Math.max(1.55, items.length * 0.343 + 0.48);
  useEffect(() => invalidate(), [angle, index, over, invalidate]);
  const reduced = useMemo(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  useEffect(() => {
    const c = camera as PerspectiveCamera;
    const distance = Math.max(
      4.9,
      (((half + 0.68) * 2.38) / size.width) * size.height,
      half + 4.2,
    );
    c.position.set(0, distance * 0.29, distance);
    c.lookAt(0, -0.22, 0);
    c.updateProjectionMatrix();
    invalidate();
  }, [camera, size, half, invalidate]);
  useEffect(() => {
    const el = gl.domElement;
    const lost = () => fail();
    el.addEventListener("webglcontextlost", lost);
    ready();
    return () => el.removeEventListener("webglcontextlost", lost);
  }, [gl, ready, fail]);
  useFrame((_, dt) => {
    if (!rack.current) return;
    let moving = false;
    function ease(v: number, target: number) {
      if (reduced || Math.abs(v - target) < 0.001) return target;
      moving = true;
      return MathUtils.damp(v, target, 14, Math.min(0.05, dt));
    }
    rack.current.rotation.y = ease(rack.current.rotation.y, angle);
    pieces.current.forEach((g, i) => {
      if (!g) return;
      const selected = i === index;
      g.rotation.x = ease(
        g.rotation.x,
        selected ? -0.18 : over === i ? -0.11 : 0,
      );
      g.rotation.y = ease(g.rotation.y, selected ? 0.97 : 1.28);
    });
    if (moving) invalidate();
  });
  return (
    <group ref={rack}>
      <Pipe
        points={[
          [-half, -1.45, 0],
          [-half, 1.48, 0],
          [-half, 1.59, 0],
          [-half + 0.05, 1.66, 0],
          [-half + 0.13, 1.68, 0],
          [-half + 0.3, 1.68, 0],
          [half - 0.3, 1.68, 0],
          [half - 0.13, 1.68, 0],
          [half - 0.05, 1.66, 0],
          [half, 1.59, 0],
          [half, 1.48, 0],
          [half, -1.45, 0],
        ]}
        r={0.05}
      />
      <Pipe
        points={[
          [-half, -1.32, 0],
          [half, -1.32, 0],
        ]}
        r={0.04}
      />
      {[-half, half].map((x) => (
        <group key={x} position={[x, -1.46, 0]}>
          <RoundedBox
            args={[0.15, 0.1, 1.38]}
            radius={0.025}
            smoothness={2}
            castShadow
          >
            <meshStandardMaterial color="#686867" metalness={0.45} />
          </RoundedBox>
          {[-0.52, 0.52].map((z) => (
            <mesh key={z} position={[0, -0.095, z]} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.105, 0.105, 0.1, 18]} />
              <meshStandardMaterial color="#1c1919" />
            </mesh>
          ))}
        </group>
      ))}
      {items.map((p, i) => (
        <group
          key={p.id}
          ref={(g) => {
            pieces.current[i] = g;
          }}
          position={[(i - (items.length - 1) / 2) * 0.68, 1.68, 0]}
          rotation-y={1.28}
          onPointerOver={(e) => {
            e.stopPropagation();
            hover(i);
          }}
          onPointerOut={() => hover(null)}
          onClick={(e) => {
            e.stopPropagation();
            if (e.delta <= 5) open(i);
          }}
        >
          <group position-y={-0.43}>
            <Garment piece={p} i={i} />
          </group>
        </group>
      ))}
    </group>
  );
}
export default function Scene(props: Props) {
  return (
    <Canvas
      shadows="percentage"
      frameloop="demand"
      dpr={[1, 1.5]}
      camera={{ fov: 44 }}
      gl={{ antialias: true, alpha: true }}
    >
      <hemisphereLight args={["#fffaf0", "#bdb5ab", 1.6]} />
      <directionalLight
        castShadow
        position={[-3, 6, 5]}
        intensity={2.25}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.00025}
        shadow-normalBias={0.025}
      />
      <directionalLight position={[4, 3, -3]} intensity={1.25} />
      <Rail {...props} />
      <mesh receiveShadow rotation-x={-Math.PI / 2} position-y={-1.665}>
        <planeGeometry args={[100, 100]} />
        <shadowMaterial opacity={0.17} />
      </mesh>
    </Canvas>
  );
}
