import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { base44 } from '@/api/base44Client';
import { Download, Upload, Database, AlertCircle, CheckCircle } from 'lucide-react';

export default function BackupManager({ setMessage, setErrorMessage }) {
    const [backups, setBackups] = useState([]);
    const [isCreating, setIsCreating] = useState(false);
    const [backupName, setBackupName] = useState('');

    useEffect(() => {
        loadBackups();
    }, []);

    const loadBackups = async () => {
        try {
            const data = await base44.entities.SystemBackup.list('-created_date');
            setBackups(data);
        } catch (error) {
            console.error('Error loading backups:', error);
        }
    };

    const createBackup = async () => {
        if (!backupName || backupName.trim() === '') {
            setErrorMessage('נא להזין שם לגיבוי');
            return;
        }

        setIsCreating(true);
        try {
            // רשימת הישויות שצריך לגבות (ללא Sale הישן!)
            const entitiesToBackup = [
                'Client',
                'AppInfo',
                'Employee',
                'Sales',  // החדש
                'Payments',
                'Banner',
                'LiveEvent',
                'Product',
                'Lead',
                'EmailCampaign',
                'ContactRequest'
            ];

            const backupData = {};
            
            for (const entityName of entitiesToBackup) {
                try {
                    const data = await base44.entities[entityName].list();
                    backupData[entityName] = data;
                } catch (error) {
                    console.warn(`Could not backup ${entityName}:`, error);
                }
            }

            const backupContent = JSON.stringify(backupData);
            const fileSize = new Blob([backupContent]).size;
            const recordsCount = Object.values(backupData).reduce((sum, arr) => sum + arr.length, 0);

            await base44.entities.SystemBackup.create({
                backup_name: backupName,
                backup_type: 'full_system',
                data_content: backupContent,
                file_size: fileSize,
                records_count: recordsCount,
                backup_notes: `גיבוי אוטומטי - ${new Date().toLocaleString('he-IL')}`
            });

            setMessage(`✅ גיבוי "${backupName}" נוצר בהצלחה!\n📊 ${recordsCount} רשומות\n💾 ${(fileSize / 1024).toFixed(2)} KB`);
            setBackupName('');
            loadBackups();
        } catch (error) {
            console.error('Error creating backup:', error);
            setErrorMessage('❌ שגיאה ביצירת גיבוי');
        } finally {
            setIsCreating(false);
        }
    };

    const downloadBackup = (backup) => {
        try {
            const blob = new Blob([backup.data_content], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${backup.backup_name}_${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            setMessage('✅ הגיבוי הורד בהצלחה!');
        } catch (error) {
            console.error('Error downloading backup:', error);
            setErrorMessage('❌ שגיאה בהורדת הגיבוי');
        }
    };

    const restoreBackup = async (backup) => {
        if (!confirm('⚠️ האם אתה בטוח? פעולה זו תשחזר את כל הנתונים מהגיבוי ותדרוס נתונים קיימים!')) {
            return;
        }

        try {
            const backupData = JSON.parse(backup.data_content);
            
            for (const [entityName, records] of Object.entries(backupData)) {
                if (records && records.length > 0) {
                    try {
                        for (const record of records) {
                            const { id, created_date, updated_date, ...recordData } = record;
                            await base44.entities[entityName].create(recordData);
                        }
                    } catch (error) {
                        console.warn(`Could not restore ${entityName}:`, error);
                    }
                }
            }

            setMessage(`✅ הגיבוי "${backup.backup_name}" שוחזר בהצלחה!`);
        } catch (error) {
            console.error('Error restoring backup:', error);
            setErrorMessage('❌ שגיאה בשחזור הגיבוי');
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Database className="w-6 h-6 text-blue-600" />
                    ניהול גיבויים
                </CardTitle>
            </CardHeader>

            <CardContent className="space-y-6">
                {/* יצירת גיבוי חדש */}
                <div className="p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
                    <h3 className="font-bold mb-3 flex items-center gap-2">
                        <Download className="w-5 h-5 text-blue-600" />
                        יצירת גיבוי חדש
                    </h3>
                    
                    <div className="flex gap-3">
                        <div className="flex-1">
                            <Input
                                value={backupName}
                                onChange={(e) => setBackupName(e.target.value)}
                                placeholder="שם הגיבוי (לדוגמה: גיבוי_יומי_01)"
                            />
                        </div>
                        <Button 
                            onClick={createBackup} 
                            disabled={isCreating}
                            className="bg-blue-600 hover:bg-blue-700"
                        >
                            {isCreating ? 'יוצר גיבוי...' : 'צור גיבוי'}
                        </Button>
                    </div>

                    <p className="text-xs text-gray-600 mt-2">
                        💡 הגיבוי כולל: לקוחות, אפליקציות, עובדים, מכירות, באנרים ועוד
                    </p>
                </div>

                {/* רשימת גיבויים */}
                <div>
                    <h3 className="font-bold mb-3">גיבויים קיימים</h3>
                    
                    {backups.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                            <Database className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                            <p>אין גיבויים</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {backups.map((backup) => (
                                <div key={backup.id} className="p-4 bg-gray-50 rounded-lg border">
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <h4 className="font-bold text-lg">{backup.backup_name}</h4>
                                            <div className="text-sm text-gray-600 mt-1">
                                                <div>📅 {new Date(backup.created_date).toLocaleString('he-IL')}</div>
                                                <div>📊 {backup.records_count} רשומות</div>
                                                <div>💾 {(backup.file_size / 1024).toFixed(2)} KB</div>
                                            </div>
                                            {backup.backup_notes && (
                                                <div className="text-xs text-gray-500 mt-2">{backup.backup_notes}</div>
                                            )}
                                        </div>

                                        <div className="flex gap-2">
                                            <Button 
                                                onClick={() => downloadBackup(backup)} 
                                                size="sm"
                                                variant="outline"
                                            >
                                                <Download className="w-4 h-4 mr-1" />
                                                הורד
                                            </Button>
                                            <Button 
                                                onClick={() => restoreBackup(backup)} 
                                                size="sm"
                                                variant="outline"
                                                className="text-orange-600 hover:text-orange-700"
                                            >
                                                <Upload className="w-4 h-4 mr-1" />
                                                שחזר
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}