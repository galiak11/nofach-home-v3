import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Users, Settings, BarChart, FileText, Calendar, 
    MessageSquare, Shield, Database, Smartphone, Globe,
    BookOpen, Star, Zap, Target, Heart, Brain,
    Home, Search, Filter, Plus, Edit, Trash2
} from 'lucide-react';

const CubeSidebar = ({ onMenuSelect, currentMenu }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    const menuItems = [
        {
            id: 'dashboard',
            title: 'לוח בקרה',
            icon: Home,
            description: 'מבט כללי על המערכת'
        },
        {
            id: 'users',
            title: 'ניהול משתמשים',
            icon: Users,
            description: 'ניהול לקוחות ועובדים'
        },
        {
            id: 'apps',
            title: 'ניהול אפליקציות',
            icon: Smartphone,
            description: 'ניהול תוכן והרשאות'
        },
        {
            id: 'reports',
            title: 'דוחות וסטטיסטיקות',
            icon: BarChart,
            description: 'ניתוח נתונים ומגמות'
        },
        {
            id: 'content',
            title: 'ניהול תוכן',
            icon: BookOpen,
            description: 'עריכת קורסים ותכנים'
        },
        {
            id: 'settings',
            title: 'הגדרות מערכת',
            icon: Settings,
            description: 'קונפיגורציה כללית'
        },
        {
            id: 'backup',
            title: 'גיבויים',
            icon: Database,
            description: 'ניהול גיבויי מידע'
        },
        {
            id: 'security',
            title: 'אבטחה',
            icon: Shield,
            description: 'ניהול אבטחת המערכת'
        },
        {
            id: 'messages',
            title: 'הודעות',
            icon: MessageSquare,
            description: 'תקשורת עם משתמשים'
        },
        {
            id: 'calendar',
            title: 'יומן ואירועים',
            icon: Calendar,
            description: 'ניהול לוח זמנים'
        },
        {
            id: 'analytics',
            title: 'אנליטיקס מתקדם',
            icon: Target,
            description: 'ניתוח התנהגות משתמשים'
        },
        {
            id: 'ai',
            title: 'בינה מלאכותית',
            icon: Brain,
            description: 'כלי AI וחכמת מכונה'
        }
    ];

    return (
        <>
            {/* Sidebar */}
            <motion.div
                className="fixed right-0 top-0 h-full z-40 bg-white shadow-2xl"
                initial={{ width: '80px' }}
                animate={{ width: isExpanded ? '280px' : '80px' }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                onMouseEnter={() => setIsExpanded(true)}
                onMouseLeave={() => setIsExpanded(false)}
            >
                <div className="h-full flex flex-col">
                    {/* Header */}
                    <div className="p-4 border-b border-gray-200">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-lg flex items-center justify-center"
                                 style={{
                                     background: 'linear-gradient(145deg, #0f5b56 0%, #0c4a47 25%, #0a5b52 50%, #0d7363 75%, #10706b 100%)',
                                     boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.1), 0 4px 8px rgba(0,0,0,0.2)'
                                 }}>
                                <Globe className="w-6 h-6 text-white" />
                            </div>
                            <AnimatePresence>
                                {isExpanded && (
                                    <motion.div
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -10 }}
                                        transition={{ duration: 0.2 }}
                                    >
                                        <h2 className="font-bold text-gray-800">פאנל ניהול</h2>
                                        <p className="text-xs text-gray-500">מרכז נופך</p>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>

                    {/* Menu Items */}
                    <div className="flex-1 overflow-y-auto py-4">
                        <div className="space-y-2 px-2">
                            {menuItems.map((item, index) => {
                                const IconComponent = item.icon;
                                const isActive = currentMenu === item.id;
                                
                                return (
                                    <motion.div
                                        key={item.id}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index * 0.05 }}
                                    >
                                        <motion.button
                                            onClick={() => onMenuSelect(item.id)}
                                            className={`w-full p-3 rounded-xl transition-all duration-200 flex items-center gap-3 group ${
                                                isActive 
                                                    ? 'shadow-lg transform scale-105' 
                                                    : 'hover:shadow-md hover:transform hover:scale-102'
                                            }`}
                                            style={{
                                                background: isActive 
                                                    ? 'linear-gradient(145deg, #0d7363 0%, #0f5b56 50%, #0c4a47 100%)'
                                                    : 'linear-gradient(145deg, #0f5b56 0%, #0c4a47 25%, #0a5b52 50%, #0d7363 75%, #10706b 100%)',
                                                boxShadow: isActive 
                                                    ? '0 8px 25px rgba(13, 115, 99, 0.4), inset 0 2px 4px rgba(255,255,255,0.1)'
                                                    : '0 4px 15px rgba(15, 91, 86, 0.3), inset 0 2px 4px rgba(255,255,255,0.1)'
                                            }}
                                            whileHover={{ scale: 1.02 }}
                                            whileTap={{ scale: 0.98 }}
                                        >
                                            <div className="w-8 h-8 flex items-center justify-center">
                                                <IconComponent className="w-5 h-5 text-white drop-shadow-sm" />
                                            </div>
                                            
                                            <AnimatePresence>
                                                {isExpanded && (
                                                    <motion.div
                                                        initial={{ opacity: 0, x: -10 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        exit={{ opacity: 0, x: -10 }}
                                                        transition={{ duration: 0.2 }}
                                                        className="flex-1 text-right"
                                                    >
                                                        <div className="text-white font-medium text-sm drop-shadow-sm">
                                                            {item.title}
                                                        </div>
                                                        <div className="text-white/80 text-xs drop-shadow-sm">
                                                            {item.description}
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>

                                            {/* Active indicator */}
                                            {isActive && (
                                                <motion.div
                                                    initial={{ scale: 0 }}
                                                    animate={{ scale: 1 }}
                                                    className="w-2 h-2 bg-yellow-400 rounded-full shadow-lg"
                                                />
                                            )}
                                        </motion.button>
                                    </motion.div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="p-4 border-t border-gray-200">
                        <div className="flex items-center justify-center">
                            <motion.div
                                className="w-12 h-12 rounded-lg flex items-center justify-center cursor-pointer"
                                style={{
                                    background: 'linear-gradient(145deg, #0f5b56 0%, #0d7363 100%)',
                                    boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.1), 0 4px 8px rgba(0,0,0,0.2)'
                                }}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                            >
                                <Settings className="w-5 h-5 text-white" />
                            </motion.div>
                            
                            <AnimatePresence>
                                {isExpanded && (
                                    <motion.div
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -10 }}
                                        transition={{ duration: 0.2 }}
                                        className="mr-3 text-right"
                                    >
                                        <p className="text-sm font-medium text-gray-700">הגדרות מערכת</p>
                                        <p className="text-xs text-gray-500">קונפיגורציה כללית</p>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* Content Overlay (when expanded) */}
            {isExpanded && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/20 z-30"
                    onClick={() => setIsExpanded(false)}
                />
            )}
        </>
    );
};

export default CubeSidebar;