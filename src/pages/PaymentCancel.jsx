import React, { useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { XCircle, Home, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { createPageUrl } from '../utils';

export default function PaymentCancel() {
  useEffect(() => {
    updatePaymentStatus();
  }, []);

  const updatePaymentStatus = async () => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const orderId = urlParams.get('order');

      if (orderId) {
        const payments = await base44.entities.Payment.filter({ order_id: orderId });
        
        if (payments.length > 0) {
          await base44.entities.Payment.update(payments[0].id, {
            status: 'cancelled'
          });
        }
      }
    } catch (error) {
      console.error('שגיאה בעדכון סטטוס:', error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-red-50 p-4">
      <Card className="max-w-md w-full">
        <CardContent className="p-8 text-center">
          <XCircle className="w-24 h-24 text-red-600 mx-auto mb-4" />
          
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            התשלום בוטל
          </h1>
          
          <p className="text-gray-600 mb-6">
            הפעולה בוטלה על ידך או שהתשלום נכשל
          </p>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6 text-sm text-right">
            <p className="font-semibold text-yellow-900 mb-1">💡 זקוק לעזרה?</p>
            <p className="text-yellow-800">
              צור קשר בטלפון: <strong>054-797-0461</strong><br/>
              או במייל: <strong>merkaznofah@gmail.com</strong>
            </p>
          </div>

          <div className="space-y-3">
            <Button 
              onClick={() => window.history.back()}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              נסה שוב
            </Button>
            
            <Button 
              onClick={() => window.location.href = createPageUrl('AppPlatform')}
              variant="outline"
              className="w-full"
            >
              <Home className="w-4 h-4 mr-2" />
              חזרה לדף הבית
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}