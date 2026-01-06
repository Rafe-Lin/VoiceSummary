'use client';

import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface RecordingOrbProps {
    isRecording: boolean;
    audioData: number;
    onClick: () => void;
}

export default function RecordingOrb({ isRecording, audioData, onClick }: RecordingOrbProps) {
    const meshRef = useRef<THREE.Mesh>(null);
    const [hovered, setHovered] = useState(false);

    useFrame((state) => {
        if (meshRef.current) {
            const time = state.clock.getElapsedTime();

            if (isRecording) {
                // Audio-reactive animation
                const scale = 1 + audioData * 2;
                meshRef.current.scale.set(scale, scale, scale);

                // Rotate based on audio
                meshRef.current.rotation.x = time * 0.5 + audioData;
                meshRef.current.rotation.y = time * 0.3 + audioData * 0.5;
            } else {
                // Idle pulsating animation
                const pulse = 1 + Math.sin(time * 2) * 0.1;
                meshRef.current.scale.set(pulse, pulse, pulse);

                meshRef.current.rotation.x = time * 0.2;
                meshRef.current.rotation.y = time * 0.3;
            }
        }
    });

    return (
        <mesh
            ref={meshRef}
            onClick={onClick}
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
            position={[0, 0, 0]}
        >
            {/* Main sphere geometry */}
            <icosahedronGeometry args={[2, 4]} />

            {/* Material with glow effect */}
            <meshStandardMaterial
                color={isRecording ? '#f700ff' : hovered ? '#00d9ff' : '#8b5cf6'}
                emissive={isRecording ? '#f700ff' : '#00d9ff'}
                emissiveIntensity={isRecording ? 0.8 : 0.3}
                metalness={0.8}
                roughness={0.2}
                wireframe={false}
            />

            {/* Outer glow layer */}
            <mesh scale={1.1}>
                <icosahedronGeometry args={[2, 2]} />
                <meshBasicMaterial
                    color={isRecording ? '#f700ff' : '#00d9ff'}
                    transparent
                    opacity={isRecording ? 0.3 : 0.15}
                    wireframe={true}
                />
            </mesh>

            {/* Inner core */}
            <mesh scale={0.5}>
                <sphereGeometry args={[2, 32, 32]} />
                <meshBasicMaterial
                    color={isRecording ? '#ffffff' : '#00d9ff'}
                    transparent
                    opacity={0.6}
                />
            </mesh>
        </mesh>
    );
}
