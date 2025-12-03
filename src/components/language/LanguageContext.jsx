import React, { createContext, useContext, useState, useEffect } from 'react';

const LanguageContext = createContext();

export const useLanguage = () => {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
};

const translations = {
    he: {
        // Authentication
        welcome: 'ברוכים הבאים',
        description: 'פלטפורמת רוחניות מתקדמת לחכמת הקבלה ופיתוח אישי',
        login: 'התחברות',
        register: 'הרשמה',
        adminLogin: 'כניסת מנהל',
        employeeLogin: 'כניסת עובד',
        username: 'שם משתמש',
        password: 'סיסמה',
        fullName: 'שם מלא',
        email: 'מייל',
        company: 'חברה',
        phone: 'טלפון',
        
        // Buttons & Actions
        loginToSystem: 'התחבר למערכת',
        registerToSystem: 'הירשם למערכת',
        loginAsAdmin: 'התחבר כמנהל',
        logout: 'התנתק',
        save: 'שמור',
        cancel: 'בטל',
        edit: 'ערוך',
        delete: 'מחק',
        add: 'הוסף',
        close: 'סגור',
        home: 'בית',
        loading: 'טוען...',
        
        // Status & Messages
        active: 'פעיל',
        inactive: 'לא פעיל',
        pending: 'ממתין לאישור',
        guest: 'אורח',
        locked: 'נעול',
        open: 'פתוח',
        
        // Navigation
        dashboard: 'לוח בקרה',
        apps: 'אפליקציות',
        clients: 'לקוחות',
        settings: 'הגדרות',
        reports: 'דוחות',
        
        // Store
        store: 'חנות מרכז נופך',
        storeDescription: 'מוצרים רוחניים ויודיאקה איכותית - גירסת בטא',
        addToCart: 'הוסף לעגלה',
        price: 'מחיר',
        discount: 'הנחה',
        
        // Footer
        footerText: 'מרכז נופך - מרכז לרוחניות ופיתוח אישי',
        website: 'אתר אינטרנט',
        rights: 'כל הזכויות שמורות © 2024 מרכז נופך',
        
        // Language
        changeLanguage: 'שנה שפה',
        selectLanguage: 'בחר שפה',
        
        // PWA
        installApp: 'התקן אפליקציה',
        appInstallPrompt: 'התקן את האפליקציה למכשיר שלך לגישה מהירה',
        
        // Admin Panel
        adminPanel: 'פאנל מנהל',
        clientManagement: 'ניהול לקוחות',
        appManagement: 'ניהול אפליקציות',
        systemSettings: 'הגדרות מערכת',
        backup: 'גיבוי',
        restore: 'שחזור',
        
        // Errors & Validation
        error: 'שגיאה',
        success: 'הצלחה',
        fieldRequired: 'שדה חובה',
        invalidEmail: 'מייל לא תקין',
        passwordTooShort: 'סיסמה קצרה מדי',
        
        // Subscription
        subscription: 'מנוי',
        subscriptionExpired: 'המנוי פג',
        lifetimeAccess: 'גישה לכל החיים',
        monthlySubscription: 'מנוי חודשי',
        annualSubscription: 'מנוי שנתי'
    },
    en: {
        // Authentication
        welcome: 'Welcome',
        description: 'Advanced spiritual platform for Kabbalah wisdom and personal development',
        login: 'Login',
        register: 'Register',
        adminLogin: 'Admin Login',
        employeeLogin: 'Employee Login',
        username: 'Username',
        password: 'Password',
        fullName: 'Full Name',
        email: 'Email',
        company: 'Company',
        phone: 'Phone',
        
        // Buttons & Actions
        loginToSystem: 'Login to System',
        registerToSystem: 'Register to System',
        loginAsAdmin: 'Login as Admin',
        logout: 'Logout',
        save: 'Save',
        cancel: 'Cancel',
        edit: 'Edit',
        delete: 'Delete',
        add: 'Add',
        close: 'Close',
        home: 'Home',
        loading: 'Loading...',
        
        // Status & Messages
        active: 'Active',
        inactive: 'Inactive',
        pending: 'Pending Approval',
        guest: 'Guest',
        locked: 'Locked',
        open: 'Open',
        
        // Navigation
        dashboard: 'Dashboard',
        apps: 'Applications',
        clients: 'Clients',
        settings: 'Settings',
        reports: 'Reports',
        
        // Store
        store: 'Nofach Center Store',
        storeDescription: 'Quality spiritual products and Judaica - Beta version',
        addToCart: 'Add to Cart',
        price: 'Price',
        discount: 'Discount',
        
        // Footer
        footerText: 'Nofach Center - Center for Spirituality and Personal Development',
        website: 'Website',
        rights: 'All rights reserved © 2024 Nofach Center',
        
        // Language
        changeLanguage: 'Change Language',
        selectLanguage: 'Select Language',
        
        // PWA
        installApp: 'Install App',
        appInstallPrompt: 'Install this app on your device for quick access',
        
        // Admin Panel
        adminPanel: 'Admin Panel',
        clientManagement: 'Client Management',
        appManagement: 'App Management',
        systemSettings: 'System Settings',
        backup: 'Backup',
        restore: 'Restore',
        
        // Errors & Validation
        error: 'Error',
        success: 'Success',
        fieldRequired: 'Required field',
        invalidEmail: 'Invalid email',
        passwordTooShort: 'Password too short',
        
        // Subscription
        subscription: 'Subscription',
        subscriptionExpired: 'Subscription Expired',
        lifetimeAccess: 'Lifetime Access',
        monthlySubscription: 'Monthly Subscription',
        annualSubscription: 'Annual Subscription'
    },
    ar: {
        // Authentication
        welcome: 'مرحباً بكم',
        description: 'منصة روحانية متقدمة لحكمة القبالة والتطوير الشخصي',
        login: 'تسجيل الدخول',
        register: 'التسجيل',
        adminLogin: 'دخول المدير',
        employeeLogin: 'دخول الموظف',
        username: 'اسم المستخدم',
        password: 'كلمة المرور',
        fullName: 'الاسم الكامل',
        email: 'البريد الإلكتروني',
        company: 'الشركة',
        phone: 'الهاتف',
        
        // Buttons & Actions
        loginToSystem: 'تسجيل الدخول للنظام',
        registerToSystem: 'التسجيل في النظام',
        loginAsAdmin: 'الدخول كمدير',
        logout: 'تسجيل الخروج',
        save: 'حفظ',
        cancel: 'إلغاء',
        edit: 'تحرير',
        delete: 'حذف',
        add: 'إضافة',
        close: 'إغلاق',
        home: 'الرئيسية',
        loading: 'جاري التحميل...',
        
        // Status & Messages
        active: 'نشط',
        inactive: 'غير نشط',
        pending: 'في انتظار الموافقة',
        guest: 'ضيف',
        locked: 'مقفل',
        open: 'مفتوح',
        
        // Navigation
        dashboard: 'لوحة التحكم',
        apps: 'التطبيقات',
        clients: 'العملاء',
        settings: 'الإعدادات',
        reports: 'التقارير',
        
        // Store
        store: 'متجر مركز نوفخ',
        storeDescription: 'منتجات روحانية عالية الجودة - نسخة تجريبية',
        addToCart: 'أضف للسلة',
        price: 'السعر',
        discount: 'خصم',
        
        // Footer
        footerText: 'مركز نوفخ - مركز للروحانية والتطوير الشخصي',
        website: 'الموقع الإلكتروني',
        rights: 'جميع الحقوق محفوظة © 2024 مركز نوفخ',
        
        // Language
        changeLanguage: 'تغيير اللغة',
        selectLanguage: 'اختر اللغة',
        
        // PWA
        installApp: 'تثبيت التطبيق',
        appInstallPrompt: 'ثبت هذا التطبيق على جهازك للوصول السريع',
        
        // Admin Panel
        adminPanel: 'لوحة الإدارة',
        clientManagement: 'إدارة العملاء',
        appManagement: 'إدارة التطبيقات',
        systemSettings: 'إعدادات النظام',
        backup: 'النسخ الاحتياطي',
        restore: 'الاستعادة',
        
        // Errors & Validation
        error: 'خطأ',
        success: 'نجح',
        fieldRequired: 'حقل مطلوب',
        invalidEmail: 'بريد إلكتروني غير صالح',
        passwordTooShort: 'كلمة المرور قصيرة جداً',
        
        // Subscription
        subscription: 'الاشتراك',
        subscriptionExpired: 'انتهت صلاحية الاشتراك',
        lifetimeAccess: 'الوصول مدى الحياة',
        monthlySubscription: 'اشتراك شهري',
        annualSubscription: 'اشتراك سنوي'
    },
    fr: {
        // Authentication
        welcome: 'Bienvenue',
        description: 'Plateforme spirituelle avancée pour la sagesse de la Kabbale et le développement personnel',
        login: 'Connexion',
        register: 'Inscription',
        adminLogin: 'Connexion Administrateur',
        employeeLogin: 'Connexion Employé',
        username: "Nom d'utilisateur",
        password: 'Mot de passe',
        fullName: 'Nom complet',
        email: 'Email',
        company: 'Entreprise',
        phone: 'Téléphone',
        
        // Buttons & Actions
        loginToSystem: 'Se connecter au système',
        registerToSystem: "S'inscrire au système",
        loginAsAdmin: 'Se connecter en tant qu\'administrateur',
        logout: 'Déconnexion',
        save: 'Enregistrer',
        cancel: 'Annuler',
        edit: 'Modifier',
        delete: 'Supprimer',
        add: 'Ajouter',
        close: 'Fermer',
        home: 'Accueil',
        loading: 'Chargement...',
        
        // Status & Messages
        active: 'Actif',
        inactive: 'Inactif',
        pending: 'En attente d\'approbation',
        guest: 'Invité',
        locked: 'Verrouillé',
        open: 'Ouvert',
        
        // Navigation
        dashboard: 'Tableau de bord',
        apps: 'Applications',
        clients: 'Clients',
        settings: 'Paramètres',
        reports: 'Rapports',
        
        // Store
        store: 'Magasin Centre Nofach',
        storeDescription: 'Produits spirituels de qualité et judaïca - Version bêta',
        addToCart: 'Ajouter au panier',
        price: 'Prix',
        discount: 'Remise',
        
        // Footer
        footerText: 'Centre Nofach - Centre pour la spiritualité et le développement personnel',
        website: 'Site web',
        rights: 'Tous droits réservés © 2024 Centre Nofach',
        
        // Language
        changeLanguage: 'Changer de langue',
        selectLanguage: 'Sélectionner une langue',
        
        // PWA
        installApp: 'Installer l\'app',
        appInstallPrompt: 'Installez cette application sur votre appareil pour un accès rapide',
        
        // Admin Panel
        adminPanel: 'Panneau d\'administration',
        clientManagement: 'Gestion des clients',
        appManagement: 'Gestion des applications',
        systemSettings: 'Paramètres système',
        backup: 'Sauvegarde',
        restore: 'Restaurer',
        
        // Errors & Validation
        error: 'Erreur',
        success: 'Succès',
        fieldRequired: 'Champ obligatoire',
        invalidEmail: 'Email invalide',
        passwordTooShort: 'Mot de passe trop court',
        
        // Subscription
        subscription: 'Abonnement',
        subscriptionExpired: 'Abonnement expiré',
        lifetimeAccess: 'Accès à vie',
        monthlySubscription: 'Abonnement mensuel',
        annualSubscription: 'Abonnement annuel'
    }
};

