
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
    Radio, Plus, Edit2, Trash2, Save, X, Send, Calendar,
    CheckCircle, AlertCircle, Loader2, Users, Clock, Eye,
    PlayCircle, StopCircle, Video, Bell
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion'; // Import motion and AnimatePresence

export default function LiveStreamManager({ onClose }) {
    const [events, setEvents] = useState([]);
    const [clients, setClients] = useState([]);
    const [registrations, setRegistrations] = useState([]); // New state for registrations
    const [showForm, setShowForm] = useState(false);
    const [editingEvent, setEditingEvent] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [message, setMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [viewingEventRegistrations, setViewingEventRegistrations] = useState(null); // New state for modal

    const [showAllRegistrationsModal, setShowAllRegistrationsModal] = useState(false);
    const [allRegistrations, setAllRegistrations] = useState([]);
    const [editingRegistration, setEditingRegistration] = useState(null);

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        zoom_link: '',
        zoom_meeting_id: '',
        zoom_password: '',
        scheduled_start: '',
        scheduled_end: '',
        target_audience: 'all',
        target_courses: [],
        instructor_name: '',
        thumbnail_url: '',
        status: 'scheduled',
        is_paid: false,
        price: 0,
        payment_link: '',
        payment_description: ''
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setIsLoading(true);
            const [eventsList, clientsList, regList] = await Promise.all([ // Added regList to Promise.all
                base44.entities.LiveEvent.list('-scheduled_start'),
                base44.entities.Client.list(),
                base44.entities.LiveNotification.list() // Fetch LiveNotifications
            ]);

            setEvents(eventsList || []);
            setClients(clientsList || []);
            setRegistrations(regList || []); // Set registrations state
        } catch (error) {
            console.error('Error loading data:', error);
            setErrorMessage('שגיאה בטעינת נתונים');
        } finally {
            setIsLoading(false);
        }
    };

    const viewAllRegistrations = async () => {
        try {
            const allRegs = registrations.filter(r => r.notification_type === 'registration');
            setAllRegistrations(allRegs);
            setShowAllRegistrationsModal(true);
        } catch (error) {
            console.error('Error loading all registrations:', error);
            setErrorMessage('שגיאה בטעינת רשימת נרשמים');
        }
    };

    const deleteRegistration = async (regId) => {
        if (!confirm('❓ האם למחוק נרשם זה?\n\nפעולה בלתי הפיכה!')) return;

        try {
            await base44.entities.LiveNotification.delete(regId);
            setMessage('✅ נרשם נמחק בהצלחה');
            
            // Optimistically update modals if open
            if (viewingEventRegistrations) {
                setViewingEventRegistrations(prev => ({
                    ...prev,
                    registrations: prev.registrations.filter(r => r.id !== regId)
                }));
            }
            
            if (showAllRegistrationsModal) {
                setAllRegistrations(prev => prev.filter(r => r.id !== regId));
            }

            await loadData(); // Full reload to ensure consistency
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            console.error('Error deleting registration:', error);
            setErrorMessage('שגיאה במחיקת נרשם');
            setTimeout(() => setErrorMessage(''), 3000);
        }
    };

    const updateRegistration = async (regId, updatedData) => {
        try {
            await base44.entities.LiveNotification.update(regId, updatedData);
            setMessage('✅ פרטי נרשם עודכנו');
            await loadData();
            setEditingRegistration(null);
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            console.error('Error updating registration:', error);
            setErrorMessage('שגיאה בעדכון נרשם');
            setTimeout(() => setErrorMessage(''), 3000);
        }
    };

    const sendBulkNotification = async (targetRegs, notificationData) => {
        if (!confirm(`📧 לשלוח הודעה ל-${targetRegs.length} נרשמים?`)) return;

        try {
            setIsLoading(true);
            let successCount = 0;

            for (const reg of targetRegs) {
                try {
                    await base44.integrations.Core.SendEmail({
                        to: reg.user_email,
                        subject: notificationData.subject,
                        body: notificationData.body
                    });
                    successCount++;
                } catch (err) {
                    console.error(`Failed to send to ${reg.user_email}:`, err);
                }
            }

            setMessage(`✅ נשלחו ${successCount} הודעות מתוך ${targetRegs.length}`);
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            console.error('Error sending bulk notification:', error);
            setErrorMessage('שגיאה בשליחת הודעות');
            setTimeout(() => setErrorMessage(''), 3000);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setMessage('');
            setErrorMessage('');
            setIsLoading(true);

            // ולידציה לשידור בתשלום
            if (formData.is_paid) {
                if (!formData.price || parseFloat(formData.price) <= 0) {
                    setErrorMessage('יש להזין מחיר תקין לשידור בתשלום');
                    setIsLoading(false);
                    return;
                }
                if (!formData.payment_link || !formData.payment_link.trim()) {
                    setErrorMessage('יש להזין קישור תשלום לשידור בתשלום');
                    setIsLoading(false);
                    return;
                }
            }

            if (editingEvent) {
                await base44.entities.LiveEvent.update(editingEvent.id, formData);
                setMessage('✅ אירוע עודכן בהצלחה');
            } else {
                await base44.entities.LiveEvent.create(formData);
                setMessage('✅ אירוע נוצר בהצלחה');
            }

            resetForm();
            await loadData();

            // הסתרת ההודעה אחרי 3 שניות
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            console.error('Error saving event:', error);
            setErrorMessage('שגיאה בשמירת אירוע');
            setTimeout(() => setErrorMessage(''), 3000);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (eventId) => {
        if (!confirm('האם אתה בטוח שברצונך למחוק אירוע זה?')) return;

        try {
            setMessage('');
            setErrorMessage('');
            setIsLoading(true);
            await base44.entities.LiveEvent.delete(eventId);
            setMessage('✅ אירוע נמחק בהצלחה');
            await loadData();
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            console.error('Error deleting event:', error);
            setErrorMessage('שגיאה במחיקת אירוע');
            setTimeout(() => setErrorMessage(''), 3000);
        } finally {
            setIsLoading(false);
        }
    };

    const handleEdit = (event) => {
        setEditingEvent(event);
        setFormData({
            title: event.title || '',
            description: event.description || '',
            zoom_link: event.zoom_link || '',
            zoom_meeting_id: event.zoom_meeting_id || '',
            zoom_password: event.zoom_password || '',
            scheduled_start: event.scheduled_start ? new Date(event.scheduled_start).toISOString().slice(0, 16) : '',
            scheduled_end: event.scheduled_end ? new Date(event.scheduled_end).toISOString().slice(0, 16) : '',
            target_audience: event.target_audience || 'all',
            target_courses: event.target_courses || [],
            instructor_name: event.instructor_name || '',
            thumbnail_url: event.thumbnail_url || '',
            status: event.status || 'scheduled',
            is_paid: event.is_paid || false,
            price: event.price || 0,
            payment_link: event.payment_link || '',
            payment_description: event.payment_description || ''
        });
        setShowForm(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const resetForm = () => {
        setFormData({
            title: '',
            description: '',
            zoom_link: '',
            zoom_meeting_id: '',
            zoom_password: '',
            scheduled_start: '',
            scheduled_end: '',
            target_audience: 'all',
            target_courses: [],
            instructor_name: '',
            thumbnail_url: '',
            status: 'scheduled',
            is_paid: false,
            price: 0,
            payment_link: '',
            payment_description: ''
        });
        setEditingEvent(null);
        setShowForm(false);
    };

    const sendNotifications = async (event) => {
        if (!confirm('האם לשלוח הודעות לכל הלקוחות הרלוונטיים?')) return;

        try {
            setMessage('');
            setErrorMessage('');
            setIsLoading(true);

            let targetClients = [];
            if (event.target_audience === 'all') {
                targetClients = clients.filter(c => c.status === 'active');
            } else if (event.target_audience === 'lifetime') {
                targetClients = clients.filter(c => c.status === 'active' && c.subscription_type === 'lifetime');
            } else if (event.target_audience === 'subscribers') {
                targetClients = clients.filter(c => c.status === 'active' &&
                    (c.subscription_type === 'annual_350' || c.subscription_type === 'subscriber'));
            }

            let successCount = 0;
            for (const client of targetClients) {
                try {
                    await base44.integrations.Core.SendEmail({
                        to: client.email,
                        subject: `📡 שידור חי: ${event.title}`,
                        body: `
שלום ${client.full_name},

🎥 מוזמנים לשידור חי: ${event.title}

${event.description || ''}

📅 מתי: ${new Date(event.scheduled_start).toLocaleString('he-IL')}
👨‍🏫 מרצה: ${event.instructor_name || 'צוות מרכז נופך'}

🔗 קישור לשידור:
${event.zoom_link}

${event.zoom_meeting_id ? `מזהה פגישה: ${event.zoom_meeting_id}` : ''}
${event.zoom_password ? `סיסמה: ${event.zoom_password}` : ''}

נשמח לראותכם!
מרכז נופך
                        `.trim()
                    });

                    await base44.entities.LiveNotification.create({
                        event_id: event.id,
                        user_id: client.id,
                        user_email: client.email,
                        user_phone: client.phone || '',
                        notification_type: 'announcement',
                        channels_sent: ['email'],
                        email_status: 'sent'
                    });

                    successCount++;
                } catch (emailError) {
                    console.error(`Error sending to ${client.email}:`, emailError);
                }
            }

            await base44.entities.LiveEvent.update(event.id, {
                notifications_sent: true
            });

            setMessage(`✅ נשלחו ${successCount} הודעות בהצלחה`);
            await loadData();
            setTimeout(() => setMessage(''), 5000);
        } catch (error) {
            console.error('Error sending notifications:', error);
            setErrorMessage('שגיאה בשליחת הודעות');
            setTimeout(() => setErrorMessage(''), 3000);
        } finally {
            setIsLoading(false);
        }
    };

    const sendReminder = async (event) => {
        if (!confirm('⏰ תזכורת לשידור\n\nהאם לשלוח תזכורת למשתתפים?')) return;

        try {
            setMessage('');
            setErrorMessage('');
            setIsLoading(true);

            let targetClients = [];
            if (event.target_audience === 'all') {
                targetClients = clients.filter(c => c.status === 'active');
            } else if (event.target_audience === 'lifetime') {
                targetClients = clients.filter(c => c.status === 'active' && c.subscription_type === 'lifetime');
            } else if (event.target_audience === 'subscribers') {
                targetClients = clients.filter(c => c.status === 'active' &&
                    (c.subscription_type === 'annual_350' || c.subscription_type === 'subscriber'));
            }

            const startTime = new Date(event.scheduled_start);
            const now = new Date();
            const minutesUntilStart = Math.floor((startTime - now) / (1000 * 60));

            let successCount = 0;
            for (const client of targetClients) {
                try {
                    await base44.integrations.Core.SendEmail({
                        to: client.email,
                        subject: `⏰ תזכורת: שידור חי מתחיל בעוד ${minutesUntilStart} דקות - ${event.title}`,
                        body: `
שלום ${client.full_name},

⏰ תזכורת חשובה!

השידור החי "${event.title}" מתחיל בעוד ${minutesUntilStart} דקות!

${event.description || ''}

📅 שעת התחלה: ${startTime.toLocaleString('he-IL')}
👨‍🏫 מרצה: ${event.instructor_name || 'צוות מרכז נופך'}

🔗 להצטרפות לשידור - לחץ כאן:
${event.zoom_link}

${event.zoom_meeting_id ? `מזהה פגישה: ${event.zoom_meeting_id}` : ''}
${event.zoom_password ? `סיסמה: ${event.zoom_password}` : ''}

מחכים לכם!
מרכז נופך
                        `.trim()
                    });

                    await base44.entities.LiveNotification.create({
                        event_id: event.id,
                        user_id: client.id,
                        user_email: client.email,
                        user_phone: client.phone || '',
                        notification_type: 'reminder',
                        channels_sent: ['email'],
                        email_status: 'sent'
                    });

                    successCount++;
                } catch (emailError) {
                    console.error(`Error sending reminder to ${client.email}:`, emailError);
                }
            }

            await base44.entities.LiveEvent.update(event.id, {
                reminder_sent: true
            });

            setMessage(`✅ נשלחו ${successCount} תזכורות בהצלחה`);
            await loadData();
            setTimeout(() => setMessage(''), 5000);
        } catch (error) {
            console.error('Error sending reminders:', error);
            setErrorMessage('שגיאה בשליחת תזכורות');
            setTimeout(() => setErrorMessage(''), 3000);
        } finally {
            setIsLoading(false);
        }
    };

    const getStatusBadge = (status) => {
        const badges = {
            scheduled: <Badge className="bg-blue-500">מתוכנן</Badge>,
            live: <Badge className="bg-red-500 animate-pulse">🔴 LIVE</Badge>,
            ended: <Badge className="bg-gray-500">הסתיים</Badge>,
            cancelled: <Badge className="bg-gray-400">בוטל</Badge>
        };
        return badges[status] || <Badge>לא ידוע</Badge>;
    };

    const getAudienceBadge = (audience) => {
        const badges = {
            all: <Badge variant="outline">כל הלקוחות</Badge>,
            lifetime: <Badge className="bg-purple-500">מנויי LIFETIME</Badge>,
            subscribers: <Badge className="bg-green-500">מנויים</Badge>,
            specific_courses: <Badge className="bg-orange-500">קורסים ספציפיים</Badge>
        };
        return badges[audience] || <Badge>לא ידוע</Badge>;
    };

    const getTimeUntilEvent = (scheduledStart) => {
        const now = new Date();
        const start = new Date(scheduledStart);
        const diffMs = start - now;
        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMins / 60);

        if (diffMins < 0) return null; // Event has already started or passed
        if (diffMins < 60) return `בעוד ${diffMins} דקות`;
        if (diffHours < 24) return `בעוד ${diffHours} שעות`;
        const diffDays = Math.floor(diffHours / 24);
        return `בעוד ${diffDays} ימים`;
    };

    const copyRegistrationLink = (eventId) => {
        const link = `${window.location.origin}/LiveStreamRegister?event=${eventId}`;
        navigator.clipboard.writeText(link);
        setMessage('✅ קישור הרישום הועתק ללוח!\n\nשלח אותו ללקוחות - הם יצטרכו להירשם לפני הכניסה לזום.');
        setTimeout(() => setMessage(''), 5000);
    };

    // New functions for registrations management
    const viewEventRegistrations = (event) => {
        const eventRegs = registrations.filter(r => r.event_id === event.id && r.notification_type === 'registration');
        setViewingEventRegistrations({ event, registrations: eventRegs });
    };

    const downloadRegistrations = (event) => {
        const eventRegs = registrations.filter(r => r.event_id === event.id && r.notification_type === 'registration');
        
        const csv = [
            ['שם מלא', 'מייל', 'טלפון', 'תאריך רישום'].join(','),
            ...eventRegs.map(r => {
                const name = r.user_full_name || r.user_email?.split('@')[0] || 'לא ידוע';
                const email = r.user_email || '';
                const phone = r.user_phone || '';
                const registrationDate = new Date(r.created_date).toLocaleString('he-IL');
                // Escape commas within fields and wrap in quotes
                return [name, email, phone, registrationDate].map(field => `"${String(field).replace(/"/g, '""')}"`).join(',');
            })
        ].join('\n');

        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `registrations_${event.title}_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();

        setMessage(`✅ רשימת ${eventRegs.length} נרשמים הורדה בהצלחה`);
        setTimeout(() => setMessage(''), 3000);
    };

    return (
        <div className="space-y-6">
            {/* כפתור סגור */}
            {onClose && (
                <div className="flex justify-end">
                    <Button
                        onClick={() => {
                            console.log('🔴 Close button clicked');
                            if (typeof onClose === 'function') {
                                onClose();
                            }
                        }}
                        variant="outline"
                        className="gap-2"
                    >
                        <X className="w-4 h-4" />
                        סגור
                    </Button>
                </div>
            )}

            {/* הודעות */}
            {message && (
                <Alert className="bg-green-50 border-green-200">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <AlertDescription className="text-green-800 font-medium">
                        {message}
                    </AlertDescription>
                    <button
                        onClick={() => setMessage('')}
                        className="absolute top-2 left-2 text-green-600 hover:text-green-800"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </Alert>
            )}

            {errorMessage && (
                <Alert variant="destructive" className="bg-red-50 border-red-200">
                    <AlertCircle className="w-5 h-5 text-red-600" />
                    <AlertDescription className="text-red-800 font-medium">
                        {errorMessage}
                    </AlertDescription>
                    <button
                        onClick={() => setErrorMessage('')}
                        className="absolute top-2 left-2 text-red-600 hover:text-red-800"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </Alert>
            )}

            {/* כפתור רשימה כללית של כל הנרשמים */}
            <div className="flex justify-end mb-4">
                <Button
                    onClick={viewAllRegistrations}
                    className="bg-purple-600 hover:bg-purple-700"
                >
                    <Users className="w-4 h-4 ml-2" />
                    רשימה כללית - כל הנרשמים ({registrations.filter(r => r.notification_type === 'registration').length})
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <Radio className="w-6 h-6 text-red-600" />
                            ניהול שידורים חיים
                        </CardTitle>
                        <Button
                            onClick={() => setShowForm(!showForm)}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            <Plus className="w-4 h-4 ml-2" />
                            שידור חדש
                        </Button>
                    </div>
                </CardHeader>

                <CardContent>
                    {showForm && (
                        <form onSubmit={handleSubmit} className="space-y-4 mb-6 p-4 bg-gray-50 rounded-lg">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="title">כותרת *</Label>
                                    <Input
                                        id="title"
                                        value={formData.title}
                                        onChange={(e) => setFormData({...formData, title: e.target.value})}
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="instructor_name">שם המרצה</Label>
                                    <Input
                                        id="instructor_name"
                                        value={formData.instructor_name}
                                        onChange={(e) => setFormData({...formData, instructor_name: e.target.value})}
                                    />
                                </div>

                                <div className="space-y-2 md:col-span-2">
                                    <Label htmlFor="description">תיאור</Label>
                                    <Textarea
                                        id="description"
                                        value={formData.description}
                                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                                        rows={3}
                                    />
                                </div>

                                {/* שדות תשלום */}
                                <div className="col-span-1 md:col-span-2 bg-yellow-50 border-2 border-yellow-300 rounded-lg p-4">
                                    <div className="flex items-center gap-3 mb-3">
                                        <input
                                            type="checkbox"
                                            id="is_paid"
                                            checked={formData.is_paid}
                                            onChange={(e) => setFormData({...formData, is_paid: e.target.checked})}
                                            className="w-5 h-5"
                                        />
                                        <Label htmlFor="is_paid" className="text-lg font-bold cursor-pointer">
                                            💰 שידור בתשלום
                                        </Label>
                                    </div>

                                    {formData.is_paid && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                            <div className="space-y-2">
                                                <Label htmlFor="price">מחיר (₪) *</Label>
                                                <Input
                                                    id="price"
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    value={formData.price}
                                                    onChange={(e) => setFormData({...formData, price: parseFloat(e.target.value) || 0})}
                                                    placeholder="99.00"
                                                    required={formData.is_paid}
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="payment_link">קישור לתשלום *</Label>
                                                <Input
                                                    id="payment_link"
                                                    value={formData.payment_link}
                                                    onChange={(e) => setFormData({...formData, payment_link: e.target.value})}
                                                    placeholder="https://payment.easycard.co.il/..."
                                                    required={formData.is_paid}
                                                />
                                            </div>

                                            <div className="space-y-2 md:col-span-2">
                                                <Label htmlFor="payment_description">תיאור התשלום</Label>
                                                <Textarea
                                                    id="payment_description"
                                                    value={formData.payment_description}
                                                    onChange={(e) => setFormData({...formData, payment_description: e.target.value})}
                                                    placeholder="מה כולל השידור, תנאים מיוחדים..."
                                                    rows={3}
                                                />
                                            </div>

                                            <div className="md:col-span-2 bg-blue-50 border border-blue-200 rounded p-3">
                                                <p className="text-sm text-blue-900">
                                                    ℹ️ <strong>חשוב:</strong> הכן את קישור התשלום מראש במערכת הסליקה שלך (Easycard למשל).
                                                    המשתמשים יועברו לקישור זה לתשלום, ורק אחרי תשלום יוכלו לראות את קישור הזום.
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="zoom_link">קישור Zoom *</Label>
                                    <Input
                                        id="zoom_link"
                                        value={formData.zoom_link}
                                        onChange={(e) => setFormData({...formData, zoom_link: e.target.value})}
                                        placeholder="https://zoom.us/j/..."
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="zoom_meeting_id">מזהה פגישה</Label>
                                    <Input
                                        id="zoom_meeting_id"
                                        value={formData.zoom_meeting_id}
                                        onChange={(e) => setFormData({...formData, zoom_meeting_id: e.target.value})}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="zoom_password">סיסמת Zoom</Label>
                                    <Input
                                        id="zoom_password"
                                        value={formData.zoom_password}
                                        onChange={(e) => setFormData({...formData, zoom_password: e.target.value})}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="scheduled_start">תאריך התחלה *</Label>
                                    <Input
                                        id="scheduled_start"
                                        type="datetime-local"
                                        value={formData.scheduled_start}
                                        onChange={(e) => setFormData({...formData, scheduled_start: e.target.value})}
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="scheduled_end">תאריך סיום</Label>
                                    <Input
                                        id="scheduled_end"
                                        type="datetime-local"
                                        value={formData.scheduled_end}
                                        onChange={(e) => setFormData({...formData, scheduled_end: e.target.value})}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="target_audience">קהל יעד *</Label>
                                    <Select
                                        value={formData.target_audience}
                                        onValueChange={(value) => setFormData({...formData, target_audience: value})}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">כל הלקוחות</SelectItem>
                                            <SelectItem value="lifetime">מנויי LIFETIME</SelectItem>
                                            <SelectItem value="subscribers">מנויים</SelectItem>
                                            <SelectItem value="specific_courses">קורסים ספציפיים</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="status">סטטוס</Label>
                                    <Select
                                        value={formData.status}
                                        onValueChange={(value) => setFormData({...formData, status: value})}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="scheduled">מתוכנן</SelectItem>
                                            <SelectItem value="live">LIVE</SelectItem>
                                            <SelectItem value="ended">הסתיים</SelectItem>
                                            <SelectItem value="cancelled">בוטל</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2 md:col-span-2">
                                    <Label htmlFor="thumbnail_url">תמונת תצוגה מקדימה (URL)</Label>
                                    <Input
                                        id="thumbnail_url"
                                        value={formData.thumbnail_url}
                                        onChange={(e) => setFormData({...formData, thumbnail_url: e.target.value})}
                                        placeholder="https://..."
                                    />
                                </div>
                            </div>

                            <div className="flex gap-3 justify-end">
                                <Button type="button" onClick={resetForm} variant="outline">
                                    ביטול
                                </Button>
                                <Button type="submit" disabled={isLoading} className="bg-red-600 hover:bg-red-700">
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                                            שומר...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="w-4 h-4 ml-2" />
                                            {editingEvent ? 'עדכן' : 'צור שידור'}
                                        </>
                                    )}
                                </Button>
                            </div>
                        </form>
                    )}

                    {/* רשימת אירועים */}
                    {isLoading && !showForm ? (
                        <div className="flex justify-center items-center py-12">
                            <Loader2 className="w-8 h-8 animate-spin text-red-600" />
                        </div>
                    ) : events.length === 0 ? (
                        <div className="text-center py-12 text-gray-500">
                            <Radio className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                            <p>אין שידורים מתוכננים</p>
                            <p className="text-sm">לחץ על "שידור חדש" כדי להתחיל</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {events.map((event) => {
                                const timeUntil = getTimeUntilEvent(event.scheduled_start);
                                const eventRegs = registrations.filter(r => r.event_id === event.id && r.notification_type === 'registration');
                                
                                return (
                                    <Card key={event.id} className="hover:shadow-lg transition-shadow">
                                        <CardContent className="p-6">
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                                                        <h3 className="text-xl font-bold">{event.title}</h3>
                                                        {getStatusBadge(event.status)}
                                                        {getAudienceBadge(event.target_audience)}
                                                        {event.is_paid && (
                                                            <Badge className="bg-yellow-500">
                                                                💰 בתשלום - ₪{event.price}
                                                            </Badge>
                                                        )}
                                                        {timeUntil && event.status === 'scheduled' && (
                                                            <Badge className="bg-orange-500">
                                                                <Clock className="w-3 h-3 ml-1" />
                                                                {timeUntil}
                                                            </Badge>
                                                        )}
                                                        {event.notifications_sent && (
                                                            <Badge className="bg-green-500">
                                                                ✉️ נשלחו הודעות
                                                            </Badge>
                                                        )}
                                                        {event.reminder_sent && (
                                                            <Badge className="bg-purple-500">
                                                                ⏰ נשלחה תזכורת
                                                            </Badge>
                                                        )}
                                                    </div>

                                                    {event.description && (
                                                        <p className="text-gray-600 mb-3">{event.description}</p>
                                                    )}

                                                    {event.is_paid && event.payment_description && (
                                                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-3">
                                                            <p className="text-sm text-yellow-900">
                                                                <strong>תיאור התשלום:</strong> {event.payment_description}
                                                            </p>
                                                        </div>
                                                    )}

                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-600">
                                                        <div className="flex items-center gap-2">
                                                            <Calendar className="w-4 h-4" />
                                                            {new Date(event.scheduled_start).toLocaleString('he-IL')}
                                                        </div>
                                                        {event.instructor_name && (
                                                            <div className="flex items-center gap-2">
                                                                <Users className="w-4 h-4" />
                                                                {event.instructor_name}
                                                            </div>
                                                        )}
                                                        {event.zoom_meeting_id && (
                                                            <div className="flex items-center gap-2">
                                                                <Video className="w-4 h-4" />
                                                                מזהה: {event.zoom_meeting_id}
                                                            </div>
                                                        )}
                                                        {event.is_paid && (
                                                            <div className="flex items-center gap-2">
                                                                💰 שילמו: {event.paid_users?.length || 0} משתתפים
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="mt-3 space-y-2">
                                                        <a
                                                            href={event.zoom_link}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="text-blue-600 hover:underline text-sm block"
                                                        >
                                                            🔗 קישור Zoom: {event.zoom_link}
                                                        </a>
                                                        {event.is_paid && event.payment_link && (
                                                            <a
                                                                href={event.payment_link}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-yellow-600 hover:underline text-sm block font-bold"
                                                            >
                                                                💳 קישור תשלום: {event.payment_link}
                                                            </a>
                                                        )}

                                                        {/* 🔥 כפתור העתקת קישור רישום */}
                                                        <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 mt-2">
                                                            <p className="text-sm text-purple-900 font-bold mb-2">
                                                                📋 קישור רישום ללקוחות חיצוניים:
                                                            </p>
                                                            <div className="flex gap-2">
                                                                <Input
                                                                    value={`${window.location.origin}/LiveStreamRegister?event=${event.id}`}
                                                                    readOnly
                                                                    className="text-xs"
                                                                />
                                                                <Button
                                                                    onClick={() => copyRegistrationLink(event.id)}
                                                                    size="sm"
                                                                    className="bg-purple-600 hover:bg-purple-700 whitespace-nowrap"
                                                                >
                                                                    📋 העתק
                                                                </Button>
                                                            </div>
                                                            <p className="text-xs text-purple-700 mt-1">
                                                                💡 לקוחות שיקבלו את הקישור יצטרכו להירשם לפני הכניסה לזום
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex flex-col gap-2 mr-4">
                                                    {!event.notifications_sent && event.status === 'scheduled' && (
                                                        <Button
                                                            onClick={() => sendNotifications(event)}
                                                            size="sm"
                                                            className="bg-green-600 hover:bg-green-700"
                                                            title="שלח הודעות הכרזה"
                                                            disabled={isLoading}
                                                        >
                                                            <Send className="w-4 h-4 ml-2" />
                                                            הודעות
                                                        </Button>
                                                    )}
                                                    {!event.reminder_sent && event.status === 'scheduled' && timeUntil && (
                                                        <Button
                                                            onClick={() => sendReminder(event)}
                                                            size="sm"
                                                            className="bg-orange-600 hover:bg-orange-700"
                                                            title="שלח תזכורת למשתתפים"
                                                            disabled={isLoading}
                                                        >
                                                            <Bell className="w-4 h-4 ml-2" />
                                                            תזכורת
                                                        </Button>
                                                    )}
                                                    <Button
                                                        onClick={() => handleEdit(event)}
                                                        size="sm"
                                                        variant="outline"
                                                        disabled={isLoading}
                                                    >
                                                        <Edit2 className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        onClick={() => handleDelete(event.id)}
                                                        size="sm"
                                                        variant="outline"
                                                        className="text-red-600 hover:bg-red-50"
                                                        disabled={isLoading}
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </div>

                                            <div className="mt-4 flex flex-wrap gap-2">
                                                {/* כפתור צפייה ברשימת נרשמים */}
                                                <Button
                                                    onClick={() => viewEventRegistrations(event)}
                                                    size="sm"
                                                    variant="outline"
                                                    className="bg-purple-50 border-purple-300 text-purple-700 hover:bg-purple-100"
                                                >
                                                    <Users className="w-4 h-4 ml-2" />
                                                    נרשמים ({eventRegs.length})
                                                </Button>

                                                {/* כפתור הורדת רשימה */}
                                                {eventRegs.length > 0 && (
                                                    <Button
                                                        onClick={() => downloadRegistrations(event)}
                                                        size="sm"
                                                        variant="outline"
                                                        className="bg-green-50 border-green-300 text-green-700 hover:bg-green-100"
                                                    >
                                                        <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                                        </svg>
                                                        הורד רשימה (CSV)
                                                    </Button>
                                                )}
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* מודל רשימה כללית של כל הנרשמים */}
            <AnimatePresence>
                {showAllRegistrationsModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 z-[10000] flex items-center justify-center p-4"
                        onClick={() => setShowAllRegistrationsModal(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0.9 }}
                            className="bg-white rounded-xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between z-10">
                                <h3 className="text-xl font-bold">
                                    📊 רשימה כללית - כל הנרשמים לשידורים ({allRegistrations.length})
                                </h3>
                                <div className="flex gap-2">
                                    <Button
                                        onClick={() => {
                                            const subject = prompt('נושא ההודעה:');
                                            const body = prompt('תוכן ההודעה:');
                                            if (subject && body) {
                                                sendBulkNotification(allRegistrations, { subject, body });
                                            }
                                        }}
                                        className="bg-blue-600 hover:bg-blue-700"
                                        size="sm"
                                        disabled={isLoading}
                                    >
                                        <Send className="w-4 h-4 ml-2" />
                                        שלח הודעה לכולם
                                    </Button>
                                    <Button onClick={() => setShowAllRegistrationsModal(false)} variant="ghost" size="icon">
                                        <X className="w-5 h-5" />
                                    </Button>
                                </div>
                            </div>

                            <div className="p-6 overflow-y-auto flex-1">
                                {allRegistrations.length === 0 ? (
                                    <div className="text-center py-12 text-gray-500">
                                        <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                                        <p>אין נרשמים כלל</p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        <div className="border rounded-lg overflow-hidden">
                                            <table className="w-full">
                                                <thead className="bg-gray-50 border-b">
                                                    <tr>
                                                        <th className="p-3 text-right text-sm font-semibold">#</th>
                                                        <th className="p-3 text-right text-sm font-semibold">שם מלא</th>
                                                        <th className="p-3 text-right text-sm font-semibold">מייל</th>
                                                        <th className="p-3 text-right text-sm font-semibold">טלפון</th>
                                                        <th className="p-3 text-right text-sm font-semibold">שידור</th>
                                                        <th className="p-3 text-right text-sm font-semibold">תאריך רישום</th>
                                                        <th className="p-3 text-right text-sm font-semibold">פעולות</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="bg-white divide-y divide-gray-200">
                                                    {allRegistrations.map((reg, idx) => {
                                                        const relatedEvent = events.find(e => e.id === reg.event_id);
                                                        return (
                                                            <tr key={reg.id} className="hover:bg-gray-50">
                                                                <td className="p-3 text-sm">{idx + 1}</td>
                                                                <td className="p-3 text-sm font-medium">{reg.user_full_name || 'לא צוין'}</td>
                                                                <td className="p-3 text-sm">{reg.user_email}</td>
                                                                <td className="p-3 text-sm">{reg.user_phone || 'לא צוין'}</td>
                                                                <td className="p-3 text-sm text-blue-600">{relatedEvent?.title || 'לא ידוע'}</td>
                                                                <td className="p-3 text-sm text-gray-600">
                                                                    {new Date(reg.created_date).toLocaleString('he-IL')}
                                                                </td>
                                                                <td className="p-3">
                                                                    <Button
                                                                        onClick={() => deleteRegistration(reg.id)}
                                                                        size="sm"
                                                                        variant="ghost"
                                                                        className="text-red-600 hover:bg-red-50"
                                                                        disabled={isLoading}
                                                                    >
                                                                        <Trash2 className="w-4 h-4" />
                                                                    </Button>
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* מודל רשימת נרשמים לשידור ספציפי - עם אפשרות מחיקה */}
            <AnimatePresence>
                {viewingEventRegistrations && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 z-[10000] flex items-center justify-center p-4"
                        onClick={() => setViewingEventRegistrations(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.9 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0.9 }}
                            className="bg-white rounded-xl max-w-4xl w-full max-h-[80vh] overflow-hidden flex flex-col shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between z-10">
                                <h3 className="text-xl font-bold">
                                    נרשמים ל: {viewingEventRegistrations.event.title}
                                </h3>
                                <Button onClick={() => setViewingEventRegistrations(null)} variant="ghost" size="icon">
                                    <X className="w-5 h-5" />
                                </Button>
                            </div>

                            <div className="p-6 overflow-y-auto flex-1">
                                {viewingEventRegistrations.registrations.length === 0 ? (
                                    <div className="text-center py-12 text-gray-500">
                                        <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                                        <p>אין נרשמים לשידור זה</p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                                            <p className="text-sm text-blue-900">
                                                <strong>📊 סה"כ נרשמים:</strong> {viewingEventRegistrations.registrations.length}
                                            </p>
                                        </div>

                                        <div className="border rounded-lg overflow-hidden">
                                            <table className="w-full">
                                                <thead className="bg-gray-50 border-b">
                                                    <tr>
                                                        <th className="p-3 text-right text-sm font-semibold">#</th>
                                                        <th className="p-3 text-right text-sm font-semibold">שם מלא</th>
                                                        <th className="p-3 text-right text-sm font-semibold">מייל</th>
                                                        <th className="p-3 text-right text-sm font-semibold">טלפון</th>
                                                        <th className="p-3 text-right text-sm font-semibold">תאריך רישום</th>
                                                        <th className="p-3 text-right text-sm font-semibold">פעולות</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="bg-white divide-y divide-gray-200">
                                                    {viewingEventRegistrations.registrations.map((reg, idx) => (
                                                        <tr key={reg.id} className="border-b hover:bg-gray-50">
                                                            <td className="p-3 text-sm">{idx + 1}</td>
                                                            <td className="p-3 text-sm font-medium">{reg.user_full_name || 'לא צוין'}</td>
                                                            <td className="p-3 text-sm">{reg.user_email}</td>
                                                            <td className="p-3 text-sm">{reg.user_phone || 'לא צוין'}</td>
                                                            <td className="p-3 text-sm text-gray-600">
                                                                {new Date(reg.created_date).toLocaleString('he-IL')}
                                                            </td>
                                                            <td className="p-3">
                                                                <Button
                                                                    onClick={() => deleteRegistration(reg.id)}
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    className="text-red-600 hover:bg-red-50"
                                                                    disabled={isLoading}
                                                                >
                                                                    <Trash2 className="w-4 h-4" />
                                                                </Button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>

                                        <div className="flex justify-end mt-4">
                                            <Button
                                                onClick={() => downloadRegistrations(viewingEventRegistrations.event)}
                                                className="bg-green-600 hover:bg-green-700"
                                            >
                                                <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                                </svg>
                                                הורד רשימה (CSV)
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
