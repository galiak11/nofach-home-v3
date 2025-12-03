
import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import { CheckCircle, XCircle, Loader2, Mail, AlertTriangle, Home, User, Lock, Eye, EyeOff } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function MagicLogin() {
    const [status, setStatus] = useState('validating');
    const [message, setMessage] = useState('מאמת את הקישור...');
    const [showSetupForm, setShowSetupForm] = useState(false);
    const [setupFormData, setSetupFormData] = useState({
        username: '',
        password: '',
        confirmPassword: ''
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [validatedData, setValidatedData] = useState(null);

    // 🔥 חסימה אגרסיבית של base44 auth - ייחודית ל-MagicLogin
    useEffect(() => {
        document.documentElement.classList.add('modal-open');
        
        // הסתרת כל דבר של base44 auth
        const nukeBase44Auth = () => {
            // הסרת כל div מחוץ ל-root
            document.querySelectorAll('body > *:not(#root)').forEach(el => {
                // Ensure it's an HTMLElement and not script/style before checking textContent
                if (el instanceof HTMLElement && el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE') {
                    const text = (el.textContent || '').toLowerCase();
                    if (text.includes('google') || text.includes('sign in') || text.includes('appflow') || text.includes('continue')) {
                        el.remove();
                    }
                }
            });

            // הסרת iframes
            document.querySelectorAll('iframe:not(#root iframe)').forEach(frame => frame.remove());

            // הסרת dialogs
            document.querySelectorAll('[role="dialog"]:not(#root [role="dialog"])').forEach(el => el.remove());
        };

        // הרצה מיידית
        nukeBase44Auth();
        
        // הרצה חוזרת כל 50ms למשך 10 שניות
        const interval = setInterval(nukeBase44Auth, 50);
        const timeout = setTimeout(() => clearInterval(interval), 10000);

        // CSS חזק לחסימה
        const style = document.createElement('style');
        style.id = 'magic-login-blocker';
        style.textContent = `
            /* חסימת base44 auth */
            body > *:not(#root) {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
            }

            body > #root {
                display: block !important;
                visibility: visible !important;
                opacity: 1 !important;
                z-index: 99999 !important;
            }

            iframe:not(#root iframe),
            [role="dialog"]:not(#root [role="dialog"]) {
                display: none !important;
            }
        `;
        document.head.appendChild(style);
        
        return () => {
            document.documentElement.classList.remove('modal-open');
            clearInterval(interval);
            clearTimeout(timeout);
            const styleEl = document.getElementById('magic-login-blocker');
            if (styleEl) styleEl.remove();
        };
    }, []);

    useEffect(() => {
        const validateToken = async () => {
            try {
                const urlParams = new URLSearchParams(window.location.search);
                const token = urlParams.get('token');
                const leadId = urlParams.get('lead');

                console.log('🔐 MagicLogin - Validating token:', { token: token ? 'YES' : 'NO', leadId });

                if (!token || token.trim() === '') {
                    console.error('❌ No token found in URL');
                    setStatus('no_token');
                    setMessage('הקישור לא תקין - חסר טוקן אימות');
                    return;
                }

                const allLinks = await base44.entities.GeneralTrialLink.list();
                const trialLink = allLinks.find(l => l.token_hash === token);
                
                if (!trialLink) {
                    console.error('❌ Token not found in database');
                    setStatus('invalid');
                    setMessage('הקישור לא תקין או שנמחק מהמערכת');
                    return;
                }

                const now = new Date();
                const expiresAt = new Date(trialLink.expires_at);
                
                if (now > expiresAt) {
                    console.error('⏰ Token expired');
                    setStatus('expired');
                    setMessage('הקישור פג תוקף (תקף ל-48 שעות בלבד)');
                    return;
                }

                if (trialLink.status === 'used') {
                    console.error('🔒 Token already used');
                    setStatus('used');
                    setMessage('הקישור כבר נוצל. כל קישור הוא חד-פעמי. רק מנהל יכול לשלוח קישור נוסף.');
                    return;
                }

                let leadInfo = null;

                if (leadId) {
                    const leads = await base44.entities.NewLead.filter({ id: leadId });
                    if (leads && leads.length > 0) {
                        leadInfo = leads[0];
                        
                        if (leadInfo.temp_trial_used) {
                            setStatus('invalid');
                            setMessage('❌ כבר השתמשת בקישור זמני בעבר. ניתן לקבל רק קישור אחד. ליצירת קשר: 054-797-0461');
                            return;
                        }

                        const allClients = await base44.entities.Client.list();
                        const existingClient = allClients.find(c => 
                            (c.email?.toLowerCase() === leadInfo.email?.toLowerCase() && leadInfo.email) ||
                            (c.phone === leadInfo.phone && leadInfo.phone)
                        );
                        
                        if (existingClient && existingClient.temp_trial_used) {
                            setStatus('invalid');
                            setMessage('❌ כבר השתמשת בקישור זמני בעבר. ניתן לקבל רק קישור אחד. ליצירת קשר: 054-797-0461');
                            return;
                        }
                    }
                }

                setValidatedData({
                    token,
                    leadId,
                    leadInfo,
                    trialLink
                });

                setStatus('setup_required');
                setMessage('הקישור תקין! כעת נא להגדיר את פרטי החשבון שלך');
                setShowSetupForm(true);

            } catch (error) {
                console.error('❌ Error validating token:', error);
                setStatus('invalid');
                setMessage(`שגיאה באימות הקישור: ${error.message || 'נסה שוב או פנה לתמיכה: 054-797-0461'}`);
            }
        };

        validateToken();
    }, []);

    const handleSetupSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setMessage('');

        try {
            if (!setupFormData.username || setupFormData.username.trim().length < 3) {
                throw new Error('שם המשתמש חייב להכיל לפחות 3 תווים');
            }

            if (!setupFormData.password || setupFormData.password.length < 6) {
                throw new Error('הסיסמה חייבת להכיל לפחות 6 תווים');
            }

            if (setupFormData.password !== setupFormData.confirmPassword) {
                throw new Error('הסיסמאות אינן תואמות');
            }

            const allClients = await base44.entities.Client.list();
            const usernameExists = allClients.find(c => 
                c.username?.toLowerCase() === setupFormData.username.trim().toLowerCase()
            );

            if (usernameExists) {
                throw new Error('שם המשתמש כבר קיים במערכת. נא לבחור שם אחר.');
            }

            const { leadInfo, trialLink } = validatedData;

            let clientToActivate = allClients.find(c => 
                (c.email?.toLowerCase() === leadInfo.email?.toLowerCase() && leadInfo.email) ||
                (c.phone === leadInfo.phone && leadInfo.phone)
            );

            const tempEndDate = new Date();
            tempEndDate.setHours(tempEndDate.getHours() + 48);

            // 🔥 🔥 🔥 CRITICAL: Set trial_2_days type and activate client
            if (clientToActivate) {
                // עדכון לקוח קיים - הופך לפעיל עם מנוי ניסיון
                await base44.entities.Client.update(clientToActivate.id, {
                    username: setupFormData.username.trim(),
                    password: setupFormData.password,
                    subscription_type: 'trial_2_days', // 🔥 מנוי ניסיון ליומיים
                    subscription_start_date: new Date().toISOString(),
                    subscription_end_date: tempEndDate.toISOString(),
                    status: 'active', // 🔥 סטטוס פעיל אוטומטי
                    temp_trial_used: true,
                    admin_notes: `${clientToActivate.admin_notes || ''}\n\n🎁 הפעיל קישור זמני (trial_2_days) - ${new Date().toLocaleString('he-IL')}\n👤 שם משתמש חדש: ${setupFormData.username.trim()}\n⏰ תוקף: 48 שעות (עד ${tempEndDate.toLocaleString('he-IL')})`
                });

                clientToActivate = {
                    ...clientToActivate,
                    username: setupFormData.username.trim(),
                    password: setupFormData.password,
                    subscription_type: 'trial_2_days',
                    subscription_start_date: new Date().toISOString(),
                    subscription_end_date: tempEndDate.toISOString(),
                    status: 'active',
                    temp_trial_used: true
                };
            } else {
                // יצירת לקוח חדש - אוטומטית פעיל עם מנוי ניסיון
                clientToActivate = await base44.entities.Client.create({
                    username: setupFormData.username.trim(),
                    password: setupFormData.password,
                    full_name: leadInfo.full_name,
                    email: leadInfo.email || '',
                    phone: leadInfo.phone,
                    status: 'active', // 🔥 סטטוס פעיל אוטומטי - ללא אישור מנהל
                    subscription_type: 'trial_2_days', // 🔥 מנוי ניסיון ליומיים
                    subscription_start_date: new Date().toISOString(),
                    subscription_end_date: tempEndDate.toISOString(),
                    temp_trial_used: true,
                    registration_date: new Date().toISOString(),
                    admin_notes: `🎁 נוצר מקישור זמני (trial_2_days) - ${new Date().toLocaleString('he-IL')}\n📋 ליד מקורי: ${leadInfo.full_name} (${leadInfo.phone})\n👤 יוצר הקישור: ${trialLink.issued_by_name} (${trialLink.issued_by_role})\n⏰ תוקף: 48 שעות (עד ${tempEndDate.toLocaleString('he-IL')})\n✅ הופעל אוטומטית ללא אישור מנהל`
                });
            }

            // 🔥 עדכון הליד - נשאר ברשימת הלידים
            await base44.entities.NewLead.update(leadInfo.id, {
                temp_link_received: true,
                temp_trial_used: true,
                converted_to_client: true, // 🔥 סימון שהומר ללקוח
                converted_client_id: clientToActivate.id,
                converted_date: new Date().toISOString(),
                notes: `${leadInfo.notes || ''}\n\n🎁 הומר ללקוח פעיל עם מנוי ניסיון (trial_2_days) ב-${new Date().toLocaleString('he-IL')}\n👤 שם משתמש: ${setupFormData.username.trim()}\n✅ חשבון פעיל ל-48 שעות\n📝 הליד נשאר ברשימת הלידים לצורך מעקב`
            });

            // 🔥 עדכון קישור הניסיון
            await base44.entities.GeneralTrialLink.update(trialLink.id, {
                status: 'used',
                used_at: new Date().toISOString(),
                used_by_client_id: clientToActivate.id,
                used_by_client_name: clientToActivate.full_name
            });

            // 🔥 ניקוי האובייקט לפני שמירה ב-localStorage
            const cleanClient = {
                id: clientToActivate.id,
                username: clientToActivate.username,
                full_name: clientToActivate.full_name,
                email: clientToActivate.email,
                phone: clientToActivate.phone,
                status: clientToActivate.status,
                subscription_type: clientToActivate.subscription_type,
                subscription_start_date: clientToActivate.subscription_start_date,
                subscription_end_date: clientToActivate.subscription_end_date,
                temp_trial_used: clientToActivate.temp_trial_used,
                allowed_apps: clientToActivate.allowed_apps || [],
                course_permissions: clientToActivate.course_permissions || []
            };

            localStorage.setItem('currentUser', JSON.stringify(cleanClient));
            localStorage.setItem('tempLoginActive', 'true');

            // 🔥 שליחת מייל רק למנהל - לא ללקוח (כדי למנוע שגיאות)
            try {
                await base44.integrations.Core.SendEmail({
                    to: 'merkaznofah@gmail.com',
                    subject: `🎁 קישור זמני הופעל - ${clientToActivate.full_name} הופך ללקוח פעיל`,
                    body: `
🎉 לקוח חדש הפעיל קישור זמני והגדיר חשבון - המרה אוטומטית ללקוח פעיל!

👤 פרטי הלקוח:
שם: ${clientToActivate.full_name}
שם משתמש: ${setupFormData.username.trim()}
טלפון: ${clientToActivate.phone}
מייל: ${clientToActivate.email || 'לא צויין'}

📋 מנוי:
סוג: trial_2_days (מנוי ניסיון ליומיים)
סטטוס: active (פעיל אוטומטית)
תאריך התחלה: ${new Date().toLocaleString('he-IL')}
תאריך סיום: ${new Date(clientToActivate.subscription_end_date).toLocaleString('he-IL')}
⏰ תוקף הגישה: 48 שעות

👤 יוצר הקישור:
${trialLink.issued_by_name} (${trialLink.issued_by_role === 'admin' ? 'מנהל' : 'עובד'})

🔥 המרה אוטומטית:
✅ הליד הומר אוטומטית ללקוח פעיל
✅ הליד נשאר ברשימת הלידים לצורך מעקב
✅ הלקוח מופיע גם ברשימת הלקוחות הפעילים
✅ לא נדרש אישור מנהל

💡 המלצה:
יש ליצור קשר עם הלקוח לפני תום תקופת הניסיון.

📞 טלפון ללקוח: ${clientToActivate.phone}

---
מערכת מרכז נופך
                    `.trim()
                });
            } catch (emailError) {
                console.error('⚠️ Error sending admin notification (not critical):', emailError);
                // לא עוצרים את התהליך - רק לוג
            }

            setStatus('success');
            setMessage(`✅ ברוך הבא, ${clientToActivate.full_name}!\n\nהחשבון שלך הוגדר בהצלחה.\n\nיש לך גישה מלאה ל-48 שעות.\n\nמעביר אותך למערכת...`);
            setShowSetupForm(false);

            setTimeout(() => {
                window.location.href = '/AppPlatform';
            }, 2500);

        } catch (error) {
            console.error('Error setting up account:', error);
            setMessage(error.message || 'שגיאה בהגדרת החשבון. נסה שוב.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50 flex items-center justify-center p-4" dir="rtl">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full"
            >
                {/* לוגו */}
                <div className="flex justify-center mb-6">
                    <img 
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/ba20973d0_.png" 
                        alt="לוגו מרכז נופך" 
                        className="h-20"
                    />
                </div>

                {!showSetupForm ? (
                    <>
                        {/* אייקון סטטוס */}
                        <div className="flex justify-center mb-6">
                            {status === 'validating' && (
                                <Loader2 className="w-16 h-16 text-blue-600 animate-spin" />
                            )}
                            {status === 'success' && (
                                <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ type: "spring", duration: 0.5 }}
                                >
                                    <CheckCircle className="w-16 h-16 text-green-600" />
                                </motion.div>
                            )}
                            {(status === 'expired' || status === 'used' || status === 'invalid' || status === 'no_token') && (
                                <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ type: "spring", duration: 0.5 }}
                                >
                                    <XCircle className="w-16 h-16 text-red-600" />
                                </motion.div>
                            )}
                        </div>

                        {/* הודעה */}
                        <div className="text-center mb-6">
                            <h2 className="text-2xl font-bold text-gray-900 mb-2">
                                {status === 'validating' && 'מאמת קישור...'}
                                {status === 'success' && 'החשבון הוגדר בהצלחה!'}
                                {status === 'expired' && 'הקישור פג תוקף'}
                                {status === 'used' && 'הקישור כבר נוצל'}
                                {status === 'invalid' && 'קישור לא תקין'}
                                {status === 'no_token' && 'קישור לא תקין'}
                            </h2>
                            <p className="text-gray-600 whitespace-pre-wrap">{message}</p>
                        </div>

                        {/* מידע על המגבלה */}
                        {(status === 'expired' || status === 'used' || status === 'invalid') && (
                            <div className="space-y-4">
                                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                                    <div className="flex items-start gap-2">
                                        <AlertTriangle className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
                                        <div>
                                            <p className="text-sm font-semibold text-yellow-900 mb-1">
                                                ⚠️ מגבלת קישורים זמניים
                                            </p>
                                            <p className="text-xs text-yellow-800 leading-relaxed">
                                                ניתן לקבל רק קישור זמני <strong>אחד</strong> בלבד ליומיים.<br />
                                                רק <strong>מנהל המערכת</strong> יכול לאשר קישור נוסף.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                    <div className="flex items-start gap-2">
                                        <Mail className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                                        <div>
                                            <p className="text-sm font-semibold text-blue-900 mb-2">
                                                📞 ליצירת קשר לקבלת גישה נוספת:
                                            </p>
                                            <a
                                                href="tel:054-797-0461"
                                                className="text-lg font-bold text-blue-600 hover:text-blue-700 block mb-2"
                                            >
                                                📞 054-797-0461
                                            </a>
                                            <p className="text-xs text-blue-700">
                                                המנהל יוכל לאשר לך קישור נוסף או לפתוח לך מנוי מלא.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* כפתור חזרה */}
                        <div className="mt-6">
                            <Button
                                onClick={() => window.location.href = '/AppPlatform'}
                                variant="outline"
                                className="w-full"
                            >
                                <Home className="w-4 h-4 mr-2" />
                                חזרה לדף הבית
                            </Button>
                        </div>
                    </>
                ) : (
                    <>
                        {/* 🔥 טופס הגדרת שם משתמש וסיסמה */}
                        <Card className="border-2 border-blue-200">
                            <CardHeader>
                                <CardTitle className="text-center">
                                    <div className="flex justify-center mb-3">
                                        <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center">
                                            <User className="w-8 h-8 text-white" />
                                        </div>
                                    </div>
                                    הגדרת חשבון חדש
                                </CardTitle>
                                <p className="text-center text-sm text-gray-600">
                                    שלום {validatedData?.leadInfo?.full_name}! <br />
                                    נא להגדיר שם משתמש וסיסמה לחשבון שלך
                                </p>
                            </CardHeader>
                            <CardContent>
                                <Alert className="mb-4 bg-blue-50 border-blue-200">
                                    <AlertTriangle className="w-4 h-4 text-blue-600" />
                                    <AlertDescription className="text-blue-800 text-xs">
                                        <strong>חשוב!</strong> שמור את הפרטים במקום בטוח. תצטרך אותם להתחברות בעתיד.
                                    </AlertDescription>
                                </Alert>

                                <form onSubmit={handleSetupSubmit} className="space-y-4">
                                    {/* שם מלא - לקריאה בלבד */}
                                    <div>
                                        <Label htmlFor="setup-full-name">שם מלא</Label>
                                        <Input
                                            id="setup-full-name"
                                            value={validatedData?.leadInfo?.full_name || ''}
                                            disabled
                                            className="bg-gray-100"
                                        />
                                    </div>

                                    {/* שם משתמש */}
                                    <div>
                                        <Label htmlFor="setup-username">
                                            <User className="w-4 h-4 inline ml-1" />
                                            שם משתמש *
                                        </Label>
                                        <Input
                                            id="setup-username"
                                            value={setupFormData.username}
                                            onChange={(e) => setSetupFormData({...setupFormData, username: e.target.value})}
                                            placeholder="בחר שם משתמש (באנגלית)"
                                            required
                                            minLength={3}
                                            disabled={isSubmitting}
                                            className="h-12"
                                        />
                                        <p className="text-xs text-gray-500 mt-1">
                                            לפחות 3 תווים באנגלית (a-z, 0-9)
                                        </p>
                                    </div>

                                    {/* סיסמה */}
                                    <div>
                                        <Label htmlFor="setup-password">
                                            <Lock className="w-4 h-4 inline ml-1" />
                                            סיסמה *
                                        </Label>
                                        <div className="relative">
                                            <Input
                                                id="setup-password"
                                                type={showPassword ? "text" : "password"}
                                                value={setupFormData.password}
                                                onChange={(e) => setSetupFormData({...setupFormData, password: e.target.value})}
                                                placeholder="בחר סיסמה חזקה"
                                                required
                                                minLength={6}
                                                disabled={isSubmitting}
                                                className="h-12 pr-12"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                            >
                                                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                            </button>
                                        </div>
                                        <p className="text-xs text-gray-500 mt-1">
                                            לפחות 6 תווים
                                        </p>
                                    </div>

                                    {/* אימות סיסמה */}
                                    <div>
                                        <Label htmlFor="setup-confirm-password">
                                            <Lock className="w-4 h-4 inline ml-1" />
                                            אימות סיסמה *
                                        </Label>
                                        <div className="relative">
                                            <Input
                                                id="setup-confirm-password"
                                                type={showConfirmPassword ? "text" : "password"}
                                                value={setupFormData.confirmPassword}
                                                onChange={(e) => setSetupFormData({...setupFormData, confirmPassword: e.target.value})}
                                                placeholder="הזן את הסיסמה שוב"
                                                required
                                                disabled={isSubmitting}
                                                className="h-12 pr-12"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                            >
                                                {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                            </button>
                                        </div>
                                    </div>

                                    {/* כפתור שליחה */}
                                    <Button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="w-full h-12 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold"
                                    >
                                        {isSubmitting ? (
                                            <>
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                יוצר חשבון...
                                            </>
                                        ) : (
                                            <>
                                                <CheckCircle className="w-4 h-4 mr-2" />
                                                צור חשבון והתחבר
                                            </>
                                        )}
                                    </Button>
                                </form>

                                {message && (
                                    <Alert variant="destructive" className="mt-4">
                                        <AlertDescription>{message}</AlertDescription>
                                    </Alert>
                                )}
                            </CardContent>
                        </Card>
                    </>
                )}
            </motion.div>
        </div>
    );
}
