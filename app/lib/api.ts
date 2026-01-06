const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export interface TranscriptionResponse {
    transcription: string;
    task_id: string;
}

export interface SummaryResponse {
    summary: string;
}

export class APIClient {
    /**
     * Upload audio file and get transcription
     */
    static async uploadAudio(audioBlob: Blob): Promise<TranscriptionResponse> {
        const formData = new FormData();
        formData.append('file', audioBlob, 'recording.webm');

        const response = await fetch(`${API_BASE_URL}/api/transcribe`, {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Upload failed' }));
            throw new Error(error.detail || 'Failed to upload audio');
        }

        return response.json();
    }

    /**
     * Get AI summary from transcription
     */
    static async getSummary(transcription: string): Promise<SummaryResponse> {
        const response = await fetch(`${API_BASE_URL}/api/summarize`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ text: transcription }),
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Summarization failed' }));
            throw new Error(error.detail || 'Failed to generate summary');
        }

        return response.json();
    }

    /**
     * Complete workflow: upload + transcribe + summarize
     */
    static async processAudio(
        audioBlob: Blob,
        onProgress?: (stage: 'uploading' | 'transcribing' | 'summarizing') => void
    ): Promise<{ transcription: string; summary: string }> {
        try {
            // Upload and transcribe
            onProgress?.('uploading');
            const { transcription } = await this.uploadAudio(audioBlob);

            // Generate summary
            onProgress?.('summarizing');
            const { summary } = await this.getSummary(transcription);

            return { transcription, summary };
        } catch (error) {
            console.error('Error processing audio:', error);
            throw error;
        }
    }
}
