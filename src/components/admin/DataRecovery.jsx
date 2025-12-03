import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { BackupData } from '@/api/entities';
import { Client } from '@/api/entities';
import { Database, Download, Upload, AlertTriangle, CheckCircle } from 'lucide-react';

export default function DataRecovery() {
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [backups, setBackups] = useState([]);

    const checkForBackups = async () => {
        try {
            setLoading(true);
            setError('');
            
            // בדיקת גיבויים אוטומטיים במערכת
            const allBackups = await BackupData.list();
            const clientBackups = allBackups.filter(backup => 
                backup.backup_type === 'clients' || 
                backup.backup_type === 'full'
            );
            
            // מיון לפי תאריך יצירה (החדש ביותר קודם)
            clientBackups.sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
            
            setBackups(clientBackups);
            
            if (clientBackups.length > 0) {
                setMessage(`✅ נמצאו ${clientBackups.length} גיבויים! בדוק אם יש גיבוי מתאריך המתאים.`);
            } else {
                setError('⚠️ לא נמצאו גיבויים אוטומטיים במערכת.');
            }
            
        } catch (err) {
            console.error('Error checking backups:', err);
            setError('שגיאה בבדיקת גיבויים: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const restoreFromBackup = async (backup) => {
        if (!confirm(`האם אתה בטוח שברצונך לשחזר נתונים מגיבוי מתאריך ${new Date(backup.created_date).toLocaleDateString('he-IL')}?`)) {
            return;
        }
        
        try {
            setLoading(true);
            setError('');
            
            const backupData = JSON.parse(backup.data_content);
            
            if (backupData.clients && Array.isArray(backupData.clients)) {
                console.log(`🔄 משחזר ${backupData.clients.length} לקוחות...`);
                
                // שחזור כל הלקוחות מהגיבוי
                for (const clientData of backupData.clients) {
                    try {
                        // הסרת שדות מערכת לפני יצירה מחדש
                        const { id, created_date, updated_date, ...cleanClientData } = clientData;
                        await Client.create(cleanClientData);
                        console.log(`✅ שוחזר לקוח: ${clientData.full_name}`);
                    } catch (clientError) {
                        if (clientError.message?.includes('already exists')) {
                            console.log(`ℹ️ לקוח כבר קיים: ${clientData.full_name}`);
                        } else {
                            console.error(`❌ שגיאה בשחזור לקוח ${clientData.full_name}:`, clientError);
                        }
                    }
                }
                
                setMessage(`✅ השחזור הושלם! נוסף מחדש ${backupData.clients.length} לקוחות מהגיבוי.`);
            } else {
                setError('❌ הגיבוי לא מכיל נתוני לקוחות תקינים.');
            }
            
        } catch (err) {
            console.error('Error restoring backup:', err);
            setError('שגיאה בשחזור הגיבוי: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const checkBrowserStorage = () => {
        try {
            // בדיקת localStorage לנתונים ישנים
            const keys = Object.keys(localStorage);
            const relevantKeys = keys.filter(key => 
                key.includes('client') || 
                key.includes('backup') || 
                key.includes('export')
            );
            
            if (relevantKeys.length > 0) {
                setMessage(`🔍 נמצאו ${relevantKeys.length} מפתחות רלוונטיים ב-localStorage. בדוק בקונסול של הדפדפן.`);
                console.log('🔍 מפתחות רלוונטיים ב-localStorage:', relevantKeys);
                relevantKeys.forEach(key => {
                    console.log(`${key}:`, localStorage.getItem(key));
                });
            } else {
                setError('❌ לא נמצאו נתונים רלוונטיים ב-localStorage.');
            }
        } catch (err) {
            setError('שגיאה בבדיקת localStorage: ' + err.message);
        }
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-red-600">
                        <AlertTriangle className="w-6 h-6" />
                        שחזור נתוני לקוחות
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                        <h3 className="font-semibold text-yellow-800 mb-2">⚠️ נתונים נמחקו בטעות?</h3>
                        <p className="text-yellow-700 text-sm">
                            נסה את הצעדים הבאים לשחזור הנתונים:
                        </p>
                        <ul className="text-yellow-700 text-sm mt-2 space-y-1">
                            <li>• בדוק אם יש גיבויים אוטומטיים במערכת</li>
                            <li>• חפש נתונים שמורים בדפדפן</li>
                            <li>• אם יש לך ייצוא קודם של הנתונים - ייבא אותם</li>
                        </ul>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Button
                            onClick={checkForBackups}
                            disabled={loading}
                            className="bg-blue-600 hover:bg-blue-700"
                        >
                            <Database className="w-4 h-4 mr-2" />
                            בדוק גיבויים במערכת
                        </Button>
                        
                        <Button
                            onClick={checkBrowserStorage}
                            variant="outline"
                        >
                            <Download className="w-4 h-4 mr-2" />
                            בדוק נתונים בדפדפן
                        </Button>

                        <Button
                            onClick={() => window.open('#', '_self')} // Navigate to import page
                            variant="outline"
                        >
                            <Upload className="w-4 h-4 mr-2" />
                            ייבוא נתונים
                        </Button>
                    </div>

                    {message && (
                        <Alert className="bg-green-50 border-green-200">
                            <CheckCircle className="w-4 h-4 text-green-600" />
                            <AlertDescription className="text-green-800">
                                {message}
                            </AlertDescription>
                        </Alert>
                    )}

                    {error && (
                        <Alert variant="destructive">
                            <AlertTriangle className="w-4 h-4" />
                            <AlertDescription>
                                {error}
                            </AlertDescription>
                        </Alert>
                    )}

                    {backups.length > 0 && (
                        <div className="space-y-3">
                            <h3 className="font-semibold text-gray-800">גיבויים זמינים:</h3>
                            {backups.slice(0, 5).map((backup) => (
                                <Card key={backup.id} className="bg-gray-50">
                                    <CardContent className="p-4">
                                        <div className="flex justify-between items-center">
                                            <div>
                                                <div className="font-medium">{backup.backup_name}</div>
                                                <div className="text-sm text-gray-600">
                                                    {new Date(backup.created_date).toLocaleDateString('he-IL')} בשעה {new Date(backup.created_date).toLocaleTimeString('he-IL')}
                                                </div>
                                                <div className="text-sm text-blue-600">
                                                    {backup.records_count} רשומות
                                                </div>
                                            </div>
                                            <Button
                                                onClick={() => restoreFromBackup(backup)}
                                                disabled={loading}
                                                className="bg-green-600 hover:bg-green-700"
                                                size="sm"
                                            >
                                                שחזר גיבוי זה
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}