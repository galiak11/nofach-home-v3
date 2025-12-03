
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge"; // Added Badge import
import { base44 } from '@/api/base44Client';
import { Database, Clock, CheckCircle, AlertCircle, Play, Download, Upload, Trash2, FileCode, HardDrive, Package, Save, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion'; // Added motion import

export default function AutoBackupSystem({ setMessage, setErrorMessage }) {
    const [backups, setBackups] = useState([]);
    const [isCreating, setIsCreating] = useState(false);
    const [progress, setProgress] = useState('');
    const [dailyBackupEnabled, setDailyBackupEnabled] = useState(true); // Assuming always enabled for this component
    const [lastDailyBackup, setLastDailyBackup] = useState(null);
    const [lastStatusUpdate, setLastStatusUpdate] = useState(null);
    const [oldBackupsCount, setOldBackupsCount] = useState(0); // New state
    const [showOldBackupsWarning, setShowOldBackupsWarning] = useState(false); // New state

    useEffect(() => {
        loadBackups(); // Load all backups for display

        // Load specific backup history for daily checks
        loadBackupHistory();
        
        // Check and run daily automatic backup
        checkAndRunDailyBackup();
        
        // Check and run daily status update
        checkAndUpdateClientStatuses();
        
        // Set up a timer to check every hour
        const interval = setInterval(() => {
            checkAndRunDailyBackup();
            checkAndUpdateClientStatuses();
        }, 60 * 60 * 1000); // Every hour
        
        return () => clearInterval(interval);
    }, []);

    const loadBackups = async () => {
        try {
            const data = await base44.entities.SystemBackup.list('-created_date');
            setBackups(data);
            
            // 🔥 בדיקת גיבויים ישנים (מעל חודש)
            const oneMonthAgo = new Date();
            oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
            
            const oldBackups = data.filter(b => {
                const backupDate = new Date(b.created_date);
                return backupDate < oneMonthAgo;
            });
            
            setOldBackupsCount(oldBackups.length);
            
            if (oldBackups.length > 0) {
                setShowOldBackupsWarning(true);
            }
        } catch (error) {
            console.error('Error loading backups:', error);
        }
    };

    const loadBackupHistory = async () => {
        try {
            const allBackups = await base44.entities.SystemBackup.list('-created_date');
            
            // Filter for daily automatic backups
            const dailyBackups = allBackups.filter(b => b.backup_notes?.includes('גיבוי יומי אוטומטי'));
            if (dailyBackups.length > 0) {
                const latest = dailyBackups[0]; // Already sorted by -created_date
                setLastDailyBackup(latest.created_date);
            }

            // Check localStorage for last status update
            const storedLastStatusUpdate = localStorage.getItem('lastStatusUpdateTimestamp');
            if (storedLastStatusUpdate) {
                setLastStatusUpdate(storedLastStatusUpdate);
            }

        } catch (error) {
            console.error('Error loading backup history or status update history:', error);
        }
    };

    const checkAndRunDailyBackup = async () => {
        if (!dailyBackupEnabled) return;
        
        try {
            const now = new Date();
            const today = now.toISOString().split('T')[0];
            
            // Check if a daily backup was already performed today
            const backups = await base44.entities.SystemBackup.list();
            const todayBackups = backups.filter(b => {
                const backupDate = new Date(b.created_date).toISOString().split('T')[0];
                return backupDate === today && b.backup_notes?.includes('גיבוי יומי אוטומטי');
            });
            
            if (todayBackups.length === 0) {
                console.log('🔄 מריץ גיבוי יומי אוטומטי...');
                await performDailyBackup();
                loadBackups(); // Refresh the list of backups
            } else {
                console.log('✅ גיבוי יומי כבר בוצע היום.');
                setLastDailyBackup(todayBackups[0].created_date); // Ensure lastDailyBackup is set to the latest one
            }
        } catch (error) {
            console.error('Error in daily backup check:', error);
        }
    };

    const performDailyBackup = async () => {
        try {
            // Backup critical system entities
            const [clients, apps, employees, sales, leads] = await Promise.all([
                base44.entities.Client.list(),
                base44.entities.AppInfo.list(),
                base44.entities.Employee.list(),
                base44.entities.Sales.list(),
                base44.entities.Lead.list() // Using 'Lead' as per existing entities
            ]);
            
            const backupData = {
                clients,
                apps,
                employees,
                sales,
                leads,
                timestamp: new Date().toISOString(),
                version: '1.0'
            };
            
            const backupName = `גיבוי יומי אוטומטי - ${new Date().toLocaleDateString('he-IL')}`;
            const dataContent = JSON.stringify(backupData, null, 2);
            const fileSize = new Blob([dataContent]).size;
            const recordsCount = clients.length + apps.length + employees.length + sales.length + leads.length;
            
            await base44.entities.SystemBackup.create({
                backup_name: backupName,
                backup_type: 'daily_automatic', // Changed from full_system to daily_automatic
                data_content: dataContent,
                file_size: fileSize,
                records_count: recordsCount,
                backup_notes: `גיבוי יומי אוטומטי שבוצע ב-${new Date().toLocaleString('he-IL')}`
            });
            
            const nowIso = new Date().toISOString();
            setLastDailyBackup(nowIso);
            console.log('✅ גיבוי יומי אוטומטי הושלם בהצלחה');
            setMessage(`✅ גיבוי יומי אוטומטי בוצע בהצלחה! ${recordsCount} רשומות גובו.`);
            loadBackups(); // Refresh the list of backups displayed in the UI
            
            // Send email to admin
            try {
                await base44.integrations.Core.SendEmail({
                    to: 'merkaznofah@gmail.com',
                    subject: '✅ גיבוי יומי אוטומטי הושלם',
                    body: `גיבוי יומי אוטומטי בוצע בהצלחה\n\nתאריך: ${new Date().toLocaleString('he-IL')}\nכמות רשומות: ${recordsCount}\nגודל: ${(fileSize / 1024).toFixed(2)} KB`
                });
            } catch (e) {
                console.error('Error sending backup email:', e);
            }
        } catch (error) {
            console.error('Error performing daily backup:', error);
            setErrorMessage(`❌ שגיאה בביצוע גיבוי יומי: ${error.message}`);
            
            // Send email about error
            try {
                await base44.integrations.Core.SendEmail({
                    to: 'merkaznofah@gmail.com',
                    subject: '❌ שגיאה בגיבוי יומי אוטומטי',
                    body: `שגיאה בביצוע גיבוי יומי אוטומטי\n\nתאריך: ${new Date().toLocaleString('he-IL')}\nשגיאה: ${error.message}`
                });
            } catch (e) {
                console.error('Error sending error email:', e);
            }
        }
    };

    const checkAndUpdateClientStatuses = async () => {
        try {
            const now = new Date();
            const today = now.toISOString().split('T')[0];
            
            // Check if update was already performed today using localStorage
            const lastUpdateDate = localStorage.getItem('lastStatusUpdateDate');
            
            if (lastUpdateDate !== today) {
                console.log('🔄 מריץ עדכון סטטוס לקוחות יומי...');
                await performDailyStatusUpdate();
                localStorage.setItem('lastStatusUpdateDate', today);
                const nowTimestamp = new Date().toISOString();
                localStorage.setItem('lastStatusUpdateTimestamp', nowTimestamp);
                setLastStatusUpdate(nowTimestamp);
            } else {
                console.log('✅ עדכון סטטוס לקוחות כבר בוצע היום.');
                const storedLastStatusUpdate = localStorage.getItem('lastStatusUpdateTimestamp');
                if (storedLastStatusUpdate) {
                    setLastStatusUpdate(storedLastStatusUpdate);
                }
            }
        } catch (error) {
            console.error('Error in daily status update check:', error);
        }
    };

    const performDailyStatusUpdate = async () => {
        try {
            const clients = await base44.entities.Client.list();
            const now = new Date();
            let updatedCount = 0;

            for (const client of clients) {
                try {
                    let needsUpdate = false;
                    const updates = {};

                    // Checking temporary lifetime subscription that expired
                    if (client.subscription_type === 'temp_lifetime' && client.subscription_end_date) {
                        const endDate = new Date(client.subscription_end_date);
                        if (now > endDate) {
                            updates.subscription_type = 'ללא';
                            updates.status = 'inactive';
                            updates.subscription_end_date = null;
                            needsUpdate = true;
                        }
                    }

                    // Checking temporary lifetime (with original type) that expired
                    if (client.subscription_type === 'lifetime' && client.original_subscription_type && client.subscription_end_date) {
                        const endDate = new Date(client.subscription_end_date);
                        if (now > endDate) {
                            updates.subscription_type = client.original_subscription_type;
                            updates.original_subscription_type = null;
                            updates.subscription_end_date = null;
                            
                            if (client.original_subscription_type === 'purchased_courses') {
                                updates.status = 'active'; // If original type was purchased courses, client remains active
                            } else {
                                updates.status = 'inactive'; // Otherwise, become inactive
                            }
                            needsUpdate = true;
                        }
                    }

                    // Checking regular subscriber that expired
                    if (client.subscription_type === 'subscriber' && client.subscription_end_date) {
                        const endDate = new Date(client.subscription_end_date);
                        if (now > endDate) {
                            if (client.lifetime_courses && client.lifetime_courses.length > 0) {
                                updates.subscription_type = 'purchased_courses';
                                updates.status = 'active'; // If has purchased courses, transition to that
                            } else {
                                updates.subscription_type = 'ללא';
                                updates.status = 'inactive'; // No courses, become inactive
                            }
                            updates.subscription_end_date = null;
                            needsUpdate = true;
                        }
                    }

                    if (needsUpdate) {
                        await base44.entities.Client.update(client.id, updates);
                        updatedCount++;
                    }
                } catch (error) {
                    console.error(`Error updating client ${client.id}:`, error);
                }
            }

            console.log(`✅ עדכון סטטוס יומי הושלם - ${updatedCount} לקוחות עודכנו`);
            setMessage(`✅ עדכון סטטוס לקוחות יומי בוצע. ${updatedCount} לקוחות עודכנו.`);
            const nowTimestamp = new Date().toISOString();
            localStorage.setItem('lastStatusUpdateTimestamp', nowTimestamp);
            setLastStatusUpdate(nowTimestamp);
            
            // Send email to admin
            if (updatedCount > 0) {
                try {
                    await base44.integrations.Core.SendEmail({
                        to: 'merkaznofah@gmail.com',
                        subject: `✅ עדכון סטטוס לקוחות יומי - ${updatedCount} לקוחות עודכנו`,
                        body: `עדכון סטטוס יומי בוצע בהצלחה\n\nתאריך: ${new Date().toLocaleString('he-IL')}\nכמות לקוחות שעודכנו: ${updatedCount}`
                    });
                } catch (e) {
                    console.error('Error sending status update email:', e);
                }
            }
        } catch (error) {
            console.error('Error performing daily status update:', error);
            setErrorMessage(`❌ שגיאה בביצוע עדכון סטטוס יומי: ${error.message}`);
        }
    };

    const createFullBackup = async () => {
        setIsCreating(true);
        setProgress('מתחיל גיבוי מלא...');
        
        try {
            const allEntities = [
                'Client',
                'AppInfo',
                'Employee',
                'Sales',
                'Payments',
                'Banner',
                'LiveEvent',
                'LiveNotification',
                'Product',
                'Lead',
                'EmailCampaign',
                'EmailUnsubscribe',
                'ContactRequest',
                'DonationRequest',
                'SystemSettings',
                'PendingRequest',
                'CourseContent',
                'RegisteredUser',
                'Payment',
                'SiteStats',
                'RiddleContent',
                'RiddleAnswer',
                'SubscriptionSnapshot',
                'AppOpenEvent',
                'DailyCounter'
            ];

            const fullBackupData = {
                metadata: {
                    backup_date: new Date().toISOString(),
                    app_name: 'AppFlow - מרכז נופך',
                    backup_type: 'FULL_SYSTEM_BACKUP',
                    version: '2.0',
                    entities_count: allEntities.length
                },
                entities: {},
                settings: {},
                images: []
            };

            let totalRecords = 0;
            const imageUrls = new Set();
            
            for (let i = 0; i < allEntities.length; i++) {
                const entityName = allEntities[i];
                setProgress(`מגבה ${entityName}... (${i + 1}/${allEntities.length})`);
                
                try {
                    const data = await base44.entities[entityName].list();
                    fullBackupData.entities[entityName] = data;
                    totalRecords += data.length;

                    if (entityName === 'AppInfo') {
                        data.forEach(app => {
                            if (app.backgroundImage) imageUrls.add(app.backgroundImage);
                        });
                    } else if (entityName === 'Banner') {
                        data.forEach(banner => {
                            if (banner.image_url) imageUrls.add(banner.image_url);
                            if (banner.image_url_2) imageUrls.add(banner.image_url_2);
                            if (banner.image_url_3) imageUrls.add(banner.image_url_3);
                        });
                    } else if (entityName === 'Product') {
                        data.forEach(product => {
                            if (product.image_url) imageUrls.add(product.image_url);
                            if (product.image) imageUrls.add(product.image);
                        });
                    } else if (entityName === 'LiveEvent') {
                        data.forEach(event => {
                            if (event.thumbnail_url) imageUrls.add(event.thumbnail_url);
                        });
                    }
                } catch (error) {
                    console.warn(`Could not backup ${entityName}:`, error);
                    fullBackupData.entities[entityName] = [];
                }
            }

            fullBackupData.images = Array.from(imageUrls);

            if (fullBackupData.entities.SystemSettings) {
                fullBackupData.entities.SystemSettings.forEach(setting => {
                    fullBackupData.settings[setting.setting_key] = setting.setting_value;
                });
            }

            const backupContent = JSON.stringify(fullBackupData, null, 2);
            const fileSize = new Blob([backupContent]).size;

            setProgress('שומר גיבוי במערכת...');
            
            const backupName = `FULL_BACKUP_${new Date().toISOString().split('T')[0]}_${Date.now()}`;

            await base44.entities.SystemBackup.create({
                backup_name: backupName,
                backup_type: 'full_system',
                data_content: backupContent,
                file_size: fileSize,
                records_count: totalRecords,
                backup_notes: `גיבוי מלא אוטומטי\n📊 ${totalRecords} רשומות\n📁 ${allEntities.length} טבלאות\n🖼️ ${fullBackupData.images.length} תמונות\n💾 ${(fileSize / 1024 / 1024).toFixed(2)} MB`
            });

            setProgress('הורדת הגיבוי למחשב...');
            downloadBackupToComputer(backupContent, backupName);

            setMessage(`✅ גיבוי מלא הושלם!\n📊 ${totalRecords} רשומות\n📁 ${allEntities.length} טבלאות\n🖼️ ${fullBackupData.images.length} קישורי תמונות\n💾 ${(fileSize / 1024 / 1024).toFixed(2)} MB\n\n📥 הקובץ הורד למחשב שלך!`);
            
            loadBackups();
        } catch (error) {
            console.error('Error creating full backup:', error);
            setErrorMessage(`❌ שגיאה ביצירת גיבוי: ${error.message}`);
        } finally {
            setIsCreating(false);
            setProgress('');
        }
    };

    const downloadBackupToComputer = (backupContent, backupName) => {
        try {
            const blob = new Blob([backupContent], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${backupName}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Error downloading backup:', error);
        }
    };

    const downloadExistingBackup = (backup) => {
        try {
            downloadBackupToComputer(backup.data_content, backup.backup_name);
            setMessage(`✅ הגיבוי "${backup.backup_name}" הורד בהצלחה למחשב!`);
        } catch (error) {
            console.error('Error downloading backup:', error);
            setErrorMessage('❌ שגיאה בהורדת הגיבוי');
        }
    };

    const restoreBackup = async (backup) => {
        if (!confirm('⚠️ האם אתה בטוח? פעולה זו תשחזר את כל הנתונים מהגיבוי!\n\nשים לב: ייתכנו כפילויות של נתונים קיימים.')) {
            return;
        }

        try {
            const backupData = JSON.parse(backup.data_content);
            let restoredCount = 0;
            
            // Check if it's a daily backup or full backup and restore accordingly
            if (backup.backup_type === 'daily_automatic' && backupData.clients && backupData.apps) {
                // Restore logic for daily backup's specific structure
                const entitiesToRestore = ['clients', 'apps', 'employees', 'sales', 'leads'];
                for (const entityKey of entitiesToRestore) {
                    const entityName = entityKey.charAt(0).toUpperCase() + entityKey.slice(1); // e.g. "clients" -> "Clients"
                    const records = backupData[entityKey];
                    if (records && Array.isArray(records) && records.length > 0) {
                        try {
                            for (const record of records) {
                                // Exclude base44 internal fields to avoid creation errors
                                const { id, created_date, updated_date, created_by, ...recordData } = record;
                                await base44.entities[entityName].create(recordData);
                                restoredCount++;
                            }
                        } catch (error) {
                            console.warn(`Could not restore ${entityName} from daily backup:`, error);
                            setErrorMessage(`❌ שגיאה בשחזור ${entityName} מגיבוי יומי: ${error.message}`);
                        }
                    }
                }
            } else {
                // Original restore logic for full system backups
                for (const [entityName, records] of Object.entries(backupData.entities || {})) {
                    if (records && Array.isArray(records) && records.length > 0) {
                        try {
                            for (const record of records) {
                                const { id, created_date, updated_date, created_by, ...recordData } = record;
                                await base44.entities[entityName].create(recordData);
                                restoredCount++;
                            }
                        } catch (error) {
                            console.warn(`Could not restore ${entityName}:`, error);
                            setErrorMessage(`❌ שגיאה בשחזור ${entityName}: ${error.message}`);
                        }
                    }
                }
            }

            setMessage(`✅ הגיבוי "${backup.backup_name}" שוחזר בהצלחה!\n📊 ${restoredCount} רשומות שוחזרו`);
        } catch (error) {
            console.error('Error restoring backup:', error);
            setErrorMessage('❌ שגיאה בשחזור הגיבוי');
        }
    };

    const deleteBackup = async (id, backupName) => {
        if (!confirm(`⚠️ האם אתה בטוח שברצונך למחוק את הגיבוי "${backupName}"?\n\nפעולה זו בלתי הפיכה!`)) {
            return;
        }

        // 🔥 אישור נוסף למנהל
        const adminConfirm = prompt('🔐 אישור מנהל נדרש!\n\nהקלד "מחק" כדי לאשר את המחיקה:');
        if (adminConfirm !== 'מחק') {
            setErrorMessage('❌ המחיקה בוטלה - קוד אישור שגוי');
            return;
        }

        try {
            await base44.entities.SystemBackup.delete(id);
            setMessage(`✅ הגיבוי "${backupName}" נמחק בהצלחה!`);
            loadBackups();
            loadBackupHistory();
            
            // שליחת מייל למנהל על מחיקת גיבוי
            try {
                await base44.integrations.Core.SendEmail({
                    to: 'merkaznofah@gmail.com',
                    subject: '🗑️ גיבוי נמחק מהמערכת',
                    body: `גיבוי נמחק על ידי מנהל המערכת\n\nשם הגיבוי: ${backupName}\nזמן מחיקה: ${new Date().toLocaleString('he-IL')}\n\nהגיבוי נמחק לצמיתות מהמערכת.`
                });
            } catch (e) {
                console.error('Error sending deletion email:', e);
            }
        } catch (error) {
            console.error('Error deleting backup:', error);
            setErrorMessage('❌ שגיאה במחיקת הגיבוי');
        }
    };

    const deleteOldBackups = async () => {
        if (!confirm('⚠️ פעולה זו תמחק את כל הגיבויים שלפני חודש!\n\nהאם אתה בטוח?')) {
            return;
        }

        // 🔥 אישור נוסף למנהל
        const adminConfirm = prompt('🔐 אישור מנהל נדרש!\n\nהקלד "מחק הכל" כדי לאשר מחיקת כל הגיבויים הישנים:');
        if (adminConfirm !== 'מחק הכל') {
            setErrorMessage('❌ המחיקה בוטלה - קוד אישור שגוי');
            return;
        }

        try {
            const oneMonthAgo = new Date();
            oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
            
            const oldBackups = backups.filter(b => {
                const backupDate = new Date(b.created_date);
                return backupDate < oneMonthAgo;
            });

            let deletedCount = 0;
            for (const backup of oldBackups) {
                try {
                    await base44.entities.SystemBackup.delete(backup.id);
                    deletedCount++;
                } catch (error) {
                    console.error(`Error deleting backup ${backup.id}:`, error);
                }
            }

            setMessage(`✅ נמחקו ${deletedCount} גיבויים ישנים!`);
            setShowOldBackupsWarning(false);
            setOldBackupsCount(0);
            loadBackups();
            
            // שליחת מייל למנהל
            try {
                await base44.integrations.Core.SendEmail({
                    to: 'merkaznofah@gmail.com',
                    subject: `🗑️ ${deletedCount} גיבויים ישנים נמחקו`,
                    body: `מחיקה המונית של גיבויים ישנים\n\nכמות גיבויים שנמחקו: ${deletedCount}\nזמן מחיקה: ${new Date().toLocaleString('he-IL')}\n\nנמחקו כל הגיבויים שלפני חודש מהיום.`
                });
            } catch (e) {
                console.error('Error sending bulk deletion email:', e);
            }
        } catch (error) {
            console.error('Error deleting old backups:', error);
            setErrorMessage('❌ שגיאה במחיקת גיבויים ישנים');
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Database className="w-6 h-6 text-blue-600" />
                    מערכת גיבוי אוטומטי
                </CardTitle>
            </CardHeader>

            <CardContent className="space-y-6">
                {/* 🔥🔥🔥 אזהרת גיבויים ישנים */}
                {showOldBackupsWarning && oldBackupsCount > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-gradient-to-r from-orange-50 to-red-50 border-3 border-orange-400 rounded-xl p-6 shadow-lg"
                    >
                        <div className="flex items-start gap-4">
                            <AlertCircle className="w-8 h-8 text-orange-600 shrink-0 mt-1" />
                            <div className="flex-1">
                                <h3 className="font-bold text-xl text-orange-900 mb-2">
                                    ⚠️ קיימים {oldBackupsCount} גיבויים ישנים שלא רלוונטיים!
                                </h3>
                                <p className="text-orange-800 mb-4">
                                    גיבויים אלו הם מלפני חודש ומעלה. מומלץ למחוק אותם כדי לפנות מקום במערכת.
                                </p>
                                <div className="flex gap-3">
                                    <Button
                                        onClick={deleteOldBackups}
                                        className="bg-red-600 hover:bg-red-700 text-white font-bold"
                                    >
                                        <Trash2 className="w-4 h-4 mr-2" />
                                        מחק {oldBackupsCount} גיבויים ישנים
                                    </Button>
                                    <Button
                                        onClick={() => setShowOldBackupsWarning(false)}
                                        variant="outline"
                                        className="border-orange-600 text-orange-600 hover:bg-orange-50"
                                    >
                                        התעלם להיום
                                    </Button>
                                </div>
                                <p className="text-xs text-orange-700 mt-3">
                                    💡 גיבויים ישנים: {oldBackupsCount} | גיבויים מחודש אחרון: {backups.length - oldBackupsCount}
                                </p>
                            </div>
                        </div>
                    </motion.div>
                )}

                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <h3 className="font-semibold text-green-900 mb-2">✅ גיבוי יומי אוטומטי פעיל</h3>
                    <p className="text-sm text-green-800 mb-3">
                        המערכת מבצעת גיבוי אוטומטי של נתונים קריטיים (לקוחות, אפליקציות, עובדים, מכירות ולידים) כל יום.
                    </p>
                    {lastDailyBackup && (
                        <div className="bg-white rounded p-2 text-sm">
                            <strong>גיבוי יומי אחרון:</strong> {new Date(lastDailyBackup).toLocaleString('he-IL')}
                        </div>
                    )}
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h3 className="font-semibold text-blue-900 mb-2">🔄 עדכון סטטוס יומי פעיל</h3>
                    <p className="text-sm text-blue-800 mb-3">
                        המערכת בודקת ומעדכנת אוטומטית את סטטוס הלקוחות כל יום. זה כולל בדיקת תוקף מנויים ועדכון סטטוס בהתאם.
                    </p>
                    {lastStatusUpdate && (
                        <div className="bg-white rounded p-2 text-sm">
                            <strong>עדכון אחרון:</strong> {new Date(lastStatusUpdate).toLocaleString('he-IL')}
                        </div>
                    )}
                </div>

                <div className="space-y-2">
                    <Button
                        onClick={performDailyBackup}
                        className="w-full bg-green-600 hover:bg-green-700"
                        disabled={isCreating}
                    >
                        <Save className="w-4 h-4 mr-2" />
                        הרץ גיבוי יומי ידני עכשיו
                    </Button>
                    
                    <Button
                        onClick={performDailyStatusUpdate}
                        className="w-full bg-blue-600 hover:bg-blue-700"
                        disabled={isCreating}
                    >
                        <RefreshCw className="w-4 h-4 mr-2" />
                        הרץ עדכון סטטוס ידני עכשיו
                    </Button>
                </div>

                {/* כפתור יצירת גיבוי */}
                <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="font-bold text-lg flex items-center gap-2">
                                <Play className="w-5 h-5 text-blue-600" />
                                צור גיבוי מלא עכשיו
                            </h3>
                            <p className="text-sm text-gray-600 mt-1">
                                גיבוי מלא של כל הנתונים כולל לקוחות, אפליקציות, עובדים, מכירות, תמונות והגדרות
                            </p>
                        </div>
                        <Button
                            onClick={createFullBackup}
                            disabled={isCreating}
                            className="bg-blue-600 hover:bg-blue-700 text-white"
                        >
                            {isCreating ? (
                                <>
                                    <Clock className="w-5 h-5 mr-2 animate-spin" />
                                    יוצר גיבוי...
                                </>
                            ) : (
                                <>
                                    <Play className="w-5 h-5 mr-2" />
                                    צור גיבוי עכשיו
                                </>
                            )}
                        </Button>
                    </div>

                    {progress && (
                        <div className="bg-white rounded-lg p-3 mt-4">
                            <p className="text-sm font-medium text-gray-700">{progress}</p>
                        </div>
                    )}
                </div>

                {/* טיפ חשוב */}
                <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
                        <div className="text-sm text-yellow-800">
                            <p className="font-bold mb-1">💡 טיפס חשוב:</p>
                            <ul className="list-disc pr-5 space-y-1">
                                <li>הקפד לגבות מידי לפני שינויים גדולים במערכת</li>
                                <li>שמור גיבויים חוללים במקום בטוח (Google Drive / מקלון USB)</li>
                                <li>הורד גיבויים למחשב שלך למשחק שלל</li>
                            </ul>
                        </div>
                    </div>
                </div>

                {/* רשימת גיבויים */}
                <div>
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-lg flex items-center gap-2">
                            <FileCode className="w-5 h-5 text-gray-600" />
                            גיבויים קיימים ({backups.length})
                        </h3>
                        
                        {oldBackupsCount > 0 && (
                            <Badge className="bg-orange-100 text-orange-800 font-bold">
                                {oldBackupsCount} גיבויים ישנים
                            </Badge>
                        )}
                    </div>

                    <div className="space-y-4">
                        {backups.map((backup) => {
                            const backupDate = new Date(backup.created_date);
                            const oneMonthAgo = new Date();
                            oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
                            const isOld = backupDate < oneMonthAgo;

                            return (
                                <Card key={backup.id} className={`bg-white border-2 ${isOld ? 'border-orange-300 bg-orange-50/30' : ''}`}>
                                    <CardContent className="p-4">
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-2">
                                                    {isOld ? (
                                                        <AlertCircle className="w-5 h-5 text-orange-600" />
                                                    ) : (
                                                        <CheckCircle className="w-5 h-5 text-green-600" />
                                                    )}
                                                    <h4 className="font-bold text-lg">{backup.backup_name}</h4>
                                                    {isOld && (
                                                        <Badge className="bg-orange-200 text-orange-900 text-xs mr-2">
                                                            ישן - מעל חודש
                                                        </Badge>
                                                    )}
                                                </div>
                                                
                                                <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                                                    <div className="flex items-center gap-2">
                                                        <Clock className="w-4 h-4 text-gray-500" />
                                                        <span className="text-gray-600">
                                                            {new Date(backup.created_date).toLocaleString('he-IL')}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Database className="w-4 h-4 text-gray-500" />
                                                        <span className="text-gray-600">
                                                            {backup.records_count} רשומות
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Package className="w-4 h-4 text-gray-500" />
                                                        <span className="text-gray-600">
                                                            {backup.backup_type === 'full_system' ? 'גיבוי מלא' :
                                                            backup.backup_type === 'daily_automatic' ? 'גיבוי יומי אוטומטי' :
                                                            backup.backup_type}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <HardDrive className="w-4 h-4 text-gray-500" />
                                                        <span className="text-gray-600">
                                                            {(backup.file_size / 1024 / 1024).toFixed(2)} MB
                                                        </span>
                                                    </div>
                                                </div>

                                                {backup.backup_notes && (
                                                    <div className="bg-gray-50 rounded-lg p-3">
                                                        <p className="text-sm text-gray-700 whitespace-pre-wrap">
                                                            {backup.backup_notes}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex flex-col gap-2 mr-4">
                                                <Button
                                                    onClick={() => downloadExistingBackup(backup)}
                                                    className="bg-green-600 hover:bg-green-700 text-white"
                                                    size="sm"
                                                >
                                                    <Download className="w-4 h-4 mr-2" />
                                                    הורד למחשב
                                                </Button>
                                                
                                                <Button
                                                    onClick={() => restoreBackup(backup)}
                                                    variant="outline"
                                                    className="border-blue-600 text-blue-600 hover:bg-blue-50"
                                                    size="sm"
                                                >
                                                    <Upload className="w-4 h-4 mr-2" />
                                                    שחזר
                                                </Button>
                                                
                                                <Button
                                                    onClick={() => deleteBackup(backup.id, backup.backup_name)}
                                                    variant="outline"
                                                    className={`${isOld ? 'border-orange-600 text-orange-600 hover:bg-orange-50' : 'border-red-600 text-red-600 hover:bg-red-50'}`}
                                                    size="sm"
                                                >
                                                    <Trash2 className="w-4 h-4 mr-2" />
                                                    מחק
                                                </Button>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}

                        {backups.length === 0 && (
                            <div className="text-center py-12 bg-gray-50 rounded-xl">
                                <Database className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                                <p className="text-gray-500">אין גיבויים במערכת</p>
                                <p className="text-sm text-gray-400 mt-1">לחץ על "צור גיבוי עכשיו" ליצירת גיבוי ראשון</p>
                            </div>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
