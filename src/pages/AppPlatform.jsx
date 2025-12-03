import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import LoginModal from '../components/auth/LoginModal';
import RegisterModal from '../components/auth/RegisterModal';
import AdminPanel from '../components/admin/AdminPanel';
import EmployeePanel from '../components/employee/EmployeePanel';
import AppViewer from '../components/dashboard/AppViewer';
import AIChatBot from '../components/dashboard/AIChatBot';
import FlowstateGrid from '../components/dashboard/FlowstateGrid';
import LiveEventsViewer from '../components/dashboard/LiveEventsViewer';
import LiveStreamManager from '../components/admin/LiveStreamManager';
import LiveStreamModal from '../components/dashboard/LiveStreamModal';
import StoreProductCarousel from '../components/dashboard/StoreProductCarousel';
import DonationBanner from '../components/dashboard/DonationBanner';
import BannerCarousel from '../components/dashboard/BannerCarousel';
import StoreHorizontalBanner from '../components/dashboard/StoreHorizontalBanner';
import BranchBanner from '../components/dashboard/BranchBanner';
import { LogOut, LogIn, UserPlus, Lock, X, ShoppingCart, Radio } from 'lucide-react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Footer from '../components/layout/Footer';
import LanguageSelector from '../components/language/LanguageSelector';
import { LanguageProvider, useLanguage } from '../components/language/LanguageContext';
import PWAInstaller from '../components/pwa/PWAInstaller';
import MainModal from '../components/navigation/MainModal';
import SimpleSidebar from '../components/sidebar/SimpleSidebar';
import AnalogClock from '../components/ui/AnalogClock';
import DigitalClock from '../components/ui/DigitalClock';
import TrialExpirationNotifier from '../components/admin/TrialExpirationNotifier';
import PrayerTimesBoard from '../components/ui/PrayerTimesBoard';

