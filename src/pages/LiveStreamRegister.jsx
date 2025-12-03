
import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Video, CheckCircle, Loader2, AlertCircle } from 'lucide-react';

export default function LiveStreamRegister() {
    const [status, setStatus] = useState('loading'); // loading, form, success, error
    const [message, setMessage] = useState('');
    const [event, setEvent] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [formData, setFormData] = useState({
        full_name: '',
        phone: '',
        email: ''
    });

    useEffect(() => {
        loadEvent();
    }, []);

    const loadEvent = async () => {
        try {
            const urlParams = new URLSearchParams(window.location.search);
            const eventId = urlParams.get('event');

            if (!eventId) {
                setStatus('error');
                setMessage('❌ קישור לא תקין - חסר מזהה שידור');
                return;
            }

            const events = await base44.entities.LiveEvent.list();
            const foundEvent = events.find(e => e.id === eventId);

            if (!foundEvent) {
                setStatus('error');
                setMessage('❌ השידור לא נמצא במערכת');
                return;
            }

            // בדיקה אם השידור עדיין רלוונטי
            if (foundEvent.status === 'cancelled') {
                setStatus('error');
                setMessage('❌ השידור בוטל');
                return;
            }

            if (foundEvent.status === 'ended') {
                setStatus('error');
                setMessage('⏰ השידור הסתיים');
                return;
            }

            setEvent(foundEvent);
            setStatus('form');
        } catch (error) {
            console.error('Error loading event:', error);
            setStatus('error');
            setMessage('❌ שגיאה בטעינת פרטי השידור');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.full_name || !formData.full_name.trim()) {
            alert('אנא הזן שם מלא');
            return;
        }

        if (!formData.phone || !formData.phone.trim()) {
            alert('אנא הזן מספר טלפון');
            return;
        }

        if (!formData.email || !formData.email.trim()) {
            alert('אנא הזן כתובת מייל');
            return;
        }

        setIsSubmitting(true);

        try {
            // רישום המשתתף עם שם מלא!
            await base44.entities.LiveNotification.create({
                event_id: event.id,
                user_id: `external_${Date.now()}`,
                user_email: formData.email,
                user_phone: formData.phone,
                user_full_name: formData.full_name, // 🔥 הוספנו שם מלא!
                notification_type: 'registration',
                channels_sent: ['web'],
                email_status: 'pending',
                in_app_read: true
            });

            // שליחת מייל למנהל
            try {
                await base44.integrations.Core.SendEmail({
                    to: 'merkaznofah@gmail.com',
                    subject: `🎥 רישום חדש לשידור חי: ${event.title}`,
                    body: `
משתתף חדש נרשם לשידור חי!

📺 שידור: ${event.title}
👤 שם: ${formData.full_name}
📞 טלפון: ${formData.phone}
📧 מייל: ${formData.email}

📅 תאריך השידור: ${new Date(event.scheduled_start).toLocaleString('he-IL')}

---
מערכת מרכז נופך
                    `.trim()
                });
            } catch (e) {
                console.error('Error sending admin email:', e);
            }

            // שליחת מייל למשתתף
            try {
                await base44.integrations.Core.SendEmail({
                    to: formData.email,
                    subject: `✅ נרשמת בהצלחה לשידור חי: ${event.title}`,
                    body: `
שלום ${formData.full_name},

✅ נרשמת בהצלחה לשידור החי!

📺 ${event.title}
${event.description ? `\n${event.description}\n` : ''}
📅 ${new Date(event.scheduled_start).toLocaleString('he-IL')}
${event.instructor_name ? `👨‍🏫 מרצה: ${event.instructor_name}` : ''}

🔗 קישור להצטרפות:
${event.zoom_link}

${event.zoom_meeting_id ? `מזהה פגישה: ${event.zoom_meeting_id}` : ''}
${event.zoom_password ? `סיסמה: ${event.zoom_password}` : ''}

💡 שמור את הקישור - תוכל להשתמש בו בזמן השידור.

📞 שאלות? צור קשר: 054-797-0461

בברכה,
מערכת מרכז נופך
                    `.trim()
                });
            } catch (e) {
                console.error('Error sending participant email:', e);
            }

            setStatus('success');
            setMessage(`✅ נרשמת בהצלחה!\n\n📧 קישור הזום נשלח למייל שלך.\n\n🎥 מעביר אותך לשידור...`);

            // מעבר לזום אחרי 3 שניות
            setTimeout(() => {
                window.location.href = event.zoom_link;
            }, 3000);

        } catch (error) {
            console.error('Error registering:', error);
            setStatus('error');
            setMessage('❌ שגיאה ברישום. אנא נסה שוב.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-pink-50 flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-md"
            >
                <Card className="shadow-2xl">
                    <CardHeader className="text-center">
                        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            {status === 'loading' && <Loader2 className="w-10 h-10 text-red-600 animate-spin" />}
                            {status === 'form' && <Video className="w-10 h-10 text-red-600" />}
                            {status === 'success' && <CheckCircle className="w-10 h-10 text-green-600" />}
                            {status === 'error' && <AlertCircle className="w-10 h-10 text-red-600" />}
                        </div>
                        <CardTitle className="text-2xl font-bold">
                            {status === 'loading' && 'טוען...'}
                            {status === 'form' && '🎥 רישום לשידור חי'}
                            {status === 'success' && 'נרשמת בהצלחה!'}
                            {status === 'error' && 'שגיאה'}
                        </CardTitle>
                    </CardHeader>

                    <CardContent>
                        {status === 'loading' && (
                            <div className="text-center py-8">
                                <p className="text-gray-600">טוען פרטי שידור...</p>
                            </div>
                        )}

                        {status === 'form' && event && (
                            <>
                                <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4 mb-6">
                                    <h3 className="text-lg font-bold text-red-900 mb-2">{event.title}</h3>
                                    {event.description && (
                                        <p className="text-sm text-red-800 mb-2">{event.description}</p>
                                    )}
                                    <div className="text-sm text-red-700">
                                        <p>📅 {new Date(event.scheduled_start).toLocaleString('he-IL')}</p>
                                        {event.instructor_name && <p>👨‍🏫 {event.instructor_name}</p>}
                                    </div>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-4">
                                    <div>
                                        <Label htmlFor="full_name">שם מלא *</Label>
                                        <Input
                                            id="full_name"
                                            value={formData.full_name}
                                            onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                                            placeholder="שם מלא"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="phone">טלפון *</Label>
                                        <Input
                                            id="phone"
                                            type="tel"
                                            value={formData.phone}
                                            onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                            placeholder="050-1234567"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="email">מייל *</Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            value={formData.email}
                                            onChange={(e) => setFormData({...formData, email: e.target.value})}
                                            placeholder="example@email.com"
                                            required
                                        />
                                        <p className="text-xs text-gray-500 mt-1">
                                            קישור הזום יישלח למייל זה
                                        </p>
                                    </div>

                                    <Button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="w-full h-12 bg-red-600 hover:bg-red-700 text-white font-bold"
                                    >
                                        {isSubmitting ? (
                                            <>
                                                <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                                                מעבד...
                                            </>
                                        ) : (
                                            <>
                                                <Video className="w-5 h-5 ml-2" />
                                                הרשם והצטרף לשידור
                                            </>
                                        )}
                                    </Button>
                                </form>
                            </>
                        )}

                        {status === 'success' && (
                            <div className="text-center py-4 space-y-4">
                                <div className="bg-green-50 border-2 border-green-200 rounded-lg p-6">
                                    <p className="text-green-900 whitespace-pre-wrap font-semibold">{message}</p>
                                </div>
                            </div>
                        )}

                        {status === 'error' && (
                            <div className="text-center py-4 space-y-4">
                                <div className="bg-red-50 border-2 border-red-200 rounded-lg p-6">
                                    <p className="text-red-900 whitespace-pre-wrap font-semibold">{message}</p>
                                </div>

                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                    <p className="text-sm text-gray-700 mb-2">💡 צריך עזרה?</p>
                                    <a
                                        href="tel:054-797-0461"
                                        className="text-lg font-bold text-blue-600 hover:text-blue-700"
                                    >
                                        📞 054-797-0461
                                    </a>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    );
}
