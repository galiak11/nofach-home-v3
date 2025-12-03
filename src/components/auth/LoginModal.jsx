
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Eye, EyeOff, Shield, User, LogIn, X, Mail } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { base44 } from '@/api/base44Client';

export default function LoginModal({ onClose, onLogin, onAdminLogin, onEmployeeLogin, onSwitchToRegister, isLoading }) {
    const [formData, setFormData] = useState({
        username: '',
        password: '',
        adminCode: ''
    });
    const [showPassword, setShowPassword] = useState(false);
    const [loginMode, setLoginMode] = useState('user');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showForgotPassword, setShowForgotPassword] = useState(false);
    const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
    const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false);

    // 🔥 בדיקה אם יש טוקן זמני ב-URL - אם כן, לא מציגים מודאל
    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.has('token')) {
            console.log('🔐 Temp token in URL - closing login modal');
            onClose();
        }
    }, [onClose]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsSubmitting(true);

        try {
            if (loginMode === 'admin') {
                if (!formData.adminCode || !formData.adminCode.trim()) {
                    throw new Error('יש להזין קוד מנהל');
                }
                await onAdminLogin(formData.adminCode.trim());
            } else if (loginMode === 'employee') {
                if (!formData.username || !formData.username.trim()) {
                    throw new Error('יש להזין שם משתמש של עובד');
                }
                if (!formData.password || !formData.password.trim()) {
                    throw new Error('יש להזין סיסמה');
                }
                await onEmployeeLogin(formData.username.trim(), formData.password);
            } else {
                if (!formData.username || !formData.username.trim()) {
                    throw new Error('יש להזין שם משתמש');
                }
                if (!formData.password || !formData.password.trim()) {
                    throw new Error('יש להזין סיסמה');
                }
                await onLogin(formData.username.trim(), formData.password);
            }
        } catch (err) {
            console.error('Login error:', err);
            setError(err.message || 'שגיאה בהתחברות - נסה שוב');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleForgotPassword = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError('');

        try {
            // חיפוש הלקוח לפי מייל
            const clients = await base44.entities.Client.list();
            const client = clients.find(c => c.email?.toLowerCase() === forgotPasswordEmail.toLowerCase());

            if (!client) {
                throw new Error('כתובת המייל לא נמצאה במערכת');
            }

            // יצירת טוקן איפוס ייחודי
            const resetToken = `${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
            const resetTokenExpiry = new Date();
            resetTokenExpiry.setHours(resetTokenExpiry.getHours() + 24); // תוקף של 24 שעות

            // עדכון הלקוח עם טוקן האיפוס
            await base44.entities.Client.update(client.id, {
                reset_token: resetToken,
                reset_token_expiry: resetTokenExpiry.toISOString()
            });

            // קישור לאיפוס סיסמה
            const resetUrl = `${window.location.origin}/ResetPassword?token=${resetToken}`;

            // שליחת מייל למנהל המערכת בלבד (מעקף את הגבלת base44)
            try {
                await base44.integrations.Core.SendEmail({
                    to: 'merkaznofah@gmail.com',
                    subject: '🔑 בקשת איפוס סיסמה - דחוף',
                    body: `
🔐 בקשת איפוס סיסמה חדשה

📋 פרטי המבקש:
שם: ${client.full_name}
מייל: ${forgotPasswordEmail}
טלפון: ${client.phone || 'לא צויין'}
שם משתמש: ${client.username}

🔗 קישור לאיפוס (שלח ללקוח):
${resetUrl}

⏰ הקישור תקף ל-24 שעות בלבד.

💡 אפשרויות:
1. העבר את הקישור ללקוח דרך וואטסאפ/SMS
2. או התקשר ללקוח ואפס את הסיסמה באופן ידני

📞 ליצירת קשר עם הלקוח: ${client.phone || forgotPasswordEmail}
                    `.trim()
                });
            } catch (emailError) {
                console.error('Error sending email to admin:', emailError);
            }

            setForgotPasswordSuccess(true);
        } catch (error) {
            console.error('Error sending reset password:', error);
            setError(error.message || 'שגיאה בשליחת הבקשה. נסה שוב או פנה ל-054-797-0461');
        } finally {
            setIsSubmitting(false);
        }
    };

    const resetForm = () => {
        setFormData({ username: '', password: '', adminCode: '' });
        setError('');
    };

    const switchMode = (mode) => {
        setLoginMode(mode);
        resetForm();
    };

    const closeForgotPassword = () => {
        setShowForgotPassword(false);
        setForgotPasswordEmail('');
        setForgotPasswordSuccess(false);
        setError('');
    };

    return (
        <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4 our-modal" onClick={onClose}>
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                onClick={(e) => e.stopPropagation()}
            >
                <Card className="w-full max-w-md shadow-2xl border-0 bg-white/95 backdrop-blur-sm relative">
                    <Button
                        onClick={onClose}
                        variant="ghost"
                        size="icon"
                        className="absolute top-4 left-4 z-10"
                    >
                        <X className="w-5 h-5" />
                    </Button>

                    <AnimatePresence mode="wait">
                        {showForgotPassword ? (
                            <motion.div
                                key="forgot-password"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                            >
                                <CardHeader className="space-y-1 pb-6">
                                    <div className="flex justify-center mb-4">
                                        <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-purple-800 rounded-2xl flex items-center justify-center shadow-lg">
                                            <Mail className="w-8 h-8 text-white" />
                                        </div>
                                    </div>
                                    <CardTitle className="text-xl sm:text-2xl font-bold text-center text-gray-900">
                                        שחזור סיסמה
                                    </CardTitle>
                                    <p className="text-gray-600 text-center text-xs sm:text-sm">
                                        הזן את המייל שלך ונעזור לך
                                    </p>
                                </CardHeader>

                                <CardContent className="space-y-4 px-4 sm:px-6">
                                    {forgotPasswordSuccess ? (
                                        <div className="text-center py-8">
                                            <div className="text-6xl mb-4">✅</div>
                                            <h3 className="text-2xl font-bold text-green-600 mb-2">הבקשה התקבלה!</h3>
                                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                                                <p className="text-gray-700 mb-3 leading-relaxed">
                                                    📧 בקשתך נשלחה למנהל המערכת.
                                                </p>
                                                <p className="text-gray-700 mb-3 leading-relaxed">
                                                    📱 המנהל יצור איתך קשר בהקדם עם קישור לאיפוס הסיסמה.
                                                </p>
                                                <p className="text-sm text-gray-600 italic">
                                                    ⏰ זמן טיפול משוער: עד שעה בימי עבודה
                                                </p>
                                            </div>
                                            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                                                <p className="text-sm font-semibold text-gray-800 mb-2">
                                                    💡 ניתן גם להתקשר ישירות:
                                                </p>
                                                <a
                                                    href="tel:054-797-0461"
                                                    className="text-xl font-bold text-green-600 hover:text-green-700 block"
                                                >
                                                    📞 054-797-0461
                                                </a>
                                            </div>
                                            <Button onClick={closeForgotPassword} className="bg-blue-600 w-full">
                                                חזרה למסך כניסה
                                            </Button>
                                        </div>
                                    ) : (
                                        <>
                                            {error && (
                                                <Alert variant="destructive">
                                                    <AlertDescription>{error}</AlertDescription>
                                                </Alert>
                                            )}

                                            <form onSubmit={handleForgotPassword} className="space-y-4">
                                                <div className="space-y-2">
                                                    <Label htmlFor="forgot-email">מייל</Label>
                                                    <Input
                                                        id="forgot-email"
                                                        type="email"
                                                        value={forgotPasswordEmail}
                                                        onChange={(e) => setForgotPasswordEmail(e.target.value)}
                                                        placeholder="הזן את המייל שלך"
                                                        className="h-12"
                                                        required
                                                        disabled={isSubmitting}
                                                    />
                                                </div>

                                                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                                                    <p className="text-sm text-gray-700 leading-relaxed">
                                                        💡 לאחר שליחת הבקשה, מנהל המערכת יצור איתך קשר עם קישור לאיפוס הסיסמה.
                                                    </p>
                                                </div>

                                                <div className="space-y-3">
                                                    <Button
                                                        type="submit"
                                                        disabled={isSubmitting}
                                                        className="w-full h-12 font-medium shadow-lg hover:shadow-xl transition-all duration-200 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white"
                                                    >
                                                        {isSubmitting ? (
                                                            <div className="flex items-center gap-2">
                                                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                                שולח בקשה...
                                                            </div>
                                                        ) : (
                                                            <>
                                                                <Mail className="w-4 h-4 mr-2" />
                                                                שלח בקשה למנהל
                                                            </>
                                                        )}
                                                    </Button>

                                                    <Button
                                                        type="button"
                                                        onClick={closeForgotPassword}
                                                        variant="outline"
                                                        className="w-full h-12"
                                                        disabled={isSubmitting}
                                                    >
                                                        חזרה לכניסה
                                                    </Button>
                                                </div>
                                            </form>

                                            <div className="text-center pt-4">
                                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                                    <p className="text-sm text-gray-600 mb-2">
                                                        או התקשר ישירות למרכז:
                                                    </p>
                                                    <a
                                                        href="tel:054-797-0461"
                                                        className="text-lg font-bold text-blue-600 hover:text-blue-700"
                                                    >
                                                        📞 054-797-0461
                                                    </a>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </CardContent>
                            </motion.div>
                        ) : (
                            <motion.div
                                key="login"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                            >
                                <CardHeader className="space-y-1 pb-6">
                                    <div className="flex justify-center mb-4">
                                        <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-blue-800 rounded-2xl flex items-center justify-center shadow-lg">
                                            {loginMode === 'admin' ? (
                                                <Shield className="w-8 h-8 text-white" />
                                            ) : (
                                                <User className="w-8 h-8 text-white" />
                                            )}
                                        </div>
                                    </div>
                                    <CardTitle className="text-xl sm:text-2xl font-bold text-center text-gray-900">
                                        {loginMode === 'admin'
                                            ? 'כניסת מנהל'
                                            : loginMode === 'employee'
                                            ? 'כניסת עובד'
                                            : 'כניסה למערכת'
                                        }
                                    </CardTitle>
                                    <p className="text-gray-600 text-center text-xs sm:text-sm">
                                        {loginMode === 'admin'
                                            ? 'הזן קוד מנהל'
                                            : loginMode === 'employee'
                                            ? 'התחבר כעובד מורשה'
                                            : 'התחבר לחשבון שלך'
                                        }
                                    </p>
                                </CardHeader>

                                <CardContent className="px-4 sm:px-6">
                                    <div className="flex justify-center mb-5">
                                        <div className="bg-gray-100 rounded-lg sm:rounded-xl p-1 flex text-xs sm:text-sm w-full max-w-full mx-auto">
                                            <button
                                                type="button"
                                                onClick={() => switchMode('user')}
                                                className={`px-2 sm:px-3 py-2 sm:py-2.5 rounded-md sm:rounded-lg transition-all flex-1 text-center font-medium ${
                                                    loginMode === 'user'
                                                        ? 'bg-white text-blue-600 shadow-md'
                                                        : 'text-gray-600 hover:text-gray-900'
                                                }`}
                                                disabled={isSubmitting}
                                            >
                                                לקוח
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => switchMode('employee')}
                                                className={`px-2 sm:px-3 py-2 sm:py-2.5 rounded-md sm:rounded-lg transition-all flex-1 text-center font-medium ${
                                                    loginMode === 'employee'
                                                        ? 'bg-white text-green-600 shadow-md'
                                                        : 'text-gray-600 hover:text-gray-900'
                                                }`}
                                                disabled={isSubmitting}
                                            >
                                                עובד
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => switchMode('admin')}
                                                className={`px-2 sm:px-3 py-2 sm:py-2.5 rounded-md sm:rounded-lg transition-all flex-1 text-center font-medium ${
                                                    loginMode === 'admin'
                                                        ? 'bg-white text-yellow-600 shadow-md'
                                                        : 'text-gray-600 hover:text-gray-900'
                                                }`}
                                                disabled={isSubmitting}
                                            >
                                                מנהל
                                            </button>
                                        </div>
                                    </div>

                                    {error && (
                                        <Alert variant="destructive" className="mb-4">
                                            <AlertDescription>{error}</AlertDescription>
                                        </Alert>
                                    )}

                                    {/* FIXED LAYOUT - all sections have fixed heights for consistent sizing across tabs */}
                                    <div>
                                        {/* Google SSO section - height: 120px (44px button + 76px divider area) */}
                                        <div className="h-[120px]">
                                            {loginMode === 'user' ? (
                                                <>
                                                    <Button
                                                        type="button"
                                                        onClick={() => base44.auth.redirectToLogin(window.location.href)}
                                                        disabled={isSubmitting || isLoading}
                                                        className="w-full h-11 text-sm font-medium shadow-md hover:shadow-lg transition-all duration-200 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white flex-row-reverse"
                                                    >
                                                        <svg className="w-5 h-5 ml-3" viewBox="0 0 24 24">
                                                            <path fill="#fff" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                                                            <path fill="#fff" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                                                            <path fill="#fff" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                                                            <path fill="#fff" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                                                        </svg>
                                                        התחבר עם חשבון Google
                                                    </Button>
                                                    {/* Divider with more space above and below */}
                                                    <div className="relative h-[76px] flex items-center">
                                                        <div className="absolute inset-0 flex items-center">
                                                            <div className="w-full border-t border-gray-300"></div>
                                                        </div>
                                                        <div className="relative flex justify-center text-sm w-full">
                                                            <span className="px-4 bg-white text-gray-500">או התחבר עם סיסמה:</span>
                                                        </div>
                                                    </div>
                                                </>
                                            ) : null}
                                        </div>

                                        {/* Form section - height: 116px (2 fields) */}
                                        <form onSubmit={handleSubmit}>
                                            <div className="h-[116px]">
                                                {loginMode === 'admin' ? (
                                                    <>
                                                        <div className="flex items-center gap-4 h-[58px]">
                                                            <Label htmlFor="adminCode" className="w-24 text-right shrink-0 font-medium">קוד מנהל</Label>
                                                            <Input
                                                                id="adminCode"
                                                                type="password"
                                                                value={formData.adminCode}
                                                                onChange={(e) => setFormData({...formData, adminCode: e.target.value})}
                                                                placeholder="הזן קוד מנהל"
                                                                className="h-11 flex-1 text-center tracking-widest"
                                                                required
                                                                disabled={isSubmitting}
                                                            />
                                                        </div>
                                                    </>
                                                ) : (
                                                    <>
                                                        <div className="flex items-center gap-4 h-[58px]">
                                                            <Label htmlFor="username" className="w-24 text-right shrink-0 font-medium">שם משתמש</Label>
                                                            <Input
                                                                id="username"
                                                                type="text"
                                                                value={formData.username}
                                                                onChange={(e) => setFormData({...formData, username: e.target.value})}
                                                                placeholder="שם משתמש"
                                                                className="h-11 flex-1"
                                                                required
                                                                disabled={isSubmitting}
                                                            />
                                                        </div>
                                                        <div className="flex items-center gap-4 h-[58px]">
                                                            <Label htmlFor="password" className="w-24 text-right shrink-0 font-medium">סיסמה</Label>
                                                            <div className="relative flex-1">
                                                                <Input
                                                                    id="password"
                                                                    type={showPassword ? "text" : "password"}
                                                                    value={formData.password}
                                                                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                                                                    placeholder="סיסמה"
                                                                    className="h-11 w-full"
                                                                    required
                                                                    disabled={isSubmitting}
                                                                />
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setShowPassword(!showPassword)}
                                                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                                                    disabled={isSubmitting}
                                                                >
                                                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </>
                                                )}
                                            </div>

                                            {/* Submit button - height: 52px (44px button + 8px margin) */}
                                            <div className="h-[52px]">
                                                <Button
                                                    type="submit"
                                                    disabled={isSubmitting || isLoading}
                                                    className="w-full h-11 text-sm font-medium shadow-md hover:shadow-lg transition-all duration-200 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white"
                                                >
                                                    {(isSubmitting || isLoading) ? (
                                                        <div className="flex items-center gap-2">
                                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                            מתחבר...
                                                        </div>
                                                    ) : (
                                                        <>
                                                            <LogIn className="w-4 h-4 mr-2" />
                                                            {loginMode === 'admin' ? 'כניסת מנהל' : loginMode === 'employee' ? 'כניסת עובד' : 'התחבר עם סיסמה'}
                                                        </>
                                                    )}
                                                </Button>
                                            </div>
                                        </form>

                                        {/* Footer links - height: 72px */}
                                        <div className="h-[72px] flex flex-col justify-start pt-2">
                                            {loginMode === 'user' ? (
                                                <>
                                                    <button
                                                        onClick={() => setShowForgotPassword(true)}
                                                        className="text-amber-600 hover:text-amber-700 font-medium text-xs block mx-auto"
                                                        disabled={isSubmitting}
                                                    >
                                                        🔑 שכחתי סיסמה
                                                    </button>
                                                    <button
                                                        onClick={onSwitchToRegister}
                                                        className="text-blue-600 hover:text-blue-700 font-medium text-sm block mx-auto mt-6"
                                                        disabled={isSubmitting}
                                                    >
                                                        אין לך חשבון? הירשם כאן
                                                    </button>
                                                </>
                                            ) : null}
                                        </div>
                                    </div>
                                </CardContent>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </Card>
            </motion.div>
        </div>
    );
}
