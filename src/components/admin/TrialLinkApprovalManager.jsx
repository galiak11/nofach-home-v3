import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { CheckCircle, XCircle, Clock, User, Loader2, Mail, Phone, AlertTriangle } from 'lucide-react';

export default function TrialLinkApprovalManager({ setMessage, setErrorMessage }) {
    const [pendingLinks, setPendingLinks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);
    const [adminNotes, setAdminNotes] = useState({});

    useEffect(() => {
        loadPendingLinks();
    }, []);

    const loadPendingLinks = async () => {
        try {
            setLoading(true);
            const allLinks = await base44.entities.GeneralTrialLink.list();
            const pending = allLinks.filter(link => 
                link.approval_status === 'pending' && 
                link.status === 'pending_approval'
            );
            setPendingLinks(pending.sort((a, b) => new Date(b.issued_at) - new Date(a.issued_at)));
        } catch (error) {
            console.error('Error loading pending links:', error);
            setErrorMessage?.('שגיאה בטעינת בקשות');
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (link) => {
        try {
            setProcessingId(link.id);

            // עדכון הקישור לסטטוס מאושר
            await base44.entities.GeneralTrialLink.update(link.id, {
                status: 'active',
                approval_status: 'approved',
                approved_by_admin_id: 'admin',
                approved_at: new Date().toISOString(),
                notes: `${link.notes || ''}\n\n👑 אושר על ידי מנהל - ${new Date().toLocaleString('he-IL')}\n${adminNotes[link.id] ? `📝 הערות מנהל: ${adminNotes[link.id]}` : ''}`
            });

            // 🔥 שליחת הקישור ללקוח במייל
            const urlParams = new URLSearchParams(window.location.search);
            const leadId = link.notes?.match(/ליד ID: ([^\n]+)/)?.[1];
            
            // מציאת המייל של הליד
            let recipientEmail = '';
            let recipientName = '';
            
            if (leadId) {
                try {
                    const leads = await base44.entities.NewLead.filter({ id: leadId });
                    if (leads && leads.length > 0) {
                        recipientEmail = leads[0].email;
                        recipientName = leads[0].full_name;
                        
                        // עדכן שהקישור נשלח
                        await base44.entities.NewLead.update(leadId, {
                            temp_link_received: true,
                            last_temp_link_sent: new Date().toISOString()
                        });
                    }
                } catch (e) {
                    console.error('Error finding lead:', e);
                }
            }

            const magicUrl = `${window.location.origin}/MagicLogin?token=${link.token_hash}&lead=${leadId}`;

            if (recipientEmail) {
                try {
                    await base44.integrations.Core.SendEmail({
                        to: recipientEmail,
                        subject: '🎁 קישור לגישה זמנית - מרכז נופך',
                        body: `
שלום ${recipientName},

🎉 קיבלת גישה זמנית למערכת מרכז נופך!

🔗 לחץ כאן להתחברות:
${magicUrl}

⏰ הקישור תקף ל-48 שעות בלבד
🔐 הקישור הוא חד-פעמי ואישי

💎 במהלך תקופת הניסיון תוכל ליהנות מ:
✅ כל האפליקציות והקורסים
✅ גישה מלאה לכל התכנים
✅ תמיכה מלאה

📞 ליצירת קשר: 054-797-0461

בהצלחה!
מרכז נופך
                        `.trim()
                    });

                    setMessage(`✅ הבקשה אושרה והקישור נשלח ל-${recipientEmail}!`);
                } catch (emailError) {
                    console.error('Error sending email:', emailError);
                    setMessage(`✅ הבקשה אושרה!\n\n⚠️ לא הצלחנו לשלוח מייל.\n\nהעבר את הקישור הזה ללקוח:\n${magicUrl}`);
                }
            } else {
                setMessage(`✅ הבקשה אושרה!\n\n⚠️ לא נמצא מייל ללקוח.\n\nהעבר את הקישור הזה ללקוח (WhatsApp/SMS):\n${magicUrl}`);
            }

            // רענון הרשימה
            await loadPendingLinks();

        } catch (error) {
            console.error('Error approving link:', error);
            setErrorMessage?.(error.message || 'שגיאה באישור הקישור');
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async (link) => {
        try {
            setProcessingId(link.id);

            const notes = adminNotes[link.id];
            if (!notes || notes.trim() === '') {
                setErrorMessage?.('נא להזין סיבת דחייה');
                setProcessingId(null);
                return;
            }

            await base44.entities.GeneralTrialLink.update(link.id, {
                status: 'rejected',
                approval_status: 'rejected',
                approved_by_admin_id: 'admin',
                approved_at: new Date().toISOString(),
                notes: `${link.notes || ''}\n\n❌ נדחה על ידי מנהל - ${new Date().toLocaleString('he-IL')}\n📝 סיבה: ${notes}`
            });

            // שלח הודעה לעובד
            try {
                const employees = await base44.entities.Employee.filter({ id: link.issued_by_user_id });
                if (employees && employees.length > 0) {
                    const employee = employees[0];
                    if (employee.email) {
                        await base44.integrations.Core.SendEmail({
                            to: employee.email,
                            subject: `❌ בקשת קישור זמני נדחתה`,
                            body: `
שלום ${employee.full_name},

❌ בקשתך לקישור זמני נדחתה על ידי מנהל המערכת.

📝 סיבת הדחייה:
${notes}

📋 פרטי הבקשה:
תאריך: ${new Date(link.issued_at).toLocaleString('he-IL')}

💡 ניתן להתייעץ עם המנהל לגבי דרכים חלופיות.

📞 ליצירת קשר: 054-797-0461

---
מערכת מרכז נופך
                            `.trim()
                        });
                    }
                }
            } catch (emailError) {
                console.error('Error sending rejection email:', emailError);
            }

            setMessage('❌ הבקשה נדחתה והעובד קיבל הודעה');
            await loadPendingLinks();

        } catch (error) {
            console.error('Error rejecting link:', error);
            setErrorMessage?.('שגיאה בדחיית הקישור');
        } finally {
            setProcessingId(null);
        }
    };

    if (loading) {
        return (
            <Card>
                <CardContent className="p-8 text-center">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-orange-600" />
                    <p className="text-gray-600">טוען בקשות...</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Clock className="w-6 h-6 text-orange-600" />
                    בקשות קישורים זמניים לאישור ({pendingLinks.length})
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {pendingLinks.length === 0 ? (
                    <Alert>
                        <CheckCircle className="w-4 h-4" />
                        <AlertDescription>
                            אין בקשות ממתינות כרגע
                        </AlertDescription>
                    </Alert>
                ) : (
                    <div className="space-y-4">
                        {pendingLinks.map((link) => {
                            // פירוק הנתונים מהערות
                            const leadName = link.notes?.match(/עבור ([^\(]+)/)?.[1]?.trim() || 'לא ידוע';
                            const leadPhone = link.notes?.match(/\(([0-9\-]+)\)/)?.[1] || 'לא ידוע';

                            return (
                                <div key={link.id} className="border rounded-lg p-4 bg-orange-50">
                                    <div className="flex items-start justify-between mb-3">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                                                <Badge className="bg-orange-100 text-orange-800">
                                                    <Clock className="w-3 h-3 mr-1" />
                                                    ממתין לאישור
                                                </Badge>
                                                <Badge variant="outline" className="bg-blue-100 text-blue-800">
                                                    <User className="w-3 h-3 mr-1" />
                                                    {link.issued_by_name}
                                                </Badge>
                                                <Badge variant="outline" className="bg-gray-100">
                                                    <Clock className="w-3 h-3 mr-1" />
                                                    {new Date(link.issued_at).toLocaleString('he-IL')}
                                                </Badge>
                                            </div>

                                            <div className="space-y-2 text-sm">
                                                <p className="flex items-center gap-2">
                                                    <User className="w-4 h-4 text-gray-600" />
                                                    <strong>ליד:</strong> {leadName}
                                                </p>
                                                <p className="flex items-center gap-2">
                                                    <Phone className="w-4 h-4 text-gray-600" />
                                                    <strong>טלפון:</strong> {leadPhone}
                                                </p>
                                                {link.notes && (
                                                    <div className="bg-white p-2 rounded border border-orange-200 mt-2">
                                                        <p className="text-xs text-gray-700 whitespace-pre-wrap">
                                                            {link.notes}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <div>
                                            <Label>הערות מנהל (אופציונלי)</Label>
                                            <Textarea
                                                value={adminNotes[link.id] || ''}
                                                onChange={(e) => setAdminNotes({...adminNotes, [link.id]: e.target.value})}
                                                placeholder="הוסף הערות..."
                                                rows={2}
                                                disabled={processingId === link.id}
                                            />
                                        </div>

                                        <div className="flex gap-2">
                                            <Button
                                                onClick={() => handleApprove(link)}
                                                disabled={processingId !== null}
                                                className="flex-1 bg-green-600 hover:bg-green-700"
                                            >
                                                {processingId === link.id ? (
                                                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                                ) : (
                                                    <CheckCircle className="w-4 h-4 mr-2" />
                                                )}
                                                אשר ושלח ללקוח
                                            </Button>
                                            <Button
                                                onClick={() => handleReject(link)}
                                                disabled={processingId !== null}
                                                variant="destructive"
                                                className="flex-1"
                                            >
                                                {processingId === link.id ? (
                                                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                                ) : (
                                                    <XCircle className="w-4 h-4 mr-2" />
                                                )}
                                                דחה
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}