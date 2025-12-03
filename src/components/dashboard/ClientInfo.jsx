
import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Building, Phone, LogOut, Calendar, Star, AlertTriangle, Shield, Crown, Clock, Edit, Save, X } from 'lucide-react';
import { format } from 'date-fns';
import { Client } from '@/api/entities';

export default function ClientInfo({ client, onLogout, isAdmin }) {
    const [allowedAppsCount, setAllowedAppsCount] = useState(0);
    const [isEditing, setIsEditing] = useState(false);
    const [editData, setEditData] = useState({
        full_name: '',
        username: '',
        password: '',
        confirmPassword: '', // Added for password confirmation
        phone: '',
        company: ''
    });
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (client?.allowed_apps && Array.isArray(client.allowed_apps)) {
            setAllowedAppsCount(client.allowed_apps.length);
        } else {
            setAllowedAppsCount(0);
        }

        if (client) {
            setEditData({
                full_name: client.full_name || '',
                username: client.username || '',
                password: '', // Password should not be pre-filled for security
                confirmPassword: '', // Confirmation password should not be pre-filled
                phone: client.phone || '',
                company: client.company || ''
            });
        }
    }, [client?.allowed_apps, client]);

    const handleEditToggle = () => {
        if (isEditing) {
            // Cancel editing - reset data and clear password fields
            setEditData({
                full_name: client.full_name || '',
                username: client.username || '',
                password: '',
                confirmPassword: '',
                phone: client.phone || '',
                company: client.company || ''
            });
        }
        setIsEditing(!isEditing);
    };

    const handleSave = async () => {
        if (!client || !editData.full_name.trim() || !editData.username.trim()) {
            alert('שם מלא ושם משתמש הם שדות חובה');
            return;
        }

        // Password validation
        if (editData.password) {
            if (editData.password.length < 6) {
                alert('הסיסמה החדשה חייבת להכיל לפחות 6 תווים.');
                return;
            }
            if (editData.password !== editData.confirmPassword) {
                alert('הסיסמאות אינן תואמות.');
                return;
            }
        }

        setIsSaving(true);
        try {
            const updatePayload = {
                full_name: editData.full_name,
                username: editData.username,
                phone: editData.phone,
                company: editData.company
            };

            // Only include password in payload if it's provided
            if (editData.password) {
                updatePayload.password = editData.password;
            }

            await Client.update(client.id, updatePayload);
            
            // Update localStorage with new data, but WITHOUT password
            const updatedClientForStorage = { ...client, ...updatePayload };
            delete updatedClientForStorage.password; // Ensure password is not saved in localStorage
            localStorage.setItem('currentUser', JSON.stringify(updatedClientForStorage));
            
            alert('הפרטים עודכנו בהצלחה');
            setIsEditing(false);
            window.location.reload(); // Refresh to show updated data
        } catch (error) {
            console.error('Error updating client:', error);
            alert('שגיאה בעדכון הפרטים');
        }
        setIsSaving(false);
    };

    const renderSubscriptionStatus = () => {
        if (isAdmin || !client) return null;

        // First check if user has specific app permissions
        if (allowedAppsCount > 0) {
            return (
                <div className="p-3 bg-blue-50 text-blue-800 rounded-lg border border-blue-200 flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    <div>
                        <p className="font-bold">גישה מיוחדת</p>
                        <p className="text-sm">{allowedAppsCount} אפליקציות פתוחות עבורך</p>
                    </div>
                </div>
            );
        }

        // Then check subscription type
        switch (client.subscription_type) {
            case 'subscriber':
                const endDate = client.subscription_end_date ? new Date(client.subscription_end_date) : null;
                const isExpired = endDate && new Date(endDate).setHours(23, 59, 59, 999) < new Date();

                if (isExpired) {
                    return (
                        <div className="p-3 bg-red-50 text-red-700 rounded-lg border border-red-200 flex items-center gap-2">
                           <AlertTriangle className="w-5 h-5" />
                           <div>
                               <p className="font-bold">המנוי שלך פג</p>
                               <p className="text-sm">פג ב-{format(endDate, 'dd/MM/yyyy')}</p>
                           </div>
                        </div>
                    );
                }
                return (
                     <div className="p-3 bg-green-50 text-green-800 rounded-lg border border-green-200 flex items-center gap-2">
                        <Clock className="w-5 h-5" />
                        <div>
                           <p className="font-bold">מנוי פעיל</p>
                           {endDate && <p className="text-sm">בתוקף עד: {format(endDate, 'dd/MM/yyyy')}</p>}
                        </div>
                    </div>
                );
            case 'lifetime':
                 return (
                     <div className="p-3 bg-purple-50 text-purple-800 rounded-lg border border-purple-200 flex items-center gap-2">
                        <Crown className="w-5 h-5" />
                        <div>
                           <p className="font-bold">גישה לכל החיים</p>
                           <p className="text-sm">כל האפליקציות פתוחות עבורך</p>
                        </div>
                    </div>
                );
            case 'purchased_courses':
                 return (
                     <div className="p-3 bg-indigo-50 text-indigo-800 rounded-lg border border-indigo-200 flex items-center gap-2">
                        <Star className="w-5 h-5" />
                        <div>
                           <p className="font-bold">קורסים שנרכשו</p>
                           <p className="text-sm">גישה לקורסים שרכשת</p>
                        </div>
                    </div>
                );
            default:
                return (
                     <div className="p-3 bg-amber-50 text-amber-800 rounded-lg border border-amber-200 flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5" />
                        <div>
                           <p className="font-bold">אינך מנוי</p>
                           <p className="text-sm">הגישה לאפליקציות מוגבלת</p>
                        </div>
                    </div>
                );
        }
    };

    return (
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-md">
            <CardHeader className="pb-4">
                <CardTitle className="flex items-center justify-between text-lg">
                    <div className="flex items-center gap-2">
                        <User className="w-5 h-5 text-blue-600" />
                        {isAdmin ? 'מנהל מערכת' : 'פרטי לקוח'}
                    </div>
                    {!isAdmin && (
                        <Button
                            onClick={handleEditToggle} // Corrected onClick
                            variant="ghost"
                            size="sm"
                            className="text-blue-600 hover:text-blue-700"
                        >
                            {isEditing ? <X className="w-4 h-4" /> : <Edit className="w-4 h-4" />}
                        </Button>
                    )}
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {renderSubscriptionStatus()}
                {!isAdmin && (
                    <>
                        {isEditing ? (
                            <div className="space-y-3">
                                <div>
                                    <Label htmlFor="edit-full-name" className="text-sm font-medium">שם מלא</Label>
                                    <Input
                                        id="edit-full-name"
                                        value={editData.full_name}
                                        onChange={(e) => setEditData({...editData, full_name: e.target.value})}
                                        className="mt-1"
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="edit-username" className="text-sm font-medium">שם משתמש</Label>
                                    <Input
                                        id="edit-username"
                                        value={editData.username}
                                        onChange={(e) => setEditData({...editData, username: e.target.value})}
                                        placeholder="באנגלית בלבד"
                                        className="mt-1"
                                        disabled // Username should generally not be editable by the user
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="edit-password" className="text-sm font-medium">סיסמה חדשה (השאר ריק כדי לא לשנות)</Label>
                                    <Input
                                        id="edit-password"
                                        type="password"
                                        value={editData.password}
                                        onChange={(e) => setEditData({...editData, password: e.target.value})}
                                        className="mt-1"
                                        placeholder="לפחות 6 תווים"
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="edit-confirm-password" className="text-sm font-medium">אימות סיסמה חדשה</Label>
                                    <Input
                                        id="edit-confirm-password"
                                        type="password"
                                        value={editData.confirmPassword}
                                        onChange={(e) => setEditData({...editData, confirmPassword: e.target.value})}
                                        className="mt-1"
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="edit-phone" className="text-sm font-medium">טלפון</Label>
                                    <Input
                                        id="edit-phone"
                                        value={editData.phone}
                                        onChange={(e) => setEditData({...editData, phone: e.target.value})}
                                        className="mt-1"
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="edit-company" className="text-sm font-medium">חברה</Label>
                                    <Input
                                        id="edit-company"
                                        value={editData.company}
                                        onChange={(e) => setEditData({...editData, company: e.target.value})}
                                        className="mt-1"
                                    />
                                </div>
                                <Button
                                    onClick={handleSave}
                                    disabled={isSaving}
                                    className="w-full bg-green-600 hover:bg-green-700"
                                >
                                    <Save className="w-4 h-4 mr-2" />
                                    {isSaving ? 'שומר...' : 'שמור שינויים'}
                                </Button>
                            </div>
                        ) : (
                            <>
                                <div className="flex items-center gap-3">
                                    <User className="w-4 h-4 text-gray-400" />
                                    <div>
                                        <p className="text-sm text-gray-500">שם מלא</p>
                                        <p className="font-medium">{client.full_name}</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3">
                                    <User className="w-4 h-4 text-gray-400" />
                                    <div>
                                        <p className="text-sm text-gray-500">שם משתמש</p>
                                        <p className="font-medium">{client.username}</p>
                                    </div>
                                </div>

                                {client.company && (
                                    <div className="flex items-center gap-3">
                                        <Building className="w-4 h-4 text-gray-400" />
                                        <div>
                                            <p className="text-sm text-gray-500">חברה</p>
                                            <p className="font-medium">{client.company}</p>
                                        </div>
                                    </div>
                                )}

                                {client.phone && (
                                    <div className="flex items-center gap-3">
                                        <Phone className="w-4 h-4 text-gray-400" />
                                        <div>
                                            <p className="text-sm text-gray-500">טלפון</p>
                                            <p className="font-medium">{client.phone}</p>
                                        </div>
                                    </div>
                                )}

                                {client.last_login && (
                                    <div className="flex items-center gap-3">
                                        <Calendar className="w-4 h-4 text-gray-400" />
                                        <div>
                                            <p className="text-sm text-gray-500">התחברות אחרונה</p>
                                            <p className="font-medium">
                                                {format(new Date(client.last_login), 'dd/MM/yyyy HH:mm')}
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </>
                )}

                <div className="pt-4 border-t">
                    <Button
                        onClick={onLogout}
                        variant="outline"
                        className="w-full hover:bg-red-50 hover:border-red-200 hover:text-red-700 transition-colors"
                    >
                        <LogOut className="w-4 h-4 mr-2" />
                        התנתק
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
