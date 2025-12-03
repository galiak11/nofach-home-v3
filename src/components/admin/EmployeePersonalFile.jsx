
import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    UserPlus, Edit2, Trash2, CheckCircle, XCircle,
    Eye, EyeOff, Save, X, Plus, Users, DollarSign,
    FileSpreadsheet, Calendar, TrendingUp, Shield // Added Shield icon
} from 'lucide-react';
import EmployeeSalesSpreadsheet from '../employee/EmployeeSalesSpreadsheet';
import SalesApprovalManager from './SalesApprovalManager';

export default function EmployeePersonalFile({ setMessage, setErrorMessage, clearMessages }) {
    const [employees, setEmployees] = useState([]);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [showPassword, setShowPassword] = useState({});
    const [showAddForm, setShowAddForm] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showSalesSheet, setShowSalesSheet] = useState(null);
    const [employeeView, setEmployeeView] = useState('file'); // 'file' | 'sales' | 'approvals'

    const [formData, setFormData] = useState({
        username: '',
        password: '',
        full_name: '',
        email: '',
        phone: '',
        status: 'active',
        fixed_commission_amount: 0,
        commission_percentage: 0,
        notes_employee: ''
    });

    useEffect(() => {
        loadEmployees();
    }, []);

    const loadEmployees = async () => {
        try {
            const list = await base44.entities.Employee.list('-created_date');
            setEmployees(list);
        } catch (error) {
            console.error('Error loading employees:', error);
            setErrorMessage('❌ שגיאה בטעינת עובדים');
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
            notes_employee: ''
        });
        setShowAddForm(false);
        setEditingEmployee(null);
    };

    const handleCreate = async () => {
        if (!formData.username || !formData.password || !formData.full_name) {
            setErrorMessage('❌ יש למלא שם משתמש, סיסמה ושם מלא');
            return;
        }

        setIsSubmitting(true);
        try {
            await base44.entities.Employee.create(formData);
            setMessage(`✅ העובד ${formData.full_name} נוצר בהצלחה!`);
            resetForm();
            loadEmployees();
        } catch (error) {
            console.error('Error creating employee:', error);
            setErrorMessage(`❌ שגיאה ביצירת עובד: ${error.message}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdate = async () => {
        if (!editingEmployee) return;

        setIsSubmitting(true);
        try {
            await base44.entities.Employee.update(editingEmployee.id, formData);
            setMessage(`✅ העובד ${formData.full_name} עודכן בהצלחה!`);
            resetForm();
            loadEmployees();
        } catch (error) {
            console.error('Error updating employee:', error);
            setErrorMessage(`❌ שגיאה בעדכון עובד: ${error.message}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (employee) => {
        if (!confirm(`❌ האם למחוק את העובד ${employee.full_name}?\n\nפעולה זו בלתי הפיכה!`)) {
            return;
        }

        try {
            await base44.entities.Employee.delete(employee.id);
            setMessage(`✅ העובד ${employee.full_name} נמחק`);
            setSelectedEmployee(null);
            loadEmployees();
        } catch (error) {
            console.error('Error deleting employee:', error);
            setErrorMessage(`❌ שגיאה במחיקת עובד: ${error.message}`);
        }
    };

    const startEdit = (employee) => {
        setEditingEmployee(employee);
        setFormData({
            username: employee.username,
            password: employee.password,
            full_name: employee.full_name,
            email: employee.email || '',
            phone: employee.phone || '',
            status: employee.status,
            fixed_commission_amount: employee.fixed_commission_amount || 0,
            commission_percentage: employee.commission_percentage || 0,
            notes_employee: employee.notes_employee || ''
        });
        setShowAddForm(true);
    };

    return (
        <div className="space-y-6">
            {/* כפתורים עליונים */}
            {!showAddForm && !selectedEmployee && !showSalesSheet && employeeView === 'file' && (
                <div className="flex gap-3">
                    <Button
                        onClick={() => setShowAddForm(true)}
                        className="flex-1 bg-green-600 hover:bg-green-700 h-12"
                    >
                        <Plus className="w-5 h-5 mr-2" />
                        הוסף עובד חדש
                    </Button>
                    <Button
                        onClick={() => setEmployeeView('approvals')}
                        className="flex-1 bg-orange-600 hover:bg-orange-700 h-12"
                    >
                        <CheckCircle className="w-5 h-5 mr-2" />
                        אישור מכירות כללי
                    </Button>
                </div>
            )}

            {/* מצב אישור מכירות כללי */}
            {employeeView === 'approvals' && (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-2xl font-bold flex items-center gap-2">
                            <CheckCircle className="w-6 h-6 text-orange-600" />
                            אישור מכירות - כל העובדים
                        </h2>
                        <Button
                            onClick={() => setEmployeeView('file')}
                            variant="outline"
                        >
                            <X className="w-4 h-4 mr-2" />
                            חזור לרשימת עובדים
                        </Button>
                    </div>

                    <SalesApprovalManager
                        setMessage={setMessage}
                        setErrorMessage={setErrorMessage}
                    />
                </div>
            )}

            {/* טופס הוספה/עריכה */}
            {showAddForm && employeeView === 'file' && (
                <Card className="border-2 border-blue-300">
                    <CardHeader className="bg-blue-50">
                        <div className="flex items-center justify-between">
                            <CardTitle>
                                {editingEmployee ? `עריכת ${editingEmployee.full_name}` : 'עובד חדש'}
                            </CardTitle>
                            <Button
                                onClick={resetForm}
                                variant="ghost"
                                size="icon"
                            >
                                <X className="w-5 h-5" />
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="p-6 space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="emp-username">שם משתמש *</Label>
                                <Input
                                    id="emp-username"
                                    value={formData.username}
                                    onChange={(e) => setFormData({...formData, username: e.target.value})}
                                    placeholder="username"
                                />
                            </div>

                            <div>
                                <Label htmlFor="emp-password">סיסמה *</Label>
                                <Input
                                    id="emp-password"
                                    type="text"
                                    value={formData.password}
                                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                                    placeholder="password"
                                />
                            </div>

                            <div>
                                <Label htmlFor="emp-full-name">שם מלא *</Label>
                                <Input
                                    id="emp-full-name"
                                    value={formData.full_name}
                                    onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                                    placeholder="שם מלא"
                                />
                            </div>

                            <div>
                                <Label htmlFor="emp-email">מייל</Label>
                                <Input
                                    id="emp-email"
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                                    placeholder="email@example.com"
                                />
                            </div>

                            <div>
                                <Label htmlFor="emp-phone">טלפון</Label>
                                <Input
                                    id="emp-phone"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                    placeholder="05X-XXXXXXX"
                                />
                            </div>

                            <div>
                                <Label htmlFor="emp-status">סטטוס</Label>
                                <select
                                    id="emp-status"
                                    value={formData.status}
                                    onChange={(e) => setFormData({...formData, status: e.target.value})}
                                    className="w-full border rounded-md p-2"
                                >
                                    <option value="active">פעיל</option>
                                    <option value="inactive">לא פעיל</option>
                                </select>
                            </div>

                            <div>
                                <Label htmlFor="emp-fixed-commission">עמלה קבועה (₪)</Label>
                                <Input
                                    id="emp-fixed-commission"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={formData.fixed_commission_amount}
                                    onChange={(e) => setFormData({...formData, fixed_commission_amount: parseFloat(e.target.value) || 0})}
                                    placeholder="0.00"
                                />
                            </div>

                            <div>
                                <Label htmlFor="emp-commission-percentage">אחוז עמלה (%)</Label>
                                <Input
                                    id="emp-commission-percentage"
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.1"
                                    value={formData.commission_percentage}
                                    onChange={(e) => setFormData({...formData, commission_percentage: parseFloat(e.target.value) || 0})}
                                    placeholder="0.0"
                                />
                            </div>

                            <div className="md:col-span-2">
                                <Label htmlFor="emp-notes">הערות</Label>
                                <Textarea
                                    id="emp-notes"
                                    value={formData.notes_employee}
                                    onChange={(e) => setFormData({...formData, notes_employee: e.target.value})}
                                    placeholder="הערות..."
                                    rows={3}
                                />
                            </div>
                        </div>

                        <div className="flex gap-3 pt-4">
                            <Button
                                onClick={resetForm}
                                variant="outline"
                                className="flex-1"
                                disabled={isSubmitting}
                            >
                                ביטול
                            </Button>
                            <Button
                                onClick={editingEmployee ? handleUpdate : handleCreate}
                                className="flex-1 bg-green-600 hover:bg-green-700"
                                disabled={isSubmitting}
                            >
                                <Save className="w-4 h-4 mr-2" />
                                {isSubmitting ? 'שומר...' : editingEmployee ? 'עדכן' : 'צור עובד'}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* תיק אישי מפורט */}
            {selectedEmployee && !showSalesSheet && employeeView === 'file' && (
                <Card className="border-2 border-purple-300">
                    <CardHeader className="bg-purple-50">
                        <div className="flex items-center justify-between">
                            <CardTitle className="flex items-center gap-2">
                                <Users className="w-6 h-6 text-purple-600" />
                                תיק אישי: {selectedEmployee.full_name}
                            </CardTitle>
                            <div className="flex gap-2">
                                <Button
                                    onClick={() => setShowSalesSheet(selectedEmployee)}
                                    className="bg-blue-600 hover:bg-blue-700"
                                    size="sm"
                                >
                                    <FileSpreadsheet className="w-4 h-4 mr-2" />
                                    גיליון מכירות
                                </Button>
                                <Button
                                    onClick={() => startEdit(selectedEmployee)}
                                    variant="outline"
                                    size="sm"
                                >
                                    <Edit2 className="w-4 h-4 mr-2" />
                                    ערוך
                                </Button>
                                <Button
                                    onClick={() => handleDelete(selectedEmployee)}
                                    variant="destructive"
                                    size="sm"
                                >
                                    <Trash2 className="w-4 h-4 mr-2" />
                                    מחק
                                </Button>
                                <Button
                                    onClick={() => setSelectedEmployee(null)}
                                    variant="ghost"
                                    size="icon"
                                >
                                    <X className="w-5 h-5" />
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-3">
                                <div>
                                    <span className="text-sm text-gray-600 font-semibold">שם משתמש</span>
                                    <p className="text-lg">{selectedEmployee.username}</p>
                                </div>

                                <div>
                                    <span className="text-sm text-gray-600 font-semibold">סיסמה</span>
                                    <div className="flex items-center gap-2">
                                        <p className="text-lg font-mono">
                                            {showPassword[selectedEmployee.id] ? selectedEmployee.password : '••••••••'}
                                        </p>
                                        <Button
                                            onClick={() => setShowPassword({
                                                ...showPassword,
                                                [selectedEmployee.id]: !showPassword[selectedEmployee.id]
                                            })}
                                            variant="ghost"
                                            size="sm"
                                        >
                                            {showPassword[selectedEmployee.id] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </Button>
                                    </div>
                                </div>

                                <div>
                                    <span className="text-sm text-gray-600 font-semibold">מייל</span>
                                    <p className="text-lg">{selectedEmployee.email || 'לא צויין'}</p>
                                </div>

                                <div>
                                    <span className="text-sm text-gray-600 font-semibold">טלפון</span>
                                    <p className="text-lg font-mono">{selectedEmployee.phone || 'לא צויין'}</p>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <div>
                                    <span className="text-sm text-gray-600 font-semibold">סטטוס</span>
                                    <div>
                                        <Badge className={selectedEmployee.status === 'active' ? 'bg-green-600' : 'bg-red-600'}>
                                            {selectedEmployee.status === 'active' ? (
                                                <><CheckCircle className="w-3 h-3 mr-1" /> פעיל</>
                                            ) : (
                                                <><XCircle className="w-3 h-3 mr-1" /> לא פעיל</>
                                            )}
                                        </Badge>
                                    </div>
                                </div>

                                <div>
                                    <span className="text-sm text-gray-600 font-semibold">עמלה קבועה</span>
                                    <p className="text-2xl font-bold text-green-600">₪{selectedEmployee.fixed_commission_amount || 0}</p>
                                </div>

                                <div>
                                    <span className="text-sm text-gray-600 font-semibold">אחוז עמלה</span>
                                    <p className="text-2xl font-bold text-purple-600">{selectedEmployee.commission_percentage || 0}%</p>
                                </div>
                            </div>

                            {selectedEmployee.notes_employee && (
                                <div className="md:col-span-2 pt-4 border-t">
                                    <span className="text-sm text-gray-600 font-semibold block mb-2">הערות</span>
                                    <p className="text-gray-700 whitespace-pre-wrap">{selectedEmployee.notes_employee}</p>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* גיליון מכירות */}
            {showSalesSheet && employeeView === 'file' && (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-2xl font-bold flex items-center gap-2">
                            <FileSpreadsheet className="w-6 h-6 text-blue-600" />
                            גיליון מכירות: {showSalesSheet.full_name}
                        </h2>
                        <div className="flex gap-2">
                            <Button
                                onClick={() => {
                                    setShowSalesSheet(null);
                                    // setEmployeeViewMode('admin'); // This function is not defined, removed to prevent errors.
                                    // Returning to personal file is handled by setShowSalesSheet(null) which causes
                                    // the selectedEmployee block to render if selectedEmployee is not null.
                                }}
                                variant="outline"
                            >
                                <X className="w-4 h-4 mr-2" />
                                חזור לתיק האישי
                            </Button>
                        </div>
                    </div>

                    <Alert className="bg-blue-50 border-blue-300">
                        <Shield className="w-4 h-4 text-blue-600" />
                        <AlertDescription className="text-blue-800">
                            <strong>ℹ️ מצב מנהל:</strong> אתה יכול להוסיף מכירות בשביל העובד.
                            <br />
                            <span className="font-bold">מכירות שתוסיף יאושרו אוטומטית.</span>
                            <br />
                            מכירות שהעובד מוסיף יחכו לאישור שלך בטאב "אישור מכירות כללי".
                        </AlertDescription>
                    </Alert>

                    <EmployeeSalesSpreadsheet
                        employee={showSalesSheet}
                        isAdminView={true}
                    />
                </div>
            )}

            {/* רשימת עובדים */}
            {!showAddForm && !selectedEmployee && !showSalesSheet && employeeView === 'file' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {employees.length === 0 ? (
                        <Card className="md:col-span-2 lg:col-span-3">
                            <CardContent className="p-8 text-center text-gray-500">
                                <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                                <p>אין עובדים במערכת</p>
                            </CardContent>
                        </Card>
                    ) : (
                        employees.map((emp) => (
                            <Card
                                key={emp.id}
                                className="cursor-pointer hover:shadow-lg transition-shadow border-2 hover:border-blue-300"
                                onClick={() => setSelectedEmployee(emp)}
                            >
                                <CardHeader className="pb-3">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <CardTitle className="text-lg">{emp.full_name}</CardTitle>
                                            <p className="text-sm text-gray-600">@{emp.username}</p>
                                        </div>
                                        <Badge className={emp.status === 'active' ? 'bg-green-600' : 'bg-red-600'}>
                                            {emp.status === 'active' ? 'פעיל' : 'לא פעיל'}
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-2 text-sm">
                                        <div className="flex items-center justify-between">
                                            <span className="text-gray-600">עמלה קבועה:</span>
                                            <span className="font-bold text-green-600">₪{emp.fixed_commission_amount || 0}</span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-gray-600">אחוז עמלה:</span>
                                            <span className="font-bold text-purple-600">{emp.commission_percentage || 0}%</span>
                                        </div>
                                        {emp.phone && (
                                            <div className="flex items-center justify-between pt-2 border-t">
                                                <span className="text-gray-600">טלפון:</span>
                                                <span className="font-mono text-blue-600">{emp.phone}</span>
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>
            )}
        </div>
    );
}
