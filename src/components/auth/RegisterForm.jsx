
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Eye, EyeOff, UserPlus, ArrowLeft, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function RegisterForm({ onRegister, onBack }) {
    const [formData, setFormData] = useState({
        username: '',
        password: '',
        confirmPassword: '',
        full_name: '',
        email: '',
        phone: ''
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // Basic validation - כל השדות חובה כולל מייל וטלפון
        if (!formData.full_name.trim()) {
            setError('שם מלא הוא שדה חובה');
            return;
        }

        if (!formData.username.trim()) {
            setError('שם משתמש הוא שדה חובה');
            return;
        }

        if (!formData.email.trim()) {
            setError('מייל הוא שדה חובה');
            return;
        }

        if (!formData.email.includes('@')) {
            setError('כתובת מייל לא תקינה');
            return;
        }

        if (!formData.phone.trim()) {
            setError('טלפון הוא שדה חובה');
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setError('הסיסמאות אינן תואמות');
            return;
        }

        if (formData.password.length < 6) {
            setError('הסיסמה חייבת להכיל לפחות 6 תווים');
            return;
        }

        setIsLoading(true);
        try {
            const registrationData = {
                username: formData.username.trim(),
                password: formData.password,
                full_name: formData.full_name.trim(),
                email: formData.email.trim(), // Now mandatory
                phone: formData.phone.trim(), // Now mandatory
                company: '', // Empty but included for compatibility
                status: 'pending',
                allowed_apps: [],
                lifetime_courses: [],
                last_login: null,
                registration_date: new Date().toISOString(),
                subscription_type: 'none',
                subscription_end_date: null
            };
            
            await onRegister(registrationData);
            setIsSuccess(true);
        } catch (err) {
            console.error('Registration error:', err);
            setError(err.message || 'שגיאה בהרשמה. אנא נסה שוב.');
        }
        setIsLoading(false);
    };

    if (isSuccess) {
        return (
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
            >
                <Card className="w-full max-w-md shadow-2xl border-0 bg-white/95 backdrop-blur-sm p-8 text-center">
                    <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-6" />
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">ההרשמה הושלמה בהצלחה!</h2>
                    <p className="text-gray-600 mb-6">
                        החשבון נוצר וממתין לאישור מנהל המערכת.
                    </p>
                    <Button onClick={onBack} className="w-full h-12">
                        <ArrowLeft className="w-4 h-4 ml-2" />
                        חזרה להתחברות
                    </Button>
                </Card>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
        >
            <Card className="w-full max-w-md shadow-2xl border-0 bg-white/95 backdrop-blur-sm">
                <CardHeader className="space-y-1 pb-6">
                    <div className="flex justify-center mb-4">
                        <img src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/ba20973d0_.png" alt="לוגו מרכז נופך" className="h-16"/>
                    </div>
                    <CardTitle className="text-2xl font-bold text-center text-gray-900">
                        הרשמה חדשה
                    </CardTitle>
                    <p className="text-gray-600 text-center text-sm">
                        מלא פרטים והירשם למערכת
                    </p>
                </CardHeader>

                <CardContent className="space-y-4">
                    {error && (
                        <Alert variant="destructive">
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* שם מלא */}
                        <div className="space-y-2">
                            <Label htmlFor="full_name">שם מלא *</Label>
                            <Input
                                id="full_name"
                                type="text"
                                value={formData.full_name}
                                onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                                placeholder="הזן שם מלא"
                                className="h-11"
                                required
                            />
                        </div>

                        {/* שם משתמש */}
                        <div className="space-y-2">
                            <Label htmlFor="username">שם משתמש *</Label>
                            <Input
                                id="username"
                                type="text"
                                value={formData.username}
                                onChange={(e) => setFormData({...formData, username: e.target.value})}
                                placeholder="הזן שם משתמש באנגלית"
                                className="h-11"
                                required
                            />
                        </div>

                        {/* סיסמה */}
                        <div className="space-y-2">
                            <Label htmlFor="password">סיסמה *</Label>
                            <div className="relative">
                                <Input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    value={formData.password}
                                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                                    placeholder="לפחות 6 תווים"
                                    className="h-11 pr-11"
                                    required
                                    minLength={6}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                >
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        {/* אימות סיסמה */}
                        <div className="space-y-2">
                            <Label htmlFor="confirmPassword">אימות סיסמה *</Label>
                            <div className="relative">
                                <Input
                                    id="confirmPassword"
                                    type={showConfirmPassword ? "text" : "password"}
                                    value={formData.confirmPassword}
                                    onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                                    placeholder="הזן סיסמה שוב"
                                    className="h-11 pr-11"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                >
                                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        {/* מייל - כעת חובה */}
                        <div className="space-y-2">
                            <Label htmlFor="email">מייל *</Label>
                            <Input
                                id="email"
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({...formData, email: e.target.value})}
                                placeholder="כתובת מייל"
                                className="h-11"
                                required
                            />
                        </div>

                        {/* טלפון - כעת חובה */}
                        <div className="space-y-2">
                            <Label htmlFor="phone">טלפון *</Label>
                            <Input
                                id="phone"
                                type="tel"
                                value={formData.phone}
                                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                placeholder="מספר טלפון"
                                className="h-11"
                                required
                            />
                        </div>

                        {/* כפתורים */}
                        <div className="flex gap-3 pt-4">
                            <Button
                                type="button"
                                onClick={onBack}
                                variant="outline"
                                className="flex-1 h-11"
                                disabled={isLoading}
                            >
                                <ArrowLeft className="w-4 h-4 mr-2" />
                                חזור
                            </Button>
                            <Button
                                type="submit"
                                disabled={isLoading}
                                className="flex-1 h-11 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-medium shadow-lg hover:shadow-xl transition-all duration-200"
                            >
                                {isLoading ? (
                                    <div className="flex items-center gap-2">
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        נרשם...
                                    </div>
                                ) : (
                                    <>
                                        <UserPlus className="w-4 h-4 mr-2" />
                                        הירשם
                                    </>
                                )}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </motion.div>
    );
}
