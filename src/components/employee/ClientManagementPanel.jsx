import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from "@/components/ui/checkbox";
import { Search, Plus, Edit2, X, Clock, AlertTriangle, Calendar, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// רשימת האפליקציות (זהה למנהל)
const APP_CATEGORIES = {
    guidance: "הדרכה וליווי",
    manifestation: "הגשמה ומשיכה",
    channeling: "צ'אנלינג",
    healing: "ריפוי",
    divination: "ניבוי וגילוי",
    kabbalah: "קבלה",
    numerology: "נומרולוגיה",
    astrology: "אסטרולוגיה"
};

export default function ClientManagementPanel({ employee, onMessage, onError, onClearMessages, onRequestSubmitted }) {
    const [clients, setClients] = useState([]);
    const [apps, setApps] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingClient, setEditingClient] = useState(null);
    const [showTrialModal, setShowTrialModal] = useState(false);
    const [trialClient, setTrialClient] = useState(null);
    const [trialNote, setTrialNote] = useState('');

    // כל שדות הטופס - זהים למנהל
    const [formData, setFormData] = useState({
        username: '',
        password: '',
        full_name: '',
        email: '',
        phone: '',
        company: '',
        status: 'active',
        subscription_type: 'ללא',
        subscription_start_date: '',
        subscription_end_date: '',
        monthly_fee: 0,
        allowed_apps: [],
        lifetime_courses: [],
        admin_notes: '',
        invoice_number: '',
        reference_image_url: ''
    });

    // מצב הרשאות לכל אפליקציה
    const [appPermissions, setAppPermissions] = useState({});

    useEffect(() => {
        loadClients();
        loadApps();
    }, []);

    // בניית מפת הרשאות מהנתונים הקיימים ב-formData
    // זה ירוץ כל פעם ש-apps או allowed_apps/lifetime_courses ב-formData משתנים
    useEffect(() => {
        const permissions = {};
        apps.forEach(app => {
            if (formData.lifetime_courses?.includes(app.name)) {
                permissions[app.name] = 'lifetime';
            } else if (formData.allowed_apps?.includes(app.name)) {
                permissions[app.name] = 'temp';
            } else {
                permissions[app.name] = 'none';
            }
        });
        setAppPermissions(permissions);
    }, [apps, formData.allowed_apps, formData.lifetime_courses]);

    const loadClients = async () => {
        try {
            setIsLoading(true);
            const allClients = await base44.entities.Client.list();
            setClients(allClients || []);
        } catch (error) {
            console.error('Error loading clients:', error);
            onError('❌ שגיאה בטעינת לקוחות');
        } finally {
            setIsLoading(false);
        }
    };

    const loadApps = async () => {
        try {
            const appsList = await base44.entities.AppInfo.list();
            setApps(appsList || []);
        } catch (error) {
            console.error('Error loading apps:', error);
        }
    };

    const handleEdit = (client) => {
        setEditingClient(client);
        setFormData({
            username: client.username || '',
            password: '',
            full_name: client.full_name || '',
            email: client.email || '',
            phone: client.phone || '',
            company: client.company || '',
            status: client.status || 'active',
            subscription_type: client.subscription_type || 'ללא',
            subscription_start_date: client.subscription_start_date || '',
            subscription_end_date: client.subscription_end_date || '',
            monthly_fee: client.monthly_fee || 0,
            allowed_apps: client.allowed_apps || [],
            lifetime_courses: client.lifetime_courses || [],
            admin_notes: client.admin_notes || '',
            invoice_number: client.invoice_number || '',
            reference_image_url: client.reference_image_url || ''
        });
        setShowForm(true);
    };

    const handleNewClient = () => {
        setEditingClient(null);
        setFormData({
            username: '',
            password: '',
            full_name: '',
            email: '',
            phone: '',
            company: '',
            status: 'active',
            subscription_type: 'ללא',
            subscription_start_date: '',
            subscription_end_date: '',
            monthly_fee: 0,
            allowed_apps: [],
            lifetime_courses: [],
            admin_notes: '',
            invoice_number: '',
            reference_image_url: ''
        });
        setShowForm(true);
    };

    // שינוי הרשאה לאפליקציה בודדת
    const setAppPermission = (appName, permission) => {
        setAppPermissions(prev => ({
            ...prev,
            [appName]: permission
        }));

        setFormData(prev => {
            let newLifetimeCourses = [...(prev.lifetime_courses || [])].filter(n => n !== appName);
            let newAllowedApps = [...(prev.allowed_apps || [])].filter(n => n !== appName);

            if (permission === 'lifetime') {
                newLifetimeCourses.push(appName);
            } else if (permission === 'temp') {
                newAllowedApps.push(appName);
            }
            // If permission is 'none', they are already filtered out

            return {
                ...prev,
                lifetime_courses: newLifetimeCourses,
                allowed_apps: newAllowedApps
            };
        });
    };

    // כפתורים גלובליים
    const setAllAppsPermission = (permission) => {
        const newPermissions = {};
        apps.forEach(app => {
            newPermissions[app.name] = permission;
        });
        setAppPermissions(newPermissions);

        setFormData(prev => {
            if (permission === 'lifetime') {
                return {
                    ...prev,
                    lifetime_courses: apps.map(a => a.name),
                    allowed_apps: []
                };
            } else if (permission === 'temp') {
                return {
                    ...prev,
                    allowed_apps: apps.map(a => a.name),
                    lifetime_courses: []
                };
            } else { // 'none'
                return {
                    ...prev,
                    allowed_apps: [],
                    lifetime_courses: []
                };
            }
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        onClearMessages();

        if (!formData.full_name || !formData.username || !formData.phone) {
            onError('❌ שם מלא, שם משתמש וטלפון הם שדות חובה');
            return;
        }

        try {
            const requestData = {
                ...formData,
                employee_id: employee.id,
                employee_name: employee.full_name
            };

            // שמירת המצב לפני ואחרי לצורך diff
            const requestDataBefore = editingClient ? JSON.stringify(editingClient) : null;
            const requestDataAfter = JSON.stringify(formData);

            // חישוב שדות ששונו
            const changedFields = editingClient
                ? Object.keys(formData).filter(key =>
                    JSON.stringify(formData[key]) !== JSON.stringify(editingClient[key])
                  )
                : Object.keys(formData);

            if (editingClient) {
                await base44.entities.PendingRequest.create({
                    request_type: 'edit_client_full',
                    employee_id: employee.id,
                    employee_name: employee.full_name,
                    employee_role: 'employee',
                    target_client_id: editingClient.id,
                    request_data: JSON.stringify(requestData),
                    request_data_before: requestDataBefore,
                    request_data_after: requestDataAfter,
                    changed_fields: changedFields,
                    request_description: `עריכה מלאה של לקוח: ${formData.full_name}`,
                    status: 'pending',
                    priority: 'medium'
                });
                onMessage('✅ בקשת עריכה נשלחה לאישור מנהל');
            } else {
                await base44.entities.PendingRequest.create({
                    request_type: 'create_client',
                    employee_id: employee.id,
                    employee_name: employee.full_name,
                    employee_role: 'employee',
                    request_data: JSON.stringify(requestData),
                    request_description: `יצירת לקוח חדש: ${formData.full_name}`,
                    status: 'pending',
                    priority: 'medium'
                });
                onMessage('✅ בקשת יצירת לקוח נשלחה לאישור מנהל');
            }

            setShowForm(false);
            setEditingClient(null);
            if (onRequestSubmitted) onRequestSubmitted();
        } catch (error) {
            console.error('Error submitting request:', error);
            onError('❌ שגיאה בשליחת הבקשה');
        }
    };

    const handleDeleteClient = async (client) => {
        if (!confirm(`❓ האם אתה בטוח שברצונך לבקש מחיקת הלקוח "${client.full_name}"?\n\nהבקשה תישלח לאישור מנהל.`)) {
            return;
        }

        try {
            onClearMessages();

            await base44.entities.PendingRequest.create({
                request_type: 'delete_client',
                employee_id: employee.id,
                employee_name: employee.full_name,
                employee_role: 'employee',
                target_client_id: client.id,
                request_data: JSON.stringify({ client_id: client.id, client_name: client.full_name }),
                request_description: `בקשת מחיקה של לקוח: ${client.full_name}`,
                status: 'pending',
                priority: 'high'
            });

            onMessage(`✅ בקשת מחיקת לקוח "${client.full_name}" נשלחה לאישור מנהל`);
            if (onRequestSubmitted) onRequestSubmitted();
        } catch (error) {
            console.error('Error submitting delete request:', error);
            onError('❌ שגיאה בשליחת בקשת מחיקה');
        }
    };

    const canRequestTrial = (client) => {
        if (!client) return false;

        if (client.trial_status && ['pending', 'approved', 'link_issued', 'activated'].includes(client.trial_status)) {
            return false;
        }

        if (client.trial_cooldown_until) {
            const cooldownDate = new Date(client.trial_cooldown_until);
            if (new Date() < cooldownDate) {
                return false;
            }
        }

        return true;
    };

    const handleRequestTrial = (client) => {
        setTrialClient(client);
        setTrialNote('');
        setShowTrialModal(true);
    };

    const submitTrialRequest = async () => {
        if (!trialClient) return;

        try {
            onClearMessages();

            await base44.entities.Client.update(trialClient.id, {
                trial_status: 'pending',
                trial_requested_by_employee_id: employee.id,
                trial_requested_by_employee_name: employee.full_name,
                trial_requested_at: new Date().toISOString(),
                trial_notes_employee: trialNote
            });

            onMessage(`✅ בקשת מנוי ניסיון עבור ${trialClient.full_name} נשלחה לאישור מנהל`);

            setShowTrialModal(false);
            setTrialClient(null);
            setTrialNote('');
            await loadClients();
        } catch (error) {
            console.error('Error requesting trial:', error);
            onError('❌ שגיאה בשליחת בקשת מנוי ניסיון');
        }
    };

    const filteredClients = clients.filter(client =>
        client.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.phone?.includes(searchTerm) ||
        client.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getStatusBadge = (status) => {
        const badges = {
            active: <Badge className="bg-green-500">פעיל</Badge>,
            inactive: <Badge className="bg-red-500">לא פעיל</Badge>,
            pending: <Badge className="bg-yellow-500">ממתין</Badge>,
            unauthorized: <Badge variant="outline">לא מורשה</Badge>
        };
        return badges[status] || <Badge variant="outline">{status}</Badge>;
    };

    const getSubscriptionBadge = (type) => {
        const badges = {
            lifetime: <Badge className="bg-yellow-500">🌟 Lifetime</Badge>,
            subscriber: <Badge className="bg-green-500">✅ מנוי</Badge>,
            purchased_courses: <Badge className="bg-blue-500">📚 קורסים</Badge>,
            annual_350: <Badge className="bg-purple-500">💎 שנתי 350</Badge>,
            'ללא': <Badge variant="outline">ללא</Badge>
        };
        return badges[type] || <Badge variant="outline">{type}</Badge>;
    };

    const appsByCategory = apps.reduce((acc, app) => {
        const category = app.category || 'other';
        if (!acc[category]) acc[category] = [];
        acc[category].push(app);
        return acc;
    }, {});

    return (
        <div className="space-y-4">
            {/* חיפוש וכפתור הוספה */}
            <div className="flex gap-3">
                <div className="flex-1 relative">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="חפש לקוח..."
                        className="pr-10"
                    />
                </div>
                <Button onClick={handleNewClient} className="bg-green-600 hover:bg-green-700">
                    <Plus className="w-4 h-4 ml-2" />
                    לקוח חדש
                </Button>
            </div>

            {/* רשימת לקוחות */}
            <div className="space-y-3">
                {filteredClients.map((client) => (
                    <Card key={client.id} className="hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                                        <h3 className="font-bold text-lg">{client.full_name}</h3>
                                        {getStatusBadge(client.status)}
                                        {getSubscriptionBadge(client.subscription_type)}

                                        {client.trial_status && client.trial_status !== 'none' && (
                                            <Badge className={
                                                client.trial_status === 'activated' ? 'bg-green-100 text-green-800' :
                                                client.trial_status === 'link_issued' ? 'bg-blue-100 text-blue-800' :
                                                client.trial_status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                                'bg-gray-100 text-gray-800'
                                            }>
                                                {client.trial_status === 'activated' && '🚀 ניסיון פעיל'}
                                                {client.trial_status === 'link_issued' && '🔗 קישור נוצר'}
                                                {client.trial_status === 'pending' && '⏳ בקשה ממתינה'}
                                                {client.trial_status === 'approved' && '✅ אושר'}
                                                {client.trial_status === 'rejected' && '❌ נדחה'}
                                            </Badge>
                                        )}
                                    </div>

                                    <div className="text-sm text-gray-600 space-y-1">
                                        <p><strong>משתמש:</strong> {client.username}</p>
                                        <p><strong>טלפון:</strong> {client.phone}</p>
                                        <p><strong>מייל:</strong> {client.email || 'לא צויין'}</p>
                                        {client.company && <p><strong>חברה:</strong> {client.company}</p>}
                                        {client.monthly_fee > 0 && (
                                            <p><strong>תשלום חודשי:</strong> ₪{client.monthly_fee}</p>
                                        )}
                                    </div>

                                    {client.admin_notes && (
                                        <div className="mt-2 bg-blue-50 border border-blue-200 rounded p-2">
                                            <p className="text-xs text-blue-900">
                                                <strong>הערות מנהל:</strong> {client.admin_notes}
                                            </p>
                                        </div>
                                    )}

                                    {client.trial_start_at && client.trial_status === 'activated' && (
                                        <div className="mt-3 bg-orange-50 border border-orange-200 rounded-lg p-3">
                                            <p className="text-sm text-orange-900">
                                                <strong>🎁 מנוי ניסיון פעיל</strong>
                                            </p>
                                            <p className="text-xs text-orange-700 mt-1">
                                                מסתיים: {new Date(client.trial_end_at).toLocaleString('he-IL')}
                                            </p>
                                        </div>
                                    )}
                                </div>

                                {/* כפתורי פעולה */}
                                <div className="flex flex-col gap-2">
                                    <Button
                                        onClick={() => handleEdit(client)}
                                        size="sm"
                                        variant="outline"
                                    >
                                        <Edit2 className="w-4 h-4 ml-2" />
                                        ערוך
                                    </Button>

                                    <Button
                                        onClick={() => handleDeleteClient(client)}
                                        size="sm"
                                        variant="outline"
                                        className="text-red-600 hover:bg-red-50"
                                    >
                                        <Trash2 className="w-4 h-4 ml-2" />
                                        מחק
                                    </Button>

                                    {canRequestTrial(client) && (
                                        <Button
                                            onClick={() => handleRequestTrial(client)}
                                            size="sm"
                                            className="bg-orange-600 hover:bg-orange-700 text-white"
                                        >
                                            <Clock className="w-4 h-4 ml-2" />
                                            בקש ניסיון 48ש
                                        </Button>
                                    )}

                                    {!canRequestTrial(client) && client.trial_cooldown_until && new Date() < new Date(client.trial_cooldown_until) && (
                                        <div className="text-xs text-gray-500 text-center">
                                            <AlertTriangle className="w-3 h-3 mx-auto mb-1" />
                                            ניתן לבקש שוב ב:<br />
                                            {new Date(client.trial_cooldown_until).toLocaleDateString('he-IL')}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {filteredClients.length === 0 && !isLoading && (
                <div className="text-center py-12 text-gray-500">
                    {searchTerm ? 'לא נמצאו לקוחות התואמים לחיפוש' : 'אין לקוחות במערכת'}
                </div>
            )}

            {/* מודאל טופס לקוח - זהה למנהל */}
            <AnimatePresence>
                {showForm && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4"
                        onClick={() => setShowForm(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0.9 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
                        >
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-xl font-bold">
                                    {editingClient ? 'עריכת לקוח' : 'לקוח חדש'}
                                </h3>
                                <Button onClick={() => setShowForm(false)} variant="ghost" size="icon">
                                    <X className="w-5 h-5" />
                                </Button>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-6">
                                {/* פרטים בסיסיים */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <Label>שם מלא *</Label>
                                        <Input
                                            value={formData.full_name}
                                            onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Label>שם משתמש *</Label>
                                        <Input
                                            value={formData.username}
                                            onChange={(e) => setFormData({...formData, username: e.target.value})}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Label>טלפון *</Label>
                                        <Input
                                            value={formData.phone}
                                            onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Label>מייל</Label>
                                        <Input
                                            type="email"
                                            value={formData.email}
                                            onChange={(e) => setFormData({...formData, email: e.target.value})}
                                        />
                                    </div>
                                    <div>
                                        <Label>חברה</Label>
                                        <Input
                                            value={formData.company}
                                            onChange={(e) => setFormData({...formData, company: e.target.value})}
                                        />
                                    </div>
                                    {!editingClient && (
                                        <div>
                                            <Label>סיסמה</Label>
                                            <Input
                                                type="password"
                                                value={formData.password}
                                                onChange={(e) => setFormData({...formData, password: e.target.value})}
                                                placeholder="סיסמה ראשונית"
                                            />
                                        </div>
                                    )}
                                </div>

                                {/* סטטוס ומנוי */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <Label>סטטוס</Label>
                                        <Select
                                            value={formData.status}
                                            onValueChange={(value) => setFormData({...formData, status: value})}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent className="z-[150]">
                                                <SelectItem value="active">פעיל</SelectItem>
                                                <SelectItem value="inactive">לא פעיל</SelectItem>
                                                <SelectItem value="pending">ממתין</SelectItem>
                                                <SelectItem value="unauthorized">לא מורשה</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div>
                                        <Label>סוג מנוי</Label>
                                        <Select
                                            value={formData.subscription_type}
                                            onValueChange={(value) => setFormData({...formData, subscription_type: value})}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent className="z-[150]">
                                                <SelectItem value="ללא">ללא</SelectItem>
                                                <SelectItem value="lifetime">Lifetime</SelectItem>
                                                <SelectItem value="subscriber">מנוי פעיל</SelectItem>
                                                <SelectItem value="purchased_courses">קורסים קבועים</SelectItem>
                                                <SelectItem value="annual_350">שנתי 350</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div>
                                        <Label>תאריך התחלת מנוי</Label>
                                        <Input
                                            type="date"
                                            value={formData.subscription_start_date}
                                            onChange={(e) => setFormData({...formData, subscription_start_date: e.target.value})}
                                        />
                                    </div>

                                    <div>
                                        <Label>תאריך סיום מנוי</Label>
                                        <Input
                                            type="date"
                                            value={formData.subscription_end_date}
                                            onChange={(e) => setFormData({...formData, subscription_end_date: e.target.value})}
                                        />
                                    </div>

                                    <div>
                                        <Label>תשלום חודשי (₪)</Label>
                                        <Input
                                            type="number"
                                            value={formData.monthly_fee}
                                            onChange={(e) => setFormData({...formData, monthly_fee: parseFloat(e.target.value) || 0})}
                                        />
                                    </div>
                                </div>

                                {/* הרשאות אפליקציות - ממשק מאוחד */}
                                <div>
                                    <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                                        <Label className="text-base font-bold">הרשאות אפליקציות</Label>
                                        <div className="flex gap-2">
                                            <Button
                                                type="button"
                                                onClick={() => setAllAppsPermission('temp')}
                                                size="sm"
                                                variant="outline"
                                                className="text-xs bg-blue-50 hover:bg-blue-100 text-blue-700"
                                            >
                                                ⏰ סמן הכל כזמני
                                            </Button>
                                            <Button
                                                type="button"
                                                onClick={() => setAllAppsPermission('lifetime')}
                                                size="sm"
                                                variant="outline"
                                                className="text-xs bg-green-50 hover:bg-green-100 text-green-700"
                                            >
                                                ♾️ סמן הכל כקבוע
                                            </Button>
                                            <Button
                                                type="button"
                                                onClick={() => setAllAppsPermission('none')}
                                                size="sm"
                                                variant="outline"
                                                className="text-xs bg-gray-50 hover:bg-gray-100 text-gray-700"
                                            >
                                                ❌ הסר הכל
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="space-y-4 max-h-96 overflow-y-auto border rounded-lg p-4 bg-gray-50">
                                        {Object.entries(appsByCategory).map(([category, categoryApps]) => (
                                            <div key={category} className="space-y-2">
                                                <h4 className="font-semibold text-sm text-gray-700 bg-white px-3 py-1 rounded">
                                                    {APP_CATEGORIES[category] || category}
                                                </h4>
                                                <div className="space-y-2 pr-4">
                                                    {categoryApps.map((app) => (
                                                        <div key={app.id} className="flex items-center justify-between bg-white p-3 rounded border">
                                                            <span className="text-sm font-medium">{app.name}</span>
                                                            <div className="flex gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setAppPermission(app.name, 'none')}
                                                                    className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                                                                        appPermissions[app.name] === 'none'
                                                                            ? 'bg-gray-200 text-gray-800'
                                                                            : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                                                                    }`}
                                                                >
                                                                    ❌ ללא
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setAppPermission(app.name, 'temp')}
                                                                    className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                                                                        appPermissions[app.name] === 'temp'
                                                                            ? 'bg-blue-500 text-white'
                                                                            : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                                                                    }`}
                                                                >
                                                                    ⏰ זמני
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setAppPermission(app.name, 'lifetime')}
                                                                    className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                                                                        appPermissions[app.name] === 'lifetime'
                                                                            ? 'bg-green-500 text-white'
                                                                            : 'bg-green-50 text-green-600 hover:bg-green-100'
                                                                    }`}
                                                                >
                                                                    ♾️ קבוע
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="mt-3 bg-blue-50 border border-blue-200 rounded-lg p-3">
                                        <p className="text-xs text-blue-800">
                                            <strong>💡 הסבר:</strong>
                                        </p>
                                        <ul className="text-xs text-blue-700 mt-1 space-y-1">
                                            <li>• <strong>ללא</strong> - אין גישה לאפליקציה</li>
                                            <li>• <strong>זמני</strong> - גישה תלויה במנוי הפעיל</li>
                                            <li>• <strong>קבוע</strong> - גישה לכל החיים (רכישה חד-פעמית)</li>
                                        </ul>
                                    </div>
                                </div>

                                {/* הערות ומסמכים */}
                                <div className="space-y-4">
                                    <div>
                                        <Label>הערות מנהל</Label>
                                        <Textarea
                                            value={formData.admin_notes}
                                            onChange={(e) => setFormData({...formData, admin_notes: e.target.value})}
                                            placeholder="הערות פנימיות למנהל..."
                                            rows={3}
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <Label>מספר חשבונית</Label>
                                            <Input
                                                value={formData.invoice_number}
                                                onChange={(e) => setFormData({...formData, invoice_number: e.target.value})}
                                            />
                                        </div>

                                        <div>
                                            <Label>קישור לתמונת אסמכתא</Label>
                                            <Input
                                                value={formData.reference_image_url}
                                                onChange={(e) => setFormData({...formData, reference_image_url: e.target.value})}
                                                placeholder="https://..."
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                                    <p className="text-sm text-yellow-800 font-semibold mb-2">
                                        ⚠️ הבקשה תישלח לאישור מנהל המערכת
                                    </p>
                                    <p className="text-xs text-yellow-700">
                                        כל השינויים שביצעת יוצגו למנהל לאישור לפני שיכנסו לתוקף.
                                    </p>
                                </div>

                                <div className="flex gap-3 justify-end">
                                    <Button type="button" onClick={() => setShowForm(false)} variant="outline">
                                        ביטול
                                    </Button>
                                    <Button type="submit" className="bg-blue-600">
                                        {editingClient ? 'שלח בקשת עדכון' : 'שלח בקשת יצירה'}
                                    </Button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* מודאל בקשת מנוי ניסיון */}
            <AnimatePresence>
                {showTrialModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4"
                        onClick={() => setShowTrialModal(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0.9 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-xl p-6 max-w-md w-full"
                        >
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-xl font-bold">🎁 בקשת מנוי ניסיון 48 שעות</h3>
                                <Button onClick={() => setShowTrialModal(false)} variant="ghost" size="icon">
                                    <X className="w-5 h-5" />
                                </Button>
                            </div>

                            <div className="space-y-4">
                                <div className="bg-orange-50 border-2 border-orange-200 rounded-lg p-4">
                                    <p className="text-sm text-orange-900 mb-2">
                                        <strong>לקוח:</strong> {trialClient?.full_name}
                                    </p>
                                    <p className="text-sm text-orange-900">
                                        <strong>טלפון:</strong> {trialClient?.phone}
                                    </p>
                                </div>

                                <div>
                                    <Label>הערות (אופציונלי)</Label>
                                    <Textarea
                                        value={trialNote}
                                        onChange={(e) => setTrialNote(e.target.value)}
                                        placeholder="סיבת הבקשה, הסכם עם הלקוח..."
                                        rows={3}
                                    />
                                </div>

                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                    <p className="text-sm text-blue-900">
                                        ℹ️ הבקשה תישלח לאישור מנהל. לאחר אישור, יווצר קישור הפעלה ייחודי עבור הלקוח.
                                    </p>
                                </div>

                                <div className="flex gap-3 justify-end">
                                    <Button onClick={() => setShowTrialModal(false)} variant="outline">
                                        ביטול
                                    </Button>
                                    <Button onClick={submitTrialRequest} className="bg-orange-600 hover:bg-orange-700">
                                        <Clock className="w-4 h-4 ml-2" />
                                        שלח בקשה
                                    </Button>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}