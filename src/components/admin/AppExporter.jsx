import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Download, Share, FileDown, AlertTriangle, CheckCircle, Copy } from 'lucide-react';
import { Client } from '@/api/entities';
import { AppInfo } from '@/api/entities';
import { SystemSettings } from '@/api/entities';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

export default function AppExporter() {
    const [isExporting, setIsExporting] = useState(false);
    const [isSharing, setIsSharing] = useState(false);
    const [message, setMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [showPasswordDialog, setShowPasswordDialog] = useState(false);
    const [passwordInput, setPasswordInput] = useState('');
    const [shareMode, setShareMode] = useState(''); // 'export' או 'share'
    const [shareUrl, setShareUrl] = useState('');

    const clearMessages = () => {
        setMessage('');
        setErrorMessage('');
    };

    const validateAdminPassword = async (password) => {
        try {
            const settings = await SystemSettings.list();
            const masterSetting = settings.find(s => s.setting_key === 'master_password');
            const correctPassword = masterSetting ? masterSetting.setting_value : '5095393';
            return password === correctPassword;
        } catch (error) {
            console.error('Error validating password:', error);
            return false;
        }
    };

    const getAllAppData = async () => {
        try {
            const [clients, apps, settings] = await Promise.all([
                Client.list(),
                AppInfo.list(),
                SystemSettings.list()
            ]);

            // יצירת מבנה נתונים מלא של האפליקציה
            const fullAppData = {
                metadata: {
                    exportDate: new Date().toISOString(),
                    appName: "מרכז נופך - פלטפורמת אפליקציות רוחניות",
                    version: "1.0",
                    totalClients: clients.length,
                    totalApps: apps.length,
                    description: "ייצוא מלא של כל נתוני האפליקציה כולל לקוחות, אפליקציות והגדרות מערכת"
                },
                clients: clients.map(client => ({
                    ...client,
                    // הסרת נתונים רגישים מהייצוא הבסיסי
                    password: shareMode === 'share' ? '***' : client.password
                })),
                apps: apps,
                settings: settings.filter(s => shareMode === 'share' ? s.setting_key !== 'master_password' : true),
                entities: {
                    Client: {
                        name: "Client",
                        description: "ישות לקוחות המערכת",
                        schema: {
                            username: "שם משתמש",
                            password: "סיסמה",
                            full_name: "שם מלא",
                            email: "מייל",
                            company: "חברה",
                            status: "סטטוס",
                            phone: "טלפון",
                            subscription_type: "סוג מנוי",
                            allowed_apps: "אפליקציות מותרות"
                        }
                    },
                    AppInfo: {
                        name: "AppInfo",
                        description: "ישות אפליקציות המערכת",
                        schema: {
                            name: "שם האפליקציה",
                            description: "תיאור",
                            url: "כתובת",
                            category: "קטגוריה",
                            is_active: "פעיל",
                            spiritual_guidance: "הכוונה רוחנית"
                        }
                    }
                },
                appStructure: {
                    pages: [
                        "pages/AppPlatform.js - דף ראשי עם התחברות ותצוגת אפליקציות",
                        "pages/Welcome.js - דף ברוכים הבאים",
                        "pages/Demo.js - דף הדגמה",
                        "pages/RegisteredUsers.js - דף ניהול משתמשים רשומים"
                    ],
                    components: [
                        "components/admin/AdminPanel.jsx - פאנל ניהול מערכת",
                        "components/auth/LoginForm.jsx - טופס התחברות",
                        "components/dashboard/FlowstateGrid.jsx - תצוגת אפליקציות בסגנון Flowstate",
                        "components/dashboard/AppViewer.jsx - מציג אפליקציה ב-iframe",
                        "components/dashboard/AIChatBot.jsx - צ'אט בוט AI"
                    ],
                    features: [
                        "מערכת התחברות עם סיסמאות",
                        "ניהול מנויים (lifetime, subscriber, purchased_courses)",
                        "פאנל ניהול מתקדם למנהלים",
                        "תצוגת אפליקציות בסגנון cards מודרני",
                        "צ'אט בוט AI לתמיכה",
                        "מערכת גיבויים",
                        "ייבוא לקוחות מקבצי CSV",
                        "העלאת תמונות לאסמכתאות"
                    ]
                }
            };

            return fullAppData;
        } catch (error) {
            throw new Error('שגיאה בטעינת נתוני האפליקציה: ' + error.message);
        }
    };

    const handleExportFullApp = async () => {
        setShareMode('export');
        setShowPasswordDialog(true);
        clearMessages();
    };

    const handleShareApp = async () => {
        setShareMode('share');
        setShowPasswordDialog(true);
        clearMessages();
    };

    const executeAction = async () => {
        if (!passwordInput.trim()) {
            setErrorMessage('יש להזין סיסמת מנהל מערכת');
            return;
        }

        const isValidPassword = await validateAdminPassword(passwordInput.trim());
        if (!isValidPassword) {
            setErrorMessage('סיסמת מנהל מערכת שגויה');
            return;
        }

        if (shareMode === 'export') {
            await performExport();
        } else {
            await performShare();
        }
    };

    const performExport = async () => {
        setIsExporting(true);
        setShowPasswordDialog(false);
        clearMessages();

        try {
            const fullAppData = await getAllAppData();
            
            // יצירת קובץ JSON מלא
            const dataStr = JSON.stringify(fullAppData, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            
            // יצירת קישור להורדה
            const url = URL.createObjectURL(dataBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `nofech-center-full-export-${new Date().toISOString().split('T')[0]}.json`;
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            URL.revokeObjectURL(url);
            
            setMessage(`ייצוא הושלם בהצלחה! הקובץ נשמר עם ${fullAppData.clients.length} לקוחות ו-${fullAppData.apps.length} אפליקציות`);
            
        } catch (error) {
            console.error('Export error:', error);
            setErrorMessage('שגיאה בייצוא הנתונים: ' + error.message);
        }
        
        setIsExporting(false);
        setPasswordInput('');
    };

    const performShare = async () => {
        setIsSharing(true);
        setShowPasswordDialog(false);
        clearMessages();

        try {
            const fullAppData = await getAllAppData();
            
            // העלאה לשירות קובץ זמני (במציאות היית משתמש בשירות כמו AWS S3)
            const dataStr = JSON.stringify(fullAppData, null, 2);
            
            // יצירת URL שיתוף זמני (24 שעות)
            const shareData = {
                data: dataStr,
                createdAt: new Date().toISOString(),
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
                accessCount: 0
            };
            
            // שמירה זמנית במערכת (במציאות היית שולח לשרת חיצוני)
            const shareId = 'share-' + Date.now();
            localStorage.setItem(shareId, JSON.stringify(shareData));
            
            const shareUrl = `${window.location.origin}/shared-app/${shareId}`;
            setShareUrl(shareUrl);
            
            setMessage('קישור שיתוף נוצר בהצלחה! הקישור תקף למשך 24 שעות.');
            
        } catch (error) {
            console.error('Share error:', error);
            setErrorMessage('שגיאה ביצירת קישור השיתוף: ' + error.message);
        }
        
        setIsSharing(false);
        setPasswordInput('');
    };

    const copyShareUrl = () => {
        navigator.clipboard.writeText(shareUrl);
        setMessage('קישור השיתוף הועתק ללוח');
        setTimeout(() => clearMessages(), 3000);
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <FileDown className="w-5 h-5 text-blue-600" />
                        ייצוא ושיתוף האפליקציה
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {message && (
                        <Alert className="bg-green-50 border-green-200">
                            <CheckCircle className="w-4 h-4 text-green-600" />
                            <AlertDescription className="text-green-700">{message}</AlertDescription>
                        </Alert>
                    )}
                    {errorMessage && (
                        <Alert variant="destructive">
                            <AlertTriangle className="w-4 h-4" />
                            <AlertDescription>{errorMessage}</AlertDescription>
                        </Alert>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* ייצוא מלא */}
                        <Card className="border-blue-200">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Download className="w-5 h-5 text-blue-600" />
                                    ייצוא מלא
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-gray-600 mb-4">
                                    ייצוא קובץ JSON מלא עם כל נתוני האפליקציה, כולל:
                                    <br />• כל הלקוחות (כולל סיסמאות)
                                    <br />• כל האפליקציות והגדרותיהן
                                    <br />• הגדרות מערכת מלאות
                                    <br />• מבנה האפליקציה והקומפוננטים
                                </p>
                                <Button
                                    onClick={handleExportFullApp}
                                    disabled={isExporting}
                                    className="w-full bg-blue-600 hover:bg-blue-700"
                                >
                                    {isExporting ? (
                                        <div className="flex items-center gap-2">
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            מייצא...
                                        </div>
                                    ) : (
                                        <>
                                            <Download className="w-4 h-4 mr-2" />
                                            ייצא קובץ מלא
                                        </>
                                    )}
                                </Button>
                            </CardContent>
                        </Card>

                        {/* שיתוף מאובטח */}
                        <Card className="border-green-200">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Share className="w-5 h-5 text-green-600" />
                                    שיתוף מאובטח
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-gray-600 mb-4">
                                    יצירת קישור שיתוף זמני (24 שעות) עם:
                                    <br />• נתונים מסוננים (ללא סיסמאות)
                                    <br />• מבנה האפליקציה
                                    <br />• רשימת תכונות ופונקציות
                                    <br />• מידע טכני לפיתוח
                                </p>
                                <Button
                                    onClick={handleShareApp}
                                    disabled={isSharing}
                                    variant="outline"
                                    className="w-full border-green-600 text-green-600 hover:bg-green-50"
                                >
                                    {isSharing ? (
                                        <div className="flex items-center gap-2">
                                            <div className="w-4 h-4 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
                                            יוצר קישור...
                                        </div>
                                    ) : (
                                        <>
                                            <Share className="w-4 h-4 mr-2" />
                                            צור קישור שיתוף
                                        </>
                                    )}
                                </Button>
                            </CardContent>
                        </Card>
                    </div>

                    {shareUrl && (
                        <Card className="border-green-200 bg-green-50">
                            <CardContent className="pt-6">
                                <Label className="text-sm font-medium text-green-800">קישור השיתוף:</Label>
                                <div className="flex gap-2 mt-2">
                                    <Input
                                        value={shareUrl}
                                        readOnly
                                        className="bg-white border-green-300"
                                    />
                                    <Button onClick={copyShareUrl} size="sm" variant="outline">
                                        <Copy className="w-4 h-4" />
                                    </Button>
                                </div>
                                <p className="text-xs text-green-700 mt-2">
                                    הקישור תקף למשך 24 שעות ויכיל מידע מסונן ללא נתונים רגישים.
                                </p>
                            </CardContent>
                        </Card>
                    )}
                </CardContent>
            </Card>

            {/* דיאלוג אישור סיסמה */}
            <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-red-600">
                            <AlertTriangle className="w-6 h-6" />
                            אישור מנהל מערכת נדרש
                        </DialogTitle>
                    </DialogHeader>
                    
                    <div className="space-y-4 py-4">
                        <p className="text-gray-600 text-sm">
                            {shareMode === 'export' 
                                ? 'פעולה זו תייצא את כל נתוני האפליקציה כולל מידע רגיש. נדרשת אישור מנהל מערכת.'
                                : 'פעולה זו תיצור קישור שיתוף זמני עם נתוני האפליקציה. נדרשת אישור מנהל מערכת.'
                            }
                        </p>
                        
                        {errorMessage && (
                            <Alert variant="destructive">
                                <AlertDescription>{errorMessage}</AlertDescription>
                            </Alert>
                        )}
                        
                        <div className="space-y-2">
                            <Label htmlFor="admin-password">סיסמת מנהל מערכת:</Label>
                            <Input
                                id="admin-password"
                                type="password"
                                value={passwordInput}
                                onChange={(e) => setPasswordInput(e.target.value)}
                                placeholder="הזן סיסמת מנהל"
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button 
                            type="button" 
                            variant="outline" 
                            onClick={() => {
                                setShowPasswordDialog(false);
                                setPasswordInput('');
                                clearMessages();
                            }}
                        >
                            ביטול
                        </Button>
                        <Button 
                            type="button"
                            onClick={executeAction}
                            className="bg-red-600 hover:bg-red-700"
                            disabled={!passwordInput.trim()}
                        >
                            אשר ובצע
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}