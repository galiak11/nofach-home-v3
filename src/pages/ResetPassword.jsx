
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Eye, EyeOff, CheckCircle, Lock } from 'lucide-react';

export default function ResetPassword() {
    const navigate = useNavigate();
    const [token, setToken] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const [validatingToken, setValidatingToken] = useState(true);
    const [tokenValid, setTokenValid] = useState(false);

    useEffect(() => {
        // קריאת הטוקן מה-URL
        const urlParams = new URLSearchParams(window.location.search);
        const tokenParam = urlParams.get('token');
        
        if (tokenParam) {
            setToken(tokenParam);
            validateToken(tokenParam);
        } else {
            setError('קישור לא תקין. אנא בקש קישור חדש.');
            setValidatingToken(false);
        }
    }, []);

    const validateToken = async (tokenToValidate) => {
        try {
            const clients = await base44.entities.Client.list();
            const client = clients.find(c => c.reset_token === tokenToValidate);

            if (!client) {
                setError('קישור לא תקין או פג תוקף. אנא בקש קישור חדש.');
                setTokenValid(false);
                return;
            }

            // בדיקת תוקף הטוקן
            const expiryDate = new Date(client.reset_token_expiry);
            const now = new Date();

            if (now > expiryDate) {
                setError('תוקף הקישור פג. אנא בקש קישור חדש.');
                setTokenValid(false);
                return;
            }

            setTokenValid(true);
        } catch (error) {
            console.error('Error validating token:', error);
            setError('שגיאה בבדיקת הקישור');
            setTokenValid(false);
        } finally {
            setValidatingToken(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        setError('');

        if (newPassword.length < 4) {
            setError('הסיסמה חייבת להיות לפחות 4 תווים');
            return;
        }

        if (newPassword !== confirmPassword) {
            setError('הסיסמאות אינן תואמות');
            return;
        }

        try {
            setIsLoading(true);

            // מציאת הלקוח לפי טוקן
            const clients = await base44.entities.Client.list();
            const client = clients.find(c => c.reset_token === token);

            if (!client) {
                throw new Error('קישור לא תקין');
            }

            // עדכון הסיסמה ומחיקת הטוקן
            await base44.entities.Client.update(client.id, {
                password: newPassword,
                reset_token: null,
                reset_token_expiry: null
            });

            // שליחת מייל אישור למנהל בלבד (מעקף הגבלת base44)
            try {
                await base44.integrations.Core.SendEmail({
                    to: 'merkaznofah@gmail.com',
                    subject: '✅ סיסמה שונתה - מרכז נופך',
                    body: `
✅ הסיסמה שונתה בהצלחה!

📋 פרטי הלקוח:
שם: ${client.full_name}
מייל: ${client.email}
שם משתמש: ${client.username}
סיסמה חדשה: ${newPassword}

⏰ תאריך: ${new Date().toLocaleString('he-IL')}

💡 המשתמש יכול כעת להתחבר עם הסיסמה החדשה.
                    `.trim()
                });
            } catch (emailError) {
                console.error('Email notification failed:', emailError);
                // ממשיכים גם אם המייל נכשל
            }

            setSuccess(true);

            // הפניה לדף הבית אחרי 3 שניות
            setTimeout(() => {
                navigate('/AppPlatform');
            }, 3000);

        } catch (error) {
            console.error('Error resetting password:', error);
            setError('שגיאה באיפוס הסיסמה. נסה שוב.');
        } finally {
            setIsLoading(false);
        }
    };

    if (validatingToken) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
                <Card className="w-full max-w-md">
                    <CardContent className="p-6 text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                        <p className="text-gray-600">מאמת קישור...</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (success) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
                <Card className="w-full max-w-md">
                    <CardContent className="p-6 text-center">
                        <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">הסיסמה שונתה בהצלחה!</h2>
                        <p className="text-gray-600 mb-4">מעביר אותך לדף הבית...</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (!tokenValid) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
                <Card className="w-full max-w-md">
                    <CardHeader>
                        <CardTitle className="text-center text-red-600">שגיאה</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Alert variant="destructive" className="mb-4">
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                        <Button
                            onClick={() => navigate('/AppPlatform')}
                            className="w-full"
                        >
                            חזרה לדף הבית
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
            <Card className="w-full max-w-md">
                <CardHeader>
                    <div className="flex justify-center mb-4">
                        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                            <Lock className="w-8 h-8 text-blue-600" />
                        </div>
                    </div>
                    <CardTitle className="text-center text-2xl">איפוס סיסמה</CardTitle>
                    <p className="text-center text-gray-600 mt-2">הזן סיסמה חדשה</p>
                </CardHeader>

                <CardContent>
                    {error && (
                        <Alert variant="destructive" className="mb-4">
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    <form onSubmit={handleResetPassword} className="space-y-4">
                        <div>
                            <Label htmlFor="newPassword">סיסמה חדשה</Label>
                            <div className="relative">
                                <Input
                                    id="newPassword"
                                    type={showPassword ? "text" : "password"}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="הזן סיסמה חדשה"
                                    className="pr-10"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                >
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>

                        <div>
                            <Label htmlFor="confirmPassword">אימות סיסמה</Label>
                            <Input
                                id="confirmPassword"
                                type={showPassword ? "text" : "password"}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="הזן סיסמה שוב"
                                required
                            />
                        </div>

                        <Button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-blue-600 hover:bg-blue-700"
                        >
                            {isLoading ? 'מאפס סיסמה...' : 'אפס סיסמה'}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