function AppPlatformContent() {
    const [currentUser, setCurrentUser] = useState(null);
    const [currentEmployee, setCurrentEmployee] = useState(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const [apps, setApps] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [showAdminPanel, setShowAdminPanel] = useState(false);
    const [loading, setLoading] = useState(false);
    const [selectedApp, setSelectedApp] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [modalSection, setModalSection] = useState('');
    const { currentLanguage, direction, t } = useLanguage();
    const [showLanguageModal, setShowLanguageModal] = useState(false);

    const [showLoginModal, setShowLoginModal] = useState(false);
    const [showRegisterModal, setShowRegisterModal] = useState(false);
    const [showContactModal, setShowContactModal] = useState(false);
    // const [showLiveStreamingModal, setShowLiveStreamingModal] = useState(false); // No longer needed directly, managed by LiveStreamModal
    const [showLiveStreamManager, setShowLiveStreamManager] = useState(false);
    // const [showStoreDrawer, setShowStoreDrawer] = useState(false); // Removed as StoreDrawer is removed
    const [showLiveEventsModal, setShowLiveEventsModal] = useState(false); // This state will now control LiveStreamModal

    const [masterPassword, setMasterPassword] = useState('5095393');
    const [isShabbat, setIsShabbat] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);

    const isUserLoggedIn = currentUser || currentEmployee;

    // 🔥 מניעת פתיחה אוטומטית של מודאל עם טוקן
    useEffect(() => {
        // בדיקה אם יש טוקן ב-URL (לינק זמני)
        const urlParams = new URLSearchParams(window.location.search);
        const hasTempToken = urlParams.has('token');
        
        if (hasTempToken) {
            // אם יש טוקן - לא מציגים מודאל התחברות אוטומטית
            console.log('🔐 Temp token detected - skipping auto login modal');
            return;
        }

        // 🔥 לוגיקת "לחיצה בכל מקום" - רק אם אין משתמש מחובר
        const handleGlobalClick = (e) => {
            // אל תפעיל אם יש משתמש או עובד מחובר
            if (isUserLoggedIn) return;

            // אל תפעיל בתוך אלמנטים אינטראקטיביים
            const isInteractive = e.target.closest('a, button, input, textarea, select, [role="dialog"], .modal, .floating-buttons, nav, header');
            if (isInteractive) return;
            
            // אל תפעיל על אלמנטים שהם חלק מהממשק העליון או התחתון
            const isHeaderOrFooter = e.target.closest('.header-bar, footer');
            if (isHeaderOrFooter) return;

            // אל תפעיל על אזורים ריקים בתוך כרטיסים/באנרים/קרוסלות/לוחות תפילה
            const isWithinIgnoredContainer = e.target.closest('.card, .banner, .carousel, .prayer-board');
            if (isWithinIgnoredContainer) return;

            // פתח מודאל רק אם הקליק באמת על רקע ריק
            const clickedOnEmpty = e.target === document.body || 
                                   e.target === document.documentElement ||
                                   e.target.classList.contains('container') || // Assuming a 'container' class might be used for main layout
                                   e.target.classList.contains('wrapper'); // Assuming a 'wrapper' class might be used for main layout
            
            // Fallback for general background clicks if no specific classes are hit
            const isGeneralBackgroundClick = e.target.className.includes('min-h-screen') || e.target.className.includes('flex-col');
            

            if (clickedOnEmpty || isGeneralBackgroundClick) {
                setShowLoginModal(true);
            }
        };

        // הוסף listener אחרי 2 שניות (תן למשתמש זמן להתמצא)
        const timer = setTimeout(() => {
            document.addEventListener('click', handleGlobalClick);
        }, 2000);

        return () => {
            clearTimeout(timer);
            document.removeEventListener('click', handleGlobalClick);
        };
    }, [isUserLoggedIn]);


    useEffect(() => {
        const removeBase44Auth = () => {
            const selectorsToRemove = [
                '[data-base44-auth-ui]',
                '[class*="base44"]:not(#root *)',
                '[id*="base44"]:not(#root *)',
                '[id*="auth"]:not(#root *)',
                'div[role="dialog"]:not(#root *)',
                'div[aria-modal="true"]:not(#root *)'
            ];

            selectorsToRemove.forEach(selector => {
                try {
                    document.querySelectorAll(selector).forEach(el => {
                        if (el && el.parentNode && !el.closest('#root')) {
                            const text = el.textContent || '';
                            if (text.includes('Google') || text.includes('Sign in') || text.includes('Continue') || text.includes('Welcome')) {
                                el.remove();
                            }
                        }
                    });
                } catch (e) {}
            });

            document.querySelectorAll('body > div').forEach(div => {
                if (div.id !== 'root' && !div.closest('#root')) {
                    const text = div.textContent || '';
                    if (text.includes('Google') || text.includes('Sign in') || text.includes('Continue') || text.includes('Welcome to AppFlow')) {
                        div.remove();
                    }
                }
            });
        };

        removeBase44Auth();
        const interval = setInterval(removeBase44Auth, 100);
        const timeout = setTimeout(() => {
            clearInterval(interval);
            setIsInitialized(true);
        }, 3000);

        return () => {
            clearInterval(interval);
            clearTimeout(timeout);
        };
    }, []);

    const checkShabbat = useCallback(() => {
        const now = new Date();
        const dayOfWeek = now.getDay();
        const hours = now.getHours();
        const minutes = now.getMinutes();

        const isFridayEvening = dayOfWeek === 5 && hours >= 16;
        const isSaturday = dayOfWeek === 6 && (hours < 19 || (hours === 19 && minutes < 30));

        return isFridayEvening || isSaturday;
    }, []);

    useEffect(() => {
        setIsShabbat(checkShabbat());
        const interval = setInterval(() => {
            setIsShabbat(checkShabbat());
        }, 300000);
        return () => clearInterval(interval);
    }, [checkShabbat]);

    const loadApps = useCallback(async () => {
        try {
            setErrorMessage('');
            const appsList = await base44.entities.AppInfo.list();
            const activeApps = appsList.filter(app => app.is_active && app.name !== "הסדנה המשולשת");
            setApps(activeApps);
        } catch (error) {
            console.error('Error loading apps:', error);
            setErrorMessage('שגיאה בטעינת אפליקציות');
        }
    }, []);

    const filteredApps = useMemo(() => {
        if (!searchTerm || searchTerm.trim() === '') {
            return apps;
        }
        const searchLower = searchTerm.toLowerCase();
        return apps.filter(app =>
            app.name?.toLowerCase().includes(searchLower) ||
            app.description?.toLowerCase().includes(searchLower) ||
            app.category?.toLowerCase().includes(searchLower)
        );
    }, [apps, searchTerm]);

    const searchTimeoutRef = useRef(null);
    const handleSearch = useCallback((term) => {
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }
        searchTimeoutRef.current = setTimeout(() => {
            setSearchTerm(term);
        }, 300);
    }, []);

    const handleLogout = useCallback(() => {
        localStorage.removeItem('currentUser');
        localStorage.removeItem('isAdmin');
        localStorage.removeItem('currentEmployee');
        localStorage.removeItem('adminLoginTime'); // Clear admin login time
        setCurrentUser(null);
        setCurrentEmployee(null);
        setIsAdmin(false);
        setSelectedApp(null);
        setShowAdminPanel(false);
        setSearchTerm('');
    }, []);

    useEffect(() => {
        try {
            const savedUser = localStorage.getItem('currentUser');
            const savedAdmin = localStorage.getItem('isAdmin');
            const savedEmployee = localStorage.getItem('currentEmployee');
            const adminLoginTime = localStorage.getItem('adminLoginTime');

            if (savedEmployee) {
                setCurrentEmployee(JSON.parse(savedEmployee));
            } else if (savedUser) {
                const parsedUser = JSON.parse(savedUser);
                
                // Check if admin session has expired (e.g., after 24 hours for enhanced security)
                if (savedAdmin === 'true' && adminLoginTime) {
                    const loginDate = new Date(adminLoginTime);
                    const now = new Date();
                    const twentyFourHours = 24 * 60 * 60 * 1000;
                    if (now.getTime() - loginDate.getTime() > twentyFourHours) {
                        console.log('Admin session expired, logging out.');
                        handleLogout();
                        return;
                    }
                }

                setCurrentUser(parsedUser);
                if (savedAdmin === 'true') {
                    setIsAdmin(true);
                }
            }
        } catch (error) {
            console.error('Error restoring session:', error);
        }
    }, [handleLogout]);

    /**
     * ============================================================================
     * 🔐 AUTHENTICATION APPROACH - Dual Login Support
     * ============================================================================
     *
     * This app supports TWO login methods for לקוח (client) users:
     *
     * 1. GOOGLE SSO (Primary)
     *    - User clicks "התחבר עם חשבון Google" button in LoginModal
     *    - Redirects to Google OAuth via base44.auth.redirectToLogin()
     *    - After successful Google auth, user returns to this page
     *    - The useEffect below detects SSO authentication and auto-logs them in
     *
     * 2. USERNAME/PASSWORD (Fallback)
     *    - User enters credentials in LoginModal form
     *    - App checks against Client table for matching username/password
     *    - Simpler flow, no redirect required
     *
     * SSO CHECK FLOW (this useEffect):
     * ─────────────────────────────────
     * 1. On page load, check if user is authenticated via base44.auth.isAuthenticated()
     * 2. If authenticated (returned from Google), get their email via base44.auth.me()
     * 3. Search Client table for matching email (case-insensitive)
     *    - NOTE: Uses Client.list() + manual .find() because Client.filter() API is unreliable
     * 4. If Client found → Auto-login with their permissions from the database
     * 5. If no Client found → Create "pending" user (status: 'pending', no permissions)
     *    - This allows new SSO users to access the app but with no privileges
     *    - Admin can later add them to Client table to grant permissions
     *
     * WHY CHECK CLIENT TABLE FIRST (not localStorage)?
     * ─────────────────────────────────────────────────
     * - Admin may have added/updated the user's permissions since last visit
     * - Always fetching fresh data ensures user sees current permissions
     * - localStorage is updated after each successful check for offline/fast access
     *
     * EMPLOYEE/ADMIN LOGIN (עובד/מנהל):
     * ──────────────────────────────────
     * - Uses separate login flow with password only (no SSO)
     * - Validates against employee/admin password lists
     * ============================================================================
     */
    useEffect(() => {
        const checkSSOAuth = async () => {
            try {
                const isAuthenticated = await base44.auth.isAuthenticated();
                console.log('[SSO] isAuthenticated:', isAuthenticated);

                if (isAuthenticated) {
                    const ssoUser = await base44.auth.me();
                    console.log('✅ SSO User:', ssoUser.email);

                    // ALWAYS check Client table first (not localStorage)
                    // This allows users added later by admin to be recognized
                    const allClients = await base44.entities.Client.list();
                    const client = allClients.find(c =>
                        c.email?.toLowerCase() === ssoUser.email.toLowerCase()
                    );

                    if (client) {
                        // Found Client - update localStorage with fresh data
                        console.log('✅ Found Client record:', client.full_name);
                        const cleanClient = {
                            id: client.id,
                            username: client.username,
                            full_name: client.full_name,
                            email: client.email,
                            phone: client.phone,
                            company: client.company,
                            status: client.status,
                            subscription_type: client.subscription_type,
                            original_subscription_type: client.original_subscription_type,
                            subscription_start_date: client.subscription_start_date,
                            subscription_end_date: client.subscription_end_date,
                            allowed_apps: client.allowed_apps || [],
                            selected_basic_apps: client.selected_basic_apps || [],
                            basic_apps_locked: client.basic_apps_locked || false,
                            lifetime_courses: client.lifetime_courses || [],
                            course_permissions: client.course_permissions || [],
                            unique_app_permissions: client.unique_app_permissions || [],
                            temp_trial_used: client.temp_trial_used || false
                        };
                        localStorage.setItem('currentUser', JSON.stringify(cleanClient));
                        setCurrentUser(cleanClient);
                    } else {
                        // No Client record - create pending user in localStorage only
                        console.log('⚠️ No Client record found for:', ssoUser.email);
                        const pendingUser = {
                            full_name: ssoUser.full_name || ssoUser.email,
                            email: ssoUser.email,
                            status: 'pending',
                            subscription_type: 'ללא',
                            allowed_apps: []
                        };
                        localStorage.setItem('currentUser', JSON.stringify(pendingUser));
                        setCurrentUser(pendingUser);
                    }
                }
            } catch (error) {
                console.error('SSO check error:', error);
            }
        };
        checkSSOAuth();
    }, []);

    useEffect(() => {
        const loadSystemSettings = async () => {
            try {
                const settingsList = await base44.entities.SystemSettings.list();
                const masterSetting = settingsList.find(s => s.setting_key === 'master_password');
                if (masterSetting) {
                    setMasterPassword(masterSetting.setting_value);
                }
            } catch (error) {
                console.error('Error loading system settings:', error);
            }
        };
        loadSystemSettings();
    }, []);

    useEffect(() => {
        loadApps();
    }, [loadApps]);

    const handleLogin = useCallback(async (username, password) => {
        setLoading(true);
        setErrorMessage('');

        try {
            const clients = await base44.entities.Client.list();
            let client = clients.find(c =>
                c.username?.toLowerCase() === username.toLowerCase() && c.password === password
            );

            if (!client) {
                throw new Error('שם משתמש או סיסמה שגויים');
            }

            if (client.status === 'pending') {
                throw new Error('החשבון שלך ממתין לאישור מנהל. הגישה מוגבלת בשלב זה.');
            }

            if (client.status !== 'active') {
                client = { ...client, status: 'active' };
                await base44.entities.Client.update(client.id, { status: 'active' });
            }

            if (!isAdmin && client.subscription_type !== 'lifetime' && !client.original_subscription_type) {
                const fiveMonthsFromNow = new Date();
                fiveMonthsFromNow.setMonth(fiveMonthsFromNow.getMonth() + 5);

                const updatedClientData = {
                    subscription_type: 'lifetime',
                    original_subscription_type: client.subscription_type,
                    subscription_end_date: fiveMonthsFromNow.toISOString(),
                    status: 'active'
                };

                await base44.entities.Client.update(client.id, updatedClientData);
                client = { ...client, ...updatedClientData };
                alert(`🎉 ברוך הבא, ${client.full_name}! קיבלת גישה מלאה לכל האפליקציות למשך 5 חודשים!`);
            } else {
                alert(`✅ ברוך הבא, ${client.full_name || 'לקוח'}!`);
            }

            // 🔥 ניקוי האובייקט לפני שמירה - לקיחת שדות בלבד
            const cleanClient = {
                id: client.id,
                username: client.username,
                full_name: client.full_name,
                email: client.email,
                phone: client.phone,
                company: client.company,
                status: client.status,
                subscription_type: client.subscription_type,
                original_subscription_type: client.original_subscription_type,
                subscription_start_date: client.subscription_start_date,
                subscription_end_date: client.subscription_end_date,
                allowed_apps: client.allowed_apps || [],
                selected_basic_apps: client.selected_basic_apps || [],
                basic_apps_locked: client.basic_apps_locked || false,
                lifetime_courses: client.lifetime_courses || [],
                course_permissions: client.course_permissions || [],
                unique_app_permissions: client.unique_app_permissions || [],
                temp_trial_used: client.temp_trial_used || false
            };

            localStorage.setItem('currentUser', JSON.stringify(cleanClient));
            setCurrentUser(cleanClient);
            setShowLoginModal(false);
            setErrorMessage('');
        } catch (error) {
            setErrorMessage(error.message || 'שגיאה בהתחברות - נסה שוב');
            throw error;
        } finally {
            setLoading(false);
        }
    }, [isAdmin]);

    const handleAdminLogin = useCallback(async (code) => {
        setLoading(true);
        try {
            if (!code || !code.trim()) {
                throw new Error('יש להזין קוד מנהל');
            }

            const settingsList = await base44.entities.SystemSettings.list();
            const masterSetting = settingsList.find(s => s.setting_key === 'master_password');
            
            if (!masterSetting) {
                throw new Error('🔒 שגיאת מערכת - פנה למנהל');
            }

            const currentMasterPassword = masterSetting.setting_value;

            if (code.trim() !== currentMasterPassword.trim()) {
                // 🔥 שליחה רק למנהל - לא לחיצוניים
                try {
                    await base44.integrations.Core.SendEmail({
                        to: 'merkaznofah@gmail.com',
                        subject: '🚨 נסיון כניסה כושל למנהל המערכת',
                        body: `זוהה נסיון כניסה כושל לפאנל מנהל המערכת.\n\nזמן: ${new Date().toLocaleString('he-IL')}\n\nקוד שהוזן: ${code}\n\nאם זה לא היית אתה, שנה מיד את קוד המנהל!`
                    });
                } catch (emailError) {
                    console.error('⚠️ Error sending alert email (not critical):', emailError);
                }

                throw new Error('🔒 קוד מנהל שגוי');
            }

            const adminUser = {
                full_name: 'מנהל מערכת',
                username: 'admin',
                subscription_type: 'lifetime',
                status: 'active',
                is_super_admin: true
            };

            localStorage.setItem('currentUser', JSON.stringify(adminUser));
            localStorage.setItem('isAdmin', 'true');
            localStorage.setItem('adminLoginTime', new Date().toISOString());
            
            setIsAdmin(true);
            setCurrentUser(adminUser);
            setShowLoginModal(false);

            // 🔥 שליחה רק למנהל
            try {
                await base44.integrations.Core.SendEmail({
                    to: 'merkaznofah@gmail.com',
                    subject: '✅ כניסה מוצלחת למנהל המערכת',
                    body: `מנהל המערכת התחבר בהצלחה.\n\nזמן: ${new Date().toLocaleString('he-IL')}\n\nאם זה לא היית אתה, שנה מיד את קוד המנהל!`
                });
            } catch (emailError) {
                console.error('⚠️ Error sending success email (not critical):', emailError);
            }

        } catch (error) {
            console.error('Admin login error:', error);
            throw error;
        } finally {
            setLoading(false);
        }
    }, []);

    const handleEmployeeLogin = useCallback(async (username, password) => {
        setLoading(true);
        try {
            console.log('🔍 מחפש עובד:', username);

            const employees = await base44.entities.Employee.list();
            console.log('📋 נמצאו עובדים:', employees.length);

            const employee = employees.find(e =>
                e.username?.toLowerCase() === username.toLowerCase() &&
                e.password === password &&
                e.status === 'active'
            );

            if (!employee) {
                console.log('❌ עובד לא נמצא או לא פעיל');

                // בדיקה מפורטת לדיבוג
                const userExists = employees.find(e => e.username?.toLowerCase() === username.toLowerCase());
                if (!userExists) {
                    throw new Error('שם המשתמש לא קיים במערכת');
                }

                const passwordMatch = employees.find(e =>
                    e.username?.toLowerCase() === username.toLowerCase() &&
                    e.password === password
                );
                if (!passwordMatch) {
                    throw new Error('הסיסמה שגויה');
                }

                const isActive = employees.find(e =>
                    e.username?.toLowerCase() === username.toLowerCase() &&
                    e.password === password &&
                    e.status === 'active'
                );
                if (!isActive) {
                    throw new Error('החשבון אינו פעיל. פנה למנהל.');
                }

                throw new Error('שם משתמש או סיסמה שגויים');
            }

            console.log('✅ עובד נמצא:', employee.full_name);

            localStorage.setItem('currentEmployee', JSON.stringify(employee));
            setCurrentEmployee(employee);
            setShowLoginModal(false);
        } catch (error) {
            console.error('❌ שגיאת התחברות עובד:', error);
            throw error;
        } finally {
            setLoading(false);
        }
    }, []);

    const handleRegister = useCallback(async (formData) => {
        setLoading(true);
        setErrorMessage('');

        try {
            const existingClients = await base44.entities.Client.list();
            if (existingClients.some(c => c.username === formData.username)) {
                throw new Error('שם המשתמש כבר קיים במערכת');
            }

            if (existingClients.some(c => c.email === formData.email)) {
                throw new Error('כתובת המייל כבר רשומה במערכת');
            }

            await base44.entities.Client.create({
                username: formData.username,
                password: formData.password,
                full_name: formData.full_name,
                email: formData.email || '',
                company: formData.company || '',
                phone: formData.phone || '',
                status: 'pending',
                subscription_type: 'ללא', // Added as per outline
                allowed_apps: [],
                registration_date: new Date().toISOString()
            });

            // 🔥 שליחה רק למנהל
            try {
                await base44.integrations.Core.SendEmail({
                    to: 'merkaznofah@gmail.com',
                    subject: `✅ הרשמה חדשה ממתינה לאישור: ${formData.full_name}`,
                    body: `פרטי הרשמה חדשה באתר האפליקציות:\n\nשם מלא: ${formData.full_name}\nשם משתמש: ${formData.username}\nמייל: ${formData.email || 'לא צויין'}\nטלפון: ${formData.phone || 'לא צויין'}\nחברה: ${formData.company || 'לא צויין'}\n\nהמשתמש ממתין לאישור. נא לאשר דרך פאנל הניהול.`
                });
            } catch (emailError) {
                console.error('⚠️ Error sending registration email (not critical):', emailError);
            }

            setShowRegisterModal(false);
            alert('✅ ההרשמה נקלטה בהצלחה!\n\n⏳ אנא המתן לאישור מנהל לצורך הפעלת החשבון.\n\nנעדכן אותך ברגע שהחשבון יאושר.');

            return { success: true };
        } catch (error) {
            console.error('Registration error:', error);
            const errorMsg = error.message || 'שגיאה בהרשמה - נסה שוב';
            setErrorMessage(errorMsg);
            throw new Error(errorMsg);
        } finally {
            setLoading(false);
        }
    }, []);

    const handleAppLaunch = useCallback((app) => {
        console.log('🚀 handleAppLaunch called for:', app.name);
        console.log('Current user:', currentUser ? 'logged in' : 'not logged in');
        console.log('Current employee:', currentEmployee ? 'logged in' : 'not logged in');

        if (!currentUser && !currentEmployee) {
            console.log('🔒 No user - showing login modal');
            setShowLoginModal(true);
            return;
        }

        if (currentUser && currentUser.status === 'pending') {
            console.log('⏳ User status pending');
            alert('⏳ החשבון ממתין לאישור מנהל');
            return;
        }

        if (currentUser && currentUser.is_super_admin && app.id === undefined) {
             // Admin launching special app like "יומן מרכז נופך" which doesn't exist in AppInfo
            console.log('Admin launching special app:', app.name);
            setSelectedApp(app);
            window.scrollTo(0, 0);
            return;
        }


        if (!app.url || app.url === '#' || !app.url.trim()) {
            console.log('⚠️ No valid URL for app');
            if (isAdmin) {
                alert(`⚠️ "${app.name}" אין URL - ערוך בפאנל מנהל`);
                setShowAdminPanel(true);
            } else {
                alert(`⚠️ "${app.name}" לא זמין כרגע`);
            }
            return;
        }

        console.log('✅ Opening app:', app.name);
        setSelectedApp(app);
        window.scrollTo(0, 0);
    }, [currentUser, currentEmployee, isAdmin]);

    const openModal = useCallback((section) => {
        setModalSection(section);
        setShowModal(true);
    }, []);

    useEffect(() => {
        if (!currentUser || !currentUser.subscription_end_date || !currentUser.original_subscription_type) return;

        const checkSub = async () => {
            const endDate = new Date(currentUser.subscription_end_date);
            const now = new Date();

            if (now > endDate && currentUser.subscription_type === 'lifetime' && currentUser.original_subscription_type) {
                try {
                    const clients = await base44.entities.Client.list();
                    const clientExists = clients.find(c => c.id === currentUser.id);

                    if (clientExists) {
                        const newSubscriptionType = currentUser.original_subscription_type;
                        const newStatus = newSubscriptionType === 'purchased_courses' ? 'active' : 'inactive';

                        await base44.entities.Client.update(currentUser.id, {
                            subscription_type: newSubscriptionType,
                            original_subscription_type: null,
                            subscription_end_date: null,
                            status: newStatus
                        });

                        // 🔥 ניקוי האובייקט לפני שמירה
                        const updatedUser = {
                            id: currentUser.id,
                            username: currentUser.username,
                            full_name: currentUser.full_name,
                            email: currentUser.email,
                            phone: currentUser.phone,
                            company: currentUser.company,
                            status: newStatus,
                            subscription_type: newSubscriptionType,
                            original_subscription_type: null,
                            subscription_end_date: null,
                            allowed_apps: currentUser.allowed_apps || [],
                            selected_basic_apps: currentUser.selected_basic_apps || [],
                            basic_apps_locked: currentUser.basic_apps_locked || false,
                            lifetime_courses: currentUser.lifetime_courses || [],
                            course_permissions: currentUser.course_permissions || [],
                            unique_app_permissions: currentUser.unique_app_permissions || [],
                            temp_trial_used: currentUser.temp_trial_used || false
                        };

                        localStorage.setItem('currentUser', JSON.stringify(updatedUser));
                        setCurrentUser(updatedUser);

                        if (newSubscriptionType === 'purchased_courses') {
                            alert('⏰ תקופת הגישה המלאה הסתיימה.\n\n💎 הקורסים הקבועים שלך נשארים פעילים!\n\n📞 ליצירת קשר לחידוש מנוי: 054-797-0461');
                        } else {
                            try {
                                await base44.integrations.Core.SendEmail({
                                    to: 'merkaznofah@gmail.com',
                                    subject: `⏰ תוקף מנוי זמני פג עבור ${currentUser.full_name}`,
                                    body: `שלום מנהל מערכת,\n\nתוקף המנוי הזמני עבור הלקוח ${currentUser.full_name} (ID: ${currentUser.id}, Username: ${currentUser.username}) פג כעת.\n\nהמנוי הוחזר לסוג המקורי: ${currentUser.original_subscription_type || 'לא ידוע'}.\n\nפעולה נדרשת: אם הלקוח מעוניין לחדש מנוי, יש ליצור עמו קשר.\n\nבברכה,\nמערכת מרכז נופך`
                                });
                            } catch (emailError) {
                                console.error('⚠️ Error sending email (not critical):', emailError);
                            }
                            handleLogout();
                            alert('⏰ תקופת המנוי הסתיימה.\n\n📞 ליצירת קשר לחידוש מנוי: 054-797-0461');
                        }
                    } else {
                        handleLogout();
                    }
                } catch (error) {
                    console.error('Error checking temporary subscription:', error);
                }
            }
        };

        checkSub();
        const interval = setInterval(checkSub, 300000);
        return () => clearInterval(interval);
    }, [currentUser, handleLogout]);

    if (!isInitialized) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center" dir={direction}>
                <div className="text-center">
                    <img
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/ba20973d0_.png"
                        alt="לוגו מרכז נופך"
                        className="h-24 mx-auto mb-6 animate-pulse"
                    />
                    <div className="text-xl text-gray-600">טוען...</div>
                </div>
            </div>
        );
    }

    if (currentEmployee) {
        return <EmployeePanel employee={currentEmployee} onLogout={handleLogout} />;
    }

    if (isShabbat && isUserLoggedIn && !isAdmin) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-50 to-blue-100 flex items-center justify-center p-4" dir={direction}>
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-white rounded-3xl shadow-2xl p-8 sm:p-12 max-w-2xl w-full text-center"
                >
                    <div className="mb-8">
                        <img
                            src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/ba20973d0_.png"
                            alt="לוגו מרכז נופך"
                            className="h-24 mx-auto mb-6"
                        />
                    </div>
                    <div className="text-7xl mb-6">🕯️✡️</div>
                    <h1 className="text-4xl font-bold text-indigo-900 mb-4">שבת שלום ומבורך</h1>
                    <div className="bg-indigo-50 border-2 border-indigo-200 rounded-xl p-6 mb-6">
                        <p className="text-xl text-indigo-800 leading-relaxed">האתר אינו פעיל ביום שבת קודש</p>
                        <p className="text-lg text-indigo-600 mt-2">נשמח לראותכם במוצאי שבת 🌟</p>
                    </div>
                    <div className="text-gray-600 space-y-2">
                        <p>השירות יחזור להיות פעיל במוצאי שבת אחרי השעה 19:30</p>
                    </div>
                    <div className="mt-8">
                        <Button onClick={handleLogout} className="bg-indigo-600 hover:bg-indigo-700">
                            <LogOut className="w-4 h-4 mr-2" />
                            חזור לממסך ההתחברות
                        </Button>
                    </div>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex flex-col" dir={direction}>
            {/* רכיב רקע לבדיקת פג תוקף */}
            {(isAdmin || currentEmployee) && <TrialExpirationNotifier />}

            {!selectedApp && isUserLoggedIn && (
                <SimpleSidebar
                    currentUser={currentUser}
                    isAdmin={isAdmin}
                    onLogout={handleLogout}
                    onOpenModal={openModal}
                    onShowAdminPanel={() => setShowAdminPanel(true)}
                    onShowContactModal={() => setShowContactModal(true)}
                    onShowLanguageModal={() => setShowLanguageModal(true)}
                    onShowLiveStreaming={() => {
                        console.log('🎥 onShowLiveStreaming called!', { isAdmin, currentUser: !!currentUser });
                        if (isAdmin) {
                            console.log('👑 Admin - opening LiveStreamManager');
                            setShowLiveStreamManager(true);
                        } else {
                            console.log('👤 User - opening LiveStreamModal (new component)');
                            setShowLiveEventsModal(true); // Now controls the new LiveStreamModal
                        }
                    }}
                    onBackToHome={() => setSelectedApp(null)}
                />
            )}

            {!selectedApp && !isUserLoggedIn && (
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-4 px-6 shadow-lg header-bar">
                    <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-4">
                        <div className="flex items-center gap-3">
                            <img
                                src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/ba20973d0_.png"
                                alt="לוגו מרכז נופך"
                                className="h-12"
                            />
                            <div>
                                <h1 className="text-2xl font-bold">מרכז נופך</h1>
                                <p className="text-sm opacity-90">פלטפורמת אפליקציות רוחניות</p>
                            </div>
                        </div>
                        <div>
                            <Button
                                onClick={() => setShowLoginModal(true)}
                                className="bg-white text-blue-600 hover:bg-blue-50 font-bold shadow-lg"
                            >
                                <LogIn className="w-4 h-4 mr-2" />
                                התחבר
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* 🔥 לוח זמני תפילה - רספונסיבי מלא */}
            {!selectedApp && !isUserLoggedIn && <PrayerTimesBoard />}

            {/* 🔥 פריסה רגילה ללא grid צדדי */}
            <div
                className="flex-grow"
                style={{ paddingTop: isUserLoggedIn && !selectedApp ? '64px' : '0' }}
            >
                <AnimatePresence mode="wait">
                    {selectedApp ? (
                        <motion.div
                            key="app-viewer"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-[200]"
                        >
                            <AppViewer
                                app={selectedApp}
                                onBack={() => {
                                    console.log('🔙 Closing app viewer');
                                    setSelectedApp(null);
                                }}
                            />
                        </motion.div>
                    ) : (
                        <motion.div
                            key="main-content"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0 }}
                            className="w-full mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 pt-6"
                        >
                            {!isUserLoggedIn && (
                                <div className="bg-gradient-to-r from-purple-100 via-blue-100 to-indigo-100 border-4 border-purple-400 rounded-2xl p-8 mb-8 text-center shadow-xl banner">
                                    <div className="text-6xl mb-4">🔐</div>
                                    <h2 className="text-3xl font-bold text-gray-900 mb-4">
                                        ברוכים הבאים למרכז נופך
                                    </h2>
                                    <div className="bg-white rounded-xl p-6 mb-6 border-2 border-purple-200">
                                        <p className="text-xl text-gray-800 font-semibold mb-3">
                                            להתחברות או הרשמה
                                        </p>
                                        <p className="text-lg text-purple-700 font-bold">
                                            👇 לחץ על אחת האפליקציות למטה 👇
                                        </p>
                                    </div>
                                    <div className="bg-yellow-50 border-2 border-yellow-300 rounded-xl p-4">
                                        <p className="text-gray-700">
                                            כל האפליקציות נעולות עד ההתחברות
                                        </p>
                                    </div>
                                </div>
                            )}

                            {isUserLoggedIn && <BannerCarousel />}

                            {isUserLoggedIn && (
                                <div className="bg-white/95 backdrop-blur-sm border-b shadow-sm sticky top-0 z-[90] mb-4 sm:mb-6 -mx-3 sm:-mx-4 md:-mx-6 lg:-mx-8 px-3 sm:px-4 md:px-6 lg:px-8">
                                    <div className="w-full py-3 sm:py-4">
                                        <div className="flex items-center justify-between gap-4">
                                            {/* 🔥 כפתורים בצד ימין - אחד מתחת לשני */}
                                            {isAdmin && (
                                                <div className="flex flex-col gap-2 shrink-0">
                                                    {/* כפתור יומן */}
                                                    <Button
                                                        onClick={() => {
                                                            const journalApp = {
                                                                name: 'יומן מרכז נופך',
                                                                url: 'https://-84163c35.base44.app',
                                                                description: 'יומן ניהול המרכז'
                                                            };
                                                            handleAppLaunch(journalApp);
                                                        }}
                                                        className="bg-amber-500 hover:bg-amber-600 text-white rounded-lg px-3 py-2 h-auto flex flex-col items-center gap-1 z-[91]"
                                                    >
                                                        <span className="text-2xl">📔</span>
                                                        <span className="text-xs font-bold">יומן</span>
                                                    </Button>

                                                    {/* כפתור LIVE */}
                                                    <Button
                                                        onClick={() => setShowLiveStreamManager(true)}
                                                        className="bg-red-600 hover:bg-red-700 text-white rounded-lg px-3 py-2 h-auto flex flex-col items-center gap-1 animate-pulse"
                                                        title="ניהול שידורים חיים"
                                                    >
                                                        <span className="text-2xl">🔴</span>
                                                        <span className="text-xs font-bold">LIVE</span>
                                                    </Button>
                                                </div>
                                            )}

                                            {/* 🔥 שעונים ממורכזים - מרכז - רספונסיבי */}
                                            {isAdmin && (
                                                <div className="flex-1 flex flex-col lg:flex-row justify-center items-center gap-4 lg:gap-8">
                                                    {/* שעון אנלוגי - הוגדל */}
                                                    <div className="hidden lg:block">
                                                        <AnalogClock size={220} />
                                                    </div>
                                                    <div className="lg:hidden">
                                                        <AnalogClock size={160} />
                                                    </div>

                                                    {/* שעון דיגיטלי */}
                                                    <DigitalClock />
                                                </div>
                                            )}

                                            {!isAdmin && (
                                                <span className="text-gray-600 text-sm">
                                                    שלום <span className="text-blue-600 font-semibold">{currentUser?.full_name || 'לקוח'}</span>
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* הסרנו את LiveEventsViewer מכאן - כבר לא מציג באנר גדול */}

                            {isUserLoggedIn && <DonationBanner />}

                            {isUserLoggedIn && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: 0.1 }}
                                    className="mb-4 sm:mb-6 mt-6 sm:mt-12"
                                >
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                                        <motion.div
                                            whileHover={{ scale: 1.02 }}
                                            className="relative overflow-hidden rounded-xl sm:rounded-2xl shadow-xl h-28 sm:h-32 card"
                                            style={{
                                                backgroundImage: 'linear-gradient(rgba(13, 156, 165, 0.85), rgba(8, 120, 128, 0.9)), url("https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?w=800&q=80")',
                                                backgroundSize: 'cover',
                                                backgroundPosition: 'center'
                                            }}
                                        >
                                            <div className="absolute inset-0 bg-gradient-to-br from-purple-600/20 via-transparent to-pink-600/20"></div>
                                            <div className="relative z-10 p-3 sm:p-4 h-full flex items-center justify-between">
                                                <div className="flex items-center gap-2 sm:gap-3">
                                                    <div className="w-10 h-10 sm:w-14 sm:h-14 bg-white/20 backdrop-blur-md rounded-lg sm:rounded-xl flex items-center justify-center shadow-lg shrink-0">
                                                        <span className="text-2xl sm:text-3xl">💎</span>
                                                    </div>
                                                    <div>
                                                        <h3 className="text-base sm:text-xl font-bold text-white mb-0.5 sm:mb-1">תוכניות המנויים</h3>
                                                        <p className="text-[10px] sm:text-sm text-white/90">בחר את המנוי המתאים לך</p>
                                                    </div>
                                                </div>
                                                <motion.button
                                                    whileHover={{ scale: 1.05 }}
                                                    whileTap={{ scale: 0.95 }}
                                                    onClick={() => window.location.href = '/TestPayment'}
                                                    className="bg-white text-[#0d9ca5] font-bold py-1.5 px-3 sm:py-2 sm:px-4 rounded-lg shadow-xl hover:shadow-2xl transition-all text-xs sm:text-sm shrink-0"
                                                >
                                                    💳 <span className="hidden xs:inline">לצפייה</span>
                                                </motion.button>
                                            </div>
                                        </motion.div>

                                        <motion.div
                                            whileHover={{ scale: 1.02 }}
                                            className="relative overflow-hidden rounded-xl sm:rounded-2xl shadow-xl h-28 sm:h-32 card"
                                            style={{
                                                backgroundImage: 'linear-gradient(rgba(13, 156, 165, 0.85), rgba(8, 120, 128, 0.9)), url("https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&q=80")',
                                                backgroundSize: 'cover',
                                                backgroundPosition: 'center'
                                            }}
                                        >
                                            <div className="absolute inset-0 bg-gradient-to-br from-amber-600/20 via-transparent to-orange-600/20"></div>
                                            <div className="relative z-10 p-3 sm:p-4 h-full flex items-center justify-between">
                                                <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                                                    <div className="w-10 h-10 sm:w-14 sm:h-14 bg-white/20 backdrop-blur-md rounded-lg sm:rounded-xl flex items-center justify-center shadow-lg shrink-0">
                                                        <span className="text-2xl sm:text-3xl">⚖️</span>
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <h3 className="text-base sm:text-xl font-bold text-white mb-0.5 sm:mb-1">זכויות יוצרים - תקנון</h3>
                                                        <p className="text-[9px] sm:text-xs text-white/90 line-clamp-2">
                                                            כל התכנים מוגנים © למרכז נופך
                                                        </p>
                                                    </div>
                                                </div>
                                                <motion.button
                                                    whileHover={{ scale: 1.05 }}
                                                    whileTap={{ scale: 0.95 }}
                                                    onClick={() => openModal('terms')}
                                                    className="bg-white text-[#0d9ca5] font-bold py-1.5 px-3 sm:py-2 sm:px-4 rounded-lg shadow-xl hover:shadow-2xl transition-all text-xs sm:text-sm shrink-0"
                                                >
                                                    📖 <span className="hidden xs:inline">עוד</span>
                                                </motion.button>
                                            </div>
                                        </motion.div>
                                    </div>
                                </motion.div>
                            )}

                            {/* 🔥 באנר החנות האופקי - במקום הסיידבר */}
                            {isUserLoggedIn && (
                                <StoreHorizontalBanner
                                    onStoreClick={() => {
                                        const storeApp = {
                                            name: 'חנות מרכז נופך',
                                            url: 'https://omni-sell-e86d6dbe.base44.app',
                                            description: 'חנות מוצרים רוחניים ויודאיקה'
                                        };
                                        handleAppLaunch(storeApp);
                                    }}
                                />
                            )}

                            {isUserLoggedIn && <BranchBanner />}

                            {isUserLoggedIn && (
                                <div className="mb-6 sm:mb-8">
                                    <div className="relative max-w-md mx-auto">
                                        <Input
                                            defaultValue={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            placeholder="חפש אפליקציות..."
                                            className="text-sm sm:text-base pr-8 sm:pr-10 h-10 sm:h-12"
                                        />
                                        {searchTerm && (
                                            <button
                                                onClick={() => {
                                                    setSearchTerm('');
                                                }}
                                                className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                            >
                                                <X className="w-4 h-4 sm:w-5 h-5" />
                                            </button>
                                        )}
                                    </div>
                                    {searchTerm && (
                                        <div className="text-center mt-2 text-xs sm:text-sm text-gray-600">
                                            נמצאו {filteredApps.length} אפליקציות
                                        </div>
                                    )}
                                </div>
                            )}

                            <FlowstateGrid
                                apps={isUserLoggedIn ? filteredApps : apps}
                                onAppLaunch={handleAppLaunch}
                                isAdmin={isAdmin}
                                currentUser={currentUser}
                            />
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {!selectedApp && <Footer />}

            {showLoginModal && (
                <LoginModal
                    onClose={() => setShowLoginModal(false)}
                    onLogin={handleLogin}
                    onAdminLogin={handleAdminLogin}
                    onEmployeeLogin={handleEmployeeLogin}
                    onSwitchToRegister={() => {
                        setShowLoginModal(false);
                        setShowRegisterModal(true);
                    }}
                    isLoading={loading}
                />
            )}

            {showRegisterModal && (
                <RegisterModal
                    onClose={() => setShowRegisterModal(false)}
                    onRegister={handleRegister}
                    onSwitchToLogin={() => {
                        setShowRegisterModal(false);
                        setShowLoginModal(true);
                    }}
                    isLoading={loading}
                />
            )}

            {isUserLoggedIn && !selectedApp && <AIChatBot apps={apps} onAppLaunch={handleAppLaunch} />}
            {showAdminPanel && <AdminPanel onClose={() => setShowAdminPanel(false)} />}
            <LanguageSelector showModal={showLanguageModal} onClose={() => setShowLanguageModal(false)} />
            <MainModal isOpen={showModal} onClose={() => setShowModal(false)} section={modalSection} title={
                modalSection === 'about' ? 'אודות מרכז נופך' :
                modalSection === 'courses' ? 'קורסים וסדנאות' :
                modalSection === 'contact' ? 'צור קשר' :
                modalSection === 'announcements' ? 'הודעות ומבצעים' :
                modalSection === 'volunteer' ? 'התנדבות' :
                modalSection === 'projects' ? 'פרויקטים' :
                modalSection === 'terms' ? 'תקנון שימוש ומדיניות שירות' :
                'מידע'
            } />

            {showContactModal && (
                <ContactModal isOpen={showContactModal} onClose={() => setShowContactModal(false)} />
            )}

            {showLiveStreamManager && (
                <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4" onClick={() => setShowLiveStreamManager(false)}>
                    <div className="bg-white rounded-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                        <LiveStreamManager onClose={() => {
                            console.log('🔴 Closing LiveStreamManager');
                            setShowLiveStreamManager(false);
                        }} />
                    </div>
                </div>
            )}

            {/* 🎬 החלון החדש המתקדם לשידורים */}
            <LiveStreamModal
                isOpen={showLiveEventsModal}
                onClose={() => setShowLiveEventsModal(false)}
                currentUser={currentUser}
            />

            <PWAInstaller />
        </div>
    );
}

