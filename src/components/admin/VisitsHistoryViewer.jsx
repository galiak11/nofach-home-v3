import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Calendar, BarChart3 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function VisitsHistoryViewer() {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({ total: 0, today: 0, avg: 0 });

    useEffect(() => {
        loadHistory();
    }, []);

    const loadHistory = async () => {
        try {
            setLoading(true);
            
            // טעינת היסטוריה של 30 הימים האחרונים
            const counters = await base44.entities.DailyCounter.list();
            
            // מיון לפי תאריך (מהחדש לישן)
            const sorted = counters.sort((a, b) => 
                new Date(b.counter_date) - new Date(a.counter_date)
            ).slice(0, 30);

            setHistory(sorted);

            // חישוב סטטיסטיקות
            const totalVisits = sorted.reduce((sum, day) => sum + (day.count || 0), 0);
            const avgVisits = sorted.length > 0 ? Math.round(totalVisits / sorted.length) : 0;
            
            const today = new Date().toISOString().split('T')[0];
            const todayData = sorted.find(d => d.counter_date === today);
            
            setStats({
                total: totalVisits,
                today: todayData?.count || 0,
                avg: avgVisits
            });

        } catch (error) {
            console.error('Error loading visits history:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateStr) => {
        const date = new Date(dateStr + 'T00:00:00');
        return date.toLocaleDateString('he-IL', { 
            day: '2-digit', 
            month: '2-digit', 
            year: '2-digit' 
        });
    };

    const getDayName = (dateStr) => {
        const date = new Date(dateStr + 'T00:00:00');
        return date.toLocaleDateString('he-IL', { weekday: 'short' });
    };

    const maxCount = Math.max(...history.map(h => h.count || 0), 1);

    return (
        <Card className="shadow-lg">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-6 h-6 text-indigo-600" />
                    היסטוריית כניסות - 30 ימים אחרונים
                </CardTitle>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="text-center py-8 text-gray-500">טוען נתונים...</div>
                ) : (
                    <>
                        {/* סיכום */}
                        <div className="grid grid-cols-3 gap-4 mb-6">
                            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 text-center">
                                <div className="text-2xl font-bold text-blue-700">{stats.total.toLocaleString('he-IL')}</div>
                                <div className="text-sm text-blue-600">סה״כ 30 ימים</div>
                            </div>
                            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 text-center">
                                <div className="text-2xl font-bold text-green-700">{stats.today.toLocaleString('he-IL')}</div>
                                <div className="text-sm text-green-600">היום</div>
                            </div>
                            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 text-center">
                                <div className="text-2xl font-bold text-purple-700">{stats.avg.toLocaleString('he-IL')}</div>
                                <div className="text-sm text-purple-600">ממוצע יומי</div>
                            </div>
                        </div>

                        {/* גרף עמודות */}
                        <div className="space-y-2 max-h-96 overflow-y-auto">
                            {history.map((day, index) => (
                                <motion.div
                                    key={day.counter_date}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: index * 0.02 }}
                                    className="flex items-center gap-3"
                                >
                                    <div className="w-24 text-sm text-gray-600 flex items-center gap-2">
                                        <Calendar className="w-3 h-3" />
                                        <span>{formatDate(day.counter_date)}</span>
                                    </div>
                                    <div className="w-12 text-xs text-gray-500">{getDayName(day.counter_date)}</div>
                                    <div className="flex-1 bg-gray-100 rounded-full h-8 relative overflow-hidden">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${(day.count / maxCount) * 100}%` }}
                                            transition={{ duration: 0.5, delay: index * 0.02 }}
                                            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full flex items-center justify-end px-3"
                                        >
                                            <span className="text-white text-sm font-bold">{day.count.toLocaleString('he-IL')}</span>
                                        </motion.div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>

                        {history.length === 0 && (
                            <div className="text-center py-8 text-gray-500">
                                אין נתונים להצגה
                            </div>
                        )}
                    </>
                )}
            </CardContent>
        </Card>
    );
}