import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { X, Save } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

const APP_CATEGORIES = {
    marketing: 'שיווק',
    development: 'פיתוח',
    design: 'עיצוב',
    business: 'עסקים',
    other: 'אחר'
};

// 🔥 רשימת 10 הקורסים המותרים לתוכנית בסיס
const BASIC_PLAN_ALLOWED_COURSES = [
    'מרצים מלמדים',
    'ע"ב השמות – הקורס המלא',
    'רפואת התדרים',
    'עסקינן',
    'אסטרולוגיה קבלית',
    'קבלה יישומית',
    'רזי המרכבה',
    'תטא הילינג',
    'גמר תיקון',
    'קורס מבוא לספר היצירה'
];

export default function ClientForm({ client, onSave, onClose }) {
    const [showPassword, setShowPassword] = useState(false);
    const [formData, setFormData] = useState(
        client ? {
            username: client.username || '',
            password: client.password || '', // 🔥 עכשיו מציג את הסיסמה האמיתית
            full_name: client.full_name || '',
            email: client.email || '',
            phone: client.phone || '',
            company: client.company || '',
            status: client.status || 'active', // Default to 'active' for existing client if status is missing
            subscription_type: client.subscription_type || 'ללא',
            subscription_start_date: client.subscription_start_date || '',
            subscription_end_date: client.subscription_end_date || '',
            monthly_fee: client.monthly_fee || 0,
            allowed_apps: client.allowed_apps || [],
            selected_basic_apps: client.selected_basic_apps || [],
            basic_apps_locked: client.basic_apps_locked || false,
            basic_plan_courses: client.basic_plan_courses || [],
            lifetime_courses: client.lifetime_courses || [],
            unique_app_permissions: client.unique_app_permissions || [],
            limit_courses_for_this_customer: client.limit_courses_for_this_customer || false,
            max_courses_for_this_customer: client.max_courses_for_this_customer || 10,
            admin_notes: client.admin_notes || '',
            invoice_number: client.invoice_number || '',
            reference_image_url: client.reference_image_url || ''
        } : {
            username: '',
            password: '',
            full_name: '',
            email: '',
            phone: '',
            company: '',
            status: 'pending', // Default to 'pending' for new client
            subscription_type: 'ללא',
            subscription_start_date: '',
            subscription_end_date: '',
            monthly_fee: 0,
            allowed_apps: [],
            selected_basic_apps: [],
            basic_apps_locked: false,
            basic_plan_courses: [],
            lifetime_courses: [],
            unique_app_permissions: [],
            limit_courses_for_this_customer: false,
            max_courses_for_this_customer: 10,
            admin_notes: '',
            invoice_number: '',
            reference_image_url: ''
        }
    );

    const [apps, setApps] = useState([]);
    const [appPermissions, setAppPermissions] = useState({});
    const [appSearchTerm, setAppSearchTerm] = useState('');
    const [uniqueAppPermissions, setUniqueAppPermissions] = useState({});

    useEffect(() => {
        loadApps();
    }, []);

    useEffect(() => {
        if (client) {
            setFormData({
                username: client.username || '',
                password: client.password || '', // 🔥 עכשיו מציג את הסיסמה האמיתית
                full_name: client.full_name || '',
                email: client.email || '',
                phone: client.phone || '',
                company: client.company || '',
                status: client.status || 'active', // Consistent with initial state
                subscription_type: client.subscription_type || 'ללא',
                subscription_start_date: client.subscription_start_date || '',
                subscription_end_date: client.subscription_end_date || '',
                monthly_fee: client.monthly_fee || 0,
                allowed_apps: client.allowed_apps || [],
                selected_basic_apps: client.selected_basic_apps || [],
                basic_apps_locked: client.basic_apps_locked || false,
                basic_plan_courses: client.basic_plan_courses || [],
                lifetime_courses: client.lifetime_courses || [],
                unique_app_permissions: client.unique_app_permissions || [],
                limit_courses_for_this_customer: client.limit_courses_for_this_customer || false,
                max_courses_for_this_customer: client.max_courses_for_this_customer || 10,
                admin_notes: client.admin_notes || '',
                invoice_number: client.invoice_number || '',
                reference_image_url: client.reference_image_url || ''
            });
        } else {
            // Reset to default for new client form
            setFormData({
                username: '',
                password: '',
                full_name: '',
                email: '',
                phone: '',
                company: '',
                status: 'pending',
                subscription_type: 'ללא',
                subscription_start_date: '',
                subscription_end_date: '',
                monthly_fee: 0,
                allowed_apps: [],
                selected_basic_apps: [],
                basic_apps_locked: false,
                basic_plan_courses: [],
                lifetime_courses: [],
                unique_app_permissions: [],
                limit_courses_for_this_customer: false,
                max_courses_for_this_customer: 10,
                admin_notes: '',
                invoice_number: '',
                reference_image_url: ''
            });
        }
    }, [client]);

    const loadApps = async () => {
        try {
            const appsList = await base44.entities.AppInfo.list();
            setApps(appsList || []);
        } catch (error) {
            console.error('Error loading apps:', error);
        }
    };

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

        // אתחול הרשאות אפליקציות ייחודיות
        const uniquePerms = {};
        apps.forEach(app => {
            if (app.subscribers_only) {
                const existingPerm = formData.unique_app_permissions?.find(p => p.app_name === app.name);
                uniquePerms[app.name] = existingPerm?.status || 'pending';
            }
        });
        setUniqueAppPermissions(uniquePerms);
    }, [apps, formData.allowed_apps, formData.lifetime_courses, formData.unique_app_permissions]);

    const handleChange = (field, value) => {
        setFormData(prev => {
            const updates = { [field]: value };
            
            // 🔥 אוטומציה: כאשר בוחרים תוכנית בסיס - הגדר תאריכים אוטומטית
            if (field === 'subscription_type' && value === 'monthly_basic') {
                const today = new Date();
                const oneYearLater = new Date();
                oneYearLater.setFullYear(oneYearLater.getFullYear() + 1);
                
                updates.subscription_start_date = today.toISOString().split('T')[0];
                updates.subscription_end_date = oneYearLater.toISOString().split('T')[0];
                updates.status = 'active';
            }
            
            return {
                ...prev,
                ...updates
            };
        });
    };

    const setAppPermission = (appName, permission) => {
        setAppPermissions(prev => ({
            ...prev,
            [appName]: permission
        }));

        setFormData(prev => {
            let newLifetimeCourses = [...(prev.lifetime_courses || [])].filter(name => name !== appName);
            let newAllowedApps = [...(prev.allowed_apps || [])].filter(name => name !== appName);

            if (permission === 'lifetime') {
                newLifetimeCourses.push(appName);
            } else if (permission === 'temp') {
                newAllowedApps.push(appName);
            }

            return {
                ...prev,
                lifetime_courses: newLifetimeCourses,
                allowed_apps: newAllowedApps
            };
        });
    };

    const setAllAppsPermission = (permission) => {
        const newPermissions = {};
        apps.forEach(app => {
            newPermissions[app.name] = permission;
        });
        setAppPermissions(newPermissions);

        if (permission === 'lifetime') {
            setFormData(prev => ({
                ...prev,
                lifetime_courses: apps.map(a => a.name),
                allowed_apps: []
            }));
        } else if (permission === 'temp') {
            setFormData(prev => ({
                ...prev,
                allowed_apps: apps.map(a => a.name),
                lifetime_courses: []
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                allowed_apps: [],
                lifetime_courses: []
            }));
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        
        if (!formData.username.trim()) {
            alert('❌ שם משתמש הוא שדה חובה');
            return;
        }
        
        if (!formData.full_name.trim()) {
            alert('❌ שם מלא הוא שדה חובה');
            return;
        }

        // בדיקת תוכנית בסיס
        if (formData.subscription_type === 'monthly_basic' && formData.basic_plan_courses.length > 10) {
            alert(`❌ תוכנית בסיס: נבחרו ${formData.basic_plan_courses.length} קורסים, אך המגבלה היא 10.\n\nהסר ${formData.basic_plan_courses.length - 10} קורסים.`);
            return;
        }
        
        if (!formData.email.trim()) {
            alert('❌ מייל הוא שדה חובה');
            return;
        }
        
        if (!formData.phone.trim()) {
            alert('❌ טלפון הוא שדה חובה');
            return;
        }

        // 🔥 בדיקת סיסמה - רק ללקוח חדש
        if (!client && !formData.password.trim()) {
            alert('❌ סיסמה היא שדה חובה ללקוח חדש');
            return;
        }

        // 🔥 בדיקת מגבלת קורסים
        const coursesCheck = checkCoursesLimit();
        if (!coursesCheck.isValid) {
            alert(coursesCheck.message);
            return;
        }

        // 🔥 הכנת הנתונים לשליחה
        const dataToSave = { ...formData };
        
        // 🔥 אם זה עריכת לקוח קיים וסיסמה ריקה - הסר את שדה הסיסמה
        if (client && !formData.password.trim()) {
            delete dataToSave.password;
        }

        onSave(dataToSave);
    };

    const statusOptions = [
        { value: 'active', label: 'פעיל', color: 'bg-green-100 text-green-800' },
        { value: 'inactive', label: 'לא פעיל', color: 'bg-gray-100 text-gray-800' },
        { value: 'pending', label: 'ממתין', color: 'bg-yellow-100 text-yellow-800' },
        { value: 'unauthorized', label: 'לא מורשה', color: 'bg-red-100 text-red-800' }
    ];

    // פילטר אפליקציות רגילות (לא ייחודיות)
    const regularApps = apps.filter(app => !app.subscribers_only);
    const uniqueApps = apps.filter(app => app.subscribers_only);

    const appsByCategory = regularApps.reduce((acc, app) => {
        const category = app.category || 'other';
        if (!acc[category]) acc[category] = [];
        acc[category].push(app);
        return acc;
    }, {});

    // סינון אפליקציות לפי חיפוש
    const filteredAppsByCategory = Object.entries(appsByCategory).reduce((acc, [category, categoryApps]) => {
        const filtered = categoryApps.filter(app => 
            app.name.toLowerCase().includes(appSearchTerm.toLowerCase())
        );
        if (filtered.length > 0) {
            acc[category] = filtered;
        }
        return acc;
    }, {});

    const setUniqueAppPermission = (appName, status) => {
        setUniqueAppPermissions(prev => ({
            ...prev,
            [appName]: status
        }));

        setFormData(prev => {
            const newPermissions = [...(prev.unique_app_permissions || [])].filter(p => p.app_name !== appName);
            
            if (status !== 'pending') {
                newPermissions.push({
                    app_name: appName,
                    status: status,
                    granted_by: 'מנהל מערכת',
                    granted_at: new Date().toISOString(),
                    note: ''
                });
            }

            return {
                ...prev,
                unique_app_permissions: newPermissions
            };
        });
    };

    // פונקציה לבדיקת מגבלת קורסים
    const checkCoursesLimit = () => {
        if (!formData.limit_courses_for_this_customer) {
            return { isValid: true };
        }

        const activeCoursesCount = [
            ...(formData.allowed_apps || []),
            ...(formData.lifetime_courses || [])
        ].length;

        const maxCourses = formData.max_courses_for_this_customer || 10;

        if (activeCoursesCount > maxCourses) {
            return {
                isValid: false,
                message: `⚠️ לקוח זה מוגבל ל-${maxCourses} קורסים פעילים, אך יש לו ${activeCoursesCount} קורסים.\n\nהסר קורסים או שנה את ההגבלה.`,
                activeCount: activeCoursesCount,
                maxCount: maxCourses
            };
        }

        return { isValid: true };
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            >
                <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between z-10">
                    <h2 className="text-2xl font-bold text-gray-900">
                        {client ? `עריכת לקוח: ${client.full_name}` : 'לקוח חדש'}
                    </h2>
                    <Button onClick={onClose} variant="ghost" size="icon">
                        <X className="w-5 h-5" />
                    </Button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    <div className="bg-gray-50 rounded-lg p-4">
                        <h3 className="font-semibold mb-4 text-lg">פרטים בסיסיים</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* שם משתמש */}
                            <div>
                                <Label htmlFor="username">שם משתמש *</Label>
                                <Input
                                    id="username"
                                    value={formData.username}
                                    onChange={(e) => handleChange('username', e.target.value)}
                                    placeholder="username"
                                    required
                                    disabled={!!client}
                                />
                                {client && (
                                    <p className="text-xs text-gray-500 mt-1">לא ניתן לשנות שם משתמש</p>
                                )}
                            </div>

                            {/* סיסמה - 🔥 עכשיו תמיד ניתנת לעריכה ומציגה את הסיסמה האמיתית */}
                            <div>
                                <Label htmlFor="password">
                                    {client ? 'סיסמה (ניתנת לעריכה)' : 'סיסמה *'}
                                </Label>
                                <div className="relative">
                                    <Input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        value={formData.password}
                                        onChange={(e) => handleChange('password', e.target.value)}
                                        placeholder={client ? "הסיסמה הנוכחית" : "הזן סיסמה"}
                                        required={!client}
                                        className="pl-10"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                                        aria-label={showPassword ? "הסתר סיסמה" : "הצג סיסמה"}
                                    >
                                        {showPassword ? (
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                            </svg>
                                        ) : (
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">
                                    {client 
                                        ? '💡 זו הסיסמה שהלקוח הגדיר. ניתן לערוך אך לא חובה.' 
                                        : 'הסיסמה תישמר מוצפנת'}
                                </p>
                            </div>

                            <div>
                                <Label htmlFor="full_name">שם מלא *</Label>
                                <Input
                                    id="full_name"
                                    value={formData.full_name}
                                    onChange={(e) => handleChange('full_name', e.target.value)}
                                    required
                                />
                            </div>

                            <div>
                                <Label htmlFor="email">מייל *</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => handleChange('email', e.target.value)}
                                    required
                                />
                            </div>

                            <div>
                                <Label htmlFor="phone">טלפון *</Label>
                                <Input
                                    id="phone"
                                    type="tel"
                                    value={formData.phone}
                                    onChange={(e) => handleChange('phone', e.target.value)}
                                    required
                                />
                            </div>

                            <div>
                                <Label htmlFor="company">חברה</Label>
                                <Input
                                    id="company"
                                    value={formData.company}
                                    onChange={(e) => handleChange('company', e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-4">
                        <h3 className="font-semibold mb-4 text-lg">סטטוס ומנוי</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="status">סטטוס</Label>
                                <select
                                    id="status"
                                    value={formData.status}
                                    onChange={(e) => handleChange('status', e.target.value)}
                                    className="w-full h-10 px-3 py-2 text-sm bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                >
                                    {statusOptions.map(option => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>
                                <Badge className={`mt-2 ${statusOptions.find(o => o.value === formData.status)?.color || ''}`}>
                                    {statusOptions.find(o => o.value === formData.status)?.label || formData.status}
                                </Badge>
                            </div>

                            {/* סוג מנוי */}
                            <div>
                                <Label htmlFor="subscription_type">סוג מנוי *</Label>
                                <select
                                    id="subscription_type"
                                    value={formData.subscription_type || 'ללא'}
                                    onChange={(e) => handleChange('subscription_type', e.target.value)}
                                    className="w-full h-10 px-3 py-2 text-sm bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none"
                                    style={{ 
                                        backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                                        backgroundPosition: 'left 0.5rem center',
                                        backgroundRepeat: 'no-repeat',
                                        backgroundSize: '1.5em 1.5em',
                                        paddingLeft: '2.5rem'
                                    }}
                                >
                                    <option value="ללא">❌ ללא מנוי</option>
                                    <option value="active">✅ פעיל</option>
                                    <option value="lifetime">🌟 לכל החיים</option>
                                    <option value="purchased_courses">📚 קורסים קבועים</option>
                                    <option value="temp_lifetime">⏰ אורח ליומיים</option>
                                    <option value="monthly_basic">💎 תוכנית בסיס - 99₪</option>
                                    </select>
                                {formData.subscription_type === 'temp_lifetime' && (
                                    <p className="text-xs text-orange-600 mt-1 font-medium">
                                        ⏰ מנוי זמני - כל האפליקציות מוגדרות כ-TEMP עד תאריך הסיום
                                    </p>
                                )}
                                {formData.subscription_type === 'active' && (
                                    <p className="text-xs text-green-600 mt-1 font-medium">
                                        ✅ מנוי פעיל - גישה מלאה לפי ההרשאות שהוגדרו
                                    </p>
                                )}
                                {formData.subscription_type === 'lifetime' && (
                                    <p className="text-xs text-blue-600 mt-1 font-medium">
                                        🌟 גישה לכל החיים - ללא הגבלת זמן
                                    </p>
                                )}
                                {formData.subscription_type === 'purchased_courses' && (
                                   <p className="text-xs text-purple-600 mt-1 font-medium">
                                       📚 קורסים קבועים - גישה לקורסים ספציפיים שנרכשו
                                   </p>
                                )}
                                {formData.subscription_type === 'monthly_basic' && (
                                   <p className="text-xs text-amber-600 mt-1 font-medium">
                                       💎 תוכנית בסיס - בחירה של עד 10 קורסים מרשימה מוגדרת (99₪ לחודש)
                                   </p>
                                )}
                                </div>

                            <div>
                                <Label htmlFor="subscription_start_date">תאריך התחלת מנוי</Label>
                                <Input
                                    id="subscription_start_date"
                                    type="date"
                                    value={formData.subscription_start_date}
                                    onChange={(e) => handleChange('subscription_start_date', e.target.value)}
                                />
                            </div>

                            <div>
                                <Label htmlFor="subscription_end_date">תאריך סיום מנוי</Label>
                                <Input
                                    id="subscription_end_date"
                                    type="date"
                                    value={formData.subscription_end_date}
                                    onChange={(e) => handleChange('subscription_end_date', e.target.value)}
                                />
                            </div>

                            <div>
                                <Label htmlFor="monthly_fee">(₪) תשלום חודשי</Label>
                                <Input
                                    id="monthly_fee"
                                    type="number"
                                    value={formData.monthly_fee}
                                    onChange={(e) => handleChange('monthly_fee', parseFloat(e.target.value) || 0)}
                                />
                            </div>

                            <div>
                                <Label htmlFor="invoice_number">מספר חשבונית</Label>
                                <Input
                                    id="invoice_number"
                                    value={formData.invoice_number}
                                    onChange={(e) => handleChange('invoice_number', e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-3">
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

                        {/* 🔍 שדה חיפוש אפליקציות */}
                        <div className="mb-4">
                            <Input
                                type="text"
                                placeholder="🔍 חפש אפליקציה לפי שם..."
                                value={appSearchTerm}
                                onChange={(e) => setAppSearchTerm(e.target.value)}
                                className="w-full"
                            />
                        </div>

                        <div className="space-y-4 max-h-96 overflow-y-auto border rounded-lg p-4 bg-gray-50">
                            {Object.entries(filteredAppsByCategory).length > 0 ? (
                                Object.entries(filteredAppsByCategory).map(([category, categoryApps]) => (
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
                                ))
                            ) : (
                                <div className="text-center py-8 text-gray-500">
                                    {appSearchTerm ? 'לא נמצאו אפליקציות התואמות לחיפוש' : 'אין אפליקציות'}
                                </div>
                            )}
                        </div>

                        <div className="mt-3 bg-blue-50 border border-blue-200 rounded-lg p-3">
                            <p className="text-xs text-blue-800"><strong>💡 הסבר:</strong></p>
                            <ul className="text-xs text-blue-700 mt-1 space-y-1">
                                <li>• <strong>ללא</strong> - אין גישה לאפליקציה</li>
                                <li>• <strong>זמני</strong> - גישה תלויה במנוי הפעיל</li>
                                <li>• <strong>קבוע</strong> - גישה לכל החיים</li>
                            </ul>
                        </div>
                    </div>

                    {/* 🔷 אפליקציות ייחודיות - Premium/Restricted */}
                    {uniqueApps.length > 0 && (
                        <div className="mt-6">
                            <div className="flex items-center gap-2 mb-4">
                                <Label className="text-base font-bold">🔒 אפליקציות ייחודיות (דורשות אישור מנהל)</Label>
                                <span className="px-2 py-1 bg-orange-100 text-orange-800 text-xs font-medium rounded">
                                    {uniqueApps.length} אפליקציות
                                </span>
                            </div>

                            <div className="space-y-3 border rounded-lg p-4 bg-orange-50/30">
                                {uniqueApps.map((app) => (
                                    <div key={app.id} className="flex items-center justify-between bg-white p-4 rounded-lg border-2 border-orange-200 shadow-sm">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                                                <span className="text-xl">🔒</span>
                                            </div>
                                            <div>
                                                <div className="font-semibold text-gray-900">{app.name}</div>
                                                {app.description && (
                                                    <div className="text-xs text-gray-600 mt-0.5">{app.description}</div>
                                                )}
                                            </div>
                                        </div>
                                        
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setUniqueAppPermission(app.name, 'approved')}
                                                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                                                    uniqueAppPermissions[app.name] === 'approved'
                                                        ? 'bg-green-500 text-white shadow-lg scale-105'
                                                        : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-300'
                                                }`}
                                                title="לקוח זה יקבל גישה מלאה לאפליקציה"
                                            >
                                                ✅ מאושר
                                            </button>
                                            
                                            <button
                                                type="button"
                                                onClick={() => setUniqueAppPermission(app.name, 'denied')}
                                                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                                                    uniqueAppPermissions[app.name] === 'denied'
                                                        ? 'bg-red-500 text-white shadow-lg scale-105'
                                                        : 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-300'
                                                }`}
                                                title="גישה מוסרת/נדחית"
                                            >
                                                ❌ לא מאושר
                                            </button>
                                            
                                            <button
                                                type="button"
                                                onClick={() => setUniqueAppPermission(app.name, 'pending')}
                                                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                                                    uniqueAppPermissions[app.name] === 'pending' || !uniqueAppPermissions[app.name]
                                                        ? 'bg-orange-500 text-white shadow-lg scale-105'
                                                        : 'bg-orange-50 text-orange-700 hover:bg-orange-100 border border-orange-300'
                                                }`}
                                                title="ברירת מחדל - ממתין להחלטת מנהל"
                                            >
                                                ⏳ ממתין
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-3 bg-orange-50 border-2 border-orange-300 rounded-lg p-4">
                                <p className="text-xs text-orange-900 font-bold mb-2">🔐 מידע חשוב:</p>
                                <ul className="text-xs text-orange-800 space-y-1.5">
                                    <li>• <strong>מאושר (✅)</strong> - הלקוח יראה את האפליקציה ויוכל להיכנס אליה</li>
                                    <li>• <strong>לא מאושר (❌)</strong> - האפליקציה תהיה חסומה עבור לקוח זה</li>
                                    <li>• <strong>ממתין (⏳)</strong> - ברירת מחדל - האפליקציה לא תהיה זמינה</li>
                                    <li className="mt-2 pt-2 border-t border-orange-300">
                                        <strong>⚠️ חשוב:</strong> אפליקציות ייחודיות דורשות אישור מפורש - גם אם הלקוח מנוי פעיל!
                                    </li>
                                </ul>
                            </div>
                        </div>
                    )}

                    {/* 💎 תוכנית בסיס - בחירת 10 קורסים */}
                    {formData.subscription_type === 'monthly_basic' && (
                        <div className="bg-amber-50 rounded-lg p-4 border-2 border-amber-300">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="font-semibold text-lg text-amber-900 flex items-center gap-2">
                                    💎 בחירת קורסים לתוכנית בסיס
                                </h3>
                                <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                                    formData.basic_plan_courses.length === 10 
                                        ? 'bg-green-500 text-white' 
                                        : formData.basic_plan_courses.length > 10 
                                            ? 'bg-red-500 text-white'
                                            : 'bg-amber-500 text-white'
                                }`}>
                                    {formData.basic_plan_courses.length} / 10
                                </span>
                            </div>

                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                                <p className="text-xs text-blue-900 font-bold">📋 רשימת הקורסים הזמינים:</p>
                                <p className="text-xs text-blue-800 mt-1">בחר עד 10 קורסים מתוך הרשימה הבאה:</p>
                            </div>

                            <div className="space-y-2 max-h-80 overflow-y-auto">
                                {BASIC_PLAN_ALLOWED_COURSES.map((courseName) => {
                                    const isSelected = formData.basic_plan_courses.includes(courseName);
                                    const canSelect = formData.basic_plan_courses.length < 10 || isSelected;
                                    
                                    return (
                                        <div 
                                            key={courseName}
                                            className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${
                                                isSelected 
                                                    ? 'bg-green-100 border-green-400' 
                                                    : canSelect 
                                                        ? 'bg-white border-gray-200 hover:border-amber-400'
                                                        : 'bg-gray-100 border-gray-200 opacity-50 cursor-not-allowed'
                                            }`}
                                        >
                                            <input
                                                type="checkbox"
                                                id={`basic-course-${courseName}`}
                                                checked={isSelected}
                                                disabled={!canSelect}
                                                onChange={(e) => {
                                                    if (e.target.checked) {
                                                        if (formData.basic_plan_courses.length < 10) {
                                                            handleChange('basic_plan_courses', [...formData.basic_plan_courses, courseName]);
                                                        }
                                                    } else {
                                                        handleChange('basic_plan_courses', formData.basic_plan_courses.filter(c => c !== courseName));
                                                    }
                                                }}
                                                className="w-5 h-5 text-green-600 rounded"
                                            />
                                            <Label htmlFor={`basic-course-${courseName}`} className="flex-1 cursor-pointer font-medium">
                                                {courseName}
                                            </Label>
                                            {isSelected && <span className="text-green-600 font-bold">✓</span>}
                                        </div>
                                    );
                                })}
                            </div>

                            {formData.basic_plan_courses.length > 10 && (
                                <div className="bg-red-100 border-2 border-red-400 rounded p-3 mt-4">
                                    <p className="text-red-900 font-bold text-sm">
                                        ⚠️ חריגה ממגבלה!
                                    </p>
                                    <p className="text-red-800 text-xs mt-1">
                                        נבחרו {formData.basic_plan_courses.length} קורסים, אך המגבלה היא 10.
                                    </p>
                                    <p className="text-red-700 text-xs mt-1">
                                        הסר {formData.basic_plan_courses.length - 10} קורסים לפני השמירה.
                                    </p>
                                </div>
                            )}

                            <div className="bg-amber-100 border border-amber-300 rounded-lg p-3 mt-4">
                                <p className="text-xs text-amber-900 font-bold mb-1">💡 חשוב לדעת:</p>
                                <ul className="text-xs text-amber-800 space-y-1">
                                    <li>• הלקוח יראה רק את הקורסים שנבחרו כאן</li>
                                    <li>• כל שאר הקורסים יהיו נעולים</li>
                                    <li>• ניתן לשנות את הבחירה בכל עת</li>
                                    <li>• התוכנית כוללת מנוי חודשי של 99₪ (התחייבות לשנה)</li>
                                </ul>
                            </div>
                        </div>
                    )}

                    {/* 🔢 הגבלת קורסים ללקוח זה */}
                    <div className="bg-purple-50 rounded-lg p-4 border-2 border-purple-200">
                        <h3 className="font-semibold mb-4 text-lg text-purple-900">🔢 הגבלת מספר קורסים</h3>
                        <div className="space-y-4">
                            <div className="flex items-center gap-3">
                                <input
                                    type="checkbox"
                                    id="limit_courses"
                                    checked={formData.limit_courses_for_this_customer}
                                    onChange={(e) => handleChange('limit_courses_for_this_customer', e.target.checked)}
                                    className="w-5 h-5 text-purple-600 rounded"
                                />
                                <Label htmlFor="limit_courses" className="text-base font-semibold cursor-pointer">
                                    הגבל לקוח זה למספר מקסימלי של קורסים פעילים
                                </Label>
                            </div>

                            {formData.limit_courses_for_this_customer && (
                                <div>
                                    <Label htmlFor="max_courses">מספר מקסימלי של קורסים</Label>
                                    <Input
                                        id="max_courses"
                                        type="number"
                                        min="1"
                                        max="100"
                                        value={formData.max_courses_for_this_customer}
                                        onChange={(e) => handleChange('max_courses_for_this_customer', parseInt(e.target.value) || 10)}
                                        className="w-32"
                                    />
                                    <p className="text-xs text-purple-700 mt-2">
                                        ⚠️ לקוח זה יוכל לקבל מקסימום {formData.max_courses_for_this_customer} קורסים פעילים
                                    </p>
                                    
                                    {(() => {
                                        const activeCount = [
                                            ...(formData.allowed_apps || []),
                                            ...(formData.lifetime_courses || [])
                                        ].length;
                                        const maxCount = formData.max_courses_for_this_customer || 10;
                                        
                                        if (activeCount > maxCount) {
                                            return (
                                                <div className="bg-red-100 border-2 border-red-400 rounded p-3 mt-2">
                                                    <p className="text-red-900 font-bold text-sm">
                                                        ❌ חריגה ממגבלה!
                                                    </p>
                                                    <p className="text-red-800 text-xs mt-1">
                                                        ללקוח יש {activeCount} קורסים פעילים, אך המגבלה היא {maxCount}.
                                                    </p>
                                                    <p className="text-red-700 text-xs mt-1">
                                                        הסר {activeCount - maxCount} קורסים או הגדל את המגבלה.
                                                    </p>
                                                </div>
                                            );
                                        } else {
                                            return (
                                                <div className="bg-green-100 border border-green-300 rounded p-2 mt-2">
                                                    <p className="text-green-800 text-xs">
                                                        ✅ תקין: {activeCount} / {maxCount} קורסים פעילים
                                                    </p>
                                                </div>
                                            );
                                        }
                                    })()}
                                </div>
                            )}

                            <div className="bg-purple-100 border border-purple-300 rounded-lg p-3">
                                <p className="text-xs text-purple-900 font-bold mb-1">💡 מידע:</p>
                                <ul className="text-xs text-purple-800 space-y-1">
                                    <li>• הגבלה זו תחול רק על לקוח זה</li>
                                    <li>• המערכת תחסום אישור קורס נוסף מעבר למגבלה</li>
                                    <li>• ניתן לשנות את המגבלה בכל עת</li>
                                    <li>• קורסים קיימים לא יימחקו אוטומטית</li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    <div>
                        <Label htmlFor="admin_notes">הערות מנהל</Label>
                        <Textarea
                            id="admin_notes"
                            value={formData.admin_notes}
                            onChange={(e) => handleChange('admin_notes', e.target.value)}
                            rows={4}
                        />
                    </div>

                    <div>
                        <Label htmlFor="reference_image_url">קישור לתמונת אסמכתא</Label>
                        <Input
                            id="reference_image_url"
                            value={formData.reference_image_url}
                            onChange={(e) => handleChange('reference_image_url', e.target.value)}
                        />
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-4 border-t">
                        <Button type="button" onClick={onClose} variant="outline">
                            ביטול
                        </Button>
                        <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                            <Save className="w-4 h-4 ml-2" />
                            {client ? 'עדכן לקוח' : 'צור לקוח'}
                        </Button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
}