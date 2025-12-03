import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
    UserPlus, CheckCircle, AlertCircle, Loader2, ArrowRight, Users, Search, X
} from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function LeadToClientConverter({ setMessage, setErrorMessage, clearMessages }) {
    const [leads, setLeads] = useState([]);
    const [filteredLeads, setFilteredLeads] = useState([]);
    const [selectedLeads, setSelectedLeads] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isConverting, setIsConverting] = useState(false);
    const [showConfirmation, setShowConfirmation] = useState(false);

    const [conversionSettings, setConversionSettings] = useState({
        defaultSubscriptionType: 'ללא',
        defaultStatus: 'pending',
        generatePassword: true,
        notifyLeads: false
    });

    useEffect(() => {
        loadLeads();
    }, []);

    useEffect(() => {
        filterLeads();
    }, [leads, searchTerm]);

    const loadLeads = async () => {
        try {
            setIsLoading(true);
            const leadsList = await base44.entities.Lead.list('-created_date');
            const activeLeads = (leadsList || []).filter(l => l.status === 'active');
            setLeads(activeLeads);
        } catch (error) {
            console.error('Error loading leads:', error);
            setErrorMessage('שגיאה בטעינת לידים');
        } finally {
            setIsLoading(false);
        }
    };

    const filterLeads = () => {
        if (!searchTerm) {
            setFilteredLeads(leads);
            return;
        }

        const search = searchTerm.toLowerCase();
        const filtered = leads.filter(lead =>
            lead.full_name?.toLowerCase().includes(search) ||
            lead.phone?.includes(search) ||
            lead.email?.toLowerCase().includes(search)
        );
        setFilteredLeads(filtered);
    };

    const toggleLead = (leadId) => {
        setSelectedLeads(prev =>
            prev.includes(leadId)
                ? prev.filter(id => id !== leadId)
                : [...prev, leadId]
        );
    };

    const toggleAll = () => {
        if (selectedLeads.length === filteredLeads.length) {
            setSelectedLeads([]);
        } else {
            setSelectedLeads(filteredLeads.map(l => l.id));
        }
    };

    const generateRandomPassword = () => {
        const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let password = '';
        for (let i = 0; i < 8; i++) {
            password += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return password;
    };

    const handleConvert = async () => {
        if (selectedLeads.length === 0) {
            setErrorMessage('⚠️ יש לבחור לפחות ליד אחד להמרה');
            return;
        }

        setShowConfirmation(true);
    };

    const confirmConversion = async () => {
        try {
            clearMessages();
            setIsConverting(true);
            setShowConfirmation(false);

            const leadsToConvert = leads.filter(l => selectedLeads.includes(l.id));
            const results = {
                success: [],
                failed: [],
                skipped: []
            };

            // בדיקת לקוחות קיימים
            const existingClients = await base44.entities.Client.list();
            const existingEmails = existingClients.map(c => c.email?.toLowerCase());
            const existingUsernames = existingClients.map(c => c.username?.toLowerCase());

            for (const lead of leadsToConvert) {
                try {
                    // בדיקה אם כבר קיים
                    if (existingEmails.includes(lead.email?.toLowerCase())) {
                        results.skipped.push({
                            lead,
                            reason: 'מייל כבר קיים במערכת'
                        });
                        continue;
                    }

                    // יצירת username ייחודי
                    let baseUsername = lead.email?.split('@')[0] || lead.phone?.replace(/\D/g, '').slice(-8);
                    let username = baseUsername;
                    let counter = 1;

                    while (existingUsernames.includes(username?.toLowerCase())) {
                        username = `${baseUsername}${counter}`;
                        counter++;
                    }

                    // יצירת סיסמה
                    const password = conversionSettings.generatePassword 
                        ? generateRandomPassword()
                        : '123456';

                    // יצירת לקוח חדש
                    const newClient = {
                        username,
                        password,
                        full_name: lead.full_name,
                        email: lead.email,
                        phone: lead.phone,
                        company: '',
                        status: conversionSettings.defaultStatus,
                        subscription_type: conversionSettings.defaultSubscriptionType,
                        registration_date: new Date().toISOString(),
                        admin_notes: `הומר מליד ב-${new Date().toLocaleDateString('he-IL')}\nמקור: ${lead.source || 'לא צויין'}\nהערות ליד: ${lead.notes || 'אין'}`,
                        allowed_apps: [],
                        lifetime_courses: []
                    };

                    await base44.entities.Client.create(newClient);

                    // עדכון סטטוס הליד
                    await base44.entities.Lead.update(lead.id, {
                        status: 'converted'
                    });

                    results.success.push({
                        lead,
                        username,
                        password
                    });

                    existingUsernames.push(username.toLowerCase());

                } catch (error) {
                    console.error(`Error converting lead ${lead.full_name}:`, error);
                    results.failed.push({
                        lead,
                        error: error.message || 'שגיאה לא ידועה'
                    });
                }
            }

            // הצגת סיכום
            let summaryMessage = '✅ המרה הושלמה!\n\n';
            
            if (results.success.length > 0) {
                summaryMessage += `✅ הומרו בהצלחה: ${results.success.length} לידים\n`;
                if (conversionSettings.notifyLeads) {
                    summaryMessage += '\n📧 פרטי התחברות נשלחו למייל\n';
                } else {
                    summaryMessage += '\n📋 יש להעביר פרטי התחברות ללקוחות ידנית:\n\n';
                    results.success.forEach(({ lead, username, password }) => {
                        summaryMessage += `👤 ${lead.full_name}\n   📧 ${lead.email}\n   🔑 ${username} / ${password}\n\n`;
                    });
                }
            }

            if (results.skipped.length > 0) {
                summaryMessage += `\n⚠️ דולגו: ${results.skipped.length} לידים\n`;
                results.skipped.forEach(({ lead, reason }) => {
                    summaryMessage += `   • ${lead.full_name} - ${reason}\n`;
                });
            }

            if (results.failed.length > 0) {
                summaryMessage += `\n❌ נכשלו: ${results.failed.length} לידים\n`;
                results.failed.forEach(({ lead, error }) => {
                    summaryMessage += `   • ${lead.full_name} - ${error}\n`;
                });
            }

            setMessage(summaryMessage);
            setSelectedLeads([]);
            await loadLeads();

            // שליחת מיילים אם נדרש
            if (conversionSettings.notifyLeads && results.success.length > 0) {
                for (const { lead, username, password } of results.success) {
                    try {
                        await base44.integrations.Core.SendEmail({
                            to: lead.email,
                            subject: 'ברוכים הבאים למרכז נופך - פרטי התחברות',
                            body: `שלום ${lead.full_name},\n\nברוכים הבאים למרכז נופך!\n\nפרטי ההתחברות שלך:\n👤 שם משתמש: ${username}\n🔑 סיסמה: ${password}\n\n🌐 כתובת האתר: https://your-app-url.com\n\nבהצלחה!\nצוות מרכז נופך`
                        });
                    } catch (emailError) {
                        console.error(`Failed to send email to ${lead.email}:`, emailError);
                    }
                }
            }

        } catch (error) {
            console.error('Error in conversion process:', error);
            setErrorMessage(`שגיאה בתהליך ההמרה: ${error.message}`);
        } finally {
            setIsConverting(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <Card className="border-2 border-blue-200 bg-blue-50">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-blue-900">
                        <UserPlus className="w-6 h-6" />
                        המרת לידים ללקוחות קיימים
                    </CardTitle>
                    <p className="text-sm text-blue-700 mt-2">
                        המרת לידים ללקוחות מאפשרת לשלוח להם מיילים דרך המערכת! 🎯
                    </p>
                </CardHeader>
            </Card>

            {/* הגדרות המרה */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">הגדרות המרה</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="default-subscription">סוג מנוי ברירת מחדל</Label>
                            <Select
                                value={conversionSettings.defaultSubscriptionType}
                                onValueChange={(value) => setConversionSettings(prev => ({
                                    ...prev,
                                    defaultSubscriptionType: value
                                }))}
                            >
                                <SelectTrigger id="default-subscription">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ללא">ללא מנוי</SelectItem>
                                    <SelectItem value="חודשי">חודשי</SelectItem>
                                    <SelectItem value="שנתי">שנתי</SelectItem>
                                    <SelectItem value="lifetime">לכל החיים</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div>
                            <Label htmlFor="default-status">סטטוס ברירת מחדל</Label>
                            <Select
                                value={conversionSettings.defaultStatus}
                                onValueChange={(value) => setConversionSettings(prev => ({
                                    ...prev,
                                    defaultStatus: value
                                }))}
                            >
                                <SelectTrigger id="default-status">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="pending">ממתין לאישור</SelectItem>
                                    <SelectItem value="active">פעיל</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="generate-password"
                                checked={conversionSettings.generatePassword}
                                onCheckedChange={(checked) => setConversionSettings(prev => ({
                                    ...prev,
                                    generatePassword: checked
                                }))}
                            />
                            <Label htmlFor="generate-password" className="cursor-pointer">
                                צור סיסמאות אוטומטיות
                            </Label>
                        </div>

                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="notify-leads"
                                checked={conversionSettings.notifyLeads}
                                onCheckedChange={(checked) => setConversionSettings(prev => ({
                                    ...prev,
                                    notifyLeads: checked
                                }))}
                            />
                            <Label htmlFor="notify-leads" className="cursor-pointer">
                                שלח מייל עם פרטי התחברות
                            </Label>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* חיפוש ובחירה */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">בחירת לידים להמרה</CardTitle>
                        <Badge variant="outline" className="text-lg">
                            {leads.length} לידים פעילים
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex gap-2">
                        <div className="flex-1 relative">
                            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <Input
                                placeholder="חיפוש לפי שם, טלפון או מייל..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pr-10"
                            />
                        </div>
                        <Button
                            onClick={toggleAll}
                            variant="outline"
                            className="shrink-0"
                        >
                            {selectedLeads.length === filteredLeads.length ? 'בטל הכל' : 'בחר הכל'}
                        </Button>
                    </div>

                    <div className="space-y-2 max-h-96 overflow-y-auto">
                        {filteredLeads.map((lead) => (
                            <div
                                key={lead.id}
                                className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${
                                    selectedLeads.includes(lead.id)
                                        ? 'border-blue-500 bg-blue-50'
                                        : 'border-gray-200 hover:border-blue-300'
                                }`}
                                onClick={() => toggleLead(lead.id)}
                            >
                                <div className="flex items-start gap-3">
                                    <Checkbox
                                        checked={selectedLeads.includes(lead.id)}
                                        onCheckedChange={() => toggleLead(lead.id)}
                                        onClick={(e) => e.stopPropagation()}
                                    />
                                    <div className="flex-1">
                                        <div className="font-semibold text-gray-900">{lead.full_name}</div>
                                        <div className="text-sm text-gray-600 space-y-1 mt-1">
                                            <div>📧 {lead.email}</div>
                                            <div>📱 {lead.phone}</div>
                                            {lead.source && (
                                                <div className="text-xs">🔖 מקור: {lead.source}</div>
                                            )}
                                        </div>
                                    </div>
                                    {selectedLeads.includes(lead.id) && (
                                        <CheckCircle className="w-5 h-5 text-blue-600" />
                                    )}
                                </div>
                            </div>
                        ))}

                        {filteredLeads.length === 0 && (
                            <div className="text-center py-8 text-gray-500">
                                {searchTerm ? 'לא נמצאו לידים תואמים' : 'אין לידים פעילים'}
                            </div>
                        )}
                    </div>

                    {selectedLeads.length > 0 && (
                        <Alert className="bg-blue-50 border-blue-200">
                            <AlertCircle className="w-4 h-4 text-blue-600" />
                            <AlertDescription className="text-blue-900">
                                נבחרו <strong>{selectedLeads.length}</strong> לידים להמרה
                            </AlertDescription>
                        </Alert>
                    )}
                </CardContent>
            </Card>

            {/* כפתורי פעולה */}
            <div className="flex justify-end gap-3">
                <Button
                    onClick={() => setSelectedLeads([])}
                    variant="outline"
                    disabled={selectedLeads.length === 0}
                >
                    <X className="w-4 h-4 ml-2" />
                    בטל בחירה
                </Button>
                <Button
                    onClick={handleConvert}
                    disabled={selectedLeads.length === 0 || isConverting}
                    className="bg-blue-600 hover:bg-blue-700"
                >
                    {isConverting ? (
                        <>
                            <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                            ממיר...
                        </>
                    ) : (
                        <>
                            <ArrowRight className="w-4 h-4 ml-2" />
                            המר {selectedLeads.length} לידים ללקוחות
                        </>
                    )}
                </Button>
            </div>

            {/* חלון אישור */}
            {showConfirmation && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <Card className="max-w-md w-full">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <AlertCircle className="w-6 h-6 text-orange-600" />
                                אישור המרה
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Alert className="bg-orange-50 border-orange-200">
                                <AlertDescription className="text-orange-900">
                                    <div className="space-y-2">
                                        <div className="font-bold">האם אתה בטוח?</div>
                                        <div>פעולה זו תמיר <strong>{selectedLeads.length}</strong> לידים ללקוחות קיימים במערכת.</div>
                                        <div className="text-sm mt-2">
                                            • לקוחות ייווצרו עם סטטוס: <strong>{conversionSettings.defaultStatus === 'active' ? 'פעיל' : 'ממתין לאישור'}</strong>
                                        </div>
                                        <div className="text-sm">
                                            • סוג מנוי: <strong>{conversionSettings.defaultSubscriptionType}</strong>
                                        </div>
                                        {conversionSettings.notifyLeads && (
                                            <div className="text-sm">
                                                • ✅ יישלח מייל עם פרטי התחברות
                                            </div>
                                        )}
                                    </div>
                                </AlertDescription>
                            </Alert>

                            <div className="flex gap-3 justify-end">
                                <Button
                                    onClick={() => setShowConfirmation(false)}
                                    variant="outline"
                                >
                                    ביטול
                                </Button>
                                <Button
                                    onClick={confirmConversion}
                                    className="bg-blue-600 hover:bg-blue-700"
                                >
                                    <CheckCircle className="w-4 h-4 ml-2" />
                                    אשר המרה
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}