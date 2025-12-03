
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Check, Star, Sparkles, ArrowRight } from 'lucide-react';

export default function TestPayment() {
  const plans = [
    {
      name: 'מנוי חודשי בסיסי',
      amount: 99,
      type: 'monthly_basic',
      description: 'גישה ל-10 קורסים נבחרים',
      features: [
        '10 קורסים נבחרים',
        'תוכן איכותי ומקצועי',
        'תמיכה טכנית',
        'גישה מכל מכשיר'
      ],
      period: 'לחודש למשך שנה',
      popular: false,
      paymentUrl: 'https://secure.e-c.co.il/easycard/createform.asp?RedirectToken=b83c2185-a66b-4b0f-8657-78f1c6612bd5&rgt=8b4ffba1-b489-42e6-83fd-b8f1ac996121'
    },
    {
      name: 'מנוי שנתי מלא',
      amount: 280,
      type: 'annual_full',
      description: 'גישה לכל האפליקציות, הקורסים והסדנאות',
      features: [
        '✨ גישה לכל האפליקציות',
        '📚 כל הקורסים והסדנאות',
        '🎯 עדכונים שוטפים',
        '💬 תמיכה מלאה',
        '🎁 תכנים בלעדיים'
      ],
      period: 'לחודש למשך שנה',
      popular: true,
      badge: 'הכי פופולרי',
      paymentUrl: 'https://secure.e-c.co.il/easycard/createform.asp?RedirectToken=b83c2185-a66b-4b0f-8657-78f1c6612bd5&rgt=baa24dee-308a-4d38-8588-7c35e3d6aa59'
    },
    {
      name: 'מנוי פרימיום מלא',
      amount: 350,
      type: 'premium_full',
      description: 'גישה מלאה + ספרים דיגיטליים',
      features: [
        '🌟 כל מה שכלול במנוי השנתי',
        '📖 ספרים דיגיטליים של מרכז נופך',
        '📚 ספרים נוספים און-ליין',
        '🎓 תכנים מתקדמים',
        '👑 גישה VIP לאירועים',
        '💎 תכנים בלעדיים'
      ],
      period: 'לחודש למשך שנה', // Changed from 'לחודש' to 'לחודש למשך שנה'
      popular: false,
      badge: 'פרימיום',
      paymentUrl: 'https://secure.e-c.co.il/easycard/createform.asp?RedirectToken=b83c2185-a66b-4b0f-8657-78f1c6612bd5&rgt=b084f31f-2765-4eff-8237-fd9f5418bb64'
    }
  ];

  const handlePlanSelect = (plan) => {
    window.open(plan.paymentUrl, '_blank');
  };

  const handleBackToHome = () => {
    window.location.href = '/AppPlatform';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-indigo-50 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        {/* כפתור חזרה */}
        <div className="mb-6">
          <Button
            onClick={handleBackToHome}
            variant="outline"
            className="flex items-center gap-2"
          >
            <ArrowRight className="w-5 h-5" />
            חזרה לדף הבית
          </Button>
        </div>

        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            💎 תוכנית המנויים שלנו
          </h1>
          <p className="text-xl md:text-2xl text-gray-600">
            גישה לכל אפליקציות מרכז נופך - בחר את התוכנית המתאימה לך
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {plans.map((plan, index) => (
            <Card 
              key={index} 
              className={`relative hover:shadow-2xl transition-all duration-300 ${
                plan.popular ? 'border-4 border-purple-500 transform md:scale-105' : ''
              }`}
            >
              {plan.badge && (
                <div className={`absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-white text-sm font-bold shadow-lg ${
                  plan.popular ? 'bg-purple-600' : 'bg-indigo-600'
                }`}>
                  {plan.badge}
                </div>
              )}
              
              <div className="p-6">
                <div className="text-center mb-6">
                  {plan.popular && <Star className="w-12 h-12 mx-auto mb-2 text-yellow-500" />}
                  {plan.type === 'premium_full' && <Sparkles className="w-12 h-12 mx-auto mb-2 text-purple-500" />}
                  
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">
                    {plan.name}
                  </h3>
                  
                  <div className="mb-4">
                    <span className="text-5xl font-bold text-blue-600">
                      ₪{plan.amount}
                    </span>
                    <span className="text-gray-600 text-lg block mt-1">
                      {plan.period}
                    </span>
                  </div>

                  <p className="text-gray-600 mb-6 min-h-[3rem]">
                    {plan.description}
                  </p>
                </div>

                <div className="space-y-3 mb-6">
                  {plan.features.map((feature, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">{feature}</span>
                    </div>
                  ))}
                </div>

                <Button
                  onClick={() => handlePlanSelect(plan)}
                  className={`w-full text-lg h-14 font-bold shadow-xl ${
                    plan.popular 
                      ? 'bg-purple-600 hover:bg-purple-700' 
                      : plan.type === 'premium_full'
                      ? 'bg-indigo-600 hover:bg-indigo-700'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {plan.popular && '⭐ '}
                  לרכישה
                  {plan.type === 'premium_full' && ' 👑'}
                </Button>
              </div>
            </Card>
          ))}
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <h2 className="text-2xl font-bold text-center mb-6">💡 למה לבחור במרכז נופך?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-4xl mb-3">🎓</div>
              <h3 className="font-bold mb-2">תוכן איכותי</h3>
              <p className="text-gray-600">קורסים מקצועיים ומובילים בתחום הרוחניות</p>
            </div>
            <div className="text-center">
              <div className="text-4xl mb-3">🔄</div>
              <h3 className="font-bold mb-2">עדכונים שוטפים</h3>
              <p className="text-gray-600">תכנים חדשים נוספים באופן קבוע</p>
            </div>
            <div className="text-center">
              <div className="text-4xl mb-3">💬</div>
              <h3 className="font-bold mb-2">תמיכה מלאה</h3>
              <p className="text-gray-600">צוות מקצועי זמין לכל שאלה</p>
            </div>
          </div>
        </div>

        <div className="text-center">
          <p className="text-sm text-gray-600 mb-2">
            🔒 תשלום מאובטח דרך Easycard
          </p>
          <p className="text-xs text-gray-500">
            📞 יש שאלות? צרו קשר: 054-797-0461 | merkaznofah@gmail.com
          </p>
        </div>
      </div>
    </div>
  );
}
