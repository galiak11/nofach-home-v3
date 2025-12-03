import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
    Megaphone, Plus, Edit2, Trash2, Save, X, Image as ImageIcon,
    CheckCircle, AlertCircle, Loader2, Eye, EyeOff, Calendar,
    ArrowRight, Upload, Link2, Video, Copy
} from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function BannerManager({ setMessage, setErrorMessage, clearMessages }) {
    const [banners, setBanners] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [editingBanner, setEditingBanner] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [uploadingImage, setUploadingImage] = useState(false);
    
    // הודעה מקומית שבטוח תעבוד
    const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });

    const [formData, setFormData] = useState({
        title: '',
        subtitle: '',
        content: '',
        banner_type: 'announcement',
        image_url: '',
        image_url_2: '',
        image_url_3: '',
        video_url: '',
        background_color: '#ffffff',
        text_color: '#000000',
        button_text: '',
        button_url: '',
        is_active: true,
        order_index: 0,
        start_date: '',
        end_date: ''
    });

    useEffect(() => {
        loadBanners();
    }, []);

    // הסתרת הודעה אוטומטית
    useEffect(() => {
        if (notification.show) {
            const timer = setTimeout(() => {
                setNotification({ show: false, message: '', type: 'success' });
            }, 4000);
            return () => clearTimeout(timer);
        }
    }, [notification.show]);

    const showNotification = (message, type = 'success') => {
        console.log('🔔 Showing notification:', message, type);
        setNotification({ show: true, message, type });
        
        // גם מעביר להורה אם קיים
        if (type === 'success' && setMessage) {
            setMessage(message);
        } else if (type === 'error' && setErrorMessage) {
            setErrorMessage(message);
        }
    };

    const loadBanners = async () => {
        try {
            setIsLoading(true);
            const bannersList = await base44.entities.Banner.list('-order_index');
            setBanners(bannersList || []);
        } catch (error) {
            console.error('Error loading banners:', error);
            showNotification('❌ שגיאה בטעינת באנרים', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleImageUpload = async (e, imageField) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            setUploadingImage(true);
            const { file_url } = await base44.integrations.Core.UploadFile({ file });
            setFormData({ ...formData, [imageField]: file_url });
            showNotification('✅ תמונה הועלתה בהצלחה!', 'success');
        } catch (error) {
            console.error('Error uploading image:', error);
            showNotification('❌ שגיאה בהעלאת תמונה', 'error');
        } finally {
            setUploadingImage(false);
        }
    };

    const handleImagePaste = async (e, imageField) => {
        const items = e.clipboardData?.items;
        if (!items) return;

        for (const item of items) {
            if (item.type.indexOf('image') !== -1) {
                e.preventDefault();
                const file = item.getAsFile();
                if (!file) continue;

                try {
                    setUploadingImage(true);
                    const { file_url } = await base44.integrations.Core.UploadFile({ file });
                    setFormData({ ...formData, [imageField]: file_url });
                    showNotification('✅ תמונה הודבקה בהצלחה!', 'success');
                } catch (error) {
                    console.error('Error uploading pasted image:', error);
                    showNotification('❌ שגיאה בהדבקת תמונה', 'error');
                } finally {
                    setUploadingImage(false);
                }
                break;
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setIsLoading(true);

            if (editingBanner) {
                await base44.entities.Banner.update(editingBanner.id, formData);
                showNotification('✅ באנר עודכן בהצלחה!', 'success');
            } else {
                await base44.entities.Banner.create(formData);
                showNotification('✅ באנר נוצר בהצלחה!', 'success');
            }

            resetForm();
            await loadBanners();
        } catch (error) {
            console.error('Error saving banner:', error);
            showNotification('❌ שגיאה בשמירת באנר', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (bannerId) => {
        if (!confirm('האם אתה בטוח שברצונך למחוק באנר זה?')) return;

        try {
            setIsLoading(true);
            await base44.entities.Banner.delete(bannerId);
            showNotification('✅ באנר נמחק בהצלחה!', 'success');
            await loadBanners();
        } catch (error) {
            console.error('Error deleting banner:', error);
            showNotification('❌ שגיאה במחיקת באנר', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleEdit = (banner) => {
        setEditingBanner(banner);
        setFormData({
            title: banner.title || '',
            subtitle: banner.subtitle || '',
            content: banner.content || '',
            banner_type: banner.banner_type || 'announcement',
            image_url: banner.image_url || '',
            image_url_2: banner.image_url_2 || '',
            image_url_3: banner.image_url_3 || '',
            video_url: banner.video_url || '',
            background_color: banner.background_color || '#ffffff',
            text_color: banner.text_color || '#000000',
            button_text: banner.button_text || '',
            button_url: banner.button_url || '',
            is_active: banner.is_active !== false,
            order_index: banner.order_index || 0,
            start_date: banner.start_date || '',
            end_date: banner.end_date || ''
        });
        setShowForm(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const toggleActive = async (banner) => {
        try {
            await base44.entities.Banner.update(banner.id, { is_active: !banner.is_active });
            showNotification(`✅ באנר ${!banner.is_active ? 'הופעל' : 'הושבת'} בהצלחה!`, 'success');
            await loadBanners();
        } catch (error) {
            console.error('Error toggling banner:', error);
            showNotification('❌ שגיאה בשינוי סטטוס באנר', 'error');
        }
    };

    const resetForm = () => {
        setFormData({
            title: '',
            subtitle: '',
            content: '',
            banner_type: 'announcement',
            image_url: '',
            image_url_2: '',
            image_url_3: '',
            video_url: '',
            background_color: '#ffffff',
            text_color: '#000000',
            button_text: '',
            button_url: '',
            is_active: true,
            order_index: 0,
            start_date: '',
            end_date: ''
        });
        setEditingBanner(null);
        setShowForm(false);
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        showNotification('✅ הועתק ללוח!', 'success');
    };

    return (
        <div className="space-y-6">
            {/* 🔥 הודעה קופצת - פשוטה וישירה */}
            {notification.show && (
                <div 
                    className="fixed top-4 right-4 left-4 md:right-8 md:left-auto md:w-96 z-[9999] animate-in slide-in-from-top duration-300"
                    style={{ animation: 'slideDown 0.3s ease-out' }}
                >
                    <div className={`rounded-lg shadow-2xl p-4 flex items-start gap-3 ${
                        notification.type === 'success' 
                            ? 'bg-green-500 text-white' 
                            : 'bg-red-500 text-white'
                    }`}>
                        {notification.type === 'success' ? (
                            <CheckCircle className="w-6 h-6 flex-shrink-0" />
                        ) : (
                            <AlertCircle className="w-6 h-6 flex-shrink-0" />
                        )}
                        <div className="flex-1 font-bold text-lg">
                            {notification.message}
                        </div>
                        <button
                            onClick={() => setNotification({ show: false, message: '', type: 'success' })}
                            className="flex-shrink-0 hover:opacity-70 transition-opacity"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            )}

            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <Megaphone className="w-6 h-6 text-purple-600" />
                            ניהול הודעות והכרזות
                        </CardTitle>
                        <div className="flex gap-2">
                            {showForm && (
                                <Button
                                    onClick={resetForm}
                                    variant="outline"
                                    size="sm"
                                >
                                    <ArrowRight className="w-4 h-4 mr-2" />
                                    חזרה לרשימה
                                </Button>
                            )}
                            <Button
                                onClick={() => setShowForm(!showForm)}
                                size="sm"
                                className="bg-purple-600 hover:bg-purple-700"
                            >
                                <Plus className="w-4 h-4 mr-2" />
                                הודעה חדשה
                            </Button>
                        </div>
                    </div>
                </CardHeader>

                <CardContent>
                    {showForm ? (
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="title">כותרת *</Label>
                                    <Input
                                        id="title"
                                        value={formData.title}
                                        onChange={(e) => setFormData({...formData, title: e.target.value})}
                                        placeholder="הכנס כותרת ליחידה"
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="banner_type">סוג הודעה</Label>
                                    <Select
                                        value={formData.banner_type}
                                        onValueChange={(value) => setFormData({...formData, banner_type: value})}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="announcement">הכרזה כללית</SelectItem>
                                            <SelectItem value="client_message">הודעת לקוח</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2 md:col-span-2">
                                    <Label htmlFor="subtitle">כותרת משנה</Label>
                                    <Input
                                        id="subtitle"
                                        value={formData.subtitle}
                                        onChange={(e) => setFormData({...formData, subtitle: e.target.value})}
                                        placeholder="כותרת משנית (אופציונלי)"
                                    />
                                </div>

                                <div className="space-y-2 md:col-span-2">
                                    <Label htmlFor="content">תוכן ההודעה *</Label>
                                    <Textarea
                                        id="content"
                                        value={formData.content}
                                        onChange={(e) => setFormData({...formData, content: e.target.value})}
                                        placeholder="תוכן ההודעה המלא"
                                        rows={4}
                                        required
                                    />
                                </div>

                                {/* תמונה 1 */}
                                <div className="space-y-2 md:col-span-2">
                                    <Label>תמונה 1 (אופציונלי)</Label>
                                    <div className="space-y-2">
                                        <div className="flex gap-2">
                                            <Input
                                                value={formData.image_url}
                                                onChange={(e) => setFormData({...formData, image_url: e.target.value})}
                                                placeholder="https://... או הדבק תמונה"
                                                onPaste={(e) => handleImagePaste(e, 'image_url')}
                                            />
                                            <label className="cursor-pointer">
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    className="hidden"
                                                    onChange={(e) => handleImageUpload(e, 'image_url')}
                                                />
                                                <Button type="button" variant="outline" size="icon" asChild>
                                                    <span>
                                                        {uploadingImage ? (
                                                            <Loader2 className="w-4 h-4 animate-spin" />
                                                        ) : (
                                                            <Upload className="w-4 h-4" />
                                                        )}
                                                    </span>
                                                </Button>
                                            </label>
                                        </div>
                                        {formData.image_url && (
                                            <img src={formData.image_url} alt="Preview" className="w-32 h-32 object-cover rounded" />
                                        )}
                                    </div>
                                </div>

                                {/* תמונה 2 */}
                                <div className="space-y-2 md:col-span-2">
                                    <Label>תמונה 2 (אופציונלי)</Label>
                                    <div className="space-y-2">
                                        <div className="flex gap-2">
                                            <Input
                                                value={formData.image_url_2}
                                                onChange={(e) => setFormData({...formData, image_url_2: e.target.value})}
                                                placeholder="https://... או הדבק תמונה"
                                                onPaste={(e) => handleImagePaste(e, 'image_url_2')}
                                            />
                                            <label className="cursor-pointer">
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    className="hidden"
                                                    onChange={(e) => handleImageUpload(e, 'image_url_2')}
                                                />
                                                <Button type="button" variant="outline" size="icon" asChild>
                                                    <span>
                                                        <Upload className="w-4 h-4" />
                                                    </span>
                                                </Button>
                                            </label>
                                        </div>
                                        {formData.image_url_2 && (
                                            <img src={formData.image_url_2} alt="Preview 2" className="w-32 h-32 object-cover rounded" />
                                        )}
                                    </div>
                                </div>

                                {/* תמונה 3 */}
                                <div className="space-y-2 md:col-span-2">
                                    <Label>תמונה 3 (אופציונלי)</Label>
                                    <div className="space-y-2">
                                        <div className="flex gap-2">
                                            <Input
                                                value={formData.image_url_3}
                                                onChange={(e) => setFormData({...formData, image_url_3: e.target.value})}
                                                placeholder="https://... או הדבק תמונה"
                                                onPaste={(e) => handleImagePaste(e, 'image_url_3')}
                                            />
                                            <label className="cursor-pointer">
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    className="hidden"
                                                    onChange={(e) => handleImageUpload(e, 'image_url_3')}
                                                />
                                                <Button type="button" variant="outline" size="icon" asChild>
                                                    <span>
                                                        <Upload className="w-4 h-4" />
                                                    </span>
                                                </Button>
                                            </label>
                                        </div>
                                        {formData.image_url_3 && (
                                            <img src={formData.image_url_3} alt="Preview 3" className="w-32 h-32 object-cover rounded" />
                                        )}
                                    </div>
                                </div>

                                {/* וידאו */}
                                <div className="space-y-2 md:col-span-2">
                                    <Label htmlFor="video_url">קישור לוידאו (YouTube/Vimeo)</Label>
                                    <div className="flex gap-2">
                                        <Input
                                            id="video_url"
                                            value={formData.video_url}
                                            onChange={(e) => setFormData({...formData, video_url: e.target.value})}
                                            placeholder="https://youtube.com/... או https://vimeo.com/..."
                                        />
                                        <Button type="button" variant="outline" size="icon">
                                            <Video className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>

                                {/* כפתור */}
                                <div className="space-y-2">
                                    <Label htmlFor="button_text">טקסט כפתור</Label>
                                    <Input
                                        id="button_text"
                                        value={formData.button_text}
                                        onChange={(e) => setFormData({...formData, button_text: e.target.value})}
                                        placeholder="לחץ כאן"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="button_url">קישור כפתור</Label>
                                    <Input
                                        id="button_url"
                                        value={formData.button_url}
                                        onChange={(e) => setFormData({...formData, button_url: e.target.value})}
                                        placeholder="https://..."
                                    />
                                </div>

                                {/* תאריכים */}
                                <div className="space-y-2">
                                    <Label htmlFor="start_date">תאריך התחלה</Label>
                                    <Input
                                        id="start_date"
                                        type="date"
                                        value={formData.start_date}
                                        onChange={(e) => setFormData({...formData, start_date: e.target.value})}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="end_date">תאריך סיום</Label>
                                    <Input
                                        id="end_date"
                                        type="date"
                                        value={formData.end_date}
                                        onChange={(e) => setFormData({...formData, end_date: e.target.value})}
                                    />
                                </div>

                                {/* סדר + צבעים */}
                                <div className="space-y-2">
                                    <Label htmlFor="order_index">סדר הצגה</Label>
                                    <Input
                                        id="order_index"
                                        type="number"
                                        value={formData.order_index}
                                        onChange={(e) => setFormData({...formData, order_index: parseInt(e.target.value) || 0})}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="background_color">צבע רקע</Label>
                                    <Input
                                        id="background_color"
                                        type="color"
                                        value={formData.background_color}
                                        onChange={(e) => setFormData({...formData, background_color: e.target.value})}
                                    />
                                </div>
                            </div>

                            <div className="flex gap-3 justify-end pt-4 border-t">
                                <Button type="button" onClick={resetForm} variant="outline">
                                    <X className="w-4 h-4 mr-2" />
                                    ביטול
                                </Button>
                                <Button type="submit" disabled={isLoading} className="bg-purple-600 hover:bg-purple-700">
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            שומר...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="w-4 h-4 mr-2" />
                                            {editingBanner ? 'עדכן באנר' : 'צור באנר'}
                                        </>
                                    )}
                                </Button>
                            </div>
                        </form>
                    ) : (
                        <div className="space-y-4">
                            {isLoading ? (
                                <div className="text-center py-8">
                                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-purple-600" />
                                </div>
                            ) : banners.length === 0 ? (
                                <div className="text-center py-8 text-gray-500">
                                    אין באנרים קיימים. לחץ על "הודעה חדשה" כדי להתחיל
                                </div>
                            ) : (
                                banners.map((banner) => (
                                    <Card key={banner.id} className="p-4">
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <h3 className="font-bold text-lg">{banner.title}</h3>
                                                    <Badge className={banner.is_active ? 'bg-green-500' : 'bg-gray-400'}>
                                                        {banner.is_active ? 'פעיל' : 'מושבת'}
                                                    </Badge>
                                                    <Badge variant="outline">{banner.banner_type === 'announcement' ? 'הכרזה' : 'הודעת לקוח'}</Badge>
                                                </div>
                                                {banner.subtitle && (
                                                    <p className="text-sm text-gray-600 mb-1">{banner.subtitle}</p>
                                                )}
                                                <p className="text-sm text-gray-700">{banner.content}</p>
                                            </div>
                                            <div className="flex gap-2">
                                                <Button
                                                    onClick={() => toggleActive(banner)}
                                                    variant="ghost"
                                                    size="icon"
                                                >
                                                    {banner.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                </Button>
                                                <Button
                                                    onClick={() => handleEdit(banner)}
                                                    variant="ghost"
                                                    size="icon"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    onClick={() => handleDelete(banner.id)}
                                                    variant="ghost"
                                                    size="icon"
                                                    className="text-red-600 hover:text-red-700"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    </Card>
                                ))
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>

            <style jsx>{`
                @keyframes slideDown {
                    from {
                        opacity: 0;
                        transform: translateY(-100%);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
            `}</style>
        </div>
    );
}