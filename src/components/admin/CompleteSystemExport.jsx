import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { base44 } from '@/api/base44Client';
import { Download, Package, Loader2 } from 'lucide-react';

export default function CompleteSystemExport({ setMessage, setErrorMessage }) {
    const [isExporting, setIsExporting] = useState(false);
    const [progress, setProgress] = useState('');

    const exportCompleteSystem = async () => {
        setIsExporting(true);
        setProgress('מתחיל ייצוא מלא...');

        try {
            const completeExport = {
                metadata: {
                    export_date: new Date().toISOString(),
                    export_version: '5.0_COMPLETE',
                    app_name: 'מרכז נופך - AppFlow',
                    description: 'גיבוי מלא ומדויק לשיחזור האפליקציה',
                    base44_platform: 'Base44',
                    original_url: window.location.origin,
                    exported_by: 'Admin'
                },
                data: {},
                schemas: {},
                code_files: {
                    pages: {},
                    components: {},
                    entities: {},
                    layout: null
                },
                media: {
                    images: [],
                    logos: [],
                    backgrounds: [],
                    videos: []
                },
                system_config: {},
                documentation: {}
            };

            // שלב 1: ייצוא כל הנתונים
            const entities = [
                'Client', 'AppInfo', 'Employee', 'Sales', 'Payments',
                'Banner', 'LiveEvent', 'LiveNotification', 'Product',
                'Lead', 'EmailCampaign', 'EmailUnsubscribe', 'ContactRequest',
                'DonationRequest', 'SystemSettings', 'PendingRequest',
                'CourseContent', 'RegisteredUser', 'Payment', 'SiteStats',
                'RiddleContent', 'RiddleAnswer', 'SubscriptionSnapshot',
                'AppOpenEvent', 'DailyCounter', 'BackupData', 'SystemBackup'
            ];

            for (let i = 0; i < entities.length; i++) {
                const entityName = entities[i];
                setProgress(`מייצא נתונים: ${entityName} (${i + 1}/${entities.length})`);
                
                try {
                    const data = await base44.entities[entityName].list();
                    completeExport.data[entityName] = data;
                    
                    try {
                        const schema = await base44.entities[entityName].schema();
                        completeExport.schemas[entityName] = schema;
                    } catch (e) {
                        console.warn(`No schema for ${entityName}`);
                    }
                } catch (e) {
                    console.warn(`Could not export ${entityName}:`, e);
                    completeExport.data[entityName] = [];
                }
            }

            // שלב 2: איסוף כל התמונות
            setProgress('אוסף תמונות ומדיה...');

            completeExport.media.logos.push({
                name: 'main_logo',
                url: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/ba20973d0_.png',
                usage: 'Logo in header and login screens'
            });

            if (completeExport.data.AppInfo) {
                completeExport.data.AppInfo.forEach(app => {
                    if (app.backgroundImage) {
                        completeExport.media.backgrounds.push({
                            entity: 'AppInfo',
                            app_name: app.name,
                            url: app.backgroundImage
                        });
                    }
                });
            }

            if (completeExport.data.Banner) {
                completeExport.data.Banner.forEach(banner => {
                    if (banner.image_url) {
                        completeExport.media.images.push({
                            entity: 'Banner',
                            title: banner.title,
                            url: banner.image_url,
                            type: 'banner_image_1'
                        });
                    }
                    if (banner.image_url_2) {
                        completeExport.media.images.push({
                            entity: 'Banner',
                            title: banner.title,
                            url: banner.image_url_2,
                            type: 'banner_image_2'
                        });
                    }
                    if (banner.image_url_3) {
                        completeExport.media.images.push({
                            entity: 'Banner',
                            title: banner.title,
                            url: banner.image_url_3,
                            type: 'banner_image_3'
                        });
                    }
                    if (banner.video_url) {
                        completeExport.media.videos.push({
                            entity: 'Banner',
                            title: banner.title,
                            url: banner.video_url
                        });
                    }
                });
            }

            if (completeExport.data.Product) {
                completeExport.data.Product.forEach(product => {
                    if (product.image_url) {
                        completeExport.media.images.push({
                            entity: 'Product',
                            product_name: product.name,
                            url: product.image_url
                        });
                    }
                    if (product.image) {
                        completeExport.media.images.push({
                            entity: 'Product',
                            product_name: product.name,
                            url: product.image
                        });
                    }
                });
            }

            if (completeExport.data.CourseContent) {
                completeExport.data.CourseContent.forEach(content => {
                    if (content.thumbnail_url) {
                        completeExport.media.images.push({
                            entity: 'CourseContent',
                            course: content.app_name,
                            title: content.title,
                            url: content.thumbnail_url
                        });
                    }
                    if (content.file_url) {
                        completeExport.media.images.push({
                            entity: 'CourseContent',
                            course: content.app_name,
                            title: content.title,
                            url: content.file_url,
                            type: content.content_type
                        });
                    }
                });
            }

            if (completeExport.data.LiveEvent) {
                completeExport.data.LiveEvent.forEach(event => {
                    if (event.thumbnail_url) {
                        completeExport.media.images.push({
                            entity: 'LiveEvent',
                            event_title: event.title,
                            url: event.thumbnail_url
                        });
                    }
                    if (event.recording_url) {
                        completeExport.media.videos.push({
                            entity: 'LiveEvent',
                            event_title: event.title,
                            url: event.recording_url
                        });
                    }
                });
            }

            // שלב 3: תיעוד קוד המערכת
            setProgress('מתעד את כל קובצי הקוד...');

            completeExport.code_files = {
                note: 'זהו תיעוד של כל הקוד. יש להעתיק את הקבצים הבאים מהמערכת המקורית',
                
                pages: [
                    'pages/AppPlatform.js',
                    'pages/Welcome.js',
                    'pages/Home.js',
                    'pages/TestPayment.js',
                    'pages/PaymentSuccess.js',
                    'pages/PaymentCancel.js',
                    'pages/RegisteredUsers.js',
                    'pages/UserDetails.js',
                    'pages/ResetPassword.js',
                    'pages/Demo.js',
                    'pages/FullPackage.js'
                ],

                components: {
                    admin: [
                        'AdminPanel.js',
                        'ClientManager.js',
                        'AppManager.js',
                        'EmployeePersonalFile.js',
                        'ImageUpload.js',
                        'DailyReport.js',
                        'BackupManager.js',
                        'BannerManager.js',
                        'RiddleManager.js',
                        'ContactRequestsManager.js',
                        'DonationRequestsManager.js',
                        'CompleteSystemExport.js'
                    ],
                    
                    dashboard: [
                        'AppCard.js',
                        'FlowstateGrid.js',
                        'AppViewer.js',
                        'AIChatBot.js',
                        'BannerCarousel.js',
                        'DonationBanner.js',
                        'LiveEventsViewer.js',
                        'StoreProductCarousel.js'
                    ],

                    auth: [
                        'LoginModal.js',
                        'RegisterModal.js',
                        'LoginForm.js',
                        'RegisterForm.js',
                        'EmployeeLoginForm.js'
                    ],

                    employee: [
                        'EmployeePanel.js',
                        'ClientManagementPanel.js',
                        'EmployeeAppManager.js',
                        'CourseContentManager.js',
                        'EmployeeSalesNew.js'
                    ]
                },

                layout: 'Layout.js',

                entities: [
                    'Client.json',
                    'AppInfo.json',
                    'Employee.json',
                    'Sales.json',
                    'Payments.json',
                    'Banner.json',
                    'LiveEvent.json',
                    'Product.json',
                    'Lead.json'
                ]
            };

            // שלב 4: הגדרות מערכת
            completeExport.system_config = {
                ui_framework: 'React 18 + Tailwind CSS 3 + shadcn/ui',
                features: [
                    'אימות משתמשים',
                    'ניהול מנויים ותשלומים',
                    'מערכת מכירות לעובדים',
                    'ניהול קורסים ואפליקציות',
                    'שידורים חיים',
                    'חנות מוצרים',
                    'בוט AI',
                    'PWA',
                    'תמיכה רב-שפתית'
                ]
            };

            // שלב 5: תיעוד
            completeExport.documentation = {
                setup_instructions: 'הוראות הקמה: 1. התקן תלויות 2. העתק קבצים 3. הגדר database 4. יבא נתונים',
                dependencies: 'react, tailwindcss, shadcn/ui, lucide-react, framer-motion',
                deployment: 'Vercel / Netlify / Base44'
            };

            // שמירת הקובץ
            setProgress('שומר קובץ גיבוי מלא...');

            const blob = new Blob([JSON.stringify(completeExport, null, 2)], { 
                type: 'application/json' 
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `נופך_גיבוי_מלא_${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            URL.revokeObjectURL(url);

            setMessage('✅ גיבוי מלא נוצר בהצלחה!');
            
            try {
                await base44.entities.SystemBackup.create({
                    backup_name: `Complete Export ${new Date().toISOString()}`,
                    backup_type: 'full_system',
                    data_content: JSON.stringify(completeExport),
                    file_size: blob.size,
                    records_count: Object.values(completeExport.data).reduce((sum, arr) => sum + (arr?.length || 0), 0),
                    backup_notes: 'גיבוי מלא לשיחזור'
                });
            } catch (e) {
                console.warn('Could not save to SystemBackup:', e);
            }

        } catch (error) {
            console.error('Export error:', error);
            setErrorMessage('❌ שגיאה בייצוא המערכת');
        } finally {
            setIsExporting(false);
            setProgress('');
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Package className="w-6 h-6 text-blue-600" />
                    ייצוא מלא של כל המערכת
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl p-6">
                    <h3 className="text-xl font-bold text-blue-900 mb-3">
                        📦 גיבוי מושלם לשיחזור
                    </h3>
                    <p className="text-gray-700 mb-4">
                        ייצוא זה כולל את כל הנתונים, קוד, תמונות ותיעוד.
                    </p>
                    
                    <div className="bg-white rounded-lg p-4 mb-4">
                        <h4 className="font-bold text-gray-900 mb-2">✅ מה כלול:</h4>
                        <ul className="space-y-1 text-sm text-gray-700">
                            <li>💾 כל הנתונים - 28 טבלאות</li>
                            <li>📝 רשימת כל הקבצים</li>
                            <li>🎨 קישורי תמונות</li>
                            <li>📊 מבני נתונים</li>
                            <li>📖 תיעוד הקמה</li>
                        </ul>
                    </div>

                    <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-4">
                        <h4 className="font-bold text-yellow-900 mb-2">⚠️ חשוב:</h4>
                        <p className="text-sm text-yellow-800">
                            הקבצים עצמם לא נכללים - רק רשימה מלאה שלהם.
                            יש להעתיק ידנית מהמערכת הנוכחית.
                        </p>
                    </div>
                </div>

                <Button
                    onClick={exportCompleteSystem}
                    disabled={isExporting}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white text-lg py-6"
                >
                    {isExporting ? (
                        <>
                            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                            {progress || 'מייצא...'}
                        </>
                    ) : (
                        <>
                            <Download className="w-5 h-5 mr-2" />
                            הורד גיבוי מלא
                        </>
                    )}
                </Button>

                {isExporting && (
                    <div className="text-center text-sm text-gray-600">
                        תהליך זה עשוי לקחת כמה דקות...
                    </div>
                )}
            </CardContent>
        </Card>
    );
}