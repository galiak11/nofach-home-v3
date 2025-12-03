
import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Clock, CheckCircle, XCircle, AlertTriangle, Loader2 } from 'lucide-react';

export default function ActivateTrial() {
    const [status, setStatus] = useState('loading');
    const [message, setMessage] = useState('');
    const [token, setToken] = useState('');
    const [tokenHash, setTokenHash] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);

    const [formData, setFormData] = useState({
        full_name: '',
        phone: '',
        email: '' // עכשיו יהיה חובה
    });

    // 🔥🔥🔥 חסימה נוספת ספציפית לדף זה
    useEffect(() => {
        const killAuth = () => {
            // הסרת כל דבר מחוץ ל-root
            document.body.querySelectorAll(':scope > *').forEach(el => {
                if (el.id !== 'root' && el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE' && el.tagName !== 'LINK') { // Added LINK to exclude stylesheets
                    const text = (el.textContent || '').toLowerCase();
                    if (text.includes('google') || text.includes('sign in') || text.includes('welcome')) {
                        console.log('🔥 ActivateTrial: Removing auth element');
                        el.remove();
                    }
                }
            });
        };

        killAuth();
        const interval = setInterval(killAuth, 10);
        const timeout = setTimeout(() => clearInterval(interval), 10000);

        return () => {
            clearInterval(interval);
            clearTimeout(timeout);
        };
    }, []);

    // 🔥 חסימה אגרסיבית של base44 auth
    useEffect(() => {
        const removeAuthUI = () => {
            const authElements = document.querySelectorAll('body > div:not(#root), body > aside, body > section');
            authElements.forEach(el => {
                const text = el.textContent || '';
                if (
                    text.includes('Google') ||
                    text.includes('Welcome to AppFlow') ||
                    text.includes('Sign in to continue') ||
                    text.includes('Continue with Google')
                ) {
                    console.log('🔥🔥🔥🔥 REMOVING AUTH ELEMENT:', el);
                    el.remove();
                }
            });
        };

        // הרצה כל 50ms
        const interval = setInterval(removeAuthUI, 50);

        // הרצה ראשונית
        removeAuthUI();

        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const urlToken = urlParams.get('t');
        const urlHash = urlParams.get('h');

        if (!urlToken) {
            setStatus('error');
            setMessage('❌ קישור לא תקין - חסר טוקן');
            return;
        }

        setToken(urlToken);
        setTokenHash(urlHash || '');
        validateToken(urlToken, urlHash);
    }, []);

    const hashToken = async (token) => {
        const encoder = new TextEncoder();
        const data = encoder.encode(token);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    };

    const validateToken = async (urlToken, urlHash) => {
        try {
            const calculatedHash = await hashToken(urlToken);
            const links = await base44.entities.GeneralTrialLink.list();
            const link = links.find(l => l.token_hash === calculatedHash);

            if (!link) {
                setStatus('error');
                setMessage('❌ קישור לא תקף או לא נמצא במערכת');
                return;
            }

            const now = new Date();
            const expiresAt = new Date(link.expires_at);
            
            if (now > expiresAt) {
                setStatus('error');
                setMessage('⏰ הקישור פג תוקף!\n\nהקישור היה תקף ל-48 שעות בלבד.\nאנא פנה לנציג המערכת לקישור חדש.');
                return;
            }

            if (link.status === 'used') {
                setStatus('error');
                setMessage('🔒 הקישור כבר שומש!\n\nקישור זה חד-פעמי וכבר הופעל.\nאנא פנה לנציג המערכת לקישור חדש.');
                return;
            }

            if (link.status === 'rejected') {
                setStatus('error');
                setMessage('❌ הקישור נדחה על ידי המנהל');
                return;
            }

            if (link.status === 'expired') {
                setStatus('error');
                setMessage('⏰ הקישור פג תוקף');
                return;
            }

            if (link.approval_status === 'pending') {
                setStatus('error');
                setMessage('⏳ הקישור ממתין לאישור מנהל\n\nאנא המתן לאישור או פנה למנהל המערכת.');
                return;
            }

            if (link.status !== 'active') {
                setStatus('error');
                setMessage('❌ הקישור אינו פעיל');
                return;
            }

            setStatus('form');
            
        } catch (error) {
            console.error('Error validating token:', error);
            setStatus('error');
            setMessage('❌ שגיאה בבדיקת הקישור: ' + (error.message || 'נסה שוב'));
        }
    };

    const handleActivate = async (e) => {
        e.preventDefault();
        
        // ולידציה חזקה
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

        setIsProcessing(true);

        try {
            const calculatedHash = await hashToken(token);
            const links = await base44.entities.GeneralTrialLink.list();
            const link = links.find(l => l.token_hash === calculatedHash);

            if (!link) {
                throw new Error('הקישור לא נמצא');
            }

            // בדיקה אם הקישור כבר שומש
            if (link.status === 'used') {
                setStatus('error');
                setMessage('🔒 קישור זה כבר שומש!\n\nכל קישור ניסיון תקף לשימוש חד-פעמי בלבד.\n\nאם אתה זקוק למנוי ניסיון, אנא בקש קישור חדש מנציג המערכת.');
                setIsProcessing(false);
                return;
            }

            const clients = await base44.entities.Client.list();
            let client = clients.find(c => 
                c.phone === formData.phone || 
                c.email?.toLowerCase() === formData.email?.toLowerCase()
            );

            const now = new Date();
            const trialEnd = new Date(now.getTime() + (48 * 60 * 60 * 1000)); // 48 שעות = 2 ימים

            // 🔥 טעינת כל האפליקציות לצורך הגדרת הרשאות TEMP לכולן
            const allApps = await base44.entities.AppInfo.list();
            const coursePermissions = allApps.map(app => ({
                course_name: app.name,
                access_type: 'temp',
                start_date: now.toISOString().split('T')[0],
                end_date: trialEnd.toISOString().split('T')[0],
                granted_by: link.issued_by_name,
                granted_at: now.toISOString(),
                note: 'הרשאה זמנית דרך קישור ניסיון 48 שעות'
            }));

            if (client) {
                // לקוח קיים - בדוק אם כבר השתמש בניסיון
                if (client.temp_trial_used) {
                    setStatus('error');
                    setMessage('⚠️ כבר השתמשת במנוי ניסיון בעבר!\n\nכל לקוח יכול להשתמש במנוי ניסיון פעם אחת בלבד.\n\n📞 ליצירת קשר: 054-797-0461');
                    setIsProcessing(false);
                    return;
                }

                // עדכן את המנוי
                await base44.entities.Client.update(client.id, {
                    subscription_type: 'temp_lifetime',
                    original_subscription_type: client.subscription_type || 'ללא',
                    subscription_start_date: now.toISOString().split('T')[0],
                    subscription_end_date: trialEnd.toISOString().split('T')[0],
                    status: 'active',
                    full_name: formData.full_name,
                    email: formData.email,
                    temp_trial_used: true,
                    course_permissions: coursePermissions
                });
            } else {
                // לקוח חדש - צור
                const username = formData.phone.replace(/[^0-9]/g, '');
                const tempPassword = Math.random().toString(36).substring(2, 10);

                client = await base44.entities.Client.create({
                    username: username,
                    password: tempPassword,
                    full_name: formData.full_name,
                    email: formData.email,
                    phone: formData.phone,
                    subscription_type: 'temp_lifetime',
                    original_subscription_type: 'ללא',
                    subscription_start_date: now.toISOString().split('T')[0],
                    subscription_end_date: trialEnd.toISOString().split('T')[0],
                    status: 'active',
                    registration_date: now.toISOString(),
                    temp_trial_used: true,
                    course_permissions: coursePermissions
                });

                // שליחת מייל ללקוח עם פרטי התחברות
                try {
                    await base44.integrations.Core.SendEmail({
                        to: formData.email,
                        subject: `🎉 מנוי ניסיון 48 שעות הופעל - מרכז נופך`,
                        body: `
שלום ${formData.full_name},

🎉 מנוי הניסיון שלך הופעל בהצלחה!

📋 פרטי התחברות:
שם משתמש: ${username}
סיסמה: ${tempPassword}

🔗 כניסה לאתר:
${window.location.origin}

⏰ משך הניסיון: 48 שעות (מסתיים ב-${trialEnd.toLocaleString('he-IL')})

💡 במהלך תקופת הניסיון תוכל לגשת לכל האפליקציות והקורסים במערכת.

⚠️ קישור הניסיון חד-פעמי: קישור זה נשרף ולא ניתן להשתמש בו שוב.

📞 שאלות? צור קשר: 054-797-0461

בברכה,
מערכת מרכז נופך
                        `.trim()
                    });
                } catch (emailError) {
                    console.error('Error sending email to client:', emailError);
                }
            }

            // 🔥 עדכון הקישור לסטטוס "used" - הקישור נשרף!
            await base44.entities.GeneralTrialLink.update(link.id, {
                status: 'used',
                used_by_client_id: client.id,
                used_by_client_name: formData.full_name,
                used_at: now.toISOString()
            });

            // שליחת מייל למנהל
            try {
                await base44.integrations.Core.SendEmail({
                    to: 'merkaznofah@gmail.com',
                    subject: `🎁 מנוי ניסיון 48 שעות הופעל - ${formData.full_name}`,
                    body: `
מנוי ניסיון חדש הופעל!

👤 פרטי הלקוח:
שם: ${formData.full_name}
טלפון: ${formData.phone}
מייל: ${formData.email}

📋 פרטי המנוי:
סוג מנוי: מנוי פעיל (זמני)
תאריך התחלה: ${now.toLocaleString('he-IL')}
תאריך סיום: ${trialEnd.toLocaleString('he-IL')}
משך: 48 שעות

🔐 הרשאות אפליקציות: כל האפליקציות (${allApps.length}) מוגדרות כ-TEMP עד ${trialEnd.toLocaleDateString('he-IL')}

🔗 יוצר הקישור:
${link.issued_by_name} (${link.issued_by_role === 'admin' ? 'מנהל' : 'עובד'})

🔥 הקישור נשרף ולא ניתן להשתמש בו שוב.

💡 המערכת תשלח התראה אוטומטית כאשר המנוי יפוג.

---
מערכת מרכז נופך
                    `.trim()
                });
            } catch (e) {
                console.error('Error sending admin notification:', e);
            }

            // ✅ התחברות אוטומטית!
            localStorage.setItem('currentUser', JSON.stringify(client));
            
            setStatus('success');
            setMessage(`✅ מנוי הניסיון הופעל בהצלחה!\n\n🎁 קיבלת גישה מלאה ל-48 שעות\n\n📧 פרטי התחברות נשלחו למייל\n\n⏰ מעביר אותך לאפליקציות...`);

            // מעבר לדף הראשי אחרי 3 שניות
            setTimeout(() => {
                window.location.href = '/';
            }, 3000);

        } catch (error) {
            console.error('Error activating trial:', error);
            setStatus('error');
            setMessage('❌ שגיאה בהפעלת מנוי הניסיון: ' + (error.message || 'נסה שוב'));
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-purple-50 flex items-center justify-center p-4" style={{ position: 'relative', zIndex: 99999 }}>
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-md"
                style={{ position: 'relative', zIndex: 99999 }}
            >
                <Card className="shadow-2xl" style={{ position: 'relative', zIndex: 99999, backgroundColor: 'white' }}>
                    <CardHeader className="text-center">
                        <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            {status === 'loading' && <Loader2 className="w-10 h-10 text-orange-600 animate-spin" />}
                            {status === 'form' && <Clock className="w-10 h-10 text-orange-600" />}
                            {status === 'success' && <CheckCircle className="w-10 h-10 text-green-600" />}
                            {status === 'error' && <XCircle className="w-10 h-10 text-red-600" />}
                        </div>
                        <CardTitle className="text-2xl font-bold">
                            {status === 'loading' && 'בודק קישור...'}
                            {status === 'form' && '🎁 מנוי ניסיון 48 שעות'}
                            {status === 'success' && 'הופעל בהצלחה!'}
                            {status === 'error' && 'שגיאה'}
                        </CardTitle>
                    </CardHeader>

                    <CardContent>
                        {status === 'loading' && (
                            <div className="text-center py-8">
                                <p className="text-gray-600">בודק את תקינות הקישור...</p>
                            </div>
                        )}

                        {status === 'form' && (
                            <form onSubmit={handleActivate} className="space-y-4">
                                <div className="bg-orange-50 border-2 border-orange-200 rounded-lg p-4 mb-6">
                                    <p className="text-sm text-orange-900 font-semibold mb-2">
                                        🎉 ברוך הבא למנוי ניסיון!
                                    </p>
                                    <ul className="text-xs text-orange-800 space-y-1 mr-4">
                                        <li>✨ גישה מלאה לכל האפליקציות</li>
                                        <li>⏰ למשך 48 שעות מדויקות</li>
                                        <li>🎓 כל הקורסים והשיעורים</li>
                                    </ul>
                                </div>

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
                                        פרטי ההתחברות יישלחו למייל זה
                                    </p>
                                </div>

                                <Button
                                    type="submit"
                                    disabled={isProcessing}
                                    className="w-full h-12 bg-orange-600 hover:bg-orange-700 text-white font-bold"
                                >
                                    {isProcessing ? (
                                        <>
                                            <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                                            מפעיל...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle className="w-5 h-5 ml-2" />
                                            הפעל מנוי ניסיון
                                        </>
                                    )}
                                </Button>
                            </form>
                        )}

                        {status === 'success' && (
                            <div className="text-center py-4 space-y-4">
                                <div className="bg-green-50 border-2 border-green-200 rounded-lg p-6">
                                    <p className="text-green-900 whitespace-pre-wrap">{message}</p>
                                </div>

                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                    <p className="text-sm text-gray-700">
                                        💡 תועבר אוטומטית לאפליקציות בעוד כמה שניות...
                                    </p>
                                </div>
                            </div>
                        )}

                        {status === 'error' && (
                            <div className="text-center py-4 space-y-4">
                                <div className="bg-red-50 border-2 border-red-200 rounded-lg p-6">
                                    <AlertTriangle className="w-12 h-12 text-red-600 mx-auto mb-4" />
                                    <p className="text-red-900 whitespace-pre-wrap font-semibold">{message}</p>
                                </div>

                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                    <p className="text-sm text-gray-600 mb-2">
                                        💡 צריך עזרה?
                                    </p>
                                    <a
                                        href="tel:054-797-0461"
                                        className="text-lg font-bold text-blue-600 hover:text-blue-700"
                                    >
                                        📞 054-797-0461
                                    </a>
                                </div>

                                <Button
                                    onClick={() => window.location.href = '/'}
                                    variant="outline"
                                    className="w-full"
                                >
                                    חזרה לאתר
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    );
}
