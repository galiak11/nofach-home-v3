import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Clock, CheckCircle, XCircle, User, Phone, Mail, Copy, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function TrialRequestsManager({ setMessage, setErrorMessage }) {
    const [pendingTrials, setPendingTrials] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);
    const [adminNotes, setAdminNotes] = useState({});

    useEffect(() => {
        loadPendingTrials();
    }, []);

    const loadPendingTrials = async () => {
        try {
            setIsLoading(true);
            const clients = await base44.entities.Client.list();
            const pending = clients.filter(c => c.trial_status === 'pending');
            setPendingTrials(pending);
        } catch (error) {
            console.error('Error loading trial requests:', error);
            setErrorMessage('❌ שגיאה בטעינת בקשות מנוי ניסיון');
        } finally {
            setIsLoading(false);
        }
    };

    const hashToken = async (token) => {
        const encoder = new TextEncoder();
        const data = encoder.encode(token);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    };

    const handleApprove = async (client) => {
        if (!confirm(`האם לאשר מנוי ניסיון עבור ${client.full_name}?\n\nזה ייצור קישור הפעלה שתוכל להעביר ללקוח.`)) {
            return;
        }

        try {
            setProcessingId(client.id);

            // יצירת טוקן ייחודי
            const token = crypto.randomUUID();
            const tokenHash = await hashToken(token);

            const now = new Date();
            const expiresAt = new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000)); // +7 ימים

            // עדכון הלקוח
            await base44.entities.Client.update(client.id, {
                trial_status: 'link_issued',
                trial_token_hash: tokenHash,
                trial_link_issued_at: now.toISOString(),
                trial_approved_by_admin_id: 'admin',
                trial_approved_at: now.toISOString(),
                trial_notes_admin: adminNotes[client.id] || ''
            });

            // יצירת רשומה ב-TrialLink
            await base44.entities.TrialLink.create({
                customer_id: client.id,
                issued_by_user_id: 'admin',
                issued_by_role: 'admin',
                approved_by_admin_id: 'admin',
                token_hash: tokenHash,
                issued_at: now.toISOString(),
                expires_at: expiresAt.toISOString(),
                status: 'issued'
            });

            // יצירת הקישור
            const baseUrl = window.location.origin;
            const link = `${baseUrl}/activate-trial?t=${token}&c=${client.id}`;

            // העתקה ללוח
            await navigator.clipboard.writeText(link);

            // שליחת מייל לעובד
            if (client.trial_requested_by_employee_name) {
                try {
                    await base44.integrations.Core.SendEmail({
                        to: 'merkaznofah@gmail.com',
                        subject: `✅ מנוי ניסיון אושר - ${client.full_name}`,
                        body: `
שלום ${client.trial_requested_by_employee_name},

בקשתך למנוי ניסיון עבור ${client.full_name} אושרה!

🔗 קישור ההפעלה:
${link}

📋 הוראות:
1. העבר את הקישור ללקוח דרך וואטסאפ או SMS
2. הקישור תקף ל-7 ימים
3. מנוי הניסיון יתחיל רק כאשר הלקוח יפעיל את הקישור
4. משך המנוי: 48 שעות מדויקות מרגע ההפעלה

💡 שימו לב: כל לקוח יכול לקבל מנוי ניסיון רק פעם אחת ב-90 ימים.

בהצלחה!
מערכת מרכז נופך
                        `.trim()
                    });
                } catch (emailError) {
                    console.error('Error sending email to employee:', emailError);
                }
            }

            setMessage(`✅ מנוי ניסיון אושר עבור ${client.full_name}!\n\n📋 הקישור הועתק ללוח:\n${link}\n\nמסור את הקישור ללקוח דרך וואטסאפ או SMS.`);
            
            await loadPendingTrials();
        } catch (error) {
            console.error('Error approving trial:', error);
            setErrorMessage('❌ שגיאה באישור מנוי הניסיון: ' + (error.message || 'נסה שוב'));
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async (client) => {
        const reason = prompt(`מדוע לדחות את הבקשה עבור ${client.full_name}?`);
        if (!reason) return;

        try {
            setProcessingId(client.id);

            await base44.entities.Client.update(client.id, {
                trial_status: 'rejected',
                trial_notes_admin: reason
            });

            // שליחת מייל לעובד
            if (client.trial_requested_by_employee_name) {
                try {
                    await base44.integrations.Core.SendEmail({
                        to: 'merkaznofah@gmail.com',
                        subject: `❌ מנוי ניסיון נדחה - ${client.full_name}`,
                        body: `
שלום ${client.trial_requested_by_employee_name},

בקשתך למנוי ניסיון עבור ${client.full_name} נדחתה.

סיבת הדחייה:
${reason}

ניתן ליצור קשר עם המנהל לבירור.

מערכת מרכז נופך
                        `.trim()
                    });
                } catch (emailError) {
                    console.error('Error sending email to employee:', emailError);
                }
            }

            setMessage(`✅ הבקשה עבור ${client.full_name} נדחתה`);
            await loadPendingTrials();
        } catch (error) {
            console.error('Error rejecting trial:', error);
            setErrorMessage('❌ שגיאה בדחיית הבקשה: ' + (error.message || 'נסה שוב'));
        } finally {
            setProcessingId(null);
        }
    };

    if (isLoading) {
        return (
            <Card>
                <CardContent className="p-8 text-center">
                    <div className="w-8 h-8 border-4 border-orange-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-gray-600">טוען בקשות...</p>
                </CardContent>
            </Card>
        );
    }

    if (pendingTrials.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Clock className="w-6 h-6 text-orange-600" />
                        בקשות מנוי ניסיון ממתינות
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8 text-gray-500">
                        <Clock className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                        <p className="text-lg">אין בקשות ממתינות</p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Clock className="w-6 h-6 text-orange-600" />
                    בקשות מנוי ניסיון ממתינות ({pendingTrials.length})
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    <AnimatePresence>
                        {pendingTrials.map((client) => (
                            <motion.div
                                key={client.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                            >
                                <Card className="border-2 border-orange-200 bg-orange-50">
                                    <CardContent className="p-4">
                                        <div className="space-y-4">
                                            {/* פרטי הלקוח */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <User className="w-4 h-4 text-gray-600" />
                                                        <span className="font-semibold">לקוח:</span>
                                                        <span className="text-lg font-bold">{client.full_name}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <Phone className="w-4 h-4 text-gray-600" />
                                                        <span className="font-semibold">טלפון:</span>
                                                        <span>{client.phone}</span>
                                                    </div>
                                                    {client.email && (
                                                        <div className="flex items-center gap-2">
                                                            <Mail className="w-4 h-4 text-gray-600" />
                                                            <span className="font-semibold">מייל:</span>
                                                            <span className="text-sm">{client.email}</span>
                                                        </div>
                                                    )}
                                                </div>

                                                <div>
                                                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                                                        <p className="text-sm text-gray-700 mb-1">
                                                            <strong>עובד מבקש:</strong> {client.trial_requested_by_employee_name || 'לא ידוע'}
                                                        </p>
                                                        <p className="text-xs text-gray-600">
                                                            <strong>תאריך בקשה:</strong> {client.trial_requested_at && new Date(client.trial_requested_at).toLocaleString('he-IL')}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* הערות העובד */}
                                            {client.trial_notes_employee && (
                                                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                                                    <p className="text-sm font-semibold text-gray-700 mb-1">📝 הערות העובד:</p>
                                                    <p className="text-sm text-gray-800">{client.trial_notes_employee}</p>
                                                </div>
                                            )}

                                            {/* בדיקת cooldown */}
                                            {client.trial_cooldown_until && new Date() < new Date(client.trial_cooldown_until) && (
                                                <div className="bg-red-50 border-2 border-red-300 rounded-lg p-3">
                                                    <div className="flex items-start gap-2">
                                                        <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                                                        <div>
                                                            <p className="font-semibold text-red-900">⚠️ אזהרה: לקוח כבר קיבל מנוי ניסיון!</p>
                                                            <p className="text-sm text-red-800 mt-1">
                                                                ניתן לבקש שוב רק החל מ: {new Date(client.trial_cooldown_until).toLocaleDateString('he-IL')}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {/* הערות מנהל */}
                                            <div>
                                                <Label htmlFor={`admin-notes-${client.id}`}>הערות מנהל (אופציונלי)</Label>
                                                <Textarea
                                                    id={`admin-notes-${client.id}`}
                                                    value={adminNotes[client.id] || ''}
                                                    onChange={(e) => setAdminNotes({...adminNotes, [client.id]: e.target.value})}
                                                    placeholder="הערות למעקב פנימי..."
                                                    rows={2}
                                                    className="mt-1"
                                                />
                                            </div>

                                            {/* כפתורי פעולה */}
                                            <div className="flex gap-3 justify-end pt-2 border-t">
                                                <Button
                                                    onClick={() => handleReject(client)}
                                                    disabled={processingId === client.id}
                                                    variant="outline"
                                                    className="border-red-300 text-red-700 hover:bg-red-50"
                                                >
                                                    <XCircle className="w-4 h-4 ml-2" />
                                                    דחה
                                                </Button>
                                                <Button
                                                    onClick={() => handleApprove(client)}
                                                    disabled={processingId === client.id || (client.trial_cooldown_until && new Date() < new Date(client.trial_cooldown_until))}
                                                    className="bg-green-600 hover:bg-green-700"
                                                >
                                                    {processingId === client.id ? (
                                                        <>
                                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin ml-2" />
                                                            מעבד...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <CheckCircle className="w-4 h-4 ml-2" />
                                                            אשר וצור קישור
                                                        </>
                                                    )}
                                                </Button>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            </CardContent>
        </Card>
    );
}