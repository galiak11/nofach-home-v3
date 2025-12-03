import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, User, Phone, Mail, Building, Calendar, Eye, EyeOff, Edit, MessageSquare } from 'lucide-react';
import { Client } from '@/api/entities';
import { format } from 'date-fns';

export default function ClientSearch({ onEditClient }) {
    const [searchQuery, setSearchQuery] = useState('');
    const [searchField, setSearchField] = useState('all');
    const [clients, setClients] = useState([]);
    const [filteredClients, setFilteredClients] = useState([]);
    const [showPasswords, setShowPasswords] = useState({});
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        loadClients();
    }, []);

    useEffect(() => {
        filterClients();
    }, [searchQuery, searchField, clients]);

    const loadClients = async () => {
        setLoading(true);
        try {
            const clientsList = await Client.list('-created_date');
            setClients(clientsList);
        } catch (error) {
            console.error('Error loading clients:', error);
        }
        setLoading(false);
    };

    const filterClients = () => {
        if (!searchQuery.trim()) {
            setFilteredClients(clients);
            return;
        }

        const query = searchQuery.toLowerCase().trim();
        const filtered = clients.filter(client => {
            switch (searchField) {
                case 'full_name':
                    return client.full_name?.toLowerCase().includes(query);
                case 'username':
                    return client.username?.toLowerCase().includes(query);
                case 'email':
                    return client.email?.toLowerCase().includes(query);
                case 'phone':
                    return client.phone?.includes(query);
                case 'company':
                    return client.company?.toLowerCase().includes(query);
                case 'status':
                    return client.status?.toLowerCase().includes(query);
                case 'all':
                default:
                    return (
                        client.full_name?.toLowerCase().includes(query) ||
                        client.username?.toLowerCase().includes(query) ||
                        client.email?.toLowerCase().includes(query) ||
                        client.phone?.includes(query) ||
                        client.company?.toLowerCase().includes(query) ||
                        client.status?.toLowerCase().includes(query)
                    );
            }
        });

        setFilteredClients(filtered);
    };

    const togglePasswordVisibility = (clientId) => {
        setShowPasswords(prev => ({
            ...prev,
            [clientId]: !prev[clientId]
        }));
    };

    const getStatusBadge = (status, client) => {
        let subscriptionBadge = null;
        if (client.subscription_type === 'subscriber') {
            const endDate = client.subscription_end_date ? new Date(client.subscription_end_date) : null;
            const now = new Date();
            now.setHours(0, 0, 0, 0);
            const isExpired = endDate && endDate < now;
            if (isExpired) {
                subscriptionBadge = <Badge key="sub-expired" className="bg-red-100 text-red-800 border-red-200">מנוי לא פעיל</Badge>;
            } else {
                subscriptionBadge = <Badge key="sub-active" className="bg-green-100 text-green-800 border-green-200">מנוי פעיל</Badge>;
            }
        } else if (client.subscription_type === 'lifetime') {
            subscriptionBadge = <Badge key="sub-lifetime" className="bg-blue-100 text-blue-800 border-blue-200">גישה לכל החיים</Badge>;
        }

        let statusBadge;
        switch (status) {
            case 'active':
                statusBadge = <Badge key="status-active" variant="default">פעיל</Badge>;
                break;
            case 'inactive':
                statusBadge = <Badge key="status-inactive" variant="secondary">לא פעיל</Badge>;
                break;
            case 'pending':
                statusBadge = <Badge key="status-pending" className="bg-amber-100 text-amber-800 border-amber-200">ממתין לאישור</Badge>;
                break;
            default:
                statusBadge = <Badge key="status-default" variant="outline">{status}</Badge>;
        }

        return <div className="flex gap-2 items-center flex-wrap">{statusBadge}{subscriptionBadge}</div>;
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Search className="w-5 h-5 text-blue-600" />
                        חיפוש לקוחות
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row gap-4 mb-6">
                        <div className="flex-1">
                            <Input
                                placeholder="הזן מילת חיפוש..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="h-12"
                            />
                        </div>
                        <Select value={searchField} onValueChange={setSearchField}>
                            <SelectTrigger className="w-full sm:w-48">
                                <SelectValue placeholder="בחר שדה חיפוש" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">כל השדות</SelectItem>
                                <SelectItem value="full_name">שם מלא</SelectItem>
                                <SelectItem value="username">שם משתמש</SelectItem>
                                <SelectItem value="email">מייל</SelectItem>
                                <SelectItem value="phone">טלפון</SelectItem>
                                <SelectItem value="company">חברה</SelectItem>
                                <SelectItem value="status">סטטוס</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="text-sm text-gray-600 mb-4">
                        נמצאו {filteredClients.length} תוצאות מתוך {clients.length} לקוחות
                    </div>

                    {loading ? (
                        <div className="text-center py-8">
                            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                            <p className="text-gray-600">טוען נתונים...</p>
                        </div>
                    ) : (
                        <div className="space-y-4 max-h-96 overflow-y-auto">
                            {filteredClients.map((client) => (
                                <Card key={client.id} className="border-gray-200 hover:shadow-md transition-shadow">
                                    <CardContent className="p-4">
                                        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                                            <div className="space-y-2 flex-grow">
                                                <div className="flex items-center gap-3 flex-wrap">
                                                    <h4 className="font-semibold text-lg">{client.full_name}</h4>
                                                    {getStatusBadge(client.status, client)}
                                                </div>
                                                
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-sm text-gray-600">
                                                    <div className="flex items-center gap-2">
                                                        <User className="w-4 h-4 text-gray-400" />
                                                        <span>{client.username}</span>
                                                    </div>
                                                    
                                                    <div className="flex items-center gap-2">
                                                        <span>סיסמה:</span>
                                                        {showPasswords[client.id] ? (
                                                            <span className="font-mono">{client.password}</span>
                                                        ) : (
                                                            <span>••••••••</span>
                                                        )}
                                                        <button
                                                            onClick={() => togglePasswordVisibility(client.id)}
                                                            className="text-gray-400 hover:text-gray-600"
                                                        >
                                                            {showPasswords[client.id] ? 
                                                                <EyeOff className="w-4 h-4" /> : 
                                                                <Eye className="w-4 h-4" />
                                                            }
                                                        </button>
                                                    </div>

                                                    {client.email && (
                                                        <div className="flex items-center gap-2">
                                                            <Mail className="w-4 h-4 text-gray-400" />
                                                            <span>{client.email}</span>
                                                        </div>
                                                    )}

                                                    {client.phone && (
                                                        <div className="flex items-center gap-2">
                                                            <Phone className="w-4 h-4 text-gray-400" />
                                                            <span>{client.phone}</span>
                                                        </div>
                                                    )}

                                                    {client.company && (
                                                        <div className="flex items-center gap-2">
                                                            <Building className="w-4 h-4 text-gray-400" />
                                                            <span>{client.company}</span>
                                                        </div>
                                                    )}

                                                    {client.created_date && (
                                                        <div className="flex items-center gap-2">
                                                            <Calendar className="w-4 h-4 text-gray-400" />
                                                            <span>נרשם: {format(new Date(client.created_date), 'dd/MM/yyyy')}</span>
                                                        </div>
                                                    )}
                                                </div>

                                                {Array.isArray(client.allowed_apps) && client.allowed_apps.length > 0 && (
                                                    <div className="text-sm">
                                                        <span className="text-gray-500">אפליקציות פתוחות: </span>
                                                        <span className="font-medium">{client.allowed_apps.join(', ')}</span>
                                                    </div>
                                                )}

                                                {client.admin_notes && (
                                                    <div className="mt-2 text-sm p-2 bg-gray-50 rounded-md border border-gray-200 flex items-start gap-2">
                                                        <MessageSquare className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0"/>
                                                        <p className="text-gray-700">{client.admin_notes}</p>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex gap-2 self-start lg:self-center">
                                                <Button
                                                    onClick={() => onEditClient(client)}
                                                    variant="outline"
                                                    size="sm"
                                                >
                                                    <Edit className="w-4 h-4 mr-1" />
                                                    ערוך
                                                </Button>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}

                            {filteredClients.length === 0 && !loading && (
                                <div className="text-center py-8 text-gray-500">
                                    {searchQuery ? 'לא נמצאו תוצאות עבור החיפוש' : 'אין לקוחות במערכת'}
                                </div>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}