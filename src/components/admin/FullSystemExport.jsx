import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { base44 } from '@/api/base44Client';
import { Download, FileText, Database, Image, Code, Package, Mail } from 'lucide-react';

export default function FullSystemExport({ setMessage, setErrorMessage }) {
    const [isExporting, setIsExporting] = useState(false);
    const [progress, setProgress] = useState('');

    const exportFullSystem = async () => {
        setIsExporting(true);
        setProgress('מתחיל ייצוא מלא...');

        try {
            const systemExport = {
                export_metadata: {
                    export_date: new Date().toISOString(),
                    export_by: 'Admin - משה אלרואי סלה אלון',
                    app_name: 'AppFlow - מרכז נופך',
                    purpose: 'Full system migration to external platform',
                    version: '3.0_COMPLETE_EXPORT'
                },
                
                // 1. כל הנתונים
                data: {},
                
                // 2. מבני נתונים (Schemas)
                schemas: {},
                
                // 3. תמונות וקישורים
                media: {
                    images: [],
                    videos: [],
                    background_images: []
                },
                
                // 4. הגדרות מערכת
                system_settings: {},
                
                // 5. סטטיסטיקות
                statistics: {}
            };

            const allEntities = [
                'Client',
                'AppInfo',
                'Employee',
                'Sales',
                'Payments',
                'Banner',
                'LiveEvent',
                'LiveNotification',
                'Product',
                'Lead',
                'EmailCampaign',
                'EmailUnsubscribe',
                'ContactRequest',
                'DonationRequest',
                'SystemSettings',
                'PendingRequest',
                'CourseContent',
                'RegisteredUser',
                'Payment',
                'SiteStats',
                'RiddleContent',
                'RiddleAnswer',
                'SubscriptionSnapshot',
                'AppOpenEvent',
                'DailyCounter'
            ];

            // ייצוא נתונים + schemas
            for (let i = 0; i < allEntities.length; i++) {
                const entityName = allEntities[i];
                setProgress(`מייצא ${entityName}... (${i + 1}/${allEntities.length})`);
                
                try {
                    const data = await base44.entities[entityName].list();
                    systemExport.data[entityName] = data;
                    
                    // קבלת Schema
                    try {
                        const schema = await base44.entities[entityName].schema();
                        systemExport.schemas[entityName] = schema;
                    } catch (e) {
                        console.warn(`Could not get schema for ${entityName}`);
                    }

                    // איסוף תמונות
                    if (entityName === 'AppInfo') {
                        data.forEach(app => {
                            if (app.backgroundImage) {
                                systemExport.media.background_images.push({
                                    entity: 'AppInfo',
                                    app_name: app.name,
                                    url: app.backgroundImage
                                });
                            }
                        });
                    } else if (entityName === 'Banner') {
                        data.forEach(banner => {
                            if (banner.image_url) systemExport.media.images.push({ entity: 'Banner', title: banner.title, url: banner.image_url });
                            if (banner.image_url_2) systemExport.media.images.push({ entity: 'Banner', title: banner.title, url: banner.image_url_2 });
                            if (banner.image_url_3) systemExport.media.images.push({ entity: 'Banner', title: banner.title, url: banner.image_url_3 });
                            if (banner.video_url) systemExport.media.videos.push({ entity: 'Banner', title: banner.title, url: banner.video_url });
                        });
                    } else if (entityName === 'Product') {
                        data.forEach(product => {
                            if (product.image_url) systemExport.media.images.push({ entity: 'Product', name: product.name, url: product.image_url });
                            if (product.image) systemExport.media.images.push({ entity: 'Product', name: product.name, url: product.image });
                        });
                    } else if (entityName === 'LiveEvent') {
                        data.forEach(event => {
                            if (event.thumbnail_url) systemExport.media.images.push({ entity: 'LiveEvent', title: event.title, url: event.thumbnail_url });
                        });
                    }
                } catch (error) {
                    console.warn(`Could not export ${entityName}:`, error);
                    systemExport.data[entityName] = [];
                }
            }

            // הגדרות מערכת
            setProgress('מייצא הגדרות מערכת...');
            if (systemExport.data.SystemSettings) {
                systemExport.data.SystemSettings.forEach(setting => {
                    systemExport.system_settings[setting.setting_key] = {
                        value: setting.setting_value,
                        description: setting.description
                    };
                });
            }

            // סטטיסטיקות
            systemExport.statistics = {
                total_clients: systemExport.data.Client?.length || 0,
                total_apps: systemExport.data.AppInfo?.length || 0,
                total_employees: systemExport.data.Employee?.length || 0,
                total_sales: systemExport.data.Sales?.length || 0,
                total_leads: systemExport.data.Lead?.length || 0,
                total_products: systemExport.data.Product?.length || 0,
                total_images: systemExport.media.images.length,
                total_videos: systemExport.media.videos.length
            };

            // הורדה
            setProgress('מכין קובץ להורדה...');
            const jsonContent = JSON.stringify(systemExport, null, 2);
            const blob = new Blob([jsonContent], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `NOFACH_FULL_EXPORT_${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            setMessage(`✅ ייצוא מלא הושלם!\n\n📊 סטטיסטיקות:\n- ${systemExport.statistics.total_clients} לקוחות\n- ${systemExport.statistics.total_apps} אפליקציות\n- ${systemExport.statistics.total_employees} עובדים\n- ${systemExport.statistics.total_sales} מכירות\n- ${systemExport.statistics.total_leads} לידים\n- ${systemExport.statistics.total_images} תמונות\n\n💾 הקובץ הורד למחשב`);
        } catch (error) {
            console.error('Error exporting system:', error);
            setErrorMessage('❌ שגיאה בייצוא המערכת');
        } finally {
            setIsExporting(false);
            setProgress('');
        }
    };

    const downloadSchemaDocumentation = () => {
        const documentation = `
# 📚 תיעוד מלא - מערכת מרכז נופך

## 🎯 מבנה הנתונים (Data Schema)

### 1. Client (לקוחות)
\`\`\`json
{
  "username": "string (ייחודי)",
  "password": "string",
  "full_name": "string",
  "email": "string (email format)",
  "phone": "string",
  "company": "string",
  "status": "active | inactive | pending | unauthorized",
  "subscription_type": "חודשי | שנתי | ללא | lifetime | purchased_courses | annual_350",
  "allowed_apps": ["array of app names"],
  "lifetime_courses": ["array of permanent courses"],
  "registration_date": "ISO date",
  "last_login": "ISO date"
}
\`\`\`

### 2. AppInfo (אפליקציות/קורסים)
\`\`\`json
{
  "name": "string",
  "description": "string",
  "category": "guidance | manifestation | channeling | healing | divination | kabbalah | numerology | astrology",
  "url": "string (link)",
  "color": "string (hex)",
  "backgroundImage": "string (image url)",
  "is_active": "boolean",
  "order": "number"
}
\`\`\`

### 3. Employee (עובדים)
\`\`\`json
{
  "username": "string",
  "password": "string",
  "full_name": "string",
  "email": "string",
  "phone": "string",
  "status": "active | inactive",
  "permissions": ["array of permissions"],
  "fixed_commission_amount": "number",
  "commission_percentage": "number"
}
\`\`\`

### 4. Sales (מכירות)
\`\`\`json
{
  "sale_date": "ISO date",
  "employee_name": "string",
  "client_name": "string",
  "client_phone": "string",
  "client_email": "string",
  "product_name": "string",
  "product_price": "number",
  "quantity": "number",
  "discount": "number",
  "paid_amount": "number",
  "payment_method": "credit | bank_transfer | cash | standing_order",
  "payment_count": "number (1-60)",
  "sale_status": "new | active | completed | debt | cancelled"
}
\`\`\`

### 5. Lead (לידים)
\`\`\`json
{
  "full_name": "string",
  "phone": "string",
  "email": "string",
  "notes": "string",
  "source": "string",
  "status": "active | converted | unsubscribed"
}
\`\`\`

### 6. Product (מוצרים)
\`\`\`json
{
  "name": "string",
  "description": "string",
  "price": "number",
  "original_price": "number",
  "image_url": "string",
  "category": "string",
  "stock_quantity": "number",
  "is_active": "boolean"
}
\`\`\`

### 7. Banner (באנרים/הודעות)
\`\`\`json
{
  "title": "string",
  "subtitle": "string",
  "content": "string",
  "banner_type": "announcement | client_message",
  "image_url": "string",
  "image_url_2": "string",
  "image_url_3": "string",
  "video_url": "string",
  "button_text": "string",
  "button_url": "string",
  "is_active": "boolean"
}
\`\`\`

### 8. LiveEvent (שידורים חיים)
\`\`\`json
{
  "title": "string",
  "description": "string",
  "zoom_link": "string",
  "zoom_meeting_id": "string",
  "scheduled_start": "ISO datetime",
  "scheduled_end": "ISO datetime",
  "status": "scheduled | live | ended | cancelled",
  "target_audience": "all | lifetime | subscribers | specific_courses"
}
\`\`\`

### 9. EmailCampaign (קמפיינים)
\`\`\`json
{
  "campaign_name": "string",
  "subject": "string",
  "content": "string (HTML)",
  "target_audience": "existing_clients | leads | both",
  "status": "draft | sending | sent | failed"
}
\`\`\`

## 🎨 עיצוב

### צבעים עיקריים:
- **Primary Blue**: #0d9ca5 (תכלת מרכז נופך)
- **Secondary Blue**: #0a8a92
- **Dark Blue**: #087880
- **Accent Yellow**: #FFCC00
- **Success Green**: #10B981
- **Error Red**: #EF4444

### פונטים:
- **Primary Font**: System UI (Hebrew support)
- **Direction**: RTL (Right-to-Left)

### לוגו:
- URL: https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/ba20973d0_.png

## 📱 רספונסיביות

המערכת תומכת ב:
- 📱 Mobile (< 768px)
- 💻 Tablet (768px - 1024px)
- 🖥️ Desktop (> 1024px)

## 🔐 הרשאות

### 1. Admin (מנהל):
- גישה מלאה לכל המערכת
- יכול ליצור/לערוך/למחוק הכל
- רואה דוחות ואנליטיקס
- מנהל עובדים ולקוחות

### 2. Employee (עובד):
- יכול ליצור לקוחות חדשים (טעון אישור)
- יכול לערוך לקוחות קיימים (טעון אישור)
- יכול לרשום מכירות
- רואה את הלידים
- לא יכול למחוק

### 3. Client (לקוח):
- רואה רק את הקורסים המותרים לו
- יכול לערוך את הפרופיל שלו
- אין גישה לניהול

## 🔄 זרימות עבודה

### זרימת רישום לקוח חדש:
1. לקוח ממלא טופס הרשמה
2. סטטוס: "pending"
3. מנהל מאשר
4. סטטוס: "active"
5. לקוח מקבל גישה

### זרימת מכירה:
1. עובד רושם מכירה חדשה
2. המערכת שומרת ב-Sales
3. אם יש תשלומים - נוצרים רשומות ב-Payments
4. עמלה מחושבת לעובד

### זרימת מנוי:
1. לקוח בוחר מנוי
2. תשלום מתבצע
3. subscription_type מתעדכן
4. allowed_apps מתעדכן
5. אם lifetime - נוסף ל-lifetime_courses

## 📞 יצירת קשר

**מנהל המערכת**: משה אלרואי סלה אלון
**מייל**: merkaznofah@gmail.com
**טלפון**: 054-797-0461
**אתר**: https://www.merkaz-nofach.co.il/

---
**נוצר ב**: ${new Date().toLocaleDateString('he-IL')}
**גרסה**: 3.0
        `;

        const blob = new Blob([documentation], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'NOFACH_DOCUMENTATION.md';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        setMessage('✅ תיעוד הורד בהצלחה!');
    };

    const downloadSupportLetter = () => {
        const letter = `נושא: בקשה לייצוא מלא של מערכת נופך לצורך שחזור ובניית אתר חדש בענן

שלום לצוות Base44,

אבקש להכין ולהעביר לי ייצוא מלא של כל המידע והעיצוב במערכת "מרכז נופך", כדי לאפשר בנייה מחדש של אתר/מערכת דומה על תשתית חיצונית מאובטחת (Supabase + Hosting).
הבקשה כוללת את הפרטים הבאים:

1. ייצוא מבנה ועיצוב (Front-End)

אנא ספקו את כל קובצי העיצוב והתצוגה של המערכת הנוכחית, כולל:
- דף הבית וכל המסכים הפנימיים (לקוחות, קורסים, עובדים, לידים, מנויים, קמפיינים, דוחות וכו').
- קובצי HTML, CSS ו־JS הקיימים באתר (גם אם נוצרו ע"י הבילדר של Base44).
- תמונות, לוגואים, רקעים, אייקונים וכל קובצי המדיה הקיימים (PNG/JPG/SVG/WebP).
- סגנונות (fonts, צבעים, גדלים, ריווחים וכו') בקובץ מסודר (למשל design.json או theme.css).

📦 פורמט נדרש: ZIP אחד הכולל:
/public
  index.html
  /assets
    /img
    /icons
    /css
    /fonts
  /pages
    customers.html
    courses.html
    employees.html
    leads.html
    subscriptions.html
    campaigns.html
    reports.html

2. ייצוא תוכן נתונים (Data Export)

אנא ספקו קבצי CSV/JSON עם כל הנתונים הפעילים במערכת.

3. צילום מסכים

אנא צרפו צילומי מסך באיכות גבוהה של כל דף במערכת, גם במצב דסקטופ וגם מובייל.

4. ייצוא מבנה מערכת (Schema / Settings)

קובץ JSON אחד עם כל ההגדרות, השדות, וסוגי הטפסים של המערכת.

5. אופן מסירה

- כל הקבצים כ־ZIP אחד או תיקיית שיתוף (Google Drive / Dropbox).
- הרשאת קריאה בלבד.

מטרה: לאפשר בנייה מחדש של המערכת על תשתית חיצונית, תוך שימור עיצוב, מבנה, תוכן ונתונים.

תודה רבה על שיתוף הפעולה 🙏

**פרטי קשר**:
משה אלרואי סלה אלון
מרכז נופך
מייל: merkaznofah@gmail.com
טלפון: 054-797-0461

---
נוצר ב: ${new Date().toLocaleDateString('he-IL')}
`;

        const blob = new Blob([letter], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'LETTER_TO_BASE44_SUPPORT.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        setMessage('✅ מכתב לתמיכה הורד בהצלחה!');
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Package className="w-6 h-6 text-purple-600" />
                        ייצוא מערכת מלא (Full System Export)
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
                        <h3 className="font-bold text-blue-900 mb-2">📦 מה כולל הייצוא המלא?</h3>
                        <ul className="text-sm text-blue-800 space-y-1">
                            <li>✅ כל הנתונים מכל הטבלאות</li>
                            <li>✅ מבני נתונים (Schemas) מלאים</li>
                            <li>✅ קישורים לכל התמונות והסרטונים</li>
                            <li>✅ הגדרות מערכת</li>
                            <li>✅ סטטיסטיקות מפורטות</li>
                        </ul>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Button
                            onClick={exportFullSystem}
                            disabled={isExporting}
                            className="h-24 text-lg bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800"
                        >
                            {isExporting ? (
                                <div className="flex flex-col items-center gap-2">
                                    <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin" />
                                    <span className="text-sm">{progress}</span>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center gap-2">
                                    <Database className="w-8 h-8" />
                                    <span>ייצוא מערכת מלא (JSON)</span>
                                </div>
                            )}
                        </Button>

                        <Button
                            onClick={downloadSchemaDocumentation}
                            variant="outline"
                            className="h-24 text-lg border-2"
                        >
                            <div className="flex flex-col items-center gap-2">
                                <FileText className="w-8 h-8 text-green-600" />
                                <span>תיעוד מלא (MD)</span>
                            </div>
                        </Button>

                        <Button
                            onClick={downloadSupportLetter}
                            variant="outline"
                            className="h-24 text-lg border-2"
                        >
                            <div className="flex flex-col items-center gap-2">
                                <Mail className="w-8 h-8 text-orange-600" />
                                <span>מכתב לתמיכת Base44</span>
                            </div>
                        </Button>

                        <Button
                            onClick={() => window.open('mailto:support@base44.com?subject=בקשה לייצוא מלא - מרכז נופך', '_blank')}
                            variant="outline"
                            className="h-24 text-lg border-2 border-blue-300 bg-blue-50"
                        >
                            <div className="flex flex-col items-center gap-2">
                                <Mail className="w-8 h-8 text-blue-600" />
                                <span>שלח מייל לתמיכה</span>
                            </div>
                        </Button>
                    </div>

                    <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-4">
                        <h3 className="font-bold text-yellow-900 mb-2">⚠️ חשוב לדעת:</h3>
                        <p className="text-sm text-yellow-800 leading-relaxed">
                            <strong>הייצוא שאני (ChatGPT) יוצר כולל:</strong><br/>
                            ✅ כל הנתונים שנשמרו במערכת<br/>
                            ✅ מבני טבלאות<br/>
                            ✅ קישורים לתמונות<br/>
                            <br/>
                            <strong className="text-red-700">אבל, אני לא יכול לייצא:</strong><br/>
                            ❌ קוד HTML/CSS/JS הפנימי של Base44<br/>
                            ❌ קבצי תמונות עצמם (רק קישורים)<br/>
                            ❌ צילומי מסך<br/>
                            <br/>
                            💡 <strong>לקבלת אלו - צריך לפנות ישירות לתמיכת Base44</strong><br/>
                            השתמש בכפתור "שלח מייל לתמיכה" או "מכתב לתמיכת Base44" למעלה.
                        </p>
                    </div>

                    <div className="bg-green-50 border-2 border-green-300 rounded-lg p-4">
                        <h3 className="font-bold text-green-900 mb-2">📧 איך לפנות לתמיכת Base44?</h3>
                        <ol className="text-sm text-green-800 space-y-2">
                            <li><strong>1.</strong> לחץ על "הורד מכתב לתמיכת Base44"</li>
                            <li><strong>2.</strong> שלח את המכתב למייל: <a href="mailto:support@base44.com" className="underline font-bold">support@base44.com</a></li>
                            <li><strong>3.</strong> או השתמש בכפתור "שלח מייל לתמיכה" למעלה</li>
                            <li><strong>4.</strong> צרף להם את קובץ הייצוא ה-JSON שיצרתי</li>
                        </ol>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}