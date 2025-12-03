import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { CheckCircle, Loader2, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { createPageUrl } from '../utils';

export default function PaymentSuccess() {
  const [status, setStatus] = useState('loading');
  const [payment, setPayment] = useState(null);

  useEffect(() => {
    verifyPayment();
  }, []);

  const verifyPayment = async () => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const orderId = urlParams.get('order');

      if (!orderId) {
        setStatus('error');
        return;
      }

      const payments = await base44.entities.Payment.filter({ order_id: orderId });
      
      if (payments.length === 0) {
        setStatus('error');
        return;
      }

      const currentPayment = payments[0];

      // עדכון סטטוס (בשלב זה - מדמה הצלחה)
      await base44.entities.Payment.update(currentPayment.id, {
        status: 'completed'
      });

      // **כאן צריך לעדכן את הלקוח ולהעניק גישה**
      // נעשה זאת בשלב הבא

      setPayment(currentPayment);
      setStatus('success');

      // שליחת מייל אישור
      try {
        await base44.integrations.Core.SendEmail({
          to: currentPayment.customer_email,
          subject: '✅ התשלום בוצע בהצלחה - מרכז נופך',
          body: `
שלום ${currentPayment.customer_name},

התשלום שלך בסך ₪${currentPayment.amount} בוצע בהצלחה! 🎉

📋 מספר הזמנה: ${currentPayment.order_id}
💳 סכום: ₪${currentPayment.amount}
📝 תיאור: ${currentPayment.description}

תודה על רכישתך!
מרכז נופך

📞 שירות לקוחות: 054-797-0461
📧 merkaznofah@gmail.com
          `.trim()
        });
      } catch (emailError) {
        console.error('שגיאה בשליחת מייל:', emailError);
      }

    } catch (error) {
      console.error('שגיאה באימות תשלום:', error);
      setStatus('error');
    }
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-50">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <Loader2 className="w-16 h-16 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-xl font-semibold">מאמת תשלום...</p>
            <p className="text-gray-600 mt-2">אנא המתן</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-50 p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <div className="text-6xl mb-4">❌</div>
            <h1 className="text-2xl font-bold text-red-600 mb-2">שגיאה בתשלום</h1>
            <p className="text-gray-700 mb-6">לא הצלחנו לאמת את התשלום</p>
            <div className="space-y-3">
              <Button onClick={() => window.location.href = createPageUrl('AppPlatform')} className="w-full bg-blue-600">
                <Home className="w-4 h-4 mr-2" />
                חזרה לדף הבית
              </Button>
              <p className="text-sm text-gray-600">
                לעזרה: 054-797-0461
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-emerald-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full"
      >
        <Card>
          <CardContent className="p-8">
            <div className="text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring" }}
              >
                <CheckCircle className="w-24 h-24 text-green-600 mx-auto mb-4" />
              </motion.div>
              
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                התשלום בוצע בהצלחה!
              </h1>
              
              <p className="text-gray-600 mb-6">
                תודה על הרכישה שלך 🎉
              </p>

              {payment && (
                <div className="bg-gray-50 rounded-lg p-4 mb-6 text-right space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">מספר הזמנה:</span>
                    <span className="font-mono text-sm font-bold">{payment.order_id}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-gray-600">סכום:</span>
                    <span className="text-2xl font-bold text-green-600">₪{payment.amount}</span>
                  </div>

                  <div className="pt-2 border-t border-gray-200">
                    <span className="text-gray-600 block mb-1">תיאור:</span>
                    <span className="text-gray-900">{payment.description}</span>
                  </div>
                </div>
              )}

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-sm">
                <p className="text-blue-900">
                  📧 קיבלת מייל אישור לכתובת:<br/>
                  <span className="font-bold">{payment?.customer_email}</span>
                </p>
              </div>

              <Button 
                onClick={() => window.location.href = createPageUrl('AppPlatform')}
                className="w-full bg-blue-600 hover:bg-blue-700 h-12 text-lg"
              >
                <Home className="w-5 h-5 mr-2" />
                חזרה לדף הבית
              </Button>

              <p className="text-sm text-gray-500 mt-4">
                שאלות? 054-797-0461
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}