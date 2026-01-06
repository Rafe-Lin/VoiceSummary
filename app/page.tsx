'use client';

import { useState } from 'react';
import useAudioRecorder from './hooks/useAudioRecorder';
import SummaryDisplay from './components/SummaryDisplay';
import { APIClient } from './lib/api';

type Stage = 'idle' | 'uploading' | 'transcribing' | 'summarizing' | 'complete';

export default function Home() {
    const [audioData, setAudioData] = useState(0);
    const [transcription, setTranscription] = useState<string | null>(null);
    const [summary, setSummary] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [stage, setStage] = useState<Stage>('idle');
    const [error, setError] = useState<string | null>(null);

    const handleRecordingComplete = async (audioBlob: Blob) => {
        try {
            setIsProcessing(true);
            setError(null);
            setStage('uploading');

            // Process audio through API
            const result = await APIClient.processAudio(audioBlob, (newStage) => {
                setStage(newStage);
            });

            setTranscription(result.transcription);
            setSummary(result.summary);
            setStage('complete');
        } catch (err) {
            console.error('Processing error:', err);
            setError(err instanceof Error ? err.message : 'Failed to process audio');
            setStage('idle');
        } finally {
            setIsProcessing(false);
        }
    };

    const { isRecording, error: recordingError, toggleRecording } = useAudioRecorder({
        onRecordingComplete: handleRecordingComplete,
        onAudioData: setAudioData,
    });

    const handleOrbClick = () => {
        if (!isProcessing) {
            toggleRecording();
        }
    };

    // Calculate orb size based on audio data
    const orbScale = isRecording ? 1 + audioData * 0.5 : 1;
    const orbSize = 200 * orbScale;

    return (
        <main className="relative w-full h-screen overflow-hidden bg-gradient-to-br from-[#000510] via-[#1a0a2e] to-[#0a0e27]">
            {/* Animated Background */}
            <div className="absolute inset-0 overflow-hidden">
                {/* Gradient orbs */}
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/20 rounded-full blur-3xl animate-pulse"></div>
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>

                {/* Grid pattern */}
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#00d9ff0a_1px,transparent_1px),linear-gradient(to_bottom,#00d9ff0a_1px,transparent_1px)] bg-[size:4rem_4rem]"></div>
            </div>

            {/* Header */}
            <div className="fixed top-8 left-8 z-10">
                <h1 className="text-4xl font-bold neon-text mb-2">
                    Voice3D Summary
                </h1>
                <p className="text-gray-400 text-sm">
                    點擊中央按鈕開始 / 停止錄音
                </p>
            </div>

            {/* Recording Status */}
            {isRecording && (
                <div className="fixed top-8 left-1/2 transform -translate-x-1/2 z-10">
                    <div className="glass px-6 py-3 rounded-full flex items-center space-x-3 animate-pulse-glow">
                        <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                        <span className="text-white font-semibold">錄音中...</span>
                    </div>
                </div>
            )}

            {/* Central Recording Button */}
            <div className="fixed inset-0 flex items-center justify-center z-10">
                <button
                    onClick={handleOrbClick}
                    disabled={isProcessing}
                    className="relative group"
                    style={{
                        width: `${orbSize}px`,
                        height: `${orbSize}px`,
                        transition: 'all 0.3s ease-out'
                    }}
                >
                    {/* Outer glow ring */}
                    <div
                        className={`absolute inset-0 rounded-full ${isRecording
                                ? 'bg-gradient-to-br from-pink-500 to-purple-600 animate-pulse-glow'
                                : 'bg-gradient-to-br from-cyan-500 to-purple-600'
                            } opacity-30 blur-xl group-hover:opacity-50 transition-opacity`}
                    ></div>

                    {/* Main button */}
                    <div
                        className={`absolute inset-4 rounded-full ${isRecording
                                ? 'bg-gradient-to-br from-pink-500 to-purple-600'
                                : 'bg-gradient-to-br from-cyan-500 to-purple-600'
                            } flex items-center justify-center shadow-2xl group-hover:scale-105 transition-transform`}
                    >
                        {/* Icon */}
                        <div className="text-white text-6xl">
                            {isRecording ? '⏹' : '🎤'}
                        </div>
                    </div>

                    {/* Pulsing rings when recording */}
                    {isRecording && (
                        <>
                            <div className="absolute inset-0 rounded-full border-4 border-pink-500 animate-ping"></div>
                            <div className="absolute inset-0 rounded-full border-2 border-purple-500 animate-pulse"></div>
                        </>
                    )}
                </button>
            </div>

            {/* Summary Display */}
            <SummaryDisplay
                transcription={transcription}
                summary={summary}
                isLoading={isProcessing}
                stage={stage}
            />

            {/* Error Display */}
            {(error || recordingError) && (
                <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-20">
                    <div className="glass px-6 py-4 rounded-lg border-red-500 max-w-md">
                        <p className="text-red-400 font-semibold mb-1">❌ 錯誤</p>
                        <p className="text-gray-300 text-sm">{error || recordingError}</p>
                        <button
                            onClick={() => {
                                setError(null);
                            }}
                            className="mt-3 text-cyan-400 text-sm hover:text-cyan-300"
                        >
                            關閉
                        </button>
                    </div>
                </div>
            )}

            {/* Instructions (show when idle) */}
            {!isRecording && !isProcessing && !transcription && (
                <div className="fixed bottom-12 left-1/2 transform -translate-x-1/2 z-10 text-center">
                    <div className="glass px-8 py-4 rounded-full">
                        <p className="text-gray-300">
                            💡 <span className="text-cyan-400 font-semibold">提示：</span>
                            在安靜的環境中錄音可獲得更好的辨識效果
                        </p>
                    </div>
                </div>
            )}
        </main>
    );
}
