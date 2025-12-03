
import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
    Grid3X3, Edit, Search, Send, Plus, Trash2, AlertTriangle
} from 'lucide-react';

export default function EmployeeAppManager({ employee, onMessage, onError, onClearMessages, onRequestSubmitted }) {
    const [apps, setApps] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    
    // Form states
    const [showAppDialog, setShowAppDialog] = useState(false);
    const [editingApp, setEditingApp] = useState(null);
    const [appFormData, setAppFormData] = useState({
        name: '',
        description: '',
        icon: 'Settings',
        category: 'other',
        url: '',
        color: '#6366f1',
        is_active: true,
        order: 0,
        spiritual_guidance: '',
        technical_instructions: '',
        app_commands: ''
    });

    const categoryOptions = [
        { value: 'guidance', label: 'הכוונה' },
        { value: 'manifestation', label: 'מימוש' },
        { value: 'channeling', label: 'תקשור' },
        { value: 'healing', label: 'ריפוי וטיהור' },
        { value: 'divination', label: 'חיזוי וגילוי' },
        { value: 'kabbalah', label: 'קבלה וחכמה' },
        { value: 'numerology', label: 'נומרולוגיה' },
        { value: 'astrology', label: 'אסטרולוגיה' },
        { value: 'other', label: 'אחר' }
    ];

    const iconOptions = [
        'Settings', 'BookOpenCheck', 'Star', 'Orbit', 'ShieldCheck', 
        'Map', 'BookHeart', 'Gem', 'LayoutGrid', 'HeartHandshake',
        'Hourglass', 'Calculator', 'Sparkles', 'FileSignature', 
        'Library', 'Feather'
    ];

    const loadApps = useCallback(async () => {
        setLoading(true);
        try {
            const appsList = await base44.entities.AppInfo.list();
            const sortedApps = (appsList || []).sort((a, b) => (a.order || 0) - (b.order || 0));
            setApps(sortedApps);
        } catch (error) {
            console.error('שגיאה בטעינת אפליקציות:', error);
            onError('שגיאה בטעינת אפליקציות');
        } finally {
            setLoading(false);
        }
    }, [onError]);

    useEffect(() => {
        loadApps();
    }, [loadApps]);

    const resetAppForm = () => {
        setAppFormData({
            name: '',
            description: '',
            icon: 'Settings',
            category: 'other',
            url: '',
            color: '#6366f1',
            is_active: true,
            order: 0,
            spiritual_guidance: '',
            technical_instructions: '',
            app_commands: ''
        });
    };

    const openAppDialog = (app = null) => {
        if (app) {
            setEditingApp(app);
            setAppFormData({
                name: app.name || '',
                description: app.description || '',
                icon: app.icon || 'Settings',
                category: app.category || 'other',
                url: app.url || '',
                color: app.color || '#6366f1',
                is_active: app.is_active !== undefined ? app.is_active : true,
                order: app.order || 0,
                spiritual_guidance: app.spiritual_guidance || '',
                technical_instructions: app.technical_instructions || '',
                app_commands: app.app_commands || ''
            });
        } else {
            setEditingApp(null);
            resetAppForm();
            // Set default order to be last + 1
            const maxOrder = Math.max(...apps.map(a => a.order || 0));
            setAppFormData(prev => ({ ...prev, order: maxOrder + 1 }));
        }
        setShowAppDialog(true);
        onClearMessages();
    };

    const handleSubmitAppRequest = async (e) => {
        e.preventDefault();
        setLoading(true);
        onClearMessages();

        try {
            // Validation
            if (!appFormData.name.trim() || !appFormData.description.trim()) {
                onError('שם האפליקציה ותיאור הם שדות חובה');
                return;
            }

            if (!appFormData.url.trim()) {
                onError('כתובת URL היא שדה חובה');
                return;
            }

            // Check if app name exists (for new apps)
            if (!editingApp) {
                const existingApp = apps.find(a => a.name.toLowerCase() === appFormData.name.trim().toLowerCase());
                if (existingApp) {
                    onError('שם האפליקציה כבר קיים במערכת');
                    return;
                }
            }

            // Prepare request data - CLEAN copy without circular references
            const requestData = {
                name: appFormData.name,
                description: appFormData.description,
                icon: appFormData.icon,
                category: appFormData.category,
                url: appFormData.url,
                color: appFormData.color,
                is_active: appFormData.is_active,
                order: appFormData.order,
                spiritual_guidance: appFormData.spiritual_guidance,
                technical_instructions: appFormData.technical_instructions,
                app_commands: appFormData.app_commands
            };

            // Create pending request
            const pendingRequestData = {
                request_type: editingApp ? 'edit_app' : 'create_app',
                employee_id: employee.id,
                employee_name: employee.full_name,
                target_app_id: editingApp ? editingApp.id : null,
                target_app_name: editingApp ? editingApp.name : appFormData.name,
                request_data: JSON.stringify(requestData),
                request_description: editingApp 
                    ? `עדכון אפליקציה: ${appFormData.name}`
                    : `יצירת אפליקציה חדשה: ${appFormData.name}`,
                employee_notes: `בקשה נשלחה ב-${new Date().toLocaleDateString('he-IL')} ${new Date().toLocaleTimeString('he-IL')}`
            };

            await base44.entities.PendingRequest.create(pendingRequestData);
            
            onMessage(`✅ הבקשה ${editingApp ? 'לעדכון' : 'ליצירת'} אפליקציה נשלחה בהצלחה לאישור מנהל המערכת!`);
            setShowAppDialog(false);
            resetAppForm();
            onRequestSubmitted();

        } catch (error) {
            console.error('שגיאה בשליחת בקשה:', error);
            onError('שגיאה בשליחת הבקשה: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteAppRequest = async (app) => {
        if (!confirm(`האם אתה בטוח שברצונך לבקש מחיקת האפליקציה "${app.name}"?`)) {
            return;
        }

        setLoading(true);
        onClearMessages();

        try {
            const pendingRequestData = {
                request_type: 'delete_app',
                employee_id: employee.id,
                employee_name: employee.full_name,
                target_app_id: app.id,
                target_app_name: app.name,
                request_data: JSON.stringify({ app_id: app.id }),
                request_description: `בקשה למחיקת אפליקציה: ${app.name}`,
                employee_notes: `בקשת מחיקה נשלחה ב-${new Date().toLocaleDateString('he-IL')} ${new Date().toLocaleTimeString('he-IL')}`
            };

            await base44.entities.PendingRequest.create(pendingRequestData);
            
            onMessage('✅ בקשת המחיקה נשלחה בהצלחה לאישור מנהל המערכת!');
            onRequestSubmitted();

        } catch (error) {
            console.error('שגיאה בשליחת בקשת מחיקה:', error);
            onError('שגיאה בשליחת בקשת המחיקה: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const filteredApps = apps.filter(app =>
        app.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.description?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6">
            {/* Header and Add Button */}
            <div className="flex justify-between items-center">
                <div>
                    <h4 className="text-lg font-semibold">רשימת אפליקציות ({filteredApps.length})</h4>
                    <p className="text-sm text-gray-600">עריכה ויצירת אפליקציות - כל השינויים טעונים אישור מנהל</p>
                </div>
                <Button 
                    onClick={() => openAppDialog()}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                >
                    <Plus className="w-4 h-4 ml-2" />
                    אפליקציה חדשה
                </Button>
            </div>

            {/* Search */}
            <div className="relative">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                    placeholder="חפש אפליקציה..."
                    className="pr-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            {/* Apps Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredApps.map((app) => (
                    <div key={app.id} className="bg-white border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2">
                                <div 
                                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold"
                                    style={{ backgroundColor: app.color || '#6366f1' }}
                                >
                                    {app.icon ? app.icon.substring(0, 2).toUpperCase() : 'AP'}
                                </div>
                                <div>
                                    <h3 className="font-semibold text-sm">{app.name}</h3>
                                    <Badge 
                                        variant={app.is_active ? 'default' : 'secondary'}
                                        className="text-xs"
                                    >
                                        {app.is_active ? 'פעיל' : 'מושבת'}
                                    </Badge>
                                </div>
                            </div>
                            <div className="flex gap-1">
                                <Button
                                    onClick={() => openAppDialog(app)}
                                    variant="outline"
                                    size="sm"
                                    disabled={loading}
                                >
                                    <Edit className="w-3 h-3" />
                                </Button>
                                <Button
                                    onClick={() => handleDeleteAppRequest(app)}
                                    variant="outline"
                                    size="sm"
                                    className="hover:bg-red-50 hover:border-red-300"
                                    disabled={loading}
                                >
                                    <Trash2 className="w-3 h-3 text-red-600" />
                                </Button>
                            </div>
                        </div>
                        
                        <p className="text-gray-600 text-sm mb-3 line-clamp-2">{app.description}</p>
                        
                        <div className="text-xs text-gray-500">
                            <div>קטגוריה: {categoryOptions.find(c => c.value === app.category)?.label || 'אחר'}</div>
                            <div>סדר: {app.order || 0}</div>
                            {app.url && (
                                <div className="truncate mt-1">URL: {app.url}</div>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {filteredApps.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                    אין אפליקציות תואמות לחיפוש.
                </div>
            )}

            {/* App Dialog */}
            <Dialog open={showAppDialog} onOpenChange={setShowAppDialog}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {editingApp ? `עדכון אפליקציה: ${editingApp.name}` : 'יצירת אפליקציה חדשה'}
                        </DialogTitle>
                    </DialogHeader>
                    
                    <form onSubmit={handleSubmitAppRequest} className="space-y-4 pt-4">
                        {/* Basic Info */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="app_name">שם האפליקציה *</Label>
                                <Input 
                                    id="app_name" 
                                    value={appFormData.name} 
                                    onChange={(e) => setAppFormData({...appFormData, name: e.target.value})} 
                                    required 
                                    className="mt-1"
                                    placeholder="שם האפליקציה"
                                />
                            </div>
                            <div>
                                <Label htmlFor="app_url">כתובת URL *</Label>
                                <Input 
                                    id="app_url" 
                                    value={appFormData.url} 
                                    onChange={(e) => setAppFormData({...appFormData, url: e.target.value})} 
                                    required 
                                    className="mt-1"
                                    placeholder="https://..."
                                />
                            </div>
                        </div>

                        <div>
                            <Label htmlFor="app_description">תיאור האפליקציה *</Label>
                            <Textarea 
                                id="app_description" 
                                value={appFormData.description} 
                                onChange={(e) => setAppFormData({...appFormData, description: e.target.value})} 
                                required 
                                className="mt-1"
                                placeholder="תאר את מטרת האפליקציה ואופן השימוש בה"
                            />
                        </div>

                        {/* Settings */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <Label htmlFor="app_category">קטגוריה</Label>
                                <Select value={appFormData.category} onValueChange={(value) => setAppFormData({...appFormData, category: value})}>
                                    <SelectTrigger className="mt-1">
                                        <SelectValue placeholder="בחר קטגוריה..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {categoryOptions.map(option => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label htmlFor="app_icon">אייקון</Label>
                                <Select value={appFormData.icon} onValueChange={(value) => setAppFormData({...appFormData, icon: value})}>
                                    <SelectTrigger className="mt-1">
                                        <SelectValue placeholder="בחר אייקון..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {iconOptions.map(icon => (
                                            <SelectItem key={icon} value={icon}>{icon}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label htmlFor="app_order">סדר הצגה</Label>
                                <Input 
                                    id="app_order" 
                                    type="number" 
                                    value={appFormData.order} 
                                    onChange={(e) => setAppFormData({...appFormData, order: parseInt(e.target.value) || 0})} 
                                    className="mt-1"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="app_color">צבע האפליקציה</Label>
                                <div className="flex gap-2 mt-1">
                                    <Input 
                                        id="app_color" 
                                        type="color" 
                                        value={appFormData.color} 
                                        onChange={(e) => setAppFormData({...appFormData, color: e.target.value})} 
                                        className="w-20 h-10"
                                    />
                                    <Input 
                                        value={appFormData.color} 
                                        onChange={(e) => setAppFormData({...appFormData, color: e.target.value})} 
                                        placeholder="#6366f1"
                                        className="flex-1"
                                    />
                                </div>
                            </div>
                            <div className="flex items-center space-x-2 mt-6">
                                <input
                                    type="checkbox"
                                    id="app_is_active"
                                    checked={appFormData.is_active}
                                    onChange={(e) => setAppFormData({...appFormData, is_active: e.target.checked})}
                                    className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                />
                                <Label htmlFor="app_is_active" className="cursor-pointer">
                                    אפליקציה פעילה
                                </Label>
                            </div>
                        </div>

                        {/* Advanced Settings */}
                        <div className="pt-4 border-t space-y-4">
                            <h4 className="font-semibold">הגדרות מתקדמות</h4>
                            
                            <div>
                                <Label htmlFor="spiritual_guidance">הכוונה רוחנית</Label>
                                <Textarea 
                                    id="spiritual_guidance" 
                                    value={appFormData.spiritual_guidance} 
                                    onChange={(e) => setAppFormData({...appFormData, spiritual_guidance: e.target.value})} 
                                    className="mt-1"
                                    placeholder="הסבר את המהות הרוחנית והמטרה של האפליקציה"
                                />
                            </div>

                            <div>
                                <Label htmlFor="technical_instructions">הוראות שימוש טכניות</Label>
                                <Textarea 
                                    id="technical_instructions" 
                                    value={appFormData.technical_instructions} 
                                    onChange={(e) => setAppFormData({...appFormData, technical_instructions: e.target.value})} 
                                    className="mt-1"
                                    placeholder="הוראות שימוש מפורטות שלב אחר שלב"
                                />
                            </div>

                            <div>
                                <Label htmlFor="app_commands">פקודות אפליקציה (JSON)</Label>
                                <Textarea 
                                    id="app_commands" 
                                    value={appFormData.app_commands} 
                                    onChange={(e) => setAppFormData({...appFormData, app_commands: e.target.value})} 
                                    className="mt-1"
                                    placeholder='[{"command": "example", "description": "תיאור הפקודה"}]'
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                    פקודות בפורמט JSON שהאפליקציה יכולה לבצע
                                </p>
                            </div>
                        </div>

                        <DialogFooter className="pt-4">
                            <Button 
                                type="button" 
                                variant="outline" 
                                onClick={() => setShowAppDialog(false)} 
                                disabled={loading}
                            >
                                ביטול
                            </Button>
                            <Button 
                                type="submit" 
                                disabled={loading}
                                className="bg-purple-600 hover:bg-purple-700"
                            >
                                {loading ? 'שולח בקשה...' : (
                                    <>
                                        <Send className="w-4 h-4 ml-2" />
                                        שלח לאישור
                                    </>
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
