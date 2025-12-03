import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Globe, Check } from 'lucide-react';
import { useLanguage } from './LanguageContext';

const languages = [
    { code: 'he', name: 'עברית', flag: '🇮🇱', nativeName: 'עברית' },
    { code: 'en', name: 'English', flag: '🇺🇸', nativeName: 'English' },
    { code: 'ar', name: 'العربية', flag: '🇸🇦', nativeName: 'العربية' },
    { code: 'fr', name: 'Français', flag: '🇫🇷', nativeName: 'Français' }
];

export default function LanguageSelector({ showModal, onClose }) {
    const { currentLanguage, changeLanguage, t } = useLanguage();

    const handleLanguageChange = (langCode) => {
        changeLanguage(langCode);
        onClose();
    };

    return (
        <Dialog open={showModal} onOpenChange={onClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-center justify-center">
                        <Globe className="w-6 h-6 text-blue-600" />
                        {t('selectLanguage')}
                    </DialogTitle>
                </DialogHeader>
                
                <div className="space-y-3 py-4">
                    {languages.map((language) => (
                        <Button
                            key={language.code}
                            onClick={() => handleLanguageChange(language.code)}
                            variant={currentLanguage === language.code ? "default" : "outline"}
                            className={`w-full h-14 flex items-center justify-between text-left ${
                                currentLanguage === language.code 
                                    ? 'bg-blue-600 text-white border-blue-600' 
                                    : 'hover:bg-gray-50'
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <span className="text-2xl">{language.flag}</span>
                                <div>
                                    <div className="font-semibold text-base">{language.nativeName}</div>
                                    <div className={`text-sm ${
                                        currentLanguage === language.code 
                                            ? 'text-blue-100' 
                                            : 'text-gray-500'
                                    }`}>
                                        {language.name}
                                    </div>
                                </div>
                            </div>
                            {currentLanguage === language.code && (
                                <Check className="w-5 h-5 text-white" />
                            )}
                        </Button>
                    ))}
                </div>
                
                <div className="flex justify-end pt-4">
                    <Button onClick={onClose} variant="outline">
                        {t('close')}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}