import React from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Lock, Settings } from 'lucide-react';
import {
    BookOpenCheck, Star, Orbit, ShieldCheck, Map,
    BookHeart, Gem, LayoutGrid, HeartHandshake, Hourglass, Calculator, Sparkles,
    FileSignature, Library, Feather
} from 'lucide-react';

const iconsMap = { BookOpenCheck, Star, Orbit, ShieldCheck, Map, BookHeart, Gem, LayoutGrid, HeartHandshake, Hourglass, Calculator, Sparkles, FileSignature, Library, Feather, Settings };

const categoryDetails = {
    guidance: { name: 'הכוונה', color: 'bg-blue-100 text-blue-700 border-blue-200' },
    manifestation: { name: 'מימוש', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
    channeling: { name: 'תקשור', color: 'bg-purple-100 text-purple-700 border-purple-200' },
    healing: { name: 'ריפוי וטיהור', color: 'bg-teal-100 text-teal-700 border-teal-200' },
    divination: { name: 'חיזוי וגילוי', color: 'bg-indigo-100 text-indigo-700 border-indigo-200' },
    kabbalah: { name: 'קבלה וחכמה', color: 'bg-red-100 text-red-700 border-red-200' },
    numerology: { name: 'נומרולוגיה', color: 'bg-sky-100 text-sky-700 border-sky-200' },
    astrology: { name: 'אסטרולוגיה', color: 'bg-amber-100 text-amber-700 border-amber-200' },
    other: { name: 'אחר', color: 'bg-gray-100 text-gray-700 border-gray-200' }
};

export default function DemoAppCard({ app, onLaunch, index, isLocked }) {
    const IconComponent = iconsMap[app.icon] || Settings;
    const categoryInfo = categoryDetails[app.category] || categoryDetails.other;

    const specialCardImages = {
        "עצת ה' תקום": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/c539a3918_image.png",
        "תקשור עם עליונים": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/f8416acf7_image.png",
        "מפות תקשור": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/df8aed59c_image.png",
        "גורל החול": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/41ea630e7_image.png",
        "ספר תהילים": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/e28c1e724_image.png",
        "מן הכח אל הפועל": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/2a8a362c0_image.png",
        "עסקינן": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/d744226b2_image.png",
        "חותמות שלמה המלך": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/62c0a193b_image.png",
        "קלפי חותמות שלמה": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/d17469a50_image.png",
        "מנטור ישראלי": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/ad3595266_image.png",
        "טהרה בעופרת": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68624a5e1_image.png",
        "יג מידות הרחמים": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/cd698b928_image.png",
        "סודות שם האדם": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/f69cefeaf_image.png",
        "נומרולוגיה": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/c96a12fd9_image.png",
        "מפות אסטרולוגיות": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/b7cd92660_image.png",
        "ספר היצירה": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/80b9c940d_image.png",
        "תיקוני הנפש": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/dabfd008f_image.png",
        "תיקוני כרת": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/dabfd008f_image.png",
        "מפתח שלמה": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/0223655c1_image.png",
        "לימוד חנוכת הבית": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/4bc2024a6_image.png",
        "תיקון תהילים": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/4bc2024a6_image.png",
        "רפואת התדרים": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/f4b476e89_image.png",
        "רפואת האיברים": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/979569660_image.png",
        "כיסא שלמה": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/427bffb9d_image.png",
        "קידודי תיקון גוף נפש (גלי תטא)": "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/77b8a73f2_image.png"
    };

    const bgImage = specialCardImages[app.name];

    const handleClick = () => {
        if (!isLocked) {
            onLaunch(app);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: index * 0.05 }}
            whileHover={!isLocked ? { scale: 1.02, y: -5 } : {}}
            className="h-full relative"
        >
            <Card
                className={`h-80 group transition-all duration-300 border-0 shadow-lg flex flex-col overflow-hidden bg-cover bg-center ${isLocked ? 'cursor-not-allowed' : 'cursor-pointer hover:shadow-xl'}`}
                style={{ backgroundImage: bgImage ? `url('${bgImage}')` : 'none', backgroundColor: !bgImage ? '#e2e8f0' : 'none' }}
                onClick={handleClick}
            >
                {isLocked && (
                    <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center z-10 rounded-2xl">
                        <Lock className="w-12 h-12 text-white/80" />
                    </div>
                )}
                <div className={`flex flex-col justify-end h-full p-4 ${bgImage ? 'bg-black/20' : ''}`}>
                    <div className={`p-3 rounded-md ${bgImage ? 'bg-gray-800/80 backdrop-blur-sm' : 'bg-white/80'}`}>
                        <h3 className={`text-lg font-bold leading-snug mb-2 ${bgImage ? 'text-white' : 'text-gray-900'}`}>{app.name}</h3>
                        <p className={`text-sm line-clamp-3 leading-relaxed ${bgImage ? 'text-gray-100' : 'text-gray-700'}`}>{app.description}</p>
                    </div>
                </div>
                <div className="p-4 bg-gray-100/98 backdrop-blur-sm border-t border-gray-200">
                    <div className="flex items-center justify-between">
                        <Badge variant="secondary" className={`${categoryInfo.color} border text-xs font-medium px-2 py-1`}>{categoryInfo.name}</Badge>
                        {isLocked ? (
                            <div className="bg-red-500 text-white font-medium py-2 px-3 rounded-lg text-xs flex items-center gap-1.5"><Lock size={14} /><span>נעול</span></div>
                        ) : (
                            <div className="bg-green-600 text-white font-medium py-2 px-3 rounded-lg text-xs">זמין בדמו</div>
                        )}
                    </div>
                </div>
            </Card>
        </motion.div>
    );
}