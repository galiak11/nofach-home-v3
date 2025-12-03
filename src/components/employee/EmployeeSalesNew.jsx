import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
    DollarSign, Calendar, Users, TrendingUp, Plus, CheckCircle, 
    AlertTriangle, Clock, Loader2, FileText, CreditCard
} from 'lucide-react';

export default function EmployeeSalesNew({ employee }) {
    const [mySales, setMySales] = useState([]);
    const [myMonthlyPayments, setMyMonthlyPayments] = useState([]);
    const [isLoadingSales, setIsLoadingSales] = useState(true);
    const [showNewSaleForm, setShowNewSaleForm] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');

    const [newSale, setNewSale] = useState({
        client_name: '',
        client_phone: '',
        client_email: '',
        product_name: '',
        product_price: 0,
        quantity: 1,
        discount: 0,
        paid_amount: 0,
        payment_method: 'credit',
        payment_count: 1,
        notes: ''
    });

    useEffect(() => {
        loadMySales();
        loadMyMonthlyPayments();
    }, [employee.id]);

    const loadMySales = async () => {
        try {
            setIsLoadingSales(true);
            const all = await base44.entities.Sales.list('-sale_date');
            const mine = all.filter(s => s.employee_name === employee.full_name);
            setMySales(mine);
        } catch (error) {
            console.error('Error loading sales:', error);
        } finally {
            setIsLoadingSales(false);
        }
    };

    const loadMyMonthlyPayments = async () => {
        try {
            const all = await base44.entities.MonthlyPayment.list('payment_month');
            const mine = all.filter(p => p.employee_name === employee.full_name);
            setMyMonthlyPayments(mine);
        } catch (error) {
            console.error('Error loading monthly payments:', error);
        }
    };

    const calculateCommission = (saleAmount) => {
        if (employee.fixed_commission_amount && employee.fixed_commission_amount > 0) {
            return employee.fixed_commission_amount;
        }
        if (employee.commission_percentage && employee.commission_percentage > 0) {
            return (saleAmount * employee.commission_percentage) / 100;
        }
        return 0;
    };

    const handleSubmitSale = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        setMessage('');
        setErrorMessage('');

        try {
            const totalPrice = newSale.product_price * newSale.quantity;
            const finalAmount = totalPrice - newSale.discount;
            
            // יצירת המכירה
            const saleData = {
                sale_date: new Date().toISOString().split('T')[0],
                employee_name: employee.full_name,
                client_name: newSale.client_name,
                client_phone: newSale.client_phone,
                client_email: newSale.client_email,
                product_name: newSale.product_name,
                product_price: newSale.product_price,
                quantity: newSale.quantity,
                discount: newSale.discount,
                paid_amount: newSale.paid_amount,
                payment_method: newSale.payment_method,
                payment_count: newSale.payment_count,
                sale_status: newSale.paid_amount >= finalAmount ? 'completed' : 'active',
                notes: newSale.notes
            };

            const createdSale = await base44.entities.Sales.create(saleData);

            // יצירת תשלומים חודשיים
            if (newSale.payment_count > 1) {
                const monthlyAmount = finalAmount / newSale.payment_count;
                const monthlyCommission = calculateCommission(finalAmount) / newSale.payment_count;
                
                const now = new Date();
                const monthlyPayments = [];
                
                for (let i = 0; i < newSale.payment_count; i++) {
                    const paymentDate = new Date(now);
                    paymentDate.setMonth(paymentDate.getMonth() + i);
                    
                    monthlyPayments.push({
                        sale_id: createdSale.id,
                        employee_name: employee.full_name,
                        employee_id: employee.id,
                        client_name: newSale.client_name,
                        client_phone: newSale.client_phone,
                        product_name: newSale.product_name,
                        payment_month: `${paymentDate.getFullYear()}-${String(paymentDate.getMonth() + 1).padStart(2, '0')}`,
                        payment_number: i + 1,
                        total_payments: newSale.payment_count,
                        monthly_amount: monthlyAmount,
                        commission_amount: monthlyCommission,
                        payment_status: i === 0 && newSale.paid_amount >= monthlyAmount ? 'collected' : 'pending',
                        original_sale_date: saleData.sale_date
                    });
                }

                await base44.entities.MonthlyPayment.bulkCreate(monthlyPayments);
            }

            setMessage(`✅ המכירה נוספה בהצלחה!\n\n💰 סכום: ₪${finalAmount}\n📅 ${newSale.payment_count} תשלומים\n💎 עמלה: ₪${calculateCommission(finalAmount).toFixed(2)}`);
            
            // איפוס הטופס
            setNewSale({
                client_name: '',
                client_phone: '',
                client_email: '',
                product_name: '',
                product_price: 0,
                quantity: 1,
                discount: 0,
                paid_amount: 0,
                payment_method: 'credit',
                payment_count: 1,
                notes: ''
            });
            
            setShowNewSaleForm(false);
            loadMySales();
            loadMyMonthlyPayments();
            
        } catch (error) {
            console.error('Error creating sale:', error);
            setErrorMessage('❌ שגיאה בשמירת המכירה. נסה שוב.');
        } finally {
            setIsSaving(false);
        }
    };

    // תחשיב רק מכירות מאושרות (או ללא סטטוס אישור - רשומות ישנות)
    const approvedSales = mySales.filter(s => !s.approval_status || s.approval_status === 'approved');
    const totalSales = approvedSales.reduce((sum, s) => sum + ((s.product_price * s.quantity) - s.discount), 0);
    const totalCommissions = approvedSales.reduce((sum, s) => sum + calculateCommission((s.product_price * s.quantity) - s.discount), 0);

    // חישובים לפי חודשים - רק מכירות מאושרות
    const monthlyStats = {};
    const approvedSaleIds = approvedSales.map(s => s.id);
    myMonthlyPayments.filter(p => approvedSaleIds.includes(p.sale_id)).forEach(payment => {
        if (!monthlyStats[payment.payment_month]) {
            monthlyStats[payment.payment_month] = {
                total: 0,
                commission: 0,
                count: 0,
                collected: 0,
                pending: 0
            };
        }
        monthlyStats[payment.payment_month].total += payment.monthly_amount;
        monthlyStats[payment.payment_month].commission += payment.commission_amount;
        monthlyStats[payment.payment_month].count += 1;
        if (payment.payment_status === 'collected') {
            monthlyStats[payment.payment_month].collected += payment.monthly_amount;
        } else {
            monthlyStats[payment.payment_month].pending += payment.monthly_amount;
        }
    });

    return (
        <div className="space-y-6">
            {/* סטטיסטיקות */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="bg-gradient-to-br from-green-50 to-emerald-50">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600">סה״כ מכירות מאושרות</p>
                                <p className="text-2xl font-bold text-green-700">₪{totalSales.toFixed(2)}</p>
                            </div>
                            <DollarSign className="w-12 h-12 text-green-600 opacity-50" />
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-blue-50 to-indigo-50">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600">סה״כ עמלות מאושרות</p>
                                <p className="text-2xl font-bold text-blue-700">₪{totalCommissions.toFixed(2)}</p>
                            </div>
                            <TrendingUp className="w-12 h-12 text-blue-600 opacity-50" />
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-purple-50 to-pink-50">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600">מכירות מאושרות</p>
                                <p className="text-2xl font-bold text-purple-700">{approvedSales.length}</p>
                            </div>
                            <CheckCircle className="w-12 h-12 text-purple-600 opacity-50" />
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-orange-50 to-yellow-50">
                <CardContent className="p-4">
                <div className="flex items-center justify-between">
                <div>
                <p className="text-sm text-gray-600">ממתינות לאישור</p>
                <p className="text-2xl font-bold text-orange-700">{mySales.filter(s => s.approval_status && s.approval_status === 'pending').length}</p>
                </div>
                <Clock className="w-12 h-12 text-orange-600 opacity-50" />
                </div>
                </CardContent>
                </Card>
            </div>

            {/* הודעות */}
            {message && (
                <Alert className="bg-green-50 border-green-200">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <AlertDescription className="text-green-800 whitespace-pre-wrap">{message}</AlertDescription>
                </Alert>
            )}

            {errorMessage && (
                <Alert variant="destructive">
                    <AlertTriangle className="w-4 h-4" />
                    <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
            )}

            {/* כפתור הוספת מכירה */}
            <Button
                onClick={() => setShowNewSaleForm(!showNewSaleForm)}
                className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
            >
                <Plus className="w-5 h-5 mr-2" />
                {showNewSaleForm ? 'ביטול' : 'רישום מכירה חדשה'}
            </Button>

            {/* טופס מכירה חדשה */}
            {showNewSaleForm && (
                <Card className="border-2 border-green-200">
                    <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50">
                        <CardTitle className="flex items-center gap-2">
                            <Plus className="w-5 h-5 text-green-600" />
                            רישום מכירה חדשה
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6">
                        <form onSubmit={handleSubmitSale} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="client_name">שם לקוח *</Label>
                                    <Input
                                        id="client_name"
                                        value={newSale.client_name}
                                        onChange={(e) => setNewSale({...newSale, client_name: e.target.value})}
                                        required
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="client_phone">טלפון *</Label>
                                    <Input
                                        id="client_phone"
                                        type="tel"
                                        value={newSale.client_phone}
                                        onChange={(e) => setNewSale({...newSale, client_phone: e.target.value})}
                                        required
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="client_email">דוא״ל</Label>
                                    <Input
                                        id="client_email"
                                        type="email"
                                        value={newSale.client_email}
                                        onChange={(e) => setNewSale({...newSale, client_email: e.target.value})}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="product_name">שם מוצר/קורס *</Label>
                                    <Input
                                        id="product_name"
                                        value={newSale.product_name}
                                        onChange={(e) => setNewSale({...newSale, product_name: e.target.value})}
                                        required
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="product_price">מחיר ליחידה (₪) *</Label>
                                    <Input
                                        id="product_price"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={newSale.product_price}
                                        onChange={(e) => setNewSale({...newSale, product_price: parseFloat(e.target.value) || 0})}
                                        required
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="quantity">כמות *</Label>
                                    <Input
                                        id="quantity"
                                        type="number"
                                        min="1"
                                        value={newSale.quantity}
                                        onChange={(e) => setNewSale({...newSale, quantity: parseInt(e.target.value) || 1})}
                                        required
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="discount">הנחה (₪)</Label>
                                    <Input
                                        id="discount"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={newSale.discount}
                                        onChange={(e) => setNewSale({...newSale, discount: parseFloat(e.target.value) || 0})}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="paid_amount">סכום ששולם כבר (₪)</Label>
                                    <Input
                                        id="paid_amount"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={newSale.paid_amount}
                                        onChange={(e) => setNewSale({...newSale, paid_amount: parseFloat(e.target.value) || 0})}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="payment_method">אמצעי תשלום *</Label>
                                    <Select
                                        value={newSale.payment_method}
                                        onValueChange={(value) => setNewSale({...newSale, payment_method: value})}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="credit">כרטיס אשראי</SelectItem>
                                            <SelectItem value="bank_transfer">העברה בנקאית</SelectItem>
                                            <SelectItem value="cash">מזומן</SelectItem>
                                            <SelectItem value="standing_order">הוראת קבע</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <Label htmlFor="payment_count">מספר תשלומים *</Label>
                                    <Input
                                        id="payment_count"
                                        type="number"
                                        min="1"
                                        max="60"
                                        value={newSale.payment_count}
                                        onChange={(e) => setNewSale({...newSale, payment_count: parseInt(e.target.value) || 1})}
                                        required
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <Label htmlFor="notes">הערות</Label>
                                    <Textarea
                                        id="notes"
                                        value={newSale.notes}
                                        onChange={(e) => setNewSale({...newSale, notes: e.target.value})}
                                        rows={3}
                                    />
                                </div>
                            </div>

                            {/* תצוגת חישוב */}
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                <h4 className="font-bold mb-2">סיכום עסקה:</h4>
                                <div className="space-y-1 text-sm">
                                    <p>מחיר: ₪{(newSale.product_price * newSale.quantity).toFixed(2)}</p>
                                    <p>הנחה: -₪{newSale.discount.toFixed(2)}</p>
                                    <p className="font-bold text-lg">סה״כ: ₪{((newSale.product_price * newSale.quantity) - newSale.discount).toFixed(2)}</p>
                                    <p>תשלום חודשי: ₪{(((newSale.product_price * newSale.quantity) - newSale.discount) / newSale.payment_count).toFixed(2)}</p>
                                    <p className="text-green-700 font-bold">
                                        💎 עמלה שלך: ₪{calculateCommission((newSale.product_price * newSale.quantity) - newSale.discount).toFixed(2)}
                                    </p>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setShowNewSaleForm(false)}
                                    disabled={isSaving}
                                    className="flex-1"
                                >
                                    ביטול
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={isSaving}
                                    className="flex-1 bg-green-600 hover:bg-green-700"
                                >
                                    {isSaving ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            שומר...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle className="w-4 h-4 mr-2" />
                                            שמור מכירה
                                        </>
                                    )}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            {/* פריסת תשלומים חודשית */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-purple-600" />
                        פריסת תשלומים חודשית
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {Object.keys(monthlyStats).sort().reverse().map(month => {
                            const stats = monthlyStats[month];
                            return (
                                <div key={month} className="bg-gray-50 rounded-lg p-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <h4 className="font-bold text-lg">{month}</h4>
                                        <div className="flex gap-2">
                                            <span className="text-sm bg-green-100 text-green-800 px-2 py-1 rounded">
                                                {stats.count} תשלומים
                                            </span>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                        <div>
                                            <p className="text-gray-600">סה״כ</p>
                                            <p className="font-bold text-green-700">₪{stats.total.toFixed(2)}</p>
                                        </div>
                                        <div>
                                            <p className="text-gray-600">נגבה</p>
                                            <p className="font-bold text-blue-700">₪{stats.collected.toFixed(2)}</p>
                                        </div>
                                        <div>
                                            <p className="text-gray-600">ממתין</p>
                                            <p className="font-bold text-orange-700">₪{stats.pending.toFixed(2)}</p>
                                        </div>
                                        <div>
                                            <p className="text-gray-600">עמלה</p>
                                            <p className="font-bold text-purple-700">₪{stats.commission.toFixed(2)}</p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>

            {/* רשימת המכירות שלי */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <FileText className="w-5 h-5 text-blue-600" />
                        המכירות שלי ({mySales.length})
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoadingSales ? (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                        </div>
                    ) : mySales.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                            <FileText className="w-16 h-16 mx-auto mb-4 opacity-20" />
                            <p>אין מכירות עדיין</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {mySales.map(sale => {
                                const total = (sale.product_price * sale.quantity) - sale.discount;
                                const commission = calculateCommission(total);
                                
                                return (
                                    <div key={sale.id} className="bg-gray-50 rounded-lg p-4 border">
                                        <div className="flex items-start justify-between mb-2">
                                            <div className="flex-1">
                                                <h4 className="font-bold">{sale.client_name}</h4>
                                                <p className="text-sm text-gray-600">{sale.product_name}</p>
                                            </div>
                                            <div className="flex gap-2">
                                                {sale.approval_status && (
                                                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                                        sale.approval_status === 'approved' ? 'bg-green-100 text-green-800' :
                                                        sale.approval_status === 'rejected' ? 'bg-red-100 text-red-800' :
                                                        'bg-orange-100 text-orange-800'
                                                    }`}>
                                                        {sale.approval_status === 'approved' ? '✅ מאושר' :
                                                         sale.approval_status === 'rejected' ? '❌ נדחה' : '⏳ ממתין לאישור'}
                                                    </span>
                                                )}
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                                    sale.sale_status === 'completed' ? 'bg-green-100 text-green-800' :
                                                    sale.sale_status === 'active' ? 'bg-blue-100 text-blue-800' :
                                                    'bg-gray-100 text-gray-800'
                                                }`}>
                                                    {sale.sale_status === 'completed' ? '💰 הושלם' :
                                                     sale.sale_status === 'active' ? '🔄 פעיל' : sale.sale_status}
                                                </span>
                                            </div>
                                        </div>
                                        
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                                            <div>
                                                <p className="text-gray-600">סכום</p>
                                                <p className="font-bold">₪{total.toFixed(2)}</p>
                                            </div>
                                            <div>
                                                <p className="text-gray-600">תשלומים</p>
                                                <p className="font-bold">{sale.payment_count}</p>
                                            </div>
                                            <div>
                                                <p className="text-gray-600">עמלה</p>
                                                <p className="font-bold text-green-700">₪{commission.toFixed(2)}</p>
                                            </div>
                                            <div>
                                                <p className="text-gray-600">תאריך</p>
                                                <p className="font-bold">{sale.sale_date}</p>
                                            </div>
                                        </div>

                                        {sale.notes && (
                                            <div className="mt-2 pt-2 border-t">
                                                <p className="text-xs text-gray-600">{sale.notes}</p>
                                            </div>
                                        )}

                                        {sale.rejection_reason && (
                                            <div className="mt-2 pt-2 border-t bg-red-50 p-2 rounded">
                                                <p className="text-xs font-bold text-red-700">סיבת דחייה:</p>
                                                <p className="text-xs text-red-600">{sale.rejection_reason}</p>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}