import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Clock, Link as LinkIcon, Mail, AlertTriangle, CheckCircle, User, Phone, Copy } from 'lucide-react';

export default function GenerateTrialLinkButton({ employee, setMessage, setErrorMessage, onClearMessages }) {
    const [isGenerating, setIsGenerating] = useState(false);
    const [formData, setFormData] = useState({
        full_name: '',
        phone: '',
        email: '',
        notes: ''
    });
    const [generatedLink, setGeneratedLink] = useState('');

    const handleGenerateLink = async (e) => {
        e.preventDefault();
        setIsGenerating(true);
        if (onClearMessages) onClearMessages();
        setMessage('');
        setErrorMessage('');
        setGeneratedLink('');

        try {
            if (!formData.full_name || !formData.full_name.trim()) {
                throw new Error('נא להזין שם מלא');
            }
            if (!formData.phone || !formData.phone.trim()) {
                throw new Error('נא להזין מספר טלפון');
            }

            const allLeads = await base44.entities.NewLead.list();
            const existingLead = allLeads.find(l => 
                (l.phone === formData.phone.trim() && formData.phone.trim()) ||
                (l.email?.toLowerCase() === formData.email?.trim().toLowerCase() && formData.email?.trim())
            );

            if (existingLead && existingLead.trial_link_sent) {
                const sentBy = existingLead.trial_link_sent_by_name || 'עובד לא ידוע';
                const sentAt = existingLead.trial_link_sent_at 
                    ? new Date(existingLead.trial_link_sent_at).toLocaleString('he-IL')
                    : 'תאריך לא ידוע';
                
                throw new Error(
                    `❌ כבר נשלח קישור ניסיון לליד "${existingLead.full_name}"!\n\n` +
                    `📅 נשלח ב: ${sentAt}\n` +
                    `👤 נשלח ע"י: ${sentBy}\n\n` +
                    `🚫 לא ניתן לשלוח קישור ניסיון נוסף לאותו ליד.\n\n` +
                    `💡 אם הלקוח זקוק לקישור נוסף, פנה למנהל המערכת.`
                );
            }

            let leadId;
            if (existingLead) {
                leadId = existingLead.id;
                await base44.entities.NewLead.update(leadId, {
                    full_name: formData.full_name.trim(),
                    email: formData.email?.trim() || existingLead.email,
                    notes: `${existingLead.notes || ''}\n\n🎁 קיבל קישור ניסיון זמני מאת ${employee.full_name} - ${new Date().toLocaleString('he-IL')}\n${formData.notes ? `📝 הערות: ${formData.notes}` : ''}`
                });
            } else {
                const newLead = await base44.entities.NewLead.create({
                    full_name: formData.full_name.trim(),
                    phone: formData.phone.trim(),
                    email: formData.email?.trim() || '',
                    interested_in: 'מנוי זמני ליומיים - דרך קישור',
                    conversation_summary: `ליד חדש מעוניין במנוי ניסיון זמני`,
                    handling_employee_id: employee.id,
                    handling_employee_name: employee.full_name,
                    status: 'in_progress',
                    notes: `🎁 קיבל קישור ניסיון זמני - ${new Date().toLocaleString('he-IL')}\n${formData.notes ? `📝 הערות: ${formData.notes}` : ''}`
                });
                leadId = newLead.id;
            }

            const token = `trial_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
            const expiresAt = new Date();
            expiresAt.setHours(expiresAt.getHours() + 48);

            await base44.entities.GeneralTrialLink.create({
                issued_by_user_id: employee.id,
                issued_by_role: 'employee',
                issued_by_name: employee.full_name,
                token_hash: token,
                issued_at: new Date().toISOString(),
                expires_at: expiresAt.toISOString(),
                status: 'active',
                approval_status: 'not_required',
                notes: `🎁 קישור זמני עבור ${formData.full_name} (${formData.phone})\n📋 ליד ID: ${leadId}\n👤 נשלח ישירות ע"י עובד: ${employee.full_name}\n${formData.notes ? `\n📝 הערות:\n${formData.notes}` : ''}`
            });

            await base44.entities.NewLead.update(leadId, {
                trial_link_sent: true,
                trial_link_sent_at: new Date().toISOString(),
                trial_link_sent_by: employee.id,
                trial_link_sent_by_name: employee.full_name,
                temp_link_received: true,
                last_temp_link_sent: new Date().toISOString(),
                temp_links_sent_count: (existingLead?.temp_links_sent_count || 0) + 1
            });

            const magicUrl = `${window.location.origin}/MagicLogin?token=${token}&lead=${leadId}`;
            setGeneratedLink(magicUrl);

            // 📧 שליחת מייל ללקוח
            let emailSent = false;
            let emailError = null;

            if (formData.email && formData.email.trim()) {
                try {
                    await base44.integrations.Core.SendEmail({
                        to: formData.email.trim(),
                        subject: `🎁 קישור כניסה זמני למערכת מרכז נופך`,
                        body: `
שלום ${formData.full_name},

ברוכים הבאים למרכז נופך! 🌷

קיבלת גישה זמנית למערכת למשך 48 שעות.

🔗 לחץ על הקישור הבא להתחברות:
${magicUrl}

💡 מה יכול לעשות הקישור?
✅ הגדרת שם משתמש וסיסמה אישיים
✅ גישה מלאה לכל האפליקציות למשך 48 שעות
✅ המרה אוטומטית ללקוח פעיל אם תבחר להירשם

⏰ הקישור תקף ל-48 שעות בלבד.
🔐 הקישור חד-פעמי ואישי.

נשמח לראותך איתנו!

בברכה,
${employee.full_name}
מרכז נופך
054-797-0461
                        `.trim()
                    });
                    emailSent = true;
                } catch (err) {
                    console.error('Error sending email to lead:', err);
                    emailError = err.message || 'שגיאה בשליחת מייל';
                }
            } else {
                emailError = 'אין כתובת מייל';
            }

            // 📱 שליחת WhatsApp אוטומטית
            let whatsappSent = false;
            let whatsappError = null;

            if (formData.phone && formData.phone.trim()) {
                try {
                    let cleanPhone = formData.phone.trim().replace(/[\s\-\(\)]/g, '');
                    
                    if (cleanPhone.startsWith('0')) {
                        cleanPhone = '972' + cleanPhone.substring(1);
                    } else if (!cleanPhone.startsWith('972') && !cleanPhone.startsWith('+972')) {
                        cleanPhone = '972' + cleanPhone;
                    }

                    cleanPhone = cleanPhone.replace('+', '');

                    const whatsappMessage = `שלום ${formData.full_name || ''},
🎁 קיבלת גישה זמנית למערכת מרכז נופך למשך 48 שעות!

🔗 לחץ על הקישור להתחברות:
${magicUrl}

הקישור אישי וזמני. נשמח לראותך איתנו 🌷`;

                    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappMessage)}`;
                    window.open(whatsappUrl, '_blank');
                    whatsappSent = true;

                } catch (whatsappErr) {
                    console.error('⚠️ Error opening WhatsApp:', whatsappErr);
                    whatsappError = whatsappErr.message;
                }
            } else {
                whatsappError = 'אין מספר טלפון תקין';
            }

            // 📧 שליחת מייל למנהל (לעדכון בלבד)
            try {
                await base44.integrations.Core.SendEmail({
                    to: 'merkaznofah@gmail.com',
                    subject: `📊 עדכון: ${employee.full_name} שלח קישור זמני`,
                    body: `
📊 עדכון - קישור זמני נשלח

👤 עובד: ${employee.full_name}
📋 ליד: ${formData.full_name}
📞 טלפון: ${formData.phone}
📧 מייל: ${formData.email || 'לא צויין'}

${formData.notes ? `📝 הערות:\n${formData.notes}\n\n` : ''}
🔗 קישור: ${magicUrl}

📧 מייל ללקוח: ${emailSent ? '✅ נשלח' : `❌ לא נשלח (${emailError})`}
📱 WhatsApp: ${whatsappSent ? '✅ נפתח' : `⚠️ לא נפתח (${whatsappError})`}

---
זהו עדכון בלבד - הקישור כבר נשלח ללקוח ישירות.
                    `.trim()
                });
            } catch (emailError) {
                console.error('Error sending update email to admin (not critical):', emailError);
            }

            // 📊 הודעת הצלחה מפורטת
            let successMsg = `✅ קישור ניסיון זמני נשלח בהצלחה!\n\n`;
            
            if (emailSent) {
                successMsg += `📧 מייל נשלח ללקוח: ${formData.email}\n`;
            } else if (emailError) {
                successMsg += `⚠️ מייל לא נשלח: ${emailError}\n`;
            }
            
            if (whatsappSent) {
                successMsg += `✅ WhatsApp נפתח - אנא שלח את ההודעה ללקוח\n`;
            } else if (whatsappError) {
                successMsg += `⚠️ WhatsApp לא נפתח: ${whatsappError}\n`;
            }
            
            successMsg += `\n🔗 הקישור תקף ל-48 שעות\n🔒 ניתן לשלוח פעם אחת בלבד לליד`;

            setMessage(successMsg);
            
            setFormData({
                full_name: '',
                phone: '',
                email: '',
                notes: ''
            });

        } catch (error) {
            console.error('Error generating trial link:', error);
            setErrorMessage(error.message || 'שגיאה ביצירת הקישור. נסה שוב.');
        } finally {
            setIsGenerating(false);
        }
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(generatedLink);
        alert('✅ הקישור הועתק ללוח!');
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Clock className="w-6 h-6 text-green-600" />
                    יצירת קישור ניסיון זמני (48 שעות)
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <Alert className="bg-green-50 border-green-200">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <AlertDescription className="text-green-800">
                        <strong>✅ עובדים - הרשאה מלאה!</strong> 
                        <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
                            <li>כעובד, אתה יכול <strong>לשלוח ישירות</strong> קישור זמני</li>
                            <li>הקישור יישלח <strong>למייל וב-WhatsApp</strong> של הליד</li>
                            <li>תוקף: <strong>48 שעות</strong> מרגע היצירה</li>
                            <li>הקישור הוא <strong>חד-פעמי</strong></li>
                            <li><strong>מגבלה:</strong> ניתן לשלוח <strong>פעם אחת בלבד</strong> לאותו ליד</li>
                        </ul>
                    </AlertDescription>
                </Alert>

                <form onSubmit={handleGenerateLink} className="space-y-4">
                    <div>
                        <Label htmlFor="gen-full-name">
                            <User className="w-4 h-4 inline ml-1" />
                            שם מלא *
                        </Label>
                        <Input
                            id="gen-full-name"
                            value={formData.full_name}
                            onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                            placeholder="הזן שם מלא"
                            required
                            disabled={isGenerating}
                        />
                    </div>

                    <div>
                        <Label htmlFor="gen-phone">
                            <Phone className="w-4 h-4 inline ml-1" />
                            טלפון *
                        </Label>
                        <Input
                            id="gen-phone"
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => setFormData({...formData, phone: e.target.value})}
                            placeholder="הזן מספר טלפון"
                            required
                            disabled={isGenerating}
                        />
                    </div>

                    <div>
                        <Label htmlFor="gen-email">
                            <Mail className="w-4 h-4 inline ml-1" />
                            מייל (מומלץ)
                        </Label>
                        <Input
                            id="gen-email"
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData({...formData, email: e.target.value})}
                            placeholder="הזן כתובת מייל"
                            disabled={isGenerating}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            💡 מומלץ להזין מייל כדי שהקישור יישלח גם למייל הלקוח
                        </p>
                    </div>

                    <div>
                        <Label htmlFor="gen-notes">הערות (אופציונלי)</Label>
                        <Textarea
                            id="gen-notes"
                            value={formData.notes}
                            onChange={(e) => setFormData({...formData, notes: e.target.value})}
                            placeholder="הערות למעקב..."
                            rows={3}
                            disabled={isGenerating}
                        />
                    </div>

                    <Button
                        type="submit"
                        disabled={isGenerating || !formData.full_name || !formData.phone}
                        className="w-full bg-green-600 hover:bg-green-700"
                    >
                        {isGenerating ? (
                            <>
                                <Clock className="w-4 h-4 ml-2 animate-spin" />
                                יוצר ושולח קישור...
                            </>
                        ) : (
                            <>
                                <LinkIcon className="w-4 h-4 ml-2" />
                                צור ושלח קישור זמני ללקוח
                            </>
                        )}
                    </Button>
                </form>

                {generatedLink && (
                    <div className="bg-green-50 border-2 border-green-300 rounded-lg p-4 space-y-3">
                        <div className="flex items-center gap-2">
                            <CheckCircle className="w-5 h-5 text-green-600" />
                            <p className="font-semibold text-green-900">הקישור נוצר ונשלח בהצלחה!</p>
                        </div>
                        
                        <div className="bg-white rounded-lg p-3 border border-green-300">
                            <Label className="text-xs text-gray-600 mb-1 block">קישור להעתקה:</Label>
                            <div className="flex gap-2">
                                <Input
                                    value={generatedLink}
                                    readOnly
                                    className="text-xs font-mono"
                                    onClick={(e) => e.target.select()}
                                />
                                <Button
                                    onClick={copyToClipboard}
                                    size="sm"
                                    className="shrink-0 bg-blue-600 hover:bg-blue-700"
                                >
                                    <Copy className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>

                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                            <p className="text-sm text-blue-900 font-semibold mb-2">
                                ✅ הקישור נשלח ללקוח במייל וב-WhatsApp!
                            </p>
                            <p className="text-xs text-blue-700">
                                💡 ודא שהלקוח קיבל את ההודעה בWhatsApp ובמייל
                            </p>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}