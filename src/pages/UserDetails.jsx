import React, { useState, useEffect, useCallback } from 'react';
import { RegisteredUser } from '@/api/entities';
import { Payment } from '@/api/entities';
import { createPageUrl } from '@/utils';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight, User, Phone, Mail, Home, Edit, PlusCircle, DollarSign } from 'lucide-react';
import UserForm from '../components/users/UserForm';
import PaymentForm from '../components/users/PaymentForm';
import PaymentsList from '../components/users/PaymentsList';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";

export default function UserDetailsPage() {
    const [user, setUser] = useState(null);
    const [payments, setPayments] = useState([]);
    const [isEditingUser, setIsEditingUser] = useState(false);
    const [isPaymentFormOpen, setIsPaymentFormOpen] = useState(false);
    const [userId, setUserId] = useState(null);

    const loadData = useCallback(async (id) => {
        if (!id) return;
        try {
            const userData = await RegisteredUser.get(id);
            setUser(userData);
            const paymentData = await Payment.filter({ user_id: id }, '-payment_date');
            setPayments(paymentData);
        } catch (error) {
            console.error("Failed to load user data:", error);
            setUser(null);
        }
    }, []);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const id = params.get('id');
        setUserId(id);
        loadData(id);
    }, [loadData]);

    const handleUserUpdated = () => {
        setIsEditingUser(false);
        loadData(userId);
    };
    
    const handlePaymentAdded = () => {
        setIsPaymentFormOpen(false);
        loadData(userId);
    };

    if (!user) {
        return (
            <div className="text-center py-20">
                <p>טוען פרטי משתמש...</p>
                <Link to={createPageUrl('RegisteredUsers')} className="text-blue-600 hover:underline mt-4 inline-block">
                    חזרה לרשימה
                </Link>
            </div>
        );
    }

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8" dir="rtl">
            <Link to={createPageUrl('RegisteredUsers')} className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 mb-6">
                <ArrowRight className="w-4 h-4" />
                חזרה לרשימת המשתמשים
            </Link>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* User Details Column */}
                <div className="md:col-span-1 space-y-6">
                    <Card>
                        <CardHeader className="flex flex-row justify-between items-center">
                            <CardTitle className="flex items-center gap-2">
                                <User className="w-5 h-5 text-blue-600" />
                                פרטי לקוח
                            </CardTitle>
                            <Button variant="ghost" size="icon" onClick={() => setIsEditingUser(true)}>
                                <Edit className="w-4 h-4" />
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <h2 className="text-2xl font-bold">{user.full_name}</h2>
                            <div className="space-y-2 text-gray-700">
                                <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-gray-400" /> {user.email}</p>
                                <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-gray-400" /> {user.phone}</p>
                                {user.address && <p className="flex items-center gap-2"><Home className="w-4 h-4 text-gray-400" /> {user.address}</p>}
                                {user.id_number && <p className="flex items-center gap-2"><strong>ת.ז:</strong> {user.id_number}</p>}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Payments Column */}
                <div className="md:col-span-2">
                    <Card>
                        <CardHeader className="flex flex-row justify-between items-center">
                            <CardTitle className="flex items-center gap-2">
                                <DollarSign className="w-5 h-5 text-green-600" />
                                היסטוריית תשלומים
                            </CardTitle>
                            <Dialog open={isPaymentFormOpen} onOpenChange={setIsPaymentFormOpen}>
                                <DialogTrigger asChild>
                                    <Button variant="outline" className="flex items-center gap-2">
                                        <PlusCircle className="w-4 h-4" />
                                        הוסף תשלום
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader><DialogTitle>הוספת תשלום חדש</DialogTitle></DialogHeader>
                                    <PaymentForm userId={user.id} onSubmitSuccess={handlePaymentAdded} />
                                </DialogContent>
                            </Dialog>
                        </CardHeader>
                        <CardContent>
                            <PaymentsList payments={payments} />
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Edit User Dialog */}
            <Dialog open={isEditingUser} onOpenChange={setIsEditingUser}>
                <DialogContent>
                    <DialogHeader><DialogTitle>עריכת פרטי משתמש</DialogTitle></DialogHeader>
                    <UserForm user={user} onSubmitSuccess={handleUserUpdated} />
                </DialogContent>
            </Dialog>
        </div>
    );
}