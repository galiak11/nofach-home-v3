
import React from 'react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Rocket, Phone, Flame } from 'lucide-react'; // Changed 'Fire' to 'Flame'
import Footer from '../components/layout/Footer';

export default function FullPackage() {
    return (
        <div className="min-h-screen bg-gray-50" dir="rtl">
            <div className="bg-white shadow-sm">
                <header className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
                    <img src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/ba20973d0_.png" alt="לוגו מרכז נופך" className="h-12"/>
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-800">רכישת חבילה מלאה</h1>
                </header>
            </div>

            <main className="py-12 sm:py-16">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="bg-gradient-to-b from-green-500 to-green-600 rounded-2xl shadow-2xl p-6 sm:p-10 text-white relative overflow-hidden">
                        <div className="absolute -top-4 -right-4 w-32 h-32 bg-white/10 rounded-full opacity-50"></div>
                        <div className="absolute -bottom-8 -left-8 w-48 h-48 bg-white/10 rounded-full opacity-50"></div>
                        
                        <div className="relative z-10 text-center">
                            <div className="inline-block bg-yellow-300 text-yellow-900 font-bold px-4 py-1.5 rounded-full text-sm mb-6 shadow-md">
                                <span className="mr-2">🚀</span>
                                גירסת בטא
                                <span className="ml-2">🚀</span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 mb-8">
                                <div className="bg-white/10 backdrop-blur-sm p-6 rounded-xl border border-white/20">
                                    <h3 className="text-2xl font-bold mb-2">תוכנית מנויים</h3>
                                    <p className="text-green-100 mb-4">למשך שנה</p>
                                    <p className="text-4xl font-extrabold mb-1">₪350</p>
                                    <p className="text-green-200">לחודש</p>
                                </div>
                                <div className="bg-white/10 backdrop-blur-sm p-6 rounded-xl border border-white/20">
                                    <h3 className="text-2xl font-bold mb-2">רכישה כללית</h3>
                                    <p className="text-green-100 mb-4">ללא הגבלת זמן</p>
                                    <p className="text-4xl font-extrabold mb-1">₪6,900</p>
                                    <p className="text-green-200">תשלום חד פעמי</p>
                                </div>
                            </div>
                            
                            <div className="mb-8">
                                <h2 className="text-2xl sm:text-3xl font-bold mb-3 flex items-center justify-center gap-2">
                                    <Flame className="text-orange-300" /> {/* Changed 'Fire' to 'Flame' */}
                                    מבצע מיוחד!
                                    <Flame className="text-orange-300" /> {/* Changed 'Fire' to 'Flame' */}
                                </h2>
                                <p className="text-lg text-green-100">לרכישת השימוש באפליקציות מרכז נופך במחיר פרי סייל</p>
                                <p className="text-lg text-green-100">ניתן לפנות אלינו עכשיו</p>
                            </div>

                            <a href="tel:054-797-0461">
                                <Button
                                    size="lg"
                                    className="bg-white text-green-600 hover:bg-green-50 shadow-lg h-14 text-xl font-bold w-full max-w-sm mx-auto"
                                >
                                    <Phone className="w-6 h-6 ml-3" />
                                    054-797-0461
                                </Button>
                            </a>
                        </div>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
