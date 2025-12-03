import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
    UserPlus, Phone, Mail, FileText, Clock, CheckCircle, Edit2, Trash2,
    AlertTriangle, X, Search, Filter, Users, Bell, XCircle, Plus,
    Upload, ImageIcon, Loader2, Send, ChevronDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const STATUS = {
    IN_PROGRESS: 'in_progress',
    NOT_INTERESTED: 'not_interested',
    CALLBACK: 'callback'
};

const STATUS_LABELS = {
    [STATUS.IN_PROGRESS]: 'בתהליך',
    [STATUS.NOT_INTERESTED]: 'לא מעוניין',
    [STATUS.CALLBACK]: 'לחזור בשעה'
};

const statusMeta = {
    not_interested: {
        label: 'לא מעוניין',
        className: 'bg-red-100 text-red-800 border-red-200',
        icon: <XCircle className="w-3 h-3" />
    },
    in_progress: {
        label: 'בתהליך',
        className: 'bg-blue-100 text-blue-800 border-blue-200',
        icon: <Clock className="w-3 h-3" />
    },
    callback: {
        label: 'לחזור בשעה',
        className: 'bg-amber-100 text-amber-800 border-amber-200',
        icon: <Bell className="w-3 h-3" />
    }
};

export default function NewLeadManager({ setMessage, setErrorMessage, clearMessages }) {
    const [leads, setLeads] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterEmployee, setFilterEmployee] = useState('all');
    const [filterStatus, setFilterStatus] = useState('all');
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingLead, setEditingLead] = useState(null);

    // OCR States
    const [uploadedImage, setUploadedImage] = useState(null);
    const [isProcessingOCR, setIsProcessingOCR] = useState(false);
    const [ocrResults, setOcrResults] = useState(null);

    // Status Filter State
    const [statusFilter, setStatusFilter] = useState([]);
    const [showStatusFilter, setShowStatusFilter] = useState(false);

    // Temp Link Sending State
    const [sendingTempLinkFor, setSendingTempLinkFor] = useState(null);
    
    // Bulk Assignment States
    const [selectedLeads, setSelectedLeads] = useState([]);
    const [bulkAssignEmployee, setBulkAssignEmployee] = useState('');
    const [showBulkAssign, setShowBulkAssign] = useState(false);

    const [formData, setFormData] = useState({
        full_name: '',
        phone: '',
        email: '',
        interested_in: '',
        conversation_summary: '',
        status: STATUS.IN_PROGRESS,
        notes: '',
        handling_employee_id: '',
        handling_employee_name: '',
        callback_at: ''
    });

    useEffect(() => {
        loadData();
        const interval = setInterval(() => {
            loadData();
        }, 60000);
        return () => clearInterval(interval);
    }, []);

    const loadData = async () => {
        try {
            setIsLoading(true);
            const [newLeadsList, employeesList] = await Promise.all([
                base44.entities.NewLead.list('-created_date'),
                base44.entities.Employee.list()
            ]);
            
            setLeads(newLeadsList);

            const adminOption = {
                id: 'admin_system',
                full_name: '🔧 מנהל מערכת',
                role: 'admin',
                status: 'active'
            };

            const activeEmployees = employeesList.filter(e => e.status === 'active');
            setEmployees([adminOption, ...activeEmployees]);
        } catch (error) {
            console.error('Error loading data:', error);
            setErrorMessage('❌ שגיאה בטעינת הנתונים');
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddNewLeadWithOCR = () => {
        setEditingLead(null);
        setFormData({
            full_name: '',
            phone: '',
            email: '',
            interested_in: '',
            conversation_summary: '',
            status: STATUS.IN_PROGRESS,
            notes: '',
            handling_employee_id: '',
            handling_employee_name: '',
            callback_at: ''
        });
        handleClearImage();
        setShowEditModal(true);
    };

    const handleAddNewLead = () => {
        setEditingLead(null);
        setFormData({
            full_name: '',
            phone: '',
            email: '',
            interested_in: '',
            conversation_summary: '',
            status: STATUS.IN_PROGRESS,
            notes: '',
            handling_employee_id: '',
            handling_employee_name: '',
            callback_at: ''
        });
        handleClearImage();
        setShowEditModal(true);
    };

    const handleEdit = (lead) => {
        setEditingLead(lead);
        setFormData({
            full_name: lead.full_name || '',
            phone: lead.phone || '',
            email: lead.email || '',
            interested_in: lead.interested_in || '',
            conversation_summary: lead.conversation_summary || '',
            status: lead.status || STATUS.IN_PROGRESS,
            notes: lead.notes || '',
            handling_employee_id: lead.handling_employee_id || '',
            handling_employee_name: lead.handling_employee_name || '',
            callback_at: lead.callback_at ? new Date(lead.callback_at).toISOString().slice(0, 16) : ''
        });
        handleClearImage();
        setShowEditModal(true);
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        await validateAndProcessFile(file);
    };

    const handlePaste = async (e) => {
        const items = e.clipboardData?.items;
        if (!items) return;

        for (let i = 0; i < items.length; i++) {
            const item = items[i];

            if (item.type.indexOf('image') !== -1) {
                e.preventDefault();
                const file = item.getAsFile();
                if (file) {
                    const timestamp = new Date().getTime();
                    const pastedFile = new File([file], `clipboard-image-${timestamp}.png`, { type: file.type });
                    await validateAndProcessFile(pastedFile);
                }
                break;
            }
        }
    };

    const validateAndProcessFile = async (file) => {
        clearMessages();
        setOcrResults(null);
        setUploadedImage(null);

        if (file.size > 10 * 1024 * 1024) {
            setErrorMessage('❌ הקובץ גדול מ-10MB. אנא בחר קובץ קטן יותר.');
            return;
        }

        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/heic', 'application/pdf'];
        if (!allowedTypes.includes(file.type)) {
            setErrorMessage('❌ הקובץ שהועלה/הודבק אינו תמונה/PDF תקין. נתמכים: JPG, PNG, HEIC, PDF');
            return;
        }

        setUploadedImage(file);
        await processOCR(file);
    };

    const processOCR = async (file) => {
        try {
            setIsProcessingOCR(true);
            clearMessages();

            const fileResponse = await base44.integrations.Core.UploadFile({ file });
            const file_url = fileResponse.file_url;

            const prompt = `
אתה מערכת OCR מתקדמת. נתת לך תמונה עם פרטי לקוח.
עליך לחלץ את המידע הבא בפורמט JSON:

{
  "full_name": {"value": "שם מלא", "confidence": 0.0-1.0},
  "phone": {"value": "מספר טלפון ישראלי בפורמט 10 ספרות", "confidence": 0.0-1.0},
  "email": {"value": "כתובת אימייל תקינה", "confidence": 0.0-1.0}
}

חשוב:
- טלפון: נרמל ל-10 ספרות (052XXXXXXX), הסר רווחים/מקפים
- אימייל: ודא שזו כתובת תקינה
- confidence: דרגת ביטחון בזיהוי (0-1)
- אם שדה לא זוהה - השאר ריק עם confidence=0

החזר רק JSON תקני, ללא טקסט נוסף.
`;

            const ocrResponse = await base44.integrations.Core.InvokeLLM({
                prompt,
                file_urls: [file_url],
                response_json_schema: {
                    type: "object",
                    properties: {
                        full_name: {
                            type: "object",
                            properties: {
                                value: { type: "string" },
                                confidence: { type: "number" }
                            }
                        },
                        phone: {
                            type: "object",
                            properties: {
                                value: { type: "string" },
                                confidence: { type: "number" }
                            }
                        },
                        email: {
                            type: "object",
                            properties: {
                                value: { type: "string" },
                                confidence: { type: "number" }
                            }
                        }
                    }
                }
            });

            setOcrResults(ocrResponse);

            const lowConfidenceFields = [];
            const fieldsToUpdate = {};

            if (ocrResponse.full_name?.value) {
                if (ocrResponse.full_name.confidence < 0.6) lowConfidenceFields.push('שם מלא');
                else fieldsToUpdate.full_name = ocrResponse.full_name.value;
            }
            if (ocrResponse.phone?.value) {
                if (ocrResponse.phone.confidence < 0.6) lowConfidenceFields.push('טלפון');
                else fieldsToUpdate.phone = ocrResponse.phone.value;
            }
            if (ocrResponse.email?.value) {
                if (ocrResponse.email.confidence < 0.6) lowConfidenceFields.push('אימייל');
                else fieldsToUpdate.email = ocrResponse.email.value;
            }

            setFormData(prev => ({
                ...prev,
                full_name: fieldsToUpdate.full_name || prev.full_name,
                phone: fieldsToUpdate.phone || prev.phone,
                email: fieldsToUpdate.email || prev.email
            }));

            if (lowConfidenceFields.length > 0) {
                setMessage(`⚠️ התמונה פוענחה, אך השדות הבאים דורשים בדיקה (ביטחון נמוך): ${lowConfidenceFields.join(', ')}. אנא בדוק ותקן במידת הצורך.`);
            } else if (!ocrResponse.full_name?.value && !ocrResponse.phone?.value && !ocrResponse.email?.value) {
                setErrorMessage('❌ לא זוהו פרטים בתמונה. ניתן לערוך ידנית או לנסות שוב עם תמונה אחרת.');
            } else {
                setMessage('✅ התמונה פוענחה בהצלחה! אנא בדוק ותקן את הפרטים במידת הצורך.');
            }

        } catch (error) {
            console.error('OCR Error:', error);
            setErrorMessage('❌ שגיאה בפענוח התמונה. אנא נסה שוב או הזן את הפרטים ידנית.');
        } finally {
            setIsProcessingOCR(false);
        }
    };

    const handleClearImage = () => {
        setUploadedImage(null);
        setOcrResults(null);
        clearMessages();
        if (!editingLead) {
            setFormData(prev => ({
                ...prev,
                full_name: '',
                phone: '',
                email: ''
            }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            clearMessages();
            setIsLoading(true);

            if (formData.status === STATUS.CALLBACK) {
                if (!formData.callback_at || !formData.callback_at.trim()) {
                    setErrorMessage('⚠️ יש להזין מועד חזרה ללקוח כאשר הסטטוס הוא "לחזור בשעה"');
                    setIsLoading(false);
                    return;
                }

                const callbackDate = new Date(formData.callback_at);
                if (isNaN(callbackDate.getTime())) {
                    setErrorMessage('❌ תאריך/שעה לחזרה לא תקינים');
                    setIsLoading(false);
                    return;
                }
            }

            const isAdminAssigned = formData.handling_employee_id === 'admin_system';
            const selectedEmployee = employees.find(e => e.id === formData.handling_employee_id);

            const leadData = {
                full_name: formData.full_name,
                phone: formData.phone,
                email: formData.email,
                interested_in: formData.interested_in,
                conversation_summary: formData.conversation_summary,
                status: formData.status,
                notes: formData.notes,
                handling_employee_id: isAdminAssigned ? 'admin_system' : (formData.handling_employee_id || ''),
                handling_employee_name: isAdminAssigned ? 'מנהל מערכת' : (selectedEmployee ? selectedEmployee.full_name : formData.handling_employee_name),
                callback_at: formData.status === STATUS.CALLBACK ? formData.callback_at : null,
                callback_ack: formData.status === STATUS.CALLBACK ? false : true
            };

            if (editingLead) {
                await base44.entities.NewLead.update(editingLead.id, leadData);
                setMessage('✅ הליד עודכן בהצלחה!');
            } else {
                await base44.entities.NewLead.create(leadData);
                setMessage('✅ ליד חדש נוצר בהצלחה!');
            }

            setShowEditModal(false);
            setEditingLead(null);
            handleClearImage();
            await loadData();
        } catch (error) {
            console.error('Error saving lead:', error);
            setErrorMessage(`שגיאה בשמירת הליד: ${error.message || 'נסה שוב'}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (leadId) => {
        if (!window.confirm('❌ האם אתה בטוח שברצונך למחוק ליד זה?')) {
            return;
        }

        try {
            setIsLoading(true);
            await base44.entities.NewLead.delete(leadId);
            setMessage('✅ הליד נמחק בהצלחה');
            await loadData();
        } catch (error) {
            console.error('Error deleting lead:', error);
            setErrorMessage('שגיאה במחיקת הליד');
        } finally {
            setIsLoading(false);
        }
    };

    const handleCallbackAck = async (lead) => {
        try {
            await base44.entities.NewLead.update(lead.id, {
                callback_ack: true
            });
            setMessage('✅ סומן שחזרת ללקוח בהצלחה');
            await loadData();
        } catch (error) {
            console.error('Error acknowledging callback:', error);
            setErrorMessage('שגיאה באישור החזרה');
        }
    };

    const isCallbackDue = (lead) => {
        if (lead.status !== STATUS.CALLBACK || !lead.callback_at || lead.callback_ack) return false;
        const now = new Date();
        const callbackTime = new Date(lead.callback_at);
        return callbackTime <= now;
    };

    // 🔥 FIXED: Send Email to LEAD + WhatsApp + "Send Once Only" Logic
    const handleSendTempLink = async (lead) => {
        try {
            // 🔥 בדיקה אם כבר נשלח קישור
            if (lead.trial_link_sent) {
                const sentDate = lead.trial_link_sent_at ? new Date(lead.trial_link_sent_at) : null;
                const sentBy = lead.trial_link_sent_by_name || 'לא ידוע';
                
                setErrorMessage(
                    `⚠️ קישור זמני כבר נשלח לליד זה!\n\n` +
                    `📅 תאריך שליחה: ${sentDate ? sentDate.toLocaleString('he-IL') : 'לא ידוע'}\n` +
                    `👤 נשלח על ידי: ${sentBy}\n\n` +
                    `❌ לא ניתן לשלוח קישור נוסף.`
                );
                return;
            }

            if (!lead.email) {
                setErrorMessage('❌ אין כתובת מייל לליד זה. אנא הוסף מייל תחילה.');
                return;
            }

            setSendingTempLinkFor(lead.id);
            clearMessages();

            const token = `trial_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
            const expiresAt = new Date();
            expiresAt.setHours(expiresAt.getHours() + 48);

            await base44.entities.GeneralTrialLink.create({
                issued_by_user_id: 'admin_system',
                issued_by_role: 'admin',
                issued_by_name: 'מנהל מערכת',
                token_hash: token,
                issued_at: new Date().toISOString(),
                expires_at: expiresAt.toISOString(),
                status: 'active',
                approval_status: 'not_required',
                notes: `נשלח ללידים חדשים - ${lead.full_name} (${lead.phone})`
            });

            const magicUrl = `${window.location.origin}/MagicLogin?token=${token}&lead=${lead.id}`;

            // 🔥 שליחת מייל ישירות לליד (לא למנהל!)
            let emailSentToLead = false;
            try {
                await base44.integrations.Core.SendEmail({
                    to: lead.email,
                    subject: `🎁 קישור כניסה זמני למערכת מרכז נופך`,
                    body: `
שלום ${lead.full_name},

ברוכים הבאים למרכז נופך! 🌷

קיבלת גישה זמנית למערכת למשך 48 שעות.

🔗 לחץ על הקישור הבא להתחברות:
${magicUrl}

💡 מה יכול לעשות הקישור?
✅ הגדרת שם משתמש וסיסמה אישיים
✅ גישה מלאה לכל האפליקציות למשך 48 שעות
✅ המרה אוטומטית ללקוח פעיל אם תבחר להירשם

⏰ הקישור תקף ל-48 שעות בלבד.
🔐 הקישור חד-פעמי ואישי.

נשמח לראותך איתנו!

בברכה,
צוות מרכז נופך
                    `.trim()
                });
                emailSentToLead = true;
            } catch (emailError) {
                console.error('⚠️ Error sending email to lead:', emailError);
            }

            // 🔥 שליחת WhatsApp אוטומטית
            let whatsappSent = false;
            let whatsappError = null;

            if (lead.phone && lead.phone.trim()) {
                try {
                    let cleanPhone = lead.phone.replace(/[\s\-\(\)]/g, '');
                    
                    if (cleanPhone.startsWith('0')) {
                        cleanPhone = '972' + cleanPhone.substring(1);
                    } else if (!cleanPhone.startsWith('972') && !cleanPhone.startsWith('+972')) {
                        cleanPhone = '972' + cleanPhone;
                    }

                    cleanPhone = cleanPhone.replace('+', '');

                    const whatsappMessage = `שלום ${lead.full_name || ''},
🎁 קיבלת גישה זמנית למערכת מרכז נופך למשך 48 שעות!

🔗 לחץ על הקישור להתחברות:
${magicUrl}

הקישור אישי וזמני. נשמח לראותך איתנו 🌷`;

                    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappMessage)}`;
                    window.open(whatsappUrl, '_blank');
                    whatsappSent = true;

                } catch (whatsappErr) {
                    console.error('⚠️ Error opening WhatsApp:', whatsappErr);
                    whatsappError = whatsappErr.message;
                }
            } else {
                whatsappError = 'אין מספר טלפון תקין';
            }

            // 🔥 עדכון הליד - סימון ש"נשלח פעם אחת"
            await base44.entities.NewLead.update(lead.id, {
                trial_link_sent: true,
                trial_link_sent_at: new Date().toISOString(),
                trial_link_sent_by: 'admin_system',
                trial_link_sent_by_name: 'מנהל מערכת'
            });

            // 🔥 שליחת עדכון למנהל (לתיעוד בלבד)
            try {
                await base44.integrations.Core.SendEmail({
                    to: 'merkaznofah@gmail.com',
                    subject: `📊 קישור זמני נשלח לליד: ${lead.full_name}`,
                    body: `
קישור זמני נשלח בהצלחה ללקוח!

👤 פרטי הליד:
שם: ${lead.full_name}
טלפון: ${lead.phone}
מייל: ${lead.email}

✅ מייל נשלח ללקוח: ${emailSentToLead ? 'כן' : 'לא (שגיאה)'}
✅ WhatsApp נפתח: ${whatsappSent ? 'כן' : `לא (${whatsappError})`}

🔗 הקישור:
${magicUrl}

⏰ תוקף: 48 שעות
🔐 חד-פעמי

---
מערכת מרכז נופך (עדכון אוטומטי)
                    `.trim()
                });
            } catch (e) {
                console.error('⚠️ Error sending notification to admin (not critical):', e);
            }

            let successMsg = `✅ קישור זמני נוצר ונשלח בהצלחה!\n\n`;
            
            if (emailSentToLead) {
                successMsg += `📧 מייל נשלח ללקוח (${lead.email})\n`;
            } else {
                successMsg += `⚠️ שגיאה בשליחת מייל ללקוח\n`;
            }
            
            if (whatsappSent) {
                successMsg += `✅ WhatsApp נפתח - אנא שלח את ההודעה ללקוח\n`;
            } else if (whatsappError) {
                successMsg += `⚠️ WhatsApp לא נפתח: ${whatsappError}\n`;
            }
            
            successMsg += `\n🔒 הליד סומן - לא ניתן לשלוח קישור נוסף`;

            setMessage(successMsg);
            loadData();

        } catch (error) {
            console.error('Error sending temp link:', error);
            setErrorMessage('❌ שגיאה ביצירת הקישור הזמני. נסה שוב.');
        } finally {
            setSendingTempLinkFor(null);
        }
    };

    const toggleStatusFilter = (status) => {
        setStatusFilter(prev =>
            prev.includes(status)
                ? prev.filter(s => s !== status)
                : [...prev, status]
        );
    };

    const clearStatusFilter = () => {
        setStatusFilter([]);
    };

    const filteredLeads = leads.filter(lead => {
        const lowerCaseSearchTerm = searchTerm.toLowerCase();
        const matchSearch = !searchTerm ||
            lead.full_name?.toLowerCase().includes(lowerCaseSearchTerm) ||
            lead.phone?.includes(searchTerm) ||
            lead.email?.toLowerCase().includes(lowerCaseSearchTerm) ||
            lead.interested_in?.toLowerCase().includes(lowerCaseSearchTerm) ||
            lead.conversation_summary?.toLowerCase().includes(lowerCaseSearchTerm);

        const matchEmployee = filterEmployee === 'all' ||
            (filterEmployee === 'admin_system' && lead.handling_employee_id === 'admin_system') ||
            lead.handling_employee_id === filterEmployee;

        const matchStatus = filterStatus === 'all' || lead.status === filterStatus;
        const matchesStatusFilter = statusFilter.length === 0 || statusFilter.includes(lead.status);
        
        // Hide converted leads
        const notConverted = !lead.converted_to_client;

        return matchSearch && matchEmployee && matchStatus && matchesStatusFilter && notConverted;
    });

    const statusCounts = leads.reduce((acc, lead) => {
        acc[lead.status] = (acc[lead.status] || 0) + 1;
        return acc;
    }, {});
    
    const toggleLeadSelection = (leadId) => {
        setSelectedLeads(prev => 
            prev.includes(leadId) ? prev.filter(id => id !== leadId) : [...prev, leadId]
        );
    };
    
    const toggleAllLeads = () => {
        if (selectedLeads.length === filteredLeads.length) {
            setSelectedLeads([]);
        } else {
            setSelectedLeads(filteredLeads.map(l => l.id));
        }
    };
    
    const handleBulkAssign = async () => {
        if (!bulkAssignEmployee || selectedLeads.length === 0) {
            setErrorMessage('⚠️ יש לבחור עובד ולידים לשיוך');
            return;
        }
        
        try {
            clearMessages();
            const selectedEmployeeData = employees.find(e => e.id === bulkAssignEmployee);
            
            for (const leadId of selectedLeads) {
                await base44.entities.NewLead.update(leadId, {
                    handling_employee_id: bulkAssignEmployee,
                    handling_employee_name: selectedEmployeeData?.full_name || 'לא ידוע'
                });
            }
            
            setMessage(`✅ ${selectedLeads.length} לידים שויכו ל-${selectedEmployeeData?.full_name}`);
            setSelectedLeads([]);
            setBulkAssignEmployee('');
            setShowBulkAssign(false);
            loadData();
        } catch (error) {
            console.error('Error bulk assigning:', error);
            setErrorMessage('שגיאה בשיוך מרוכז');
        }
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <UserPlus className="w-6 h-6 text-green-600" />
                            ניהול לידים חדשים ({leads.length})
                        </CardTitle>
                        <div className="flex gap-2">
                            <Button onClick={handleAddNewLeadWithOCR} className="bg-purple-600 hover:bg-purple-700">
                                <Upload className="w-4 h-4 ml-2" />
                                קליטת לידים בתמונה
                            </Button>
                            <Button onClick={handleAddNewLead}>
                                <Plus className="w-4 h-4 ml-2" />
                                ליד חדש
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="mb-4">
                        <div className="relative">
                            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <Input
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="חפש לפי שם, טלפון, מייל, מוצר, תקציר..."
                                className="pr-10"
                            />
                            {searchTerm && (
                                <button
                                    onClick={() => setSearchTerm('')}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            )}
                        </div>
                        {searchTerm && (
                            <p className="text-sm text-gray-600 mt-2">
                                נמצאו {filteredLeads.length} תוצאות
                            </p>
                        )}
                    </div>

                    {/* Bulk Actions */}
                    {selectedLeads.length > 0 && (
                        <div className="mb-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                            <div className="flex items-center justify-between gap-3 flex-wrap">
                                <span className="font-semibold text-blue-900">
                                    נבחרו {selectedLeads.length} לידים
                                </span>
                                <div className="flex gap-2 flex-wrap">
                                    <select
                                        value={bulkAssignEmployee}
                                        onChange={(e) => setBulkAssignEmployee(e.target.value)}
                                        className="rounded-md border border-blue-300 px-3 py-1 text-sm"
                                    >
                                        <option value="">בחר עובד לשיוך</option>
                                        {employees.map(emp => (
                                            <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                                        ))}
                                    </select>
                                    <Button
                                        onClick={handleBulkAssign}
                                        size="sm"
                                        className="bg-blue-600 hover:bg-blue-700"
                                        disabled={!bulkAssignEmployee}
                                    >
                                        <Users className="w-4 h-4 ml-1" />
                                        שייך לעובד
                                    </Button>
                                    <Button
                                        onClick={() => setSelectedLeads([])}
                                        size="sm"
                                        variant="outline"
                                    >
                                        בטל בחירה
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <Label htmlFor="filterEmployee">
                                <Users className="w-4 h-4 inline ml-1" />
                                עובד מטפל
                            </Label>
                            <select
                                id="filterEmployee"
                                value={filterEmployee}
                                onChange={(e) => setFilterEmployee(e.target.value)}
                                className="w-full rounded border px-3 py-2"
                            >
                                <option value="all">כל העובדים</option>
                                {employees.map(emp => (
                                    <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <Label htmlFor="filterStatus">
                                <Filter className="w-4 h-4 inline ml-1" />
                                סטטוס
                            </Label>
                            <select
                                id="filterStatus"
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                                className="w-full rounded border px-3 py-2"
                            >
                                <option value="all">כל הסטטוסים</option>
                                <option value={STATUS.IN_PROGRESS}>בתהליך</option>
                                <option value={STATUS.NOT_INTERESTED}>לא מעוניין</option>
                                <option value={STATUS.CALLBACK}>לחזור בשעה</option>
                            </select>
                        </div>
                    </div>

                    <div className="relative mt-4">
                        <Button
                            onClick={() => setShowStatusFilter(!showStatusFilter)}
                            variant="outline"
                            className="flex items-center gap-2"
                        >
                            <Filter className="w-4 h-4" />
                            סינון לפי סטטוס
                            {statusFilter.length > 0 && (
                                <Badge variant="secondary" className="ml-2">{statusFilter.length}</Badge>
                            )}
                            <ChevronDown className={`w-4 h-4 transition-transform ${showStatusFilter ? 'rotate-180' : ''}`} />
                        </Button>

                        {showStatusFilter && (
                            <div className="absolute top-full mt-2 bg-white border rounded-lg shadow-lg p-4 z-50 min-w-[280px] right-0 md:left-0 md:right-auto">
                                <div className="space-y-2">
                                    {Object.values(STATUS).map((statusValue) => (
                                        <label key={statusValue} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={statusFilter.includes(statusValue)}
                                                onChange={() => toggleStatusFilter(statusValue)}
                                                className="rounded text-blue-600 focus:ring-blue-500"
                                            />
                                            <span className="flex-1 text-gray-700">{STATUS_LABELS[statusValue]}</span>
                                            <Badge variant="secondary" className="bg-gray-200 text-gray-700">
                                                {statusCounts[statusValue] || 0}
                                            </Badge>
                                        </label>
                                    ))}
                                </div>
                                {statusFilter.length > 0 && (
                                    <Button
                                        onClick={clearStatusFilter}
                                        variant="ghost"
                                        size="sm"
                                        className="w-full mt-3 text-blue-600 hover:bg-blue-50"
                                    >
                                        נקה פילטרים
                                    </Button>
                                )}
                            </div>
                        )}

                        {statusFilter.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-3">
                                {statusFilter.map(status => (
                                    <Badge
                                        key={status}
                                        variant="secondary"
                                        className={`flex items-center gap-2 ${statusMeta[status]?.className || 'bg-gray-100 text-gray-800'}`}
                                    >
                                        {statusMeta[status]?.icon}
                                        {STATUS_LABELS[status]}
                                        <button
                                            onClick={() => toggleStatusFilter(status)}
                                            className="hover:bg-opacity-50 hover:bg-gray-300 rounded-full p-0.5 transition-colors"
                                            aria-label={`Remove ${STATUS_LABELS[status]} filter`}
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </Badge>
                                ))}
                            </div>
                        )}
                    </div>

                    {isLoading && leads.length === 0 ? (
                        <div className="text-center py-8">
                            <Clock className="w-8 h-8 animate-spin mx-auto mb-2 text-gray-400" />
                            <p className="text-gray-600">טוען לידים...</p>
                        </div>
                    ) : filteredLeads.length === 0 ? (
                        <Alert>
                            <AlertTriangle className="w-4 h-4" />
                            <AlertDescription>
                                {searchTerm || filterEmployee !== 'all' || filterStatus !== 'all' || statusFilter.length > 0
                                    ? 'לא נמצאו לידים התואמים את הסינון'
                                    : 'אין לידים חדשים במערכת'}
                            </AlertDescription>
                        </Alert>
                    ) : (
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full divide-y divide-gray-200 text-sm">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th scope="col" className="px-2 py-2 text-right text-xs font-medium text-gray-500">
                                                <input 
                                                    type="checkbox" 
                                                    checked={selectedLeads.length === filteredLeads.length && filteredLeads.length > 0}
                                                    onChange={toggleAllLeads}
                                                    className="w-4 h-4 rounded"
                                                />
                                            </th>
                                            <th scope="col" className="px-2 py-2 text-right text-xs font-medium text-gray-500">
                                                פרטים
                                            </th>
                                            <th scope="col" className="px-2 py-2 text-right text-xs font-medium text-gray-500">
                                                סטטוס
                                            </th>
                                            <th scope="col" className="px-2 py-2 text-right text-xs font-medium text-gray-500">
                                                עובד מטפל
                                            </th>
                                            <th scope="col" className="px-2 py-2 text-right text-xs font-medium text-gray-500">
                                                תאריך
                                            </th>
                                            <th scope="col" className="px-2 py-2 text-center text-xs font-medium text-gray-500">
                                                פעולות
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {filteredLeads.map((lead) => {
                                            const callbackDue = isCallbackDue(lead);
                                            const isNotInterested = lead.status === STATUS.NOT_INTERESTED;
                                            const canSendTempLink = !lead.trial_link_sent;

                                            return (
                                                <motion.tr
                                                    key={lead.id}
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    className={`hover:bg-gray-50 ${callbackDue ? 'bg-amber-50' : isNotInterested ? 'bg-red-50' : ''}`}
                                                >
                                                    <td className="px-2 py-2">
                                                        <input 
                                                            type="checkbox" 
                                                            checked={selectedLeads.includes(lead.id)}
                                                            onChange={() => toggleLeadSelection(lead.id)}
                                                            className="w-4 h-4 rounded"
                                                        />
                                                    </td>
                                                    <td className="px-2 py-2">
                                                        <div className="text-xs font-semibold text-gray-900">{lead.full_name}</div>
                                                        <div className="text-xs text-gray-500">{lead.phone}</div>
                                                        {lead.email && <div className="text-xs text-gray-500 truncate max-w-[150px]">{lead.email}</div>}
                                                    </td>
                                                    <td className="px-2 py-2">
                                                        <Badge className={`text-xs ${statusMeta[lead.status]?.className}`}>
                                                            {statusMeta[lead.status]?.icon}
                                                            <span className="mr-1">{statusMeta[lead.status]?.label}</span>
                                                        </Badge>
                                                        {callbackDue && (
                                                            <Button
                                                                onClick={() => handleCallbackAck(lead)}
                                                                size="sm"
                                                                className="bg-green-600 text-white text-xs mt-1 px-2 py-1"
                                                            >
                                                                חזור!
                                                            </Button>
                                                        )}
                                                    </td>
                                                    <td className="px-2 py-2">
                                                        <select
                                                            value={lead.handling_employee_id || ''}
                                                            onChange={async (e) => {
                                                                const empId = e.target.value;
                                                                const emp = employees.find(e => e.id === empId);
                                                                try {
                                                                    await base44.entities.NewLead.update(lead.id, {
                                                                        handling_employee_id: empId,
                                                                        handling_employee_name: emp?.full_name || ''
                                                                    });
                                                                    setMessage('✅ עובד עודכן');
                                                                    loadData();
                                                                } catch (error) {
                                                                    setErrorMessage('שגיאה');
                                                                }
                                                            }}
                                                            className="w-full text-xs rounded border px-1 py-1"
                                                        >
                                                            <option value="">לא שויך</option>
                                                            {employees.map(emp => (
                                                                <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                                                            ))}
                                                        </select>
                                                    </td>
                                                    <td className="px-2 py-2 text-xs text-gray-500">
                                                        {new Date(lead.created_date).toLocaleDateString('he-IL')}
                                                    </td>
                                                    <td className="px-2 py-2">
                                                        <div className="flex gap-1 justify-center">
                                                            <Button
                                                                onClick={() => handleSendTempLink(lead)}
                                                                disabled={!canSendTempLink || sendingTempLinkFor === lead.id || !lead.email}
                                                                size="sm"
                                                                className={`px-2 py-1 text-xs ${
                                                                    canSendTempLink && lead.email
                                                                        ? 'bg-purple-600 hover:bg-purple-700'
                                                                        : 'bg-gray-300'
                                                                }`}
                                                                title={canSendTempLink ? 'קישור זמני' : 'נשלח'}
                                                            >
                                                                {sendingTempLinkFor === lead.id ? (
                                                                    <Loader2 className="w-3 h-3 animate-spin" />
                                                                ) : (
                                                                    <Send className="w-3 h-3" />
                                                                )}
                                                            </Button>
                                                            <Button
                                                                onClick={() => handleEdit(lead)}
                                                                variant="ghost"
                                                                size="sm"
                                                                className="px-2 py-1"
                                                            >
                                                                <Edit2 className="w-3 h-3" />
                                                            </Button>
                                                            <Button
                                                                onClick={() => handleDelete(lead.id)}
                                                                variant="ghost"
                                                                size="sm"
                                                                className="text-red-600 px-2 py-1"
                                                            >
                                                                <Trash2 className="w-3 h-3" />
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </motion.tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* 🔥 FIXED: Smaller Modal with Scrolling */}
            <AnimatePresence>
                {showEditModal && (
                    <div
                        className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[200]"
                        onClick={() => setShowEditModal(false)}
                        onPaste={handlePaste}
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-xl max-w-lg w-full max-h-[85vh] flex flex-col relative z-[210]"
                        >
                            <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between z-[220] shrink-0">
                                <h3 className="text-xl font-bold">
                                    {editingLead ? `✏️ עריכת ליד - ${editingLead.full_name}` : '✨ יצירת ליד חדש'}
                                </h3>
                                <Button
                                    onClick={() => setShowEditModal(false)}
                                    variant="ghost"
                                    size="icon"
                                >
                                    <X className="w-5 h-5" />
                                </Button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-6">
                                <form onSubmit={handleSubmit} className="space-y-4">
                                    {!editingLead && (
                                        <div className="mb-6 p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg border-2 border-dashed border-purple-300">
                                            <div className="flex items-start gap-3 mb-3">
                                                <Upload className="w-6 h-6 text-purple-600 shrink-0 mt-1" />
                                                <div className="flex-1">
                                                    <h4 className="font-semibold text-purple-900 mb-1">
                                                        📸 מילוי אוטומטי מתמונה (OCR)
                                                    </h4>
                                                    <p className="text-sm text-purple-700">
                                                        העלה תמונה של פרטי הלקוח (שם מלא, טלפון, אימייל) והמערכת תמלא אוטומטית את הטופס.
                                                        <br />
                                                        <strong>💡 ניתן גם להדביק תמונה עם Ctrl+V</strong>
                                                    </p>
                                                </div>
                                            </div>

                                            {!uploadedImage ? (
                                                <label className="flex flex-col items-center justify-center p-6 border-2 border-purple-300 border-dashed rounded-lg cursor-pointer hover:bg-purple-100/50 transition-colors">
                                                    <Upload className="w-8 h-8 text-purple-600 mb-2" />
                                                    <span className="text-sm text-purple-700 font-medium">לחץ לבחירת תמונה או הדבק עם Ctrl+V</span>
                                                    <span className="text-xs text-purple-600 mt-1">JPG, PNG, HEIC, PDF (עד 10MB)</span>
                                                    <input
                                                        type="file"
                                                        accept="image/jpeg,image/jpg,image/png,image/heic,application/pdf"
                                                        onChange={handleImageUpload}
                                                        className="hidden"
                                                    />
                                                </label>
                                            ) : (
                                                <div className="space-y-3">
                                                    <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-purple-200">
                                                        <div className="flex items-center gap-2">
                                                            <ImageIcon className="w-5 h-5 text-purple-600" />
                                                            <span className="text-sm font-medium">{uploadedImage.name}</span>
                                                            <span className="text-xs text-gray-500">({(uploadedImage.size / 1024).toFixed(1)} KB)</span>
                                                        </div>
                                                        <Button
                                                            type="button"
                                                            onClick={handleClearImage}
                                                            variant="ghost"
                                                            size="sm"
                                                            className="text-red-600 hover:text-red-700"
                                                        >
                                                            מחק תמונה
                                                        </Button>
                                                    </div>

                                                    {isProcessingOCR && (
                                                        <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg">
                                                            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                                                            <span className="text-sm text-blue-700">מפענח את התמונה...</span>
                                                        </div>
                                                    )}

                                                    {ocrResults && !isProcessingOCR && (
                                                        <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                                                            <div className="flex items-center gap-2 mb-2">
                                                                <CheckCircle className="w-5 h-5 text-green-600" />
                                                                <span className="font-semibold text-green-900">פענוח הושלם</span>
                                                            </div>
                                                            <div className="space-y-2 text-sm">
                                                                {ocrResults.full_name?.value && (
                                                                    <div className="flex items-center justify-between">
                                                                        <span className="text-gray-700">שם מלא:</span>
                                                                        <div className="flex items-center gap-2">
                                                                            <span className="font-medium">{ocrResults.full_name.value}</span>
                                                                            <span className={`text-xs ${
                                                                                ocrResults.full_name.confidence > 0.7 ? 'text-green-600' : 'text-orange-600'
                                                                            }`}>
                                                                                ({Math.round(ocrResults.full_name.confidence * 100)}% ביטחון)
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                                {ocrResults.phone?.value && (
                                                                    <div className="flex items-center justify-between">
                                                                        <span className="text-gray-700">טלפון:</span>
                                                                        <div className="flex items-center gap-2">
                                                                            <span className="font-medium">{ocrResults.phone.value}</span>
                                                                            <span className={`text-xs ${
                                                                                ocrResults.phone.confidence > 0.7 ? 'text-green-600' : 'text-orange-600'
                                                                            }`}>
                                                                                ({Math.round(ocrResults.phone.confidence * 100)}% ביטחון)
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                                {ocrResults.email?.value && (
                                                                    <div className="flex items-center justify-between">
                                                                        <span className="text-gray-700">אימייל:</span>
                                                                        <div className="flex items-center gap-2">
                                                                            <span className="font-medium">{ocrResults.email.value}</span>
                                                                            <span className={`text-xs ${
                                                                                ocrResults.email.confidence > 0.7 ? 'text-green-600' : 'text-orange-600'
                                                                            }`}>
                                                                                ({Math.round(ocrResults.email.confidence * 100)}% ביטחון)
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <div className="mt-3 flex items-start gap-2 text-xs text-green-700">
                                                                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                                                                <span>אנא בדוק ותקן את הפרטים במידת הצורך לפני שמירה</span>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <Label htmlFor="edit-full_name">שם מלא *</Label>
                                            <Input
                                                id="edit-full_name"
                                                value={formData.full_name}
                                                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="edit-phone">טלפון *</Label>
                                            <Input
                                                id="edit-phone"
                                                type="tel"
                                                value={formData.phone}
                                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="edit-email">מייל</Label>
                                            <Input
                                                id="edit-email"
                                                type="email"
                                                value={formData.email}
                                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="edit-interested_in">מתעניין ב</Label>
                                            <Input
                                                id="edit-interested_in"
                                                value={formData.interested_in}
                                                onChange={(e) => setFormData({ ...formData, interested_in: e.target.value })}
                                                placeholder="קורס/שירות"
                                            />
                                        </div>

                                        <div className="md:col-span-2">
                                            <Label htmlFor="edit-employee" className="flex items-center gap-2">
                                                <Users className="w-4 h-4 text-purple-600" />
                                                <span className="text-purple-700 font-semibold">עובד מטפל</span>
                                            </Label>
                                            <select
                                                id="edit-employee"
                                                value={formData.handling_employee_id}
                                                onChange={(e) => setFormData({ ...formData, handling_employee_id: e.target.value })}
                                                className="w-full rounded-md border border-gray-300 px-3 py-2 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                                            >
                                                <option value="">בחר עובד מטפל</option>
                                                {employees.map(emp => (
                                                    <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                                                ))}
                                            </select>
                                            <p className="text-xs text-purple-600 mt-1 bg-purple-50 p-2 rounded border border-purple-200">
                                                👤 כמנהל, ניתן לשייך את הליד לכל עובד במערכת (כולל מנהל מערכת)
                                            </p>
                                        </div>

                                        <div className="md:col-span-2">
                                            <Label htmlFor="edit-status" className="flex items-center gap-2">
                                                סטטוס *
                                                {formData.status === STATUS.CALLBACK && (
                                                    <span className="text-xs text-amber-600 font-semibold animate-pulse">
                                                        ⚠️ נדרש מועד חזרה
                                                    </span>
                                                )}
                                            </Label>
                                            <select
                                                id="edit-status"
                                                value={formData.status}
                                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                                className="w-full rounded-md border border-gray-300 px-3 py-2 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                required
                                            >
                                                <option value={STATUS.IN_PROGRESS}>בתהליך</option>
                                                <option value={STATUS.NOT_INTERESTED}>לא מעוניין</option>
                                                <option value={STATUS.CALLBACK}>יש לחזור ללקוח בשעה</option>
                                            </select>
                                            <p className="text-xs text-gray-500 mt-1">
                                                {formData.status === STATUS.IN_PROGRESS && '💼 הליד בטיפול שוטף'}
                                                {formData.status === STATUS.NOT_INTERESTED && '❌ הליד לא מעוניין - השורה תצבע באדום'}
                                                {formData.status === STATUS.CALLBACK && '⏰ יש להגדיר מועד חזרה ללקוח'}
                                            </p>
                                        </div>

                                        {formData.status === STATUS.CALLBACK && (
                                            <div className="md:col-span-2">
                                                <Label htmlFor="edit-callback_at" className="flex items-center gap-2">
                                                    <Clock className="w-4 h-4 text-amber-600" />
                                                    <span className="text-amber-700 font-semibold">מועד חזרה ללקוח *</span>
                                                </Label>
                                                <Input
                                                    id="edit-callback_at"
                                                    type="datetime-local"
                                                    value={formData.callback_at}
                                                    onChange={(e) => setFormData({ ...formData, callback_at: e.target.value })}
                                                    required
                                                    className="w-full border-amber-300 focus:border-amber-500 focus:ring-amber-500"
                                                />
                                                <p className="text-xs text-amber-700 mt-1 font-medium bg-amber-50 p-2 rounded border border-amber-200">
                                                    ⚠️ שדה חובה! בזמן שנקבע תקבל התראה אוטומטית + כפתור ירוק מהבהב
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    <div>
                                        <Label htmlFor="edit-conversation_summary">תקציר שיחה</Label>
                                        <Textarea
                                            id="edit-conversation_summary"
                                            value={formData.conversation_summary}
                                            onChange={(e) => setFormData({ ...formData, conversation_summary: e.target.value })}
                                            rows={3}
                                            placeholder="מה דובר בשיחה..."
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="edit-notes">הערות נוספות</Label>
                                        <Textarea
                                            id="edit-notes"
                                            value={formData.notes}
                                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                            rows={2}
                                        />
                                    </div>

                                    <div className="flex gap-3 justify-end pt-4 border-t sticky bottom-0 bg-white">
                                        <Button
                                            type="button"
                                            onClick={() => setShowEditModal(false)}
                                            variant="outline"
                                            disabled={isLoading || isProcessingOCR}
                                        >
                                            ביטול
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={isLoading || isProcessingOCR}
                                            className="bg-green-600 hover:bg-green-700"
                                        >
                                            {isLoading ? 'שומר...' : editingLead ? 'עדכן ליד' : 'צור ליד'}
                                        </Button>
                                    </div>
                                </form>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}