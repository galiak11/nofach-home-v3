import React, { useState, useEffect } from 'react';
import { AppInfo } from '@/api/entities';
import { motion, AnimatePresence } from 'framer-motion';
import DemoAppCard from '../components/demo/DemoAppCard';
import AppViewer from '../components/dashboard/AppViewer';
import DemoAIChatBot from '../components/demo/DemoAIChatBot';
import { Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Footer from '../components/layout/Footer';

export default function DemoPage() {
    const [apps, setApps] = useState([]);
    const [selectedApp, setSelectedApp] = useState(null);

    useEffect(() => {
        const loadApps = async () => {
            try {
                let appsList = await AppInfo.list('order');
                const uniqueApps = appsList.filter((app, index, self) => 
                    index === self.findIndex(a => a.name === app.name)
                );
                setApps(uniqueApps.filter(app => app.is_active));
            } catch (error) {
                console.error('Error loading apps:', error);
            }
        };
        loadApps();
    }, []);

    const unlockedApps = ['עצת ה\' תקום', 'מפות תקשור'];

    const handleAppLaunch = (app) => {
        if (unlockedApps.includes(app.name)) {
            setSelectedApp(app);
        } else {
            // In a real scenario you might show an alert. Here, the button is just disabled.
            console.log("This app is locked in the demo.");
        }
    };

    const handleBackToDashboard = () => {
        setSelectedApp(null);
    };
    
    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50" dir="rtl">
            <div className="bg-white/80 backdrop-blur-sm border-b border-gray-100 sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center py-4">
                        <img src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/ba20973d0_.png" alt="לוגו מרכז נופך" className="h-12"/>
                        <h1 className="text-xl md:text-2xl font-bold text-gray-800">גרסת הדגמה</h1>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                 <div className="text-center my-8 md:my-12">
                    <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">ברוכים הבאים לפלטפורמת האפליקציות</h1>
                    <p className="text-lg md:text-xl text-gray-600">זוהי גרסת הדגמה. לרכישה וקבלת גישה מלאה, אנא צרו קשר.</p>
                </div>

                <div className="mb-8 p-4 bg-green-600/90 backdrop-blur-sm rounded-xl border border-green-400 shadow-lg text-white text-center">
                    <h3 className="font-bold text-xl mb-2">רוצים גישה לכל האפליקציות?</h3>
                    <p className="mb-4">לרכישת מנוי או גישה מלאה ולקבלת גישה לכל הכלים המתקדמים, צרו קשר.</p>
                     <a href="tel:054-797-0461">
                        <Button
                            size="lg"
                            className="bg-white text-green-600 hover:bg-green-50 shadow-lg h-12 text-lg font-bold"
                        >
                            <Phone className="w-5 h-5 ml-3" />
                            054-797-0461
                        </Button>
                    </a>
                </div>

                <h2 className="text-2xl font-bold text-gray-800 mb-6 pb-2 border-b-2 border-blue-200">האפליקציות שלנו</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {apps.map((app, index) => (
                        <DemoAppCard 
                            key={app.id} 
                            app={app} 
                            onLaunch={handleAppLaunch} 
                            index={index} 
                            isLocked={!unlockedApps.includes(app.name)}
                        />
                    ))}
                </div>
            </div>

            <Footer />

            <AnimatePresence>
                {selectedApp && (
                    <AppViewer app={selectedApp} onBack={handleBackToDashboard} />
                )}
            </AnimatePresence>
            
            {!selectedApp && (
                 <DemoAIChatBot
                    apps={apps.filter(app => unlockedApps.includes(app.name))}
                    onAppLaunch={handleAppLaunch}
                 />
            )}
        </div>
    );
}