export const LanguageProvider = ({ children }) => {
    const [currentLanguage, setCurrentLanguage] = useState(() => {
        // Try to get language from localStorage, default to Hebrew
        const saved = localStorage.getItem('selectedLanguage');
        return saved || 'he';
    });
    
    const [direction, setDirection] = useState(() => {
        const saved = localStorage.getItem('selectedLanguage') || 'he';
        return ['he', 'ar'].includes(saved) ? 'rtl' : 'ltr';
    });

    useEffect(() => {
        // Update document direction when language changes
        document.documentElement.dir = direction;
        document.documentElement.lang = currentLanguage;
        
        // Save to localStorage
        localStorage.setItem('selectedLanguage', currentLanguage);
    }, [currentLanguage, direction]);

    const changeLanguage = (langCode) => {
        setCurrentLanguage(langCode);
        const newDirection = ['he', 'ar'].includes(langCode) ? 'rtl' : 'ltr';
        setDirection(newDirection);
    };

    const t = (key) => {
        return translations[currentLanguage]?.[key] || translations.he[key] || key;
    };

    const value = {
        currentLanguage,
        changeLanguage,
        direction,
        t,
        translations: translations[currentLanguage] || translations.he
    };

    return (
        <LanguageContext.Provider value={value}>
            {children}
        </LanguageContext.Provider>
    );
};