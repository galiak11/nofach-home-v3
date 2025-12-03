import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
    MapPin, Plus, Edit2, Trash2, CheckCircle, AlertTriangle,
    Phone, Mail, User, Clock, Loader2, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function BranchManager({ setMessage, setErrorMessage, clearMessages }) {
    const [branches, setBranches] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingBranch, setEditingBranch] = useState(null);
    const [formData, setFormData] = useState({
        branch_name: '',
        city: '',
        address: '',
        phone: '',
        email: '',
        manager_name: '',
        manager_phone: '',
        status: 'active',
        opening_hours: '',
        description: '',
        active_courses: [],
        image_url: '',
        order_index: 0,
        notes: ''
    });

    useEffect(() => {
        loadBranches();
    }, []);

    const loadBranches = async () => {
        try {
            setIsLoading(true);
            const branchesList = await base44.entities.Branch.list('order_index');
            setBranches(branchesList);
        } catch (error) {
            console.error('Error loading branches:', error);
            setErrorMessage('שגיאה בטעינת הסניפים');
        } finally {
            setIsLoading(false);
        }
    };

    const handleAdd = () => {
        setEditingBranch(null);
        setFormData({
            branch_name: '',
            city: '',
            address: '',
            phone: '',
            email: '',
            manager_name: '',
            manager_phone: '',
            status: 'active',
            opening_hours: '',
            description: '',
            active_courses: [],
            image_url: '',
            order_index: branches.length,
            notes: ''
        });
        clearMessages();
        setShowForm(true);
    };

    const handleEdit = (branch) => {
        setEditingBranch(branch);
        setFormData({
            branch_name: branch.branch_name || '',
            city: branch.city || '',
            address: branch.address || '',
            phone: branch.phone || '',
            email: branch.email || '',
            manager_name: branch.manager_name || '',
            manager_phone: branch.manager_phone || '',
            status: branch.status || 'active',
            opening_hours: branch.opening_hours || '',
            description: branch.description || '',
            active_courses: branch.active_courses || [],
            image_url: branch.image_url || '',
            order_index: branch.order_index || 0,
            notes: branch.notes || ''
        });
        clearMessages();
        setShowForm(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            clearMessages();
            setIsLoading(true);

            if (editingBranch) {
                await base44.entities.Branch.update(editingBranch.id, formData);
                setMessage(`✅ הסניף "${formData.branch_name}" עודכן בהצלחה!`);
            } else {
                await base44.entities.Branch.create(formData);
                setMessage(`✅ הסניף "${formData.branch_name}" נוצר בהצלחה!`);
            }

            setShowForm(false);
            setEditingBranch(null);
            await loadBranches();
        } catch (error) {
            console.error('Error saving branch:', error);
            setErrorMessage(`שגיאה בשמירת הסניף: ${error.message || 'נסה שוב'}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (branchId, branchName) => {
        if (!window.confirm(`❌ האם אתה בטוח שברצונך למחוק את הסניף "${branchName}"?\n\nפעולה זו בלתי הפיכה!`)) {
            return;
        }

        try {
            setIsLoading(true);
            await base44.entities.Branch.delete(branchId);
            setMessage(`✅ הסניף "${branchName}" נמחק בהצלחה`);
            await loadBranches();
        } catch (error) {
            console.error('Error deleting branch:', error);
            setErrorMessage('שגיאה במחיקת הסניף');
        } finally {
            setIsLoading(false);
        }
    };

    const statusMeta = {
        active: { label: 'פעיל', className: 'bg-green-100 text-green-800' },
        inactive: { label: 'לא פעיל', className: 'bg-gray-100 text-gray-800' },
        coming_soon: { label: 'בקרוב', className: 'bg-blue-100 text-blue-800' }
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <MapPin className="w-6 h-6 text-purple-600" />
                            ניהול סניפים ({branches.length})
                        </CardTitle>
                        <Button onClick={handleAdd} className="bg-purple-600 hover:bg-purple-700">
                            <Plus className="w-4 h-4 ml-2" />
                            הוסף סניף חדש
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {isLoading && branches.length === 0 ? (
                        <div className="text-center py-8">
                            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-purple-600" />
                            <p className="text-gray-600">טוען סניפים...</p>
                        </div>
                    ) : branches.length === 0 ? (
                        <Alert>
                            <AlertTriangle className="w-4 h-4" />
                            <AlertDescription>אין סניפים במערכת. הוסף סניף ראשון כדי להתחיל.</AlertDescription>
                        </Alert>
                    ) : (
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">סניף</th>
                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">עיר</th>
                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">כתובת</th>
                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">טלפון</th>
                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">מנהל</th>
                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">סטטוס</th>
                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">פעולות</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {branches.map((branch) => (
                                            <motion.tr
                                                key={branch.id}
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                className="hover:bg-gray-50"
                                            >
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center gap-2">
                                                        <MapPin className="w-4 h-4 text-purple-600" />
                                                        <span className="font-medium text-gray-900">{branch.branch_name}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                                                    {branch.city}
                                                </td>
                                                <td className="px-6 py-4 text-sm text-gray-600">
                                                    {branch.address || '-'}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                                    {branch.phone || '-'}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                                                    {branch.manager_name || '-'}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <Badge className={statusMeta[branch.status]?.className}>
                                                        {statusMeta[branch.status]?.label}
                                                    </Badge>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                                    <Button
                                                        onClick={() => handleEdit(branch)}
                                                        variant="ghost"
                                                        size="icon"
                                                        className="text-blue-600 hover:text-blue-800"
                                                    >
                                                        <Edit2 className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        onClick={() => handleDelete(branch.id, branch.branch_name)}
                                                        variant="ghost"
                                                        size="icon"
                                                        className="text-red-600 hover:text-red-800"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </td>
                                            </motion.tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            <AnimatePresence>
                {showForm && (
                    <div
                        className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[200]"
                        onClick={() => setShowForm(false)}
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
                        >
                            <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between z-10">
                                <h3 className="text-xl font-bold">
                                    {editingBranch ? `✏️ עריכת סניף - ${editingBranch.branch_name}` : '✨ סניף חדש'}
                                </h3>
                                <Button onClick={() => setShowForm(false)} variant="ghost" size="icon">
                                    <X className="w-5 h-5" />
                                </Button>
                            </div>

                            <form onSubmit={handleSubmit} className="p-6 space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="branch_name">שם הסניף *</Label>
                                        <Input
                                            id="branch_name"
                                            value={formData.branch_name}
                                            onChange={(e) => setFormData({...formData, branch_name: e.target.value})}
                                            placeholder="סניף אילת"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="city">עיר *</Label>
                                        <Input
                                            id="city"
                                            value={formData.city}
                                            onChange={(e) => setFormData({...formData, city: e.target.value})}
                                            placeholder="אילת"
                                            required
                                        />
                                    </div>
                                    <div className="md:col-span-2">
                                        <Label htmlFor="address">כתובת מלאה</Label>
                                        <Input
                                            id="address"
                                            value={formData.address}
                                            onChange={(e) => setFormData({...formData, address: e.target.value})}
                                            placeholder="רחוב 1, אילת"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="phone">טלפון סניף</Label>
                                        <Input
                                            id="phone"
                                            type="tel"
                                            value={formData.phone}
                                            onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                            placeholder="08-1234567"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="email">מייל סניף</Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            value={formData.email}
                                            onChange={(e) => setFormData({...formData, email: e.target.value})}
                                            placeholder="eilat@example.com"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="manager_name">שם מנהל הסניף</Label>
                                        <Input
                                            id="manager_name"
                                            value={formData.manager_name}
                                            onChange={(e) => setFormData({...formData, manager_name: e.target.value})}
                                            placeholder="שם המנהל"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="manager_phone">טלפון מנהל</Label>
                                        <Input
                                            id="manager_phone"
                                            type="tel"
                                            value={formData.manager_phone}
                                            onChange={(e) => setFormData({...formData, manager_phone: e.target.value})}
                                            placeholder="050-1234567"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="status">סטטוס *</Label>
                                        <select
                                            id="status"
                                            value={formData.status}
                                            onChange={(e) => setFormData({...formData, status: e.target.value})}
                                            className="w-full rounded-md border border-gray-300 px-3 py-2"
                                            required
                                        >
                                            <option value="active">פעיל</option>
                                            <option value="inactive">לא פעיל</option>
                                            <option value="coming_soon">בקרוב</option>
                                        </select>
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
                                    <div className="md:col-span-2">
                                        <Label htmlFor="opening_hours">שעות פעילות</Label>
                                        <Input
                                            id="opening_hours"
                                            value={formData.opening_hours}
                                            onChange={(e) => setFormData({...formData, opening_hours: e.target.value})}
                                            placeholder="א'-ה' 9:00-17:00, ו' 9:00-13:00"
                                        />
                                    </div>
                                    <div className="md:col-span-2">
                                        <Label htmlFor="image_url">קישור לתמונת סניף</Label>
                                        <Input
                                            id="image_url"
                                            value={formData.image_url}
                                            onChange={(e) => setFormData({...formData, image_url: e.target.value})}
                                            placeholder="https://..."
                                        />
                                    </div>
                                    <div className="md:col-span-2">
                                        <Label htmlFor="description">תיאור הסניף</Label>
                                        <Textarea
                                            id="description"
                                            value={formData.description}
                                            onChange={(e) => setFormData({...formData, description: e.target.value})}
                                            rows={3}
                                            placeholder="תיאור קצר על הסניף..."
                                        />
                                    </div>
                                    <div className="md:col-span-2">
                                        <Label htmlFor="notes">הערות מנהל (פנימי)</Label>
                                        <Textarea
                                            id="notes"
                                            value={formData.notes}
                                            onChange={(e) => setFormData({...formData, notes: e.target.value})}
                                            rows={2}
                                            placeholder="הערות פנימיות..."
                                        />
                                    </div>
                                </div>

                                <div className="flex gap-3 justify-end pt-4 border-t">
                                    <Button
                                        type="button"
                                        onClick={() => setShowForm(false)}
                                        variant="outline"
                                        disabled={isLoading}
                                    >
                                        ביטול
                                    </Button>
                                    <Button
                                        type="submit"
                                        disabled={isLoading}
                                        className="bg-green-600 hover:bg-green-700"
                                    >
                                        {isLoading ? 'שומר...' : editingBranch ? 'עדכן סניף' : 'צור סניף'}
                                    </Button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}