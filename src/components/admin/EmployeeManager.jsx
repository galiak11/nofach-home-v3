import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Users, Plus, Edit, Trash2, CheckCircle, XCircle, Briefcase, DollarSign } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import EmployeePersonalFile from './EmployeePersonalFile';
import LeadImportModal from './LeadImportModal';
import EmployeeSalesSheet from './EmployeeSalesSheet';

export default function EmployeeManager({ setMessage, setErrorMessage, clearMessages }) {
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState(null);
    const [formData, setFormData] = useState({
        username: '',
        password: '',
        full_name: '',
        email: '',
        phone: '',
        status: 'active',
        fixed_commission_amount: 0,
        commission_percentage: 0,
        can_access_calendar: false,
        notes_employee: '',
        is_authorized_admin: false
    });
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [showPersonalFile, setShowPersonalFile] = useState(false);
    const [showLeadImport, setShowLeadImport] = useState(false);
    const [showSalesSheet, setShowSalesSheet] = useState(false);

    useEffect(() => {
        loadEmployees();
    }, []);

    const loadEmployees = async () => {
        try {
            setLoading(true);
            const employeesList = await base44.entities.Employee.list();
            setEmployees(employeesList);
        } catch (error) {
            console.error('Error loading employees:', error);
            setErrorMessage('שגיאה בטעינת עובדים');
        } finally {
            setLoading(false);
        }
    };

    const handleAddEmployee = async (e) => {
        e.preventDefault();
        clearMessages();

        try {
            await base44.entities.Employee.create(formData);
            setMessage('✅ העובד נוסף בהצלחה');
            setShowForm(false);
            resetForm();
            loadEmployees();
        } catch (error) {
            console.error('Error adding employee:', error);
            setErrorMessage('שגיאה בהוספת העובד');
        }
    };

    const handleUpdateEmployee = async (e) => {
        e.preventDefault();
        clearMessages();

        try {
            const dataToUpdate = { ...formData };
            if (formData.password === '') {
                delete dataToUpdate.password;
            }

            await base44.entities.Employee.update(editingEmployee.id, dataToUpdate);
            setMessage('✅ העובד עודכן בהצלחה');
            setShowForm(false);
            resetForm();
            loadEmployees();
        } catch (error) {
            console.error('Error updating employee:', error);
            setErrorMessage('שגיאה בעדכון העובד');
        }
    };

    const handleEdit = (employee) => {
        setEditingEmployee(employee);
        setFormData({
            username: employee.username,
            password: '',
            full_name: employee.full_name,
            email: employee.email || '',
            phone: employee.phone || '',
            status: employee.status,
            fixed_commission_amount: employee.fixed_commission_amount || 0,
            commission_percentage: employee.commission_percentage || 0,
            can_access_calendar: employee.can_access_calendar || false,
            notes_employee: employee.notes_employee || '',
            is_authorized_admin: employee.is_authorized_admin || false
        });
        setShowForm(true);
        clearMessages();
    };

    const handleDelete = async (employeeId) => {
        if (!confirm('האם אתה בטוח שברצונך למחוק עובד זה?')) return;

        try {
            clearMessages();
            await base44.entities.Employee.delete(employeeId);
            setMessage('✅ העובד נמחק בהצלחה');
            loadEmployees();
        } catch (error) {
            console.error('Error deleting employee:', error);
            setErrorMessage('שגיאה במחיקת העובד');
        }
    };

    const handleToggleAuthorizedAdmin = async (employee) => {
        const newStatus = !employee.is_authorized_admin;
        const confirmMsg = newStatus
            ? `האם להעניק ל-${employee.full_name} הרשאות אדמין מורשה?\n\nעובד זה יוכל לגשת לכל הפונקציות אבל כל שינוי מידע ידרוש אישור ממנהל המערכת.`
            : `האם לבטל הרשאות אדמין מורשה מ-${employee.full_name}?`;

        if (!confirm(confirmMsg)) return;

        try {
            clearMessages();
            const updateData = {
                is_authorized_admin: newStatus,
                role: newStatus ? 'authorized_admin' : 'employee'
            };

            if (newStatus) {
                updateData.authorized_date = new Date().toISOString();
                updateData.authorized_by_admin_id = 'admin';
            } else {
                updateData.authorized_date = null;
                updateData.authorized_by_admin_id = null;
            }

            await base44.entities.Employee.update(employee.id, updateData);

            if (employee.email) {
                await base44.integrations.Core.SendEmail({
                    to: employee.email,
                    subject: newStatus ? '🎉 קיבלת הרשאות אדמין מורשה' : '⚠️ הרשאות אדמין מורשה בוטלו',
                    body: newStatus
                        ? `שלום ${employee.full_name},\n\nקיבלת הרשאות אדמין מורשה במערכת מרכז נופך!\n\nמעכשיו יש לך גישה מלאה לכל הפונקציות, אבל שינויי מידע ידרשו אישור ממנהל המערכת.\n\nבהצלחה!`
                        : `שלום ${employee.full_name},\n\nהרשאות האדמין המורשה שלך בוטלו.\n\nאם יש שאלות, פנה למנהל המערכת.`
                });
            }

            setMessage(newStatus ? `✅ ${employee.full_name} הוגדר כאדמין מורשה` : `✅ הרשאות אדמין מורשה בוטלו מ-${employee.full_name}`);
            loadEmployees();
        } catch (error) {
            console.error('Error toggling authorized admin:', error);
            setErrorMessage('שגיאה בעדכון הרשאות אדמין');
        }
    };

    const resetForm = () => {
        setFormData({
            username: '',
            password: '',
            full_name: '',
            email: '',
            phone: '',
            status: 'active',
            fixed_commission_amount: 0,
            commission_percentage: 0,
            can_access_calendar: false,
            notes_employee: '',
            is_authorized_admin: false
        });
        setEditingEmployee(null);
    };

    return (
        <>
            <Card>
                <CardHeader className="border-b">
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <Users className="w-5 h-5 text-indigo-600" />
                            ניהול עובדים
                        </CardTitle>
                        <Button
                            onClick={() => {
                                setShowForm(true);
                                resetForm();
                                clearMessages();
                            }}
                            className="bg-green-600 hover:bg-green-700"
                        >
                            <Plus className="w-4 h-4 mr-2" />
                            הוסף עובד
                        </Button>
                    </div>
                </CardHeader>

                <CardContent>
                    <AnimatePresence>
                        {showForm && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="mb-4"
                            >
                                <Card className="bg-gray-50">
                                    <CardContent className="p-4">
                                        <form onSubmit={editingEmployee ? handleUpdateEmployee : handleAddEmployee} className="space-y-3">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div>
                                                    <Label htmlFor="full_name">שם מלא *</Label>
                                                    <Input
                                                        id="full_name"
                                                        value={formData.full_name}
                                                        onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                                                        required
                                                    />
                                                </div>

                                                <div>
                                                    <Label htmlFor="email">מייל</Label>
                                                    <Input
                                                        id="email"
                                                        type="email"
                                                        value={formData.email}
                                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                                    />
                                                </div>

                                                <div>
                                                    <Label htmlFor="username">שם משתמש *</Label>
                                                    <Input
                                                        id="username"
                                                        value={formData.username}
                                                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                                        required
                                                        disabled={!!editingEmployee}
                                                    />
                                                    {editingEmployee && <p className="text-xs text-gray-500 mt-1">לא ניתן לשנות שם משתמש</p>}
                                                </div>

                                                <div>
                                                    <Label htmlFor="password">סיסמה {editingEmployee ? '' : '*'}</Label>
                                                    <Input
                                                        id="password"
                                                        type="password"
                                                        value={formData.password}
                                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                                        required={!editingEmployee}
                                                        placeholder={editingEmployee ? 'השאר ריק לשמירת סיסמה נוכחית' : ''}
                                                    />
                                                </div>

                                                <div>
                                                    <Label htmlFor="phone">טלפון</Label>
                                                    <Input
                                                        id="phone"
                                                        value={formData.phone}
                                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                                    />
                                                </div>

                                                <div>
                                                    <Label htmlFor="fixed_commission_amount">עמלה קבועה (₪)</Label>
                                                    <Input
                                                        id="fixed_commission_amount"
                                                        type="number"
                                                        step="0.01"
                                                        value={formData.fixed_commission_amount}
                                                        onChange={(e) => setFormData({ ...formData, fixed_commission_amount: parseFloat(e.target.value) || 0 })}
                                                    />
                                                    <p className="text-xs text-gray-500 mt-1">סכום קבוע לכל מכירה</p>
                                                </div>

                                                <div>
                                                    <Label htmlFor="commission_percentage">אחוז עמלה (%)</Label>
                                                    <Input
                                                        id="commission_percentage"
                                                        type="number"
                                                        step="0.01"
                                                        min="0"
                                                        max="100"
                                                        value={formData.commission_percentage}
                                                        onChange={(e) => setFormData({ ...formData, commission_percentage: parseFloat(e.target.value) || 0 })}
                                                    />
                                                    <p className="text-xs text-gray-500 mt-1">אחוז מסך המכירות המאושרות</p>
                                                </div>

                                                <div className="sm:col-span-2 flex items-center gap-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
                                                    <input
                                                        id="can_access_calendar"
                                                        type="checkbox"
                                                        checked={formData.can_access_calendar || false}
                                                        onChange={(e) => setFormData({...formData, can_access_calendar: e.target.checked})}
                                                        className="w-5 h-5 rounded"
                                                    />
                                                    <div className="flex-1">
                                                        <Label htmlFor="can_access_calendar" className="cursor-pointer font-semibold">
                                                            📅 גישה ליומן המערכת
                                                        </Label>
                                                        <p className="text-xs text-gray-600 mt-1">
                                                            מתן גישה לצפייה וניהול ביומן המערכת מהפאנל של העובד
                                                        </p>
                                                    </div>
                                                </div>

                                                <div>
                                                    <Label htmlFor="status">סטטוס</Label>
                                                    <Select
                                                        value={formData.status}
                                                        onValueChange={(value) => setFormData({ ...formData, status: value })}
                                                    >
                                                        <SelectTrigger id="status">
                                                            <SelectValue placeholder="בחר סטטוס" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="active">פעיל</SelectItem>
                                                            <SelectItem value="inactive">לא פעיל</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>

                                                <div className="sm:col-span-2 bg-purple-50 border-2 border-purple-300 rounded-lg p-4">
                                                    <Label htmlFor="is_authorized_admin" className="flex items-center gap-3 cursor-pointer">
                                                        <input
                                                            id="is_authorized_admin"
                                                            type="checkbox"
                                                            checked={formData.is_authorized_admin}
                                                            onChange={(e) => setFormData({ ...formData, is_authorized_admin: e.target.checked })}
                                                            className="w-6 h-6 rounded border-purple-400 cursor-pointer"
                                                        />
                                                        <div>
                                                            <span className="font-bold text-lg text-purple-700 block">
                                                                👑 הגדר כאדמין מורשה
                                                            </span>
                                                            <span className="text-sm text-purple-600">
                                                                גישה מלאה לכל הפונקציות, אבל שינויים ישלחו לאישור מנהל
                                                            </span>
                                                        </div>
                                                    </Label>
                                                </div>
                                            </div>

                                            <div className="md:col-span-2">
                                                <Label htmlFor="notes_employee">הערות</Label>
                                                <Textarea
                                                    id="notes_employee"
                                                    value={formData.notes_employee}
                                                    onChange={(e) => setFormData({ ...formData, notes_employee: e.target.value })}
                                                    rows={3}
                                                />
                                            </div>

                                            <div className="flex gap-2 justify-end">
                                                <Button type="submit" className="bg-green-600 hover:bg-green-700">
                                                    {editingEmployee ? 'עדכן' : 'הוסף'} עובד
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    onClick={() => {
                                                        setShowForm(false);
                                                        resetForm();
                                                        clearMessages();
                                                    }}
                                                >
                                                    ביטול
                                                </Button>
                                            </div>
                                        </form>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {loading ? (
                        <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                            <p className="text-gray-500 mt-4">טוען עובדים...</p>
                        </div>
                    ) : employees.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                            אין עובדים במערכת
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {employees.map((emp) => (
                                <motion.div
                                    key={emp.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="flex flex-col lg:flex-row items-start lg:items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors gap-4"
                                >
                                    {/* פרטי עובד */}
                                    <div className="flex-1 w-full lg:w-auto">
                                        <div className="flex items-center gap-3 mb-2">
                                            <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center shrink-0">
                                                <Users className="w-5 h-5 text-indigo-600" />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <h4 className="font-semibold text-gray-900 text-lg">{emp.full_name}</h4>
                                                    {emp.is_authorized_admin && (
                                                        <Badge className="bg-purple-600 text-white text-xs font-bold">
                                                            👑 אדמין מורשה
                                                        </Badge>
                                                    )}
                                                </div>
                                                <p className="text-sm text-gray-600">@{emp.username}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4 flex-wrap text-xs text-gray-500 mr-13">
                                            {emp.email && <span>📧 {emp.email}</span>}
                                            {emp.phone && <span>📱 {emp.phone}</span>}
                                            {(emp.fixed_commission_amount > 0 || emp.commission_percentage > 0) && (
                                                <Badge className="bg-green-100 text-green-800 text-xs">
                                                    {emp.fixed_commission_amount > 0 && `₪${emp.fixed_commission_amount}`}
                                                    {emp.fixed_commission_amount > 0 && emp.commission_percentage > 0 && ' | '}
                                                    {emp.commission_percentage > 0 && `${emp.commission_percentage}%`}
                                                </Badge>
                                            )}
                                        </div>
                                    </div>

                                    {/* כפתורים */}
                                    <div className="flex items-center gap-2 flex-wrap w-full lg:w-auto">
                                        <Badge className={emp.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                                            {emp.status === 'active' ? <CheckCircle className="w-3 h-3 mr-1" /> : <XCircle className="w-3 h-3 mr-1" />}
                                            {emp.status === 'active' ? 'פעיל' : 'לא פעיל'}
                                        </Badge>

                                        {/* 🔥🔥🔥 כפתור אדמין מורשה - צהוב מאוד בולט */}
                                        <Button
                                            onClick={() => handleToggleAuthorizedAdmin(emp)}
                                            size="sm"
                                            style={{
                                                backgroundColor: emp.is_authorized_admin ? '#9333ea' : '#facc15',
                                                color: emp.is_authorized_admin ? 'white' : '#854d0e',
                                                borderWidth: '3px',
                                                borderColor: emp.is_authorized_admin ? '#7e22ce' : '#ca8a04',
                                                fontWeight: 'bold',
                                                boxShadow: emp.is_authorized_admin ? '0 4px 6px rgba(147, 51, 234, 0.3)' : '0 4px 6px rgba(250, 204, 21, 0.5)'
                                            }}
                                            className="hover:opacity-90 transition-opacity"
                                            title={emp.is_authorized_admin ? 'ביטול הרשאות אדמין מורשה' : 'העברה לאדמין מורשה'}
                                        >
                                            {emp.is_authorized_admin ? '❌ ביטול אדמין מורשה' : '👑 הפוך לאדמין מורשה'}
                                        </Button>

                                        <Button
                                            onClick={() => {
                                                setSelectedEmployee(emp);
                                                setShowLeadImport(true);
                                            }}
                                            variant="outline"
                                            size="sm"
                                            className="bg-purple-50 hover:bg-purple-100 text-purple-700"
                                        >
                                            <Users className="w-4 h-4 mr-1" />
                                            ניהול לידים
                                        </Button>

                                        <Button
                                            onClick={() => {
                                                setSelectedEmployee(emp);
                                                setShowSalesSheet(true);
                                            }}
                                            variant="outline"
                                            size="sm"
                                            className="bg-green-50 hover:bg-green-100 text-green-700"
                                        >
                                            <DollarSign className="w-4 h-4 mr-1" />
                                            גיליון מכירות
                                        </Button>

                                        <Button
                                            onClick={() => {
                                                setSelectedEmployee(emp);
                                                setShowPersonalFile(true);
                                            }}
                                            variant="outline"
                                            size="sm"
                                            className="bg-blue-50 hover:bg-blue-100 text-blue-700"
                                        >
                                            <Briefcase className="w-4 h-4 mr-1" />
                                            תיק אישי
                                        </Button>

                                        <Button
                                            onClick={() => handleEdit(emp)}
                                            variant="outline"
                                            size="sm"
                                        >
                                            <Edit className="w-4 h-4" />
                                        </Button>

                                        <Button
                                            onClick={() => handleDelete(emp.id)}
                                            variant="outline"
                                            size="sm"
                                            className="text-red-600 hover:bg-red-50"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {showPersonalFile && selectedEmployee && (
                <EmployeePersonalFile
                    employee={selectedEmployee}
                    onClose={() => {
                        setShowPersonalFile(false);
                        setSelectedEmployee(null);
                    }}
                />
            )}

            {showLeadImport && selectedEmployee && (
                <LeadImportModal
                    employeeId={selectedEmployee.id}
                    employeeName={selectedEmployee.full_name}
                    onClose={() => {
                        setShowLeadImport(false);
                        setSelectedEmployee(null);
                    }}
                    onSuccess={() => {
                        loadEmployees();
                    }}
                    setMessage={setMessage}
                    setErrorMessage={setErrorMessage}
                />
            )}

            {showSalesSheet && selectedEmployee && (
                <EmployeeSalesSheet
                    employee={selectedEmployee}
                    onClose={() => {
                        setShowSalesSheet(false);
                        setSelectedEmployee(null);
                    }}
                    setMessage={setMessage}
                    setErrorMessage={setErrorMessage}
                />
            )}
        </>
    );
}