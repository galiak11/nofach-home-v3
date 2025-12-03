import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { 
    DollarSign, FileText, TrendingUp, Calendar, 
    ChevronDown, ChevronUp, Loader2, Edit, Trash2,
    Check, X, Plus, Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import SaleFormModal from './SaleFormModal';

export default function EmployeeSalesSheet({ 
    employee, 
    onClose, 
    setMessage, 
    setErrorMessage 
}) {
    const [sales, setSales] = useState([]);
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('all_sales');
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [expandedSale, setExpandedSale] = useState(null);
    const [showSaleForm, setShowSaleForm] = useState(false);
    const [editingSale, setEditingSale] = useState(null);

    useEffect(() => {
        loadSalesData();
    }, [employee.id]);

    const loadSalesData = async () => {
        try {
            setLoading(true);
            const [salesData, paymentsData] = await Promise.all([
                base44.entities.Sales.filter({ employee_id: employee.id }),
                base44.entities.MonthlyPayment.filter({ employee_id: employee.id })
            ]);
            
            setSales(salesData || []);
            setPayments(paymentsData || []);
        } catch (error) {
            console.error('Error loading sales:', error);
            setErrorMessage?.('שגיאה בטעינת נתוני מכירות');
        } finally {
            setLoading(false);
        }
    };

    const calculateTotalSales = () => {
        return sales.reduce((sum, sale) => {
            if (sale.approval_status === 'approved') {
                const price = sale.product_price || 0;
                const qty = sale.quantity || 0;
                const disc = sale.discount || 0;
                return sum + (price * qty - disc);
            }
            return sum;
        }, 0);
    };

    const calculateMonthlyBreakdown = () => {
        const monthlyData = {};
        
        payments
            .filter(p => p.payment_year === selectedYear && p.payment_status === 'paid')
            .forEach(payment => {
                const key = `${payment.payment_year}-${payment.payment_month}`;
                if (!monthlyData[key]) {
                    monthlyData[key] = {
                        month: payment.payment_month,
                        year: payment.payment_year,
                        totalAmount: 0,
                        commission: 0,
                        paymentsCount: 0
                    };
                }
                monthlyData[key].totalAmount += (payment.payment_amount || 0);
                monthlyData[key].commission += (payment.commission_amount || 0);
                monthlyData[key].paymentsCount += 1;
            });

        return Object.values(monthlyData).sort((a, b) => a.month - b.month);
    };

    const toggleSaleExpansion = (saleId) => {
        setExpandedSale(expandedSale === saleId ? null : saleId);
    };

    const getSalePayments = (saleId) => {
        return payments.filter(p => p.sale_id === saleId);
    };

    const handleDeleteSale = async (saleId) => {
        if (!window.confirm('האם למחוק מכירה זו?')) return;

        try {
            await base44.entities.Sales.delete(saleId);
            await base44.entities.MonthlyPayment.filter({ sale_id: saleId }).then(payments => {
                payments.forEach(p => base44.entities.MonthlyPayment.delete(p.id));
            });
            setMessage?.('✅ המכירה נמחקה בהצלחה');
            loadSalesData();
        } catch (error) {
            console.error('Error deleting sale:', error);
            setErrorMessage?.('שגיאה במחיקת המכירה');
        }
    };

    const downloadSalesCSV = () => {
        const headers = 'תאריך,לקוח,טלפון,מוצר,מחיר,כמות,הנחה,סה"כ,תשלומים,סטטוס';
        const rows = sales.map(s => {
            const total = (s.product_price || 0) * (s.quantity || 0) - (s.discount || 0);
            return `${s.sale_date},"${s.client_name}","${s.client_phone}","${s.product_name}",${s.product_price},${s.quantity},${s.discount},${total},${s.payment_count},${s.approval_status}`;
        }).join('\n');

        const csv = headers + '\n' + rows;
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `מכירות_${employee.full_name}_${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
    };

    const months = [
        'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
        'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'
    ];

    const statusBadge = (status) => {
        const badges = {
            pending: { color: 'bg-yellow-100 text-yellow-800', text: 'ממתין לאישור' },
            approved: { color: 'bg-green-100 text-green-800', text: 'מאושר' },
            rejected: { color: 'bg-red-100 text-red-800', text: 'נדחה' }
        };
        const badge = badges[status] || badges.pending;
        return <Badge className={badge.color}>{badge.text}</Badge>;
    };

    if (loading) {
        return (
            <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center">
                <Card className="max-w-md">
                    <CardContent className="p-8 text-center">
                        <Loader2 className="w-12 h-12 animate-spin mx-auto text-blue-600 mb-4" />
                        <p>טוען נתוני מכירות...</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 bg-black/50 z-[100] overflow-y-auto p-4" onClick={onClose}>
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-6xl mx-auto my-8"
                onClick={(e) => e.stopPropagation()}
            >
                <Card className="bg-white">
                    <CardHeader className="border-b">
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="flex items-center gap-2 mb-2">
                                    <FileText className="w-6 h-6 text-blue-600" />
                                    גיליון מכירות: {employee.full_name}
                                </CardTitle>
                                <div className="flex items-center gap-4 text-sm text-gray-600">
                                    <div>Employee ID: {employee.id}</div>
                                    <div>סה"כ מכירות: {sales.length}</div>
                                    <div className="font-bold text-green-600">
                                        סה"כ מאושר: ₪{calculateTotalSales().toFixed(2)}
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Button onClick={downloadSalesCSV} variant="outline" size="sm">
                                    <Download className="w-4 h-4 mr-2" />
                                    ייצא לאקסל
                                </Button>
                                <Button onClick={onClose} variant="outline">
                                    <X className="w-5 h-5" />
                                </Button>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="p-6">
                        <div className="flex justify-between items-center mb-4">
                            <div className="flex gap-2 border-b">
                                <Button
                                    onClick={() => setActiveTab('all_sales')}
                                    variant={activeTab === 'all_sales' ? 'default' : 'ghost'}
                                    className="rounded-b-none"
                                >
                                    <FileText className="w-4 h-4 mr-2" />
                                    כל המכירות
                                </Button>
                                <Button
                                    onClick={() => setActiveTab('monthly')}
                                    variant={activeTab === 'monthly' ? 'default' : 'ghost'}
                                    className="rounded-b-none"
                                >
                                    <Calendar className="w-4 h-4 mr-2" />
                                    פריסה חודשית
                                </Button>
                            </div>
                            
                            <Button
                                onClick={() => {
                                    setEditingSale(null);
                                    setShowSaleForm(true);
                                }}
                                className="bg-green-600 hover:bg-green-700"
                            >
                                <Plus className="w-4 h-4 mr-2" />
                                מכירה חדשה
                            </Button>
                        </div>

                        {activeTab === 'all_sales' && (
                            <div className="space-y-3">
                                {sales.length === 0 ? (
                                    <div className="text-center py-12 text-gray-500">
                                        <FileText className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                                        <p>אין מכירות לעובד זה</p>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead className="bg-gray-100">
                                                <tr>
                                                    <th className="p-2 text-right">#</th>
                                                    <th className="p-2 text-right">תאריך</th>
                                                    <th className="p-2 text-right">לקוח</th>
                                                    <th className="p-2 text-right">טלפון</th>
                                                    <th className="p-2 text-right">מוצר</th>
                                                    <th className="p-2 text-right">סכום</th>
                                                    <th className="p-2 text-right">תשלומים</th>
                                                    <th className="p-2 text-right">סטטוס</th>
                                                    <th className="p-2 text-right">פעולות</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {sales.map((sale, index) => {
                                                    const salePayments = getSalePayments(sale.id);
                                                    const total = (sale.product_price || 0) * (sale.quantity || 0) - (sale.discount || 0);
                                                    
                                                    return (
                                                        <React.Fragment key={sale.id}>
                                                            <tr className="border-b hover:bg-gray-50">
                                                                <td className="p-2">{index + 1}</td>
                                                                <td className="p-2">{new Date(sale.sale_date).toLocaleDateString('he-IL')}</td>
                                                                <td className="p-2 font-medium">{sale.client_name}</td>
                                                                <td className="p-2">{sale.client_phone}</td>
                                                                <td className="p-2">{sale.product_name}</td>
                                                                <td className="p-2 font-bold">₪{total.toFixed(2)}</td>
                                                                <td className="p-2">{sale.payment_count}</td>
                                                                <td className="p-2">{statusBadge(sale.approval_status)}</td>
                                                                <td className="p-2">
                                                                    <div className="flex gap-1">
                                                                        <Button
                                                                            onClick={() => toggleSaleExpansion(sale.id)}
                                                                            variant="ghost"
                                                                            size="sm"
                                                                        >
                                                                            {expandedSale === sale.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                                                        </Button>
                                                                        <Button
                                                                            onClick={() => {
                                                                                setEditingSale(sale);
                                                                                setShowSaleForm(true);
                                                                            }}
                                                                            variant="ghost"
                                                                            size="sm"
                                                                        >
                                                                            <Edit className="w-4 h-4" />
                                                                        </Button>
                                                                        <Button
                                                                            onClick={() => handleDeleteSale(sale.id)}
                                                                            variant="ghost"
                                                                            size="sm"
                                                                            className="text-red-600"
                                                                        >
                                                                            <Trash2 className="w-4 h-4" />
                                                                        </Button>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                            
                                                            <AnimatePresence>
                                                                {expandedSale === sale.id && (
                                                                    <motion.tr
                                                                        initial={{ opacity: 0 }}
                                                                        animate={{ opacity: 1 }}
                                                                        exit={{ opacity: 0 }}
                                                                    >
                                                                        <td colSpan="9" className="p-4 bg-blue-50">
                                                                            <div className="space-y-3">
                                                                                <h4 className="font-bold">פירוט תשלומים:</h4>
                                                                                {salePayments.length === 0 ? (
                                                                                    <p className="text-sm text-gray-500">אין תשלומים רשומים</p>
                                                                                ) : (
                                                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                                                                        {salePayments.map(payment => (
                                                                                            <div key={payment.id} className="bg-white p-3 rounded border">
                                                                                                <div className="flex justify-between items-start">
                                                                                                    <div>
                                                                                                        <div className="font-medium">
                                                                                                            תשלום {payment.payment_number}/{sale.payment_count}
                                                                                                        </div>
                                                                                                        <div className="text-sm text-gray-600">
                                                                                                            {new Date(payment.payment_date).toLocaleDateString('he-IL')}
                                                                                                        </div>
                                                                                                        <div className="text-sm">
                                                                                                            {months[payment.payment_month - 1]} {payment.payment_year}
                                                                                                        </div>
                                                                                                    </div>
                                                                                                    <div className="text-left">
                                                                                                        <div className="font-bold text-green-600">
                                                                                                            ₪{(payment.payment_amount || 0).toFixed(2)}
                                                                                                        </div>
                                                                                                        <Badge className={
                                                                                                            payment.payment_status === 'paid' ? 'bg-green-100 text-green-800' :
                                                                                                            payment.payment_status === 'cancelled' ? 'bg-red-100 text-red-800' :
                                                                                                            'bg-yellow-100 text-yellow-800'
                                                                                                        }>
                                                                                                            {payment.payment_status === 'paid' ? 'שולם' : 
                                                                                                             payment.payment_status === 'cancelled' ? 'בוטל' : 'ממתין'}
                                                                                                        </Badge>
                                                                                                    </div>
                                                                                                </div>
                                                                                            </div>
                                                                                        ))}
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        </td>
                                                                    </motion.tr>
                                                                )}
                                                            </AnimatePresence>
                                                        </React.Fragment>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'monthly' && (
                            <div className="space-y-4">
                                <div className="flex items-center gap-4">
                                    <Label>שנה:</Label>
                                    <select
                                        value={selectedYear}
                                        onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                                        className="border rounded px-3 py-2"
                                    >
                                        {[2023, 2024, 2025, 2026].map(year => (
                                            <option key={year} value={year}>{year}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead className="bg-purple-100">
                                            <tr>
                                                <th className="p-3 text-right">חודש</th>
                                                <th className="p-3 text-right">סה"כ בגי"ה</th>
                                                <th className="p-3 text-right">עמלה</th>
                                                <th className="p-3 text-right">תשלומים</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {calculateMonthlyBreakdown().length === 0 ? (
                                                <tr>
                                                    <td colSpan="4" className="p-8 text-center text-gray-500">
                                                        אין נתונים לשנה {selectedYear}
                                                    </td>
                                                </tr>
                                            ) : (
                                                calculateMonthlyBreakdown().map((data) => (
                                                    <tr key={`${data.year}-${data.month}`} className="border-b hover:bg-gray-50">
                                                        <td className="p-3 font-medium">{months[data.month - 1]}</td>
                                                        <td className="p-3 font-bold text-green-600">₪{data.totalAmount.toFixed(2)}</td>
                                                        <td className="p-3 font-bold text-blue-600">₪{data.commission.toFixed(2)}</td>
                                                        <td className="p-3">{data.paymentsCount}</td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </motion.div>

            {showSaleForm && (
                <SaleFormModal
                    employeeId={employee.id}
                    employeeName={employee.full_name}
                    sale={editingSale}
                    onClose={() => {
                        setShowSaleForm(false);
                        setEditingSale(null);
                    }}
                    onSuccess={() => {
                        loadSalesData();
                    }}
                    setMessage={setMessage}
                    setErrorMessage={setErrorMessage}
                />
            )}
        </div>
    );
}