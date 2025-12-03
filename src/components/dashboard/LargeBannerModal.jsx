
import React, { useState, useEffect } from 'react';
import { Megaphone, MessageCircle, Phone, X } from 'lucide-react';
import { Banner } from '@/api/entities';
import { PendingRequest } from '@/api/entities';

export default function LargeBannerModal({ isOpen, onClose, currentUser, triggerContext }) {
    const [allBanners, setAllBanners] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [showContactForm, setShowContactForm] = useState(false);
    const [contactData, setContactData] = useState({
        full_name: '',
        phone: '',
        email: '',
        message: ''
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitMessage, setSubmitMessage] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    const colors = ['#3b82f6', '#059669', '#dc2626', '#7c3aed', '#ea580c', '#0891b2'];

    // זיהוי מובייל
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const checkIfMobile = () => {
            const userAgent = navigator.userAgent || navigator.vendor || window.opera;
            const isMobileUA = /android|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent.toLowerCase());
            const isSmallScreen = window.innerWidth <= 768;
            const hasTouchScreen = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
            
            const mobile = isMobileUA || (isSmallScreen && hasTouchScreen);
            console.log('📱 Mobile detection:', {
                userAgent: userAgent.substring(0, 50),
                isMobileUA,
                isSmallScreen,
                hasTouchScreen,
                finalResult: mobile
            });
            
            setIsMobile(mobile);
            return mobile;
        };
        
        checkIfMobile();
        window.addEventListener('resize', checkIfMobile);
        return () => window.removeEventListener('resize', checkIfMobile);
    }, []);

    // טעינת באנרים
    useEffect(() => {
        if (isOpen) {
            console.log('🔥 Loading banners, mobile detected:', isMobile);
            setIsLoading(true);
            
            Banner.list()
                .then(banners => {
                    console.log('📋 All banners:', banners.length);
                    const active = banners.filter(b => b && b.is_active);
                    console.log('✅ Active banners:', active.length);
                    
                    if (active.length > 0) {
                        const sorted = active.sort((a, b) => (a.order_index || 0) - (b.order_index || 0));
                        setAllBanners(sorted);
                        setCurrentIndex(0);
                        console.log('🎯 Banners ready:', sorted.map(b => b.title));
                    }
                    setIsLoading(false);
                })
                .catch(error => {
                    console.error('❌ Banner loading error:', error);
                    setIsLoading(false);
                });
        }
    }, [isOpen, isMobile]);

    // פונקציית סגירה
    const closeBanner = () => {
        console.log('🚪 Closing banner, current index:', currentIndex, 'total:', allBanners.length);
        
        if (currentIndex + 1 < allBanners.length) {
            setCurrentIndex(currentIndex + 1);
            console.log('➡️ Moving to next banner:', currentIndex + 1);
        } else {
            console.log('✅ All banners shown, closing modal');
            onClose();
        }
    };

    // פתיחת טופס הודעה למנהל
    const openContactForm = () => {
        const banner = allBanners[currentIndex];
        setContactData({
            full_name: currentUser?.full_name || '',
            phone: currentUser?.phone || '',
            email: currentUser?.email || '',
            message: `שלום, ראיתי את ההודעה "${banner?.title}" ואני מעוניין לקבל מידע נוסף.`
        });
        setShowContactForm(true);
        setSubmitMessage('');
    };

    // שליחת הודעה למנהל
    const submitContactRequest = async () => {
        if (!contactData.full_name.trim() || !contactData.message.trim()) {
            setSubmitMessage('❌ יש למלא שם מלא והודעה');
            return;
        }

        try {
            setIsSubmitting(true);
            const banner = allBanners[currentIndex];
            
            await PendingRequest.create({
                request_type: 'contact_request',
                employee_id: 'banner_contact',
                employee_name: 'מערכת באנרים',
                target_client_id: currentUser?.id || 'unknown',
                request_data: JSON.stringify(contactData),
                request_description: `הודעת יצירת קשר מבאנר: "${banner?.title}"`,
                employee_notes: `שם: ${contactData.full_name}\nטלפון: ${contactData.phone}\nמייל: ${contactData.email}\nהודעה: ${contactData.message}`
            });

            setSubmitMessage('✅ ההודעה נשלחה בהצלחה! המנהל יחזור אליך בהקדם');
            
            setTimeout(() => {
                setShowContactForm(false);
                setSubmitMessage('');
            }, 2000);

        } catch (error) {
            console.error('Error submitting contact request:', error);
            setSubmitMessage('❌ שגיאה בשליחת ההודעה');
        } finally {
            setIsSubmitting(false);
        }
    };

    // אם לא פתוח או אין באנרים
    if (!isOpen || isLoading || allBanners.length === 0) {
        return null;
    }

    const banner = allBanners[currentIndex];
    const bgColor = colors[currentIndex % colors.length];

    console.log('🎨 Rendering banner modal:', {
        banner: banner?.title,
        isMobile,
        triggerContext,
        showContactForm
    });

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{
                backgroundColor: 'rgba(0, 0, 0, 0.7)',
                backdropFilter: 'blur(4px)'
            }}
        >
            {/* טופס יצירת קשר */}
            {showContactForm ? (
                <div className={`bg-white rounded-xl shadow-2xl p-6 ${isMobile ? 'w-full h-full' : 'max-w-md'} relative overflow-y-auto`}>
                    <button
                        onClick={() => setShowContactForm(false)}
                        className="absolute top-4 left-4 text-gray-400 hover:text-gray-600"
                    >
                        <X className="w-6 h-6" />
                    </button>
                    
                    <div className="text-center mb-6 mt-8">
                        <MessageCircle className="w-12 h-12 text-blue-600 mx-auto mb-4" />
                        <h2 className="text-xl font-bold text-gray-900">השאר הודעה למנהל</h2>
                    </div>

                    {submitMessage && (
                        <div className={`p-4 rounded-lg mb-4 text-center font-bold ${
                            submitMessage.includes('✅') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>
                            {submitMessage}
                        </div>
                    )}

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                שם מלא *
                            </label>
                            <input
                                type="text"
                                value={contactData.full_name}
                                onChange={(e) => setContactData({...contactData, full_name: e.target.value})}
                                className={`w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${isMobile ? 'text-16px' : ''}`}
                                placeholder="הכנס את השם המלא"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                טלפון
                            </label>
                            <input
                                type="tel"
                                value={contactData.phone}
                                onChange={(e) => setContactData({...contactData, phone: e.target.value})}
                                className={`w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${isMobile ? 'text-16px' : ''}`}
                                placeholder="מספר טלפון"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                מייל
                            </label>
                            <input
                                type="email"
                                value={contactData.email}
                                onChange={(e) => setContactData({...contactData, email: e.target.value})}
                                className={`w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${isMobile ? 'text-16px' : ''}`}
                                placeholder="כתובת מייל"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                הודעה *
                            </label>
                            <textarea
                                value={contactData.message}
                                onChange={(e) => setContactData({...contactData, message: e.target.value})}
                                rows={isMobile ? 6 : 4}
                                className={`w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none ${isMobile ? 'text-16px' : ''}`}
                                placeholder="כתוב את ההודעה שלך כאן..."
                            />
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 mt-6">
                        <button
                            onClick={submitContactRequest}
                            disabled={isSubmitting}
                            className={`w-full bg-blue-600 text-white font-bold py-4 rounded-lg hover:bg-blue-700 transition-colors ${
                                isSubmitting ? 'opacity-50 cursor-not-allowed' : ''
                            }`}
                        >
                            {isSubmitting ? 'שולח הודעה...' : 'שלח הודעה למנהל'}
                        </button>
                        <button
                            onClick={() => setShowContactForm(false)}
                            disabled={isSubmitting}
                            className="w-full border-2 border-gray-300 text-gray-700 font-bold py-4 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                            ביטול
                        </button>
                    </div>

                    <div className="text-center mt-4 text-sm text-gray-600">
                        📞 או התקשר ישירות: 054-797-0461
                    </div>
                </div>
            ) : (
                /* באנר ראשי */
                <div 
                    className={`relative text-white shadow-2xl ${
                        isMobile 
                            ? 'w-full max-w-sm mx-4 rounded-xl' 
                            : 'max-w-2xl mx-4 rounded-xl'
                    }`}
                    style={{ 
                        backgroundColor: bgColor,
                        minHeight: isMobile ? '400px' : '300px'
                    }}
                >
                    <button
                        onClick={closeBanner}
                        className="absolute top-4 left-4 bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg font-bold z-10"
                    >
                        סגור מודעה
                    </button>

                    <div className={`p-8 text-center ${isMobile ? 'pt-16' : 'pt-12'}`}>
                        <div className="flex items-center justify-center gap-3 mb-6">
                            <Megaphone className={`${isMobile ? 'w-8 h-8' : 'w-10 h-10'}`} />
                            <h2 className={`font-bold leading-tight ${isMobile ? 'text-2xl' : 'text-3xl'}`}>
                                {banner.title}
                            </h2>
                        </div>

                        {banner.subtitle && (
                            <p className={`mb-4 font-semibold opacity-90 ${isMobile ? 'text-lg' : 'text-xl'}`}>
                                {banner.subtitle}
                            </p>
                        )}

                        <div className={`mb-8 leading-relaxed ${isMobile ? 'text-base' : 'text-lg'}`}>
                            {banner.content}
                        </div>

                        <div className="flex flex-col gap-4">
                            <button
                                onClick={openContactForm}
                                className={`bg-white/20 hover:bg-white/30 border-2 border-white/40 text-white font-bold rounded-lg transition-colors flex items-center justify-center gap-3 ${
                                    isMobile ? 'py-4 px-6 text-lg' : 'py-3 px-6 text-base'
                                }`}
                            >
                                <MessageCircle className={`${isMobile ? 'w-6 h-6' : 'w-5 h-5'}`} />
                                השאר הודעה למנהל
                            </button>

                            {banner.button_text && banner.button_url && (
                                <a
                                    href={banner.button_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`bg-white text-gray-900 hover:bg-gray-100 font-bold rounded-lg transition-colors block text-center ${
                                        isMobile ? 'py-4 px-6 text-lg' : 'py-3 px-6 text-base'
                                    }`}
                                >
                                    {banner.button_text}
                                </a>
                            )}
                        </div>

                        {/* מחוון באנרים */}
                        {allBanners.length > 1 && (
                            <div className="flex justify-center gap-2 mt-8">
                                {allBanners.map((_, i) => (
                                    <div
                                        key={i}
                                        className={`w-3 h-3 rounded-full transition-all ${
                                            i === currentIndex ? 'bg-white' : 'bg-white/40'
                                        }`}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
