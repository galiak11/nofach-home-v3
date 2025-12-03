
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { base44 } from '@/api/base44Client';
import { RefreshCw, CheckCircle, AlertCircle, Clock, Download } from 'lucide-react';

export default function ClientStatusViewer() {
    const [clients, setClients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [lastUpdate, setLastUpdate] = useState(null);

    const loadClients = async () => {
        setLoading(true);
        try {
            const clientsList = await base44.entities.Client.list();
            setClients(clientsList);
        } catch (error) {
            console.error('Error loading clients:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadClients();
    }, []);

    const updateAllClientStatuses = async () => {
        if (!window.confirm('⚠️ האם אתה בטוח שברצונך לעדכן את סטטוס כל הלקוחות?\n\nפעולה זו תבדוק את תוקף המנויים של כל הלקוחות ותעדכן אוטומטית.')) {
            return;
        }

        setUpdating(true);
        let updatedCount = 0;
        let errorsCount = 0;

        try {
            const now = new Date();

            for (const client of clients) {
                try {
                    let needsUpdate = false;
                    const updates = {};

                    // בדיקת מנוי זמני שפג תוקף
                    if (client.subscription_type === 'temp_lifetime' && client.subscription_end_date) {
                        const endDate = new Date(client.subscription_end_date);
                        if (now > endDate) {
                            updates.subscription_type = 'ללא';
                            updates.status = 'inactive';
                            updates.subscription_end_date = null;
                            needsUpdate = true;
                        }
                    }

                    // בדיקת מנוי לייפטיים זמני שפג תוקף
                    if (client.subscription_type === 'lifetime' && client.original_subscription_type && client.subscription_end_date) {
                        const endDate = new Date(client.subscription_end_date);
                        if (now > endDate) {
                            updates.subscription_type = client.original_subscription_type;
                            updates.original_subscription_type = null;
                            updates.subscription_end_date = null;
                            
                            if (client.original_subscription_type === 'purchased_courses') {
                                updates.status = 'active';
                            } else {
                                updates.status = 'inactive';
                            }
                            needsUpdate = true;
                        }
                    }

                    // בדיקת מנוי subscriber רגיל שפג תוקף
                    if (client.subscription_type === 'subscriber' && client.subscription_end_date) {
                        const endDate = new Date(client.subscription_end_date);
                        if (now > endDate) {
                            if (client.lifetime_courses && client.lifetime_courses.length > 0) {
                                updates.subscription_type = 'purchased_courses';
                                updates.status = 'active';
                            } else {
                                updates.subscription_type = 'ללא';
                                updates.status = 'inactive';
                            }
                            updates.subscription_end_date = null;
                            needsUpdate = true;
                        }
                    }

                    // בדיקת מנוי שנתי שפג תוקף
                    if (client.subscription_type === 'annual_350' && client.subscription_start_date) {
                        const startDate = new Date(client.subscription_start_date);
                        const monthsPassed = (now.getFullYear() - startDate.getFullYear()) * 12 + 
                                           (now.getMonth() - startDate.getMonth());
                        
                        if (monthsPassed >= 12) {
                            if (client.lifetime_courses && client.lifetime_courses.length > 0) {
                                updates.subscription_type = 'purchased_courses';
                                updates.status = 'active';
                            } else {
                                updates.subscription_type = 'ללא';
                                updates.status = 'inactive';
                            }
                            updates.subscription_start_date = null;
                            needsUpdate = true;
                        }
                    }

                    if (needsUpdate) {
                        await base44.entities.Client.update(client.id, updates);
                        updatedCount++;
                    }
                } catch (error) {
                    console.error(`Error updating client ${client.id}:`, error);
                    errorsCount++;
                }
            }

            setLastUpdate(new Date());
            alert(`✅ עדכון הושלם!\n\n📊 ${updatedCount} לקוחות עודכנו\n❌ ${errorsCount} שגיאות`);
            await loadClients();
        } catch (error) {
            console.error('Error updating clients:', error);
            alert('❌ שגיאה בעדכון הלקוחות');
        } finally {
            setUpdating(false);
        }
    };

    // Helper options for CSV export
    const statusOptions = [
        { value: 'active', label: 'פעיל' },
        { value: 'inactive', label: 'לא פעיל' },
        { value: 'pending', label: 'ממתין' },
        { value: 'unauthorized', label: 'לא מורשה' },
    ];

    const subscriptionOptions = [
        { value: 'lifetime', label: 'Lifetime' },
        { value: 'subscriber', label: 'מנוי פעיל' }, // 'subscriber' is treated as active subscription
        { value: 'annual_350', label: 'שנתי 350' },
        { value: 'purchased_courses', label: 'קורסים קבועים' },
        { value: 'ללא', label: 'ללא' }, // The actual string 'ללא' is used as a type
        { value: 'temp_lifetime', label: 'ניסיון 48ש\'' },
    ];

    const downloadStatusReport = () => {
        try {
            // יצירת CSV עם כל הנתונים
            const headers = ['שם מלא', 'שם משתמש', 'מייל', 'טלפון', 'סטטוס', 'סוג מנוי', 'תאריך התחלה', 'תאריך סיום', 'תשלום חודשי'];
            const rows = clients.map(client => [
                `"${client.full_name || ''}"`, // Wrap in quotes to handle commas within names
                `"${client.username || ''}"`,
                `"${client.email || ''}"`,
                `"${client.phone || ''}"`,
                `"${statusOptions.find(o => o.value === client.status)?.label || client.status || ''}"`,
                `"${subscriptionOptions.find(o => o.value === client.subscription_type)?.label || client.subscription_type || ''}"`,
                `"${client.subscription_start_date ? new Date(client.subscription_start_date).toLocaleDateString('he-IL') : ''}"`,
                `"${client.subscription_end_date ? new Date(client.subscription_end_date).toLocaleDateString('he-IL') : ''}"`,
                `"${client.monthly_fee ? `₪${client.monthly_fee}` : '₪0'}"`
            ]);

            // הוספת BOM עבור Excel בעברית
            const BOM = '\uFEFF';
            const csvContent = BOM + [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
            
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            
            link.setAttribute('href', url);
            link.setAttribute('download', `סטטוס_לקוחות_${new Date().toISOString().split('T')[0]}.csv`);
            link.style.visibility = 'hidden';
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            alert(`✅ הקובץ הורד בהצלחה!\n\n📊 ${clients.length} לקוחות ייצאו לקובץ CSV`);
        } catch (error) {
            console.error('Error downloading report:', error);
            alert('❌ שגיאה בהורדת הדוח');
        }
    };

    const statusCounts = {
        active: clients.filter(c => c.status === 'active').length,
        inactive: clients.filter(c => c.status === 'inactive').length,
        pending: clients.filter(c => c.status === 'pending').length,
        unauthorized: clients.filter(c => c.status === 'unauthorized').length
    };

    const subscriptionCounts = {
        lifetime: clients.filter(c => c.subscription_type === 'lifetime').length,
        subscriber: clients.filter(c => c.subscription_type === 'subscriber').length,
        annual_350: clients.filter(c => c.subscription_type === 'annual_350').length,
        purchased_courses: clients.filter(c => c.subscription_type === 'purchased_courses').length,
        none: clients.filter(c => c.subscription_type === 'ללא').length,
        temp_lifetime: clients.filter(c => c.subscription_type === 'temp_lifetime').length
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                        <CheckCircle className="w-6 h-6 text-blue-600" />
                        סטטוס לקוחות במערכת
                    </CardTitle>
                    <div className="flex gap-2">
                        <Button
                            onClick={downloadStatusReport}
                            variant="outline"
                            size="sm"
                            className="bg-green-50 hover:bg-green-100 text-green-700 border-green-300"
                        >
                            <Download className="w-4 h-4 mr-2" />
                            הורד דוח מלא
                        </Button>
                        <Button
                            onClick={loadClients}
                            disabled={loading}
                            variant="outline"
                            size="sm"
                        >
                            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                            רענן
                        </Button>
                        <Button
                            onClick={updateAllClientStatuses}
                            disabled={updating || loading}
                            className="bg-blue-600 hover:bg-blue-700"
                            size="sm"
                        >
                            {updating ? (
                                <>
                                    <Clock className="w-4 h-4 mr-2 animate-spin" />
                                    מעדכן...
                                </>
                            ) : (
                                <>
                                    <RefreshCw className="w-4 h-4 mr-2" />
                                    עדכן סטטוס כל הלקוחות
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                {lastUpdate && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
                        <p className="text-sm text-green-800">
                            ✅ עדכון אחרון: {lastUpdate.toLocaleString('he-IL')}
                        </p>
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <h3 className="font-semibold mb-3">סטטוס לקוחות</h3>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between p-2 bg-green-50 rounded">
                                <span className="flex items-center gap-2">
                                    <Badge className="bg-green-100 text-green-800">פעיל</Badge>
                                </span>
                                <span className="font-bold">{statusCounts.active}</span>
                            </div>
                            <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                                <span className="flex items-center gap-2">
                                    <Badge className="bg-gray-100 text-gray-800">לא פעיל</Badge>
                                </span>
                                <span className="font-bold">{statusCounts.inactive}</span>
                            </div>
                            <div className="flex items-center justify-between p-2 bg-yellow-50 rounded">
                                <span className="flex items-center gap-2">
                                    <Badge className="bg-yellow-100 text-yellow-800">ממתין</Badge>
                                </span>
                                <span className="font-bold">{statusCounts.pending}</span>
                            </div>
                            <div className="flex items-center justify-between p-2 bg-red-50 rounded">
                                <span className="flex items-center gap-2">
                                    <Badge className="bg-red-100 text-red-800">לא מורשה</Badge>
                                </span>
                                <span className="font-bold">{statusCounts.unauthorized}</span>
                            </div>
                        </div>
                    </div>

                    <div>
                        <h3 className="font-semibold mb-3">סוגי מנויים</h3>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between p-2 bg-purple-50 rounded">
                                <span className="flex items-center gap-2">
                                    <Badge className="bg-purple-100 text-purple-800">Lifetime</Badge>
                                </span>
                                <span className="font-bold">{subscriptionCounts.lifetime}</span>
                            </div>
                            <div className="flex items-center justify-between p-2 bg-blue-50 rounded">
                                <span className="flex items-center gap-2">
                                    <Badge className="bg-blue-100 text-blue-800">מנוי פעיל</Badge>
                                </span>
                                <span className="font-bold">{subscriptionCounts.subscriber}</span>
                            </div>
                            <div className="flex items-center justify-between p-2 bg-indigo-50 rounded">
                                <span className="flex items-center gap-2">
                                    <Badge className="bg-indigo-100 text-indigo-800">שנתי 350</Badge>
                                </span>
                                <span className="font-bold">{subscriptionCounts.annual_350}</span>
                            </div>
                            <div className="flex items-center justify-between p-2 bg-green-50 rounded">
                                <span className="flex items-center gap-2">
                                    <Badge className="bg-green-100 text-green-800">קורסים קבועים</Badge>
                                </span>
                                <span className="font-bold">{subscriptionCounts.purchased_courses}</span>
                            </div>
                            <div className="flex items-center justify-between p-2 bg-orange-50 rounded">
                                <span className="flex items-center gap-2">
                                    <Badge className="bg-orange-100 text-orange-800">ניסיון 48ש'</Badge>
                                </span>
                                <span className="font-bold">{subscriptionCounts.temp_lifetime}</span>
                            </div>
                            <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                                <span className="flex items-center gap-2">
                                    <Badge className="bg-gray-100 text-gray-800">ללא</Badge>
                                </span>
                                <span className="font-bold">{subscriptionCounts.none}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <h4 className="font-semibold text-blue-900 mb-2">💡 מה עושה כפתור "עדכן סטטוס כל הלקוחות"?</h4>
                    <ul className="text-sm text-blue-800 space-y-1">
                        <li>✓ בודק מנויים זמניים (48 שעות) שפג תוקפם</li>
                        <li>✓ בודק מנויי Lifetime זמניים שפג תוקפם</li>
                        <li>✓ בודק מנויים חודשיים/שנתיים שפג תוקפם</li>
                        <li>✓ מעדכן סטטוס ל-"לא פעיל" או "קורסים קבועים" בהתאם</li>
                        <li>✓ מציג סיכום מפורט של השינויים</li>
                    </ul>
                </div>
            </CardContent>
        </Card>
    );
}
