'use client';

import { useState, useRef, useCallback } from 'react';

interface AudioRecorderProps {
    onRecordingComplete: (audioBlob: Blob) => void;
    onAudioData: (volume: number) => void;
}

export default function useAudioRecorder({ onRecordingComplete, onAudioData }: AudioRecorderProps) {
    const [isRecording, setIsRecording] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyzerRef = useRef<AnalyserNode | null>(null);
    const animationFrameRef = useRef<number | null>(null);
    const chunksRef = useRef<Blob[]>([]);

    // Analyze audio frequency for visualization
    const analyzeAudio = useCallback(() => {
        if (!analyzerRef.current || !isRecording) return;

        const analyzer = analyzerRef.current;
        const dataArray = new Uint8Array(analyzer.frequencyBinCount);
        analyzer.getByteFrequencyData(dataArray);

        // Calculate average volume (0-1 range)
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        const normalizedVolume = average / 255;

        onAudioData(normalizedVolume);

        animationFrameRef.current = requestAnimationFrame(analyzeAudio);
    }, [isRecording, onAudioData]);

    const startRecording = useCallback(async () => {
        try {
            setError(null);
            chunksRef.current = [];

            // Request microphone access
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                }
            });

            // Initialize AudioContext for visualization (iOS requires user gesture)
            if (!audioContextRef.current) {
                audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
            }

            // Resume context (required for iOS)
            if (audioContextRef.current.state === 'suspended') {
                await audioContextRef.current.resume();
            }

            // Create analyzer for audio visualization
            const analyzer = audioContextRef.current.createAnalyser();
            analyzer.fftSize = 256;
            analyzerRef.current = analyzer;

            const source = audioContextRef.current.createMediaStreamSource(stream);
            source.connect(analyzer);

            // Determine supported mime type (iOS compatibility)
            let mimeType = 'audio/webm';
            if (!MediaRecorder.isTypeSupported('audio/webm')) {
                if (MediaRecorder.isTypeSupported('audio/mp4')) {
                    mimeType = 'audio/mp4';
                } else if (MediaRecorder.isTypeSupported('audio/aac')) {
                    mimeType = 'audio/aac';
                } else {
                    mimeType = '';  // Let browser decide
                }
            }

            // Create MediaRecorder
            const mediaRecorder = mimeType
                ? new MediaRecorder(stream, { mimeType })
                : new MediaRecorder(stream);

            mediaRecorderRef.current = mediaRecorder;

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    chunksRef.current.push(event.data);
                }
            };

            mediaRecorder.onstop = () => {
                const audioBlob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });
                onRecordingComplete(audioBlob);

                // Cleanup
                stream.getTracks().forEach(track => track.stop());
                if (animationFrameRef.current) {
                    cancelAnimationFrame(animationFrameRef.current);
                }
            };

            mediaRecorder.start();
            setIsRecording(true);

            // Start audio analysis
            analyzeAudio();

        } catch (err) {
            console.error('Error starting recording:', err);
            setError(err instanceof Error ? err.message : 'Failed to start recording');
            setIsRecording(false);
        }
    }, [onRecordingComplete, onAudioData, analyzeAudio]);

    const stopRecording = useCallback(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            onAudioData(0);  // Reset visualization
        }
    }, [onAudioData]);

    const toggleRecording = useCallback(() => {
        if (isRecording) {
            stopRecording();
        } else {
            startRecording();
        }
    }, [isRecording, startRecording, stopRecording]);

    return {
        isRecording,
        error,
        toggleRecording,
        startRecording,
        stopRecording,
    };
}
