import React, { useState, useCallback, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, AlertTriangle, CheckCircle, FileUp, Database, Shield } from 'lucide-react';

export default function RestoreBackupHelper({ setMessage, setErrorMessage, clearMessages }) {
    const [backups, setBackups] = useState([]);
    const [selectedBackup, setSelectedBackup] = useState(null);
    const [isRestoring, setIsRestoring] = useState(false);
    const [restoreLog, setRestoreLog] = useState([]);
    const [fileBackupData, setFileBackupData] = useState(null);

    const loadBackups = useCallback(async () => {
        try {
            const backupsList = await base44.entities.BackupData.list();
            const sortedBackups = backupsList.sort((a, b) => 
                new Date(b.created_date) - new Date(a.created_date)
            );
            setBackups(sortedBackups);
        } catch (error) {
            console.error('Error loading backups:', error);
        }
    }, []);

    useEffect(() => {
        loadBackups();
    }, [loadBackups]);

    const addLog = (message, type = 'info') => {
        const logEntry = {
            time: new Date().toISOString(),
            message,
            type
        };
        setRestoreLog(prev => [...prev, logEntry]);
        console.log(`[${type.toUpperCase()}]`, message);
    };

    const handleFileUpload = (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const backupData = JSON.parse(e.target.result);
                setFileBackupData(backupData);
                setMessage(`✅ קובץ גיבוי "${file.name}" נטען בהצלחה`);
            } catch (error) {
                setErrorMessage('שגיאה בקריאת קובץ הגיבוי - קובץ לא תקין');
            }
        };
        reader.readAsText(file);
    };

    const smartRestore = async (backupData) => {
        setRestoreLog([]);
        addLog('🚀 מתחיל שחזור חכם...', 'info');

        const stats = {
            added: 0,
            skipped: 0,
            updated: 0,
            errors: 0
        };

        try {
            // שחזור לקוחות
            if (backupData.data.clients && backupData.data.clients.length > 0) {
                addLog(`📋 מעבד ${backupData.data.clients.length} לקוחות...`, 'info');
                
                const existingClients = await base44.entities.Client.list();
                
                for (const clientData of backupData.data.clients) {
                    try {
                        // בדוק אם קיים לפי username
                        const exists = existingClients.find(c => 
                            c.username === clientData.username
                        );

                        const cleanData = { ...clientData };
                        delete cleanData.id;
                        delete cleanData.backup_original_id;
                        delete cleanData.created_date;
                        delete cleanData.updated_date;
                        delete cleanData.created_by;

                        if (exists) {
                            // עדכן רק שדות שחסרים
                            const updates = {};
                            let needsUpdate = false;

                            for (const key in cleanData) {
                                if (cleanData[key] && !exists[key]) {
                                    updates[key] = cleanData[key];
                                    needsUpdate = true;
                                }
                            }

                            if (needsUpdate) {
                                await base44.entities.Client.update(exists.id, updates);
                                addLog(`✏️ עודכן לקוח: ${clientData.full_name}`, 'success');
                                stats.updated++;
                            } else {
                                addLog(`⏭️ לקוח קיים: ${clientData.full_name}`, 'info');
                                stats.skipped++;
                            }
                        } else {
                            await base44.entities.Client.create(cleanData);
                            addLog(`➕ נוסף לקוח: ${clientData.full_name}`, 'success');
                            stats.added++;
                        }
                    } catch (error) {
                        addLog(`❌ שגיאה בלקוח ${clientData.full_name}: ${error.message}`, 'error');
                        stats.errors++;
                    }
                }
            }

            // שחזור אפליקציות
            if (backupData.data.apps && backupData.data.apps.length > 0) {
                addLog(`📱 מעבד ${backupData.data.apps.length} אפליקציות...`, 'info');
                
                const existingApps = await base44.entities.AppInfo.list();
                
                for (const appData of backupData.data.apps) {
                    try {
                        const exists = existingApps.find(a => 
                            a.name === appData.name
                        );

                        const cleanData = { ...appData };
                        delete cleanData.id;
                        delete cleanData.backup_original_id;
                        delete cleanData.created_date;
                        delete cleanData.updated_date;
                        delete cleanData.created_by;

                        if (exists) {
                            // עדכן רק שדות שחסרים או ריקים
                            const updates = {};
                            let needsUpdate = false;

                            for (const key in cleanData) {
                                if (cleanData[key] && !exists[key]) {
                                    updates[key] = cleanData[key];
                                    needsUpdate = true;
                                }
                            }

                            if (needsUpdate) {
                                await base44.entities.AppInfo.update(exists.id, updates);
                                addLog(`✏️ עודכנה אפליקציה: ${appData.name}`, 'success');
                                stats.updated++;
                            } else {
                                addLog(`⏭️ אפליקציה קיימת: ${appData.name}`, 'info');
                                stats.skipped++;
                            }
                        } else {
                            await base44.entities.AppInfo.create(cleanData);
                            addLog(`➕ נוספה אפליקציה: ${appData.name}`, 'success');
                            stats.added++;
                        }
                    } catch (error) {
                        addLog(`❌ שגיאה באפליקציה ${appData.name}: ${error.message}`, 'error');
                        stats.errors++;
                    }
                }
            }

            // שחזור מכירות
            if (backupData.data.sales && backupData.data.sales.length > 0) {
                addLog(`💰 מעבד ${backupData.data.sales.length} מכירות...`, 'info');
                
                const existingSales = await base44.entities.Sale.list();
                
                for (const saleData of backupData.data.sales) {
                    try {
                        // בדוק כפילויות לפי מפתח מורכב
                        const exists = existingSales.find(s => 
                            s.employee_id === saleData.employee_id &&
                            s.buyer_name === saleData.buyer_name &&
                            s.amount_inc_vat === saleData.amount_inc_vat &&
                            Math.abs(new Date(s.created_date) - new Date(saleData.created_date)) < 60000
                        );

                        if (!exists) {
                            const cleanData = { ...saleData };
                            delete cleanData.id;
                            delete cleanData.backup_original_id;
                            delete cleanData.created_date;
                            delete cleanData.updated_date;
                            delete cleanData.created_by;

                            await base44.entities.Sale.create(cleanData);
                            addLog(`➕ נוספה מכירה: ${saleData.buyer_name} - ${saleData.amount_inc_vat}₪`, 'success');
                            stats.added++;
                        } else {
                            addLog(`⏭️ מכירה קיימת: ${saleData.buyer_name}`, 'info');
                            stats.skipped++;
                        }
                    } catch (error) {
                        addLog(`❌ שגיאה במכירה: ${error.message}`, 'error');
                        stats.errors++;
                    }
                }
            }

            // שחזור עובדים
            if (backupData.data.employees && backupData.data.employees.length > 0) {
                addLog(`👤 מעבד ${backupData.data.employees.length} עובדים...`, 'info');
                
                const existingEmployees = await base44.entities.Employee.list();
                
                for (const employeeData of backupData.data.employees) {
                    try {
                        const exists = existingEmployees.find(e => 
                            e.username === employeeData.username
                        );

                        if (!exists) {
                            const cleanData = { ...employeeData };
                            delete cleanData.id;
                            delete cleanData.backup_original_id;
                            delete cleanData.created_date;
                            delete cleanData.updated_date;
                            delete cleanData.created_by;

                            await base44.entities.Employee.create(cleanData);
                            addLog(`➕ נוסף עובד: ${employeeData.full_name}`, 'success');
                            stats.added++;
                        } else {
                            addLog(`⏭️ עובד קיים: ${employeeData.full_name}`, 'info');
                            stats.skipped++;
                        }
                    } catch (error) {
                        addLog(`❌ שגיאה בעובד: ${error.message}`, 'error');
                        stats.errors++;
                    }
                }
            }

            // שחזור תשלומים
            if (backupData.data.installments && backupData.data.installments.length > 0) {
                addLog(`💳 מעבד ${backupData.data.installments.length} תשלומים...`, 'info');
                
                const existingInstallments = await base44.entities.Installment.list();
                
                for (const installmentData of backupData.data.installments) {
                    try {
                        const exists = existingInstallments.find(i => 
                            i.sale_id === installmentData.sale_id &&
                            i.charge_month === installmentData.charge_month
                        );

                        if (!exists) {
                            const cleanData = { ...installmentData };
                            delete cleanData.id;
                            delete cleanData.backup_original_id;
                            delete cleanData.created_date;
                            delete cleanData.updated_date;
                            delete cleanData.created_by;

                            await base44.entities.Installment.create(cleanData);
                            addLog(`➕ נוסף תשלום: ${installmentData.charge_month}`, 'success');
                            stats.added++;
                        } else {
                            addLog(`⏭️ תשלום קיים: ${installmentData.charge_month}`, 'info');
                            stats.skipped++;
                        }
                    } catch (error) {
                        addLog(`❌ שגיאה בתשלום: ${error.message}`, 'error');
                        stats.errors++;
                    }
                }
            }

            // שחזור באנרים
            if (backupData.data.banners && backupData.data.banners.length > 0) {
                addLog(`🎨 מעבד ${backupData.data.banners.length} באנרים...`, 'info');
                
                const existingBanners = await base44.entities.Banner.list();
                
                for (const bannerData of backupData.data.banners) {
                    try {
                        const exists = existingBanners.find(b => 
                            b.title === bannerData.title
                        );

                        if (!exists) {
                            const cleanData = { ...bannerData };
                            delete cleanData.id;
                            delete cleanData.backup_original_id;
                            delete cleanData.created_date;
                            delete cleanData.updated_date;
                            delete cleanData.created_by;

                            await base44.entities.Banner.create(cleanData);
                            addLog(`➕ נוסף באנר: ${bannerData.title}`, 'success');
                            stats.added++;
                        } else {
                            addLog(`⏭️ באנר קיים: ${bannerData.title}`, 'info');
                            stats.skipped++;
                        }
                    } catch (error) {
                        addLog(`❌ שגיאה בבאנר: ${error.message}`, 'error');
                        stats.errors++;
                    }
                }
            }

            // שחזור הגדרות מערכת
            if (backupData.data.system_settings && backupData.data.system_settings.length > 0) {
                addLog(`⚙️ מעבד ${backupData.data.system_settings.length} הגדרות מערכת...`, 'info');
                
                const existingSettings = await base44.entities.SystemSettings.list();
                
                for (const settingData of backupData.data.system_settings) {
                    try {
                        const exists = existingSettings.find(s => 
                            s.setting_key === settingData.setting_key
                        );

                        if (exists) {
                            addLog(`⏭️ הגדרה קיימת: ${settingData.setting_key}`, 'info');
                            stats.skipped++;
                        } else {
                            const cleanData = { ...settingData };
                            delete cleanData.id;
                            delete cleanData.created_date;
                            delete cleanData.updated_date;
                            delete cleanData.created_by;

                            await base44.entities.SystemSettings.create(cleanData);
                            addLog(`➕ נוספה הגדרה: ${settingData.setting_key}`, 'success');
                            stats.added++;
                        }
                    } catch (error) {
                        addLog(`❌ שגיאה בהגדרה: ${error.message}`, 'error');
                        stats.errors++;
                    }
                }
            }

            // סיכום
            addLog('', 'info');
            addLog('✅ שחזור הושלם!', 'success');
            addLog(`📊 סיכום:`, 'info');
            addLog(`➕ נוספו: ${stats.added} רשומות`, 'success');
            addLog(`✏️ עודכנו: ${stats.updated} רשומות`, 'success');
            addLog(`⏭️ דולגו (כבר קיימות): ${stats.skipped} רשומות`, 'info');
            if (stats.errors > 0) {
                addLog(`❌ שגיאות: ${stats.errors}`, 'error');
            }

            setMessage(`✅ שחזור הושלם!\n\n➕ ${stats.added} נוספו\n✏️ ${stats.updated} עודכנו\n⏭️ ${stats.skipped} דולגו\n${stats.errors > 0 ? `❌ ${stats.errors} שגיאות` : ''}`);

        } catch (error) {
            console.error('Error in smart restore:', error);
            addLog(`❌ שגיאה כללית: ${error.message}`, 'error');
            setErrorMessage(`שגיאה בשחזור: ${error.message}`);
        }
    };

    const handleRestore = async () => {
        if (!selectedBackup && !fileBackupData) {
            setErrorMessage('נא לבחור גיבוי או להעלות קובץ');
            return;
        }

        if (!confirm('⚠️ האם אתה בטוח שברצונך לשחזר את הגיבוי?\n\nהפעולה תוסיף נתונים חסרים ותעדכן נתונים קיימים בלי לדרוס.')) {
            return;
        }

        try {
            setIsRestoring(true);
            clearMessages();

            let backupData;
            
            if (fileBackupData) {
                backupData = fileBackupData;
            } else {
                const backup = backups.find(b => b.id === selectedBackup);
                backupData = JSON.parse(backup.data_content);
            }

            await smartRestore(backupData);

        } catch (error) {
            console.error('Error restoring backup:', error);
            setErrorMessage(`שגיאה בשחזור הגיבוי: ${error.message}`);
        } finally {
            setIsRestoring(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    שחזור חכם מגיבוי
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <Alert className="bg-blue-50 border-blue-200">
                    <CheckCircle className="w-4 h-4 text-blue-600" />
                    <AlertDescription className="text-blue-800 text-sm">
                        <strong>שחזור חכם:</strong>
                        <ul className="mr-4 mt-1 space-y-0.5 list-disc">
                            <li>מוסיף רק נתונים חסרים</li>
                            <li>מעדכן שדות ריקים בנתונים קיימים</li>
                            <li>לא דורס מידע קיים</li>
                            <li>מונע כפילויות</li>
                            <li>שומר תמונות וקישורים</li>
                        </ul>
                    </AlertDescription>
                </Alert>

                <div className="space-y-3">
                    <Label>בחר גיבוי מהמערכת</Label>
                    <Select value={selectedBackup} onValueChange={setSelectedBackup}>
                        <SelectTrigger>
                            <SelectValue placeholder="בחר גיבוי לשחזור..." />
                        </SelectTrigger>
                        <SelectContent>
                            {backups.map((backup) => (
                                <SelectItem key={backup.id} value={backup.id}>
                                    {backup.backup_name} - {new Date(backup.created_date).toLocaleDateString('he-IL')}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="text-center text-gray-500 py-2">או</div>

                <div className="space-y-2">
                    <Label htmlFor="backup_file">העלה קובץ גיבוי</Label>
                    <div className="flex items-center gap-2">
                        <Input
                            id="backup_file"
                            type="file"
                            accept=".json"
                            onChange={handleFileUpload}
                            className="flex-1"
                        />
                        <FileUp className="w-5 h-5 text-gray-400" />
                    </div>
                    {fileBackupData && (
                        <Alert className="bg-green-50 border-green-200">
                            <CheckCircle className="w-4 h-4 text-green-600" />
                            <AlertDescription className="text-green-800 text-sm">
                                קובץ גיבוי נטען בהצלחה
                            </AlertDescription>
                        </Alert>
                    )}
                </div>

                <Button
                    onClick={handleRestore}
                    disabled={isRestoring || (!selectedBackup && !fileBackupData)}
                    className="w-full bg-green-600 hover:bg-green-700"
                >
                    {isRestoring ? (
                        <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin ml-2" />
                            משחזר...
                        </>
                    ) : (
                        <>
                            <Upload className="w-4 h-4 ml-2" />
                            שחזר גיבוי (חכם)
                        </>
                    )}
                </Button>

                {restoreLog.length > 0 && (
                    <div className="bg-gray-900 text-white text-xs p-4 rounded-lg max-h-96 overflow-y-auto font-mono" dir="ltr">
                        {restoreLog.map((log, index) => (
                            <div
                                key={index}
                                className={`${
                                    log.type === 'error' ? 'text-red-400' :
                                    log.type === 'success' ? 'text-green-400' :
                                    'text-gray-300'
                                }`}
                            >
                                {log.message}
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}