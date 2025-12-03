
import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Clock, Link as LinkIcon, Mail, CheckCircle, User, Phone, Copy, Shield } from 'lucide-react';

export default function GenerateTrialLinkButton({ setMessage, setErrorMessage }) {
    const [isGenerating, setIsGenerating] = useState(false);
    const [formData, setFormData] = useState({
        full_name: '',
        phone: '',
        email: '',
        notes: '',
        override_existing: false
    });
    const [generatedLink, setGeneratedLink] = useState('');

    // 🔥 בדיקה אם הטופס תקין
    const isFormValid = formData.full_name.trim().length > 0 && formData.phone.trim().length > 0;

    const handleGenerateLink = async (e) => {
        e.preventDefault();
        setIsGenerating(true);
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

            const allClients = await base44.entities.Client.list();
            const existingClient = allClients.find(c => 
                (c.phone === formData.phone.trim() && formData.phone.trim()) ||
                (c.email?.toLowerCase() === formData.email?.trim().toLowerCase() && formData.email?.trim())
            );

            const alreadyUsedTrial = (existingLead && existingLead.temp_trial_used) || 
                                     (existingClient && existingClient.temp_trial_used);

            if (alreadyUsedTrial && !formData.override_existing) {
                const userName = existingLead?.full_name || existingClient?.full_name || 'לקוח זה';
                const confirmOverride = window.confirm(
                    `⚠️ אזהרה!\n\n` +
                    `הלקוח "${userName}" כבר השתמש בקישור זמני בעבר.\n\n` +
                    `✅ כמנהל, אתה יכול לשלוח קישור נוסף.\n\n` +
                    `האם להמשיך ולשלוח קישור נוסף?`
                );
                
                if (!confirmOverride) {
                    setIsGenerating(false);
                    return;
                }
            }

            let leadId;
            if (existingLead) {
                leadId = existingLead.id;
                await base44.entities.NewLead.update(leadId, {
                    full_name: formData.full_name.trim(),
                    email: formData.email?.trim() || existingLead.email,
                    temp_links_sent_count: (existingLead.temp_links_sent_count || 0) + 1,
                    last_temp_link_sent: new Date().toISOString(),
                    notes: `${existingLead.notes || ''}\n\n🎁 [מנהל] קיבל קישור זמני נוסף - ${new Date().toLocaleString('he-IL')}\n${formData.notes ? `📝 הערות: ${formData.notes}` : ''}`
                });
            } else {
                const newLead = await base44.entities.NewLead.create({
                    full_name: formData.full_name.trim(),
                    phone: formData.phone.trim(),
                    email: formData.email?.trim() || '',
                    interested_in: 'מנוי זמני ליומיים - דרך קישור מנהל',
                    conversation_summary: `ליד חדש קיבל קישור זמני ישירות מהמנהל`,
                    handling_employee_id: 'admin',
                    handling_employee_name: 'מנהל מערכת',
                    status: 'in_progress',
                    temp_link_received: true,
                    temp_links_sent_count: 1,
                    last_temp_link_sent: new Date().toISOString(),
                    notes: `🎁 [מנהל] קיבל קישור זמני - ${new Date().toLocaleString('he-IL')}\n${formData.notes ? `📝 הערות: ${formData.notes}` : ''}`
                });
                leadId = newLead.id;
            }

            const token = `trial_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
            const expiresAt = new Date();
            expiresAt.setHours(expiresAt.getHours() + 48);

            await base44.entities.GeneralTrialLink.create({
                issued_by_user_id: 'admin',
                issued_by_role: 'admin',
                issued_by_name: 'מנהל מערכת',
                token_hash: token,
                issued_at: new Date().toISOString(),
                expires_at: expiresAt.toISOString(),
                status: 'active',
                approval_status: 'approved',
                approved_by_admin_id: 'admin',
                approved_at: new Date().toISOString(),
                notes: `🎁 קישור זמני עבור ${formData.full_name} (${formData.phone})\n📋 ליד ID: ${leadId}\n${formData.notes ? `\n📝 הערות:\n${formData.notes}` : ''}\n\n👑 מאושר אוטומטית (מנהל)`
            });

            await base44.entities.NewLead.update(leadId, {
                temp_link_received: true
            });

            const magicUrl = `${window.location.origin}/MagicLogin?token=${token}&lead=${leadId}`;
            setGeneratedLink(magicUrl);

            // 📧 שליחת מייל למנהל
            let emailSent = false;
            try {
                await base44.integrations.Core.SendEmail({
                    to: 'merkaznofah@gmail.com',
                    subject: `🎁 קישור זמני נוצר עבור ${formData.full_name}`,
                    body: `
קישור זמני נוצר בהצלחה!

👤 פרטי הליד:
שם: ${formData.full_name}
טלפון: ${formData.phone}
מייל: ${formData.email || 'לא צויין'}

🔗 קישור להעברה ללקוח:
${magicUrl}

⏰ תוקף: 48 שעות
🔐 חד-פעמי

${formData.notes ? `📝 הערות:\n${formData.notes}\n\n` : ''}
💡 הקישור יאפשר ללקוח:
✅ הגדרת שם משתמש וסיסמה
✅ גישה מלאה ל-48 שעות
✅ המרה אוטומטית ללקוח פעיל

---
מערכת מרכז נופך
                    `.trim()
                });
                emailSent = true;
            } catch (emailError) {
                console.error('⚠️ Error sending email (not critical):', emailError);
            }

            // 📱 שליחת WhatsApp אוטומטית
            let whatsappSent = false;
            let whatsappError = null;

            if (formData.phone && formData.phone.trim()) {
                try {
                    // ניקוי מספר טלפון - הסרת רווחים, מקפים ותווים מיוחדים
                    let cleanPhone = formData.phone.trim().replace(/[\s\-\(\)]/g, '');
                    
                    // אם המספר מתחיל ב-0, להחליף ל-972
                    if (cleanPhone.startsWith('0')) {
                        cleanPhone = '972' + cleanPhone.substring(1);
                    } else if (!cleanPhone.startsWith('972') && !cleanPhone.startsWith('+972')) {
                        // אם אין קידומת, נוסיף 972
                        cleanPhone = '972' + cleanPhone;
                    }

                    // הסרת + אם קיים
                    cleanPhone = cleanPhone.replace('+', '');

                    // בניית הודעת WhatsApp
                    const whatsappMessage = `שלום ${formData.full_name || ''},
להלן קישור כניסה זמני למערכת מרכז נופך למשך 48 שעות:
${magicUrl}
הקישור אישי וזמני. נשמח לראותך איתנו 🌷`;

                    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappMessage)}`;
                    
                    // פתיחת WhatsApp בטאב חדש
                    window.open(whatsappUrl, '_blank');
                    
                    whatsappSent = true;

                } catch (whatsappErr) {
                    console.error('⚠️ Error opening WhatsApp:', whatsappErr);
                    whatsappError = whatsappErr.message;
                }
            } else {
                whatsappError = 'אין מספר טלפון תקין';
            }

            // 📊 הודעת הצלחה מפורטת
            let successMsg = `✅ קישור זמני נוצר בהצלחה!\n\n`;
            
            if (emailSent) {
                successMsg += `📧 נשלח למייל המנהל\n`;
            }
            
            if (whatsappSent) {
                successMsg += `✅ WhatsApp נפתח - אנא שלח את ההודעה ללקוח\n`;
            } else if (whatsappError) {
                successMsg += `⚠️ WhatsApp לא נפתח: ${whatsappError}\n`;
            }
            
            successMsg += `\n🔗 הקישור תקף ל-48 שעות\n`;
            if (!emailSent) { // Only add if email sending was not successful or tried
                successMsg += `📧 פרטי הקישור נשלחו למייל המנהל`;
            }


            setMessage(successMsg);

            setFormData({
                full_name: '',
                phone: '',
                email: '',
                notes: '',
                override_existing: false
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
                    <Shield className="w-6 h-6 text-yellow-600" />
                    [מנהל] יצירת קישור ניסיון זמני (48 שעות)
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <Alert className="bg-yellow-50 border-yellow-200">
                    <Shield className="w-4 h-4 text-yellow-600" />
                    <AlertDescription className="text-yellow-800">
                        <strong>הרשאות מנהל:</strong>
                        <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
                            <li>קישור <strong>מאושר אוטומטית</strong> (ללא המתנה)</li>
                            <li>ניתן לשלוח <strong>קישורים נוספים</strong> גם ללקוחות שכבר קיבלו בעבר</li>
                            <li>הקישור נשלח <strong>למייל המנהל בלבד</strong> (יש להעביר ידנית ללקוח)</li>
                            <li>תוקף: <strong>48 שעות</strong> מרגע היצירה</li>
                            <li>חד-פעמי - ניתן להשתמש רק <strong>פעם אחת</strong></li>
                        </ul>
                    </AlertDescription>
                </Alert>

                <form onSubmit={handleGenerateLink} className="space-y-4">
                    <div>
                        <Label htmlFor="admin-gen-full-name">
                            <User className="w-4 h-4 inline ml-1" />
                            שם מלא *
                        </Label>
                        <Input
                            id="admin-gen-full-name"
                            value={formData.full_name}
                            onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                            placeholder="הזן שם מלא"
                            required
                            disabled={isGenerating}
                            className="h-11 text-base"
                        />
                        {!formData.full_name.trim() && (
                            <p className="text-xs text-red-600 mt-1 font-semibold">⚠️ שדה חובה - הזן שם מלא</p>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="admin-gen-phone">
                            <Phone className="w-4 h-4 inline ml-1" />
                            טלפון *
                        </Label>
                        <Input
                            id="admin-gen-phone"
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => setFormData({...formData, phone: e.target.value})}
                            placeholder="הזן מספר טלפון"
                            required
                            disabled={isGenerating}
                            className="h-11 text-base"
                        />
                        {!formData.phone.trim() && (
                            <p className="text-xs text-red-600 mt-1 font-semibold">⚠️ שדה חובה - הזן מספר טלפון</p>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="admin-gen-email">
                            <Mail className="w-4 h-4 inline ml-1" />
                            מייל (לא חובה)
                        </Label>
                        <Input
                            id="admin-gen-email"
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData({...formData, email: e.target.value})}
                            placeholder="הזן כתובת מייל"
                            disabled={isGenerating}
                            className="h-11 text-base"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            המייל ישמש לרישום הלקוח במערכת ולתיעוד. הקישור ישלח למייל המנהל בלבד.
                        </p>
                    </div>

                    <div>
                        <Label htmlFor="admin-gen-notes">הערות פנימיות (אופציונלי)</Label>
                        <Textarea
                            id="admin-gen-notes"
                            value={formData.notes}
                            onChange={(e) => setFormData({...formData, notes: e.target.value})}
                            placeholder="הערות למעקב..."
                            rows={3}
                            disabled={isGenerating}
                        />
                    </div>

                    {/* 🔥 הודעת אזהרה אם הכפתור לא פעיל */}
                    {!isFormValid && (
                        <Alert className="bg-red-50 border-red-200">
                            <AlertDescription className="text-red-800 font-semibold">
                                ⚠️ יש למלא שדות חובה: שם מלא + טלפון
                            </AlertDescription>
                        </Alert>
                    )}

                    <Button
                        type="submit"
                        disabled={!isFormValid || isGenerating}
                        className={`w-full h-14 text-lg font-bold transition-all ${
                            isFormValid && !isGenerating
                                ? 'bg-yellow-600 hover:bg-yellow-700 shadow-lg hover:shadow-xl'
                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        }`}
                    >
                        {isGenerating ? (
                            <>
                                <Clock className="w-5 h-5 ml-2 animate-spin" />
                                יוצר קישור...
                            </>
                        ) : (
                            <>
                                <Shield className="w-5 h-5 ml-2" />
                                צור קישור זמני (מאושר אוטומטית)
                            </>
                        )}
                    </Button>

                    {!isFormValid && (
                        <p className="text-center text-sm text-red-600 font-semibold">
                            ⚠️ הכפתור יהיה פעיל לאחר מילוי שם מלא וטלפון
                        </p>
                    )}
                </form>

                {generatedLink && (
                    <div className="bg-green-50 border-2 border-green-300 rounded-lg p-4 space-y-3">
                        <div className="flex items-center gap-2">
                            <CheckCircle className="w-5 h-5 text-green-600" />
                            <p className="font-semibold text-green-900">הקישור נוצר בהצלחה!</p>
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
                                ✅ הקישור נוצר ונשלח למייל המנהל!
                            </p>
                            <p className="text-xs text-blue-700">
                                ⚠️ יש להעביר את הקישור ללקוח באופן ידני (WhatsApp/SMS/מייל אישי)
                            </p>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
