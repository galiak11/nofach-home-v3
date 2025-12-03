import React from 'react';
import { motion } from 'framer-motion';
import { Lightbulb, Target, Star, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function WelcomePage() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6" dir="rtl">
            <div className="max-w-6xl mx-auto">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-12"
                >
                    <div className="w-24 h-24 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full mx-auto mb-6 flex items-center justify-center shadow-2xl">
                        <Lightbulb className="w-12 h-12 text-white" />
                    </div>
                    <h1 className="text-4xl font-bold text-gray-900 mb-4">
                        מן הכח אל הפועל
                    </h1>
                    <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                        כלים רוחניים למימוש והגשמת המטרות והחלומות שלך
                    </p>
                </motion.div>

                <div className="grid md:grid-cols-3 gap-8 mb-12">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                    >
                        <Card className="h-full hover:shadow-xl transition-all duration-300 border-0 shadow-lg bg-white/80 backdrop-blur-sm">
                            <CardHeader>
                                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center mb-4">
                                    <Target className="w-8 h-8 text-white" />
                                </div>
                                <CardTitle className="text-xl">הגדרת מטרות</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-gray-600 mb-4">
                                    הגדר ובהר את המטרות והחלומות שלך בצורה ברורה ומעשית
                                </p>
                                <Button className="w-full bg-blue-600 hover:bg-blue-700">
                                    התחל עכשיו
                                </Button>
                            </CardContent>
                        </Card>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                    >
                        <Card className="h-full hover:shadow-xl transition-all duration-300 border-0 shadow-lg bg-white/80 backdrop-blur-sm">
                            <CardHeader>
                                <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center mb-4">
                                    <Star className="w-8 h-8 text-white" />
                                </div>
                                <CardTitle className="text-xl">הדמיה מונחית</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-gray-600 mb-4">
                                    תרגולי הדמיה מונחית להגשמת החלומות והמטרות שלך
                                </p>
                                <Button className="w-full bg-purple-600 hover:bg-purple-700">
                                    התחל הדמיה
                                </Button>
                            </CardContent>
                        </Card>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                    >
                        <Card className="h-full hover:shadow-xl transition-all duration-300 border-0 shadow-lg bg-white/80 backdrop-blur-sm">
                            <CardHeader>
                                <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex items-center justify-center mb-4">
                                    <ArrowRight className="w-8 h-8 text-white" />
                                </div>
                                <CardTitle className="text-xl">תוכנית פעולה</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-gray-600 mb-4">
                                    צור תוכנית פעולה מפורטת להגשמת המטרות שלך
                                </p>
                                <Button className="w-full bg-green-600 hover:bg-green-700">
                                    צור תוכנית
                                </Button>
                            </CardContent>
                        </Card>
                    </motion.div>
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="text-center"
                >
                    <Card className="bg-gradient-to-r from-yellow-50 to-orange-50 border-0 shadow-lg">
                        <CardContent className="p-8">
                            <h3 className="text-2xl font-bold text-gray-900 mb-4">
                                ציטוט השראה
                            </h3>
                            <blockquote className="text-lg text-gray-700 italic">
                                "הדרך הטובה ביותר לחזות את העתיד היא ליצור אותו"
                            </blockquote>
                            <p className="text-gray-600 mt-2">- פיטר דרקר</p>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>
        </div>
    );
}