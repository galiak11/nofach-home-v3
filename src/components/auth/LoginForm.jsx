
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Eye, EyeOff, Shield, User, LogIn, UserPlus, Key, Mail, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLanguage } from '../language/LanguageContext';

export default function LoginForm({ onLogin, onRegister, onAdminLogin, onEmployeeLogin, onSwitchToRegister }) {
    const [formData, setFormData] = useState({
        username: '',
        password: '',
        adminCode: '',
        full_name: ''
    });
    const [showPassword, setShowPassword] = useState(false);
    const [loginMode, setLoginMode] = useState('user'); // 'user', 'admin', 'employee'
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showResetModal, setShowResetModal] = useState(false);
    const [resetUsername, setResetUsername] = useState('');
    const [resetError, setResetError] = useState('');
    const [resetSuccess, setResetSuccess] = useState(false);
    const [isResetting, setIsResetting] = useState(false);

    const { t } = useLanguage();

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        console.log('📝 טופס התחברות נשלח:', { loginMode, hasUsername: !!formData.username, hasPassword: !!formData.password, hasAdminCode: !!formData.adminCode });

        // Clear previous errors
        setError('');
        setIsLoading(true);

        try {
            if (loginMode === 'admin') {
                if (!formData.adminCode || !formData.adminCode.trim()) {
                    throw new Error('יש להזין קוד מנהל');
                }
                console.log('🔐 מנסה התחברות מנהל עם קוד:', formData.adminCode.trim());
                await onAdminLogin(formData.adminCode.trim());
                
            } else if (loginMode === 'employee') {
                if (!formData.username || !formData.username.trim()) {
                    throw new Error('יש להזין שם משתמש של עובד');
                }
                if (!formData.password || !formData.password.trim()) {
                    throw new Error('יש להזין סיסמה');
                }
                console.log('👷 שולח בקשת התחברות עובד');
                await onEmployeeLogin(formData.username.trim(), formData.password);
                
            } else { // 'user' login mode
                if (!formData.username || !formData.username.trim()) {
                    throw new Error('יש להזין שם משתמש');
                }
                if (!formData.password || !formData.password.trim()) {
                    throw new Error('יש להזין סיסמה');
                }
                console.log('👤 שולח בקשת התחברות לקוח');
                await onLogin(formData.username.trim(), formData.password);
            }
            
        } catch (err) {
            console.error('❌ שגיאת התחברות:', err);
            setError(err.message || 'שגיאה בהתחברות - נסה שוב');
        }
        
        setIsLoading(false);
    };

    const resetForm = () => {
        setFormData({ username: '', password: '', adminCode: '', full_name: '' });
        setError('');
    };

    const switchMode = (mode) => {
        setLoginMode(mode);
        resetForm();
    };

    const handlePasswordReset = async () => {
        if (!resetUsername.trim()) {
            setResetError(t('pleaseEnterUsername'));
            return;
        }

        setIsResetting(true);
        setResetError('');

        try {
            const { Client } = await import('@/api/entities');
            const clients = await Client.list();
            const user = clients.find(c => c.username === resetUsername.trim());
            
            if (!user) {
                setResetError(t('usernameNotFound'));
                setIsResetting(false);
                return;
            }

            if (!user.email) {
                setResetError(t('emailNotFoundForUser'));
                setIsResetting(false);
                return;
            }

            // Create a reset token
            const resetToken = Math.random().toString(36).substring(2) + Date.now().toString(36);
            const expiryTime = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes from now

            // Update user with reset token
            await Client.update(user.id, {
                ...user,
                reset_token: resetToken,
                reset_token_expiry: expiryTime.toISOString()
            });

            // Show success
            setResetSuccess(true);
            setResetError('');
            
            console.log(`🔑 נוצר טוקן איפוס סיסמה עבור ${user.username}: ${resetToken}`);

        } catch (error) {
            console.error('Password reset error:', error);
            setResetError('אירעה שגיאה ביצירת בקשת איפוס. נסה שוב או פנה למנהל המערכת.');
        }
        setIsResetting(false);
    };

    const closeResetModal = () => {
        setShowResetModal(false);
        setResetUsername('');
        setResetError('');
        setResetSuccess(false);
        setIsResetting(false);
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
        >
            <Card className="w-full max-w-md shadow-2xl border-0 bg-white/95 backdrop-blur-sm">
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
                            ? t('adminLogin')
                            : loginMode === 'employee'
                            ? t('employeeLogin')
                            : t('login')
                        }
                    </CardTitle>
                    <p className="text-gray-600 text-center text-xs sm:text-sm">
                        {loginMode === 'admin'
                            ? t('enterAdminCodePrompt')
                            : loginMode === 'employee'
                            ? t('connectAsEmployeePrompt')
                            : t('connectToAccountPrompt')
                        }
                    </p>
                </CardHeader>

                <CardContent className="space-y-4 sm:space-y-6 px-4 sm:px-6">
                    {/* Mode Selection */}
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
                            >
                                {t('login')}
                            </button>
                            <button
                                type="button"
                                onClick={() => switchMode('employee')}
                                className={`px-2 sm:px-3 py-2 sm:py-2.5 rounded-md sm:rounded-lg transition-all flex-1 text-center font-medium ${
                                    loginMode === 'employee' 
                                        ? 'bg-white text-green-600 shadow-md' 
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                {t('employeeLogin')}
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
                                <Label htmlFor="adminCode">{t('adminCode')}</Label>
                                <Input
                                    id="adminCode"
                                    type="password"
                                    value={formData.adminCode}
                                    onChange={(e) => setFormData({...formData, adminCode: e.target.value})}
                                    placeholder={t('enterAdminCodePlaceholder')}
                                    className="h-12 text-center text-lg tracking-widest"
                                    required
                                />
                            </div>
                        ) : (
                            <>
                                <div className="space-y-2">
                                    <Label htmlFor="username">
                                        {loginMode === 'employee' ? t('employeeUsername') : t('username')}
                                    </Label>
                                    <Input
                                        id="username"
                                        type="text"
                                        value={formData.username}
                                        onChange={(e) => setFormData({...formData, username: e.target.value})}
                                        placeholder={loginMode === 'employee' ? t('employeeUsernamePlaceholder') : t('usernamePlaceholder')}
                                        className="h-12"
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="password">
                                        {loginMode === 'employee' ? t('employeePassword') : t('password')}
                                    </Label>
                                    <div className="relative">
                                        <Input
                                            id="password"
                                            type={showPassword ? "text" : "password"}
                                            value={formData.password}
                                            onChange={(e) => setFormData({...formData, password: e.target.value})}
                                            placeholder={loginMode === 'employee' ? t('employeePasswordPlaceholder') : t('passwordPlaceholder')}
                                            className="h-12 pr-12"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        >
                                            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}

                        <Button
                            type="submit"
                            disabled={isLoading}
                            className={`w-full h-12 font-medium shadow-lg hover:shadow-xl transition-all duration-200 ${
                                loginMode === 'employee' 
                                    ? 'bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white'
                                    : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white'
                            }`}
                        >
                            {isLoading ? (
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    {t('loading')}
                                </div>
                            ) : (
                                <>
                                    <LogIn className="w-4 h-4 mr-2" />
                                    {loginMode === 'admin'
                                        ? t('loginAsAdmin')
                                        : loginMode === 'employee'
                                        ? t('employeeLogin')
                                        : t('loginToSystem')
                                    }
                                </>
                            )}
                        </Button>

                        {/* Back button for admin mode */}
                        {loginMode === 'admin' && (
                            <Button
                                type="button"
                                onClick={() => switchMode('user')}
                                variant="outline"
                                className="w-full"
                            >
                                {t('backToNormalLogin')}
                            </Button>
                        )}
                    </form>

                    {/* Bottom navigation links */}
                    {(loginMode === 'user' || loginMode === 'employee') && (
                        <div className="text-center pt-2 space-y-3">
                            <div className="flex flex-col gap-2 text-sm">
                                <Button
                                    onClick={onSwitchToRegister}
                                    variant="outline"
                                    className="w-full h-12"
                                    disabled={isLoading}
                                >
                                    🆕 אין לי חשבון - רוצה להירשם
                                </Button>
                                <button
                                    onClick={() => setShowResetModal(true)}
                                    className="text-orange-600 hover:text-orange-700 font-medium hover:underline flex items-center justify-center gap-1 py-1"
                                >
                                    <Key className="w-4 h-4" />
                                    שכחתי את הסיסמה
                                </button>
                            </div>
                            <div className="border-t pt-3">
                                <button
                                    onClick={() => switchMode('admin')}
                                    className="text-gray-600 hover:text-gray-800 text-sm bg-gray-50 hover:bg-gray-100 px-4 py-2 rounded-lg border transition-all duration-200"
                                >
                                    🔐 כניסת מנהל
                                </button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Password Reset Modal */}
            <Dialog open={showResetModal} onOpenChange={closeResetModal}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-blue-600">
                            <Key className="w-6 h-6" />
                            {t('resetPassword')}
                        </DialogTitle>
                    </DialogHeader>
                    
                    {!resetSuccess ? (
                        <div className="space-y-4 py-4">
                            <p className="text-gray-600 text-sm">
                                {t('resetPasswordInstructions')}
                            </p>
                            
                            {resetError && (
                                <Alert variant="destructive">
                                    <AlertDescription>{resetError}</AlertDescription>
                                    
                                </Alert>
                            )}
                            
                            <div className="space-y-2">
                                <Label htmlFor="reset-username">{t('username')}</Label>
                                <Input
                                    id="reset-username"
                                    value={resetUsername}
                                    onChange={(e) => setResetUsername(e.target.value)}
                                    placeholder={t('enterUsernamePlaceholder')}
                                    className="h-12"
                                />
                            </div>
                            
                            <div className="flex gap-3">
                                <Button
                                    onClick={closeResetModal}
                                    variant="outline"
                                    className="flex-1"
                                    disabled={isResetting}
                                >
                                    {t('cancel')}
                                </Button>
                                <Button
                                    onClick={handlePasswordReset}
                                    className="flex-1 bg-blue-600 hover:bg-blue-700"
                                    disabled={isResetting || !resetUsername.trim()}
                                >
                                    {isResetting ? (
                                        <div className="flex items-center gap-2">
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            {t('sending')}
                                        </div>
                                    ) : (
                                        <>
                                            <Key className="w-4 h-4 mr-2" />
                                            צור בקשת איפוס
                                        </>
                                    )}
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-4 py-4 text-center">
                            <CheckCircle className="w-16 h-16 text-green-500 mx-auto" />
                            <h3 className="text-lg font-semibold text-gray-900">
                                בקשת איפוס נוצרה בהצלחה!
                            </h3>
                            <div className="text-gray-600 space-y-2">
                                <p>בקשת איפוס הסיסמה נרשמה במערכת.</p>
                                <p className="font-medium">📞 צור קשר עם מנהל המערכת:</p>
                                <div className="bg-blue-50 p-3 rounded-lg text-sm">
                                    <p>📧 merkaznofah@gmail.com</p>
                                    <p>📱 054-797-0461</p>
                                </div>
                                <p className="text-sm text-gray-500">
                                    ציין את שם המשתמש שלך והמנהל יעזור לך לאפס את הסיסמה.
                                </p>
                            </div>
                            <Button
                                onClick={closeResetModal}
                                className="w-full bg-green-600 hover:bg-green-700"
                            >
                                הבנתי
                            </Button>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </motion.div>
    );
}
