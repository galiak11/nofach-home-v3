
import React, { useState } from 'react';
import {
    MessageSquare, BookOpen, Users,
    Gift, Bell, Globe, LogOut, Settings, Building, Menu, X, Radio, DollarSign
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from "@/components/ui/button";

export default function SimpleSidebar({
    currentUser,
    isAdmin,
    onLogout,
    onOpenModal,
    onShowAdminPanel,
    onShowContactModal,
    onShowLanguageModal,
    onShowLiveStreaming,
    onBackToHome
}) {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

    const handleLogoutClick = () => {
        setShowLogoutConfirm(true);
        setIsMenuOpen(false);
    };

    const confirmLogout = () => {
        setShowLogoutConfirm(false);
        onLogout();
    };

    const cancelLogout = () => {
        setShowLogoutConfirm(false);
    };

    const menuItems = [
        {
            id: 'live',
            title: '📡 שידור חי',
            icon: Radio,
            action: () => {
                console.log('🔴 Opening live streaming...');
                if (onShowLiveStreaming) {
                    onShowLiveStreaming();
                } else {
                    console.error('⚠️ onShowLiveStreaming is not defined!');
                }
                setIsMenuOpen(false);
            },
            highlight: true
        },
        {
            id: 'payments',
            title: 'מנויים ותשלומים',
            icon: DollarSign,
            action: () => {
                window.location.href = '/TestPayment';
                setIsMenuOpen(false);
            }
        },
        {
            id: 'about',
            title: 'אודותינו',
            icon: BookOpen,
            action: () => {
                onOpenModal('about');
                setIsMenuOpen(false);
            }
        },
        {
            id: 'contact',
            title: 'צור קשר',
            icon: MessageSquare,
            action: () => {
                onShowContactModal();
                setIsMenuOpen(false);
            }
        },
        {
            id: 'volunteer',
            title: 'התנדבויות',
            icon: Users,
            action: () => {
                onOpenModal('volunteer');
                setIsMenuOpen(false);
            }
        },
        {
            id: 'yeshiva',
            title: 'ישיבה',
            icon: Building,
            action: () => {
                onOpenModal('projects');
                setIsMenuOpen(false);
            }
        },
        {
            id: 'notifications',
            title: 'הודעות',
            icon: Bell,
            action: () => {
                onOpenModal('announcements');
                setIsMenuOpen(false);
            }
        },
        {
            id: 'deals',
            title: 'מבצעים',
            icon: Gift,
            action: () => {
                onOpenModal('announcements');
                setIsMenuOpen(false);
            }
        }
    ];

    const handleHomeClick = () => {
        if (onBackToHome) {
            onBackToHome();
        }
    };

    return (
        <>
            {/* התפריט הראשי - תמיד עליון */}
            <header
                className="fixed top-0 left-0 right-0 h-16 shadow-lg z-[100] flex items-center justify-between px-4"
                style={{
                    background: 'linear-gradient(90deg, #0d9ca5 0%, #0a8a92 50%, #087880 100%)'
                }}
            >
                <button
                    onClick={handleHomeClick}
                    className="flex items-center gap-3 hover:opacity-80 transition-opacity"
                >
                    <div className="w-10 h-10 bg-white rounded-lg p-1 shadow-lg">
                        <img
                            src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/ba20973d0_.png"
                            alt="לוגו"
                            className="w-full h-full object-contain"
                        />
                    </div>
                    <span className="text-white font-bold text-lg hidden sm:inline">מרכז נופך</span>
                </button>

                <div className="hidden lg:flex items-center gap-2">
                    {menuItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.id}
                                onClick={item.action}
                                className={`text-white rounded-lg px-3 py-2 flex items-center gap-2 transition-all ${
                                    item.highlight
                                        ? 'bg-red-600 hover:bg-red-700 animate-pulse shadow-lg'
                                        : 'hover:bg-white/20'
                                }`}
                            >
                                <Icon className="w-4 h-4" />
                                <span className="text-sm font-medium">{item.title}</span>
                                {item.highlight && <span className="text-xs">🔴</span>}
                            </button>
                        );
                    })}
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={onShowLanguageModal}
                        className="text-white hover:bg-white/20 rounded-lg p-2 transition-all hidden sm:flex items-center gap-1"
                    >
                        <Globe className="w-5 h-5" />
                    </button>

                    {isAdmin && (
                        <button
                            onClick={onShowAdminPanel}
                            className="bg-yellow-500/80 hover:bg-yellow-600 text-white rounded-lg p-2 transition-all hidden sm:flex items-center gap-1"
                        >
                            <Settings className="w-5 h-5" />
                        </button>
                    )}

                    <button
                        onClick={handleLogoutClick}
                        className="bg-red-500/80 hover:bg-red-600 text-white rounded-lg p-2 transition-all hidden sm:flex items-center gap-1"
                    >
                        <LogOut className="w-5 h-5" />
                    </button>

                    <button
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        className="lg:hidden text-white hover:bg-white/20 rounded-lg p-2 transition-all"
                    >
                        {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                    </button>
                </div>
            </header>

            {/* תפריט מובייל נפתח - מתחת לטופבאר */}
            <AnimatePresence>
                {isMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="fixed left-0 right-0 bg-white shadow-2xl z-[95] lg:hidden"
                        style={{ top: '64px' }}
                    >
                        <div className="p-4 space-y-2 max-h-[calc(100vh-4rem)] overflow-y-auto">
                            {menuItems.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <button
                                        key={item.id}
                                        onClick={item.action}
                                        className={`w-full rounded-lg px-4 py-3 flex items-center gap-3 transition-all ${
                                            item.highlight
                                                ? 'bg-red-600 text-white hover:bg-red-700 font-bold shadow-lg'
                                                : 'text-gray-700 hover:bg-teal-50'
                                        }`}
                                    >
                                        <Icon className="w-5 h-5" />
                                        <span className="font-medium">{item.title}</span>
                                        {item.highlight && <span>🔴 LIVE</span>}
                                    </button>
                                );
                            })}

                            <div className="border-t pt-2 space-y-2">
                                <button
                                    onClick={() => {
                                        onShowLanguageModal();
                                        setIsMenuOpen(false);
                                    }}
                                    className="w-full text-gray-700 hover:bg-gray-100 rounded-lg px-4 py-3 flex items-center gap-3 transition-all sm:hidden"
                                >
                                    <Globe className="w-5 h-5 text-gray-600" />
                                    <span className="font-medium">שנה שפה</span>
                                </button>

                                {isAdmin && (
                                    <button
                                        onClick={() => {
                                            onShowAdminPanel();
                                            setIsMenuOpen(false);
                                        }}
                                        className="w-full text-gray-700 hover:bg-yellow-50 rounded-lg px-4 py-3 flex items-center gap-3 transition-all sm:hidden"
                                    >
                                        <Settings className="w-5 h-5 text-yellow-600" />
                                        <span className="font-medium">פאנל מנהל</span>
                                    </button>
                                )}

                                <button
                                    onClick={handleLogoutClick}
                                    className="w-full text-white bg-red-500 hover:bg-red-600 rounded-lg px-4 py-3 flex items-center gap-3 transition-all sm:hidden"
                                >
                                    <LogOut className="w-5 h-5" />
                                    <span className="font-medium">התנתק</span>
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* מודאל התנתקות - מעל הכל */}
            <AnimatePresence>
                {showLogoutConfirm && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/60 z-[99999] flex items-center justify-center p-4"
                        onClick={cancelLogout}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full"
                        >
                            <div className="text-center mb-6">
                                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <LogOut className="w-8 h-8 text-red-600" />
                                </div>
                                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                                    האם אתה בטוח?
                                </h3>
                                <p className="text-gray-600">
                                    האם אתה בטוח שברצונך להתנתק מהמערכת?
                                </p>
                            </div>

                            <div className="flex gap-3">
                                <Button
                                    onClick={cancelLogout}
                                    variant="outline"
                                    className="flex-1 h-12 text-base"
                                >
                                    ביטול
                                </Button>
                                <Button
                                    onClick={confirmLogout}
                                    className="flex-1 h-12 text-base bg-red-600 hover:bg-red-700 text-white"
                                >
                                    <LogOut className="w-4 h-4 mr-2" />
                                    התנתק
                                </Button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* רקע כהה לתפריט מובייל */}
            {isMenuOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-[90] lg:hidden"
                    onClick={() => setIsMenuOpen(false)}
                />
            )}
        </>
    );
}
