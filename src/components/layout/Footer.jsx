import React from 'react';
import { useLanguage } from '../language/LanguageContext';

const Footer = () => {
    const { t } = useLanguage();
    const logoUrl = "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/ba20973d0_.png";
    
    return (
        <footer className="bg-white/50 backdrop-blur-sm border-t border-gray-200 mt-auto py-4 sm:py-6 lg:py-8">
            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 text-center text-gray-700">
                <img src={logoUrl} alt="מרכז נופך לוגו" className="h-12 sm:h-16 lg:h-20 mx-auto mb-3 sm:mb-4 lg:mb-6" />
                <p className="font-semibold mb-1 sm:mb-2 text-sm sm:text-base">{t('footerText')}</p>
                <div className="flex flex-col sm:flex-row justify-center items-center gap-1 sm:gap-2 lg:gap-4 my-2 sm:my-4 text-xs sm:text-sm lg:text-base">
                     <a href="https://www.merkaz-nofach.co.il/" target="_blank" rel="noopener noreferrer" className="hover:text-purple-700 transition-colors">{t('website')}</a>
                     <span className="hidden sm:inline">|</span>
                     <a href="mailto:merkaznofah@gmail.com" className="hover:text-purple-700 transition-colors break-all">merkaznofah@gmail.com</a>
                     <span className="hidden sm:inline">|</span>
                     <a href="tel:0547970461" className="hover:text-purple-700 transition-colors">054-797-0461</a>
                </div>
                <p className="text-[10px] sm:text-xs lg:text-sm text-gray-500 mt-2 sm:mt-4">{t('rights')}</p>
            </div>
        </footer>
    );
};

export default Footer;