import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { BookOpen, Plus, Edit, Trash2, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

export default function BookManager({ setMessage, setErrorMessage }) {
    const [books, setBooks] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingBook, setEditingBook] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        cover_image_url: '',
        price: 0,
        purchase_url: '',
        description: '',
        is_active: true,
        order_index: 0
    });

    useEffect(() => {
        loadBooks();
    }, []);

    const loadBooks = async () => {
        try {
            setIsLoading(true);
            const booksList = await base44.entities.Book.list('order_index');
            setBooks(booksList);
        } catch (error) {
            console.error('Error loading books:', error);
            setErrorMessage('שגיאה בטעינת הספרים');
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSaving(true);

        try {
            if (editingBook) {
                await base44.entities.Book.update(editingBook.id, formData);
                setMessage('✅ הספר עודכן בהצלחה');
            } else {
                await base44.entities.Book.create(formData);
                setMessage('✅ הספר נוסף בהצלחה');
            }

            resetForm();
            loadBooks();
        } catch (error) {
            console.error('Error saving book:', error);
            setErrorMessage('❌ שגיאה בשמירת הספר');
        } finally {
            setIsSaving(false);
        }
    };

    const handleEdit = (book) => {
        setEditingBook(book);
        setFormData({
            title: book.title,
            cover_image_url: book.cover_image_url || '',
            price: book.price,
            purchase_url: book.purchase_url || '',
            description: book.description || '',
            is_active: book.is_active,
            order_index: book.order_index || 0
        });
        setShowForm(true);
    };

    const handleDelete = async (bookId) => {
        if (!confirm('האם אתה בטוח שברצונך למחוק ספר זה?')) return;

        try {
            await base44.entities.Book.delete(bookId);
            setMessage('✅ הספר נמחק בהצלחה');
            loadBooks();
        } catch (error) {
            console.error('Error deleting book:', error);
            setErrorMessage('❌ שגיאה במחיקת הספר');
        }
    };

    const resetForm = () => {
        setFormData({
            title: '',
            cover_image_url: '',
            price: 0,
            purchase_url: '',
            description: '',
            is_active: true,
            order_index: 0
        });
        setEditingBook(null);
        setShowForm(false);
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <BookOpen className="w-6 h-6 text-indigo-600" />
                    ניהול ספרי המרכז
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-6">
                    {/* כפתור הוספת ספר */}
                    <Button
                        onClick={() => {
                            resetForm();
                            setShowForm(true);
                        }}
                        className="bg-indigo-600 hover:bg-indigo-700"
                    >
                        <Plus className="w-4 h-4 mr-2" />
                        הוסף ספר חדש
                    </Button>

                    {/* טופס הוספה/עריכה */}
                    {showForm && (
                        <div className="bg-indigo-50 border-2 border-indigo-200 rounded-lg p-6">
                            <h3 className="font-bold text-lg mb-4">
                                {editingBook ? 'עריכת ספר' : 'הוספת ספר חדש'}
                            </h3>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <Label htmlFor="title">שם הספר *</Label>
                                    <Input
                                        id="title"
                                        value={formData.title}
                                        onChange={(e) => setFormData({...formData, title: e.target.value})}
                                        required
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="cover_image">קישור לתמונת כריכה</Label>
                                    <Input
                                        id="cover_image"
                                        type="url"
                                        value={formData.cover_image_url}
                                        onChange={(e) => setFormData({...formData, cover_image_url: e.target.value})}
                                        placeholder="https://..."
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="price">מחיר (₪) *</Label>
                                    <Input
                                        id="price"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={formData.price}
                                        onChange={(e) => setFormData({...formData, price: parseFloat(e.target.value) || 0})}
                                        required
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="purchase_url">קישור לרכישה</Label>
                                    <Input
                                        id="purchase_url"
                                        type="url"
                                        value={formData.purchase_url}
                                        onChange={(e) => setFormData({...formData, purchase_url: e.target.value})}
                                        placeholder="https://..."
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="description">תיאור</Label>
                                    <Textarea
                                        id="description"
                                        value={formData.description}
                                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                                        rows={3}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="order_index">סדר הצגה</Label>
                                    <Input
                                        id="order_index"
                                        type="number"
                                        value={formData.order_index}
                                        onChange={(e) => setFormData({...formData, order_index: parseInt(e.target.value) || 0})}
                                    />
                                </div>

                                <div className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        id="is_active"
                                        checked={formData.is_active}
                                        onChange={(e) => setFormData({...formData, is_active: e.target.checked})}
                                        className="w-5 h-5"
                                    />
                                    <Label htmlFor="is_active">פעיל להצגה</Label>
                                </div>

                                <div className="flex gap-3">
                                    <Button type="button" onClick={resetForm} variant="outline" className="flex-1">
                                        ביטול
                                    </Button>
                                    <Button type="submit" disabled={isSaving} className="flex-1 bg-indigo-600">
                                        {isSaving ? (
                                            <>
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                שומר...
                                            </>
                                        ) : (
                                            <>
                                                <CheckCircle className="w-4 h-4 mr-2" />
                                                {editingBook ? 'עדכן' : 'הוסף'}
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </form>
                        </div>
                    )}

                    {/* רשימת ספרים */}
                    {isLoading ? (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                        </div>
                    ) : books.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                            <BookOpen className="w-16 h-16 mx-auto mb-4 opacity-20" />
                            <p>אין ספרים במערכת</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {books.map((book) => (
                                <div key={book.id} className="bg-white border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
                                    {book.cover_image_url && (
                                        <div className="aspect-[3/4] bg-gray-100 rounded-lg mb-3 overflow-hidden">
                                            <img
                                                src={book.cover_image_url}
                                                alt={book.title}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                    )}
                                    <h4 className="font-bold text-gray-900 mb-2">{book.title}</h4>
                                    <p className="text-lg font-bold text-indigo-600 mb-2">₪{book.price}</p>
                                    <div className="flex items-center gap-2 mb-3">
                                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                            book.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                                        }`}>
                                            {book.is_active ? '✅ פעיל' : '⏸️ לא פעיל'}
                                        </span>
                                        <span className="text-xs text-gray-500">סדר: {book.order_index}</span>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button
                                            onClick={() => handleEdit(book)}
                                            variant="outline"
                                            size="sm"
                                            className="flex-1"
                                        >
                                            <Edit className="w-4 h-4 mr-1" />
                                            ערוך
                                        </Button>
                                        <Button
                                            onClick={() => handleDelete(book.id)}
                                            variant="outline"
                                            size="sm"
                                            className="text-red-600 hover:bg-red-50"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}