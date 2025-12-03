import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, AlertTriangle, Eraser, Users, Grid3X3, Trash2 } from 'lucide-react';
import { Client } from '@/api/entities';
import { AppInfo } from '@/api/entities';

export default function DuplicateCleaner({ setMessage, setErrorMessage, clearMessages }) {
    const [loading, setLoading] = useState(false);

    // פונקציית ניקוי כפילויות לקוחות חזקה ומיידית
    const emergencyCleanClientDuplicates = async () => {
        try {
            setLoading(true);
            clearMessages();
            
            console.log('🚨 מתחיל ניקוי חירום של כפילויות לקוחות...');
            const allClients = await Client.list();
            console.log(`📊 נטענו ${allClients.length} לקוחות לבדיקה`);
            
            const duplicatesToDelete = [];
            const seenClients = new Map();

            // עבור על כל לקוח ומצא כפילויות
            for (let i = 0; i < allClients.length; i++) {
                const client = allClients[i];
                
                // יצירת מפתח יחיד לכל לקוח (שם משתמש + מייל + שם מלא)
                const uniqueKey = `${client.username?.toLowerCase().trim()}_${client.email?.toLowerCase().trim()}_${client.full_name?.trim()}`;
                
                if (seenClients.has(uniqueKey)) {
                    // זהו כפל! נוסיף למחיקה
                    duplicatesToDelete.push({
                        id: client.id,
                        name: client.full_name,
                        username: client.username,
                        email: client.email,
                        reason: `כפילות של ${seenClients.get(uniqueKey).name}`
                    });
                    console.log(`🔍 זוהה כפל: ${client.full_name} (@${client.username})`);
                } else {
                    // זהו הראשון מסוגו - נשמור אותו
                    seenClients.set(uniqueKey, {
                        id: client.id,
                        name: client.full_name,
                        username: client.username
                    });
                }
            }

            console.log(`🎯 זוהו ${duplicatesToDelete.length} כפילויות למחיקה מיידית`);

            // מחק את כל הכפילויות
            let deletedCount = 0;
            const deleteResults = [];

            for (const duplicate of duplicatesToDelete) {
                try {
                    await Client.delete(duplicate.id);
                    deletedCount++;
                    deleteResults.push(`✅ נמחק: ${duplicate.name} (@${duplicate.username})`);
                    console.log(`🗑️ נמחק בהצלחה: ${duplicate.name}`);
                } catch (error) {
                    deleteResults.push(`❌ שגיאה במחיקת: ${duplicate.name} - ${error.message}`);
                    console.error(`❌ שגיאה במחיקת ${duplicate.name}:`, error);
                }
            }

            const successMessage = `🎉 ניקוי כפילויות הושלם בהצלחה!

📊 סיכום:
• לקוחות שנבדקו: ${allClients.length}
• כפילויות שזוהו: ${duplicatesToDelete.length}  
• כפילויות שנמחקו: ${deletedCount}
• לקוחות יחידים נותרו: ${allClients.length - deletedCount}

📝 פירוט המחיקות:
${deleteResults.join('\n')}

✅ כעת כל לקוח מופיע רק פעם אחת במערכת!`;

            setMessage(successMessage);

        } catch (error) {
            setErrorMessage(`❌ שגיאה בניקוי חירום: ${error.message}`);
            console.error('❌ שגיאה בניקוי חירום:', error);
        } finally {
            setLoading(false);
        }
    };

    // פונקציית ניקוי כפילויות אפליקציות
    const emergencyCleanAppDuplicates = async () => {
        try {
            setLoading(true);
            clearMessages();
            
            console.log('🚨 מתחיל ניקוי חירום של כפילויות אפליקציות...');
            const allApps = await AppInfo.list();
            console.log(`📊 נטענו ${allApps.length} אפליקציות לבדיקה`);
            
            const duplicatesToDelete = [];
            const seenApps = new Map();

            // עבור על כל אפליקציה ומצא כפילויות
            for (let i = 0; i < allApps.length; i++) {
                const app = allApps[i];
                
                // יצירת מפתח יחיד לכל אפליקציה (שם מנוקה)
                const uniqueKey = app.name?.trim().toLowerCase();
                
                if (seenApps.has(uniqueKey)) {
                    // זהו כפל! נוסיף למחיקה
                    duplicatesToDelete.push({
                        id: app.id,
                        name: app.name,
                        reason: `כפילות של ${seenApps.get(uniqueKey).name}`
                    });
                    console.log(`🔍 זוהה כפל אפליקציה: ${app.name}`);
                } else {
                    // זהו הראשון מסוגו - נשמור אותו
                    seenApps.set(uniqueKey, {
                        id: app.id,
                        name: app.name
                    });
                }
            }

            console.log(`🎯 זוהו ${duplicatesToDelete.length} כפילויות אפליקציות למחיקה מיידית`);

            // מחק את כל הכפילויות
            let deletedCount = 0;
            const deleteResults = [];

            for (const duplicate of duplicatesToDelete) {
                try {
                    await AppInfo.delete(duplicate.id);
                    deletedCount++;
                    deleteResults.push(`✅ נמחקה אפליקציה: ${duplicate.name}`);
                    console.log(`🗑️ נמחקה בהצלחה: ${duplicate.name}`);
                } catch (error) {
                    deleteResults.push(`❌ שגיאה במחיקת: ${duplicate.name} - ${error.message}`);
                    console.error(`❌ שגיאה במחיקת ${duplicate.name}:`, error);
                }
            }

            const successMessage = `🎉 ניקוי כפילויות אפליקציות הושלם בהצלחה!

📊 סיכום:
• אפליקציות שנבדקו: ${allApps.length}
• כפילויות שזוהו: ${duplicatesToDelete.length}  
• כפילויות שנמחקו: ${deletedCount}
• אפליקציות יחידות נותרו: ${allApps.length - deletedCount}

📝 פירוט המחיקות:
${deleteResults.join('\n')}

✅ כעת כל אפליקציה מופיעה רק פעם אחת במערכת!`;

            setMessage(successMessage);

        } catch (error) {
            setErrorMessage(`❌ שגיאה בניקוי חירום אפליקציות: ${error.message}`);
            console.error('❌ שגיאה בניקוי חירום אפליקציות:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <Alert className="border-red-200 bg-red-50">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                <AlertDescription className="text-red-800">
                    <strong>זוהו כפילויות במערכת!</strong> השתמש בכפתורים למטה לניקוי מיידי.
                </AlertDescription>
            </Alert>

            <div className="grid md:grid-cols-2 gap-6">
                {/* ניקוי כפילויות לקוחות */}
                <Card className="border-red-200">
                    <CardHeader className="bg-red-50">
                        <CardTitle className="flex items-center gap-2 text-red-700">
                            <Users className="w-6 h-6" />
                            ניקוי כפילויות לקוחות
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-6">
                        <p className="text-sm text-gray-600">
                            מוחק לקוחות כפולים על בסיס שם משתמש, מייל ושם מלא זהים.
                        </p>
                        <Button
                            onClick={emergencyCleanClientDuplicates}
                            disabled={loading}
                            className="w-full bg-red-600 hover:bg-red-700"
                        >
                            {loading ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin ml-2" />
                                    מנקה כפילויות...
                                </>
                            ) : (
                                <>
                                    <Eraser className="w-4 h-4 ml-2" />
                                    נקה כפילויות לקוחות עכשיו!
                                </>
                            )}
                        </Button>
                    </CardContent>
                </Card>

                {/* ניקוי כפילויות אפליקציות */}
                <Card className="border-orange-200">
                    <CardHeader className="bg-orange-50">
                        <CardTitle className="flex items-center gap-2 text-orange-700">
                            <Grid3X3 className="w-6 h-6" />
                            ניקוי כפילויות אפליקציות
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-6">
                        <p className="text-sm text-gray-600">
                            מוחק אפליקציות כפולות על בסיס שם זהה.
                        </p>
                        <Button
                            onClick={emergencyCleanAppDuplicates}
                            disabled={loading}
                            className="w-full bg-orange-600 hover:bg-orange-700"
                        >
                            {loading ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin ml-2" />
                                    מנקה כפילויות...
                                </>
                            ) : (
                                <>
                                    <Eraser className="w-4 h-4 ml-2" />
                                    נקה כפילויות אפליקציות עכשיו!
                                </>
                            )}
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}