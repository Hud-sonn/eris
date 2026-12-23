import { Suspense, useEffect, useMemo, useRef } from 'react';
import type { RefObject } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Sparkles, Stars, useGLTF } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';

export interface StorySceneProps {
	active: boolean;
	reduced: boolean;
	shadows: boolean;
	progressRef: RefObject<number>;
}

interface Stop {
	at: number;
	pos: [number, number, number];
	target: [number, number, number];
}

const STOPS: Stop[] = [
	{ at: 0, pos: [1.5, 4.4, 13.2], target: [-3.2, 1.5, 0] },
	{ at: 0.2, pos: [-1.2, 3.2, 10.6], target: [3.2, 1.4, 0] },
	{ at: 0.4, pos: [1.6, 2.2, 9.8], target: [-3.0, 1.2, 0] },
	{ at: 0.6, pos: [-2.4, 2.0, 9.4], target: [3.0, 1.1, 0] },
	{ at: 0.8, pos: [1.4, 5.4, 10.4], target: [-3.0, 1.3, 0] },
	{ at: 1, pos: [0, 6.0, 14.5], target: [0, 1.2, 0] },
];

function sampleStops(p: number, aspect: number, outPos: THREE.Vector3, outTarget: THREE.Vector3) {
	let i = 0;
	while (i < STOPS.length - 2 && p > STOPS[i + 1].at) i++;
	const a = STOPS[i];
	const b = STOPS[i + 1];
	const t = THREE.MathUtils.clamp((p - a.at) / (b.at - a.at), 0, 1);
	const e = t * t * (3 - 2 * t);

	outPos.set(
		THREE.MathUtils.lerp(a.pos[0], b.pos[0], e),
		THREE.MathUtils.lerp(a.pos[1], b.pos[1], e),
		THREE.MathUtils.lerp(a.pos[2], b.pos[2], e),
	);
	outTarget.set(
		THREE.MathUtils.lerp(a.target[0], b.target[0], e),
		THREE.MathUtils.lerp(a.target[1], b.target[1], e),
		THREE.MathUtils.lerp(a.target[2], b.target[2], e),
	);

	if (aspect < 0.85) {
		const pull = 1 + (0.85 - aspect) * 1.5;
		outTarget.x *= 0.25;
		outPos.sub(outTarget).multiplyScalar(pull).add(outTarget);
	}
}

function CameraRig({ progressRef, reduced }: { progressRef: RefObject<number>; reduced: boolean }) {
	const { camera, size } = useThree();
	const state = useRef({
		smooth: 0,
		prev: 0,
		vel: 0,
		roll: 0,
		pos: new THREE.Vector3(...STOPS[0].pos),
		target: new THREE.Vector3(...STOPS[0].target),
		goalPos: new THREE.Vector3(),
		goalTarget: new THREE.Vector3(),
	});

	useFrame((three, dt) => {
		const delta = Math.min(dt, 0.05);
		const s = state.current;
		const t = three.clock.elapsedTime;
		const raw = reduced ? 0 : (progressRef.current ?? 0);

		s.vel = THREE.MathUtils.damp(
			s.vel,
			THREE.MathUtils.clamp((raw - s.prev) / Math.max(delta, 0.001), -4, 4),
			5,
			delta,
		);
		s.prev = raw;
		s.smooth = THREE.MathUtils.damp(s.smooth, raw, 4.2, delta);
		sampleStops(s.smooth, size.width / size.height, s.goalPos, s.goalTarget);

		if (!reduced) {
			s.goalTarget.x += three.pointer.x * 0.32;
			s.goalTarget.y += three.pointer.y * 0.2;
			s.goalPos.x += Math.sin(t * 0.27) * 0.14;
			s.goalPos.y += Math.sin(t * 0.38) * 0.07;
		}

		s.pos.x = THREE.MathUtils.damp(s.pos.x, s.goalPos.x, 3.2, delta);
		s.pos.y = THREE.MathUtils.damp(s.pos.y, s.goalPos.y, 3.2, delta);
		s.pos.z = THREE.MathUtils.damp(s.pos.z, s.goalPos.z, 3.2, delta);
		s.target.x = THREE.MathUtils.damp(s.target.x, s.goalTarget.x, 3.2, delta);
		s.target.y = THREE.MathUtils.damp(s.target.y, s.goalTarget.y, 3.2, delta);
		s.target.z = THREE.MathUtils.damp(s.target.z, s.goalTarget.z, 3.2, delta);

		camera.position.copy(s.pos);
		camera.lookAt(s.target);

		const goalRoll = reduced
			? 0
			: THREE.MathUtils.clamp(-s.vel * 0.028, -0.055, 0.055) + Math.sin(t * 0.3) * 0.004;
		s.roll = THREE.MathUtils.damp(s.roll, goalRoll, 4, delta);
		camera.rotation.z += s.roll;
	});

	return null;
}

