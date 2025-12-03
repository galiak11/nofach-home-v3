import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Shield, Copy, RefreshCw, Key, CheckCircle } from 'lucide-react';
import { SystemSettings } from '@/api/entities';
import { SendEmail } from "@/api/integrations";

export default function AdminCodeManager({ 
    currentMasterPassword, 
    onCodeUpdated, 
    setMessage, 
    setErrorMessage, 
    clearMessages 
}) {
    const [newCode, setNewCode] = useState('');
    const [confirmNewCode, setConfirmNewCode] = useState('');
    const [currentCodeForVerification, setCurrentCodeForVerification] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);
    const [showCodeDialog, setShowCodeDialog] = useState(false);
    const [displayedCode, setDisplayedCode] = useState('');
    const [isSendingEmail, setIsSendingEmail] = useState(false);

    const generateRandomCode = () => {
        const code = Math.floor(100000000 + Math.random() * 900000000).toString();
        setNewCode(code);
        setConfirmNewCode('');
    };

    const updateAdminCode = async () => {
        if (!newCode || newCode.length < 6) {
            setErrorMessage('קוד מנהל חייב להיות באורך של לפחות 6 ספרות');
            return;
        }

        if (newCode !== confirmNewCode) {
            setErrorMessage('אימות קוד חדש לא תואם');
            return;
        }

        if (currentCodeForVerification !== currentMasterPassword) {
            setErrorMessage('קוד מנהל נוכחי שגוי');
            return;
        }

        try {
            setIsUpdating(true);
            clearMessages();

            const settings = await SystemSettings.list();
            const existingCodeSetting = settings.find(s => s.setting_key === 'admin_login_code');

            if (existingCodeSetting) {
                await SystemSettings.update(existingCodeSetting.id, {
                    setting_key: 'admin_login_code',
                    setting_value: newCode,
                    description: `קוד מנהל עודכן ב-${new Date().toLocaleString('he-IL')}`
                });
            } else {
                await SystemSettings.create({
                    setting_key: 'admin_login_code',
                    setting_value: newCode,
                    description: `קוד מנהל נוצר ב-${new Date().toLocaleString('he-IL')}`
                });
            }

            setDisplayedCode(newCode);
            setShowCodeDialog(true);

            setMessage(`✅ קוד מנהל עודכן בהצלחה!\nקוד חדש: ${newCode}\n⚠️ שמור את הקוד במקום בטוח!`);
            
            setNewCode('');
            setConfirmNewCode('');
            setCurrentCodeForVerification('');
            
            if (onCodeUpdated) {
                onCodeUpdated();
            }

        } catch (error) {
            console.error('שגיאה בעדכון קוד מנהל:', error);
            setErrorMessage('שגיאה בעדכון קוד המנהל: ' + error.message);
        } finally {
            setIsUpdating(false);
        }
    };

    const copyToClipboard = async (text) => {
        try {
            await navigator.clipboard.writeText(text);
            setMessage('✅ הקוד הועתק ללוח הגזירים');
        } catch (error) {
            console.error('שגיאה בהעתקה:', error);
            setErrorMessage('שגיאה בהעתקת הקוד');
        }
    };

    const sendCodeByEmail = async () => {
        try {
            setIsSendingEmail(true);
            clearMessages();

            const emailBody = `שלום,

קוד המנהל הנוכחי של מערכת מרכז נופך הוא: ${currentMasterPassword}

בקשה זו נשלחה ממערכת הניהול.

תאריך ושעה: ${new Date().toLocaleString('he-IL')}

בברכה,
מערכת מרכז נופך`;

            const emails = ['mosheaiho@gmail.com', 'merkaznofah@gmail.com'];
            
            for (const email of emails) {
                await SendEmail({
                    to: email,
                    subject: '🔐 קוד מנהל - מערכת מרכז נופך',
                    body: emailBody
                });
            }

            setMessage(`✅ קוד המנהל נשלח בהצלחה למייל!\n📧 נשלח לכתובות: ${emails.join(', ')}`);

        } catch (error) {
            console.error('שגיאה בשליחת מייל:', error);
            setErrorMessage('לא ניתן לשלוח מייל למשתמשים מחוץ למערכת. הקוד הנוכחי הוא: ' + currentMasterPassword);
        } finally {
            setIsSendingEmail(false);
        }
    };

    const showCurrentCodeDialog = () => {
        setDisplayedCode(currentMasterPassword);
        setShowCodeDialog(true);
    };

    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Shield className="w-5 h-5 text-red-600" />
                        ניהול קוד מנהל
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* קוד נוכחי */}
                    <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center justify-between mb-3">
                            <h4 className="font-semibold">קוד מנהל נוכחי</h4>
                            <Badge variant="secondary">פעיל</Badge>
                        </div>
                        
                        <div className="flex items-center gap-2">
                            <div className="flex-1 font-mono text-lg">
                                {'•'.repeat(9)}
                            </div>
                            
                            <Button
                                onClick={sendCodeByEmail}
                                variant="outline"
                                size="sm"
                                disabled={isSendingEmail}
                            >
                                {isSendingEmail ? (
                                    <div className="w-4 h-4 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
                                ) : (
                                    <Key className="w-4 h-4" />
                                )}
                                הצג
                            </Button>
                            
                            <Button
                                onClick={() => copyToClipboard(currentMasterPassword)}
                                variant="outline"
                                size="sm"
                            >
                                <Copy className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>

                    {/* עדכון קוד */}
                    <div className="space-y-3">
                        <div className="space-y-2">
                            <Label htmlFor="currentCode">קוד מנהל נוכחי (לאימות)</Label>
                            <Input
                                id="currentCode"
                                value={currentCodeForVerification}
                                onChange={(e) => setCurrentCodeForVerification(e.target.value)}
                                placeholder="הזן קוד מנהל נוכחי"
                                type="password"
                                className="font-mono"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="newCode">קוד מנהל חדש</Label>
                            <div className="flex gap-2">
                                <Input
                                    id="newCode"
                                    value={newCode}
                                    onChange={(e) => setNewCode(e.target.value)}
                                    placeholder="הזן קוד חדש"
                                    className="font-mono"
                                    type="password"
                                />
                                <Button
                                    onClick={generateRandomCode}
                                    variant="outline"
                                    type="button"
                                >
                                    <RefreshCw className="w-4 h-4" />
                                    רנדום
                                </Button>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="confirmNewCode">אימות קוד חדש</Label>
                            <Input
                                id="confirmNewCode"
                                value={confirmNewCode}
                                onChange={(e) => setConfirmNewCode(e.target.value)}
                                placeholder="הזן שוב קוד חדש לאימות"
                                type="password"
                                className="font-mono"
                            />
                        </div>
                    </div>

                    <Button
                        onClick={updateAdminCode}
                        disabled={isUpdating || !newCode || !confirmNewCode || !currentCodeForVerification}
                        className="w-full bg-red-600 hover:bg-red-700"
                    >
                        {isUpdating ? (
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                מעדכן...
                            </div>
                        ) : (
                            <>
                                <Shield className="w-4 h-4 mr-2" />
                                עדכן קוד מנהל
                            </>
                        )}
                    </Button>
                </CardContent>
            </Card>

            {/* דיאלוג הצגת קוד */}
            <Dialog open={showCodeDialog} onOpenChange={setShowCodeDialog}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-green-600">
                            <CheckCircle className="w-6 h-6" />
                            קוד מנהל חדש
                        </DialogTitle>
                    </DialogHeader>
                    
                    <div className="space-y-4 py-4 text-center">
                        <div className="bg-gray-50 p-4 rounded-lg">
                            <p className="text-sm text-gray-600 mb-2">הקוד החדש הוא:</p>
                            <p className="text-2xl font-mono font-bold text-gray-900">{displayedCode}</p>
                        </div>
                        
                        <div className="flex gap-3">
                            <Button
                                onClick={() => copyToClipboard(displayedCode)}
                                variant="outline"
                                className="flex-1"
                            >
                                <Copy className="w-4 h-4 mr-2" />
                                העתק
                            </Button>
                            <Button
                                onClick={() => setShowCodeDialog(false)}
                                className="flex-1"
                            >
                                הבנתי
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}