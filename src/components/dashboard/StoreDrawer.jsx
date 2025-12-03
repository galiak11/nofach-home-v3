import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShoppingCart, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { base44 } from '@/api/base44Client';
import StoreProductCarousel from './StoreProductCarousel';

export default function StoreDrawer({ isOpen, onClose, onStoreClick }) {
    const [banner, setBanner] = useState(null);
    const [products, setProducts] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('all');

    useEffect(() => {
        if (isOpen) {
            loadBanner();
            loadProducts();
        }
    }, [isOpen]);

    const loadBanner = async () => {
        try {
            const banners = await base44.entities.StoreBanner.list();
            const activeBanner = banners.find(b => b.is_active);
            setBanner(activeBanner);
        } catch (error) {
            console.error('Error loading banner:', error);
        }
    };

    const loadProducts = async () => {
        try {
            const productsList = await base44.entities.Product.list();
            const activeProducts = productsList.filter(p => p.is_active);
            setProducts(activeProducts);
        } catch (error) {
            console.error('Error loading products:', error);
        }
    };

    const filteredProducts = products.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    const categories = [...new Set(products.map(p => p.category))];

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* רקע כהה */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/50 z-[9998]"
                    />

                    {/* המגש עצמו */}
                    <motion.div
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                        className="fixed left-0 top-0 bottom-0 z-[9999] w-full md:w-[420px] bg-white shadow-2xl overflow-y-auto"
                    >
                        {/* כותרת */}
                        <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-blue-600 text-white p-4 flex items-center justify-between z-10">
                            <div className="flex items-center gap-3">
                                <ShoppingCart className="w-6 h-6" />
                                <h2 className="text-xl font-bold">חנות מרכז נופך</h2>
                            </div>
                            <button
                                onClick={onClose}
                                className="bg-white/20 hover:bg-white/30 rounded-full p-2 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* באנר נגלל */}
                        {banner && (
                            <div
                                className="relative min-h-[400px] max-h-[600px] overflow-y-auto"
                                style={{
                                    backgroundImage: banner.bg_asset_url ? `url(${banner.bg_asset_url})` : 'none',
                                    backgroundSize: 'cover',
                                    backgroundPosition: 'center'
                                }}
                            >
                                <div
                                    className="absolute inset-0"
                                    style={{ background: banner.overlay_rgba || 'rgba(0,0,0,0.3)' }}
                                />
                                <div className="relative z-10 p-6 text-white">
                                    <h3 className="text-3xl font-bold mb-2">{banner.title}</h3>
                                    {banner.subtitle && (
                                        <p className="text-xl mb-4">{banner.subtitle}</p>
                                    )}
                                    {banner.body_html && (
                                        <div
                                            className="prose prose-invert mb-4"
                                            dangerouslySetInnerHTML={{ __html: banner.body_html }}
                                        />
                                    )}
                                    {banner.cta_text && banner.cta_link && (
                                        <Button
                                            onClick={() => window.location.href = banner.cta_link}
                                            className="bg-white text-purple-600 hover:bg-gray-100 font-bold"
                                        >
                                            {banner.cta_text}
                                            <ArrowLeft className="w-4 h-4 mr-2" />
                                        </Button>
                                    )}
                                    {banner.countdown_end_ts && (
                                        <div className="mt-4 bg-red-500 text-white px-4 py-2 rounded-lg inline-block font-bold">
                                            ⏰ המבצע מסתיים ב: {new Date(banner.countdown_end_ts).toLocaleDateString('he-IL')}
                                        </div>
                                    )}
                                </div>

                                {/* קרוסלת מוצרים */}
                                {banner.product_ids && banner.product_ids.length > 0 && (
                                    <div className="bg-white/90 p-4">
                                        <h4 className="text-lg font-bold text-gray-900 mb-3">מוצרים נבחרים</h4>
                                        <StoreProductCarousel onStoreClick={onStoreClick} />
                                    </div>
                                )}
                            </div>
                        )}

                        {/* חיפוש ופילטרים */}
                        <div className="p-4 bg-gray-50 border-b">
                            <Input
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="חפש מוצרים..."
                                className="mb-3"
                            />
                            <div className="flex gap-2 flex-wrap">
                                <button
                                    onClick={() => setSelectedCategory('all')}
                                    className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                                        selectedCategory === 'all'
                                            ? 'bg-purple-600 text-white'
                                            : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-100'
                                    }`}
                                >
                                    הכל
                                </button>
                                {categories.map((category) => (
                                    <button
                                        key={category}
                                        onClick={() => setSelectedCategory(category)}
                                        className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                                            selectedCategory === category
                                                ? 'bg-purple-600 text-white'
                                                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-100'
                                        }`}
                                    >
                                        {category}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* רשימת מוצרים */}
                        <div className="p-4 space-y-4">
                            {filteredProducts.length === 0 ? (
                                <div className="text-center py-8 text-gray-500">
                                    לא נמצאו מוצרים
                                </div>
                            ) : (
                                filteredProducts.map((product) => (
                                    <div
                                        key={product.id}
                                        className="bg-white border rounded-lg p-4 hover:shadow-lg transition-shadow"
                                    >
                                        {product.image_url && (
                                            <img
                                                src={product.image_url}
                                                alt={product.name}
                                                className="w-full h-48 object-cover rounded-lg mb-3"
                                            />
                                        )}
                                        <h4 className="font-bold text-lg mb-2">{product.name}</h4>
                                        {product.description && (
                                            <p className="text-gray-600 text-sm mb-3">{product.description}</p>
                                        )}
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <div className="text-2xl font-bold text-purple-700">₪{product.price}</div>
                                                {product.original_price && product.original_price > product.price && (
                                                    <div className="text-sm text-gray-500 line-through">
                                                        ₪{product.original_price}
                                                    </div>
                                                )}
                                            </div>
                                            <Button
                                                onClick={onStoreClick}
                                                className="bg-green-600 hover:bg-green-700"
                                            >
                                                קנה עכשיו
                                            </Button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* כפתור חנות מלאה */}
                        <div className="p-4 border-t bg-gray-50">
                            <Button
                                onClick={onStoreClick}
                                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold py-3"
                            >
                                🛒 לכניסה לחנות המלאה
                            </Button>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}