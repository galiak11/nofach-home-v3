import React, { useState, useRef, forwardRef, useImperativeHandle } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, X, Home, ArrowRight } from 'lucide-react';

const AppViewer = forwardRef(({ app, onBack }, ref) => {
    const [isLoading, setIsLoading] = useState(true);
    const iframeRef = useRef(null);

    const getEmbedUrl = (url) => {
        if (!url || url === '#') return url;

        // YouTube
        if (url.includes('youtube.com/watch')) {
            const videoId = new URL(url).searchParams.get('v');
            return `https://www.youtube.com/embed/${videoId}?playsinline=1`;
        }
        if (url.includes('youtu.be/')) {
            const videoId = url.split('youtu.be/')[1].split('?')[0];
            return `https://www.youtube.com/embed/${videoId}?playsinline=1`;
        }

        // Vimeo
        if (url.includes('vimeo.com/') && !url.includes('/embed/')) {
            const videoId = url.split('vimeo.com/')[1].split('?')[0];
            return `https://player.vimeo.com/video/${videoId}?playsinline=1`;
        }

        return url;
    };

    const embedUrl = app?.url ? getEmbedUrl(app.url) : null;
    const isMedia = embedUrl && embedUrl.match(/\.(mp4|mp3|webm|m4a)$/i);
    const isZoomOrLiveStream = embedUrl && (embedUrl.includes('zoom.us') || embedUrl.includes('meet.google.com'));

    useImperativeHandle(ref, () => ({
        execute: (cmd) => {
            iframeRef.current?.contentWindow?.postMessage(cmd, '*');
        }
    }));
    
    // אם אין URL - הצג הודעה
    if (!embedUrl || embedUrl === '#') {
        return (
            <div className="fixed inset-0 bg-black z-[200] flex items-center justify-center" dir="rtl">
                <div className="text-center text-white p-8">
                    <div className="text-6xl mb-4">⚠️</div>
                    <h2 className="text-2xl font-bold mb-4">האפליקציה לא זמינה</h2>
                    <p className="mb-6">לא נמצא כתובת עבור האפליקציה הזו</p>
                    <Button onClick={onBack} className="bg-white text-black hover:bg-gray-200">
                        <ArrowRight className="w-5 h-5 ml-2" />
                        חזרה
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 bg-black z-[200]" dir="rtl">
            <div className="w-full h-full relative">
                <div className="absolute top-0 left-0 right-0 z-[210] flex justify-between p-3 bg-black/80">
                    <Button 
                        onClick={onBack} 
                        className="bg-white/20 hover:bg-white/30 text-white rounded-full w-12 h-12 p-0"
                    >
                        <X className="w-6 h-6" />
                    </Button>

                    <Button 
                        onClick={onBack} 
                        className="bg-white/20 hover:bg-white/30 text-white rounded-full px-4 h-12"
                    >
                        <Home className="w-5 h-5 ml-2" />
                        חזרה לדף הבית
                        <ArrowRight className="w-5 h-5 mr-2" />
                    </Button>
                </div>

                <div className="w-full h-full pt-16">
                    {isLoading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black">
                            <Loader2 className="w-12 h-12 animate-spin text-white" />
                        </div>
                    )}

                    {isMedia ? (
                        <div className="w-full h-full flex items-center justify-center p-4">
                            {embedUrl.match(/\.(mp4|webm|m4a)$/i) ? (
                                <video
                                    controls
                                    playsInline
                                    webkit-playsinline="true"
                                    className="max-w-full max-h-full"
                                    onLoadStart={() => setIsLoading(false)}
                                >
                                    <source src={embedUrl} />
                                </video>
                            ) : (
                                <audio
                                    controls
                                    className="w-full max-w-2xl"
                                    onLoadStart={() => setIsLoading(false)}
                                >
                                    <source src={embedUrl} />
                                </audio>
                            )}
                        </div>
                    ) : (
                        <iframe
                            ref={iframeRef}
                            src={embedUrl}
                            className="w-full h-full border-0"
                            onLoad={() => setIsLoading(false)}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; camera; microphone"
                            allowFullScreen
                        />
                    )}
                </div>
            </div>
        </div>
    );
});

AppViewer.displayName = 'AppViewer';
export default AppViewer;