import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { base44 } from '@/api/base44Client';
import { 
    Trash2, Eye, EyeOff, Download, Filter, 
    Calendar, User, Mail, Phone, Heart, DollarSign
} from 'lucide-react';
import { motion } from 'framer-motion';

const intentLabels = {
    needy_gmach: 'גמ"ח לנזקקים',
    yeshiva_scholarships: 'מלגות לתלמידי חכמים',
    education_support: 'חינוך ותמיכה',
    refuah: 'רפואה ובריאות',
    shalom_bayit: 'שלום בית',
    fertility_children: 'פריון וילדים',
    zivug: 'מציאת זוגיות',
    success_parnassa: 'פרנסה והצלחה',
    iluy_neshama: 'לעילוי נשמה',
    hafatzat_ora: 'הפצת שיעורי נופך',
    tech_infra: 'תחזוקת מערכת'
};

export default function DonationRequestsManager({ setMessage, setErrorMessage }) {
    const [requests, setRequests] = useState([]);
    const [filteredRequests, setFilteredRequests] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filterType, setFilterType] = useState('all'); // all, maaser, pidyon
    const [expandedRequests, setExpandedRequests] = useState(new Set());

    useEffect(() => {
        loadRequests();
    }, []);

    useEffect(() => {
        if (filterType === 'all') {
            setFilteredRequests(requests);
        } else {
            setFilteredRequests(requests.filter(r => r.offering_type === filterType));
        }
    }, [filterType, requests]);

    const loadRequests = async () => {
        try {
            setIsLoading(true);
            const data = await base44.entities.DonationRequest.list('-created_date');
            setRequests(data || []);
            setFilteredRequests(data || []);
        } catch (error) {
            console.error('❌ שגיאה בטעינת בקשות תרומות:', error);
            setErrorMessage('שגיאה בטעינת בקשות תרומות');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('האם למחוק בקשה זו?')) return;

        try {
            await base44.entities.DonationRequest.delete(id);
            setMessage('✅ הבקשה נמחקה בהצלחה');
            loadRequests();
        } catch (error) {
            console.error('❌ שגיאה במחיקת בקשה:', error);
            setErrorMessage('שגיאה במחיקת הבקשה');
        }
    };

    const toggleExpand = (id) => {
        const newExpanded = new Set(expandedRequests);
        if (newExpanded.has(id)) {
            newExpanded.delete(id);
        } else {
            newExpanded.add(id);
        }
        setExpandedRequests(newExpanded);
    };

    const exportToCSV = () => {
        const headers = ['תאריך', 'סוג', 'תחום', 'שם', 'טלפון', 'מייל', 'בקשה אישית', 'כספי מעשר'];
        const rows = filteredRequests.map(r => [
            new Date(r.created_date).toLocaleDateString('he-IL'),
            r.offering_type === 'maaser' ? 'מעשר' : 'פדיון',
            intentLabels[r.intent_selection] || r.intent_selection,
            r.full_name,
            r.phone,
            r.email,
            r.private_note_rabbi || '',
            r.is_maaser_money ? 'כן' : 'לא'
        ]);

        const csvContent = [headers, ...rows]
            .map(row => row.map(cell => `"${cell}"`).join(','))
            .join('\n');

        const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `donation_requests_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
    };

    if (isLoading) {
        return (
            <Card>
                <CardContent className="p-6">
                    <div className="flex items-center justify-center">
                        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                        <span className="mr-3">טוען בקשות...</span>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-3">
                    <CardTitle className="flex items-center gap-2">
                        <Heart className="w-6 h-6 text-purple-600" />
                        בקשות תרומות ופדיונות ({filteredRequests.length})
                    </CardTitle>
                    <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex gap-1">
                            <Button
                                size="sm"
                                variant={filterType === 'all' ? 'default' : 'outline'}
                                onClick={() => setFilterType('all')}
                            >
                                הכל ({requests.length})
                            </Button>
                            <Button
                                size="sm"
                                variant={filterType === 'maaser' ? 'default' : 'outline'}
                                onClick={() => setFilterType('maaser')}
                            >
                                💎 מעשרות ({requests.filter(r => r.offering_type === 'maaser').length})
                            </Button>
                            <Button
                                size="sm"
                                variant={filterType === 'pidyon' ? 'default' : 'outline'}
                                onClick={() => setFilterType('pidyon')}
                            >
                                🕊️ פדיונות ({requests.filter(r => r.offering_type === 'pidyon').length})
                            </Button>
                        </div>
                        <Button size="sm" onClick={exportToCSV} variant="outline">
                            <Download className="w-4 h-4 ml-1" />
                            ייצא לאקסל
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                {filteredRequests.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                        אין בקשות להצגה
                    </div>
                ) : (
                    <div className="space-y-3 max-h-[600px] overflow-y-auto">
                        {filteredRequests.map((request) => {
                            const isExpanded = expandedRequests.has(request.id);
                            return (
                                <motion.div
                                    key={request.id}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                                >
                                    {/* Header Row */}
                                    <div className="flex items-start justify-between gap-3 mb-2">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 flex-wrap mb-2">
                                                <Badge className={request.offering_type === 'maaser' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'}>
                                                    {request.offering_type === 'maaser' ? '💎 מעשר' : '🕊️ פדיון'}
                                                </Badge>
                                                <Badge variant="outline">
                                                    {intentLabels[request.intent_selection] || request.intent_selection}
                                                </Badge>
                                                <span className="text-xs text-gray-500 flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" />
                                                    {new Date(request.created_date).toLocaleDateString('he-IL')}
                                                    {' '}
                                                    {new Date(request.created_date).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
                                                <div className="flex items-center gap-2">
                                                    <User className="w-4 h-4 text-gray-400" />
                                                    <span className="font-semibold">{request.full_name}</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Phone className="w-4 h-4 text-gray-400" />
                                                    <a href={`tel:${request.phone}`} className="text-blue-600 hover:underline">
                                                        {request.phone}
                                                    </a>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Mail className="w-4 h-4 text-gray-400" />
                                                    <a href={`mailto:${request.email}`} className="text-blue-600 hover:underline text-xs">
                                                        {request.email}
                                                    </a>
                                                </div>
                                            </div>

                                            {request.is_maaser_money && (
                                                <div className="mt-2">
                                                    <Badge className="bg-green-100 text-green-800">
                                                        <DollarSign className="w-3 h-3 ml-1" />
                                                        כספי מעשר
                                                    </Badge>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-1 shrink-0">
                                            {request.private_note_rabbi && (
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() => toggleExpand(request.id)}
                                                >
                                                    {isExpanded ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                </Button>
                                            )}
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => handleDelete(request.id)}
                                                className="text-red-600 hover:text-red-700"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>

                                    {/* Expanded - Private Note */}
                                    {isExpanded && request.private_note_rabbi && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            className="mt-3 pt-3 border-t border-gray-200"
                                        >
                                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <Heart className="w-4 h-4 text-yellow-600" />
                                                    <span className="font-semibold text-sm text-yellow-800">בקשה אישית (סודי):</span>
                                                </div>
                                                <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                                                    {request.private_note_rabbi}
                                                </p>
                                            </div>
                                        </motion.div>
                                    )}
                                </motion.div>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}