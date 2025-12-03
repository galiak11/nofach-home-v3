import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CreditCard, Shield, CheckCircle } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function PaymentCheckout({ 
  amount, 
  paymentType, 
  description,
  onSuccess,
  onCancel 
}) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    notes: ''
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [currentUser, setCurrentUser] = useState(null);

  React.useEffect(() => {
    loadCurrentUser();
  }, []);

  const loadCurrentUser = async () => {
    try {
      const user = await base44.auth.me();
      setCurrentUser(user);
      setFormData({
        name: user.full_name || '',
        email: user.email || '',
        phone: user.phone || '',
        notes: ''
      });
    } catch (error) {
      // משתמש לא מחובר
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsProcessing(true);

    try {
      // יצירת מזהה הזמנה ייחודי
      const orderId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      // יצירת רשומת תשלום
      const payment = await base44.entities.Payment.create({
        order_id: orderId,
        client_id: currentUser?.id || 'guest',
        amount: amount,
        currency: 'ILS',
        status: 'pending',
        payment_type: paymentType,
        description: description,
        customer_name: formData.name,
        customer_email: formData.email,
        customer_phone: formData.phone,
        success_url: `${window.location.origin}/payment-success?order=${orderId}`,
        cancel_url: `${window.location.origin}/payment-cancel?order=${orderId}`,
        admin_notes: formData.notes
      });

      console.log('✅ רשומת תשלום נוצרה:', payment);

      // **כאן צריך לקרוא ל-Easycard API**
      // לעכשיו - נראה הודעה שהתשלום נוצר
      alert(`✅ תשלום נוצר!\n\nמספר הזמנה: ${orderId}\n\nבשלב הבא נחבר את Easycard`);

      if (onSuccess) {
        onSuccess(payment);
      }

    } catch (err) {
      console.error('❌ שגיאה:', err);
      setError('שגיאה ביצירת תשלום. נסה שוב או פנה לתמיכה: 054-797-0461');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl flex items-center gap-2">
          <CreditCard className="w-6 h-6 text-blue-600" />
          סיום תשלום
        </CardTitle>
        <p className="text-gray-600">מלא פרטים ולחץ על "לתשלום מאובטח"</p>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* פירוט התשלום */}
          <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
            <h3 className="font-bold text-blue-900 mb-2">פירוט התשלום:</h3>
            <p className="text-gray-700 mb-2">{description}</p>
            <div className="flex justify-between items-center pt-3 border-t border-blue-300">
              <span className="text-lg font-semibold">סה"כ לתשלום:</span>
              <span className="text-3xl font-bold text-blue-600">₪{amount.toFixed(2)}</span>
            </div>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* פרטי לקוח */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">שם מלא *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                placeholder="שם מלא"
                required
                disabled={isProcessing}
              />
            </div>

            <div>
              <Label htmlFor="email">מייל *</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                placeholder="example@email.com"
                required
                disabled={isProcessing}
              />
            </div>

            <div>
              <Label htmlFor="phone">טלפון *</Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                placeholder="050-123-4567"
                required
                disabled={isProcessing}
              />
            </div>

            <div>
              <Label htmlFor="notes">הערות (אופציונלי)</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                placeholder="הערות או בקשות מיוחדות..."
                rows={3}
                disabled={isProcessing}
              />
            </div>
          </div>

          {/* אבטחה */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
            <Shield className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
            <div className="text-sm">
              <p className="font-semibold text-green-900 mb-1">תשלום מאובטח 🔒</p>
              <p className="text-green-700">התשלום מעובד דרך Easycard - חברת סליקה מאובטחת ומוסדרת</p>
            </div>
          </div>

          {/* כפתורים */}
          <div className="flex gap-3">
            {onCancel && (
              <Button
                type="button"
                onClick={onCancel}
                variant="outline"
                disabled={isProcessing}
                className="flex-1"
              >
                ביטול
              </Button>
            )}
            
            <Button
              type="submit"
              disabled={isProcessing}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold text-lg h-14"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  מעבד...
                </>
              ) : (
                <>
                  <CreditCard className="w-5 h-5 mr-2" />
                  לתשלום מאובטח ₪{amount}
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}