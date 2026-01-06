'use client';

import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Animated particle background
function ParticleField() {
    const ref = useRef<THREE.Points>(null);

    // Generate particle positions
    const particleCount = 2000;
    const positions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 50;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 50;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 50;
    }

    useFrame((state) => {
        if (ref.current) {
            ref.current.rotation.x = state.clock.getElapsedTime() * 0.05;
            ref.current.rotation.y = state.clock.getElapsedTime() * 0.075;
        }
    });

    return (
        <points ref={ref}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={positions.length / 3}
                    array={positions}
                    itemSize={3}
                />
            </bufferGeometry>
            <pointsMaterial
                size={0.05}
                color="#00d9ff"
                transparent
                opacity={0.6}
                sizeAttenuation
                depthWrite={false}
            />
        </points>
    );
}

// Grid wireframe for tech aesthetic
function GridPlane() {
    return (
        <>
            <gridHelper args={[50, 50, '#00d9ff', '#1a1a4d']} position={[0, -10, 0]} />
            <gridHelper
                args={[50, 50, '#8b5cf6', '#1a1a4d']}
                position={[0, -10, 0]}
                rotation={[0, Math.PI / 4, 0]}
            />
        </>
    );
}

// Main 3D Scene
export default function Scene3D({ children }: { children?: React.ReactNode }) {
    return (
        <div className="fixed inset-0 w-full h-full -z-10">
            <Canvas
                camera={{ position: [0, 0, 15], fov: 75 }}
                gl={{ antialias: true, alpha: true }}
            >
                {/* Lighting */}
                <ambientLight intensity={0.3} />
                <pointLight position={[10, 10, 10]} intensity={1} color="#00d9ff" />
                <pointLight position={[-10, -10, -10]} intensity={0.5} color="#8b5cf6" />
                <spotLight
                    position={[0, 20, 0]}
                    angle={0.3}
                    penumbra={1}
                    intensity={1}
                    color="#f700ff"
                    castShadow
                />

                {/* Background elements */}
                <ParticleField />
                <GridPlane />

                {/* Children (like Recording Orb) */}
                {children}
            </Canvas>
        </div>
    );
}
