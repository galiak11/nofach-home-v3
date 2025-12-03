import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AppCard from './AppCard';

export default function FlowstateGrid({ 
    apps, 
    onAppLaunch, 
    isAdmin = false, 
    currentUser = null
}) {
    const shouldLockApp = (app) => {
        // אדמין רואה הכל
        if (isAdmin) {
            return false;
        }

        // אפליקציה "יומן מרכז נופך" - רק לאדמין
        if (app.name === 'יומן מרכז נופך') {
            return 'hidden';
        }

        // 🔥 שלוש אפליקציות קבועות - תמיד פתוחות לכולם (לקוחות חדשים וישנים)
        if (app.name === 'מבוא לחכמת הקבלה' || 
            app.name === 'קורס מבוא לחכמת הקבלה' || 
            app.name === 'ערכי הכינויים' ||
            app.name === 'קורס מבוא') {
            return false;
        }

        // משתמש לא מחובר - הכל נעול
        if (!currentUser) {
            return true;
        }

        // סטטוס לא פעיל - הכל נעול
        if (currentUser.status !== 'active') {
            return true;
        }

        // 🔥 בדיקה קריטית: אפליקציות ייחודיות (Premium/Restricted) - רק אם אושרו מפורשות
        if (app.subscribers_only === true) {
            // בדיקה אם יש רשימת הרשאות ייחודיות בכלל
            if (!currentUser?.unique_app_permissions || !Array.isArray(currentUser.unique_app_permissions)) {
                return true; // אין הרשאות ייחודיות - חסום
            }

            const uniquePermission = currentUser.unique_app_permissions.find(
                p => p.app_name === app.name && p.status === 'approved'
            );

            // אם מאושר - פתוח
            if (uniquePermission) {
                return false;
            }
            // אחרת - חסום
            return true;
        }

        // 💎 בדיקה מיוחדת: תוכנית בסיס
        if (currentUser.subscription_type === 'monthly_basic') {
            // בתוכנית בסיס - רק הקורסים שנבחרו ב-basic_plan_courses
            if (currentUser.basic_plan_courses && Array.isArray(currentUser.basic_plan_courses)) {
                if (currentUser.basic_plan_courses.includes(app.name)) {
                    return false; // פתוח
                }
            }
            // אם לא ברשימה - חסום
            return true;
        }

        // 🔥 🔥 🔥 לוגיקה חדשה: מקור האמת היחיד = הרשאות בכרטיס הלקוח
        // ✅ בדיקה 1: האם יש הרשאה מפורשת ב-allowed_apps (זמני)
        const hasSpecificAppAccess = currentUser?.allowed_apps?.includes(app.name);
        
        // ✅ בדיקה 2: האם יש הרשאה ב-lifetime_courses (קבוע)
        const hasLifetimeAccess = currentUser?.lifetime_courses?.includes(app.name);
        
        // ✅ בדיקה 3: האם יש הרשאה ב-course_permissions
        const hasPermission = currentUser?.course_permissions?.find(
            p => p.course_name === app.name
        );
        
        // 🔥 אם יש הרשאה מפורשת - פתוח
        if (hasSpecificAppAccess || hasLifetimeAccess) {
            return false;
        }

        // 🔥 בדיקת הרשאה דרך course_permissions עם תאריכים
        if (hasPermission) {
            // אם access_type הוא 'lifetime' - תמיד פתוח
            if (hasPermission.access_type === 'lifetime') {
                return false;
            }
            
            // אם access_type הוא 'temp' - בדוק תאריכים
            if (hasPermission.access_type === 'temp') {
                if (hasPermission.start_date && hasPermission.end_date) {
                    const now = new Date();
                    const start = new Date(hasPermission.start_date);
                    const end = new Date(hasPermission.end_date);
                    
                    // אם אנחנו בתוך טווח התאריכים - פתוח
                    if (now >= start && now <= end) {
                        return false;
                    }
                }
            }
        }

        // 🔥 מנויים מיוחדים - רק אם יש הרשאה מפורשת מעל

        // אורח ליומיים (temp_lifetime) - אם יש הרשאה מפורשת למעלה
        if (currentUser.subscription_type === 'temp_lifetime') {
            if (currentUser.subscription_end_date) {
                const now = new Date();
                const endDate = new Date(currentUser.subscription_end_date);
                
                // אם תאריך הסיום עבר - הכל נעול!
                if (now > endDate) {
                    return true;
                }
            }
            
            // אם אין הרשאה מפורשת - נעול גם באורח ליומיים
            return true;
        }

        // lifetime - אם יש הרשאה מפורשת
        if (currentUser.subscription_type === 'lifetime') {
            // גם lifetime צריך הרשאה מפורשת עכשיו
            return true;
        }

        // active - בדוק תוקף מנוי
        if (currentUser.subscription_type === 'active') {
            if (currentUser.subscription_end_date) {
                const endDate = new Date(currentUser.subscription_end_date);
                const today = new Date();
                
                // אם המנוי פג - נעול
                if (today > endDate) {
                    return true;
                }
            }
            
            // גם אם המנוי תקף - צריך הרשאה מפורשת
            return true;
        }

        // purchased_courses - רק מה שברשימה (כבר נבדק למעלה)
        if (currentUser.subscription_type === 'purchased_courses') {
            return true;
        }

        // 🔒 ברירת מחדל: חסום אלא אם קיבל הרשאה מפורשת
        return true;
    };

    const handleAppClick = (app) => {
        console.log('📱 [GRID] App clicked:', app.name);
        if (typeof onAppLaunch === 'function') {
            onAppLaunch(app);
        }
    };

    const allApps = apps || [];

    if (allApps.length === 0) {
        return (
            <div className="py-12 sm:py-16 px-4">
                <div className="text-center">
                    <div className="w-16 h-16 sm:w-24 sm:h-24 bg-gray-100 rounded-lg mx-auto flex items-center justify-center mb-4">
                        <div className="text-gray-400 text-xl sm:text-2xl">📱</div>
                    </div>
                    <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">
                        אין אפליקציות זמינות
                    </h3>
                    <p className="text-sm sm:text-base text-gray-600">
                        נסה שוב מאוחר יותר או פנה למנהל המערכת
                    </p>
                </div>
            </div>
        );
    }
    
    let renderedAppCount = 0;
    const renderedApps = allApps.map((app, index) => {
        const isLocked = shouldLockApp(app);
        if (isLocked === 'hidden') return null;
        
        renderedAppCount++;
        
        return (
            <AppCard
                key={app.id || index}
                app={app}
                onLaunch={handleAppClick}
                index={index}
                isAdmin={isAdmin}
                isLocked={isLocked}
            />
        );
    }).filter(Boolean);

    if (allApps.length > 0 && renderedAppCount === 0) {
        return (
            <div className="py-12 sm:py-16 px-4">
                <div className="text-center">
                    <div className="w-16 h-16 sm:w-24 sm:h-24 bg-gray-100 rounded-lg mx-auto flex items-center justify-center mb-4">
                        <div className="text-gray-400 text-xl sm:text-2xl">📱</div>
                    </div>
                    <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">
                        אין אפליקציות זמינות עבורך
                    </h3>
                    <p className="text-sm sm:text-base text-gray-600">
                        ייתכן שהאפליקציות הקיימות דורשות הרשאה מיוחדת.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div>
            <AnimatePresence mode="wait">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-5 lg:gap-6"
                >
                    {renderedApps}
                </motion.div>
            </AnimatePresence>
        </div>
    );
}