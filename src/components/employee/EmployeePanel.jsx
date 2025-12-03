import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
    Users, Settings, UserPlus, FileText, X, CheckCircle, AlertTriangle, AlertCircle, // Added AlertCircle
    Grid3X3, MessageSquare, PlusCircle, Clock, Send, DollarSign, Edit2
} from 'lucide-react';
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import ClientManagementPanel from './ClientManagementPanel';
import EmployeeAppManager from './EmployeeAppManager';
import EmployeePendingRequestsManager from './EmployeePendingRequestsManager';
import EmployeeSalesSpreadsheet from './EmployeeSalesSpreadsheet';
import EmployeeNewLeadManager from './EmployeeNewLeadManager';
import GenerateTrialLinkButton from './GenerateTrialLinkButton';
import { base44 } from '@/api/base44Client';

export default function EmployeePanel({ employee, onLogout }) {
    const [activeTab, setActiveTab] = useState('sales');
    const [message, setMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [pendingRequests, setPendingRequests] = useState([]);
    const [isEditingProfile, setIsEditingProfile] = useState(false);

    // 🔥 בדיקה אם עובד הוא אדמין מורשה
    const isAuthorizedAdmin = employee.is_authorized_admin === true;

    // FIX: Create clean copy without circular references
    const [editedEmployee, setEditedEmployee] = useState({
        full_name: employee.full_name || '',
        email: employee.email || '',
        phone: employee.phone || '',
        notes_employee: employee.notes_employee || '',
        fixed_commission_amount: employee.fixed_commission_amount || 0
    });
    const [isSavingProfile, setIsSavingProfile] = useState(false);

    const clearMessages = () => {
        setMessage('');
        setErrorMessage('');
    };

    const loadPendingRequests = useCallback(async () => {
        try {
            const requests = await base44.entities.PendingRequest.list();
            const myRequests = requests.filter(req =>
                req.employee_id === employee.id &&
                req.status === 'pending'
            );
            setPendingRequests(myRequests);
        } catch (error) {
            console.error('שגיאה בטעינת בקשות:', error);
        }
    }, [employee.id]);

    useEffect(() => {
        console.log('👷 פאנל עובד נטען עבור:', employee?.full_name);
        if (isAuthorizedAdmin) {
            console.log('👑 עובד הוא אדמין מורשה - כל שינוי ידרוש אישור');
        }
        loadPendingRequests();

        // FIX: Set clean copy without circular references
        setEditedEmployee({
            full_name: employee.full_name || '',
            email: employee.email || '',
            phone: employee.phone || '',
            notes_employee: employee.notes_employee || '',
            fixed_commission_amount: employee.fixed_commission_amount || 0
        });

        const interval = setInterval(loadPendingRequests, 60000);
        return () => clearInterval(interval);
    }, [loadPendingRequests, employee.id, isAuthorizedAdmin]); // Added isAuthorizedAdmin

    const handleSaveProfile = async () => {
        try {
            setIsSavingProfile(true);
            clearMessages();

            if (!editedEmployee.full_name || !editedEmployee.email) {
                setErrorMessage('שם מלא ואימייל הם שדות חובה.');
                return;
            }

            const updateData = {
                full_name: editedEmployee.full_name,
                email: editedEmployee.email,
                phone: editedEmployee.phone || '',
                notes_employee: editedEmployee.notes_employee || ''
            };

            // 🔥 אם אדמין מורשה - שלח לאישור, אחרת עדכן ישירות
            if (isAuthorizedAdmin) {
                await base44.entities.PendingRequest.create({
                    request_type: 'edit_employee_profile',
                    employee_id: employee.id,
                    employee_name: employee.full_name,
                    employee_role: 'authorized_admin',
                    request_data: JSON.stringify(updateData),
                    request_description: `בקשה לעדכון פרטי פרופיל עובד: ${employee.full_name}`,
                    status: 'pending',
                    priority: 'medium'
                });

                setMessage('✅ הבקשה נשלחה לאישור מנהל!\n\nהשינויים ייכנסו לתוקף לאחר אישור מנהל המערכת.');
                setIsEditingProfile(false);
            } else {
                await base44.entities.Employee.update(employee.id, updateData);
                setMessage('✅ הפרטים עודכנו בהצלחה!\n\nהשינויים נשמרו במערכת.');
                setIsEditingProfile(false);

                // FIX: Update only specific fields instead of Object.assign
                employee.full_name = editedEmployee.full_name;
                employee.email = editedEmployee.email;
                employee.phone = editedEmployee.phone;
                employee.notes_employee = editedEmployee.notes_employee;
            }

        } catch (error) {
            console.error('Error saving profile:', error);
            setErrorMessage(`שגיאה בשמירת הפרטים. נסה שוב. ${error.message || ''}`);
        } finally {
            setIsSavingProfile(false);
        }
    };

    const pendingRequestsCount = pendingRequests.length;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed left-0 right-0 bottom-0 bg-black/50 z-[90] flex items-start justify-center p-2 sm:p-4 overflow-y-auto"
            style={{ top: '64px' }}
        >
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-7xl mx-auto mt-2 sm:mt-8 mb-4 max-h-[95vh] overflow-y-auto">
                <div className="sticky top-0 bg-white rounded-t-xl border-b border-gray-200 p-3 sm:p-4 z-10">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
                                <UserPlus className="w-5 h-5 sm:w-6 sm:h-6 text-green-600" />
                                {isAuthorizedAdmin ? 'פאנל אדמין מורשה' : 'פאנל עובד מורשה'}
                            </h2>
                            <p className="text-sm text-gray-600 mt-1">
                                שלום {employee.full_name}
                                {isAuthorizedAdmin && (
                                    <span className="mr-2 text-purple-600 font-semibold">
                                        👑 אדמין מורשה - כל שינוי דורש אישור מנהל
                                    </span>
                                )}
                            </p>
                        </div>
                        <Button onClick={onLogout} variant="outline" size="sm" className="shrink-0">
                            <X className="w-4 h-4" />
                            התנתק
                        </Button>
                    </div>
                </div>

                <div className="p-3 sm:p-4">
                    {/* כרטיס פרטי עובד */}
                    <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-xl p-4 mb-6 border-2 border-green-200">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <Users className="w-5 h-5 text-green-600" />
                                הפרטים שלי
                            </h3>
                            {!isEditingProfile && (
                                <Button
                                    onClick={() => {
                                        clearMessages();
                                        setIsEditingProfile(true);
                                    }}
                                    size="sm"
                                    variant="outline"
                                    className="flex items-center gap-2"
                                >
                                    <Edit2 className="w-4 h-4 ml-1" />
                                    ערוך פרטים
                                </Button>
                            )}
                        </div>

                        {isEditingProfile ? (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="employee-full-name">שם מלא *</Label>
                                        <Input
                                            id="employee-full-name"
                                            value={editedEmployee.full_name}
                                            onChange={(e) => setEditedEmployee({...editedEmployee, full_name: e.target.value})}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="employee-email">אימייל *</Label>
                                        <Input
                                            id="employee-email"
                                            type="email"
                                            value={editedEmployee.email}
                                            onChange={(e) => setEditedEmployee({...editedEmployee, email: e.target.value})}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="employee-phone">טלפון</Label>
                                        <Input
                                            id="employee-phone"
                                            value={editedEmployee.phone || ''}
                                            onChange={(e) => setEditedEmployee({...editedEmployee, phone: e.target.value})}
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="employee-fixed-commission">עמלה קבועה (₪)</Label>
                                        <Input
                                            id="employee-fixed-commission"
                                            type="number"
                                            value={editedEmployee.fixed_commission_amount || 0}
                                            disabled
                                            className="bg-gray-100"
                                        />
                                        <p className="text-xs text-gray-500 mt-1">רק מנהל יכול לשנות</p>
                                    </div>
                                    <div className="md:col-span-2">
                                        <Label htmlFor="employee-notes">הערות אישיות</Label>
                                        <Textarea
                                            id="employee-notes"
                                            value={editedEmployee.notes_employee || ''}
                                            onChange={(e) => setEditedEmployee({...editedEmployee, notes_employee: e.target.value})}
                                            rows={3}
                                            placeholder="הערות אישיות, מטרות, רשימות..."
                                        />
                                    </div>
                                </div>

                                <div className="flex gap-3 justify-end">
                                    <Button
                                        onClick={() => {
                                            setIsEditingProfile(false);
                                            // Reset editedEmployee to the current employee state
                                            setEditedEmployee({
                                                full_name: employee.full_name || '',
                                                email: employee.email || '',
                                                phone: employee.phone || '',
                                                notes_employee: employee.notes_employee || '',
                                                fixed_commission_amount: employee.fixed_commission_amount || 0
                                            });
                                            clearMessages();
                                        }}
                                        variant="outline"
                                        disabled={isSavingProfile}
                                    >
                                        ביטול
                                    </Button>
                                    <Button
                                        onClick={handleSaveProfile}
                                        disabled={isSavingProfile || !editedEmployee.full_name || !editedEmployee.email}
                                        className="bg-green-600 hover:bg-green-700"
                                    >
                                        {isSavingProfile ? (
                                            <>
                                                <Clock className="w-4 h-4 ml-2 animate-spin" />
                                                {isAuthorizedAdmin ? 'שולח לאישור...' : 'שומר...'}
                                            </>
                                        ) : (
                                            <>
                                                <CheckCircle className="w-4 h-4 ml-2" />
                                                {isAuthorizedAdmin ? 'שלח לאישור מנהל' : 'שמור שינויים'}
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                                <div>
                                    <span className="font-semibold text-gray-700">שם:</span>
                                    <p className="text-gray-900">{employee.full_name}</p>
                                </div>
                                <div>
                                    <span className="font-semibold text-gray-700">אימייל:</span>
                                    <p className="text-gray-900">{employee.email}</p>
                                </div>
                                <div>
                                    <span className="font-semibold text-gray-700">טלפון:</span>
                                    <p className="text-gray-900">{employee.phone || 'לא צויין'}</p>
                                </div>
                                <div>
                                    <span className="font-semibold text-gray-700">עמלה קבועה:</span>
                                    <p className="text-gray-900 font-bold text-green-600">₪{employee.fixed_commission_amount || 0}</p>
                                </div>
                                {employee.notes_employee && (
                                    <div className="md:col-span-2 pt-3 border-t border-green-200">
                                        <span className="font-semibold text-gray-700">הערות:</span>
                                        <p className="text-gray-900 whitespace-pre-wrap">{employee.notes_employee}</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Messages */}
                    {message && (
                        <Alert className="mb-3 bg-green-50 border-green-200">
                            <CheckCircle className="w-4 h-4 text-green-600" />
                            <AlertDescription className="text-green-800 whitespace-pre-wrap">
                                {message}
                            </AlertDescription>
                        </Alert>
                    )}

                    {errorMessage && (
                        <Alert variant="destructive" className="mb-3">
                            <AlertTriangle className="w-4 h-4" />
                            <AlertDescription className="whitespace-pre-wrap">
                                {errorMessage}
                            </AlertDescription>
                        </Alert>
                    )}

                    {/* 🔥 אזהרה לאדמין מורשה */}
                    {isAuthorizedAdmin && (
                        <Alert className="mb-3 bg-purple-50 border-purple-200">
                            <AlertCircle className="w-4 h-4 text-purple-600" />
                            <AlertDescription className="text-purple-800">
                                <strong>👑 אדמין מורשה:</strong> יש לך גישה לכל הפונקציות, אבל כל שינוי מידע ידרוש אישור מנהל המערכת.
                            </AlertDescription>
                        </Alert>
                    )}

                    {/* Navigation Tabs */}
                    <div className="mb-3">
                        <div className="flex flex-wrap gap-1 sm:gap-2 bg-gray-100 rounded-lg p-1">
                            <button
                                onClick={() => setActiveTab('sales')}
                                className={`px-2 sm:px-4 py-1.5 sm:py-2 rounded-md text-xs sm:text-sm font-medium transition-colors flex-1 sm:flex-none ${
                                    activeTab === 'sales'
                                        ? 'bg-white text-blue-600 shadow-sm'
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                <DollarSign className="w-3 h-3 sm:w-4 sm:h-4 inline ml-1" />
                                המכירות שלי
                            </button>
                            <button
                                onClick={() => setActiveTab('new-leads')}
                                className={`px-2 sm:px-4 py-1.5 sm:py-2 rounded-md text-xs sm:text-sm font-medium transition-colors flex-1 sm:flex-none ${
                                    activeTab === 'new-leads'
                                        ? 'bg-white text-green-600 shadow-sm'
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                <UserPlus className="w-3 h-3 sm:w-4 sm:h-4 inline ml-1" />
                                לידים חדשים
                            </button>
                            <button
                                onClick={() => setActiveTab('clients')}
                                className={`px-2 sm:px-4 py-1.5 sm:py-2 rounded-md text-xs sm:text-sm font-medium transition-colors flex-1 sm:flex-none ${
                                    activeTab === 'clients'
                                        ? 'bg-white text-blue-600 shadow-sm'
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                <Users className="w-3 h-3 sm:w-4 sm:h-4 inline ml-1" />
                                ניהול לקוחות
                            </button>
                            <button
                                onClick={() => setActiveTab('apps')}
                                className={`px-2 sm:px-4 py-1.5 sm:py-2 rounded-md text-xs sm:text-sm font-medium transition-colors flex-1 sm:flex-none ${
                                    activeTab === 'apps'
                                        ? 'bg-white text-blue-600 shadow-sm'
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                <Grid3X3 className="w-3 h-3 sm:w-4 sm:h-4 inline ml-1" />
                                ניהול אפליקציות
                            </button>
                            <button
                                onClick={() => setActiveTab('requests')}
                                className={`px-2 sm:px-4 py-1.5 sm:py-2 rounded-md text-xs sm:text-sm font-medium transition-colors flex-1 sm:flex-none ${
                                    activeTab === 'requests'
                                        ? 'bg-white text-blue-600 shadow-sm'
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                <MessageSquare className="w-3 h-3 sm:w-4 sm:h-4 inline ml-1" />
                                הבקשות שלי
                                {pendingRequestsCount > 0 && (
                                    <span className="ml-1 bg-orange-500 text-white text-[10px] rounded-full px-1.5 py-0.5 min-w-[18px] text-center">
                                        {pendingRequestsCount}
                                    </span>
                                )}
                            </button>
                            <button
                                onClick={() => setActiveTab('trial-link')}
                                className={`px-2 sm:px-4 py-1.5 sm:py-2 rounded-md text-xs sm:text-sm font-medium transition-colors flex-1 sm:flex-none ${
                                    activeTab === 'trial-link'
                                        ? 'bg-white text-orange-600 shadow-sm'
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                <Clock className="w-3 h-3 sm:w-4 sm:h-4 inline ml-1" />
                                קישור ניסיון
                            </button>
                            {employee.can_access_calendar && (
                                <button
                                    onClick={() => window.open('https://app.base44.com/apps/688ef8945fb3e28984163c35/editor/preview/Calendar', '_blank')}
                                    className={`px-2 sm:px-4 py-1.5 sm:py-2 rounded-md text-xs sm:text-sm font-medium transition-colors flex-1 sm:flex-none bg-gradient-to-r from-purple-500 to-blue-500 text-white hover:from-purple-600 hover:to-blue-600 shadow-sm`}
                                >
                                    📅 יומן המערכת
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Tab Content */}
                    {activeTab === 'sales' && (
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                            <div className="mb-3">
                                <h3 className="text-lg font-semibold flex items-center gap-2">
                                    <DollarSign className="w-5 h-5 text-green-600" />
                                    המכירות שלי
                                </h3>
                                <p className="text-sm text-gray-600 mt-1">
                                    הזן מכירות חדשות וצפה במכירות שלך. כל מכירה טעונה אישור מנהל המערכת.
                                </p>
                            </div>
                            <EmployeeSalesSpreadsheet employee={employee} isAdminView={false} />
                        </div>
                    )}

                    {activeTab === 'new-leads' && (
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                            <div className="mb-3">
                                <h3 className="text-lg font-semibold flex items-center gap-2">
                                    <UserPlus className="w-5 h-5 text-green-600" />
                                    לידים מתעניינים חדשים
                                </h3>
                                <p className="text-sm text-gray-600 mt-1">
                                    נהל את הלידים החדשים שלך. רק המנהל יכול להמיר לידים ללקוחות רשומים.
                                </p>
                            </div>
                            <EmployeeNewLeadManager
                                employee={employee}
                                onMessage={setMessage}
                                onError={setErrorMessage}
                                onClearMessages={clearMessages}
                            />
                        </div>
                    )}

                    {activeTab === 'clients' && (
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                            <div className="mb-3">
                                <h3 className="text-lg font-semibold flex items-center gap-2">
                                    <Users className="w-5 h-5 text-blue-600" />
                                    ניהול לקוחות
                                </h3>
                                <p className="text-sm text-gray-600 mt-1">
                                    יצירה ועדכון פרטי לקוחות. {isAuthorizedAdmin ? 'כל השינויים טעונים אישור מנהל המערכת.' : 'כל השינויים טעונים אישור מנהל המערכת.'}
                                </p>
                            </div>
                            <ClientManagementPanel
                                employee={employee}
                                onMessage={setMessage}
                                onError={setErrorMessage}
                                onClearMessages={clearMessages}
                                onRequestSubmitted={loadPendingRequests}
                            />
                        </div>
                    )}

                    {activeTab === 'apps' && (
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                            <div className="mb-3">
                                <h3 className="text-lg font-semibold flex items-center gap-2">
                                    <Grid3X3 className="w-5 h-5 text-purple-600" />
                                    ניהול אפליקציות
                                </h3>
                                <p className="text-sm text-gray-600 mt-1">
                                    עריכת פרטי אפליקציות. {isAuthorizedAdmin ? 'כל השינויים טעונים אישור מנהל המערכת.' : 'כל השינויים טעונים אישור מנהל המערכת.'}
                                </p>
                            </div>
                            <EmployeeAppManager
                                employee={employee}
                                onMessage={setMessage}
                                onError={setErrorMessage}
                                onClearMessages={clearMessages}
                                onRequestSubmitted={loadPendingRequests}
                            />
                        </div>
                    )}

                    {activeTab === 'requests' && (
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                            <div className="mb-3">
                                <h3 className="text-lg font-semibold flex items-center gap-2">
                                    <FileText className="w-5 h-5 text-orange-600" />
                                    הבקשות שלי ({pendingRequestsCount})
                                </h3>
                                <p className="text-sm text-gray-600 mt-1">
                                    כל הבקשות ששלחת לאישור מנהל המערכת.
                                </p>
                            </div>
                            <EmployeePendingRequestsManager
                                employee={employee}
                                pendingRequests={pendingRequests}
                                onRefresh={loadPendingRequests}
                                onMessage={setMessage}
                                onError={setErrorMessage}
                            />
                        </div>
                    )}

                    {activeTab === 'trial-link' && (
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                            <div className="mb-3">
                                <h3 className="text-lg font-semibold flex items-center gap-2">
                                    <Clock className="w-5 h-5 text-orange-600" />
                                    יצירת קישור מנוי ניסיון
                                </h3>
                                <p className="text-sm text-gray-600 mt-1">
                                    צור קישור זמני למתעניינים חדשים למשך 48 שעות. הקישור נשלח אוטומטית למייל ו-WhatsApp.
                                </p>
                            </div>
                            <GenerateTrialLinkButton
                                employee={employee}
                                setMessage={setMessage}
                                setErrorMessage={setErrorMessage}
                                onClearMessages={clearMessages}
                            />
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
}