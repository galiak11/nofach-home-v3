
import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
    Clock, CheckCircle, XCircle, Plus, Save,
    Trash2, Edit2, AlertTriangle, FileSpreadsheet,
    Calendar, Shield, X, RefreshCw
} from 'lucide-react';

export default function EmployeeSalesSpreadsheet({ employee, isAdminView = false }) {
    const [allSales, setAllSales] = useState([]);
    const [monthlyBreakdown, setMonthlyBreakdown] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [editingSale, setEditingSale] = useState(null);
    const [message, setMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

    const [formData, setFormData] = useState({
        client_name: '',
        client_phone: '',
        client_email: '',
        product_name: '',
        product_price: 0,
        payment_count: 1,
        payment_method: 'credit',
        notes: ''
    });

    useEffect(() => {
        console.log('🔄 Component mounted, employee:', employee);
        loadData();
    }, [employee.id, selectedYear]);

    const loadData = async () => {
        try {
            setIsLoading(true);
            console.log('📊 Loading data for employee:', employee.id, employee.full_name);

            // טעינת כל המכירות
            const salesList = await base44.entities.Sales.list('-sale_date');
            console.log('📦 Total sales in system:', salesList.length);

            // סינון מכירות של העובד הזה
            const mySales = salesList.filter(s => {
                // השוואה גם לפי ID וגם לפי שם (למקרה שיש בעיה עם ID)
                const matchById = s.employee_id === employee.id;
                const matchByName = s.employee_name === employee.full_name;
                return matchById || matchByName;
            });

            console.log('✅ Employee sales found:', mySales.length, mySales);
            setAllSales(mySales);

            // חישוב פריסה חודשית
            const monthlyList = await base44.entities.MonthlyPayment.list();
            const myMonthly = monthlyList.filter(m => m.employee_id === employee.id);
            console.log('📅 Monthly payments found:', myMonthly.length);

            const monthsMap = {};
            myMonthly.forEach(payment => {
                if (!payment.payment_month) return;

                const [year] = payment.payment_month.split('-');
                if (parseInt(year) !== selectedYear) return;

                if (!monthsMap[payment.payment_month]) {
                    monthsMap[payment.payment_month] = {
                        month: payment.payment_month,
                        total: 0,
                        commission: 0,
                        count: 0
                    };
                }

                monthsMap[payment.payment_month].total += payment.monthly_amount || 0;
                monthsMap[payment.payment_month].commission += payment.commission_amount || 0;
                monthsMap[payment.payment_month].count += 1;
            });

            const monthsArray = Object.values(monthsMap).sort((a, b) =>
                a.month.localeCompare(b.month)
            );

            console.log('📊 Monthly breakdown:', monthsArray);
            setMonthlyBreakdown(monthsArray);
        } catch (error) {
            console.error('❌ Error loading data:', error);
            setErrorMessage('שגיאה בטעינת נתונים: ' + error.message);
        } finally {
            setIsLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({
            client_name: '',
            client_phone: '',
            client_email: '',
            product_name: '',
            product_price: 0,
            payment_count: 1,
            payment_method: 'credit',
            notes: ''
        });
        setEditingSale(null);
        setShowForm(false);
        setMessage('');
        setErrorMessage('');
    };

    const handleSave = async () => {
        if (!formData.client_name || !formData.client_phone || !formData.product_name || formData.product_price <= 0) {
            setErrorMessage('❌ חובה למלא: לקוח, טלפון, מוצר וסכום');
            return;
        }

        if (formData.payment_count < 1 || formData.payment_count > 60) {
            setErrorMessage('❌ מספר תשלומים: 1-60');
            return;
        }

        setIsSaving(true);
        setErrorMessage('');

        try {
            console.log('💾 Saving sale...', formData);

            const approvalStatus = isAdminView ? 'approved' : 'pending';

            const saleData = {
                sale_date: new Date().toISOString().split('T')[0],
                employee_name: employee.full_name,
                employee_id: employee.id,
                client_name: formData.client_name,
                client_phone: formData.client_phone,
                client_email: formData.client_email || '',
                product_name: formData.product_name,
                product_price: formData.product_price,
                quantity: 1,
                discount: 0,
                paid_amount: 0,
                payment_method: formData.payment_method,
                payment_count: formData.payment_count,
                sale_status: 'new',
                approval_status: approvalStatus,
                approved_by: isAdminView ? 'Admin' : null,
                approved_date: isAdminView ? new Date().toISOString() : null,
                notes: formData.notes
            };

            console.log('📝 Sale data:', saleData);

            let saleId;

            if (editingSale) {
                console.log('✏️ Updating sale:', editingSale.id);
                await base44.entities.Sales.update(editingSale.id, saleData);
                saleId = editingSale.id;

                // מחיקת תשלומים ישנים
                const allMonthly = await base44.entities.MonthlyPayment.list();
                const oldPayments = allMonthly.filter(p => p.sale_id === editingSale.id);
                console.log('🗑️ Deleting old payments:', oldPayments.length);
                for (const payment of oldPayments) {
                    await base44.entities.MonthlyPayment.delete(payment.id);
                }
            } else {
                console.log('➕ Creating new sale');
                const created = await base44.entities.Sales.create(saleData);
                saleId = created.id;
                console.log('✅ Sale created:', saleId);
            }

            // יצירת תשלומים חודשיים
            const monthlyAmount = formData.product_price / formData.payment_count;
            const commissionAmount = employee.fixed_commission_amount || (formData.product_price * (employee.commission_percentage || 0) / 100);
            const monthlyCommission = commissionAmount / formData.payment_count;

            console.log('💰 Commission:', {
                total: commissionAmount,
                monthly: monthlyCommission,
                fixed: employee.fixed_commission_amount,
                percentage: employee.commission_percentage
            });

            const startDate = new Date();

            for (let i = 0; i < formData.payment_count; i++) {
                const paymentMonth = new Date(startDate);
                paymentMonth.setMonth(paymentMonth.getMonth() + i);

                const monthStr = `${paymentMonth.getFullYear()}-${String(paymentMonth.getMonth() + 1).padStart(2, '0')}`;

                await base44.entities.MonthlyPayment.create({
                    sale_id: saleId,
                    employee_name: employee.full_name,
                    employee_id: employee.id,
                    client_name: formData.client_name,
                    client_phone: formData.client_phone,
                    product_name: formData.product_name,
                    payment_month: monthStr,
                    payment_number: i + 1,
                    total_payments: formData.payment_count,
                    monthly_amount: monthlyAmount,
                    commission_amount: monthlyCommission,
                    payment_status: 'pending',
                    original_sale_date: saleData.sale_date,
                    notes: `תשלום ${i + 1} מתוך ${formData.payment_count}`
                });
            }

            console.log('✅ Monthly payments created');

            if (editingSale) {
                setMessage('✅ המכירה עודכנה בהצלחה!');
            } else {
                setMessage(isAdminView ? '✅ המכירה נרשמה ואושרה!' : '✅ המכירה נרשמה, ממתינה לאישור מנהל');
            }

            resetForm();
            await loadData();
        } catch (error) {
            console.error('❌ Error saving:', error);
            setErrorMessage(`❌ שגיאה: ${error.message}`);
        } finally {
            setIsSaving(false);
        }
    };

    const handleEdit = (sale) => {
        console.log('✏️ Editing sale:', sale);
        setEditingSale(sale);
        setFormData({
            client_name: sale.client_name,
            client_phone: sale.client_phone,
            client_email: sale.client_email || '',
            product_name: sale.product_name,
            product_price: sale.product_price,
            payment_count: sale.payment_count,
            payment_method: sale.payment_method,
            notes: sale.notes || ''
        });
        setShowForm(true);
    };

    const handleDelete = async (sale) => {
        if (!confirm(`❌ מחיקת מכירה\n\nלקוח: ${sale.client_name}\nסכום: ₪${sale.product_price}\n\nהאם למחוק?`)) {
            return;
        }

        try {
            console.log('🗑️ Deleting sale:', sale.id);

            // מחיקת תשלומים
            const allMonthly = await base44.entities.MonthlyPayment.list();
            const payments = allMonthly.filter(p => p.sale_id === sale.id);
            console.log('🗑️ Deleting payments:', payments.length);
            for (const payment of payments) {
                await base44.entities.MonthlyPayment.delete(payment.id);
            }

            await base44.entities.Sales.delete(sale.id);
            console.log('✅ Sale deleted');

            setMessage('✅ המכירה נמחקה');
            await loadData();
        } catch (error) {
            console.error('❌ Error deleting:', error);
            setErrorMessage('❌ שגיאה במחיקה: ' + error.message);
        }
    };

    const handleDeletePayment = async (paymentId) => {
        if (!window.confirm('❌ האם אתה בטוח שברצונך למחוק תשלום זה?\n\nפעולה זו בלתי הפיכה!')) {
            return;
        }

        try {
            setIsLoading(true);
            
            try {
                await base44.entities.MonthlyPayment.delete(paymentId);
                alert('✅ התשלום נמחק בהצלחה!');
            } catch (deleteError) {
                // If the record doesn't exist, treat it as already deleted
                if (deleteError.message && deleteError.message.includes('not found')) {
                    console.log('Payment already deleted or does not exist:', paymentId);
                    alert('✅ התשלום כבר נמחק מהמערכת.');
                } else {
                    // For other errors, rethrow
                    throw deleteError;
                }
            }
            
            await loadData(); // Changed from loadSales() to loadData()
        } catch (error) {
            console.error('Error deleting payment:', error);
            alert(`❌ שגיאה במחיקת התשלום: ${error.message || 'נסה שוב'}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleReject = async (sale) => {
        const reason = prompt('💭 סיבת דחייה:');
        if (!reason) return;

        try {
            console.log('❌ Rejecting sale:', sale.id);
            await base44.entities.Sales.update(sale.id, {
                approval_status: 'rejected',
                rejection_reason: reason
            });
            setMessage('✅ המכירה נדחתה');
            await loadData();
        } catch (error) {
            console.error('❌ Error rejecting:', error);
            setErrorMessage('❌ שגיאה: ' + error.message);
        }
    };

    const getMonthName = (monthStr) => {
        const [year, month] = monthStr.split('-');
        const names = ['ינו', 'פבר', 'מרץ', 'אפר', 'מאי', 'יוני', 'יולי', 'אוג', 'ספט', 'אוק', 'נוב', 'דצמ'];
        return `${names[parseInt(month) - 1]}-${year.slice(2)}`;
    };

    const totalCommission = monthlyBreakdown.reduce((sum, m) => sum + m.commission, 0);

    if (isLoading) {
        return (
            <div className="text-center py-12">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-blue-600" />
                <p>טוען נתונים...</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Debug Info */}
            <Alert className="bg-blue-50 border-blue-200">
                <AlertDescription className="text-xs font-mono">
                    Employee ID: {employee.id}<br />
                    Employee Name: {employee.full_name}<br />
                    Total Sales: {allSales.length}<br />
                    Monthly Records: {monthlyBreakdown.length}
                </AlertDescription>
            </Alert>

            {message && (
                <Alert className="bg-green-50 border-green-200">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <AlertDescription className="text-green-800">{message}</AlertDescription>
                </Alert>
            )}

            {errorMessage && (
                <Alert variant="destructive">
                    <AlertTriangle className="w-4 h-4" />
                    <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
            )}

            {/* כפתור רענון */}
            <div className="flex gap-2">
                {!showForm && (
                    <Button
                        onClick={() => setShowForm(true)}
                        className={`flex-1 h-12 ${isAdminView ? 'bg-purple-600 hover:bg-purple-700' : 'bg-blue-600 hover:bg-blue-700'}`}
                    >
                        <Plus className="w-4 h-4 mr-2" />
                        {isAdminView ? '➕ מכירה חדשה (מאושרת)' : '➕ מכירה חדשה'}
                    </Button>
                )}
                <Button
                    onClick={loadData}
                    variant="outline"
                    className="h-12"
                    disabled={isLoading}
                >
                    <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                </Button>
            </div>

            {showForm && (
                <Card className={`border-2 ${isAdminView ? 'border-purple-300 bg-purple-50' : 'border-blue-300'}`}>
                    <CardHeader className="py-3">
                        <div className="flex justify-between items-center">
                            <CardTitle className="text-base">
                                {editingSale ? '✏️ עריכת מכירה' : '➕ מכירה חדשה'}
                            </CardTitle>
                            <Button onClick={resetForm} variant="ghost" size="sm">
                                <X className="w-4 h-4" />
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="p-4">
                        <div className="grid grid-cols-2 gap-3 text-sm">
                            <div>
                                <Label>לקוח *</Label>
                                <Input
                                    value={formData.client_name}
                                    onChange={(e) => setFormData({...formData, client_name: e.target.value})}
                                    className="h-9"
                                />
                            </div>
                            <div>
                                <Label>טלפון *</Label>
                                <Input
                                    value={formData.client_phone}
                                    onChange={(e) => setFormData({...formData, client_phone: e.target.value})}
                                    className="h-9"
                                />
                            </div>
                            <div>
                                <Label>מוצר/קורס *</Label>
                                <Input
                                    value={formData.product_name}
                                    onChange={(e) => setFormData({...formData, product_name: e.target.value})}
                                    className="h-9"
                                />
                            </div>
                            <div>
                                <Label>סכום (₪) *</Label>
                                <Input
                                    type="number"
                                    value={formData.product_price}
                                    onChange={(e) => setFormData({...formData, product_price: parseFloat(e.target.value) || 0})}
                                    className="h-9"
                                />
                            </div>
                            <div>
                                <Label>תשלומים *</Label>
                                <Input
                                    type="number"
                                    min="1"
                                    max="60"
                                    value={formData.payment_count}
                                    onChange={(e) => setFormData({...formData, payment_count: parseInt(e.target.value) || 1})}
                                    className="h-9"
                                />
                            </div>
                            <div>
                                <Label>אמצעי</Label>
                                <Select
                                    value={formData.payment_method}
                                    onValueChange={(value) => setFormData({...formData, payment_method: value})}
                                >
                                    <SelectTrigger className="h-9">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="credit">💳 אשראי</SelectItem>
                                        <SelectItem value="bank_transfer">🏦 העברה</SelectItem>
                                        <SelectItem value="cash">💵 מזומן</SelectItem>
                                        <SelectItem value="standing_order">📝 הו"ק</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="col-span-2">
                                <Label>הערות</Label>
                                <Textarea
                                    value={formData.notes}
                                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                                    rows={2}
                                />
                            </div>
                        </div>
                        <div className="flex gap-2 mt-4">
                            <Button onClick={resetForm} variant="outline" className="flex-1" disabled={isSaving}>
                                ביטול
                            </Button>
                            <Button
                                onClick={handleSave}
                                disabled={isSaving}
                                className={`flex-1 ${isAdminView ? 'bg-purple-600' : 'bg-green-600'}`}
                            >
                                {isSaving ? 'שומר...' : <><Save className="w-4 h-4 mr-2" />שמור</>}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* פריסה חודשית */}
            <Card className="border-2 border-purple-300">
                <CardHeader className="bg-purple-50 py-2">
                    <div className="flex justify-between items-center">
                        <CardTitle className="text-sm">📅 פריסה חודשית - {selectedYear}</CardTitle>
                        <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
                            <SelectTrigger className="w-20 h-7 text-xs">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {[2024, 2025, 2026, 2027].map(y => (
                                    <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <table className="w-full text-xs">
                        <thead>
                            <tr className="bg-purple-100">
                                <th className="p-2 text-right border border-purple-200">חודש</th>
                                <th className="p-2 text-center border border-purple-200">סה"כ גבייה</th>
                                <th className="p-2 text-center border border-purple-200">עמלה</th>
                                <th className="p-2 text-center border border-purple-200">מכירות</th>
                            </tr>
                        </thead>
                        <tbody>
                            {monthlyBreakdown.length === 0 ? (
                                <tr><td colSpan="4" className="p-4 text-center text-gray-500">אין נתונים</td></tr>
                            ) : (
                                <>
                                    {monthlyBreakdown.map((m, i) => (
                                        <tr key={m.month} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                                            <td className="p-2 border">{getMonthName(m.month)}</td>
                                            <td className="p-2 text-center font-bold text-blue-700 border">₪{m.total.toFixed(2)}</td>
                                            <td className="p-2 text-center font-bold text-green-700 border">₪{m.commission.toFixed(2)}</td>
                                            <td className="p-2 text-center border">{m.count}</td>
                                        </tr>
                                    ))}
                                    <tr className="bg-purple-200 font-bold">
                                        <td className="p-2 border">סה"כ</td>
                                        <td className="p-2 text-center border">₪{monthlyBreakdown.reduce((s, m) => s + m.total, 0).toFixed(2)}</td>
                                        <td className="p-2 text-center border">₪{totalCommission.toFixed(2)}</td>
                                        <td className="p-2 text-center border">{monthlyBreakdown.reduce((s, m) => s + m.count, 0)}</td>
                                    </tr>
                                </>
                            )}
                        </tbody>
                    </table>
                </CardContent>
            </Card>

            {/* טבלת מכירות */}
            <Card>
                <CardHeader className="py-2">
                    <CardTitle className="text-sm">📋 כל המכירות ({allSales.length})</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="bg-gray-100">
                                    <th className="p-2 text-right border">#</th>
                                    <th className="p-2 text-right border">תאריך</th>
                                    <th className="p-2 text-right border">לקוח</th>
                                    <th className="p-2 text-right border">טלפון</th>
                                    <th className="p-2 text-right border">מוצר</th>
                                    <th className="p-2 text-center border">סכום</th>
                                    <th className="p-2 text-center border">תשלומים</th>
                                    <th className="p-2 text-center border">אמצעי</th>
                                    <th className="p-2 text-center border">סטטוס</th>
                                    <th className="p-2 text-center border">פעולות</th>
                                </tr>
                            </thead>
                            <tbody>
                                {allSales.length === 0 ? (
                                    <tr>
                                        <td colSpan="10" className="p-6 text-center text-gray-500">
                                            אין מכירות<br />
                                            <span className="text-xs">לחץ על "הוסף מכירה חדשה" כדי להתחיל</span>
                                        </td>
                                    </tr>
                                ) : (
                                    allSales.map((sale, idx) => (
                                        <tr
                                            key={sale.id}
                                            className={`hover:bg-gray-100 ${
                                                sale.approval_status === 'approved' ? 'bg-green-50' :
                                                sale.approval_status === 'rejected' ? 'bg-red-50' :
                                                'bg-orange-50'
                                            }`}
                                        >
                                            <td className="p-2 border">{idx + 1}</td>
                                            <td className="p-2 border">
                                                {new Date(sale.sale_date).toLocaleDateString('he-IL')}
                                            </td>
                                            <td className="p-2 border">{sale.client_name}</td>
                                            <td className="p-2 border">{sale.client_phone}</td>
                                            <td className="p-2 border">{sale.product_name}</td>
                                            <td className="p-2 text-center font-bold text-blue-700 border">
                                                ₪{sale.product_price.toFixed(2)}
                                            </td>
                                            <td className="p-2 text-center border">{sale.payment_count}</td>
                                            <td className="p-2 text-center border">
                                                {sale.payment_method === 'credit' && '💳'}
                                                {sale.payment_method === 'bank_transfer' && '🏦'}
                                                {sale.payment_method === 'cash' && '💵'}
                                                {sale.payment_method === 'standing_order' && '📝'}
                                            </td>
                                            <td className="p-2 text-center border">
                                                <Badge className={`text-[10px] px-1 ${
                                                    sale.approval_status === 'approved' ? 'bg-green-600' :
                                                    sale.approval_status === 'rejected' ? 'bg-red-600' :
                                                    'bg-orange-600'
                                                }`}>
                                                    {sale.approval_status === 'approved' && '✓'}
                                                    {sale.approval_status === 'pending' && '⏳'}
                                                    {sale.approval_status === 'rejected' && '✗'}
                                                </Badge>
                                            </td>
                                            <td className="p-2 border">
                                                <div className="flex gap-1 justify-center">
                                                    <Button
                                                        onClick={() => handleEdit(sale)}
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-6 w-6 p-0"
                                                        title="ערוך"
                                                    >
                                                        <Edit2 className="w-3 h-3" />
                                                    </Button>
                                                    {isAdminView && sale.approval_status === 'pending' && (
                                                        <Button
                                                            onClick={() => handleReject(sale)}
                                                            size="sm"
                                                            variant="ghost"
                                                            className="h-6 w-6 p-0 text-orange-600"
                                                            title="דחה"
                                                        >
                                                            <XCircle className="w-3 h-3" />
                                                        </Button>
                                                    )}
                                                    <Button
                                                        onClick={() => handleDelete(sale)}
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-6 w-6 p-0 text-red-600"
                                                        title="מחק"
                                                    >
                                                        <Trash2 className="w-3 h-3" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