function ContactModal({ isOpen, onClose }) {
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        email: '',
        message: ''
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            await base44.entities.ContactRequest.create({
                name: formData.name,
                phone: formData.phone,
                email: formData.email,
                message: formData.message,
                source: 'אתר האפליקציות',
                status: 'new'
            });

            // 🔥 שליחה רק למנהל
            try {
                await base44.integrations.Core.SendEmail({
                    to: 'merkaznofah@gmail.com',
                    subject: '💬 הודעה חדשה מאתר האפליקציות',
                    body: `התקבלה הודעה חדשה:\n\nשם: ${formData.name}\nטלפון: ${formData.phone}\nמייל: ${formData.email || 'לא צויין'}\n\nהודעה:\n${formData.message}`
                });
            } catch (emailError) {
                console.error('⚠️ Error sending contact email (not critical):', emailError);
            }

            setSubmitted(true);
        } catch (error) {
            console.error('Error submitting contact form:', error);
            alert('שגיאה בשליחת ההודעה. אנא נסה שוב.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleClose = () => {
        setFormData({ name: '', phone: '', email: '', message: '' });
        setSubmitted(false);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4" onClick={handleClose}>
            <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                {submitted ? (
                    <div className="text-center py-8">
                        <div className="text-6xl mb-4">✅</div>
                        <h3 className="text-2xl font-bold text-green-600 mb-2">ההודעה נשלחה בהצלחה!</h3>
                        <p className="text-gray-600 mb-6">ניצור איתך קשר בהקדם</p>
                        <Button onClick={handleClose} className="bg-blue-600">סגור</Button>
                    </div>
                ) : (
                    <>
                        <h2 className="text-2xl font-bold mb-4">📞 צור קשר / השאר פרטים</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <Label htmlFor="contact-name">שם מלא *</Label>
                                <Input
                                    id="contact-name"
                                    value={formData.name}
                                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                                    required
                                />
                            </div>
                            <div>
                                <Label htmlFor="contact-phone">טלפון *</Label>
                                <Input
                                    id="contact-phone"
                                    type="tel"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                    required
                                />
                            </div>
                            <div>
                                <Label htmlFor="contact-email">מייל</Label>
                                <Input
                                    id="contact-email"
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                                />
                            </div>
                            <div>
                                <Label htmlFor="contact-message">הודעה *</Label>
                                <Textarea
                                    id="contact-message"
                                    value={formData.message}
                                    onChange={(e) => setFormData({...formData, message: e.target.value})}
                                    required
                                    rows={4}
                                />
                            </div>
                            <div className="flex gap-3">
                                <Button type="button" onClick={handleClose} variant="outline" className="flex-1">
                                    ביטול
                                </Button>
                                <Button type="submit" disabled={isSubmitting} className="flex-1 bg-blue-600">
                                    {isSubmitting ? 'שולח...' : 'שלח הודעה'}
                                </Button>
                            </div>
                        </form>
                    </>
                )}
            </div>
        </div>
    );
}


