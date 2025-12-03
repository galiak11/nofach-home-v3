import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { 
    Mail, Send, Users, Image, Video, Link as LinkIcon, Upload,
    CheckCircle, AlertCircle, Loader2, X, Eye, Trash2, Plus
} from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function EmailCampaignManager({ setMessage, setErrorMessage, clearMessages }) {
    const [campaigns, setCampaigns] = useState([]);
    const [leads, setLeads] = useState([]);
    const [clients, setClients] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedRecipients, setSelectedRecipients] = useState([]);
    const fileInputRef = useRef(null);
    const imageInputRef = useRef(null);

    const [formData, setFormData] = useState({
        campaign_name: '',
        subject: '',
        content: '',
        target_audience: 'leads',
        images: [],
        videos: [],
        links: []
    });

    const [mediaItems, setMediaItems] = useState([]);
    const [uploadingMedia, setUploadingMedia] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setIsLoading(true);
            const [campaignsList, leadsList, clientsList] = await Promise.all([
                base44.entities.EmailCampaign.list('-created_date'),
                base44.entities.Lead.list(),
                base44.entities.Client.list()
            ]);

            setCampaigns(campaignsList || []);
            setLeads(leadsList || []);
            setClients(clientsList || []);
        } catch (error) {
            console.error('Error loading data:', error);
            if (setErrorMessage) setErrorMessage('שגיאה בטעינת נתונים');
        } finally {
            setIsLoading(false);
        }
    };

    // 🔥 העלאת תמונה
    const handleImageUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            setUploadingMedia(true);
            const { file_url } = await base44.integrations.Core.UploadFile({ file });
            
            setMediaItems([...mediaItems, {
                type: 'image',
                url: file_url,
                name: file.name
            }]);

            if (setMessage) setMessage('✅ תמונה הועלתה בהצלחה');
        } catch (error) {
            console.error('Error uploading image:', error);
            if (setErrorMessage) setErrorMessage('שגיאה בהעלאת תמונה');
        } finally {
            setUploadingMedia(false);
            if (imageInputRef.current) imageInputRef.current.value = '';
        }
    };

    // 🔥 הדבקת תמונה מה-Clipboard
    const handlePaste = async (e) => {
        const items = e.clipboardData?.items;
        if (!items) return;

        for (let item of items) {
            if (item.type.indexOf('image') !== -1) {
                e.preventDefault();
                const file = item.getAsFile();
                if (file) {
                    try {
                        setUploadingMedia(true);
                        const { file_url } = await base44.integrations.Core.UploadFile({ file });
                        
                        setMediaItems([...mediaItems, {
                            type: 'image',
                            url: file_url,
                            name: 'pasted-image.png'
                        }]);

                        if (setMessage) setMessage('✅ תמונה הודבקה בהצלחה');
                    } catch (error) {
                        console.error('Error uploading pasted image:', error);
                        if (setErrorMessage) setErrorMessage('שגיאה בהדבקת תמונה');
                    } finally {
                        setUploadingMedia(false);
                    }
                }
            }
        }
    };

    // 🔥 הוספת קישור וידאו
    const [videoLinkInput, setVideoLinkInput] = useState('');
    const addVideoLink = () => {
        if (!videoLinkInput.trim()) {
            if (setErrorMessage) setErrorMessage('נא להזין קישור וידאו');
            return;
        }

        setMediaItems([...mediaItems, {
            type: 'video',
            url: videoLinkInput,
            name: 'וידאו'
        }]);

        setVideoLinkInput('');
        if (setMessage) setMessage('✅ קישור וידאו נוסף');
    };

    // 🔥 הסרת פריט מדיה
    const removeMediaItem = (index) => {
        setMediaItems(mediaItems.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (selectedRecipients.length === 0) {
            if (setErrorMessage) setErrorMessage('יש לבחור לפחות נמען אחד');
            return;
        }

        try {
            if (clearMessages) clearMessages();
            setIsLoading(true);

            // שמירת הקמפיין
            const campaignData = {
                ...formData,
                recipient_list: JSON.stringify(selectedRecipients),
                media_items: JSON.stringify(mediaItems),
                status: 'draft'
            };

            await base44.entities.EmailCampaign.create(campaignData);
            
            if (setMessage) setMessage('✅ קמפיין נשמר כטיוטה');
            resetForm();
            await loadData();
        } catch (error) {
            console.error('Error saving campaign:', error);
            if (setErrorMessage) setErrorMessage('שגיאה בשמירת קמפיין');
        } finally {
            setIsLoading(false);
        }
    };

    const sendCampaign = async (campaign) => {
        if (!confirm(`האם לשלוח את הקמפיין "${campaign.campaign_name}" ל-${selectedRecipients.length} נמענים?`)) {
            return;
        }

        try {
            if (clearMessages) clearMessages();
            setIsLoading(true);

            const recipients = JSON.parse(campaign.recipient_list || '[]');
            let sentCount = 0;

            // הכנת תוכן המייל עם מדיה
            const mediaContent = campaign.media_items ? JSON.parse(campaign.media_items) : [];
            let emailBody = campaign.content + '\n\n';

            mediaContent.forEach(item => {
                if (item.type === 'image') {
                    emailBody += `\n🖼️ תמונה: ${item.url}\n`;
                } else if (item.type === 'video') {
                    emailBody += `\n🎥 וידאו: ${item.url}\n`;
                }
            });

            for (const recipient of recipients) {
                try {
                    await base44.integrations.Core.SendEmail({
                        to: recipient.email,
                        subject: campaign.subject,
                        body: `שלום ${recipient.name},\n\n${emailBody}\n\nבברכה,\nמרכז נופך`
                    });
                    sentCount++;
                    await new Promise(resolve => setTimeout(resolve, 300));
                } catch (error) {
                    console.error(`Error sending to ${recipient.email}:`, error);
                }
            }

            await base44.entities.EmailCampaign.update(campaign.id, {
                status: 'sent',
                sent_count: sentCount,
                sent_date: new Date().toISOString()
            });

            if (setMessage) setMessage(`✅ הקמפיין נשלח בהצלחה ל-${sentCount} נמענים`);
            await loadData();
        } catch (error) {
            console.error('Error sending campaign:', error);
            if (setErrorMessage) setErrorMessage('שגיאה בשליחת קמפיין');
        } finally {
            setIsLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({
            campaign_name: '',
            subject: '',
            content: '',
            target_audience: 'leads',
            images: [],
            videos: [],
            links: []
        });
        setSelectedRecipients([]);
        setMediaItems([]);
        setShowForm(false);
    };

    const getRecipientsList = () => {
        if (formData.target_audience === 'leads') {
            return leads.filter(l => l.status === 'active').map(l => ({
                id: l.id,
                name: l.full_name,
                email: l.email
            }));
        } else if (formData.target_audience === 'existing_clients') {
            return clients.filter(c => c.status === 'active').map(c => ({
                id: c.id,
                name: c.full_name,
                email: c.email
            }));
        } else {
            return [
                ...leads.filter(l => l.status === 'active').map(l => ({ id: l.id, name: l.full_name, email: l.email, type: 'lead' })),
                ...clients.filter(c => c.status === 'active').map(c => ({ id: c.id, name: c.full_name, email: c.email, type: 'client' }))
            ];
        }
    };

    const toggleRecipient = (recipient) => {
        const exists = selectedRecipients.find(r => r.email === recipient.email);
        if (exists) {
            setSelectedRecipients(selectedRecipients.filter(r => r.email !== recipient.email));
        } else {
            setSelectedRecipients([...selectedRecipients, recipient]);
        }
    };

    const selectAllRecipients = () => {
        setSelectedRecipients(getRecipientsList());
    };

    const deselectAllRecipients = () => {
        setSelectedRecipients([]);
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>📧 ניהול קמפיינים במייל</CardTitle>
                        <Button onClick={() => setShowForm(!showForm)} className="bg-blue-600 hover:bg-blue-700">
                            <Plus className="w-4 h-4 mr-2" />
                            קמפיין חדש
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {showForm && (
                        <Card className="mb-6 border-2 border-blue-200">
                            <CardHeader className="bg-blue-50">
                                <CardTitle>יצירת קמפיין חדש</CardTitle>
                            </CardHeader>
                            <CardContent className="pt-6" onPaste={handlePaste}>
                                <form onSubmit={handleSubmit} className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <Label>שם הקמפיין *</Label>
                                            <Input
                                                value={formData.campaign_name}
                                                onChange={(e) => setFormData({...formData, campaign_name: e.target.value})}
                                                required
                                                placeholder="למשל: מבצע חורף 2025"
                                            />
                                        </div>
                                        <div>
                                            <Label>נושא המייל *</Label>
                                            <Input
                                                value={formData.subject}
                                                onChange={(e) => setFormData({...formData, subject: e.target.value})}
                                                required
                                                placeholder="נושא המייל שיופיע לנמענים"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <Label>קהל יעד *</Label>
                                        <Select value={formData.target_audience} onValueChange={(value) => setFormData({...formData, target_audience: value})}>
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="leads">לידים בלבד</SelectItem>
                                                <SelectItem value="existing_clients">לקוחות קיימים בלבד</SelectItem>
                                                <SelectItem value="both">לידים + לקוחות</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div>
                                        <Label>תוכן המייל *</Label>
                                        <Textarea
                                            value={formData.content}
                                            onChange={(e) => setFormData({...formData, content: e.target.value})}
                                            required
                                            rows={10}
                                            placeholder="כתוב כאן את תוכן המייל..."
                                        />
                                        <p className="text-xs text-gray-500 mt-1">💡 טיפ: אפשר להדביק תמונות ישירות מה-Clipboard!</p>
                                    </div>

                                    {/* 🔥 הוספת מדיה */}
                                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 space-y-4">
                                        <Label className="text-lg font-semibold">הוסף תמונות ווידאו</Label>
                                        
                                        <div className="flex gap-3 flex-wrap">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => imageInputRef.current?.click()}
                                                disabled={uploadingMedia}
                                            >
                                                <Image className="w-4 h-4 mr-2" />
                                                העלה תמונה
                                            </Button>
                                            
                                            <div className="flex gap-2 flex-1">
                                                <Input
                                                    placeholder="הדבק קישור לוידאו (YouTube, Vimeo...)"
                                                    value={videoLinkInput}
                                                    onChange={(e) => setVideoLinkInput(e.target.value)}
                                                />
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    onClick={addVideoLink}
                                                >
                                                    <Video className="w-4 h-4 mr-2" />
                                                    הוסף
                                                </Button>
                                            </div>
                                        </div>

                                        <input
                                            ref={imageInputRef}
                                            type="file"
                                            accept="image/*"
                                            onChange={handleImageUpload}
                                            className="hidden"
                                        />

                                        {/* תצוגת פריטי מדיה */}
                                        {mediaItems.length > 0 && (
                                            <div className="space-y-2">
                                                <Label>פריטים שנוספו:</Label>
                                                <div className="space-y-2">
                                                    {mediaItems.map((item, index) => (
                                                        <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded">
                                                            <div className="flex items-center gap-3">
                                                                {item.type === 'image' ? (
                                                                    <Image className="w-5 h-5 text-blue-600" />
                                                                ) : (
                                                                    <Video className="w-5 h-5 text-purple-600" />
                                                                )}
                                                                <div>
                                                                    <p className="font-medium">{item.name}</p>
                                                                    <p className="text-xs text-gray-500 truncate max-w-xs">{item.url}</p>
                                                                </div>
                                                            </div>
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() => removeMediaItem(index)}
                                                            >
                                                                <Trash2 className="w-4 h-4 text-red-600" />
                                                            </Button>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* בחירת נמענים */}
                                    <div className="border rounded-lg p-4">
                                        <div className="flex items-center justify-between mb-4">
                                            <Label>בחר נמענים ({selectedRecipients.length} נבחרו)</Label>
                                            <div className="flex gap-2">
                                                <Button type="button" variant="outline" size="sm" onClick={selectAllRecipients}>
                                                    בחר הכל
                                                </Button>
                                                <Button type="button" variant="outline" size="sm" onClick={deselectAllRecipients}>
                                                    בטל הכל
                                                </Button>
                                            </div>
                                        </div>
                                        
                                        <div className="max-h-64 overflow-y-auto space-y-2">
                                            {getRecipientsList().map((recipient) => (
                                                <div key={recipient.email} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded">
                                                    <Checkbox
                                                        checked={selectedRecipients.some(r => r.email === recipient.email)}
                                                        onCheckedChange={() => toggleRecipient(recipient)}
                                                    />
                                                    <div className="flex-1">
                                                        <p className="font-medium">{recipient.name}</p>
                                                        <p className="text-sm text-gray-500">{recipient.email}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="flex gap-3 justify-end">
                                        <Button type="button" variant="outline" onClick={resetForm}>
                                            <X className="w-4 h-4 mr-2" />
                                            ביטול
                                        </Button>
                                        <Button type="submit" disabled={isLoading} className="bg-blue-600 hover:bg-blue-700">
                                            {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Mail className="w-4 h-4 mr-2" />}
                                            שמור כטיוטה
                                        </Button>
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    )}

                    {/* רשימת קמפיינים */}
                    <div className="space-y-4">
                        {campaigns.length === 0 ? (
                            <Alert>
                                <AlertCircle className="w-4 h-4" />
                                <AlertDescription>אין קמפיינים</AlertDescription>
                            </Alert>
                        ) : (
                            campaigns.map(campaign => (
                                <Card key={campaign.id}>
                                    <CardContent className="p-4">
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1">
                                                <h3 className="font-bold text-lg mb-1">{campaign.campaign_name}</h3>
                                                <p className="text-gray-600 mb-2">{campaign.subject}</p>
                                                <div className="flex gap-2 flex-wrap">
                                                    <Badge className={campaign.status === 'sent' ? 'bg-green-500' : 'bg-gray-500'}>
                                                        {campaign.status === 'sent' ? 'נשלח' : 'טיוטה'}
                                                    </Badge>
                                                    {campaign.sent_count && (
                                                        <Badge variant="outline">נשלח ל-{campaign.sent_count} נמענים</Badge>
                                                    )}
                                                </div>
                                            </div>
                                            {campaign.status === 'draft' && (
                                                <Button
                                                    onClick={() => sendCampaign(campaign)}
                                                    disabled={isLoading}
                                                    className="bg-green-600 hover:bg-green-700"
                                                >
                                                    <Send className="w-4 h-4 mr-2" />
                                                    שלח עכשיו
                                                </Button>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            ))
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}