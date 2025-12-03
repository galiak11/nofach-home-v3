
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ShoppingCart, Search, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function StoreSidebar({ onStoreClick }) {
    const [searchTerm, setSearchTerm] = useState('');
    
    // 🔥 מוצרים קשיחים מהקישורים שנתת + נתונים מהאתר
    const products = [
        {
            id: '68ea6905e4732cddfc419df0',
            name: 'עסקינן',
            description: 'ספרי הרב משה אלרואי אלון ידע שלא יסולא בפז. מומלץ ביותר על מנת להרחיב את סל הכלים',
            price: 180,
            image_url: 'https://www.merkaz-nofach.co.il/wp-content/uploads/2023/06/%D7%A2%D7%A1%D7%A7%D7%99%D7%A0%D7%9F.jpg',
            is_active: true
        },
        {
            id: '68c15b8fa9cdb195b4203691',
            name: 'עצת ה\' היא תקום',
            description: 'המדריך לייעוץ ופתיחה: שיטת חמשת חומשי התורה',
            price: 280,
            image_url: 'https://www.merkaz-nofach.co.il/wp-content/uploads/2023/06/%D7%A2%D7%A6%D7%AA-%D7%94%D7%A9%D7%9D-%D7%AA%D7%A7%D7%95%D7%9D.jpg',
            is_active: true
        },
        {
            id: '68c15b8fa9cdb195b4203691',
            name: 'ערכה אישית של כיסא שלמה',
            description: 'כיסא מדיטציה אישי בהתאמה אישית',
            price: 4900,
            image_url: 'https://www.merkaz-nofach.co.il/wp-content/uploads/2023/09/%D7%AA%D7%95%D7%9B%D7%A0%D7%941.jpg',
            is_active: true
        },
        {
            id: '68c15ba494596dc9f34cbe9d',
            name: 'כיסא שלמה דגם פרטי',
            description: 'כיסא מדיטציה מיוחד בעיצוב קבלי',
            price: 5900,
            image_url: 'https://www.merkaz-nofach.co.il/wp-content/uploads/2023/09/%D7%9B%D7%99%D7%A1%D7%90-%D7%A9%D7%9C%D7%9E%D7%942.jpg',
            is_active: true
        }
    ];

    // 🔥 המוצר המומלץ - "על מפתן שלמה"
    const featuredProduct = {
        id: '68c15ba3dc6215e9e5762521',
        name: 'על מפתן שלמה',
        description: 'ספר מפתח שלמה המלך - כלי רוחני עוצמתי',
        price: 780,
        image_url: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/687e27416120762e78df505b/98a46f1f0_image.png',
        is_active: true
    };

    const filteredProducts = products.filter(p =>
        p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.description?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleProductClick = (productId) => {
        const url = `https://omni-sell-e86d6dbe.base44.app/ProductDetails?id=${productId}`;
        window.open(url, '_blank');
    };

    const handleFeaturedClick = () => {
        handleProductClick(featuredProduct.id);
    };

    return (
        <div className="bg-white rounded-xl shadow-xl border overflow-hidden h-full flex flex-col">
            {/* כותרת */}
            <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-blue-600 text-white p-3 z-10">
                <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                        <ShoppingCart className="w-5 h-5" />
                        <h2 className="text-lg font-bold">חנות נופך</h2>
                    </div>
                    <span className="bg-white/20 rounded-full px-2 py-0.5 text-xs">
                        {filteredProducts.length} מוצרים
                    </span>
                </div>
                
                <div className="relative">
                    <Search className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400" />
                    <Input
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="חפש מוצרים..."
                        className="pr-8 text-sm h-8 bg-white/90 border-white/20 text-gray-900"
                    />
                </div>
            </div>

            {/* רשימת מוצרים */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {/* באנר מוצר מומלץ */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-gradient-to-br from-yellow-50 to-orange-50 border-2 border-yellow-400 rounded-lg overflow-hidden shadow-lg cursor-pointer hover:shadow-xl transition-all"
                    onClick={handleFeaturedClick}
                >
                    <div className="bg-gradient-to-r from-yellow-400 to-orange-400 text-white px-2 py-1 flex items-center justify-center gap-1">
                        <Star className="w-3 h-3 fill-white" />
                        <span className="font-bold text-xs">המוצר הנבחר שלנו</span>
                        <Star className="w-3 h-3 fill-white" />
                    </div>

                    <div className="relative bg-white">
                        <img
                            src={featuredProduct.image_url}
                            alt={featuredProduct.name}
                            className="w-full h-24 object-contain rounded-md p-1"
                            loading="eager"
                        />
                    </div>
                    
                    <div className="p-3">
                        <h3 className="font-bold text-sm mb-1 text-gray-900">{featuredProduct.name}</h3>
                        <p className="text-gray-700 text-xs mb-2 line-clamp-2">
                            {featuredProduct.description}
                        </p>
                        
                        <div className="flex items-center justify-between mb-2">
                            <div className="text-lg font-bold text-purple-700">₪{featuredProduct.price}</div>
                            <div className="bg-yellow-400 text-yellow-900 px-2 py-0.5 rounded-full text-[10px] font-bold">
                                מבצע מיוחד!
                            </div>
                        </div>

                        <Button
                            onClick={(e) => {
                                e.stopPropagation();
                                handleFeaturedClick();
                            }}
                            className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-white font-bold py-2 text-xs"
                        >
                            🌟 לצפייה במוצר המומלץ
                        </Button>
                    </div>
                </motion.div>

                {/* מפריד */}
                {filteredProducts.length > 0 && (
                    <div className="flex items-center gap-2 my-3">
                        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent"></div>
                        <span className="text-xs text-gray-500 font-semibold">מוצרים נוספים</span>
                        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent"></div>
                    </div>
                )}

                {/* רשימת מוצרים */}
                {filteredProducts.length === 0 && searchTerm ? (
                    <div className="text-center py-6">
                        <ShoppingCart className="w-10 h-10 mx-auto mb-2 text-gray-400" />
                        <p className="text-gray-500 text-sm">לא נמצאו מוצרים</p>
                    </div>
                ) : (
                    filteredProducts.map((product) => (
                        <motion.div
                            key={product.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-white border rounded-lg p-2 hover:shadow-lg transition-shadow cursor-pointer"
                            onClick={() => handleProductClick(product.id)}
                        >
                            <div className="relative bg-white">
                                <img
                                    src={product.image_url}
                                    alt={product.name}
                                    className="w-full h-24 object-contain rounded-md p-1"
                                    loading="lazy"
                                    onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src = 'https://via.placeholder.com/300x200?text=מוצר';
                                    }}
                                />
                            </div>
                            
                            <h4 className="font-bold text-sm mb-1">{product.name}</h4>
                            <p className="text-gray-600 text-xs mb-2 line-clamp-2">
                                {product.description}
                            </p>
                            <div className="flex items-center justify-between">
                                <div className="text-base font-bold text-purple-700">₪{product.price}</div>
                                <Button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleProductClick(product.id);
                                    }}
                                    size="sm"
                                    className="bg-green-600 hover:bg-green-700 text-xs py-1 px-2 h-auto"
                                >
                                    צפה במוצר
                                </Button>
                            </div>
                        </motion.div>
                    ))
                )}
            </div>

            {/* כפתור לחנות */}
            <div className="sticky bottom-0 p-3 bg-white border-t">
                <Button
                    onClick={onStoreClick}
                    className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold py-2 text-sm"
                >
                    🛒 לכניסה לחנות המלאה
                </Button>
            </div>
        </div>
    );
}
