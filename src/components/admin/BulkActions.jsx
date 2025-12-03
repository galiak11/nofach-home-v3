import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, Users, AlertTriangle, Undo } from 'lucide-react';
import { Client } from '@/api/entities';
import { base44 } from '@/api/base44Client';

export default function BulkActions({ onSuccess, onError }) {
    const [isProcessing, setIsProcessing] = useState(false);
    const [progress, setProgress] = useState({ current: 0, total: 0, message: '' });
    const [showConfirm, setShowConfirm] = useState(null); // 'approve_all' | 'extend_all'
    const [lastSnapshot, setLastSnapshot] = useState(null);
    const [showUndoTimer, setShowUndoTimer] = useState(false);

    // 1️⃣ אשר את כל הממתינים
    const approveAllPending = async () => {
        setShowConfirm(null);
        setIsProcessing(true);
        setProgress({ current: 0, total: 100, message: 'טוען לקוחות ממתינים...' });

        try {
            // שלב 1: טעינת כל הממתינים
            const allClients = await Client.list();
            const pendingClients = allClients.filter(c => c.status === 'pending');

            if (pendingClients.length === 0) {
                onSuccess('✅ אין לקוחות ממתינים לאישור');
                setIsProcessing(false);
                return;
            }

            setProgress({ current: 10, total: 100, message: `נמצאו ${pendingClients.length} לקוחות ממתינים` });

            // שלב 2: יצירת Snapshot
            const snapshot = await base44.entities.SubscriptionSnapshot.create({
                scope: 'approve_all',
                action_type: 'approve_pending',
                data: JSON.stringify(pendingClients.map(c => ({
                    id: c.id,
                    status: c.status,
                    username: c.username,
                    full_name: c.full_name
                }))),
                affected_count: pendingClients.length,
                expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 יום
                created_by_admin: 'Admin',
                notes: `אישור כל הממתינים - ${new Date().toLocaleString('he-IL')}`
            });

            setProgress({ current: 30, total: 100, message: 'מאשר לקוחות...' });

            // שלב 3: אישור כל הלקוחות
            let approved = 0;
            for (let i = 0; i < pendingClients.length; i++) {
                const client = pendingClients[i];
                try {
                    await Client.update(client.id, {
                        status: 'active'
                    });
                    approved++;
                    
                    const progressPct = 30 + Math.floor((i / pendingClients.length) * 60);
                    setProgress({ 
                        current: progressPct, 
                        total: 100, 
                        message: `אושר: ${client.full_name} (${i + 1}/${pendingClients.length})` 
                    });

                    await new Promise(r => setTimeout(r, 200)); // Rate limiting
                } catch (error) {
                    console.error('Error approving:', client.username, error);
                }
            }

            setProgress({ current: 100, total: 100, message: 'הושלם!' });
            setLastSnapshot(snapshot);
            setShowUndoTimer(true);
            
            setTimeout(() => {
                setIsProcessing(false);
                onSuccess(`✅ אושרו ${approved} מתוך ${pendingClients.length} לקוחות`);
            }, 1000);

        } catch (error) {
            console.error('Error in bulk approve:', error);
            onError('שגיאה באישור לקוחות: ' + error.message);
            setIsProcessing(false);
        }
    };

    // 2️⃣ הארך מנוי לכולם +5 חודשים
    const extendAllSubscriptions = async () => {
        setShowConfirm(null);
        setIsProcessing(true);
        setProgress({ current: 0, total: 100, message: 'טוען לקוחות פעילים...' });

        try {
            // שלב 1: טעינת לקוחות פעילים (לא lifetime)
            const allClients = await Client.list();
            const eligibleClients = allClients.filter(c => 
                c.status === 'active' && 
                c.subscription_type !== 'lifetime' &&
                c.subscription_type !== 'none'
            );

            const lifetimeSkipped = allClients.filter(c => 
                c.status === 'active' && c.subscription_type === 'lifetime'
            ).length;

            if (eligibleClients.length === 0) {
                onSuccess('✅ אין מנויים זכאים להארכה (כולם Lifetime או ללא מנוי)');
                setIsProcessing(false);
                return;
            }

            setProgress({ 
                current: 10, 
                total: 100, 
                message: `נמצאו ${eligibleClients.length} מנויים זכאים (דולגים ${lifetimeSkipped} Lifetime)` 
            });

            // שלב 2: יצירת Snapshot לפני השינוי
            const snapshot = await base44.entities.SubscriptionSnapshot.create({
                scope: 'bulk',
                action_type: 'extend_subscription',
                data: JSON.stringify(eligibleClients.map(c => ({
                    id: c.id,
                    username: c.username,
                    full_name: c.full_name,
                    subscription_type: c.subscription_type,
                    subscription_end_date: c.subscription_end_date,
                    allowed_apps: c.allowed_apps
                }))),
                affected_count: eligibleClients.length,
                expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                created_by_admin: 'Admin',
                notes: `הארכת מנוי גורפת +5 חודשים - ${new Date().toLocaleString('he-IL')}`
            });

            setProgress({ current: 30, total: 100, message: 'מאריך מנויים...' });

            // שלב 3: הארכת כל המנויים
            let extended = 0;
            for (let i = 0; i < eligibleClients.length; i++) {
                const client = eligibleClients[i];
                try {
                    const currentEndDate = client.subscription_end_date ? 
                        new Date(client.subscription_end_date) : new Date();
                    
                    const newEndDate = new Date(currentEndDate);
                    newEndDate.setMonth(newEndDate.getMonth() + 5);

                    await Client.update(client.id, {
                        subscription_end_date: newEndDate.toISOString().split('T')[0]
                    });
                    
                    extended++;
                    
                    const progressPct = 30 + Math.floor((i / eligibleClients.length) * 60);
                    setProgress({ 
                        current: progressPct, 
                        total: 100, 
                        message: `הוארך: ${client.full_name} (${i + 1}/${eligibleClients.length})` 
                    });

                    await new Promise(r => setTimeout(r, 300)); // Rate limiting
                } catch (error) {
                    console.error('Error extending:', client.username, error);
                }
            }

            setProgress({ current: 100, total: 100, message: 'הושלם!' });
            setLastSnapshot(snapshot);
            setShowUndoTimer(true);
            
            setTimeout(() => {
                setIsProcessing(false);
                onSuccess(
                    `✅ הוארכו ${extended} מנויים ב-5 חודשים\n` +
                    `⏭️ דולגו ${lifetimeSkipped} מנויי Lifetime`
                );
            }, 1000);

        } catch (error) {
            console.error('Error in bulk extend:', error);
            onError('שגיאה בהארכת מנויים: ' + error.message);
            setIsProcessing(false);
        }
    };

    // 3️⃣ ביטול פעולה (Undo)
    const undoLastAction = async () => {
        if (!lastSnapshot) return;

        if (!confirm(
            `האם לבטל את הפעולה האחרונה?\n\n` +
            `🔄 סוג פעולה: ${lastSnapshot.action_type === 'approve_pending' ? 'אישור לקוחות' : 'הארכת מנויים'}\n` +
            `👥 ${lastSnapshot.affected_count} לקוחות\n\n` +
            `זה ישחזר את המצב המדויק לפני הפעולה.`
        )) {
            return;
        }

        setIsProcessing(true);
        setProgress({ current: 0, total: 100, message: 'משחזר מצב קודם...' });

        try {
            const clientsData = JSON.parse(lastSnapshot.data);
            
            for (let i = 0; i < clientsData.length; i++) {
                const clientData = clientsData[i];
                try {
                    await Client.update(clientData.id, {
                        status: clientData.status,
                        subscription_end_date: clientData.subscription_end_date,
                        allowed_apps: clientData.allowed_apps
                    });

                    const progressPct = Math.floor((i / clientsData.length) * 90);
                    setProgress({ 
                        current: progressPct, 
                        total: 100, 
                        message: `משחזר: ${clientData.full_name} (${i + 1}/${clientsData.length})` 
                    });

                    await new Promise(r => setTimeout(r, 200));
                } catch (error) {
                    console.error('Error restoring:', clientData.username, error);
                }
            }

            // סמן כנוצל
            await base44.entities.SubscriptionSnapshot.update(lastSnapshot.id, {
                is_consumed: true
            });

            setProgress({ current: 100, total: 100, message: 'שוחזר בהצלחה!' });
            
            setTimeout(() => {
                setIsProcessing(false);
                setShowUndoTimer(false);
                setLastSnapshot(null);
                onSuccess(`✅ הפעולה בוטלה - ${clientsData.length} לקוחות שוחזרו`);
            }, 1000);

        } catch (error) {
            console.error('Error in undo:', error);
            onError('שגיאה בביטול הפעולה: ' + error.message);
            setIsProcessing(false);
        }
    };

    return (
        <>
            <Card className="border-2 border-blue-200">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Users className="w-5 h-5 text-blue-600" />
                        פעולות גורפות
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* כפתור אישור כולם */}
                    <Button
                        onClick={() => setShowConfirm('approve_all')}
                        disabled={isProcessing}
                        className="w-full bg-green-600 hover:bg-green-700 h-14 text-lg"
                    >
                        <CheckCircle className="w-5 h-5 mr-2" />
                        אשר את כל הלקוחות הממתינים
                    </Button>

                    {/* כפתור הארכה כוללת */}
                    <Button
                        onClick={() => setShowConfirm('extend_all')}
                        disabled={isProcessing}
                        className="w-full bg-blue-600 hover:bg-blue-700 h-14 text-lg"
                    >
                        <Clock className="w-5 h-5 mr-2" />
                        הארך מנוי לכולם +5 חודשים
                    </Button>
                    <p className="text-sm text-gray-600 text-center">
                        ⚠️ לא חל על מנויי Lifetime
                    </p>

                    {/* כפתור ביטול */}
                    {showUndoTimer && lastSnapshot && (
                        <Alert className="bg-yellow-50 border-yellow-400">
                            <AlertTriangle className="w-4 h-4 text-yellow-600" />
                            <AlertDescription className="flex items-center justify-between">
                                <span className="text-yellow-900">
                                    הפעולה הושלמה. ניתן לבטל במשך 5 דקות
                                </span>
                                <Button
                                    onClick={undoLastAction}
                                    variant="outline"
                                    size="sm"
                                    className="bg-white border-yellow-600 text-yellow-900 hover:bg-yellow-50"
                                    disabled={isProcessing}
                                >
                                    <Undo className="w-4 h-4 mr-2" />
                                    בטל פעולה
                                </Button>
                            </AlertDescription>
                        </Alert>
                    )}

                    {/* Progress */}
                    {isProcessing && (
                        <div className="space-y-2">
                            <Progress value={progress.current} max={progress.total} />
                            <p className="text-sm text-gray-600 text-center">{progress.message}</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* מודאל אישור - אישור כולם */}
            <Dialog open={showConfirm === 'approve_all'} onOpenChange={() => setShowConfirm(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="text-2xl">⚠️ אישור כל הלקוחות הממתינים</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <p className="text-lg">פעולה זו תאשר את <strong>כל</strong> הלקוחות בסטטוס "ממתין".</p>
                        <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
                            <p className="font-bold mb-2">מה יקרה:</p>
                            <ul className="list-disc list-inside space-y-1">
                                <li>כל הלקוחות הממתינים יועברו לסטטוס "פעיל"</li>
                                <li>יווצר גיבוי אוטומטי לפני הפעולה</li>
                                <li>תהיה אפשרות לבטל תוך 5 דקות</li>
                            </ul>
                        </div>
                    </div>
                    <DialogFooter className="gap-2">
                        <Button onClick={() => setShowConfirm(null)} variant="outline">
                            ביטול
                        </Button>
                        <Button onClick={approveAllPending} className="bg-green-600 hover:bg-green-700">
                            אשר את כולם
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* מודאל אישור - הארכה כוללת */}
            <Dialog open={showConfirm === 'extend_all'} onOpenChange={() => setShowConfirm(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="text-2xl">⚠️ הארכת מנוי גורפת</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <p className="text-lg">פעולה זו תאריך את תוקף <strong>כל</strong> המנויים הפעילים ב-5 חודשים.</p>
                        <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
                            <p className="font-bold mb-2">מה יקרה:</p>
                            <ul className="list-disc list-inside space-y-1">
                                <li>מנויים רגילים: +5 חודשים מתאריך הסיום</li>
                                <li>מנויי Lifetime: <Badge variant="outline">לא מושפעים</Badge></li>
                                <li>גיבוי אוטומטי לפני הפעולה</li>
                                <li>אפשרות ביטול תוך 5 דקות</li>
                            </ul>
                        </div>
                    </div>
                    <DialogFooter className="gap-2">
                        <Button onClick={() => setShowConfirm(null)} variant="outline">
                            ביטול
                        </Button>
                        <Button onClick={extendAllSubscriptions} className="bg-blue-600 hover:bg-blue-700">
                            הארך לכולם
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}