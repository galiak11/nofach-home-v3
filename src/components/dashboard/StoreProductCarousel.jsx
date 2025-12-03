import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

export default function StoreProductCarousel({ onStoreClick }) {
    const scrollContainerRef = useRef(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(true);

    const products = [
        { 
            name: 'מפתח שלמה', 
            price: 780,
            image_url: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/687e27416120762e78df505b/98a46f1f0_image.png', 
            rating: 4.3, 
            reviews: 34321 
        },
        { 
            name: 'עצת ה תקום', 
            price: 280,
            image_url: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/687e27416120762e78df505b/404814b21_image.png', 
            rating: 4.3, 
            reviews: 12412
        },
        { 
            name: 'עסקינן', 
            price: 180,
            image_url: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/687e27416120762e78df505b/6bcd5ba23_image.png', 
            rating: 4.1, 
            reviews: 3612,
            badge: 'מבצע!'
        },
        { 
            name: 'חותם שלמה המלך', 
            price: 110, 
            image_url: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/687e27416120762e78df505b/1f9f55de4_image.png', 
            rating: 4.4, 
            reviews: 45624
        },
        { 
            name: 'כסא שלמה', 
            price: 5900, 
            image_url: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/687e27416120762e78df505b/15c8ca7f2_image.png', 
            rating: 4.5, 
            reviews: 14154 
        }
    ];

    const scroll = (direction) => {
        if (scrollContainerRef.current) {
            const scrollAmount = 300;
            const newScrollLeft = scrollContainerRef.current.scrollLeft + (direction === 'right' ? scrollAmount : -scrollAmount);
            scrollContainerRef.current.scrollTo({ left: newScrollLeft, behavior: 'smooth' });
        }
    };

    const checkScrollability = () => {
        if (scrollContainerRef.current) {
            const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
            setCanScrollLeft(scrollLeft > 0);
            setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
        }
    };

    useEffect(() => {
        checkScrollability();
        const container = scrollContainerRef.current;
        if (container) {
            container.addEventListener('scroll', checkScrollability);
            window.addEventListener('resize', checkScrollability);
            return () => {
                container.removeEventListener('scroll', checkScrollability);
                window.removeEventListener('resize', checkScrollability);
            };
        }
    }, []);

    return (
        <div className="relative">
            <div 
                ref={scrollContainerRef} 
                className="flex gap-3 overflow-x-auto scrollbar-hide py-2 px-3" 
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
                {products.map((product, index) => (
                    <motion.div 
                        key={index}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="flex-shrink-0 w-44 bg-white rounded-lg overflow-hidden shadow-md hover:shadow-xl transition-shadow"
                    >
                        <div className="relative bg-gradient-to-br from-purple-50 to-blue-50 p-2 h-28 flex items-center justify-center">
                            {product.badge && (
                                <div className="absolute top-1 left-1 bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full z-10">
                                    {product.badge}
                                </div>
                            )}
                            <img 
                                src={product.image_url} 
                                alt={product.name} 
                                className="w-full h-full object-contain"
                            />
                        </div>
                        <div className="p-2 bg-white">
                            <h4 className="text-sm font-bold text-gray-900 mb-1 line-clamp-1">{product.name}</h4>
                            <div className="flex items-center gap-1 mb-1">
                                <div className="flex items-center">
                                    <span className="text-yellow-400 text-xs">⭐</span>
                                    <span className="text-xs font-semibold ml-0.5">{product.rating}</span>
                                </div>
                                <span className="text-xs text-gray-500">({product.reviews.toLocaleString()})</span>
                            </div>
                            <div className="text-lg font-bold text-purple-700">₪{product.price}</div>
                        </div>
                    </motion.div>
                ))}
            </div>
            
            {canScrollLeft && (
                <button
                    onClick={() => scroll('left')}
                    className="absolute right-1 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white shadow-xl rounded-full p-1.5 z-10 hidden sm:block"
                >
                    <span className="text-lg">→</span>
                </button>
            )}
            {canScrollRight && (
                <button
                    onClick={() => scroll('right')}
                    className="absolute left-1 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white shadow-xl rounded-full p-1.5 z-10 hidden sm:block"
                >
                    <span className="text-lg">←</span>
                </button>
            )}
            
            <div className="text-center mt-3">
                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onStoreClick}
                    className="bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white font-bold py-2 px-6 rounded-xl shadow-xl text-base"
                >
                    🛒 לחצו כאן לכניסה לחנות המלאה ✨
                </motion.button>
            </div>
        </div>
    );
}