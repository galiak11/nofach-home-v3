import React, { useRef, useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import { ShoppingCart, ChevronLeft, ChevronRight, Sparkles, Tag, BookOpen } from 'lucide-react';

export default function StoreHorizontalBanner({ onStoreClick }) {
    const productsScrollRef = useRef(null);
    const booksScrollRef = useRef(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(true);
    const [canScrollLeftBooks, setCanScrollLeftBooks] = useState(false);
    const [canScrollRightBooks, setCanScrollRightBooks] = useState(true);
    const [isHoveringBooks, setIsHoveringBooks] = useState(false);
    const [books, setBooks] = useState([]);

    const featuredProduct = {
        id: 'featured',
        name: 'קורס קבלת פנים למתחילים',
        price: 499,
        image: 'https://images.unsplash.com/photo-1607827448387-a67db1383b59?w=800&q=80',
        badge: { text: 'מומלץ', color: 'yellow' }
    };

    const products = [
        { id: 1, name: 'ספר התניא', price: 89, image: 'https://images.unsplash.com/photo-1589998059171-988d887df646?w=400&q=80', badge: { text: 'חדש', color: 'green' } },
        { id: 2, name: 'סלת עומר', price: 350, image: 'https://images.unsplash.com/photo-1569163139394-de4798aa62b6?w=400&q=80', badge: { text: 'נפוץ', color: 'blue' } },
        { id: 3, name: 'נרות שבת מעוצבים', price: 120, image: 'https://images.unsplash.com/photo-1583000872442-28d0e4de2958?w=400&q=80', badge: null },
        { id: 4, name: 'מזוזה מהודרת', price: 280, image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400&q=80', badge: null },
        { id: 5, name: 'תפילין מהודרים', price: 1200, image: 'https://images.unsplash.com/photo-1586985289688-ca3cf47d3e6e?w=400&q=80', badge: { text: 'איכות', color: 'purple' } },
        { id: 6, name: 'חליטות תה', price: 25, image: 'https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?w=400&q=80', badge: null }
    ];

    useEffect(() => {
        loadBooks();
    }, []);

    const loadBooks = async () => {
        try {
            const booksList = await base44.entities.Book.list('order_index');
            const activeBooks = booksList.filter(b => b.is_active);
            setBooks(activeBooks);
        } catch (error) {
            console.error('Error loading books:', error);
        }
    };

    const scroll = (direction) => {
        if (productsScrollRef.current) {
            const scrollAmount = 300;
            productsScrollRef.current.scrollBy({
                left: direction === 'left' ? -scrollAmount : scrollAmount,
                behavior: 'smooth'
            });
        }
    };

    const scrollBooks = (direction) => {
        if (booksScrollRef.current) {
            const scrollAmount = 300;
            booksScrollRef.current.scrollBy({
                left: direction === 'left' ? -scrollAmount : scrollAmount,
                behavior: 'smooth'
            });
        }
    };

    useEffect(() => {
        let interval;
        if (isHoveringBooks && booksScrollRef.current) {
            interval = setInterval(() => {
                if (booksScrollRef.current) {
                    const { scrollLeft, scrollWidth, clientWidth } = booksScrollRef.current;
                    if (scrollLeft + clientWidth >= scrollWidth - 10) {
                        booksScrollRef.current.scrollTo({ left: 0, behavior: 'smooth' });
                    } else {
                        booksScrollRef.current.scrollBy({ left: 250, behavior: 'smooth' });
                    }
                }
            }, 3000);
        }
        return () => clearInterval(interval);
    }, [isHoveringBooks]);

    const updateScrollButtons = () => {
        if (productsScrollRef.current) {
            const { scrollLeft, scrollWidth, clientWidth } = productsScrollRef.current;
            setCanScrollLeft(scrollLeft > 0);
            setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
        }
    };

    const updateScrollButtonsBooks = () => {
        if (booksScrollRef.current) {
            const { scrollLeft, scrollWidth, clientWidth } = booksScrollRef.current;
            setCanScrollLeftBooks(scrollLeft > 0);
            setCanScrollRightBooks(scrollLeft < scrollWidth - clientWidth - 10);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative mb-6"
        >
            <div className="bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 rounded-2xl shadow-2xl overflow-hidden border-4 border-white/20" style={{ maxHeight: '200px' }}>
                {/* כותרת */}
                <div className="bg-white/10 backdrop-blur-sm border-b-2 border-white/20 px-4 py-1.5">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-6 bg-white/20 backdrop-blur-md rounded-lg flex items-center justify-center shadow-lg">
                                <ShoppingCart className="w-3 h-3 text-white" />
                            </div>
                            <div>
                                <h3 className="text-sm font-bold text-white">חנות ביתית</h3>
                                <p className="text-[9px] text-white/80">מוצרים רוחניים ויודאיקה | ספרי קודש</p>
                            </div>
                        </div>
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={onStoreClick}
                            className="bg-white text-purple-600 font-bold py-1 px-2 rounded-lg shadow-xl hover:shadow-2xl transition-all text-[10px]"
                        >
                            לחנות
                        </motion.button>
                    </div>
                </div>

                {/* 🔥 Grid פנימי - שתי עמודות */}
                <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/20" style={{ height: 'calc(200px - 50px)' }}>

                    {/* 🛍️ עמודה 1: אזור החנות */}
                    <div className="relative px-2 py-2 h-full overflow-hidden">
                        {/* כפתורי גלילה */}
                        {canScrollLeft && (
                            <button
                                onClick={() => scroll('left')}
                                className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/90 hover:bg-white text-purple-600 rounded-full p-1 shadow-md transition-all hidden md:flex items-center justify-center"
                            >
                                <ChevronRight className="w-3 h-3" />
                            </button>
                        )}
                        {canScrollRight && (
                            <button
                                onClick={() => scroll('right')}
                                className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/90 hover:bg-white text-purple-600 rounded-full p-1 shadow-md transition-all hidden md:flex items-center justify-center"
                            >
                                <ChevronLeft className="w-3 h-3" />
                            </button>
                        )}

                        {/* קרוסלת מוצרים */}
                        <div
                            ref={productsScrollRef}
                            onScroll={updateScrollButtons}
                            className="flex gap-2 overflow-x-auto scrollbar-hide scroll-smooth h-full"
                            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                        >
                            {/* מוצר מומלץ */}
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="flex-shrink-0 w-24 sm:w-28 bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-all relative"
                            >
                                <Sparkles className="absolute top-1 left-1 w-2 h-2 text-yellow-500 z-10" />
                                <div className="absolute top-1 right-1 z-10">
                                    <span className="bg-yellow-500 text-white text-[8px] font-bold px-1 py-0.5 rounded-full shadow-md">
                                        ⭐
                                    </span>
                                </div>
                                <div className="h-16 sm:h-20 bg-gradient-to-br from-purple-100 to-pink-100 relative">
                                    <img
                                        src={featuredProduct.image}
                                        alt={featuredProduct.name}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <div className="p-1">
                                    <h4 className="text-[8px] sm:text-[9px] font-bold text-gray-900 line-clamp-1">{featuredProduct.name}</h4>
                                    <p className="text-[10px] sm:text-xs font-bold text-purple-600">₪{featuredProduct.price}</p>
                                </div>
                            </motion.div>

                            {/* מוצרים רגילים */}
                            {products.map((product, index) => (
                                <motion.div
                                    key={product.id}
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: index * 0.1 }}
                                    className="flex-shrink-0 w-20 sm:w-24 bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-all relative"
                                >
                                    {product.badge && (
                                        <div className="absolute top-1 right-1 z-10">
                                            <span className={`
                                                ${product.badge.color === 'green' ? 'bg-green-500' : ''}
                                                ${product.badge.color === 'blue' ? 'bg-blue-500' : ''}
                                                ${product.badge.color === 'purple' ? 'bg-purple-500' : ''}
                                                text-white text-[8px] font-bold px-1 py-0.5 rounded-full shadow-md
                                            `}>
                                                {product.badge.text}
                                            </span>
                                        </div>
                                    )}
                                    <div className="h-14 sm:h-16 bg-gradient-to-br from-gray-100 to-gray-200">
                                        <img
                                            src={product.image}
                                            alt={product.name}
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                    <div className="p-1">
                                        <h4 className="text-[8px] sm:text-[9px] font-bold text-gray-900 line-clamp-1">{product.name}</h4>
                                        <p className="text-[10px] sm:text-xs font-bold text-purple-600">₪{product.price}</p>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>

                    {/* 📚 עמודה 2: אזור הספרים */}
                    {books.length > 0 && (
                        <div className="relative px-2 py-2 h-full overflow-hidden"
                            onMouseEnter={() => setIsHoveringBooks(true)}
                            onMouseLeave={() => setIsHoveringBooks(false)}
                        >

                            {/* כפתורי גלילה */}
                            {canScrollLeftBooks && (
                                <button
                                    onClick={() => scrollBooks('left')}
                                    className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/90 hover:bg-white text-purple-600 rounded-full p-1 shadow-md transition-all hidden md:flex items-center justify-center"
                                >
                                    <ChevronRight className="w-3 h-3" />
                                </button>
                            )}
                            {canScrollRightBooks && (
                                <button
                                    onClick={() => scrollBooks('right')}
                                    className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/90 hover:bg-white text-purple-600 rounded-full p-1 shadow-md transition-all hidden md:flex items-center justify-center"
                                >
                                    <ChevronLeft className="w-3 h-3" />
                                </button>
                            )}

                            {/* קרוסלת ספרים */}
                            <div
                                ref={booksScrollRef}
                                onScroll={updateScrollButtonsBooks}
                                className="flex gap-2 overflow-x-auto scrollbar-hide scroll-smooth h-full"
                                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                            >
                                {books.map((book, index) => (
                                    <motion.div
                                        key={book.id}
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ delay: index * 0.1 }}
                                        className="flex-shrink-0 w-24 sm:w-28 bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-all flex flex-col"
                                    >
                                        {/* תמונת כריכה */}
                                        <div className="h-20 sm:h-24 bg-gradient-to-br from-gray-100 to-gray-200 relative overflow-hidden flex-shrink-0">
                                            {book.cover_image_url ? (
                                                <img
                                                    src={book.cover_image_url}
                                                    alt={book.title}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center">
                                                    <BookOpen className="w-6 h-6 text-gray-400" />
                                                </div>
                                            )}
                                        </div>

                                        {/* פרטי הספר */}
                                        <div className="p-1 flex-1 flex flex-col justify-between">
                                            <div>
                                                <h4 className="text-[8px] sm:text-[9px] font-bold text-gray-900 line-clamp-1">{book.title}</h4>
                                                <p className="text-[10px] sm:text-xs font-bold text-purple-600">₪{book.price}</p>
                                            </div>
                                            <button
                                                onClick={() => {
                                                    if (book.purchase_url) {
                                                        window.open(book.purchase_url, '_blank');
                                                    } else {
                                                        alert(`📖 ${book.title}\n\n${book.description || 'לרכישה פנה למרכז'}`);
                                                    }
                                                }}
                                                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold py-0.5 px-1 rounded transition-all text-[8px]"
                                            >
                                                רכישה
                                            </button>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
}