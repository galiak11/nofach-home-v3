
import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { 
    Database, Download, RotateCcw, Trash2, FileDown, 
    AlertTriangle, CheckCircle, Loader2, Save, Clock,
    FileText, Users, UserCheck, Activity, FileSpreadsheet, History
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function StatusBackupManager({ setMessage, setErrorMessage }) {
    const [backups, setBackups] = useState([]);
    const [importHistory, setImportHistory] = useState([]);
    const [restoreLogs, setRestoreLogs] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [backupName, setBackupName] = useState('');
    const [backupNotes, setBackupNotes] = useState('');

    useEffect(() => {
        loadBackups();
        loadImportHistory();
        loadRestoreLogs();
    }, []);

    const loadBackups = async () => {
        try {
            setIsLoading(true);
            const backupsList = await base44.entities.StatusBackup.list('-created_date');
            setBackups(backupsList);
        } catch (error) {
            console.error('Error loading backups:', error);
            setErrorMessage('שגיאה בטעינת גיבויים');
        } finally {
            setIsLoading(false);
        }
    };

    const loadImportHistory = async () => {
        try {
            const history = await base44.entities.BulkLeadImport.list('-created_date', 20);
            setImportHistory(history);
        } catch (error) {
            console.error('Error loading import history:', error);
        }
    };

    const loadRestoreLogs = async () => {
        try {
            const logs = await base44.entities.RestoreLog.list('-created_date', 10);
            setRestoreLogs(logs);
        } catch (error) {
            console.error('Error loading restore logs:', error);
        }
    };

    const createBackup = async () => {
        if (!backupName.trim()) {
            setErrorMessage('נא להזין שם לגיבוי');
            return;
        }

        setIsCreating(true);

        try {
            const [newLeads, oldLeads, clients, employees] = await Promise.all([
                base44.entities.NewLead.list(),
                base44.entities.Lead?.list() || Promise.resolve([]),
                base44.entities.Client.list(),
                base44.entities.Employee.list()
            ]);

            const allLeads = [
                ...newLeads.map(l => ({ ...l, lead_source: 'new' })),
                ...(oldLeads || []).map(l => ({ ...l, lead_source: 'old' }))
            ];

            const backupData = {
                new_leads: newLeads.map(l => ({
                    id: l.id,
                    full_name: l.full_name,
                    phone: l.phone,
                    email: l.email,
                    status: l.status,
                    interested_in: l.interested_in,
                    conversation_summary: l.conversation_summary,
                    handling_employee_id: l.handling_employee_id,
                    handling_employee_name: l.handling_employee_name,
                    notes: l.notes,
                    converted_to_client: l.converted_to_client,
                    converted_client_id: l.converted_client_id,
                    converted_date: l.converted_date,
                    callback_at: l.callback_at,
                    callback_ack: l.callback_ack,
                    temp_trial_used: l.temp_trial_used,
                    last_temp_link_sent: l.last_temp_link_sent,
                    temp_links_sent_count: l.temp_links_sent_count,
                    created_date: l.created_date,
                    updated_date: l.updated_date
                })),
                old_leads: (oldLeads || []).map(l => ({
                    id: l.id,
                    full_name: l.full_name,
                    phone: l.phone,
                    email: l.email,
                    status: l.status,
                    source: l.source,
                    notes: l.notes,
                    created_date: l.created_date,
                    updated_date: l.updated_date
                })),
                clients: clients.map(c => ({
                    id: c.id,
                    username: c.username,
                    full_name: c.full_name,
                    email: c.email,
                    phone: c.phone,
                    company: c.company,
                    status: c.status,
                    subscription_type: c.subscription_type,
                    subscription_start_date: c.subscription_start_date,
                    subscription_end_date: c.subscription_end_date,
                    original_subscription_type: c.original_subscription_type,
                    allowed_apps: c.allowed_apps,
                    selected_basic_apps: c.selected_basic_apps,
                    basic_apps_locked: c.basic_apps_locked,
                    lifetime_courses: c.lifetime_courses,
                    course_permissions: c.course_permissions,
                    temp_trial_used: c.temp_trial_used,
                    admin_notes: c.admin_notes,
                    registration_date: c.registration_date,
                    last_login: c.last_login,
                    received_5_month_extension: c.received_5_month_extension,
                    extension_history: c.extension_history
                })),
                employees: employees.map(e => ({
                    id: e.id,
                    username: e.username,
                    full_name: e.full_name,
                    email: e.email,
                    phone: e.phone,
                    role: e.role,
                    status: e.status,
                    is_authorized_admin: e.is_authorized_admin,
                    permissions: e.permissions,
                    fixed_commission_amount: e.fixed_commission_amount,
                    commission_percentage: e.commission_percentage,
                    notes_employee: e.notes_employee,
                    last_login: e.last_login
                }))
            };

            const backupJson = JSON.stringify(backupData);
            const sizeKB = (new Blob([backupJson]).size / 1024).toFixed(2);

            await base44.entities.StatusBackup.create({
                backup_name: backupName.trim(),
                backup_type: 'full_snapshot',
                created_by_admin_id: 'admin',
                created_by_admin_name: 'מנהל מערכת',
                backup_data: backupJson,
                leads_count: allLeads.length,
                clients_count: clients.length,
                employees_count: employees.length,
                total_records: allLeads.length + clients.length + employees.length,
                backup_size_kb: parseFloat(sizeKB),
                notes: backupNotes.trim() || '',
                is_auto: false
            });

            setMessage(`✅ הגיבוי "${backupName}" נוצר בהצלחה!\n\n📊 סטטיסטיקה:\n🔹 לידים חדשים: ${newLeads.length}\n🔹 לידים ישנים: ${oldLeads.length}\n🔹 לקוחות: ${clients.length}\n🔹 עובדים: ${employees.length}\n\n💾 גודל: ${sizeKB} KB`);

            setBackupName('');
            setBackupNotes('');
            setShowCreateForm(false);
            loadBackups();

        } catch (error) {
            console.error('Error creating backup:', error);
            setErrorMessage(`שגיאה ביצירת גיבוי: ${error.message || 'נסה שוב'}`);
        } finally {
            setIsCreating(false);
        }
    };

    const downloadBackupWithSheets = async (backup) => {
        setIsDownloading(true);
        
        try {
            const backupData = JSON.parse(backup.backup_data);

            const createFullCSV = (data, sheetName) => {
                if (!data || data.length === 0) {
                    return `"${sheetName}"\n"אין נתונים"`;
                }

                const allFields = new Set();
                data.forEach(item => {
                    Object.keys(item).forEach(key => allFields.add(key));
                });

                const headers = Array.from(allFields);
                const rows = [`"${sheetName}"\n`, headers.join(',')];

                data.forEach(item => {
                    const values = headers.map(h => {
                        let val = item[h];
                        if (val === null || val === undefined) val = '';
                        if (typeof val === 'object') val = JSON.stringify(val);
                        if (typeof val === 'boolean') val = val ? 'כן' : 'לא';
                        val = String(val).replace(/"/g, '""');
                        return `"${val}"`;
                    });
                    rows.push(values.join(','));
                });
                return rows.join('\n');
            };

            const downloadCSV = (content, filename) => {
                const blob = new Blob(['\ufeff' + content], { type: 'text/csv;charset=utf-8;' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = filename;
                link.click();
                setTimeout(() => URL.revokeObjectURL(link.href), 100);
            };

            const timestamp = new Date(backup.created_date).toISOString().split('T')[0];
            
            const allClients = backupData.clients || [];
            downloadCSV(
                createFullCSV(allClients, 'כל הלקוחות - גיבוי מלא'),
                `CUSTOMERS_FULL_${timestamp}.csv`
            );

            const allEmployees = backupData.employees || [];
            downloadCSV(
                createFullCSV(allEmployees, 'כל העובדים - גיבוי מלא'),
                `EMPLOYEES_FULL_${timestamp}.csv`
            );

            const allNewLeads = backupData.new_leads || [];
            downloadCSV(
                createFullCSV(allNewLeads, 'כל הלידים החדשים - גיבוי מלא'),
                `LEADS_NEW_FULL_${timestamp}.csv`
            );

            const allOldLeads = backupData.old_leads || [];
            if (allOldLeads.length > 0) {
                downloadCSV(
                    createFullCSV(allOldLeads, 'כל הלידים הישנים - גיבוי מלא'),
                    `LEADS_OLD_FULL_${timestamp}.csv`
                );
            }

            setMessage(`✅ הגיבוי המלא הורד בהצלחה!\n\n📊 נתונים שהורדו:\n🔹 ${allClients.length} לקוחות (כל השדות)\n🔹 ${allEmployees.length} עובדים (כל השדות)\n🔹 ${allNewLeads.length} לידים חדשים (כל השדות)\n🔹 ${allOldLeads.length} לידים ישנים (כל השדות)\n\n💾 הורדו ${allOldLeads.length > 0 ? 4 : 3} קבצי CSV מלאים\n\n💡 כל קובץ כולל את כל השדות מבסיס הנתונים`);

        } catch (error) {
            console.error('Error downloading backup:', error);
            setErrorMessage(`שגיאה בהורדת הגיבוי: ${error.message}`);
        } finally {
            setIsDownloading(false);
        }
    };

    const restoreBackup = async (backup) => {
        const confirmMsg = `⚠️ שחזור גיבוי\n\nהשחזור יעדכן את נתוני הסטטוסים והפרטים ללידים/לקוחות/עובדים לפי הגיבוי:\n\n"${backup.backup_name}"\nמתאריך: ${new Date(backup.created_date).toLocaleString('he-IL')}\n\n📊 הגיבוי כולל:\n🔹 ${backup.leads_count} לידים\n🔹 ${backup.clients_count} לקוחות\n🔹 ${backup.employees_count} עובדים\n\n⚠️ שים לב:\n✅ רשומות קיימות יעודכנו\n✅ רשומות חדשות (שנוצרו אחרי הגיבוי) יישארו ללא שינוי\n❌ לא תבוצע מחיקה של נתונים\n\nהאם להמשיך?`;

        if (!window.confirm(confirmMsg)) return;

        setIsRestoring(true);

        try {
            const backupData = JSON.parse(backup.backup_data);

            let newLeadsRestored = 0;
            let oldLeadsRestored = 0;
            let clientsRestored = 0;
            let employeesRestored = 0;

            for (const lead of (backupData.new_leads || [])) {
                try {
                    const existingLeads = await base44.entities.NewLead.filter({ id: lead.id });
                    if (existingLeads && existingLeads.length > 0) {
                        await base44.entities.NewLead.update(lead.id, {
                            status: lead.status,
                            full_name: lead.full_name,
                            phone: lead.phone,
                            email: lead.email,
                            interested_in: lead.interested_in,
                            conversation_summary: lead.conversation_summary,
                            handling_employee_id: lead.handling_employee_id,
                            handling_employee_name: lead.handling_employee_name,
                            notes: lead.notes,
                            converted_to_client: lead.converted_to_client,
                            converted_client_id: lead.converted_client_id,
                            converted_date: lead.converted_date,
                            callback_at: lead.callback_at,
                            callback_ack: lead.callback_ack,
                            temp_trial_used: lead.temp_trial_used
                        });
                        newLeadsRestored++;
                    }
                } catch (e) {
                    console.error('Error restoring new lead:', lead.id, e);
                }
            }

            for (const lead of (backupData.old_leads || [])) {
                try {
                    if (base44.entities.Lead) {
                        const existingLeads = await base44.entities.Lead.filter({ id: lead.id });
                        if (existingLeads && existingLeads.length > 0) {
                            await base44.entities.Lead.update(lead.id, {
                                status: lead.status,
                                full_name: lead.full_name,
                                phone: lead.phone,
                                email: lead.email,
                                source: lead.source,
                                notes: lead.notes
                            });
                            oldLeadsRestored++;
                        }
                    }
                } catch (e) {
                    console.error('Error restoring old lead:', lead.id, e);
                }
            }

            for (const client of (backupData.clients || [])) {
                try {
                    const existingClients = await base44.entities.Client.filter({ id: client.id });
                    if (existingClients && existingClients.length > 0) {
                        await base44.entities.Client.update(client.id, {
                            status: client.status,
                            subscription_type: client.subscription_type,
                            subscription_start_date: client.subscription_start_date,
                            subscription_end_date: client.subscription_end_date,
                            original_subscription_type: client.original_subscription_type,
                            full_name: client.full_name,
                            email: client.email,
                            phone: client.phone,
                            company: client.company,
                            allowed_apps: client.allowed_apps,
                            selected_basic_apps: client.selected_basic_apps,
                            basic_apps_locked: client.basic_apps_locked,
                            lifetime_courses: client.lifetime_courses,
                            course_permissions: client.course_permissions,
                            temp_trial_used: client.temp_trial_used,
                            admin_notes: client.admin_notes,
                            received_5_month_extension: client.received_5_month_extension,
                            extension_history: client.extension_history
                        });
                        clientsRestored++;
                    }
                } catch (e) {
                    console.error('Error restoring client:', client.id, e);
                }
            }

            for (const employee of (backupData.employees || [])) {
                try {
                    const existingEmployees = await base44.entities.Employee.filter({ id: employee.id });
                    if (existingEmployees && existingEmployees.length > 0) {
                        await base44.entities.Employee.update(employee.id, {
                            status: employee.status,
                            full_name: employee.full_name,
                            email: employee.email,
                            phone: employee.phone,
                            role: employee.role,
                            is_authorized_admin: employee.is_authorized_admin,
                            permissions: employee.permissions,
                            fixed_commission_amount: employee.fixed_commission_amount,
                            commission_percentage: employee.commission_percentage,
                            notes_employee: employee.notes_employee
                        });
                        employeesRestored++;
                    }
                } catch (e) {
                    console.error('Error restoring employee:', employee.id, e);
                }
            }

            await base44.entities.RestoreLog.create({
                backup_id: backup.id,
                backup_name: backup.backup_name,
                restored_by_admin_id: 'admin',
                restored_by_admin_name: 'מנהל מערכת',
                restore_type: 'full',
                leads_restored: newLeadsRestored + oldLeadsRestored,
                clients_restored: clientsRestored,
                employees_restored: employeesRestored,
                total_restored: newLeadsRestored + oldLeadsRestored + clientsRestored + employeesRestored,
                restore_status: 'success',
                notes: `לידים חדשים: ${newLeadsRestored}, לידים ישנים: ${oldLeadsRestored}`
            });

            setMessage(`✅ שחזור הושלם!\n\n📊 סטטיסטיקה:\n🔹 לידים חדשים: ${newLeadsRestored}\n🔹 לידים ישנים: ${oldLeadsRestored}\n🔹 לקוחות: ${clientsRestored}\n🔹 עובדים: ${employeesRestored}`);

            loadRestoreLogs();

        } catch (error) {
            console.error('Error restoring backup:', error);
            
            try {
                await base44.entities.RestoreLog.create({
                    backup_id: backup.id,
                    backup_name: backup.backup_name,
                    restored_by_admin_id: 'admin',
                    restored_by_admin_name: 'מנהל מערכת',
                    restore_type: 'full',
                    restore_status: 'failed',
                    error_message: error.message || 'שגיאה לא ידועה'
                });
            } catch (e) {}

            setErrorMessage(`שגיאה בשחזור: ${error.message || 'נסה שוב'}`);
        } finally {
            setIsRestoring(false);
        }
    };

    const deleteBackup = async (backupId, backupName) => {
        if (!window.confirm(`❌ האם למחוק את הגיבוי "${backupName}"?\n\nפעולה זו בלתי הפיכה!`)) {
            return;
        }

        try {
            await base44.entities.StatusBackup.delete(backupId);
            setMessage(`✅ הגיבוי "${backupName}" נמחק בהצלחה`);
            loadBackups();
        } catch (error) {
            console.error('Error deleting backup:', error);
            setErrorMessage('שגיאה במחיקת הגיבוי');
        }
    };

    const deleteImportHistory = async (importId, fileName) => {
        if (!window.confirm(`❌ האם למחוק את רישום הייבוא "${fileName}"?\n\nפעולה זו בלתי הפיכה!`)) {
            return;
        }

        try {
            await base44.entities.BulkLeadImport.delete(importId);
            setMessage(`✅ רישום הייבוא נמחק בהצלחה`);
            loadImportHistory();
        } catch (error) {
            console.error('Error deleting import history:', error);
            setErrorMessage('שגיאה במחיקת הרישום');
        }
    };

    const downloadImportCSV = (importRecord) => {
        try {
            const leadsData = JSON.parse(importRecord.leads_data);
            const csvHeader = 'שם מלא,טלפון,מייל,דף,ביטחון\n';
            const csvRows = leadsData.map(lead =>
                `"${lead.full_name}","${lead.phone}","${lead.email || ''}",${lead.page_number},${Math.round(lead.confidence * 100)}%`
            ).join('\n');
            
            const csv = csvHeader + csvRows;
            const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `${importRecord.file_name.replace('.pdf', '')}_${new Date(importRecord.created_date).toISOString().slice(0, 10)}.csv`;
            link.click();
            
            setMessage('✅ הקובץ יוצא בהצלחה!');
        } catch (error) {
            setErrorMessage('❌ שגיאה בייצוא הקובץ');
        }
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <Database className="w-6 h-6 text-blue-600" />
                            מערכת גיבוי ושחזור סטטוסים
                        </CardTitle>
                        <Button
                            onClick={() => setShowCreateForm(!showCreateForm)}
                            className="bg-green-600 hover:bg-green-700"
                        >
                            <Save className="w-4 h-4 mr-2" />
                            צור גיבוי חדש
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <Alert className="bg-blue-50 border-blue-200">
                        <Database className="w-4 h-4 text-blue-600" />
                        <AlertDescription className="text-blue-800">
                            <strong>גיבוי מלא עם לשוניות (Sheets):</strong>
                            <ul className="list-disc list-inside mt-2 text-sm space-y-1">
                                <li>שמירת תמונת מצב של כל הלידים (חדשים+ישנים), לקוחות ועובדים</li>
                                <li>הורדה למחשב: מספר קבצי CSV (כל קובץ = ישות עם כל השדות)</li>
                                <li>כל פעולה מתועדת בלוג מערכת</li>
                            </ul>
                        </AlertDescription>
                    </Alert>

                    <AnimatePresence>
                        {showCreateForm && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="mt-4"
                            >
                                <Card className="bg-gray-50">
                                    <CardContent className="p-4 space-y-4">
                                        <div>
                                            <Label htmlFor="backup-name">שם הגיבוי *</Label>
                                            <Input
                                                id="backup-name"
                                                value={backupName}
                                                onChange={(e) => setBackupName(e.target.value)}
                                                placeholder={`גיבוי ${new Date().toLocaleDateString('he-IL')}`}
                                                disabled={isCreating}
                                            />
                                        </div>

                                        <div>
                                            <Label htmlFor="backup-notes">הערות (אופציונלי)</Label>
                                            <Textarea
                                                id="backup-notes"
                                                value={backupNotes}
                                                onChange={(e) => setBackupNotes(e.target.value)}
                                                placeholder="סיבת הגיבוי, הערות מיוחדות..."
                                                rows={3}
                                                disabled={isCreating}
                                            />
                                        </div>

                                        <div className="flex gap-2">
                                            <Button
                                                onClick={createBackup}
                                                disabled={isCreating || !backupName.trim()}
                                                className="bg-green-600 hover:bg-green-700"
                                            >
                                                {isCreating ? (
                                                    <>
                                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                        יוצר גיבוי...
                                                    </>
                                                ) : (
                                                    <>
                                                        <Database className="w-4 h-4 mr-2" />
                                                        צור גיבוי עכשיו
                                                    </>
                                                )}
                                            </Button>
                                            <Button
                                                onClick={() => {
                                                    setShowCreateForm(false);
                                                    setBackupName('');
                                                    setBackupNotes('');
                                                }}
                                                variant="outline"
                                                disabled={isCreating}
                                            >
                                                ביטול
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </CardContent>
            </Card>

            {/* היסטוריית ייבואי PDF */}
            {importHistory.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <History className="w-6 h-6 text-purple-600" />
                            היסטוריית ייבואי PDF ({importHistory.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            {importHistory.map((item) => (
                                <motion.div
                                    key={item.id}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="border rounded-lg p-4 bg-white hover:shadow-md transition-shadow"
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-2">
                                                <FileText className="w-5 h-5 text-purple-600" />
                                                <h4 className="font-bold">{item.file_name}</h4>
                                                <Badge className={`
                                                    ${item.import_status === 'completed' ? 'bg-green-100 text-green-800' :
                                                    item.import_status === 'failed' ? 'bg-red-100 text-red-800' :
                                                    'bg-yellow-100 text-yellow-800'}
                                                `}>
                                                    {item.import_status}
                                                </Badge>
                                            </div>
                                            
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm mb-2">
                                                <div>📊 נמצאו: {item.total_leads_found}</div>
                                                <div>✅ יובאו: {item.leads_imported}</div>
                                                <div>📄 דפים: {item.total_pages}</div>
                                                <div>⏱️ {item.processing_time_seconds}s</div>
                                            </div>

                                            <div className="text-xs text-gray-500 flex items-center gap-1">
                                                <Clock className="w-3 h-3" />
                                                {new Date(item.created_date).toLocaleString('he-IL')}
                                                <span className="mr-2">• {item.imported_by}</span>
                                            </div>

                                            {item.notes && (
                                                <div className="mt-2 text-sm text-gray-600 bg-gray-50 p-2 rounded">
                                                    📝 {item.notes}
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex flex-col gap-2 mr-4">
                                            <Button
                                                onClick={() => downloadImportCSV(item)}
                                                size="sm"
                                                variant="outline"
                                                className="text-blue-600 border-blue-300"
                                            >
                                                <Download className="w-4 h-4 mr-1" />
                                                ייצא CSV
                                            </Button>
                                            <Button
                                                onClick={() => deleteImportHistory(item.id, item.file_name)}
                                                size="sm"
                                                variant="outline"
                                                className="text-red-600"
                                            >
                                                <Trash2 className="w-4 h-4 mr-1" />
                                                מחק
                                            </Button>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <FileText className="w-6 h-6 text-blue-600" />
                        גיבויים קיימים ({backups.length})
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="text-center py-8">
                            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-blue-600" />
                            <p className="text-gray-600">טוען גיבויים...</p>
                        </div>
                    ) : backups.length === 0 ? (
                        <Alert>
                            <AlertTriangle className="w-4 h-4" />
                            <AlertDescription>אין גיבויים במערכת. צור גיבוי ראשון כדי להתחיל.</AlertDescription>
                        </Alert>
                    ) : (
                        <div className="space-y-3">
                            {backups.map((backup) => (
                                <motion.div
                                    key={backup.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="border rounded-lg p-4 bg-white hover:shadow-md transition-shadow"
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-2">
                                                <Database className="w-5 h-5 text-blue-600" />
                                                <h4 className="font-bold text-lg">{backup.backup_name}</h4>
                                            </div>
                                            
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm mb-2">
                                                <div className="flex items-center gap-1">
                                                    <Users className="w-4 h-4 text-green-600" />
                                                    <span>{backup.leads_count} לידים</span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <UserCheck className="w-4 h-4 text-blue-600" />
                                                    <span>{backup.clients_count} לקוחות</span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <Activity className="w-4 h-4 text-purple-600" />
                                                    <span>{backup.employees_count} עובדים</span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <FileDown className="w-4 h-4 text-gray-600" />
                                                    <span>{backup.backup_size_kb} KB</span>
                                                </div>
                                            </div>

                                            <div className="text-xs text-gray-500 flex items-center gap-1">
                                                <Clock className="w-3 h-3" />
                                                {new Date(backup.created_date).toLocaleString('he-IL')}
                                                <span className="mr-2">• {backup.created_by_admin_name}</span>
                                            </div>

                                            {backup.notes && (
                                                <div className="mt-2 text-sm text-gray-600 bg-gray-50 p-2 rounded">
                                                    📝 {backup.notes}
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex flex-col gap-2 mr-4">
                                            <Button
                                                onClick={() => downloadBackupWithSheets(backup)}
                                                size="sm"
                                                disabled={isDownloading}
                                                className="bg-blue-600 hover:bg-blue-700 text-white"
                                            >
                                                {isDownloading ? (
                                                    <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                                                ) : (
                                                    <FileSpreadsheet className="w-4 h-4 mr-1" />
                                                )}
                                                הורד גיבוי מלא
                                            </Button>

                                            <Button
                                                onClick={() => restoreBackup(backup)}
                                                size="sm"
                                                disabled={isRestoring}
                                                className="bg-orange-600 hover:bg-orange-700"
                                            >
                                                {isRestoring ? (
                                                    <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                                                ) : (
                                                    <RotateCcw className="w-4 h-4 mr-1" />
                                                )}
                                                שחזר
                                            </Button>

                                            <Button
                                                onClick={() => deleteBackup(backup.id, backup.backup_name)}
                                                size="sm"
                                                variant="outline"
                                                className="text-red-600"
                                            >
                                                <Trash2 className="w-4 h-4 mr-1" />
                                                מחק
                                            </Button>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {restoreLogs.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <RotateCcw className="w-6 h-6 text-orange-600" />
                            היסטוריית שחזורים (10 אחרונים)
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            {restoreLogs.map((log) => (
                                <div
                                    key={log.id}
                                    className={`p-3 rounded-lg border text-sm ${
                                        log.restore_status === 'success'
                                            ? 'bg-green-50 border-green-200'
                                            : log.restore_status === 'partial'
                                            ? 'bg-yellow-50 border-yellow-200'
                                            : 'bg-red-50 border-red-200'
                                    }`}
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-1">
                                                {log.restore_status === 'success' ? (
                                                    <CheckCircle className="w-4 h-4 text-green-600" />
                                                ) : (
                                                    <AlertTriangle className="w-4 h-4 text-red-600" />
                                                )}
                                                <span className="font-semibold">{log.backup_name}</span>
                                            </div>
                                            <div className="text-xs text-gray-600">
                                                {new Date(log.created_date).toLocaleString('he-IL')} • {log.restored_by_admin_name}
                                            </div>
                                            <div className="text-xs mt-1">
                                                שוחזרו: {log.leads_restored} לידים, {log.clients_restored} לקוחות, {log.employees_restored} עובדים
                                            </div>
                                            {log.notes && (
                                                <div className="text-xs text-gray-600 mt-1">
                                                    📝 {log.notes}
                                                </div>
                                            )}
                                            {log.error_message && (
                                                <div className="text-xs text-red-600 mt-1">
                                                    ❌ {log.error_message}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
