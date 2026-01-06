'use client';

import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface SummaryDisplayProps {
    transcription: string | null;
    summary: string | null;
    isLoading: boolean;
    stage: 'idle' | 'uploading' | 'transcribing' | 'summarizing' | 'complete';
}

export default function SummaryDisplay({
    transcription,
    summary,
    isLoading,
    stage
}: SummaryDisplayProps) {
    const [copied, setCopied] = useState(false);

    // Strip markdown syntax for plain text copy
    const stripMarkdown = (text: string): string => {
        return text
            // Remove headers
            .replace(/^#{1,6}\s+/gm, '')
            // Remove bold/italic
            .replace(/(\*\*|__)(.*?)\1/g, '$2')
            .replace(/(\*|_)(.*?)\1/g, '$2')
            // Remove links
            .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
            // Remove code blocks
            .replace(/```[\s\S]*?```/g, '')
            .replace(/`([^`]+)`/g, '$1')
            // Remove list markers
            .replace(/^\s*[-*+]\s+/gm, '• ')
            .replace(/^\s*\d+\.\s+/gm, '')
            // Remove horizontal rules
            .replace(/^[-*_]{3,}$/gm, '')
            // Clean up extra whitespace
            .replace(/\n{3,}/g, '\n\n')
            .trim();
    };

    const handleCopy = async () => {
        if (!summary) return;

        try {
            const plainText = stripMarkdown(summary);
            await navigator.clipboard.writeText(plainText);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
            console.log('✅ Copied to clipboard:', plainText.substring(0, 50) + '...');
        } catch (err) {
            console.error('❌ Failed to copy:', err);
            alert('複製失敗：' + (err instanceof Error ? err.message : '未知錯誤'));
        }
    };

    const getStageText = () => {
        switch (stage) {
            case 'uploading':
                return '上傳音檔中...';
            case 'transcribing':
                return '轉換逐字稿中...';
            case 'summarizing':
                return 'AI 摘要生成中...';
            default:
                return '處理中...';
        }
    };

    if (isLoading) {
        return (
            <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 glass px-8 py-6 rounded-2xl max-w-md z-50">
                <div className="flex items-center space-x-4">
                    <div className="spinner"></div>
                    <div>
                        <p className="text-cyan-400 font-semibold">{getStageText()}</p>
                        <p className="text-gray-400 text-sm mt-1">請稍候...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (!transcription && !summary) {
        return null;
    }

    return (
        <div className="fixed right-8 top-8 bottom-8 w-96 flex flex-col space-y-4 overflow-hidden z-40">
            {/* Transcription Section */}
            {transcription && (
                <div className="glass rounded-2xl p-6 flex-shrink-0 max-h-60 overflow-y-auto">
                    <h3 className="text-xl font-semibold text-cyan-400 mb-3 flex items-center">
                        <span className="mr-2">📝</span>
                        逐字稿
                    </h3>
                    <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">
                        {transcription}
                    </p>
                </div>
            )}

            {/* Summary Section */}
            {summary && (
                <div className="glass rounded-2xl p-6 flex-1 flex flex-col overflow-hidden">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-xl font-semibold text-cyan-400 flex items-center">
                            <span className="mr-2">✨</span>
                            AI 摘要
                        </h3>
                        <button
                            onClick={handleCopy}
                            className="btn-secondary py-2 px-4 text-sm hover:scale-105 transition-transform"
                            title="複製純文字（去除 Markdown 格式）"
                        >
                            {copied ? '✓ 已複製!' : '📋 複製'}
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto markdown-content">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {summary}
                        </ReactMarkdown>
                    </div>

                    {/* Debug info */}
                    <div className="mt-2 text-xs text-gray-500">
                        {summary.length} 字元 | Markdown 已渲染
                    </div>
                </div>
            )}
        </div>
    );
}
