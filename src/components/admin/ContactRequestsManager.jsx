import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, Trash2, CheckCircle, Eye } from 'lucide-react';
import { ContactRequest } from '@/api/entities';
import { motion } from 'framer-motion';

export default function ContactRequestsManager({ setMessage, setErrorMessage, clearMessages }) {
    const [requests, setRequests] = useState([]);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        loadRequests();
    }, []);

    const loadRequests = async () => {
        try {
            const data = await ContactRequest.list();
            setRequests(data.sort((a, b) => new Date(b.created_date) - new Date(a.created_date)));
        } catch (error) {
            console.error('❌ שגיאה בטעינת הודעות:', error);
            setErrorMessage('שגיאה בטעינת הודעות לקוחות');
        }
    };

    const handleMarkAsRead = async (id) => {
        try {
            clearMessages();
            const request = requests.find(r => r.id === id);
            await ContactRequest.update(id, { ...request, status: 'read' });
            setMessage('✅ הודעה סומנה כנקראה');
            loadRequests();
        } catch (error) {
            console.error('❌ שגיאה בעדכון הודעה:', error);
            setErrorMessage('שגיאה בעדכון הודעה');
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('האם למחוק את ההודעה?')) return;
        
        try {
            clearMessages();
            await ContactRequest.delete(id);
            setMessage('✅ הודעה נמחקה');
            loadRequests();
        } catch (error) {
            console.error('❌ שגיאה במחיקת הודעה:', error);
            setErrorMessage('שגיאה במחיקת הודעה');
        }
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            new: { color: 'bg-blue-100 text-blue-800', text: 'חדש' },
            read: { color: 'bg-gray-100 text-gray-800', text: 'נקרא' },
            responded: { color: 'bg-green-100 text-green-800', text: 'טופל' },
            archived: { color: 'bg-purple-100 text-purple-800', text: 'בארכיון' }
        };
        
        const config = statusConfig[status] || statusConfig.new;
        return <Badge className={config.color}>{config.text}</Badge>;
    };

    return (
        <Card className="bg-white shadow-lg">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-blue-600" />
                    הודעות לקוחות
                    {requests.filter(r => r.status === 'new').length > 0 && (
                        <Badge className="bg-red-500 text-white">
                            {requests.filter(r => r.status === 'new').length} חדשות
                        </Badge>
                    )}
                </CardTitle>
            </CardHeader>
            <CardContent>
                {requests.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                        אין הודעות
                    </div>
                ) : (
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                        {requests.map((request, index) => (
                            <motion.div
                                key={request.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                                className={`border rounded-lg p-4 ${request.status === 'new' ? 'bg-blue-50 border-blue-200' : 'bg-gray-50'}`}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <h4 className="font-bold text-gray-900">{request.name}</h4>
                                            {getStatusBadge(request.status)}
                                        </div>
                                        <div className="text-sm text-gray-600 space-y-1">
                                            <div>📞 {request.phone}</div>
                                            {request.email && <div>📧 {request.email}</div>}
                                            {request.source && <div className="text-xs text-gray-500">מקור: {request.source}</div>}
                                            <div className="text-xs text-gray-400">
                                                {new Date(request.created_date).toLocaleDateString('he-IL')} {new Date(request.created_date).toLocaleTimeString('he-IL')}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button
                                            onClick={() => setSelectedRequest(selectedRequest?.id === request.id ? null : request)}
                                            variant="ghost"
                                            size="sm"
                                            className="text-blue-600 hover:bg-blue-100"
                                        >
                                            <Eye className="w-4 h-4" />
                                        </Button>
                                        {request.status === 'new' && (
                                            <Button
                                                onClick={() => handleMarkAsRead(request.id)}
                                                variant="ghost"
                                                size="sm"
                                                className="text-green-600 hover:bg-green-100"
                                            >
                                                <CheckCircle className="w-4 h-4" />
                                            </Button>
                                        )}
                                        <Button
                                            onClick={() => handleDelete(request.id)}
                                            variant="ghost"
                                            size="sm"
                                            className="text-red-600 hover:bg-red-100"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                                
                                {selectedRequest?.id === request.id && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        className="mt-3 pt-3 border-t border-gray-200"
                                    >
                                        <div className="bg-white rounded p-3 text-sm">
                                            <strong className="block mb-2">הודעה:</strong>
                                            <p className="text-gray-700 whitespace-pre-wrap">{request.message}</p>
                                        </div>
                                    </motion.div>
                                )}
                            </motion.div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}