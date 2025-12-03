import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { X, Maximize2, Minimize2, Radio } from 'lucide-react';
import LiveEventsViewer from './LiveEventsViewer';

export default function LiveStreamModal({ isOpen, onClose, currentUser }) {
    const [isFullscreen, setIsFullscreen] = useState(false);

    if (!isOpen) return null;

    const toggleFullscreen = () => {
        setIsFullscreen(!isFullscreen);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/80 z-[9999] flex items-center justify-center p-4"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ scale: 0.9, y: 50 }}
                        animate={{ 
                            scale: isFullscreen ? 1 : 0.95,
                            y: 0,
                            width: isFullscreen ? '100%' : 'auto',
                            height: isFullscreen ? '100%' : 'auto',
                            maxWidth: isFullscreen ? '100%' : '1200px',
                            maxHeight: isFullscreen ? '100%' : '90vh',
                            borderRadius: isFullscreen ? '0px' : '16px'
                        }}
                        exit={{ scale: 0.9, y: 50, opacity: 0 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        onClick={(e) => e.stopPropagation()}
                        className={`bg-white overflow-hidden shadow-2xl ${
                            isFullscreen ? 'inset-0' : 'rounded-xl'
                        }`}
                        style={{
                            width: isFullscreen ? '100%' : '95vw',
                            maxWidth: isFullscreen ? '100%' : '1200px',
                            height: isFullscreen ? '100%' : 'auto',
                            maxHeight: isFullscreen ? '100%' : '90vh'
                        }}
                    >
                        {/* Header with controls */}
                        <div className={`sticky top-0 bg-gradient-to-r from-red-600 to-pink-600 text-white z-10 ${
                            isFullscreen ? 'p-6' : 'p-4'
                        }`}>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <Radio className={`${isFullscreen ? 'w-8 h-8' : 'w-6 h-6'} animate-pulse`} />
                                    <h2 className={`${isFullscreen ? 'text-3xl' : 'text-2xl'} font-bold`}>
                                        שידורים חיים
                                    </h2>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button
                                        onClick={toggleFullscreen}
                                        variant="ghost"
                                        size="icon"
                                        className="text-white hover:bg-white/20"
                                        title={isFullscreen ? 'צמצם חלון' : 'הרחב למסך מלא'}
                                    >
                                        {isFullscreen ? (
                                            <Minimize2 className="w-5 h-5" />
                                        ) : (
                                            <Maximize2 className="w-5 h-5" />
                                        )}
                                    </Button>
                                    <Button
                                        onClick={onClose}
                                        variant="ghost"
                                        size="icon"
                                        className="text-white hover:bg-white/20"
                                        title="סגור"
                                    >
                                        <X className="w-5 h-5" />
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* Content */}
                        <div 
                            className={`overflow-y-auto ${
                                isFullscreen 
                                    ? 'h-[calc(100%-80px)]' 
                                    : 'max-h-[calc(90vh-80px)]'
                            }`}
                        >
                            <div className={isFullscreen ? 'p-8' : 'p-6'}>
                                <LiveEventsViewer currentUser={currentUser} />
                            </div>
                        </div>

                        {/* Fullscreen indicator */}
                        {isFullscreen && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-black/60 text-white px-4 py-2 rounded-full text-sm flex items-center gap-2"
                            >
                                <Maximize2 className="w-4 h-4" />
                                מצב מסך מלא
                            </motion.div>
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}