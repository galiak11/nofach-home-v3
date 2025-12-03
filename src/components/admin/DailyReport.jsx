import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, TrendingUp, UserCheck, Phone } from 'lucide-react';
import { Client } from '@/api/entities';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import { Button } from '@/components/ui/button';

export default function DailyReport() {
    const [clientsForRenewal, setClientsForRenewal] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchClientsForRenewal = async () => {
            setLoading(true);
            try {
                const allClients = await Client.list();
                const now = new Date();

                const renewalCandidates = allClients.filter(client => {
                    if (client.subscription_type !== 'subscriber' || !client.subscription_end_date) {
                        return false;
                    }
                    const endDate = new Date(client.subscription_end_date);
                    const thirtyDaysFromNow = new Date();
                    thirtyDaysFromNow.setDate(now.getDate() + 30);
                    
                    // Include clients whose subscription has expired or will expire in the next 30 days
                    return endDate < thirtyDaysFromNow;
                });

                // Sort by end date, soonest first
                renewalCandidates.sort((a, b) => new Date(a.subscription_end_date) - new Date(b.subscription_end_date));
                
                setClientsForRenewal(renewalCandidates);
            } catch (error) {
                console.error("Failed to fetch clients for report:", error);
            }
            setLoading(false);
        };

        fetchClientsForRenewal();
    }, []);

    return (
        <div className="space-y-6">
            <h3 className="text-lg font-semibold flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                דוחות מערכת
            </h3>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <UserCheck className="w-6 h-6 text-green-600" />
                        מנויים לחידוש
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <p>טוען נתונים...</p>
                    ) : clientsForRenewal.length > 0 ? (
                        <div className="space-y-4">
                            {clientsForRenewal.map(client => {
                                const endDate = new Date(client.subscription_end_date);
                                const isExpired = new Date() > endDate;
                                return (
                                    <div key={client.id} className={`p-4 rounded-lg border ${isExpired ? 'bg-red-50 border-red-200' : 'bg-yellow-50 border-yellow-200'}`}>
                                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                            <div className="flex-1">
                                                <p className="font-bold text-gray-800">{client.full_name}</p>
                                                <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                                                    <Phone className="w-3 h-3"/>
                                                    <span>{client.phone || 'לא הוזן טלפון'}</span>
                                                </div>
                                            </div>
                                            <div className="text-right flex-shrink-0 mt-2 sm:mt-0">
                                                <p className={`font-bold text-sm ${isExpired ? 'text-red-700' : 'text-amber-700'}`}>
                                                    {isExpired ? 'המנוי הסתיים' : 'מסתיים בקרוב'}
                                                </p>
                                                <p className="text-xs text-gray-500">
                                                    בתאריך: {format(endDate, 'd בMMMM yyyy', { locale: he })}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="text-gray-500 py-4 text-center">אין מנויים שמסתיימים בקרוב או שפג תוקפם.</p>
                    )}
                </CardContent>
            </Card>

            <Card className="bg-gray-50">
                 <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg text-gray-500">
                        <AlertTriangle className="w-6 h-6 text-gray-400" />
                        דוחות נוספים (בבניה)
                    </CardTitle>
                </CardHeader>
                 <CardContent>
                     <p className="text-gray-500">דוחות נוספים על פעילות משתמשים, אפליקציות פופולריות ועוד יהיו זמינים כאן בעתיד.</p>
                </CardContent>
            </Card>
        </div>
    );
}