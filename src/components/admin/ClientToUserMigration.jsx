import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
    Users, CheckCircle, AlertCircle, Info, Mail, Phone, Copy, XCircle, Edit2, Save, X
} from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function ClientToUserMigration({ setMessage, setErrorMessage, clearMessages }) {
    const [clients, setClients] = useState([]);
    const [validEmails, setValidEmails] = useState([]);
    const [invalidEmails, setInvalidEmails] = useState([]);
    const [analysis, setAnalysis] = useState(null);
    const [isAnalyzing, setIsAnalyzing] = useState(true);
    const [editingClient, setEditingClient] = useState(null);
    const [editedEmail, setEditedEmail] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        analyzeClients();
    }, []);

    const validateEmail = (email) => {
        if (!email) return false;
        
        // תבנית בסיסית לולידציה של מייל
        const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        
        // בדיקות נוספות
        const hasValidFormat = emailRegex.test(email);
        const hasNoSpaces = !email.includes(' ');
        const hasValidDomain = email.split('@')[1]?.includes('.');
        const notTooLong = email.length <= 254;
        
        return hasValidFormat && hasNoSpaces && hasValidDomain && notTooLong;
    };

    const analyzeClients = async () => {
        try {
            setIsAnalyzing(true);
            const clientsList = await base44.entities.Client.list();
            const activeClients = (clientsList || []).filter(c => c.status === 'active');

            const valid = [];
            const invalid = [];

            activeClients.forEach(client => {
                if (!client.email) {
                    invalid.push({ ...client, reason: 'אין כתובת מייל' });
                } else if (validateEmail(client.email)) {
                    valid.push(client);
                } else {
                    invalid.push({ ...client, reason: 'מייל לא תקין' });
                }
            });

            setClients(activeClients);
            setValidEmails(valid);
            setInvalidEmails(invalid);
            
            setAnalysis({
                total: activeClients.length,
                valid: valid.length,
                invalid: invalid.length,
                withoutEmail: activeClients.filter(c => !c.email).length
            });
        } catch (error) {
            console.error('Error analyzing clients:', error);
            setErrorMessage('שגיאה בניתוח לקוחות');
        } finally {
            setIsAnalyzing(false);
        }
    };

    const copyValidEmails = () => {
        if (validEmails.length === 0) {
            setErrorMessage('⚠️ אין מיילים תקינים להעתקה');
            return;
        }

        const emails = validEmails.map(c => c.email).join(', ');
        
        navigator.clipboard.writeText(emails).then(() => {
            setMessage(`✅ ${validEmails.length} מיילים תקינים הועתקו!\n\nהדבק ב-Gmail בשדה "אל" (To)`);
            setTimeout(() => clearMessages(), 4000);
        });
    };

    const copyPhones = () => {
        const validClients = validEmails.filter(c => c.phone);
        
        if (validClients.length === 0) {
            setErrorMessage('⚠️ אין טלפונים זמינים');
            return;
        }

        const phones = validClients.map(c => c.phone).join(', ');
        
        navigator.clipboard.writeText(phones).then(() => {
            setMessage(`✅ ${validClients.length} טלפונים הועתקו!`);
            setTimeout(() => clearMessages(), 3000);
        });
    };

    const handleEditEmail = (client) => {
        setEditingClient(client);
        setEditedEmail(client.email || '');
    };

    const handleSaveEmail = async () => {
        if (!editingClient) return;

        try {
            clearMessages();
            setIsSaving(true);

            if (!validateEmail(editedEmail)) {
                setErrorMessage('⚠️ המייל שהזנת אינו תקין. אנא בדוק שוב.');
                return;
            }

            await base44.entities.Client.update(editingClient.id, {
                email: editedEmail
            });

            setMessage(`✅ המייל של ${editingClient.full_name} עודכן בהצלחה!`);
            setEditingClient(null);
            setEditedEmail('');
            
            // רענון הנתונים
            await analyzeClients();
        } catch (error) {
            console.error('Error updating email:', error);
            setErrorMessage('שגיאה בעדכון המייל');
        } finally {
            setIsSaving(false);
        }
    };

    if (isAnalyzing) {
        return (
            <Card>
                <CardContent className="py-12 text-center">
                    <div className="text-gray-500">מנתח מיילים...</div>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-6">
            {/* הסבר על המגבלה */}
            <Alert className="bg-red-50 border-red-200">
                <XCircle className="w-5 h-5 text-red-600" />
                <AlertDescription>
                    <div className="text-red-900 space-y-3">
                        <p className="font-bold text-lg">⚠️ מגבלת base44 - שליחת מיילים</p>
                        <div className="text-sm space-y-2">
                            <p>base44 לא מאפשרת לשלוח מיילים למשתמשים שאינם רשומים ב-User entity של האפליקציה.</p>
                            <p className="font-semibold">✅ הפתרון: העתק רשימת מיילים תקינים והדבק ב-Gmail/Outlook</p>
                        </div>
                    </div>
                </AlertDescription>
            </Alert>

            {/* התראה על מיילים לא תקינים */}
            {invalidEmails.length > 0 && (
                <Alert className="bg-orange-50 border-orange-300">
                    <AlertCircle className="w-5 h-5 text-orange-600" />
                    <AlertDescription>
                        <div className="text-orange-900">
                            <p className="font-bold">⚠️ שים לב!</p>
                            <p className="text-sm mt-1">
                                {invalidEmails.length} לקוחות עם מיילים לא תקינים.<br />
                                מיילים אלו <strong>לא יועתקו</strong> ברשימה.<br />
                                ערוך אותם בטבלה למטה.
                            </p>
                        </div>
                    </AlertDescription>
                </Alert>
            )}

            {/* סטטיסטיקה */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Users className="w-6 h-6 text-blue-600" />
                        נתוני לקוחות
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-3 gap-4">
                        <div className="bg-blue-50 p-4 rounded-lg text-center">
                            <div className="text-3xl font-bold text-blue-600">{analysis?.total || 0}</div>
                            <div className="text-sm text-gray-600 mt-1">סך הכל לקוחות</div>
                        </div>
                        <div className="bg-green-50 p-4 rounded-lg text-center">
                            <div className="text-3xl font-bold text-green-600">{analysis?.valid || 0}</div>
                            <div className="text-sm text-gray-600 mt-1">עם מייל תקין</div>
                        </div>
                        <div className="bg-orange-50 p-4 rounded-lg text-center">
                            <div className="text-3xl font-bold text-orange-600">{analysis?.invalid || 0}</div>
                            <div className="text-sm text-gray-600 mt-1">מיילים לא תקינים</div>
                        </div>
                    </div>

                    {/* כפתורי העתקה */}
                    <div className="space-y-3 pt-4 border-t">
                        <Button
                            onClick={copyValidEmails}
                            className="w-full bg-blue-600 hover:bg-blue-700 h-14"
                            disabled={validEmails.length === 0}
                        >
                            <Mail className="w-5 h-5 mr-2" />
                            <div className="text-right">
                                <div className="font-bold">העתק רשימת מיילים תקינים ({validEmails.length})</div>
                                <div className="text-xs opacity-80">להדבקה ב-Gmail/Outlook בשדה "אל"</div>
                            </div>
                        </Button>

                        <Button
                            onClick={copyPhones}
                            variant="outline"
                            className="w-full h-14"
                            disabled={validEmails.filter(c => c.phone).length === 0}
                        >
                            <Phone className="w-5 h-5 mr-2" />
                            <div className="text-right">
                                <div className="font-bold">העתק רשימת טלפונים ({validEmails.filter(c => c.phone).length})</div>
                                <div className="text-xs opacity-80">לשליחת WhatsApp</div>
                            </div>
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* מיילים לא תקינים - לעריכה */}
            {invalidEmails.length > 0 && (
                <Card className="border-orange-300">
                    <CardHeader className="bg-orange-50">
                        <CardTitle className="flex items-center gap-2 text-orange-900">
                            <AlertCircle className="w-6 h-6" />
                            מיילים לא תקינים - נדרשת עריכה
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="max-h-96 overflow-y-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-gray-50 sticky top-0">
                                    <tr>
                                        <th className="text-right p-3 font-semibold">שם</th>
                                        <th className="text-right p-3 font-semibold">מייל נוכחי</th>
                                        <th className="text-right p-3 font-semibold">סיבה</th>
                                        <th className="text-right p-3 font-semibold">פעולה</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {invalidEmails.map((client, index) => (
                                        <tr key={index} className="border-t hover:bg-orange-50">
                                            <td className="p-3">{client.full_name}</td>
                                            <td className="p-3">
                                                {editingClient?.id === client.id ? (
                                                    <Input
                                                        value={editedEmail}
                                                        onChange={(e) => setEditedEmail(e.target.value)}
                                                        placeholder="הזן מייל תקין"
                                                        className="text-sm"
                                                        disabled={isSaving}
                                                    />
                                                ) : (
                                                    <span className="font-mono text-xs text-gray-600">
                                                        {client.email || <span className="text-red-500">אין מייל</span>}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="p-3">
                                                <Badge variant="destructive">{client.reason}</Badge>
                                            </td>
                                            <td className="p-3">
                                                {editingClient?.id === client.id ? (
                                                    <div className="flex gap-2">
                                                        <Button
                                                            onClick={handleSaveEmail}
                                                            size="sm"
                                                            disabled={isSaving}
                                                            className="bg-green-600 hover:bg-green-700"
                                                        >
                                                            <Save className="w-4 h-4" />
                                                        </Button>
                                                        <Button
                                                            onClick={() => {
                                                                setEditingClient(null);
                                                                setEditedEmail('');
                                                            }}
                                                            size="sm"
                                                            variant="outline"
                                                            disabled={isSaving}
                                                        >
                                                            <X className="w-4 h-4" />
                                                        </Button>
                                                    </div>
                                                ) : (
                                                    <Button
                                                        onClick={() => handleEditEmail(client)}
                                                        size="sm"
                                                        variant="outline"
                                                    >
                                                        <Edit2 className="w-4 h-4 mr-1" />
                                                        ערוך
                                                    </Button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* רשימת מיילים תקינים */}
            <Card>
                <CardHeader className="bg-green-50">
                    <CardTitle className="flex items-center gap-2 text-green-900">
                        <CheckCircle className="w-6 h-6" />
                        מיילים תקינים ({validEmails.length})
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="max-h-96 overflow-y-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 sticky top-0">
                                <tr>
                                    <th className="text-right p-3 font-semibold">שם</th>
                                    <th className="text-right p-3 font-semibold">מייל</th>
                                    <th className="text-right p-3 font-semibold">טלפון</th>
                                </tr>
                            </thead>
                            <tbody>
                                {validEmails.map((client, index) => (
                                    <tr key={index} className="border-t hover:bg-green-50">
                                        <td className="p-3">{client.full_name}</td>
                                        <td className="p-3 font-mono text-xs">{client.email}</td>
                                        <td className="p-3 font-mono text-xs">
                                            {client.phone || <span className="text-gray-400">-</span>}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}