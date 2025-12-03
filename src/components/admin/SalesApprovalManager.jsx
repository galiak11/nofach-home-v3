import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
    CheckCircle, XCircle, Clock, DollarSign, User, Phone,
    Calendar, CreditCard, FileText, AlertTriangle, Search,
    TrendingUp, Package
} from 'lucide-react';

export default function SalesApprovalManager({ setMessage, setErrorMessage }) {
    const [pendingSales, setPendingSales] = useState([]);
    const [approvedSales, setApprovedSales] = useState([]);
    const [rejectedSales, setRejectedSales] = useState([]);
    const [selectedSale, setSelectedSale] = useState(null);
    const [rejectionReason, setRejectionReason] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('pending');
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        loadSales();
    }, []);

    const loadSales = async () => {
        try {
            const all = await base44.entities.Sales.list('-sale_date');
            
            setPendingSales(all.filter(s => s.approval_status === 'pending'));
            setApprovedSales(all.filter(s => s.approval_status === 'approved'));
            setRejectedSales(all.filter(s => s.approval_status === 'rejected'));
        } catch (error) {
            console.error('Error loading sales:', error);
            setErrorMessage('❌ שגיאה בטעינת מכירות');
        }
    };

    const handleApproveSale = async (sale) => {
        if (!confirm(`✅ האם לאשר את המכירה של ${sale.employee_name}?\n\nלקוח: ${sale.client_name}\nסכום: ₪${sale.product_price}`)) {
            return;
        }

        setIsProcessing(true);
        try {
            await base44.entities.Sales.update(sale.id, {
                approval_status: 'approved',
                approved_by: 'Admin',
                approved_date: new Date().toISOString()
            });

            // עדכון סטטוס התשלומים החודשיים
            const allMonthly = await base44.entities.MonthlyPayment.list();
            const relatedPayments = allMonthly.filter(p => p.sale_id === sale.id);
            
            for (const payment of relatedPayments) {
                await base44.entities.MonthlyPayment.update(payment.id, {
                    payment_status: 'pending' // מוכן לגבייה
                });
            }

            setMessage(`✅ המכירה אושרה בהצלחה!\n\nעובד: ${sale.employee_name}\nסכום: ₪${sale.product_price}`);
            setSelectedSale(null);
            loadSales();
        } catch (error) {
            console.error('Error approving sale:', error);
            setErrorMessage('❌ שגיאה באישור המכירה');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleRejectSale = async (sale) => {
        if (!rejectionReason.trim()) {
            setErrorMessage('❌ יש להזין סיבת דחייה');
            return;
        }

        if (!confirm(`❌ האם לדחות את המכירה של ${sale.employee_name}?`)) {
            return;
        }

        setIsProcessing(true);
        try {
            await base44.entities.Sales.update(sale.id, {
                approval_status: 'rejected',
                rejection_reason: rejectionReason,
                approved_by: 'Admin',
                approved_date: new Date().toISOString()
            });

            // עדכון סטטוס התשלומים החודשיים
            const allMonthly = await base44.entities.MonthlyPayment.list();
            const relatedPayments = allMonthly.filter(p => p.sale_id === sale.id);
            
            for (const payment of relatedPayments) {
                await base44.entities.MonthlyPayment.update(payment.id, {
                    payment_status: 'cancelled'
                });
            }

            setMessage(`✅ המכירה נדחתה\n\nעובד: ${sale.employee_name}\nסיבה: ${rejectionReason}`);
            setSelectedSale(null);
            setRejectionReason('');
            loadSales();
        } catch (error) {
            console.error('Error rejecting sale:', error);
            setErrorMessage('❌ שגיאה בדחיית המכירה');
        } finally {
            setIsProcessing(false);
        }
    };

    const getMonthlyBreakdown = (sale) => {
        const months = [];
        const monthlyAmount = sale.product_price / sale.payment_count;
        const startDate = new Date(sale.sale_date);
        
        for (let i = 0; i < sale.payment_count; i++) {
            const month = new Date(startDate);
            month.setMonth(month.getMonth() + i);
            months.push({
                month: `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`,
                amount: monthlyAmount,
                display: `${String(month.getMonth() + 1).padStart(2, '0')}/${month.getFullYear().toString().slice(2)}`
            });
        }
        
        return months;
    };

    const getSalesToDisplay = () => {
        let sales = [];
        if (filterStatus === 'pending') sales = pendingSales;
        if (filterStatus === 'approved') sales = approvedSales;
        if (filterStatus === 'rejected') sales = rejectedSales;

        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            sales = sales.filter(s =>
                s.employee_name?.toLowerCase().includes(searchLower) ||
                s.client_name?.toLowerCase().includes(searchLower) ||
                s.client_phone?.includes(searchTerm) ||
                s.product_name?.toLowerCase().includes(searchLower)
            );
        }

        return sales;
    };

    const displaySales = getSalesToDisplay();
    const totalPending = pendingSales.reduce((sum, s) => sum + s.product_price, 0);
    const totalApproved = approvedSales.reduce((sum, s) => sum + s.product_price, 0);

    return (
        <div className="space-y-6">
            {/* כרטיסי סטטיסטיקות */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="bg-gradient-to-br from-orange-50 to-yellow-50 border-2 border-orange-200">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600">ממתינות לאישור</p>
                                <p className="text-2xl font-bold text-orange-700">₪{totalPending.toFixed(2)}</p>
                                <p className="text-xs text-gray-500">{pendingSales.length} מכירות</p>
                            </div>
                            <Clock className="w-12 h-12 text-orange-600 opacity-50" />
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600">מאושרות</p>
                                <p className="text-2xl font-bold text-green-700">₪{totalApproved.toFixed(2)}</p>
                                <p className="text-xs text-gray-500">{approvedSales.length} מכירות</p>
                            </div>
                            <CheckCircle className="w-12 h-12 text-green-600 opacity-50" />
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-red-50 to-pink-50 border-2 border-red-200">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600">נדחו</p>
                                <p className="text-2xl font-bold text-red-700">{rejectedSales.length}</p>
                                <p className="text-xs text-gray-500">מכירות</p>
                            </div>
                            <XCircle className="w-12 h-12 text-red-600 opacity-50" />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* פילטרים וחיפוש */}
            <Card>
                <CardContent className="p-4">
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="flex-1 relative">
                            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <Input
                                placeholder="חיפוש לפי עובד, לקוח, טלפון או מוצר..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pr-10"
                            />
                        </div>

                        <div className="flex gap-2">
                            <Button
                                onClick={() => setFilterStatus('pending')}
                                variant={filterStatus === 'pending' ? 'default' : 'outline'}
                                className={filterStatus === 'pending' ? 'bg-orange-600 hover:bg-orange-700' : ''}
                            >
                                <Clock className="w-4 h-4 mr-2" />
                                ממתינות ({pendingSales.length})
                            </Button>
                            <Button
                                onClick={() => setFilterStatus('approved')}
                                variant={filterStatus === 'approved' ? 'default' : 'outline'}
                                className={filterStatus === 'approved' ? 'bg-green-600 hover:bg-green-700' : ''}
                            >
                                <CheckCircle className="w-4 h-4 mr-2" />
                                מאושרות ({approvedSales.length})
                            </Button>
                            <Button
                                onClick={() => setFilterStatus('rejected')}
                                variant={filterStatus === 'rejected' ? 'default' : 'outline'}
                                className={filterStatus === 'rejected' ? 'bg-red-600 hover:bg-red-700' : ''}
                            >
                                <XCircle className="w-4 h-4 mr-2" />
                                נדחו ({rejectedSales.length})
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* רשימת מכירות */}
            <div className="grid grid-cols-1 gap-4">
                {displaySales.length === 0 ? (
                    <Card>
                        <CardContent className="p-8 text-center text-gray-500">
                            <Package className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                            <p className="text-lg">אין מכירות בקטגוריה זו</p>
                        </CardContent>
                    </Card>
                ) : (
                    displaySales.map((sale) => {
                        const months = getMonthlyBreakdown(sale);
                        const isSelected = selectedSale?.id === sale.id;

                        return (
                            <Card 
                                key={sale.id}
                                className={`border-2 transition-all ${
                                    sale.approval_status === 'approved' ? 'border-green-200 bg-green-50' :
                                    sale.approval_status === 'rejected' ? 'border-red-200 bg-red-50' :
                                    isSelected ? 'border-blue-500 shadow-xl' :
                                    'border-orange-200 bg-orange-50'
                                }`}
                            >
                                <CardHeader>
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-3 mb-2">
                                                <Badge className={`${
                                                    sale.approval_status === 'approved' ? 'bg-green-600' :
                                                    sale.approval_status === 'rejected' ? 'bg-red-600' :
                                                    'bg-orange-600'
                                                }`}>
                                                    {sale.approval_status === 'approved' && <><CheckCircle className="w-3 h-3 mr-1" /> מאושר</>}
                                                    {sale.approval_status === 'pending' && <><Clock className="w-3 h-3 mr-1" /> ממתין</>}
                                                    {sale.approval_status === 'rejected' && <><XCircle className="w-3 h-3 mr-1" /> נדחה</>}
                                                </Badge>
                                                <span className="text-sm text-gray-600">
                                                    {new Date(sale.sale_date).toLocaleDateString('he-IL')}
                                                </span>
                                            </div>
                                            <CardTitle className="text-xl">{sale.product_name}</CardTitle>
                                        </div>
                                        <div className="text-left">
                                            <div className="text-3xl font-bold text-purple-700">₪{sale.product_price.toFixed(2)}</div>
                                            <div className="text-sm text-gray-600">{sale.payment_count} תשלומים</div>
                                        </div>
                                    </div>
                                </CardHeader>

                                <CardContent>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                        <div className="flex items-center gap-2">
                                            <User className="w-5 h-5 text-blue-600" />
                                            <div>
                                                <div className="text-sm text-gray-600">עובד</div>
                                                <div className="font-semibold">{sale.employee_name}</div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <User className="w-5 h-5 text-green-600" />
                                            <div>
                                                <div className="text-sm text-gray-600">לקוח</div>
                                                <div className="font-semibold">{sale.client_name}</div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <Phone className="w-5 h-5 text-purple-600" />
                                            <div>
                                                <div className="text-sm text-gray-600">טלפון</div>
                                                <div className="font-semibold font-mono">{sale.client_phone}</div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <CreditCard className="w-5 h-5 text-orange-600" />
                                            <div>
                                                <div className="text-sm text-gray-600">אמצעי תשלום</div>
                                                <div className="font-semibold">
                                                    {sale.payment_method === 'credit' && 'אשראי'}
                                                    {sale.payment_method === 'bank_transfer' && 'העברה בנקאית'}
                                                    {sale.payment_method === 'cash' && 'מזומן'}
                                                    {sale.payment_method === 'standing_order' && 'הוראת קבע'}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* פריסה חודשית */}
                                    <div className="mb-4">
                                        <div className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                                            <Calendar className="w-4 h-4" />
                                            פריסה חודשית:
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            {months.map((m, i) => (
                                                <div 
                                                    key={i}
                                                    className="bg-blue-100 border border-blue-300 rounded-lg px-3 py-2 text-sm"
                                                >
                                                    <div className="font-bold text-blue-800">{m.display}</div>
                                                    <div className="text-blue-600">₪{m.amount.toFixed(2)}</div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {sale.notes && (
                                        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                                            <div className="text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2">
                                                <FileText className="w-4 h-4" />
                                                הערות:
                                            </div>
                                            <div className="text-sm text-gray-600">{sale.notes}</div>
                                        </div>
                                    )}

                                    {sale.rejection_reason && (
                                        <Alert variant="destructive" className="mb-4">
                                            <AlertTriangle className="w-4 h-4" />
                                            <AlertDescription>
                                                <strong>סיבת דחייה:</strong> {sale.rejection_reason}
                                            </AlertDescription>
                                        </Alert>
                                    )}

                                    {/* כפתורי פעולה */}
                                    {sale.approval_status === 'pending' && (
                                        <div className="space-y-3">
                                            {isSelected && (
                                                <div className="space-y-3 p-4 bg-white rounded-lg border-2 border-blue-200">
                                                    <div>
                                                        <label className="text-sm font-semibold text-gray-700 mb-2 block">
                                                            סיבת דחייה (אם נדחה):
                                                        </label>
                                                        <Textarea
                                                            value={rejectionReason}
                                                            onChange={(e) => setRejectionReason(e.target.value)}
                                                            placeholder="הזן סיבת דחייה..."
                                                            rows={3}
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            <div className="flex gap-3">
                                                {!isSelected && (
                                                    <Button
                                                        onClick={() => setSelectedSale(sale)}
                                                        variant="outline"
                                                        className="flex-1"
                                                    >
                                                        <FileText className="w-4 h-4 mr-2" />
                                                        פתח לטיפול
                                                    </Button>
                                                )}

                                                {isSelected && (
                                                    <>
                                                        <Button
                                                            onClick={() => {
                                                                setSelectedSale(null);
                                                                setRejectionReason('');
                                                            }}
                                                            variant="outline"
                                                            className="flex-1"
                                                            disabled={isProcessing}
                                                        >
                                                            ביטול
                                                        </Button>
                                                        <Button
                                                            onClick={() => handleRejectSale(sale)}
                                                            variant="destructive"
                                                            className="flex-1"
                                                            disabled={isProcessing}
                                                        >
                                                            <XCircle className="w-4 h-4 mr-2" />
                                                            דחה
                                                        </Button>
                                                        <Button
                                                            onClick={() => handleApproveSale(sale)}
                                                            className="flex-1 bg-green-600 hover:bg-green-700"
                                                            disabled={isProcessing}
                                                        >
                                                            <CheckCircle className="w-4 h-4 mr-2" />
                                                            אשר
                                                        </Button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {sale.approval_status === 'approved' && sale.approved_by && (
                                        <div className="text-sm text-gray-600 text-center p-2 bg-green-50 rounded">
                                            ✅ אושר על ידי {sale.approved_by} ב-{new Date(sale.approved_date).toLocaleDateString('he-IL')}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        );
                    })
                )}
            </div>
        </div>
    );
}