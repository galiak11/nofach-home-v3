import React from 'react';
import { motion } from 'framer-motion';
import { Lock, ArrowLeft } from 'lucide-react';
import { Badge } from "@/components/ui/badge";

export default function AppCard({ app, onLaunch, index, isAdmin = false, isLocked = false }) {
    const handleClick = () => {
        console.log('📱 [AppCard] Click on app:', app.name, 'isLocked:', isLocked, 'isAdmin:', isAdmin);
        
        // 🔒 אם האפליקציה נעולה ולא מנהל - אל תפתח!
        if (isLocked && !isAdmin) {
            console.log('🔒 App is LOCKED - preventing launch');
            alert(`🔒 האפליקציה "${app.name}" נעולה\n\n💎 יש לרכוש מנוי או גישה לאפליקציה זו\n\n📞 ליצירת קשר: 054-797-0461`);
            return; // ⛔ מונע פתיחה!
        }
        
        console.log('✅ [AppCard] Launching app:', app.name);
        onLaunch(app);
    };

    const getBadgeText = () => {
        if (isAdmin) return 'מנהל';
        if (isLocked) return 'נעול';
        return 'פתוח';
    };

    const getBadgeColor = () => {
        if (isAdmin) return 'bg-yellow-500 text-white';
        if (isLocked) return 'bg-red-500 text-white';
        return 'bg-green-500 text-white';
    };

    const getBackgroundStyle = () => {
        if (app.backgroundImage) {
            return {
                backgroundImage: `url(${app.backgroundImage})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat'
            };
        } else {
            return {
                backgroundImage: `linear-gradient(135deg, ${app.color || '#667eea'}, ${app.color || '#764ba2'})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center'
            };
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05, duration: 0.3 }}
            whileHover={{ scale: 1.03, y: -5 }}
            whileTap={{ scale: 0.98 }}
        >
            <div
                onClick={handleClick}
                className={`
                    relative overflow-hidden rounded-2xl shadow-lg
                    transition-all duration-300 cursor-pointer
                    ${isLocked && !isAdmin ? 'opacity-75 cursor-not-allowed' : 'hover:shadow-2xl'}
                    h-32 sm:h-40 md:h-48
                `}
                style={getBackgroundStyle()}
            >
                {/* Badge - שמאל למעלה */}
                <div className="absolute top-2 left-2 sm:top-3 sm:left-3 z-10">
                    <Badge className={`${getBadgeColor()} text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 font-bold`}>
                        {getBadgeText()}
                    </Badge>
                </div>

                {/* Lock Icon - ימין למעלה */}
                {isLocked && !isAdmin && (
                    <div className="absolute top-2 right-2 sm:top-3 sm:right-3 z-10">
                        <div className="bg-red-500 rounded-full p-2 sm:p-2.5 shadow-lg animate-pulse">
                            <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                        </div>
                    </div>
                )}

                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

                {/* Content */}
                <div className="absolute inset-0 flex flex-col justify-end p-3 sm:p-4 md:p-5 z-10">
                    <div className="bg-black/30 backdrop-blur-sm rounded-xl p-2 sm:p-3 md:p-4">
                        <h3 className="text-white font-bold text-sm sm:text-base md:text-xl mb-1 leading-tight drop-shadow-lg">
                            {app.name}
                        </h3>
                        {app.description && (
                            <p className="text-white/95 text-[10px] sm:text-xs md:text-sm line-clamp-2 leading-tight drop-shadow-md">
                                {app.description}
                            </p>
                        )}
                        <div className="flex items-center justify-between mt-2">
                            <span className="text-white/90 text-[10px] sm:text-xs drop-shadow-md">
                                {isLocked && !isAdmin ? '🔒 דרוש מנוי' : 'לחץ להפעלה'}
                            </span>
                            {isLocked && !isAdmin ? (
                                <Lock className="w-3 h-3 sm:w-4 sm:h-4 text-white/90 drop-shadow-md" />
                            ) : (
                                <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4 text-white/90 drop-shadow-md" />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}