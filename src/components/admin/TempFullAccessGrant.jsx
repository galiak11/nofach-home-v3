import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Shield, AlertTriangle, CheckCircle, Loader2 } from 'lucide-react';

export default function TempFullAccessGrant({ setMessage, setErrorMessage }) {
    const [isProcessing, setIsProcessing] = useState(false);
    const [processedCount, setProcessedCount] = useState(0);

    const grantFullAccessToAll = async () => {
        if (!window.confirm('⚠️ האם אתה בטוח? פעולה זו תעניק לכל המנויים הפעילים הרשאה מלאה זמנית לכל האפליקציות')) {
            return;
        }

        try {
            setIsProcessing(true);
            setProcessedCount(0);

            // שלב 1: טעינת אפליקציות פעילות
            const apps = await base44.entities.AppInfo.filter({ is_active: true });
            const allAppNames = apps.map(app => app.name);
            
            // שלב 2: טעינת לקוחות פעילים
            const clients = await base44.entities.Client.filter({ status: 'active' });
            
            let updated = 0;

            // שלב 3: עדכון כל לקוח
            for (const client of clients) {
                try {
                    await base44.entities.Client.update(client.id, {
                        allowed_apps: allAppNames
                    });
                    updated++;
                    setProcessedCount(updated);
                } catch (err) {
                    console.error(`Failed to update client ${client.id}:`, err);
                }
            }

            setMessage(`✅ הפעולה הושלמה בהצלחה!\n\n${updated} לקוחות פעילים קיבלו הרשאה מלאה ל-${allAppNames.length} אפליקציות`);

        } catch (error) {
            console.error('Error granting access:', error);
            setErrorMessage(`❌ שגיאה: ${error.message}`);
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <Card className="border-2 border-orange-300 bg-orange-50">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-orange-900">
                    <Shield className="w-6 h-6" />
                    מתן הרשאות מלאות זמניות
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <Alert className="bg-yellow-50 border-yellow-300">
                    <AlertTriangle className="w-5 h-5 text-yellow-700" />
                    <AlertDescription className="text-yellow-900">
                        <strong>⚠️ פעולה חד-פעמית!</strong>
                        <br />
                        כפתור זה יעניק לכל המנויים הפעילים גישה מלאה לכל האפליקציות הפעילות במערכת.
                        <br />
                        <strong>הפעולה תדרוס את ההרשאות הקיימות!</strong>
                    </AlertDescription>
                </Alert>

                {isProcessing && (
                    <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg">
                        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                        <div>
                            <p className="font-medium text-blue-900">מעדכן לקוחות...</p>
                            <p className="text-sm text-blue-700">עודכנו {processedCount} לקוחות</p>
                        </div>
                    </div>
                )}

                <Button
                    onClick={grantFullAccessToAll}
                    disabled={isProcessing}
                    className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold"
                >
                    {isProcessing ? (
                        <>
                            <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                            מעבד...
                        </>
                    ) : (
                        <>
                            <Shield className="w-5 h-5 ml-2" />
                            העניקו הרשאות מלאות לכל המנויים הפעילים
                        </>
                    )}
                </Button>
            </CardContent>
        </Card>
    );
}