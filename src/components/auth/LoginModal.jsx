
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

                                <CardContent className="space-y-4 sm:space-y-6 px-4 sm:px-6">
                                    <div className="flex justify-center mb-4 sm:mb-6">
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
                                        <Alert variant="destructive">
                                            <AlertDescription>{error}</AlertDescription>
                                        </Alert>
                                    )}

                                    <form onSubmit={handleSubmit} className="space-y-4">
                                        {loginMode === 'admin' ? (
                                            <div className="space-y-2">
                                                <Label htmlFor="adminCode">קוד מנהל</Label>
                                                <Input
                                                    id="adminCode"
                                                    type="password"
                                                    value={formData.adminCode}
                                                    onChange={(e) => setFormData({...formData, adminCode: e.target.value})}
                                                    placeholder="הזן קוד מנהל"
                                                    className="h-12 text-center text-lg tracking-widest"
                                                    required
                                                    disabled={isSubmitting}
                                                />
                                            </div>
                                        ) : (
                                            <>
                                                <div className="space-y-2">
                                                    <Label htmlFor="username">
                                                        {loginMode === 'employee' ? 'שם משתמש עובד' : 'שם משתמש'}
                                                    </Label>
                                                    <Input
                                                        id="username"
                                                        type="text"
                                                        value={formData.username}
                                                        onChange={(e) => setFormData({...formData, username: e.target.value})}
                                                        placeholder="שם משתמש"
                                                        className="h-12"
                                                        required
                                                        disabled={isSubmitting}
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="password">סיסמה</Label>
                                                    <div className="relative">
                                                        <Input
                                                            id="password"
                                                            type={showPassword ? "text" : "password"}
                                                            value={formData.password}
                                                            onChange={(e) => setFormData({...formData, password: e.target.value})}
                                                            placeholder="סיסמה"
                                                            className="h-12 pr-12"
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

                                        <Button
                                            type="submit"
                                            disabled={isSubmitting || isLoading}
                                            className="w-full h-12 font-medium shadow-lg hover:shadow-xl transition-all duration-200 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white"
                                        >
                                            {(isSubmitting || isLoading) ? (
                                                <div className="flex items-center gap-2">
                                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                    מתחבר...
                                                </div>
                                            ) : (
                                                <>
                                                    <LogIn className="w-4 h-4 mr-2" />
                                                    {loginMode === 'admin' ? 'כניסת מנהל' : loginMode === 'employee' ? 'כניסת עובד' : 'התחבר'}
                                                </>
                                            )}
                                        </Button>
                                    </form>

                                    {loginMode === 'user' && (
                                        <div className="space-y-2 text-center pt-2">
                                            <button
                                                onClick={() => setShowForgotPassword(true)}
                                                className="text-purple-600 hover:text-purple-700 font-medium text-sm"
                                                disabled={isSubmitting}
                                            >
                                                🔑 שכחתי סיסמה
                                            </button>
                                            <div>
                                                <button
                                                    onClick={onSwitchToRegister}
                                                    className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                                                    disabled={isSubmitting}
                                                >
                                                    אין לך חשבון? הירשם כאן
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </Card>
            </motion.div>
        </div>
    );
}
