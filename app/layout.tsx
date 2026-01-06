import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "Voice3D Summary - AI Voice Transcription & Summarization",
    description: "Record your voice and get AI-powered transcription and summarization with stunning 3D visualization",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="zh-TW" suppressHydrationWarning>
            <head>
                <link
                    href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap"
                    rel="stylesheet"
                />
            </head>
            <body className="antialiased" suppressHydrationWarning>
                {children}
            </body>
        </html>
    );
}
