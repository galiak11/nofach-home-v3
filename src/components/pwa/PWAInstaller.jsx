import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Download, X, Smartphone } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../language/LanguageContext';

export default function PWAInstaller() {
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [showInstallPrompt, setShowInstallPrompt] = useState(false);
    const [isInstallable, setIsInstallable] = useState(false);
    const [isStandalone, setIsStandalone] = useState(false);
    const { t } = useLanguage();

    useEffect(() => {
        // Check if app is already installed (running in standalone mode)
        const isStandaloneMode = window.matchMedia('(display-mode: standalone)').matches || 
                                 window.navigator.standalone === true;
        setIsStandalone(isStandaloneMode);

        // Listen for beforeinstallprompt event
        const handleBeforeInstallPrompt = (e) => {
            console.log('PWA: beforeinstallprompt event fired');
            e.preventDefault();
            setDeferredPrompt(e);
            setIsInstallable(true);
            
            // Show install prompt after 5 seconds if not standalone
            if (!isStandaloneMode) {
                setTimeout(() => {
                    const hasSeenPrompt = localStorage.getItem('pwa-install-prompt-seen');
                    if (!hasSeenPrompt) {
                        setShowInstallPrompt(true);
                    }
                }, 5000);
            }
        };

        // Listen for appinstalled event
        const handleAppInstalled = () => {
            console.log('PWA: App was installed');
            setShowInstallPrompt(false);
            setIsInstallable(false);
            setDeferredPrompt(null);
            localStorage.setItem('pwa-installed', 'true');
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        window.addEventListener('appinstalled', handleAppInstalled);

        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
            window.removeEventListener('appinstalled', handleAppInstalled);
        };
    }, []);

    const handleInstallClick = async () => {
        if (!deferredPrompt) {
            // Show manual instructions for iOS or other unsupported browsers
            setShowInstallPrompt(true);
            return;
        }

        try {
            // Show the install prompt
            const choiceResult = await deferredPrompt.prompt();
            console.log('PWA: User choice result:', choiceResult);

            if (choiceResult.outcome === 'accepted') {
                console.log('PWA: User accepted the install prompt');
            } else {
                console.log('PWA: User dismissed the install prompt');
            }

            setDeferredPrompt(null);
            setIsInstallable(false);
            setShowInstallPrompt(false);
        } catch (error) {
            console.error('PWA: Error during installation:', error);
        }
    };

    const handleDismissPrompt = () => {
        setShowInstallPrompt(false);
        localStorage.setItem('pwa-install-prompt-seen', 'true');
    };

    // Don't show anything if app is already installed
    if (isStandalone) {
        return null;
    }

    return (
        <>
            {/* Floating Install Button */}
            {isInstallable && !showInstallPrompt && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="fixed bottom-4 left-4 z-50"
                >
                    <Button
                        onClick={handleInstallClick}
                        className="bg-teal-600 hover:bg-teal-700 text-white shadow-lg rounded-full p-3"
                        size="sm"
                        title={t('installApp')}
                    >
                        <Download className="w-5 h-5" />
                    </Button>
                </motion.div>
            )}

            {/* Install Prompt Modal */}
            <AnimatePresence>
                {showInstallPrompt && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center p-4"
                    >
                        <motion.div
                            initial={{ y: 100, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: 100, opacity: 0 }}
                            className="w-full max-w-md"
                        >
                            <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-2xl">
                                <CardContent className="p-6">
                                    <div className="flex items-start justify-between mb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 bg-teal-100 rounded-xl flex items-center justify-center">
                                                <Smartphone className="w-6 h-6 text-teal-600" />
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-lg text-gray-900">
                                                    {t('installApp')}
                                                </h3>
                                                <p className="text-gray-600 text-sm">
                                                    מרכז נופך
                                                </p>
                                            </div>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={handleDismissPrompt}
                                            className="text-gray-400 hover:text-gray-600"
                                        >
                                            <X className="w-5 h-5" />
                                        </Button>
                                    </div>
                                    
                                    <p className="text-gray-600 text-sm mb-6">
                                        {t('appInstallPrompt')}
                                    </p>
                                    
                                    <div className="flex gap-3 mb-4">
                                        <Button
                                            onClick={handleInstallClick}
                                            className="flex-1 bg-teal-600 hover:bg-teal-700 text-white"
                                        >
                                            <Download className="w-4 h-4 mr-2" />
                                            {t('installApp')}
                                        </Button>
                                        <Button
                                            variant="outline"
                                            onClick={handleDismissPrompt}
                                            className="px-6"
                                        >
                                            {t('cancel')}
                                        </Button>
                                    </div>

                                    {/* Manual Installation Instructions */}
                                    <div className="p-3 bg-gray-50 rounded-lg">
                                        <p className="text-xs text-gray-600 text-center mb-2">
                                            <strong>הוראות התקנה ידנית:</strong>
                                        </p>
                                        <div className="text-xs text-gray-600 space-y-1">
                                            <div><strong>📱 iPhone/iPad:</strong> לחץ על כפתור "שתף" ← "הוסף למסך הבית"</div>
                                            <div><strong>🤖 Android:</strong> תפריט דפדפן ← "הוסף למסך הבית"</div>
                                            <div><strong>💻 Desktop:</strong> לחץ על סמל ההתקנה בשורת הכתובת</div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}