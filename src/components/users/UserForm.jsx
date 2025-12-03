import React, { useState, useEffect } from 'react';
import { RegisteredUser } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function UserForm({ user, onSubmitSuccess }) {
    const [formData, setFormData] = useState({
        full_name: '',
        id_number: '',
        address: '',
        phone: '',
        email: ''
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (user) {
            setFormData({
                full_name: user.full_name || '',
                id_number: user.id_number || '',
                address: user.address || '',
                phone: user.phone || '',
                email: user.email || ''
            });
        }
    }, [user]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        try {
            if (user) {
                await RegisteredUser.update(user.id, formData);
            } else {
                await RegisteredUser.create(formData);
            }
            onSubmitSuccess();
        } catch (err) {
            setError(err.message || 'אירעה שגיאה');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="full_name">שם מלא</Label>
                <Input id="full_name" value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="email">אימייל</Label>
                <Input id="email" type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="phone">טלפון</Label>
                <Input id="phone" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="id_number">ת.ז.</Label>
                <Input id="id_number" value={formData.id_number} onChange={e => setFormData({...formData, id_number: e.target.value})} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="address">כתובת</Label>
                <Input id="address" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? 'שומר...' : (user ? 'עדכן פרטים' : 'צור משתמש')}
            </Button>
        </form>
    );
}