const SKY_VERTEX = `
varying vec3 vDir;
void main() {
	vDir = position;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SKY_FRAGMENT = `
varying vec3 vDir;
uniform float uTime;
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uBottom;
uniform vec3 uTeal;
uniform vec3 uWarm;

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
		mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
		u.y
	);
}

float fbm(vec2 p) {
	float v = 0.0;
	float a = 0.5;
	for (int i = 0; i < 4; i++) {
		v += a * noise(p);
		p = p * 2.02 + vec2(13.1, 7.3);
		a *= 0.5;
	}
	return v;
}

void main() {
	vec3 d = normalize(vDir);
	float h = d.y;
	float az = atan(d.x, -d.z);

	vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.6, h));
	col = mix(col, uBottom, smoothstep(0.03, -0.4, h));

	float warm = exp(-pow((az - 0.22) * 3.0, 2.0)) * smoothstep(0.34, 0.0, h) * smoothstep(-0.22, 0.02, h);
	col += uWarm * warm * 0.12;

	float n1 = fbm(vec2(az * 1.9 + uTime * 0.014, h * 3.4 + uTime * 0.009));
	float n2 = fbm(vec2(az * 3.7 - uTime * 0.018, h * 5.2 + 1.7));
	float ribbon = smoothstep(0.52, 0.82, n1 * 0.62 + n2 * 0.38);
	float band = smoothstep(0.03, 0.22, h) * smoothstep(0.72, 0.2, h);
	col += uTeal * ribbon * band * 0.4;

	col += vec3(0.05, 0.15, 0.13) * exp(-abs(h) * 11.0) * 0.35;

	gl_FragColor = vec4(col, 1.0);
}
`;

function SkyGradient({ reduced }: { reduced: boolean }) {
	const material = useRef<THREE.ShaderMaterial>(null);
	const uniforms = useMemo(
		() => ({
			uTime: { value: 0 },
			uTop: { value: new THREE.Color('#02060d') },
			uHorizon: { value: new THREE.Color('#0b2029') },
			uBottom: { value: new THREE.Color('#07171d') },
			uTeal: { value: new THREE.Color('#2dd4bf') },
			uWarm: { value: new THREE.Color('#ff9d5c') },
		}),
		[],
	);

	useFrame((_, dt) => {
		if (material.current && !reduced) material.current.uniforms.uTime.value += Math.min(dt, 0.05);
	});

	return (
		<mesh scale={140} renderOrder={-1}>
			<sphereGeometry args={[1, 48, 32]} />
			<shaderMaterial
				ref={material}
				side={THREE.BackSide}
				depthWrite={false}
				uniforms={uniforms}
				vertexShader={SKY_VERTEX}
				fragmentShader={SKY_FRAGMENT}
			/>
		</mesh>
	);
}

function Dust({ count, reduced }: { count: number; reduced: boolean }) {
	const points = useRef<THREE.Points>(null);
	const positions = useMemo(() => {
		const arr = new Float32Array(count * 3);
		for (let i = 0; i < count; i++) {
			arr[i * 3] = (Math.random() - 0.5) * 16;
			arr[i * 3 + 1] = Math.random() * 7;
			arr[i * 3 + 2] = (Math.random() - 0.5) * 16;
		}
		return arr;
	}, [count]);

	const geometry = useMemo(() => {
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
		return g;
	}, [positions]);

	useEffect(() => () => geometry.dispose(), [geometry]);

	useFrame((_, dt) => {
		if (reduced || !points.current) return;
		const attr = geometry.attributes.position as THREE.BufferAttribute;
		const arr = attr.array as Float32Array;
		const step = Math.min(dt, 0.05) * 0.16;
		for (let i = 0; i < count; i++) {
			let y = arr[i * 3 + 1] + step;
			if (y > 7) y = 0;
			arr[i * 3 + 1] = y;
		}
		attr.needsUpdate = true;
	});

	return (
		<points ref={points} geometry={geometry} frustumCulled={false}>
			<pointsMaterial
				size={0.035}
				color="#99f6e4"
				transparent
				opacity={0.5}
				depthWrite={false}
				blending={THREE.AdditiveBlending}
				sizeAttenuation
			/>
		</points>
	);
}

const BEACON_CORE = new THREE.Color(0.55, 2.3, 1.85);
const BEACON_RING = new THREE.Color(0.18, 1.35, 1.1);

function Beacon({ position }: { position: [number, number, number] }) {
	const ring = useRef<THREE.Mesh>(null);

	useFrame((state) => {
		if (!ring.current) return;
		const t = state.clock.elapsedTime;
		ring.current.scale.setScalar(1 + Math.sin(t * 2) * 0.18);
		const mat = ring.current.material as THREE.MeshBasicMaterial;
		mat.opacity = 0.5 - Math.sin(t * 2) * 0.18;
	});

	return (
		<group position={position}>
			<mesh>
				<sphereGeometry args={[0.2, 16, 16]} />
				<meshBasicMaterial color={BEACON_CORE} toneMapped={false} />
			</mesh>
			<mesh ref={ring} rotation-x={-Math.PI / 2}>
				<ringGeometry args={[0.45, 0.56, 32]} />
				<meshBasicMaterial
					color={BEACON_RING}
					transparent
					opacity={0.5}
					side={THREE.DoubleSide}
					depthWrite={false}
					toneMapped={false}
				/>
			</mesh>
		</group>
	);
}

function House({ shadows, reduced }: { shadows: boolean; reduced: boolean }) {
	const { scene } = useGLTF('/models/union-house.glb');

	const { scale, offset, flag, flagBaseY } = useMemo(() => {
		const box = new THREE.Box3().setFromObject(scene);
		const size = box.getSize(new THREE.Vector3());
		const center = box.getCenter(new THREE.Vector3());
		const s = 2.9 / size.y;
		const off: [number, number, number] = [-center.x * s, -box.min.y * s, -center.z * s];

		const flagMesh = scene.getObjectByName('UH_Flag') ?? null;
		scene.traverse((object) => {
			if (!(object as THREE.Mesh).isMesh) return;
			const mat = (object as THREE.Mesh).material as THREE.MeshStandardMaterial;
			if (!mat || !mat.emissive) return;

			switch (object.name) {
				case 'UH_Wall':
					mat.color.set('#d9cfba');
					mat.roughness = 0.72;
					break;
				case 'UH_Trim':
					mat.color.set('#bfb39b');
					mat.roughness = 0.7;
					break;
				case 'UH_Dome':
					mat.color.set('#1c8b80');
					mat.metalness = 0.55;
					mat.roughness = 0.22;
					mat.emissive.set('#0a3733');
					mat.emissiveIntensity = 0.9;
					break;
				case 'UH_Gold':
					mat.color.set('#e3a83c');
					mat.metalness = 0.95;
					mat.roughness = 0.18;
					mat.emissive.set('#4a2d06');
					mat.emissiveIntensity = 0.8;
					break;
				case 'UH_Glass':
					mat.color.set('#24170c');
					mat.emissive.set('#ffb45e');
					mat.emissiveIntensity = 2.6;
					mat.roughness = 0.25;
					break;
				case 'UH_Lamp':
					mat.color.set('#fff2d6');
					mat.emissive.set('#ffd7a0');
					mat.emissiveIntensity = 4;
					break;
				case 'UH_Plaza':
					mat.color.set('#123632');
					mat.roughness = 0.55;
					mat.metalness = 0.15;
					break;
				case 'UH_Ground':
					mat.color.set('#081420');
					break;
				case 'UH_Path':
					mat.color.set('#b3a184');
					break;
				case 'UH_Leaf':
					mat.color.set('#2e7d4c');
					break;
				case 'UH_Leaf2':
					mat.color.set('#215c3a');
					break;
				case 'UH_Flag':
					mat.color.set('#19a08a');
					mat.emissive.set('#0c4f45');
					mat.emissiveIntensity = 0.7;
					break;
				case 'UH_Trunk':
					mat.color.set('#3a2010');
					break;
			}
			mat.needsUpdate = true;
		});

		return {
			scale: s,
			offset: off,
			flag: flagMesh,
			flagBaseY: flagMesh ? flagMesh.rotation.y : 0,
		};
	}, [scene]);

	useEffect(() => {
		scene.traverse((object) => {
			if ((object as THREE.Mesh).isMesh) {
				object.castShadow = shadows;
				object.receiveShadow = shadows;
			}
		});
	}, [scene, shadows]);

	useFrame((state) => {
		if (!flag || reduced) return;
		const t = state.clock.elapsedTime;
		flag.rotation.y = flagBaseY + Math.sin(t * 2.1) * 0.12 + Math.sin(t * 3.6) * 0.03;
	});

	return (
		<group position={offset} scale={scale}>
			<primitive object={scene} />
			<Beacon position={[0, 0.95, 3.1]} />
			<Beacon position={[-4.8, 0.66, 0.6]} />
			<Beacon position={[4.8, 0.66, 0.6]} />
		</group>
	);
}

function Glow() {
	const texture = useMemo(() => {
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = 128;
		const ctx = canvas.getContext('2d');
		if (!ctx) return null;
		const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
		gradient.addColorStop(0, 'rgba(45,212,191,0.5)');
		gradient.addColorStop(0.4, 'rgba(20,184,166,0.16)');
		gradient.addColorStop(1, 'rgba(0,0,0,0)');
		ctx.fillStyle = gradient;
		ctx.fillRect(0, 0, 128, 128);
		const tex = new THREE.CanvasTexture(canvas);
		tex.colorSpace = THREE.SRGBColorSpace;
		return tex;
	}, []);

	useEffect(() => () => texture?.dispose(), [texture]);

	if (!texture) return null;

	return (
		<sprite position={[0, 1.7, -2.8]} scale={[12, 7, 1]}>
			<spriteMaterial
				map={texture}
				transparent
				opacity={0.55}
				depthWrite={false}
				blending={THREE.AdditiveBlending}
			/>
		</sprite>
	);
}

function GroundGlow() {
	const texture = useMemo(() => {
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = 256;
		const ctx = canvas.getContext('2d');
		if (!ctx) return null;
		const gradient = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
		gradient.addColorStop(0, 'rgba(94,234,212,0.0)');
		gradient.addColorStop(0.35, 'rgba(45,212,191,0.10)');
		gradient.addColorStop(0.62, 'rgba(45,212,191,0.20)');
		gradient.addColorStop(0.8, 'rgba(20,120,110,0.08)');
		gradient.addColorStop(1, 'rgba(0,0,0,0)');
		ctx.fillStyle = gradient;
		ctx.fillRect(0, 0, 256, 256);
		const tex = new THREE.CanvasTexture(canvas);
		tex.colorSpace = THREE.SRGBColorSpace;
		return tex;
	}, []);

	useEffect(() => () => texture?.dispose(), [texture]);

	if (!texture) return null;

	return (
		<mesh rotation-x={-Math.PI / 2} position={[0, 0.012, 0]}>
			<planeGeometry args={[19, 19]} />
			<meshBasicMaterial
				map={texture}
				transparent
				opacity={0.9}
				depthWrite={false}
				blending={THREE.AdditiveBlending}
				toneMapped={false}
			/>
		</mesh>
	);
}

export default function StoryScene({ active, reduced, shadows, progressRef }: StorySceneProps) {
	const dustCount = shadows ? 150 : 70;
	const high = shadows;

	return (
		<Canvas
			dpr={[1, 1.75]}
			shadows={shadows}
			camera={{ fov: 40, near: 0.1, far: 200, position: STOPS[0].pos }}
			gl={{
				antialias: true,
				alpha: false,
				powerPreference: 'high-performance',
				toneMapping: THREE.ACESFilmicToneMapping,
				toneMappingExposure: 0.96,
			}}
			frameloop={active ? 'always' : 'never'}
		>
			<color attach="background" args={['#04090f']} />
			<fog attach="fog" args={['#07171d', 12, 46]} />
			<SkyGradient reduced={reduced} />
			<Stars
				radius={80}
				depth={40}
				count={650}
				factor={1.6}
				saturation={0}
				fade
				speed={reduced ? 0 : 0.25}
			/>
			<Glow />
			<GroundGlow />
			<Dust count={dustCount} reduced={reduced} />
			<Sparkles
				count={shadows ? 46 : 18}
				scale={[10, 3.6, 10]}
				position={[0, 2, 0]}
				size={3}
				speed={reduced ? 0 : 0.22}
				opacity={0.5}
				color="#fde0b4"
				noise={0.6}
			/>

			<Environment resolution={128} frames={1}>
				<Lightformer
					form="rect"
					intensity={2.2}
					color="#ffd2a3"
					position={[4, 6, -3]}
					scale={[10, 6, 1]}
				/>
				<Lightformer
					form="rect"
					intensity={1.4}
					color="#7dd3fc"
					position={[-6, 4, 4]}
					rotation-y={Math.PI / 2}
					scale={[10, 4, 1]}
				/>
				<Lightformer
					form="circle"
					intensity={1.1}
					color="#0f766e"
					position={[0, -3, 4]}
					rotation-x={Math.PI / 2}
					scale={10}
				/>
			</Environment>

			<hemisphereLight args={['#8fd3ff', '#082622', 0.38]} />
			<directionalLight
				position={[9, 12, 7]}
				intensity={1.3}
				color="#ffe3c0"
				castShadow={shadows}
				shadow-mapSize-width={1024}
				shadow-mapSize-height={1024}
				shadow-camera-left={-6}
				shadow-camera-right={6}
				shadow-camera-top={8}
				shadow-camera-bottom={-3}
				shadow-camera-near={1}
				shadow-camera-far={40}
				shadow-bias={-0.0004}
			/>
			<directionalLight position={[-8, 5, -6]} intensity={0.75} color="#6fd6ff" />
			<pointLight position={[0, 1.4, 2.6]} intensity={12} distance={9} decay={2} color="#ffab5e" />
			<pointLight position={[-1.6, 1.2, -1.8]} intensity={8} distance={7} decay={2} color="#ffab5e" />

			<mesh rotation-x={-Math.PI / 2} position-y={-0.02} receiveShadow={shadows}>
				<circleGeometry args={[60, 64]} />
				<meshStandardMaterial color="#061019" roughness={0.95} metalness={0.1} />
			</mesh>

			<Suspense fallback={null}>
				<House shadows={shadows} reduced={reduced} />
			</Suspense>

			<CameraRig progressRef={progressRef} reduced={reduced} />

			{high && (
				<EffectComposer multisampling={0}>
					<Bloom
						luminanceThreshold={0.88}
						luminanceSmoothing={0.3}
						intensity={0.45}
						mipmapBlur
						radius={0.7}
					/>
					<Vignette offset={0.26} darkness={0.68} blendFunction={BlendFunction.NORMAL} />
				</EffectComposer>
			)}
		</Canvas>
	);
}
