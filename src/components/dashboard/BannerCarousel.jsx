import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function BannerCarousel() {
    const [banners, setBanners] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [show, setShow] = useState(false);
    const [hasShownOnce, setHasShownOnce] = useState(false);

    useEffect(() => {
        loadBanners();
    }, []);

    useEffect(() => {
        // הצג רק פעם אחת אחרי טעינה
        if (banners.length > 0 && !show && !hasShownOnce) {
            setTimeout(() => {
                setShow(true);
                setHasShownOnce(true);
            }, 2000);
        }
    }, [banners, show, hasShownOnce]);

    const loadBanners = async () => {
        try {
            const all = await base44.entities.Banner.list('order_index');
            const active = all.filter(b => b.is_active);
            setBanners(active);
        } catch (error) {
            console.error('Banner load error:', error);
        }
    };

    const handleClose = () => {
        setShow(false);
        if (currentIndex < banners.length - 1) {
            setTimeout(() => {
                setCurrentIndex(currentIndex + 1);
                setShow(true);
            }, 1000);
        }
    };

    if (!show || banners.length === 0) return null;

    const banner = banners[currentIndex];
    
    // המרת קישור YouTube לאמבד
    let videoEmbed = null;
    let videoTitle = '';
    if (banner.video_url) {
        if (banner.video_url.includes('youtube.com/watch?v=')) {
            const id = banner.video_url.split('v=')[1]?.split('&')[0];
            if (id) {
                videoEmbed = `https://www.youtube.com/embed/${id}?autoplay=1`;
                videoTitle = 'סרטון YouTube';
            }
        } else if (banner.video_url.includes('youtu.be/')) {
            const id = banner.video_url.split('youtu.be/')[1]?.split('?')[0];
            if (id) {
                videoEmbed = `https://www.youtube.com/embed/${id}?autoplay=1`;
                videoTitle = 'סרטון YouTube';
            }
        } else if (banner.video_url.includes('vimeo.com/')) {
            const id = banner.video_url.split('vimeo.com/')[1]?.split('?')[0];
            if (id) {
                videoEmbed = `https://player.vimeo.com/video/${id}?autoplay=1`;
                videoTitle = 'סרטון Vimeo';
            }
        }
    }

    return (
        <div 
            className="fixed inset-0 bg-black/60 z-[99999] flex items-center justify-center p-4"
            onClick={handleClose}
        >
            <div 
                className="bg-white rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto p-8 relative"
                onClick={(e) => e.stopPropagation()}
            >
                {/* כפתור X */}
                <button
                    onClick={handleClose}
                    className="absolute top-4 left-4 bg-gray-200 hover:bg-gray-300 rounded-full p-2 z-10"
                >
                    <X className="w-5 h-5" />
                </button>

                {/* כותרת */}
                {banner.title && (
                    <h2 className="text-3xl font-bold text-center mb-3">{banner.title}</h2>
                )}

                {/* כותרת משנה */}
                {banner.subtitle && (
                    <h3 className="text-xl text-center mb-6 text-gray-600">{banner.subtitle}</h3>
                )}

                {/* תוכן */}
                {banner.content && (
                    <div 
                        className="text-lg mb-6 leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: banner.content }}
                    />
                )}

                {/* וידאו - אם קיים */}
                {videoEmbed && (
                    <div className="mb-6">
                        <h4 className="text-lg font-bold mb-2 text-center">{videoTitle}</h4>
                        <iframe
                            src={videoEmbed}
                            className="w-full h-96 rounded-lg"
                            allow="autoplay; encrypted-media"
                            allowFullScreen
                        />
                    </div>
                )}

                {/* 3 תמונות זו ליד זו */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    {banner.image_url && (
                        <img 
                            src={banner.image_url} 
                            alt="תמונה 1"
                            className="w-full h-64 object-cover rounded-lg shadow-md"
                        />
                    )}
                    {banner.image_url_2 && (
                        <img 
                            src={banner.image_url_2} 
                            alt="תמונה 2"
                            className="w-full h-64 object-cover rounded-lg shadow-md"
                        />
                    )}
                    {banner.image_url_3 && (
                        <img 
                            src={banner.image_url_3} 
                            alt="תמונה 3"
                            className="w-full h-64 object-cover rounded-lg shadow-md"
                        />
                    )}
                </div>

                {/* כפתור פעולה */}
                {banner.button_text && banner.button_url && (
                    <div className="text-center">
                        <Button
                            onClick={() => window.open(banner.button_url, '_blank')}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg"
                        >
                            {banner.button_text}
                        </Button>
                    </div>
                )}

                {/* מונה באנרים */}
                {banners.length > 1 && (
                    <div className="text-center text-gray-500 text-sm mt-4">
                        {currentIndex + 1} / {banners.length}
                    </div>
                )}
            </div>
        </div>
    );
}