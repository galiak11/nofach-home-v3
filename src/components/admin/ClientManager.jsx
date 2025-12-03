import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Edit2, Trash2, Loader2, Calendar, Eye, CheckSquare, X, Lock, AlertTriangle } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import ClientForm from './ClientForm';
import BulkActions from './BulkActions';
import CoursePermissionsManager from './CoursePermissionsManager';

export default function ClientManager({ 
    setMessage, 
    setErrorMessage, 
    clearMessages
}) {
    const [clients, setClients] = useState([]);
    const [filteredClients, setFilteredClients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    
    // 🔥 שינוי: סינונים כמערכים (Multi-Select)
    const [selectedStatuses, setSelectedStatuses] = useState([]);
    const [selectedTypes, setSelectedTypes] = useState([]);
    
    // 🔥 שינוי: שדות חיפוש פנימי בתפריטים
    const [statusSearchTerm, setStatusSearchTerm] = useState('');
    const [typeSearchTerm, setTypeSearchTerm] = useState('');
    
    // 🔥 שינוי: מצב פתיחה/סגירה של התפריטים
    const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
    const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);

    const statusDropdownRef = useRef(null);
    const typeDropdownRef = useRef(null);
    
    const [showClientForm, setShowClientForm] = useState(false);
    const [editingClient, setEditingClient] = useState(null);
    const [selectedClients, setSelectedClients] = useState([]);
    const [showBulkActions, setShowBulkActions] = useState(false);
    const [showCoursePermissions, setShowCoursePermissions] = useState(false);
    const [viewingClient, setViewingClient] = useState(null);

    // 🔥 NEW: Password Management States
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [selectedClientForPassword, setSelectedClientForPassword] = useState(null);
    const [passwordAction, setPasswordAction] = useState(''); // 'set_new', 'generate_temp', 'send_reset'
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [generatedTempPassword, setGeneratedTempPassword] = useState('');
    const [showGeneratedPassword, setShowGeneratedPassword] = useState(false);
    const [forcePasswordChange, setForcePasswordChange] = useState(false);

    // 🔥 הגדרת הערכים המדויקים לפי האפיון - 3 סטטוסים בלבד
    // Note: These are options for the filter UI, not necessarily an exhaustive list of all possible backend values.
    // The getStatusBadge and getSubscriptionBadge functions handle all possible values from the backend.
    const STATUS_OPTIONS = [
        { value: 'active', label: 'פעיל' },
        { value: 'inactive', label: 'לא פעיל' },
        { value: 'pending', label: 'ממתין' }
    ];

    // 🔥 הגדרת הערכים המדויקים לפי האפיון - 7 סוגים בלבד
    const TYPE_OPTIONS = [
        { value: 'inactive', label: 'לא פעיל' },
        { value: 'active', label: 'פעיל' },
        { value: 'subscriber', label: 'מנוי' },
        { value: 'purchased_courses', label: 'קורסים קבועים' },
        { value: 'temp_courses', label: 'קורסים זמניים' },
        { value: 'lifetime', label: 'רכישה לצמיתות' },
        { value: 'temp_lifetime', label: 'אורח זמני' },
        { value: 'monthly_basic', label: 'תוכנית בסיס 99₪' }
    ];

    // 🔥 שמירה והחזרה מ-localStorage ו-URL
    useEffect(() => {
        // טעינה מ-localStorage
        const savedStatuses = localStorage.getItem('clientManager_selectedStatuses');
        const savedTypes = localStorage.getItem('clientManager_selectedTypes');
        
        let initialStatuses = [];
        let initialTypes = [];

        if (savedStatuses) {
            try {
                initialStatuses = JSON.parse(savedStatuses);
            } catch (e) {
                console.error("Error parsing saved statuses from localStorage", e);
            }
        }
        
        if (savedTypes) {
            try {
                initialTypes = JSON.parse(savedTypes);
            } catch (e) {
                console.error("Error parsing saved types from localStorage", e);
            }
        }

        // טעינה מ-URL (עדיפות ל-URL על פני localStorage)
        const params = new URLSearchParams(window.location.search);
        const urlStatuses = params.get('statuses');
        const urlTypes = params.get('types');
        
        if (urlStatuses) {
            try {
                initialStatuses = urlStatuses.split(',');
            } catch (e) {
                console.error("Error parsing statuses from URL", e);
            }
        }
        
        if (urlTypes) {
            try {
                initialTypes = urlTypes.split(',');
            } catch (e) {
                console.error("Error parsing types from URL", e);
            }
        }

        setSelectedStatuses(initialStatuses);
        setSelectedTypes(initialTypes);

    }, []); // Empty dependency array means this runs once on mount

    // 🔥 עדכון localStorage ו-URL בכל שינוי
    useEffect(() => {
        // שמירה ל-localStorage
        localStorage.setItem('clientManager_selectedStatuses', JSON.stringify(selectedStatuses));
        localStorage.setItem('clientManager_selectedTypes', JSON.stringify(selectedTypes));

        // עדכון URL
        const params = new URLSearchParams(window.location.search);
        
        if (selectedStatuses.length > 0) {
            params.set('statuses', selectedStatuses.join(','));
        } else {
            params.delete('statuses');
        }
        
        if (selectedTypes.length > 0) {
            params.set('types', selectedTypes.join(','));
        } else {
            params.delete('types');
        }

        const newUrl = params.toString() ? `${window.location.pathname}?${params.toString()}` : window.location.pathname;
        window.history.replaceState({}, '', newUrl);
    }, [selectedStatuses, selectedTypes]); // Run when selectedStatuses or selectedTypes change

    // Effect to handle clicks outside the dropdowns
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (statusDropdownRef.current && !statusDropdownRef.current.contains(event.target)) {
                setIsStatusDropdownOpen(false);
                setStatusSearchTerm(''); // Clear search when closing
            }
            if (typeDropdownRef.current && !typeDropdownRef.current.contains(event.target)) {
                setIsTypeDropdownOpen(false);
                setTypeSearchTerm(''); // Clear search when closing
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const loadClients = async () => {
        try {
            setLoading(true);
            const clientsList = await base44.entities.Client.list('-created_date');
            setClients(clientsList || []);
        } catch (error) {
            console.error('Error loading clients:', error);
            setClients([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadClients();
    }, []);

    useEffect(() => {
        filterClients();
    }, [clients, searchTerm, selectedStatuses, selectedTypes]);

    const filterClients = () => {
        let filtered = [...clients];

        // סינון לפי חיפוש
        if (searchTerm && searchTerm.trim()) {
            const search = searchTerm.toLowerCase().trim();
            filtered = filtered.filter(client =>
                client.full_name?.toLowerCase().includes(search) ||
                client.username?.toLowerCase().includes(search) ||
                client.phone?.includes(search) ||
                client.email?.toLowerCase().includes(search)
            );
        }

        // 🔥 סינון לפי סטטוסים נבחרים
        if (selectedStatuses.length > 0) {
            filtered = filtered.filter(client => 
                selectedStatuses.includes(client.status)
            );
        }

        // 🔥 סינון לפי סוגים נבחרים
        if (selectedTypes.length > 0) {
            filtered = filtered.filter(client => 
                selectedTypes.includes(client.subscription_type)
            );
        }

        setFilteredClients(filtered);
    };

    // 🔥 פונקציות Toggle לבחירה מרובה
    const toggleStatus = (status) => {
        setSelectedStatuses(prev => 
            prev.includes(status) 
                ? prev.filter(s => s !== status)
                : [...prev, status]
        );
    };

    const toggleType = (type) => {
        setSelectedTypes(prev => 
            prev.includes(type) 
                ? prev.filter(t => t !== type)
                : [...prev, type]
        );
    };

    const handleEditClick = (client, e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        setEditingClient(client);
        setShowClientForm(true);
    };

    const handleViewClient = (client, e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        setViewingClient(client);
        setShowCoursePermissions(true);
    };

    const handleCloseForm = () => {
        setShowClientForm(false);
        setEditingClient(null);
    };

    const handleCloseCoursePermissions = () => {
        setShowCoursePermissions(false);
        setViewingClient(null);
    };

    const handleSaveClient = async (clientData) => {
        try {
            clearMessages();

            if (editingClient) {
                await base44.entities.Client.update(editingClient.id, clientData);
                setMessage(`✅ לקוח "${clientData.full_name}" עודכן בהצלחה!`);
            } else {
                await base44.entities.Client.create(clientData);
                setMessage(`✅ לקוח "${clientData.full_name}" נוצר בהצלחה!`);
            }

            handleCloseForm();
            await loadClients();
        } catch (error) {
            console.error('Error saving client:', error);
            setErrorMessage(`❌ שגיאה בשמירת לקוח: ${error.message}`);
        }
    };

    const handleDeleteClient = async (client, e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }

        if (!confirm(`❓ האם אתה בטוח שברצונך למחוק את הלקוח "${client.full_name}"?\n\nפעולה זו בלתי הפיכה!`)) {
            return;
        }

        try {
            clearMessages();
            await base44.entities.Client.delete(client.id);
            setMessage(`✅ לקוח "${client.full_name}" נמחק בהצלחה`);
            await loadClients();
        } catch (error) {
            console.error('Error deleting client:', error);
            setErrorMessage(`❌ שגיאה במחיקת לקוח: ${error.message}`);
        }
    };

    const handleNewClient = () => {
        setEditingClient(null);
        setShowClientForm(true);
    };

    const handleExtend5Months = async (client) => {
        // 🔥 חלון אישור לפי האפיון
        const confirmMsg = `לאשר ללקוח ${client.full_name} מנוי פעיל ל-5 חודשים מהיום?`;
        
        if (!window.confirm(confirmMsg)) {
            return;
        }

        try {
            clearMessages();
            
            // 🔥 חישוב תאריכים - 5 חודשים מהיום
            const startDate = new Date();
            const endDate = new Date();
            endDate.setMonth(endDate.getMonth() + 5);

            // 🔥 עדכון הלקוח לפי האפיון המדויק
            await base44.entities.Client.update(client.id, {
                status: 'active',
                subscription_type: 'five_months_plan',
                subscription_start_date: startDate.toISOString(),
                subscription_end_date: endDate.toISOString()
            });

            // 🔥 רישום בלוג (אם קיימת טבלת לוג - נרשום)
            try {
                // ניסיון לרשום לוג - אם הטבלה קיימת
                await base44.entities.MembershipLog?.create({
                    client_id: client.id,
                    client_name: client.full_name,
                    action: '+5 חודשים',
                    membership_type: 'five_months_plan',
                    membership_start: startDate.toISOString(),
                    membership_end: endDate.toISOString(),
                    performed_by: 'admin',
                    performed_at: startDate.toISOString()
                });
            } catch (logError) {
                // אם אין טבלת לוג - לא נורא, ממשיכים
                console.log('Log table not found, skipping log entry:', logError);
            }

            setMessage(`✅ הלקוח ${client.full_name} עודכן ל"מנוי 5 חודשים" בהצלחה!\n\n📅 תאריך התחלה: ${startDate.toLocaleDateString('he-IL')}\n📅 תאריך סיום: ${endDate.toLocaleDateString('he-IL')}`);
            
            // 🔥 עדכון מיידי של התצוגה
            await loadClients();
        } catch (error) {
            console.error('Error extending subscription:', error);
            setErrorMessage(`❌ שגיאה בהארכת מנוי: ${error.message}`);
        }
    };

    const toggleClientSelection = (clientId) => {
        setSelectedClients(prev =>
            prev.includes(clientId)
                ? prev.filter(id => id !== clientId)
                : [...prev, clientId]
        );
    };

    const toggleAllClients = () => {
        if (selectedClients.length === filteredClients.length) {
            setSelectedClients([]);
        } else {
            setSelectedClients(filteredClients.map(c => c.id));
        }
    };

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
            five_months_plan: <Badge className="bg-purple-500">📅 מנוי 5 חודשים</Badge>,
            subscriber: <Badge className="bg-green-500">✅ מנוי</Badge>,
            purchased_courses: <Badge className="bg-blue-500">📚 קורסים</Badge>,
            annual_350: <Badge className="bg-purple-500">💎 שנתי 350</Badge>,
            temp_courses: <Badge className="bg-orange-500">📚 זמניים</Badge>,
            temp_lifetime: <Badge className="bg-pink-500">✨ אורח זמני</Badge>,
            trial_2_days: <Badge className="bg-cyan-500">🎁 ניסיון יומיים</Badge>,
            monthly_basic: <Badge className="bg-amber-500">💎 בסיס 99₪</Badge>,
            'ללא': <Badge variant="outline">ללא</Badge>
        };
        return badges[type] || <Badge variant="outline">{type}</Badge>;
    };

    // 🔥 NEW: Password Management Functions
    const generateStrongPassword = () => {
        const length = 14;
        const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
        let password = "";
        
        // Ensure at least one of each type
        password += "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[Math.floor(Math.random() * 26)];
        password += "abcdefghijklmnopqrstuvwxyz"[Math.floor(Math.random() * 26)];
        password += "0123456789"[Math.floor(Math.random() * 10)];
        password += "!@#$%^&*"[Math.floor(Math.random() * 8)];
        
        for (let i = password.length; i < length; i++) {
            password += charset[Math.floor(Math.random() * charset.length)];
        }
        
        // Shuffle
        return password.split('').sort(() => Math.random() - 0.5).join('');
    };

    const handleOpenPasswordModal = (client, action) => {
        setSelectedClientForPassword(client);
        setPasswordAction(action);
        setNewPassword('');
        setConfirmPassword('');
        setGeneratedTempPassword('');
        setShowGeneratedPassword(false);
        setForcePasswordChange(false);
        setShowPasswordModal(true);
        clearMessages();
    };

    const handleGenerateTempPassword = () => {
        const tempPass = generateStrongPassword();
        setGeneratedTempPassword(tempPass);
        setShowGeneratedPassword(true);
        setForcePasswordChange(true); // Auto-enable forced change
    };

    const handleSetNewPassword = async () => {
        try {
            if (!newPassword || !confirmPassword) {
                setErrorMessage('יש למלא את שני שדות הסיסמה');
                return;
            }

            if (newPassword !== confirmPassword) {
                setErrorMessage('הסיסמאות אינן תואמות');
                return;
            }

            if (newPassword.length < 8) {
                setErrorMessage('הסיסמה חייבת להיות לפחות 8 תווים');
                return;
            }
            clearMessages();
            await base44.entities.Client.update(selectedClientForPassword.id, {
                password: newPassword,
                force_password_change: forcePasswordChange
            });

            setMessage(`✅ סיסמה חדשה נקבעה בהצלחה ללקוח ${selectedClientForPassword.full_name}`);
            setShowPasswordModal(false);
            loadClients();

            // Send notification to admin
            await base44.integrations.Core.SendEmail({
                to: 'merkaznofah@gmail.com',
                subject: `🔐 סיסמה שונתה ללקוח - ${selectedClientForPassword.full_name}`,
                body: `
סיסמה חדשה נקבעה ללקוח:
שם: ${selectedClientForPassword.full_name}
מייל: ${selectedClientForPassword.email}
טלפון: ${selectedClientForPassword.phone}
${forcePasswordChange ? '⚠️ הלקוח יידרש לשנות את הסיסמה בכניסה הבאה' : ''}
                `.trim()
            });
        } catch (error) {
            console.error('Error setting password:', error);
            setErrorMessage(`❌ שגיאה בקביעת הסיסמה: ${error.message}`);
        }
    };

    const handleSaveTempPassword = async () => {
        try {
            if (!generatedTempPassword) {
                setErrorMessage('אין סיסמה זמנית לשמירה');
                return;
            }
            clearMessages();
            await base44.entities.Client.update(selectedClientForPassword.id, {
                password: generatedTempPassword,
                force_password_change: true
            });

            setMessage(`✅ סיסמה זמנית נשמרה בהצלחה. הסיסמה הוצגה פעם אחת בלבד ולא ניתן לראות אותה שוב.`);
            setShowPasswordModal(false);
            loadClients();

            // Send to client if email exists
            if (selectedClientForPassword.email) {
                await base44.integrations.Core.SendEmail({
                    to: selectedClientForPassword.email,
                    subject: '🔐 סיסמה זמנית חדשה - מרכז נופך',
                    body: `
שלום ${selectedClientForPassword.full_name},

קיבלת סיסמה זמנית חדשה למערכת מרכז נופך.

⚠️ **חשוב**: בכניסה הראשונה תתבקש לשנות את הסיסמה לסיסמה אישית שלך.

📧 שם משתמש: ${selectedClientForPassword.username}
🔑 סיסמה זמנית: ${generatedTempPassword}

🔗 קישור לכניסה: ${window.location.origin}/AppPlatform

בברכה,
מרכז נופך
                    `.trim()
                });
            }

            // Notify admin
            await base44.integrations.Core.SendEmail({
                to: 'merkaznofah@gmail.com',
                subject: `🔐 סיסמה זמנית נוצרה ללקוח - ${selectedClientForPassword.full_name}`,
                body: `
סיסמה זמנית נוצרה ללקוח:
שם: ${selectedClientForPassword.full_name}
מייל: ${selectedClientForPassword.email}
טלפון: ${selectedClientForPassword.phone}
${selectedClientForPassword.email ? '✅ הסיסמה נשלחה ללקוח במייל' : '⚠️ אין מייל ללקוח - יש לשלוח את הסיסמה באופן ידני'}
                `.trim()
            });
        } catch (error) {
            console.error('Error saving temp password:', error);
            setErrorMessage(`❌ שגיאה בשמירת הסיסמה הזמנית: ${error.message}`);
        }
    };

    const handleSendResetLink = async () => {
        try {
            if (!selectedClientForPassword.email) {
                setErrorMessage('אין כתובת מייל ללקוח זה. אנא הוסף מייל תחילה.');
                return;
            }
            clearMessages();
            const resetToken = `${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
            const resetTokenExpiry = new Date();
            resetTokenExpiry.setHours(resetTokenExpiry.getHours() + 24);

            await base44.entities.Client.update(selectedClientForPassword.id, {
                reset_token: resetToken,
                reset_token_expiry: resetTokenExpiry.toISOString()
            });

            const resetUrl = `${window.location.origin}/reset-password?token=${resetToken}`; // Changed to lowercase for consistency

            // Send to client
            await base44.integrations.Core.SendEmail({
                to: selectedClientForPassword.email,
                subject: '🔑 איפוס סיסמה - מרכז נופך',
                body: `
שלום ${selectedClientForPassword.full_name},

קיבלת בקשה לאיפוס סיסמה במערכת מרכז נופך.

🔗 לחץ על הקישור הבא לאיפוס הסיסמה:
${resetUrl}

⏰ הקישור תקף ל-24 שעות בלבד.

אם לא ביקשת איפוס סיסמה, התעלם ממייל זה.

בברכה,
מרכז נופך
                `.trim()
            });

            // Notify admin
            await base44.integrations.Core.SendEmail({
                to: 'merkaznofah@gmail.com',
                subject: `🔐 קישור איפוס סיסמה נשלח - ${selectedClientForPassword.full_name}`,
                body: `
קישור איפוס סיסמה נשלח ללקוח:
שם: ${selectedClientForPassword.full_name}
מייל: ${selectedClientForPassword.email}
טלפון: ${selectedClientForPassword.phone}

קישור: ${resetUrl}
תוקף: 24 שעות
                `.trim()
            });

            setMessage(`✅ קישור איפוס סיסמה נשלח בהצלחה ל-${selectedClientForPassword.email}`);
            setShowPasswordModal(false);
        } catch (error) {
            console.error('Error sending reset link:', error);
            setErrorMessage(`❌ שגיאה בשליחת קישור האיפוס: ${error.message}`);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center p-12">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
        );
    }

    // 🔥 סינון אופציות לפי חיפוש פנימי
    const filteredStatusOptions = STATUS_OPTIONS.filter(opt =>
        opt.label.toLowerCase().includes(statusSearchTerm.toLowerCase())
    );

    const filteredTypeOptions = TYPE_OPTIONS.filter(opt =>
        opt.label.toLowerCase().includes(typeSearchTerm.toLowerCase())
    );

    return (
        <div className="space-y-4">
            {/* כותרת וכפתורים */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-semibold">ניהול לקוחות ({filteredClients.length})</h3>
                    <p className="text-sm text-gray-600">סה"כ {clients.length} לקוחות במערכת</p>
                </div>
                <div className="flex gap-2">
                    {selectedClients.length > 0 && (
                        <Button
                            onClick={() => setShowBulkActions(true)}
                            variant="outline"
                            size="sm"
                        >
                            <CheckSquare className="w-4 h-4 mr-2" />
                            פעולות על {selectedClients.length} נבחרים
                        </Button>
                    )}
                    <Button
                        onClick={handleNewClient}
                        className="bg-blue-600 hover:bg-blue-700"
                        size="sm"
                    >
                        <Plus className="w-4 h-4 mr-2" />
                        לקוח חדש
                    </Button>
                </div>
            </div>

            {/* 🔥 חיפוש וסינון - Multi-Select מותאם אישית עם תצוגה סגורה */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* חיפוש כללי */}
                <div className="relative">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="חפש לקוח..."
                        className="pr-10"
                    />
                </div>

                {/* 🔥 סינון סטטוסים - Multi-Select עם תצוגה סגורה */}
                <div className="relative" ref={statusDropdownRef}>
                    <div 
                        onClick={() => setIsStatusDropdownOpen(!isStatusDropdownOpen)}
                        className="border rounded-md p-2 bg-white min-h-[40px] cursor-pointer hover:border-gray-400 transition-colors flex items-center justify-between"
                    >
                        <div className="flex flex-wrap gap-1 flex-1">
                            {selectedStatuses.length === 0 ? (
                                <span className="text-gray-400 text-sm">כל הסטטוסים</span>
                            ) : (
                                selectedStatuses.map(status => {
                                    const option = STATUS_OPTIONS.find(o => o.value === status);
                                    return option ? (
                                        <Badge key={status} className="bg-blue-500 text-white text-xs">
                                            {option.label}
                                        </Badge>
                                    ) : null;
                                })
                            )}
                        </div>
                        <div className="text-gray-400 ml-2">▼</div>
                    </div>
                    
                    {/* Dropdown */}
                    {isStatusDropdownOpen && (
                        <div className="absolute z-50 top-full mt-1 left-0 right-0 bg-white border rounded-md shadow-lg max-h-64 overflow-hidden">
                            <div className="p-2 border-b">
                                <Input
                                    value={statusSearchTerm}
                                    onChange={(e) => setStatusSearchTerm(e.target.value)}
                                    placeholder="חפש סטטוס..."
                                    className="text-sm h-8"
                                    onClick={(e) => e.stopPropagation()}
                                />
                            </div>
                            <div className="max-h-48 overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                                {filteredStatusOptions.map(option => (
                                    <label 
                                        key={option.value}
                                        className="flex items-center gap-2 p-2 hover:bg-gray-100 cursor-pointer rounded"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={selectedStatuses.includes(option.value)}
                                            onChange={() => toggleStatus(option.value)}
                                            className="rounded"
                                        />
                                        <span className="text-sm">{option.label}</span>
                                    </label>
                                ))}
                                {filteredStatusOptions.length === 0 && (
                                    <div className="text-center text-gray-500 text-sm py-2">
                                        לא נמצאו תוצאות
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* 🔥 סינון סוגים - Multi-Select עם תצוגה סגורה */}
                <div className="relative" ref={typeDropdownRef}>
                    <div 
                        onClick={() => setIsTypeDropdownOpen(!isTypeDropdownOpen)}
                        className="border rounded-md p-2 bg-white min-h-[40px] cursor-pointer hover:border-gray-400 transition-colors flex items-center justify-between"
                    >
                        <div className="flex flex-wrap gap-1 flex-1">
                            {selectedTypes.length === 0 ? (
                                <span className="text-gray-400 text-sm">כל הסוגים</span>
                            ) : (
                                selectedTypes.map(type => {
                                    const option = TYPE_OPTIONS.find(o => o.value === type);
                                    return option ? (
                                        <Badge key={type} className="bg-green-500 text-white text-xs">
                                            {option.label}
                                        </Badge>
                                    ) : null;
                                })
                            )}
                        </div>
                        <div className="text-gray-400 ml-2">▼</div>
                    </div>
                    
                    {/* Dropdown */}
                    {isTypeDropdownOpen && (
                        <div className="absolute z-50 top-full mt-1 left-0 right-0 bg-white border rounded-md shadow-lg max-h-64 overflow-hidden">
                            <div className="p-2 border-b">
                                <Input
                                    value={typeSearchTerm}
                                    onChange={(e) => setTypeSearchTerm(e.target.value)}
                                    placeholder="חפש סוג..."
                                    className="text-sm h-8"
                                    onClick={(e) => e.stopPropagation()}
                                />
                            </div>
                            <div className="max-h-48 overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                                {filteredTypeOptions.map(option => (
                                    <label 
                                        key={option.value}
                                        className="flex items-center gap-2 p-2 hover:bg-gray-100 cursor-pointer rounded"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={selectedTypes.includes(option.value)}
                                            onChange={() => toggleType(option.value)}
                                            className="rounded"
                                        />
                                        <span className="text-sm">{option.label}</span>
                                    </label>
                                ))}
                                {filteredTypeOptions.length === 0 && (
                                    <div className="text-center text-gray-500 text-sm py-2">
                                        לא נמצאו תוצאות
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* טבלת לקוחות */}
            <div className="border rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 border-b">
                            <tr>
                                <th className="p-3 text-right">
                                    <input
                                        type="checkbox"
                                        checked={selectedClients.length > 0 && selectedClients.length === filteredClients.length}
                                        onChange={toggleAllClients}
                                        className="rounded"
                                    />
                                </th>
                                <th className="p-3 text-right text-sm font-semibold">שם מלא</th>
                                <th className="p-3 text-right text-sm font-semibold">משתמש</th>
                                <th className="p-3 text-right text-sm font-semibold">טלפון</th>
                                <th className="p-3 text-right text-sm font-semibold">מנוי</th>
                                <th className="p-3 text-right text-sm font-semibold">סטטוס</th>
                                <th className="p-3 text-right text-sm font-semibold">הערות</th>
                                <th className="p-3 text-right text-sm font-semibold">פעולות</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredClients.map((client) => (
                                <tr key={client.id} className="border-b hover:bg-gray-50 transition-colors">
                                    <td className="p-3">
                                        <input
                                            type="checkbox"
                                            checked={selectedClients.includes(client.id)}
                                            onChange={() => toggleClientSelection(client.id)}
                                            className="rounded"
                                        />
                                    </td>
                                    <td className="p-3">
                                        <div className="font-medium">{client.full_name}</div>
                                        <div className="text-sm text-gray-500">{client.email}</div>
                                    </td>
                                    <td className="p-3 text-sm">{client.username}</td>
                                    <td className="p-3 text-sm">{client.phone}</td>
                                    <td className="p-3">{getSubscriptionBadge(client.subscription_type)}</td>
                                    <td className="p-3">{getStatusBadge(client.status)}</td>
                                    <td className="p-3">
                                        <div className="text-xs text-gray-600 max-w-xs">
                                            {client.admin_notes && (
                                                <div className="mb-1">
                                                    <span className="font-semibold">מנהל:</span> {client.admin_notes.slice(0, 50)}{client.admin_notes.length > 50 ? '...' : ''}
                                                </div>
                                            )}
                                            {client.trial_notes_employee && (
                                                <div>
                                                    <span className="font-semibold">עובד:</span> {client.trial_notes_employee.slice(0, 50)}{client.trial_notes_employee.length > 50 ? '...' : ''}
                                                </div>
                                            )}
                                            {!client.admin_notes && !client.trial_notes_employee && (
                                                <span className="text-gray-400">אין הערות</span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="p-3">
                                        <div className="flex gap-2">
                                            <Button
                                                onClick={(e) => handleViewClient(client, e)}
                                                variant="ghost"
                                                size="icon"
                                                title="צפה בהרשאות"
                                            >
                                                <Eye className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                onClick={(e) => handleEditClick(client, e)}
                                                variant="ghost"
                                                size="icon"
                                                title="ערוך"
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                onClick={(e) => handleOpenPasswordModal(client, 'set_new')}
                                                variant="ghost"
                                                size="icon"
                                                title="נהל סיסמה"
                                            >
                                                <Lock className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                onClick={(e) => handleDeleteClient(client, e)}
                                                variant="ghost"
                                                size="icon"
                                                title="מחק"
                                            >
                                                <Trash2 className="w-4 h-4 text-red-600" />
                                            </Button>
                                            {/* 🔥 כפתור +5 - מופיע תמיד, לא רק ללא lifetime */}
                                            <Button
                                                onClick={() => handleExtend5Months(client)}
                                                variant="outline"
                                                size="sm"
                                                title="הארך 5 חודשים"
                                                className="bg-purple-50 hover:bg-purple-100 border-purple-300"
                                            >
                                                <Calendar className="w-3 h-3 mr-1" />
                                                +5
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {filteredClients.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                    {searchTerm || selectedStatuses.length > 0 || selectedTypes.length > 0
                        ? 'לא נמצאו לקוחות התואמים את החיפוש'
                        : 'אין עדיין לקוחות במערכת'}
                </div>
            )}

            {/* מודלים */}
            <AnimatePresence>
                {showClientForm && (
                    <ClientForm
                        client={editingClient}
                        onSave={handleSaveClient}
                        onClose={handleCloseForm}
                    />
                )}

                {showCoursePermissions && viewingClient && (
                    <CoursePermissionsManager
                        client={viewingClient}
                        onClose={handleCloseCoursePermissions}
                        onSave={async (updatedClient) => {
                            await handleSaveClient(updatedClient);
                            handleCloseCoursePermissions();
                        }}
                    />
                )}

                {showBulkActions && (
                    <BulkActions
                        selectedClientIds={selectedClients}
                        allClients={clients}
                        onClose={() => {
                            setShowBulkActions(false);
                            setSelectedClients([]);
                        }}
                        onComplete={async () => {
                            await loadClients();
                            setShowBulkActions(false);
                            setSelectedClients([]);
                        }}
                        setMessage={setMessage}
                        setErrorMessage={setErrorMessage}
                    />
                )}

                {/* 🔥 Password Management Modal */}
                {showPasswordModal && selectedClientForPassword && (
                    <div className="fixed inset-0 bg-black/50 z-[300] flex items-center justify-center p-4" onClick={() => setShowPasswordModal(false)}>
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
                        >
                            <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-6 rounded-t-xl">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="text-2xl font-bold flex items-center gap-2">
                                            <Lock className="w-6 h-6" />
                                            אבטחת חשבון
                                        </h3>
                                        <p className="text-purple-100 mt-1">
                                            {selectedClientForPassword.full_name} - {selectedClientForPassword.username}
                                        </p>
                                    </div>
                                    <button onClick={() => setShowPasswordModal(false)} className="text-white hover:bg-white/20 p-2 rounded-lg">
                                        <X className="w-6 h-6" />
                                    </button>
                                </div>
                            </div>

                            <div className="p-6 space-y-6">
                                {/* Info Cards */}
                                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                                    <div className="flex items-start gap-3">
                                        <AlertTriangle className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
                                        <div>
                                            <p className="font-semibold text-yellow-900">לידיעתך</p>
                                            <p className="text-sm text-yellow-800 mt-1">
                                                מטעמי אבטחה, לא ניתן לצפות בסיסמה הקיימת של הלקוח.
                                                <br />
                                                ניתן רק לקבוע סיסמה חדשה או לשלוח קישור איפוס.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Action Tabs */}
                                <div className="flex gap-2 border-b">
                                    <button
                                        onClick={() => { setPasswordAction('set_new'); clearMessages(); }}
                                        className={`px-4 py-2 font-medium border-b-2 transition-colors ${
                                            passwordAction === 'set_new'
                                                ? 'border-purple-600 text-purple-600'
                                                : 'border-transparent text-gray-600 hover:text-gray-900'
                                        }`}
                                    >
                                        🔐 קבע סיסמה חדשה
                                    </button>
                                    <button
                                        onClick={() => { setPasswordAction('generate_temp'); clearMessages(); }}
                                        className={`px-4 py-2 font-medium border-b-2 transition-colors ${
                                            passwordAction === 'generate_temp'
                                                ? 'border-purple-600 text-purple-600'
                                                : 'border-transparent text-gray-600 hover:text-gray-900'
                                        }`}
                                    >
                                        🎲 סיסמה זמנית
                                    </button>
                                    <button
                                        onClick={() => { setPasswordAction('send_reset'); clearMessages(); }}
                                        className={`px-4 py-2 font-medium border-b-2 transition-colors ${
                                            passwordAction === 'send_reset'
                                                ? 'border-purple-600 text-purple-600'
                                                : 'border-transparent text-gray-600 hover:text-gray-900'
                                        }`}
                                    >
                                        📧 שלח קישור איפוס
                                    </button>
                                </div>

                                {/* Set New Password */}
                                {passwordAction === 'set_new' && (
                                    <div className="space-y-4 pt-4">
                                        <h4 className="font-semibold text-lg">קביעת סיסמה חדשה</h4>
                                        <div className="space-y-3">
                                            <div>
                                                <Label htmlFor="new-password">סיסמה חדשה *</Label>
                                                <Input
                                                    id="new-password"
                                                    type="password"
                                                    value={newPassword}
                                                    onChange={(e) => setNewPassword(e.target.value)}
                                                    placeholder="לפחות 8 תווים"
                                                />
                                            </div>
                                            <div>
                                                <Label htmlFor="confirm-password">אימות סיסמה *</Label>
                                                <Input
                                                    id="confirm-password"
                                                    type="password"
                                                    value={confirmPassword}
                                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                                    placeholder="הזן שוב את הסיסמה"
                                                />
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="checkbox"
                                                    id="force-change"
                                                    checked={forcePasswordChange}
                                                    onChange={(e) => setForcePasswordChange(e.target.checked)}
                                                    className="rounded"
                                                />
                                                <Label htmlFor="force-change" className="cursor-pointer">
                                                    🔒 כפה על הלקוח לשנות את הסיסמה בכניסה הבאה
                                                </Label>
                                            </div>
                                        </div>
                                        <Button 
                                            onClick={handleSetNewPassword} 
                                            className="w-full bg-purple-600 hover:bg-purple-700"
                                            disabled={!newPassword || !confirmPassword || newPassword !== confirmPassword || newPassword.length < 8}
                                        >
                                            💾 שמור סיסמה חדשה
                                        </Button>
                                    </div>
                                )}

                                {/* Generate Temp Password */}
                                {passwordAction === 'generate_temp' && (
                                    <div className="space-y-4 pt-4">
                                        <h4 className="font-semibold text-lg">יצירת סיסמה זמנית</h4>
                                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                            <p className="text-sm text-blue-800">
                                                <strong>שים לב:</strong> הסיסמה תוצג פעם אחת בלבד! אחרי שמירה לא תוכל לראות אותה שוב.
                                            </p>
                                        </div>

                                        {!showGeneratedPassword ? (
                                            <Button onClick={handleGenerateTempPassword} className="w-full bg-blue-600 hover:bg-blue-700">
                                                🎲 צור סיסמה זמנית
                                            </Button>
                                        ) : (
                                            <div className="space-y-4">
                                                <div className="bg-green-50 border-2 border-green-500 rounded-lg p-6">
                                                    <p className="text-sm text-green-800 mb-3 font-semibold">
                                                        ✅ סיסמה זמנית נוצרה בהצלחה!
                                                    </p>
                                                    <div className="bg-white p-4 rounded border border-green-300 mb-3">
                                                        <code className="text-2xl font-mono font-bold text-gray-900 block text-center select-all">
                                                            {generatedTempPassword}
                                                        </code>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <Button
                                                            onClick={() => {
                                                                navigator.clipboard.writeText(generatedTempPassword);
                                                                setMessage('✅ הסיסמה הועתקה ללוח');
                                                            }}
                                                            variant="outline"
                                                            className="flex-1"
                                                        >
                                                            📋 העתק
                                                        </Button>
                                                    </div>
                                                    <p className="text-xs text-red-600 mt-3 font-semibold">
                                                        ⚠️ העתק את הסיסמה עכשיו! לאחר שמירה לא תוכל לראות אותה שוב.
                                                    </p>
                                                </div>

                                                <div className="flex items-center gap-2 bg-yellow-50 p-3 rounded-lg">
                                                    <input
                                                        type="checkbox"
                                                        checked={true}
                                                        disabled
                                                        className="rounded"
                                                    />
                                                    <Label className="text-sm text-yellow-800">
                                                        🔒 הלקוח יידרש לשנות את הסיסמה בכניסה הראשונה (אוטומטי)
                                                    </Label>
                                                </div>

                                                <Button 
                                                    onClick={handleSaveTempPassword} 
                                                    className="w-full bg-green-600 hover:bg-green-700"
                                                    disabled={!generatedTempPassword}
                                                >
                                                    💾 שמור ושלח ללקוח
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Send Reset Link */}
                                {passwordAction === 'send_reset' && (
                                    <div className="space-y-4 pt-4">
                                        <h4 className="font-semibold text-lg">שליחת קישור איפוס סיסמה</h4>
                                        {selectedClientForPassword.email ? (
                                            <>
                                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                                    <p className="text-sm text-blue-800 mb-2">
                                                        <strong>הקישור יישלח ל:</strong>
                                                    </p>
                                                    <p className="text-lg font-bold text-blue-900">
                                                        {selectedClientForPassword.email}
                                                    </p>
                                                    <p className="text-xs text-blue-700 mt-2">
                                                        ⏰ הקישור יהיה תקף ל-24 שעות
                                                    </p>
                                                </div>
                                                <Button onClick={handleSendResetLink} className="w-full bg-blue-600 hover:bg-blue-700">
                                                    📧 שלח קישור איפוס
                                                </Button>
                                            </>
                                        ) : (
                                            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                                                <p className="text-sm text-red-800">
                                                    ❌ אין כתובת מייל ללקוח זה. אנא הוסף מייל תחילה.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}