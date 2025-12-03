import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { base44 } from '@/api/base44Client';
import {
    UserPlus, Phone, Mail, FileText, Clock, CheckCircle,
    XCircle, AlertTriangle, Edit2, Trash2, Bell, Search, Plus, X,
    Upload, Image as ImageIcon, ClipboardPaste, Loader2, Filter, ChevronDown, Send
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const STATUS = {
    IN_PROGRESS: 'in_progress',
    NOT_INTERESTED: 'not_interested',
    CALLBACK: 'callback'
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

const STATUS_LABELS = {
    [STATUS.IN_PROGRESS]: 'מתעניין',
    [STATUS.NOT_INTERESTED]: 'לא מעוניין',
    [STATUS.CALLBACK]: 'יש לחזור'
};

export default function EmployeeNewLeadManager({ employee, onMessage, onError, onClearMessages }) {
    const [leads, setLeads] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingLead, setEditingLead] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    // רשימת עובדים כולל מנהל מערכת
    const [employees, setEmployees] = useState([]);
    const [selectedEmployeeId, setSelectedEmployeeId] = useState(employee?.id || '');

    // OCR States
    const [uploadedImage, setUploadedImage] = useState(null);
    const [isProcessingOCR, setIsProcessingOCR] = useState(false);
    const [ocrResults, setOcrResults] = useState(null);
    
    const [formData, setFormData] = useState({
        full_name: '',
        phone: '',
        email: '',
        interested_in: '',
        conversation_summary: '',
        status: STATUS.IN_PROGRESS, // Use STATUS constant
        notes: '',
        callback_at: ''
    });
    const [searchTerm, setSearchTerm] = useState(''); // New state for search

    // Status Filter State
    const [statusFilter, setStatusFilter] = useState([]);
    const [showStatusFilter, setShowStatusFilter] = useState(false);

    // Temp Link Sending State
    const [sendingTempLinkFor, setSendingTempLinkFor] = useState(null);
    
    // Convert to Client States
    const [convertingLead, setConvertingLead] = useState(null);
    const [showConvertModal, setShowConvertModal] = useState(false);
    const [availableApps, setAvailableApps] = useState([]);
    const [conversionData, setConversionData] = useState({
        selectedCourses: []
    });

    // טעינת רשימת עובדים + מנהל מערכת
    useEffect(() => {
        const loadEmployees = async () => {
            try {
                const employeesList = await base44.entities.Employee.list();
                const activeEmployees = employeesList.filter(e => e.status === 'active');
                
                // הוספת "מנהל מערכת" כאופציה ראשונה
                const adminOption = {
                    id: 'admin_system',
                    full_name: '🔧 מנהל מערכת',
                    role: 'admin'
                };
                
                setEmployees([adminOption, ...activeEmployees]);
            } catch (error) {
                console.error('Error loading employees:', error);
            }
        };
        
        loadEmployees();
    }, []);

    const loadLeads = async () => {
        try {
            setLoading(true);
            const allLeads = await base44.entities.NewLead.list();
            const myLeads = allLeads.filter(lead => 
                lead.handling_employee_id === employee.id && !lead.converted_to_client
            );
            setLeads(myLeads);
        } catch (error) {
            console.error('Error loading leads:', error);
            onError('שגיאה בטעינת הלידים');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadLeads();
        loadApps();
        
        // פולינג כל 60 שניות לבדיקת התראות
        const pollInterval = setInterval(() => {
            loadLeads();
            checkCallbackNotifications();
        }, 60000);

        return () => clearInterval(pollInterval);
    }, [employee.id]);
    
    const loadApps = async () => {
        try {
            const apps = await base44.entities.AppInfo.list();
            setAvailableApps(apps.filter(app => app.is_active));
        } catch (error) {
            console.error('Error loading apps:', error);
        }
    };

    const checkCallbackNotifications = () => {
        const now = new Date();
        const dueLeads = leads.filter(lead => {
            if (lead.status !== STATUS.CALLBACK || !lead.callback_at || lead.callback_ack) return false;
            const callbackTime = new Date(lead.callback_at);
            return callbackTime <= now;
        });

        if (dueLeads.length > 0) {
            // התראה בדפדפן (אם יש הרשאה)
            if ('Notification' in window && Notification.permission === 'granted') {
                new Notification('יש לידים לחזרה עכשיו!', {
                    body: `יש ${dueLeads.length} ליד/ים שדורשים חזרה`,
                    icon: '/icon.png'
                });
            }
            
            // Toast הודעה
            onMessage(`⏰ יש ${dueLeads.length} ליד/ים שדורשים חזרה עכשיו!`);
        }
    };

    // בקשת הרשאה להתראות בטעינה ראשונה
    useEffect(() => {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        try {
            onClearMessages();
            setIsSubmitting(true);

            // ולידציה מחמירה לסטטוס callback
            if (formData.status === STATUS.CALLBACK) {
                if (!formData.callback_at || !formData.callback_at.trim()) {
                    onError('⚠️ יש להזין מועד חזרה ללקוח כאשר הסטטוס הוא "לחזור בשעה"');
                    setIsSubmitting(false);
                    return;
                }
                
                const callbackDate = new Date(formData.callback_at);
                if (isNaN(callbackDate.getTime())) {
                    onError('❌ תאריך/שעה לחזרה לא תקינים');
                    setIsSubmitting(false);
                    return;
                }
            }

            // ולידציה לבחירת עובד מטפל
            if (!selectedEmployeeId) {
                onError('⚠️ יש לבחור עובד מטפל לליד');
                setIsSubmitting(false);
                return;
            }

            // זיהוי העובד/מנהל הנבחר
            const assignedEmployee = employees.find(e => e.id === selectedEmployeeId);
            const isAdminAssigned = selectedEmployeeId === 'admin_system';

            const leadData = {
                full_name: formData.full_name,
                phone: formData.phone,
                email: formData.email,
                interested_in: formData.interested_in,
                conversation_summary: formData.conversation_summary,
                status: formData.status,
                notes: formData.notes,
                handling_employee_id: isAdminAssigned ? 'admin_system' : (assignedEmployee?.id || employee.id),
                handling_employee_name: isAdminAssigned ? 'מנהל מערכת' : (assignedEmployee?.full_name || employee.full_name),
                callback_at: formData.status === STATUS.CALLBACK ? formData.callback_at : null,
                callback_ack: formData.status === STATUS.CALLBACK ? false : true
            };

            if (editingLead) {
                await base44.entities.NewLead.update(editingLead.id, leadData);
                onMessage('✅ הליד עודכן בהצלחה!');
            } else {
                await base44.entities.NewLead.create(leadData);
                onMessage('✅ ליד חדש נוסף בהצלחה!');
            }

            setShowForm(false);
            setEditingLead(null);
            setSelectedEmployeeId(employee?.id || '');
            setFormData({
                full_name: '',
                phone: '',
                email: '',
                interested_in: '',
                conversation_summary: '',
                status: STATUS.IN_PROGRESS,
                notes: '',
                callback_at: ''
            });
            handleClearImage();
            await loadLeads();
        } catch (error) {
            console.error('Error saving lead:', error);
            onError(`שגיאה בשמירת הליד: ${error.message || 'נסה שוב'}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleEdit = (lead) => {
        setEditingLead(lead);
        setSelectedEmployeeId(lead.handling_employee_id || employee?.id || '');
        setFormData({
            full_name: lead.full_name || '',
            phone: lead.phone || '',
            email: lead.email || '',
            interested_in: lead.interested_in || '',
            conversation_summary: lead.conversation_summary || '',
            status: lead.status || STATUS.IN_PROGRESS,
            notes: lead.notes || '',
            callback_at: lead.callback_at ? new Date(lead.callback_at).toISOString().slice(0, 16) : ''
        });
        handleClearImage();
        setShowForm(true);
    };

    const handleDelete = async (leadId) => {
        if (!window.confirm('❌ האם אתה בטוח שברצונך למחוק ליד זה?')) {
            return;
        }

        try {
            setLoading(true);
            await base44.entities.NewLead.delete(leadId);
            onMessage('✅ הליד נמחק בהצלחה');
            await loadLeads();
        } catch (error) {
            console.error('Error deleting lead:', error);
            onError('שגיאה במחיקת הליד');
        } finally {
            setLoading(false);
        }
    };

    const handleCallbackAck = async (lead) => {
        try {
            await base44.entities.NewLead.update(lead.id, {
                callback_ack: true
            });
            onMessage('✅ סומן שחזרת ללקוח בהצלחה');
            await loadLeads();
        } catch (error) {
            console.error('Error acknowledging callback:', error);
            onError('שגיאה באישור החזרה');
        }
    };

    // FIXED: Send Temp Link to Lead - Email to LEAD + WhatsApp + "Send Once Only"
    const handleSendTempLink = async (lead) => {
        try {
            // בדיקה אם כבר נשלח קישור
            if (lead.trial_link_sent) {
                const sentDate = lead.trial_link_sent_at ? new Date(lead.trial_link_sent_at) : null;
                const sentBy = lead.trial_link_sent_by_name || 'לא ידוע';
                
                onError(
                    `⚠️ קישור זמני כבר נשלח לליד זה!\n\n` +
                    `📅 תאריך שליחה: ${sentDate ? sentDate.toLocaleString('he-IL') : 'לא ידוע'}\n` +
                    `👤 נשלח על ידי: ${sentBy}\n\n` +
                    `❌ לא ניתן לשלוח קישור נוסף.`
                );
                return;
            }

            if (!lead.email) {
                onError('❌ אין כתובת מייל לליד זה. אנא הוסף מייל תחילה.');
                return;
            }

            setSendingTempLinkFor(lead.id);
            onClearMessages();

            const token = `trial_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
            const expiresAt = new Date();
            expiresAt.setHours(expiresAt.getHours() + 48);

            await base44.entities.GeneralTrialLink.create({
                issued_by_user_id: employee.id,
                issued_by_role: 'employee',
                issued_by_name: employee.full_name,
                token_hash: token,
                issued_at: new Date().toISOString(),
                expires_at: expiresAt.toISOString(),
                status: 'active',
                approval_status: 'not_required',
                notes: `נשלח ללידים חדשים - ${lead.full_name} (${lead.phone}) ע״י ${employee.full_name}`
            });

            const magicUrl = `${window.location.origin}/MagicLogin?token=${token}&lead=${lead.id}`;

            // שליחת מייל ישירות לליד
            let emailSentToLead = false;
            try {
                await base44.integrations.Core.SendEmail({
                    to: lead.email,
                    subject: '🎁 קישור כניסה זמני למערכת מרכז נופך',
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
${employee.full_name}
מרכז נופך
054-797-0461
                    `.trim()
                });
                emailSentToLead = true;
            } catch (emailError) {
                console.error('⚠️ Error sending email to lead:', emailError);
            }

            // שליחת WhatsApp אוטומטית (NEW!)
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

                    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappMessage)}`, '_blank');
                    whatsappSent = true;

                } catch (whatsappErr) {
                    console.error('⚠️ Error opening WhatsApp:', whatsappErr);
                    whatsappError = whatsappErr.message;
                }
            } else {
                whatsappError = 'אין מספר טלפון תקין';
            }

            // עדכון הליד - סימון ש"נשלח פעם אחת"
            await base44.entities.NewLead.update(lead.id, {
                trial_link_sent: true,
                trial_link_sent_at: new Date().toISOString(),
                trial_link_sent_by: employee.id,
                trial_link_sent_by_name: employee.full_name
            });

            // שליחת עדכון למנהל (לתיעוד בלבד)
            try {
                await base44.integrations.Core.SendEmail({
                    to: 'merkaznofah@gmail.com',
                    subject: `📊 קישור זמני נשלח לליד: ${lead.full_name} (ע"י ${employee.full_name})`,
                    body: `
קישור זמני נשלח בהצלחה ללקוח!

👤 פרטי הליד:
שם: ${lead.full_name}
טלפון: ${lead.phone}
מייל: ${lead.email}

👨‍💼 עובד: ${employee.full_name}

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

            onMessage(successMsg);
            loadLeads();

        } catch (error) {
            console.error('Error sending temp link:', error);
            onError('❌ שגיאה ביצירת הקישור הזמני. נסה שוב.');
        } finally {
            setSendingTempLinkFor(null);
        }
        };

        const handleConvertToClient = (lead) => {
        setConvertingLead(lead);
        setShowConvertModal(true);
        setConversionData({ selectedCourses: [] });
        };

        const confirmConvertToClient = async () => {
        if (!convertingLead) return;

        try {
            onClearMessages();
            setIsSubmitting(true);

            const username = convertingLead.email?.split('@')[0] || convertingLead.phone?.replace(/\D/g, '').slice(-8);
            const password = Math.random().toString(36).slice(-8);

            const newClient = {
                username,
                password,
                full_name: convertingLead.full_name,
                email: convertingLead.email || '',
                phone: convertingLead.phone,
                status: 'active',
                subscription_type: 'ללא',
                registration_date: new Date().toISOString(),
                admin_notes: `הומר מליד ב-${new Date().toLocaleDateString('he-IL')}\nעובד מטפל: ${employee.full_name}\nמתעניין ב: ${convertingLead.interested_in || 'לא צויין'}`,
                allowed_apps: conversionData.selectedCourses
            };

            const createdClient = await base44.entities.Client.create(newClient);

            await base44.entities.NewLead.update(convertingLead.id, {
                converted_to_client: true,
                converted_client_id: createdClient.id,
                converted_date: new Date().toISOString(),
                status: 'converted'
            });

            onMessage(`✅ הליד הומר ללקוח!\n\nשם משתמש: ${username}\nסיסמה: ${password}\n\n📧 העבר פרטים אלו ללקוח`);
            setShowConvertModal(false);
            setConvertingLead(null);
            loadLeads();
        } catch (error) {
            console.error('Error converting:', error);
            onError('שגיאה בהמרת הליד');
        } finally {
            setIsSubmitting(false);
        }
        };

    // Filter by status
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

    const isCallbackDue = (lead) => {
        if (lead.status !== STATUS.CALLBACK || !lead.callback_at || lead.callback_ack) return false;
        const now = new Date();
        const callbackTime = new Date(lead.callback_at);
        return callbackTime <= now;
    };

    const filteredLeads = leads.filter(lead => {
        const searchLower = searchTerm.toLowerCase();
        const matchesSearch = 
            lead.full_name?.toLowerCase().includes(searchLower) ||
            lead.phone?.includes(searchLower) ||
            lead.email?.toLowerCase().includes(searchLower) ||
            lead.interested_in?.toLowerCase().includes(searchLower) ||
            lead.conversation_summary?.toLowerCase().includes(searchLower) ||
            lead.notes?.toLowerCase().includes(searchLower);

        // Status Filter
        const matchesStatusFilter = statusFilter.length === 0 || statusFilter.includes(lead.status);

        return matchesSearch && matchesStatusFilter;
    });

    // Count by status
    const statusCounts = leads.reduce((acc, lead) => {
        acc[lead.status] = (acc[lead.status] || 0) + 1;
        return acc;
    }, {});

    // Unified validation and processing
    const validateAndProcessFile = async (file) => {
        onClearMessages(); // Clear messages before validation

        if (file.size > 10 * 1024 * 1024) {
            onError('❌ הקובץ גדול מ-10MB. אנא בחר קובץ קטן יותר.');
            return;
        }

        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/heic', 'application/pdf'];
        if (!allowedTypes.includes(file.type)) {
            onError('❌ הקובץ שהועלה/הודבק אינו תמונה/PDF תקין. נתמכים: JPG, PNG, HEIC, PDF');
            return;
        }

        if (uploadedImage) {
            handleClearImage(); // Clear previous image before processing a new one
        }

        setUploadedImage(file);
        await processOCR(file);
    };

    // Handle image upload for OCR
    const handleImageUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        await validateAndProcessFile(file);
    };

    // Handle Paste Event
    const handlePaste = async (e) => {
        const items = e.clipboardData?.items;
        if (!items) return;

        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            
            if (item.type.indexOf('image') !== -1) {
                e.preventDefault(); // Prevent default paste behavior
                const file = item.getAsFile();
                if (file) {
                    // Give a generic name to the pasted file
                    const timestamp = new Date().getTime();
                    const pastedFile = new File([file], `clipboard-image-${timestamp}.png`, { type: file.type });
                    await validateAndProcessFile(pastedFile);
                }
                break;
            }
        }
    };

    // Process OCR
    const processOCR = async (file) => {
        try {
            setIsProcessingOCR(true);
            onClearMessages();

            // העלאת הקובץ
            const fileResponse = await base44.integrations.Core.UploadFile({ file });
            const file_url = fileResponse.file_url; // Correctly extract file_url

            // קריאה ל-OCR דרך LLM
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
                file_urls: [file_url], // file_urls expects an array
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
            const mediumConfidenceThreshold = 0.6; // Fields below this will not be auto-filled
            const highConfidenceThreshold = 0.8;

            if (ocrResponse.full_name?.value && ocrResponse.full_name?.confidence < highConfidenceThreshold) lowConfidenceFields.push('שם מלא');
            if (ocrResponse.phone?.value && ocrResponse.phone?.confidence < highConfidenceThreshold) lowConfidenceFields.push('טלפון');
            if (ocrResponse.email?.value && ocrResponse.email?.confidence < highConfidenceThreshold) lowConfidenceFields.push('אימייל');


            // מילוי אוטומטי של הטופס רק עבור שדות עם ביטחון גבוה מספיק
            setFormData(prev => ({
                ...prev,
                full_name: (ocrResponse.full_name?.confidence >= mediumConfidenceThreshold && ocrResponse.full_name?.value) ? ocrResponse.full_name.value : prev.full_name,
                phone: (ocrResponse.phone?.confidence >= mediumConfidenceThreshold && ocrResponse.phone?.value) ? ocrResponse.phone.value : prev.phone,
                email: (ocrResponse.email?.confidence >= mediumConfidenceThreshold && ocrResponse.email?.value) ? ocrResponse.email.value : prev.email
            }));

            // הודעות למשתמש
            if (!ocrResponse.full_name?.value && !ocrResponse.phone?.value && !ocrResponse.email?.value) {
                onError('❌ לא זוהו פרטים רלוונטיים בתמונה. ניתן לערוך ידנית או לנסות שוב עם תמונה אחרת.');
            } else if (lowConfidenceFields.length > 0) {
                onMessage(`⚠️ התמונה פוענחה, אך השדות הבאים ( ${lowConfidenceFields.join(', ')} ) זוהו בביטחון נמוך. אנא בדוק ותקן במידת הצורך.`);
            } else {
                onMessage('✅ התמונה פוענחה בהצלחה! אנא בדוק ותקן את הפרטים במידת הצורך.');
            }

        } catch (error) {
            console.error('OCR Error:', error);
            onError('❌ שגיאה בפענוח התמונה. אנא נסה שוב או הזן את הפרטים ידנית.');
        } finally {
            setIsProcessingOCR(false);
        }
    };

    // Clear image and OCR results
    const handleClearImage = () => {
        setUploadedImage(null);
        setOcrResults(null);
        // Only clear form fields if we're not in editing mode
        if (!editingLead) {
            setFormData(prev => ({
                ...prev,
                full_name: '',
                phone: '',
                email: ''
            }));
        } else {
            // When editing, restore the original lead's values if OCR is cleared
            setFormData(prev => ({
                ...prev,
                full_name: editingLead.full_name || '',
                phone: editingLead.phone || '',
                email: editingLead.email || ''
            }));
        }
    };

    return (
        <div className="space-y-4" onPaste={handlePaste}>
            <div className="flex justify-between items-center">
                <div>
                    <h3 className="text-lg font-semibold">הלידים שלי ({leads.length})</h3>
                    <p className="text-sm text-gray-600">נהל את הלידים המתעניינים שלך</p>
                </div>
            </div>
            
            {/* כפתורים עליונים */}
            <div className="flex gap-2 flex-wrap items-center justify-between w-full">
                <div className="flex gap-2">
                    <Button variant="destructive" size="sm">
                        <Trash2 className="w-4 h-4 mr-2" />
                        מחק הכל
                    </Button>
                    <Button variant="outline" size="sm" className="text-red-600 hover:bg-red-50">
                        <Trash2 className="w-4 h-4 mr-2" />
                        מחק מסומנים
                    </Button>
                </div>
                <Button
                    onClick={() => {
                        setShowForm(true);
                        setEditingLead(null);
                        setSelectedEmployeeId(employee?.id || ''); // Reset to current employee
                        setFormData({
                            full_name: '',
                            phone: '',
                            email: '',
                            interested_in: '',
                            conversation_summary: '',
                            status: STATUS.IN_PROGRESS,
                            notes: '',
                            callback_at: ''
                        });
                        handleClearImage(); // Clear any existing OCR state
                    }}
                    className="bg-green-600 hover:bg-green-700"
                >
                    <UserPlus className="w-4 h-4 ml-2" />
                    ליד חדש
                </Button>
            </div>

            {/* טופס הוספה/עריכה */}
            <AnimatePresence>
                {showForm && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                    >
                        <Card className="border-2 border-green-200 relative z-[100]">
                            <CardHeader>
                                <CardTitle>
                                    {editingLead ? '✏️ עריכת ליד' : '➕ ליד חדש'}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {/* OCR Section */}
                                <div className="mb-6 p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg border-2 border-dashed border-purple-300">
                                    <div className="flex items-start gap-3 mb-3">
                                        <ImageIcon className="w-6 h-6 text-purple-600 shrink-0 mt-1" />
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
                                {/* End OCR Section */}

                                <form onSubmit={handleSubmit} className="space-y-4">
                                    {/* שדה בחירת עובד מטפל */}
                                    <div className="relative z-[125]">
                                        <Label htmlFor="assigned_employee">עובד מטפל *</Label>
                                        <select
                                            id="assigned_employee"
                                            value={selectedEmployeeId}
                                            onChange={(e) => setSelectedEmployeeId(e.target.value)}
                                            className="w-full rounded-md border border-gray-300 px-3 py-2 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                            required
                                        >
                                            <option value="">בחר עובד מטפל</option>
                                            {employees.map((emp) => (
                                                <option key={emp.id} value={emp.id}>
                                                    {emp.full_name}
                                                </option>
                                            ))}
                                        </select>
                                        <p className="text-xs text-gray-500 mt-1">
                                            בחר את העובד שיטפל בליד זה (כולל מנהל מערכת)
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="relative z-[110]">
                                            <Label htmlFor="full_name">שם מלא *</Label>
                                            <Input
                                                id="full_name"
                                                value={formData.full_name}
                                                onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                                                required
                                            />
                                        </div>
                                        <div className="relative z-[110]">
                                            <Label htmlFor="phone">טלפון *</Label>
                                            <Input
                                                id="phone"
                                                type="tel"
                                                value={formData.phone}
                                                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                                required
                                            />
                                        </div>
                                        <div className="relative z-[110]">
                                            <Label htmlFor="email">מייל</Label>
                                            <Input
                                                id="email"
                                                type="email"
                                                value={formData.email}
                                                onChange={(e) => setFormData({...formData, email: e.target.value})}
                                            />
                                        </div>
                                        <div className="relative z-[110]">
                                            <Label htmlFor="interested_in">מתעניין ב</Label>
                                            <Input
                                                id="interested_in"
                                                value={formData.interested_in}
                                                onChange={(e) => setFormData({...formData, interested_in: e.target.value})}
                                                placeholder="קורס/שירות"
                                            />
                                        </div>
                                        
                                        {/* שדה סטטוס - עם z-index גבוה */}
                                        <div className="md:col-span-2 relative z-[120]">
                                            <Label htmlFor="status" className="flex items-center gap-2">
                                                סטטוס *
                                                {formData.status === STATUS.CALLBACK && (
                                                    <span className="text-xs text-amber-600 font-semibold animate-pulse">
                                                        ⚠️ נדרש מועד חזרה
                                                    </span>
                                                )}
                                            </Label>
                                            <select
                                                id="status"
                                                value={formData.status}
                                                onChange={(e) => setFormData({...formData, status: e.target.value})}
                                                className="w-full rounded-md border border-gray-300 px-3 py-2 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 relative z-[130]"
                                                style={{ position: 'relative', zIndex: 130 }}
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

                                        {/* שדה תאריך חזרה - מופיע רק כש-callback */}
                                        {formData.status === STATUS.CALLBACK && (
                                            <div className="md:col-span-2 relative z-[110]">
                                                <Label htmlFor="callback_at" className="flex items-center gap-2">
                                                    <Clock className="w-4 h-4 text-amber-600" />
                                                    <span className="text-amber-700 font-semibold">מועד חזרה ללקוח *</span>
                                                </Label>
                                                <Input
                                                    id="callback_at"
                                                    type="datetime-local"
                                                    value={formData.callback_at}
                                                    onChange={(e) => setFormData({...formData, callback_at: e.target.value})}
                                                    required
                                                    className="w-full border-amber-300 focus:border-amber-500 focus:ring-amber-500"
                                                />
                                                <p className="text-xs text-amber-700 mt-1 font-medium bg-amber-50 p-2 rounded border border-amber-200">
                                                    ⚠️ שדה חובה! בזמן שנקבע תקבל התראה אוטומטית + כפתור ירוק מהבהב
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    <div className="relative z-[100]">
                                        <Label htmlFor="conversation_summary">תקציר שיחה</Label>
                                        <Textarea
                                            id="conversation_summary"
                                            value={formData.conversation_summary}
                                            onChange={(e) => setFormData({...formData, conversation_summary: e.target.value})}
                                            rows={3}
                                            placeholder="מה דובר בשיחה..."
                                        />
                                    </div>

                                    <div className="relative z-[100]">
                                        <Label htmlFor="notes">הערות נוספות</Label>
                                        <Textarea
                                            id="notes"
                                            value={formData.notes}
                                            onChange={(e) => setFormData({...formData, notes: e.target.value})}
                                            rows={2}
                                        />
                                    </div>

                                    <div className="flex gap-3 justify-end pt-4 border-t">
                                        <Button
                                            type="button"
                                            onClick={() => {
                                                setShowForm(false);
                                                setEditingLead(null);
                                                handleClearImage(); // Clear OCR data when canceling
                                            }}
                                            variant="outline"
                                            disabled={isSubmitting}
                                        >
                                            ביטול
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={isSubmitting}
                                            className="bg-green-600 hover:bg-green-700"
                                        >
                                            {isSubmitting ? 'שומר...' : editingLead ? 'עדכן' : 'הוסף ליד'}
                                        </Button>
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Status Filter (similar to admin) */}
            <div className="relative z-40"> {/* Adjusted z-index for the filter dropdown */}
                <Button
                    onClick={() => setShowStatusFilter(!showStatusFilter)}
                    variant="outline"
                    className="flex items-center gap-2"
                >
                    <Filter className="w-4 h-4" />
                    סינון סטטוס
                    {statusFilter.length > 0 && (
                        <Badge variant="secondary" className="ml-2">{statusFilter.length}</Badge>
                    )}
                    <ChevronDown className={`w-4 h-4 transition-transform ${showStatusFilter ? 'rotate-180' : ''}`} />
                </Button>

                {showStatusFilter && (
                    <div className="absolute top-full mt-2 bg-white border rounded-lg shadow-lg p-4 z-50 min-w-[280px]">
                        <div className="space-y-2">
                            {Object.entries(STATUS).map(([key, value]) => (
                                <label key={value} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={statusFilter.includes(value)}
                                        onChange={() => toggleStatusFilter(value)}
                                        className="rounded"
                                    />
                                    <span className="flex-1">{STATUS_LABELS[value]}</span>
                                    <Badge variant="secondary">{statusCounts[value] || 0}</Badge>
                                </label>
                            ))}
                        </div>
                        {statusFilter.length > 0 && (
                            <Button
                                onClick={clearStatusFilter}
                                variant="ghost"
                                size="sm"
                                className="w-full mt-3"
                            >
                                נקה פילטרים
                            </Button>
                        )}
                    </div>
                )}

                {/* Status Tags */}
                {statusFilter.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                        {statusFilter.map(status => (
                            <Badge
                                key={status}
                                variant="secondary"
                                className="flex items-center gap-2"
                            >
                                {STATUS_LABELS[status]}
                                <button
                                    onClick={() => toggleStatusFilter(status)}
                                    className="hover:bg-gray-300 rounded-full p-0.5"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            </Badge>
                        ))}
                    </div>
                )}
            </div>

            {/* Search Input */}
            <div className="mb-4">
                <div className="relative">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <Input
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="חפש לפי שם, טלפון, מייל, סיכום שיחה או הערות..."
                        className="pr-10"
                    />
                    {searchTerm && (
                        <button
                            onClick={() => setSearchTerm('')}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                            title="נקה חיפוש"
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

            {/* רשימת לידים */}
            {loading && leads.length === 0 && !searchTerm ? (
                <div className="text-center py-8">
                    <Clock className="w-8 h-8 animate-spin mx-auto mb-2 text-gray-400" />
                    <p className="text-gray-600">טוען לידים...</p>
                </div>
            ) : filteredLeads.length === 0 ? (
                <Alert>
                    <AlertTriangle className="w-4 h-4" />
                    <AlertDescription>
                        {searchTerm || statusFilter.length > 0 ? 'לא נמצאו לידים התואמים את הסינון/חיפוש.' : 'אין לך לידים כרגע. לחץ על "הוסף ליד חדש" כדי להתחיל.'}
                    </AlertDescription>
                </Alert>
            ) : (
                <div className="space-y-3">
                    {filteredLeads.map((lead) => {
                        const callbackDue = isCallbackDue(lead);
                        const isNotInterested = lead.status === STATUS.NOT_INTERESTED;
                        const isCallback = lead.status === STATUS.CALLBACK;

                        const canSendTempLink = !lead.trial_link_sent;
                        
                        return (
                            <Card
                                key={lead.id}
                                className={`
                                    border rounded-lg p-4 transition-all
                                    ${isNotInterested 
                                        ? 'bg-red-50 border-red-200' 
                                        : 'bg-white border-gray-200 hover:shadow-md'
                                    }
                                `}
                            >
                                <CardContent className="p-0"> {/* Removed default CardContent padding */}
                                    <div className="flex items-start justify-between p-4"> {/* Added padding here */}
                                        <div className="flex items-center h-full mr-2">
                                            <input type="checkbox" className="w-4 h-4 rounded border-gray-300" />
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                                                <h4 className={`font-semibold text-lg ${isNotInterested ? 'text-red-900' : 'text-gray-900'}`}>
                                                    {lead.full_name}
                                                </h4>
                                                
                                                {/* תגית סטטוס */}
                                                <Badge className={`flex items-center gap-1 ${statusMeta[lead.status]?.className || 'bg-gray-100 text-gray-800'}`}>
                                                    {statusMeta[lead.status]?.icon}
                                                    {statusMeta[lead.status]?.label || lead.status}
                                                </Badge>

                                                {/* כפתור חזרה מהבהב */}
                                                {callbackDue && (
                                                    <motion.div
                                                        animate={{ scale: [1, 1.05, 1] }}
                                                        transition={{ repeat: Infinity, duration: 1 }}
                                                    >
                                                        <Button
                                                            onClick={() => handleCallbackAck(lead)}
                                                            size="sm"
                                                            className="bg-green-600 hover:bg-green-700 text-white animate-pulse"
                                                            title="הגיע הזמן לחזור ללקוח - לחץ לאישור"
                                                        >
                                                            <Bell className="w-4 h-4 mr-1" />
                                                            חזור ללקוח עכשיו!
                                                        </Button>
                                                    </motion.div>
                                                )}
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                                                <div className="flex items-center gap-2">
                                                    <Phone className="w-4 h-4 text-gray-500" />
                                                    <span className={isNotInterested ? 'text-red-700' : ''}>{lead.phone}</span>
                                                </div>
                                                {lead.email && (
                                                    <div className="flex items-center gap-2">
                                                        <Mail className="w-4 h-4 text-gray-500" />
                                                        <span className={isNotInterested ? 'text-red-700' : ''}>{lead.email}</span>
                                                    </div>
                                                )}
                                                {lead.interested_in && (
                                                    <div className="flex items-center gap-2">
                                                        <FileText className="w-4 h-4 text-gray-500" />
                                                        <span className={isNotInterested ? 'text-red-700' : ''}>
                                                            מתעניין: {lead.interested_in}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            {/* שורת חזרה ללקוח - תמיד מוצגת כשהסטטוס callback */}
                                            {isCallback && lead.callback_at && (
                                                <div className={`mt-2 text-sm flex items-center gap-2 ${callbackDue ? 'text-green-700 font-bold bg-green-50 p-2 rounded border border-green-200' : isNotInterested ? 'text-red-700' : 'text-gray-600'}`}>
                                                    <Clock className={`w-4 h-4 ${callbackDue ? 'text-green-600 animate-pulse' : 'text-gray-500'}`} />
                                                    <span>
                                                        {callbackDue ? '⏰ הגיע הזמן!' : 'חזרה מתוכננת:'} {new Date(lead.callback_at).toLocaleString('he-IL')}
                                                    </span>
                                                    {lead.callback_ack && (
                                                        <CheckCircle className="w-4 h-4 text-green-600" title="טופל ✓" />
                                                    )}
                                                </div>
                                            )}

                                            {lead.conversation_summary && (
                                                <div className={`mt-2 text-sm ${isNotInterested ? 'text-red-700 bg-red-50' : 'text-gray-600 bg-gray-50'} p-2 rounded`}>
                                                    <strong>תקציר:</strong> {lead.conversation_summary}
                                                </div>
                                            )}

                                            {lead.notes && (
                                                <div className={`mt-2 text-sm ${isNotInterested ? 'text-red-700' : 'text-gray-600'}`}>
                                                    <strong>הערות:</strong> {lead.notes}
                                                </div>
                                            )}

                                            {lead.handling_employee_name && (
                                                <div className={`text-xs ${isNotInterested ? 'text-red-600' : 'text-gray-500'} mt-2`}>
                                                    מטופל ע"י: {lead.handling_employee_name}
                                                </div>
                                            )}

                                            <div className={`text-xs ${isNotInterested ? 'text-red-600' : 'text-gray-500'} mt-1`}>
                                                נוצר: {new Date(lead.created_date).toLocaleDateString('he-IL')}
                                            </div>
                                        </div>

                                        <div className="flex gap-2">
                                            <Button
                                                onClick={() => handleEdit(lead)}
                                                size="sm"
                                                variant="outline"
                                                className={isNotInterested ? 'border-red-300 text-red-700 hover:bg-red-100' : ''}
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                onClick={() => handleDelete(lead.id)}
                                                size="sm"
                                                variant="outline"
                                                className="text-red-600 hover:bg-red-50"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                    
                                    {/* Add Temp Link + Convert buttons */}
                                    <div className="flex gap-2 border-t pt-3 p-4">
                                        <Button
                                            onClick={() => handleConvertToClient(lead)}
                                            disabled={isSubmitting}
                                            size="sm"
                                            className="flex-1 bg-green-600 hover:bg-green-700"
                                        >
                                            <UserPlus className="w-4 h-4 ml-1" />
                                            הפוך ללקוח
                                        </Button>
                                        <Button
                                            onClick={() => handleSendTempLink(lead)}
                                            disabled={!canSendTempLink || sendingTempLinkFor === lead.id || !lead.email}
                                            size="sm"
                                            className={`flex-1 ${
                                                canSendTempLink && lead.email
                                                    ? 'bg-purple-600 hover:bg-purple-700 text-white' 
                                                    : 'text-gray-400 bg-gray-100 cursor-not-allowed'
                                            }`}
                                        >
                                            {sendingTempLinkFor === lead.id ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 animate-spin ml-1" />
                                                    שולח...
                                                </>
                                            ) : (
                                                <>
                                                    <Send className="w-4 h-4 ml-1" />
                                                    קישור זמני
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}
            
            {/* Convert to Client Modal */}
            {showConvertModal && convertingLead && (
                <div className="fixed inset-0 bg-black/50 z-[200] flex items-center justify-center p-4">
                    <Card className="max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <UserPlus className="w-6 h-6 text-green-600" />
                                המרת ליד ללקוח - {convertingLead.full_name}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="bg-blue-50 p-4 rounded-lg">
                                <h4 className="font-semibold mb-2">פרטי הליד:</h4>
                                <div className="text-sm space-y-1">
                                    <div>📧 {convertingLead.email || 'לא צויין'}</div>
                                    <div>📱 {convertingLead.phone}</div>
                                    {convertingLead.interested_in && (
                                        <div>🎯 מתעניין ב: {convertingLead.interested_in}</div>
                                    )}
                                </div>
                            </div>
                            
                            <div>
                                <Label>בחר קורסים לשיוך ללקוח (אופציונלי)</Label>
                                <div className="mt-2 space-y-2 max-h-60 overflow-y-auto border rounded p-3 bg-white">
                                    {availableApps.map(app => (
                                        <label key={app.id} className="flex items-center gap-2 cursor-pointer p-2 hover:bg-gray-50 rounded">
                                            <input
                                                type="checkbox"
                                                checked={conversionData.selectedCourses.includes(app.name)}
                                                onChange={(e) => {
                                                    if (e.target.checked) {
                                                        setConversionData(prev => ({
                                                            ...prev,
                                                            selectedCourses: [...prev.selectedCourses, app.name]
                                                        }));
                                                    } else {
                                                        setConversionData(prev => ({
                                                            ...prev,
                                                            selectedCourses: prev.selectedCourses.filter(c => c !== app.name)
                                                        }));
                                                    }
                                                }}
                                                className="rounded"
                                            />
                                            <span className="text-sm">{app.name}</span>
                                        </label>
                                    ))}
                                </div>
                                <p className="text-xs text-gray-500 mt-2">
                                    הקורסים שנבחרו יתווספו אוטומטית ל-allowed_apps של הלקוח
                                </p>
                            </div>
                            
                            <Alert className="bg-yellow-50 border-yellow-200">
                                <AlertDescription className="text-yellow-900 text-sm">
                                    ⚠️ פעולה זו תיצור לקוח חדש במערכת עם שם משתמש וסיסמה אוטומטיים. הליד יסומן כ"הומר ללקוח" ויוסר מהרשימה שלך.
                                </AlertDescription>
                            </Alert>
                            
                            <div className="flex gap-3 justify-end pt-4 border-t">
                                <Button
                                    onClick={() => {
                                        setShowConvertModal(false);
                                        setConvertingLead(null);
                                    }}
                                    variant="outline"
                                    disabled={isSubmitting}
                                >
                                    ביטול
                                </Button>
                                <Button
                                    onClick={confirmConvertToClient}
                                    disabled={isSubmitting}
                                    className="bg-green-600 hover:bg-green-700"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin ml-2" />
                                            ממיר...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle className="w-4 h-4 ml-2" />
                                            אשר והמר ללקוח
                                        </>
                                    )}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}