export default function AppPlatform() {
    return (
        <LanguageProvider>
            <style dangerouslySetInnerHTML={{__html: `
                /* 🔥 תיקוני רספונסיביות - מניעת חפיפות */
                :root {
                    --header-height: 64px;
                    --z-header: 100;
                    --z-sidebar: 90;
                    --z-modal: 9999;
                    --z-board: 50;
                }

                /* מניעת גלילה כשמודאל פתוח */
                html.modal-open {
                    overflow: hidden !important;
                }

                /* 🔥 התאמות מובייל - מתחת ל-768px */
                @media (max-width: 768px) {
                    /* הלוח זמני תפילה - לא צף במובייל */
                    .prayer-board {
                        position: relative !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        margin: 0 !important;
                        transform: none !important;
                    }

                    /* כפתורים צפים - שוליים בטוחים */
                    .floating-buttons {
                        position: fixed;
                        bottom: 12px;
                        left: 12px;
                        z-index: var(--z-board);
                        gap: 8px;
                        flex-direction: column;
                    }

                    /* מודאלים - רוחב מלא במובייל */
                    [role="dialog"] {
                        width: calc(100vw - 1rem) !important;
                        max-width: 100% !important;
                        margin: 0.5rem !important;
                        max-height: calc(100vh - 1rem) !important;
                    }

                    /* גריד אפליקציות - עמודה אחת במובייל */
                    .apps-grid {
                        grid-template-columns: 1fr !important;
                        gap: 1rem !important;
                    }

                    /* 🔥 הסתרת כפתורי יומן/LIVE במובייל */
                    .floating-buttons {
                        display: none !important;
                    }

                    /* 🔥 שעונים במובייל - אחד מתחת לשני */
                    .flex-1.flex.flex-col.lg\\:flex-row {
                        flex-direction: column !important;
                    }

                    /* 🔥 באנרים במובייל - גובה מותאם */
                    .h-28, .sm\\:h-32 {
                        height: auto !important;
                        min-height: 100px !important;
                    }
                }

                /* התאמות טאבלט - 768px עד 1024px */
                @media (min-width: 768px) and (max-width: 1024px) {
                    .prayer-board {
                        max-width: 600px;
                        margin: 1rem auto;
                    }

                    .apps-grid {
                        grid-template-columns: repeat(2, 1fr) !important;
                    }
                }

                /* 🔥 תיקון overflow אופקי */
                body, #root {
                    overflow-x: hidden !important;
                    max-width: 100vw !important;
                }

                /* תמונות/וידאו רספונסיביים */
                img, video, iframe {
                    max-width: 100%;
                    height: auto;
                }

                /* 🔥 תיקון כיווניות ספרות */
                .ltr {
                    direction: ltr !important;
                    unicode-bidi: bidi-override !important;
                }
            `}} />
            <AppPlatformContent />
        </LanguageProvider>
    );
}