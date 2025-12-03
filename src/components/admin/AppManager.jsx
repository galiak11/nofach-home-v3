
import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { base44 } from '@/api/base44Client';
import { Pencil, Trash2, Plus, Save, X, CheckCircle, AlertTriangle, Image as ImageIcon, Edit2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Badge } from "@/components/ui/badge";

export default function AppManager({ setMessage, setErrorMessage, clearMessages }) {
    const [apps, setApps] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [editingApp, setEditingApp] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        category: 'kabbalah', // Changed default category
        url: '',
        color: '#7c3aed', // Changed default color
        backgroundImage: '',
        is_active: true,
        subscribers_only: false, // Added subscribers_only
        order: 0,
        spiritual_guidance: '',
        technical_instructions: '',
        app_commands: ''
    });

    const loadApps = useCallback(async () => {
        try {
            setIsLoading(true);
            clearMessages();
            const appsList = await base44.entities.AppInfo.list();
            const sortedApps = appsList.sort((a, b) => (a.order || 0) - (b.order || 0));
            setApps(sortedApps);
        } catch (error) {
            console.error('Error loading apps:', error);
            setErrorMessage('שגיאה בטעינת אפליקציות');
        } finally {
            setIsLoading(false);
        }
    }, [clearMessages, setErrorMessage]);

    useEffect(() => {
        loadApps();
    }, [loadApps]);

    const handleEdit = (app) => {
        setEditingApp(app);
        setFormData({
            name: app.name || '',
            description: app.description || '',
            category: app.category || 'kabbalah', // Updated default category
            url: app.url || '',
            color: app.color || '#7c3aed', // Updated default color
            backgroundImage: app.backgroundImage || '',
            is_active: app.is_active !== undefined ? app.is_active : true, // Handle undefined/null for boolean
            subscribers_only: app.subscribers_only !== undefined ? app.subscribers_only : false, // Handle undefined/null for boolean
            order: app.order || 0,
            spiritual_guidance: app.spiritual_guidance || '',
            technical_instructions: app.technical_instructions || '',
            app_commands: app.app_commands || ''
        });
        setShowForm(true);
    };

    const handleDelete = async (appId, appName) => {
        if (!confirm(`האם אתה בטוח שברצונך למחוק את "${appName}"?`)) return;

        try {
            setIsLoading(true);
            clearMessages();
            await base44.entities.AppInfo.delete(appId);
            setMessage(`✅ האפליקציה "${appName}" נמחקה בהצלחה`);
            await loadApps();
        } catch (error) {
            console.error('Error deleting app:', error);
            setErrorMessage(`שגיאה במחיקת האפליקציה: ${error.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        try {
            clearMessages();
            setIsLoading(true);

            // Updated required fields and message
            if (!formData.name || !formData.description || !formData.url) {
                setErrorMessage('יש למלא את כל השדות החובה');
                return;
            }

            const appData = {
                name: formData.name,
                description: formData.description,
                category: formData.category,
                url: formData.url,
                color: formData.color,
                backgroundImage: formData.backgroundImage || '', // Ensure empty string if null
                is_active: formData.is_active,
                subscribers_only: formData.subscribers_only, // Added to appData
                order: parseInt(formData.order) || 0, // Ensure order is a number
                spiritual_guidance: formData.spiritual_guidance || '', // Ensure empty string if null
                technical_instructions: formData.technical_instructions || '', // Ensure empty string if null
                app_commands: formData.app_commands || '' // Ensure empty string if null
            };

            if (editingApp) {
                await base44.entities.AppInfo.update(editingApp.id, appData);
                setMessage('✅ האפליקציה עודכנה בהצלחה!'); // Updated success message
            } else {
                await base44.entities.AppInfo.create(appData);
                setMessage('✅ אפליקציה חדשה נוספה בהצלחה!'); // Updated success message
            }

            setShowForm(false);
            setEditingApp(null);
            setFormData({
                name: '',
                description: '',
                category: 'kabbalah', // Updated default category
                url: '',
                color: '#7c3aed', // Updated default color
                backgroundImage: '',
                is_active: true,
                subscribers_only: false, // Added to reset
                order: 0,
                spiritual_guidance: '',
                technical_instructions: '',
                app_commands: ''
            });
            await loadApps();
        } catch (error) {
            console.error('Error saving app:', error);
            setErrorMessage(`שגיאה בשמירת האפליקציה: ${error.message || 'נסה שוב'}`); // Updated error message
        } finally {
            setIsLoading(false);
        }
    };

    const handleCancel = () => {
        setShowForm(false);
        setEditingApp(null);
        setFormData({
            name: '',
            description: '',
            category: 'kabbalah', // Updated default category
            url: '',
            color: '#7c3aed', // Updated default color
            backgroundImage: '',
            is_active: true,
            subscribers_only: false, // Added to reset
            order: 0,
            spiritual_guidance: '',
            technical_instructions: '',
            app_commands: ''
        });
    };

    const filteredApps = apps.filter(app =>
        app.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.description?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <Card className="bg-white rounded-xl shadow-lg">
            <CardHeader className="border-b border-gray-200">
                <CardTitle className="text-xl font-bold flex items-center gap-2">
                    <ImageIcon className="w-5 h-5 text-purple-600" />
                    ניהול אפליקציות
                </CardTitle>
            </CardHeader>

            <CardContent className="p-4 sm:p-6">
                {!showForm && (
                    <>
                        <div className="flex flex-col sm:flex-row gap-3 mb-4">
                            <Input
                                placeholder="חיפוש אפליקציות..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="flex-1"
                            />
                            <Button
                                onClick={() => setShowForm(true)}
                                className="bg-purple-600 hover:bg-purple-700 whitespace-nowrap"
                            >
                                <Plus className="w-4 h-4 mr-2" />
                                הוסף אפליקציה
                            </Button>
                        </div>

                        <div className="grid grid-cols-1 gap-4"> {/* Changed to grid layout */}
                            {filteredApps.map((app) => (
                                <Card // Changed to Card component
                                    key={app.id}
                                    className={`hover:shadow-lg transition-shadow ${!app.is_active ? 'opacity-60' : ''}`}
                                >
                                    <CardContent className="p-4">
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <h4 className="font-semibold text-lg truncate">{app.name}</h4> {/* Changed to h4 */}
                                                    {app.backgroundImage && (
                                                        <ImageIcon className="w-4 h-4 text-green-600" title="יש תמונת רקע" />
                                                    )}
                                                    {!app.is_active && (
                                                        <Badge variant="outline" className="bg-red-100 text-red-800 border-red-200">❌ לא פעיל</Badge> // Changed to Badge
                                                    )}
                                                    {app.subscribers_only && ( // Added subscribers_only badge
                                                        <Badge variant="outline" className="bg-amber-100 text-amber-800 border-amber-200">🔒 רוכשים בלבד</Badge>
                                                    )}
                                                </div>
                                                <p className="text-gray-600 text-sm mb-2 line-clamp-2">{app.description}</p> {/* Added line-clamp-2 */}
                                                <div className="flex flex-wrap gap-2 text-xs">
                                                    <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                                        {app.category || 'לא סווג'}
                                                    </span>
                                                    <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded">
                                                        סדר: {app.order || 0}
                                                    </span>
                                                    {app.url && (
                                                        <span className="bg-green-100 text-green-800 px-2 py-1 rounded truncate max-w-xs">
                                                            {app.url}
                                                        </span>
                                                    )}
                                                </div>
                                                {app.subscribers_only && ( // Added subscribers_only extra text
                                                    <div className="text-amber-700 font-semibold mt-1 text-sm">
                                                        🔒 זמין רק למי שרכש את הקורס לצמיתות
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex gap-2 shrink-0">
                                                <Button
                                                    onClick={() => handleEdit(app)}
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-8"
                                                >
                                                    <Edit2 className="w-4 h-4" /> {/* Changed Pencil to Edit2 */}
                                                </Button>
                                                <Button
                                                    onClick={() => handleDelete(app.id, app.name)} // Kept app.name for confirmation
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-8 text-red-600 hover:bg-red-50"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>

                        {filteredApps.length === 0 && (
                            <div className="text-center py-8 text-gray-500">
                                {searchTerm ? 'לא נמצאו אפליקציות' : 'אין אפליקציות עדיין'}
                            </div>
                        )}
                    </>
                )}

                <AnimatePresence> {/* Added AnimatePresence */}
                {showForm && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                    >
                        <Card className="border-2 border-purple-200"> {/* Updated Card styling */}
                            <CardHeader>
                                <CardTitle className="text-xl font-bold"> {/* Ensured title styling */}
                                    {editingApp ? '✏️ עריכת אפליקציה' : '➕ אפליקציה חדשה'} {/* Updated CardTitle */}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleSubmit} className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <Label htmlFor="app-name">שם האפליקציה *</Label>
                                            <Input
                                                id="app-name"
                                                value={formData.name}
                                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                                placeholder="לדוגמה: ספר תהילים"
                                                required
                                            />
                                        </div>

                                        <div>
                                            <Label htmlFor="app-category">קטגוריה</Label>
                                            <Select
                                                value={formData.category}
                                                onValueChange={(value) => setFormData({ ...formData, category: value })}
                                            >
                                                <SelectTrigger id="app-category">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="guidance">הדרכה</SelectItem>
                                                    <SelectItem value="manifestation">ביטוי והתממשות</SelectItem>
                                                    <SelectItem value="channeling">תקשור</SelectItem>
                                                    <SelectItem value="healing">ריפוי</SelectItem>
                                                    <SelectItem value="divination">גילוי עתידות</SelectItem>
                                                    <SelectItem value="kabbalah">קבלה</SelectItem>
                                                    <SelectItem value="numerology">נומרולוגיה</SelectItem>
                                                    <SelectItem value="astrology">אסטרולוגיה</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    
                                        <div className="md:col-span-2"> {/* Made description span full width */}
                                            <Label htmlFor="app-description">תיאור *</Label> {/* Added * for required */}
                                            <Textarea
                                                id="app-description"
                                                value={formData.description}
                                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                                placeholder="תיאור קצר של האפליקציה"
                                                rows={3}
                                                required
                                            />
                                        </div>

                                        <div>
                                            <Label htmlFor="app-url">URL כתובה *</Label>
                                            <Input
                                                id="app-url"
                                                value={formData.url}
                                                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                                                placeholder="https://..."
                                                required
                                            />
                                            <p className="text-xs text-gray-500 mt-1">
                                                אפליקציית base44, YouTube, Vimeo, או קישור ישיר
                                            </p>
                                        </div>

                                        <div>
                                            <Label htmlFor="app-order">סדר הצגה</Label>
                                            <Input
                                                id="app-order"
                                                type="number"
                                                value={formData.order}
                                                onChange={(e) => setFormData({ ...formData, order: e.target.value })}
                                                placeholder="0"
                                            />
                                        </div>
                                        
                                        <div className="md:col-span-2"> {/* Made active checkbox span full width */}
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="checkbox"
                                                    id="is_active"
                                                    checked={formData.is_active}
                                                    onChange={(e) => setFormData({...formData, is_active: e.target.checked})}
                                                    className="w-4 h-4 text-purple-600 rounded" // Added styling
                                                />
                                                <Label htmlFor="is_active" className="cursor-pointer">אפליקציה פעילה</Label>
                                            </div>
                                        </div>

                                        <div className="md:col-span-2 bg-amber-50 border-2 border-amber-300 rounded-lg p-4"> {/* Added subscribers_only block */}
                                            <div className="flex items-start gap-3 mb-2">
                                                <input
                                                    type="checkbox"
                                                    id="subscribers_only"
                                                    checked={formData.subscribers_only}
                                                    onChange={(e) => setFormData({...formData, subscribers_only: e.target.checked})}
                                                    className="w-5 h-5 text-amber-600 rounded mt-1"
                                                />
                                                <div className="flex-1">
                                                    <Label htmlFor="subscribers_only" className="font-bold text-amber-900 text-base cursor-pointer">
                                                        🔒 רק לרוכשים קבועים
                                                    </Label>
                                                    <p className="text-sm text-amber-800 mt-1">
                                                        ✅ <strong>מסומן:</strong> רק מי שרכש את הקורס לצמיתות יכול לגשת<br/>
                                                        ❌ <strong>לא מסומן:</strong> גם מנויים רגילים יכולים לגשת
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="md:col-span-2"> {/* Made background image field span full width */}
                                            <Label htmlFor="app-background">תמונת רקע (URL)</Label>
                                            <Input
                                                id="app-background"
                                                value={formData.backgroundImage}
                                                onChange={(e) => setFormData({ ...formData, backgroundImage: e.target.value })}
                                                placeholder="https://..."
                                            />
                                            <p className="text-xs text-gray-500 mt-1">
                                                קישור לתמונת הרקע של כרטיס האפליקציה
                                            </p>
                                            {formData.backgroundImage && (
                                                <div className="mt-2 p-2 bg-gray-50 rounded">
                                                    <img 
                                                        src={formData.backgroundImage} 
                                                        alt="תצוגה מקדימה" 
                                                        className="w-full h-32 object-cover rounded"
                                                        onError={(e) => e.target.src = ''}
                                                    />
                                                </div>
                                            )}
                                        </div>

                                        <div className="md:col-span-2"> {/* Made color field span full width */}
                                            <Label htmlFor="app-color">צבע (אם אין תמונת רקע)</Label>
                                            <div className="flex gap-2">
                                                <Input
                                                    id="app-color"
                                                    type="color"
                                                    value={formData.color}
                                                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                                                    className="w-20"
                                                />
                                                <Input
                                                    value={formData.color}
                                                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                                                    placeholder="#7c3aed" // Updated default placeholder
                                                    className="flex-1"
                                                />
                                            </div>
                                        </div>

                                        <div className="md:col-span-2"> {/* Made spiritual guidance field span full width */}
                                            <Label htmlFor="app-spiritual">הכוונה רוחנית</Label>
                                            <Textarea
                                                id="app-spiritual"
                                                value={formData.spiritual_guidance}
                                                onChange={(e) => setFormData({ ...formData, spiritual_guidance: e.target.value })}
                                                placeholder="הסבר מפורט על המהות הרוחנית של האפליקציה..."
                                                rows={4}
                                            />
                                        </div>

                                        <div className="md:col-span-2"> {/* Made technical instructions field span full width */}
                                            <Label htmlFor="app-technical">הוראות שימוש טכניות</Label>
                                            <Textarea
                                                id="app-technical"
                                                value={formData.technical_instructions}
                                                onChange={(e) => setFormData({ ...formData, technical_instructions: e.target.value })}
                                                placeholder="הוראות שימוש שלב אחר שלב..."
                                                rows={4}
                                            />
                                        </div>

                                        <div className="md:col-span-2"> {/* Made app commands field span full width */}
                                            <Label htmlFor="app-commands">פקודות אפליקציה (JSON)</Label>
                                            <Textarea
                                                id="app-commands"
                                                value={formData.app_commands}
                                                onChange={(e) => setFormData({ ...formData, app_commands: e.target.value })}
                                                placeholder='[{"command": "open_chapter", "description": "פותח פרק", "payload": {"chapter": "string"}}]'
                                                rows={3}
                                            />
                                        </div>
                                    </div>

                                    <div className="flex gap-3 pt-4">
                                        <Button
                                            type="button"
                                            onClick={handleCancel}
                                            variant="outline"
                                            className="flex-1"
                                            disabled={isLoading}
                                        >
                                            <X className="w-4 h-4 mr-2" />
                                            ביטול
                                        </Button>
                                        <Button
                                            type="submit"
                                            className="flex-1 bg-purple-600 hover:bg-purple-700"
                                            disabled={isLoading}
                                        >
                                            <Save className="w-4 h-4 mr-2" />
                                            {editingApp ? 'עדכן אפליקציה' : 'הוסף אפליקציה'}
                                        </Button>
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    </motion.div>
                )}
                </AnimatePresence>
            </CardContent>
        </Card>
    );
}
