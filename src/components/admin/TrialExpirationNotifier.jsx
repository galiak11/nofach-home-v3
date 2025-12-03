import React, { useEffect } from 'react';
import { base44 } from '@/api/base44Client';

export default function TrialExpirationNotifier() {
    useEffect(() => {
        const checkExpirations = async () => {
            try {
                const now = new Date();
                
                // בדיקת לקוחות עם מנוי ניסיון שפג
                const clients = await base44.entities.Client.list();
                
                // חיפוש לקוחות שהמנוי שלהם פג עכשיו (בדיקה כל שעה)
                const expiredTrials = clients.filter(c => {
                    if (c.subscription_type !== 'temp_lifetime') return false;
                    if (!c.subscription_end_date) return false;
                    
                    const endDate = new Date(c.subscription_end_date);
                    const timeDiff = now - endDate;
                    
                    // בדיקה אם עבר יום מאז פג התוקף (להימנע משליחת הודעות חוזרות)
                    return timeDiff > 0 && timeDiff < (24 * 60 * 60 * 1000);
                });

                // שליחת הודעות על מנויים שפגו
                for (const client of expiredTrials) {
                    // מציאת הקישור המקורי
                    const links = await base44.entities.GeneralTrialLink.list();
                    const usedLink = links.find(l => 
                        l.used_by_client_id === client.id && 
                        l.status === 'used'
                    );

                    // הודעה למנהל
                    try {
                        await base44.integrations.Core.SendEmail({
                            to: 'merkaznofah@gmail.com',
                            subject: `⏰ מנוי ניסיון פג - ${client.full_name}`,
                            body: `
⏰ תוקף מנוי ניסיון פג

👤 פרטי הלקוח:
שם: ${client.full_name}
טלפון: ${client.phone}
מייל: ${client.email || 'לא צוין'}

📋 פרטי המנוי:
תאריך סיום: ${new Date(client.subscription_end_date).toLocaleString('he-IL')}
משך המנוי: 48 שעות

🔗 יוצר הקישור:
${usedLink ? `${usedLink.issued_by_name} (${usedLink.issued_by_role === 'admin' ? 'מנהל' : 'עובד'})` : 'לא ידוע'}

🔒 הגישה לכל האפליקציות נסגרה אוטומטית.

💡 המלצה:
יש ליצור קשר עם הלקוח ולהציע המשך מנוי.

📞 טלפון ללקוח: ${client.phone}

---
מערכת מרכז נופך
                            `.trim()
                        });
                    } catch (e) {
                        console.error('Error sending admin notification:', e);
                    }

                    // הודעה לעובד שיצר את הקישור (אם רלוונטי)
                    if (usedLink && usedLink.issued_by_role === 'employee') {
                        try {
                            await base44.integrations.Core.SendEmail({
                                to: 'merkaznofah@gmail.com',
                                subject: `⏰ מנוי ניסיון פג - ${client.full_name}`,
                                body: `
שלום ${usedLink.issued_by_name},

⏰ מנוי הניסיון שיצרת פג תוקף

👤 פרטי הלקוח:
שם: ${client.full_name}
טלפון: ${client.phone}
מייל: ${client.email || 'לא צויין'}

📋 המנוי הסתיים ב: ${new Date(client.subscription_end_date).toLocaleString('he-IL')}

🔒 הגישה לכל האפליקציות נסגרה אוטומטית.

💡 פעולה מומלצת:
יש ליצור קשר עם הלקוח ולהציע המשך מנוי.

📞 טלפון ללקוח: ${client.phone}

בהצלחה!
מערכת מרכז נופך
                                `.trim()
                            });
                        } catch (e) {
                            console.error('Error sending employee notification:', e);
                        }
                    }

                    // הודעה ללקוח
                    if (client.email) {
                        try {
                            await base44.integrations.Core.SendEmail({
                                to: client.email,
                                subject: `⏰ מנוי הניסיון שלך הסתיים - מרכז נופך`,
                                body: `
שלום ${client.full_name},

⏰ מנוי הניסיון שלך במרכז נופך הסתיים.

📅 תאריך סיום: ${new Date(client.subscription_end_date).toLocaleString('he-IL')}

🔒 הגישה לאפליקציות נסגרה אוטומטית.

🎁 נהנית מהחוויה? 

💎 אנחנו מזמינים אותך להמשיך וליהנות מכל האפליקציות והקורסים שלנו!

📞 ליצירת קשר ורכישת מנוי:
054-797-0461

📧 או השב למייל זה ונחזור אליך בהקדם

תודה שבחרת במרכז נופך 🌸

---
מרכז נופך לחכמת הקבלה והתפתחות אישית
www.merkaz-nofach.co.il
                                `.trim()
                            });
                        } catch (e) {
                            console.error('Error sending client notification:', e);
                        }
                    }

                    // 🔥 עדכון סטטוס הלקוח - סגירת גישה מלאה
                    await base44.entities.Client.update(client.id, {
                        subscription_type: 'ללא',
                        status: 'inactive',
                        course_permissions: [] // מוחק את כל ההרשאות
                    });
                    
                    console.log(`✅ Closed access for expired trial: ${client.full_name} (${client.id})`);
                }

            } catch (error) {
                console.error('Error checking trial expirations:', error);
            }
        };

        // הרצה ראשונית
        checkExpirations();

        // בדיקה כל שעה
        const interval = setInterval(checkExpirations, 60 * 60 * 1000);

        return () => clearInterval(interval);
    }, []);

    return null; // רכיב רקע - לא מציג כלום
}