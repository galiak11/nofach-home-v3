import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Save, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function SaleFormModal({ 
    employeeId,
    employeeName,
    sale = null,
    onClose,
    onSuccess,
    setMessage,
    setErrorMessage 
}) {
    const [formData, setFormData] = useState({
        sale_date: sale?.sale_date || new Date().toISOString().split('T')[0],
        client_name: sale?.client_name || '',
        client_phone: sale?.client_phone || '',
        client_email: sale?.client_email || '',
        product_name: sale?.product_name || '',
        product_price: sale?.product_price || 0,
        quantity: sale?.quantity || 1,
        discount: sale?.discount || 0,
        payment_method: sale?.payment_method || 'credit',
        payment_count: sale?.payment_count || 1,
        first_payment_date: sale?.sale_date || new Date().toISOString().split('T')[0],
        notes: sale?.notes || ''
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!formData.client_name.trim() || !formData.client_phone.trim() || !formData.product_name.trim()) {
            setErrorMessage?.('שם לקוח, טלפון ומוצר הם שדות חובה');
            return;
        }

        setIsSubmitting(true);

        try {
            const saleData = {
                ...formData,
                employee_id: employeeId,
                employee_name: employeeName,
                approval_status: 'pending',
                sale_status: 'new'
            };

            let saleRecord;
            if (sale) {
                await base44.entities.Sales.update(sale.id, saleData);
                saleRecord = { ...sale, ...saleData };
            } else {
                saleRecord = await base44.entities.Sales.create(saleData);
            }

            // יצירת לוח תשלומים
            if (!sale) {
                const totalAmount = formData.product_price * formData.quantity - formData.discount;
                const paymentAmount = totalAmount / formData.payment_count;
                const firstDate = new Date(formData.first_payment_date);

                const payments = [];
                for (let i = 0; i < formData.payment_count; i++) {
                    const paymentDate = new Date(firstDate);
                    paymentDate.setMonth(paymentDate.getMonth() + i);

                    payments.push({
                        sale_id: saleRecord.id,
                        employee_id: employeeId,
                        employee_name: employeeName,
                        payment_number: i + 1,
                        payment_date: paymentDate.toISOString().split('T')[0],
                        payment_amount: paymentAmount,
                        payment_status: 'pending',
                        payment_month: paymentDate.getMonth() + 1,
                        payment_year: paymentDate.getFullYear(),
                        commission_amount: 0
                    });
                }

                await base44.entities.MonthlyPayment.bulkCreate(payments);
            }

            setMessage?.(`✅ המכירה ${sale ? 'עודכנה' : 'נוצרה'} בהצלחה`);
            onSuccess?.();
            onClose();
        } catch (error) {
            console.error('Error saving sale:', error);
            setErrorMessage?.('שגיאה בשמירת המכירה');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-[120] flex items-center justify-center p-4" onClick={onClose}>
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="max-w-2xl w-full"
                onClick={(e) => e.stopPropagation()}
            >
                <Card className="bg-white">
                    <CardHeader className="border-b">
                        <div className="flex items-center justify-between">
                            <CardTitle>
                                {sale ? 'עריכת מכירה' : 'מכירה חדשה'} - {employeeName}
                            </CardTitle>
                            <Button onClick={onClose} variant="ghost" size="icon">
                                <X className="w-5 h-5" />
                            </Button>
                        </div>
                    </CardHeader>

                    <CardContent className="p-6">
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="sale_date">תאריך עסקה *</Label>
                                    <Input
                                        id="sale_date"
                                        type="date"
                                        value={formData.sale_date}
                                        onChange={(e) => setFormData({...formData, sale_date: e.target.value})}
                                        required
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="client_name">שם לקוח *</Label>
                                    <Input
                                        id="client_name"
                                        value={formData.client_name}
                                        onChange={(e) => setFormData({...formData, client_name: e.target.value})}
                                        required
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="client_phone">טלפון *</Label>
                                    <Input
                                        id="client_phone"
                                        value={formData.client_phone}
                                        onChange={(e) => setFormData({...formData, client_phone: e.target.value})}
                                        required
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="client_email">מייל</Label>
                                    <Input
                                        id="client_email"
                                        type="email"
                                        value={formData.client_email}
                                        onChange={(e) => setFormData({...formData, client_email: e.target.value})}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="product_name">מוצר / קורס *</Label>
                                    <Input
                                        id="product_name"
                                        value={formData.product_name}
                                        onChange={(e) => setFormData({...formData, product_name: e.target.value})}
                                        required
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="product_price">מחיר ליחידה (₪) *</Label>
                                    <Input
                                        id="product_price"
                                        type="number"
                                        step="0.01"
                                        value={formData.product_price}
                                        onChange={(e) => setFormData({...formData, product_price: parseFloat(e.target.value) || 0})}
                                        required
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="quantity">כמות</Label>
                                    <Input
                                        id="quantity"
                                        type="number"
                                        min="1"
                                        value={formData.quantity}
                                        onChange={(e) => setFormData({...formData, quantity: parseInt(e.target.value) || 1})}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="discount">הנחה (₪)</Label>
                                    <Input
                                        id="discount"
                                        type="number"
                                        step="0.01"
                                        value={formData.discount}
                                        onChange={(e) => setFormData({...formData, discount: parseFloat(e.target.value) || 0})}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="payment_method">אמצעי תשלום</Label>
                                    <select
                                        id="payment_method"
                                        value={formData.payment_method}
                                        onChange={(e) => setFormData({...formData, payment_method: e.target.value})}
                                        className="w-full border rounded px-3 py-2"
                                    >
                                        <option value="credit">אשראי</option>
                                        <option value="cash">מזומן</option>
                                        <option value="bank_transfer">העברה בנקאית</option>
                                        <option value="standing_order">הוראת קבע</option>
                                    </select>
                                </div>

                                <div>
                                    <Label htmlFor="payment_count">מספר תשלומים</Label>
                                    <Input
                                        id="payment_count"
                                        type="number"
                                        min="1"
                                        max="60"
                                        value={formData.payment_count}
                                        onChange={(e) => setFormData({...formData, payment_count: parseInt(e.target.value) || 1})}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="first_payment_date">תאריך תשלום ראשון</Label>
                                    <Input
                                        id="first_payment_date"
                                        type="date"
                                        value={formData.first_payment_date}
                                        onChange={(e) => setFormData({...formData, first_payment_date: e.target.value})}
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <Label htmlFor="notes">הערות</Label>
                                    <Input
                                        id="notes"
                                        value={formData.notes}
                                        onChange={(e) => setFormData({...formData, notes: e.target.value})}
                                    />
                                </div>
                            </div>

                            <div className="bg-blue-50 p-3 rounded">
                                <div className="text-sm font-bold mb-1">סיכום:</div>
                                <div className="text-sm">
                                    סה"כ: ₪{((formData.product_price * formData.quantity) - formData.discount).toFixed(2)}
                                    {formData.payment_count > 1 && (
                                        <span className="mr-4">
                                            ({formData.payment_count} תשלומים של ₪{(((formData.product_price * formData.quantity) - formData.discount) / formData.payment_count).toFixed(2)})
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex gap-2 justify-end">
                                <Button type="button" onClick={onClose} variant="outline">
                                    ביטול
                                </Button>
                                <Button type="submit" disabled={isSubmitting} className="bg-green-600 hover:bg-green-700">
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            שומר...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="w-4 h-4 mr-2" />
                                            {sale ? 'עדכן' : 'צור'} מכירה
                                        </>
                                    )}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    );
}