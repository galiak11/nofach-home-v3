import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { CheckCircle, XCircle, Clock, User, FileText, Loader2 } from 'lucide-react';

export default function PendingRequestsManager({ setMessage, setErrorMessage, clearMessages }) {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);
    const [adminNotes, setAdminNotes] = useState({});

    useEffect(() => {
        loadRequests();
    }, []);

    const loadRequests = async () => {
        try {
            setLoading(true);
            const allRequests = await base44.entities.PendingRequest.list();
            const pending = allRequests.filter(req => req.status === 'pending');
            setRequests(pending.sort((a, b) => new Date(b.created_date) - new Date(a.created_date)));
        } catch (error) {
            console.error('Error loading requests:', error);
            setErrorMessage?.('שגיאה בטעינת בקשות');
        } finally {
            setLoading(false);
        }
    };

    const handleApproveRequest = async (request) => {
        try {
            setProcessingId(request.id);
            clearMessages?.();

            let requestData;
            try {
                requestData = typeof request.request_data === 'string' 
                    ? JSON.parse(request.request_data) 
                    : request.request_data;
            } catch (e) {
                throw new Error('נתוני הבקשה פגומים');
            }

            // 🔥 טיפול בכל סוגי הבקשות
            switch (request.request_type) {
                case 'create_client':
                    await base44.entities.Client.create(requestData);
                    break;

                case 'edit_client':
                case 'edit_client_full':
                    if (!request.target_client_id) {
                        throw new Error('חסר מזהה לקוח');
                    }
                    await base44.entities.Client.update(request.target_client_id, requestData);
                    break;

                case 'add_apps_to_client':
                    if (!request.target_client_id) {
                        throw new Error('חסר מזהה לקוח');
                    }
                    const clientToAddApps = await base44.entities.Client.filter({ id: request.target_client_id });
                    if (clientToAddApps && clientToAddApps.length > 0) {
                        const existingApps = clientToAddApps[0].allowed_apps || [];
                        const newApps = requestData.apps_to_add || [];
                        const updatedApps = [...new Set([...existingApps, ...newApps])];
                        await base44.entities.Client.update(request.target_client_id, {
                            allowed_apps: updatedApps
                        });
                    }
                    break;

                case 'remove_apps_from_client':
                    if (!request.target_client_id) {
                        throw new Error('חסר מזהה לקוח');
                    }
                    const clientToRemoveApps = await base44.entities.Client.filter({ id: request.target_client_id });
                    if (clientToRemoveApps && clientToRemoveApps.length > 0) {
                        const existingApps = clientToRemoveApps[0].allowed_apps || [];
                        const appsToRemove = requestData.apps_to_remove || [];
                        const updatedApps = existingApps.filter(app => !appsToRemove.includes(app));
                        await base44.entities.Client.update(request.target_client_id, {
                            allowed_apps: updatedApps
                        });
                    }
                    break;

                case 'add_course_content':
                    await base44.entities.CourseContent.create(requestData);
                    break;

                case 'edit_course_content':
                    if (!requestData.content_id) {
                        throw new Error('חסר מזהה תוכן');
                    }
                    await base44.entities.CourseContent.update(requestData.content_id, requestData);
                    break;

                case 'delete_course_content':
                    if (!requestData.content_id) {
                        throw new Error('חסר מזהה תוכן');
                    }
                    await base44.entities.CourseContent.delete(requestData.content_id);
                    break;

                case 'edit_app':
                    if (!request.target_app_name) {
                        throw new Error('חסר שם אפליקציה');
                    }
                    const appsToEdit = await base44.entities.AppInfo.filter({ name: request.target_app_name });
                    if (appsToEdit && appsToEdit.length > 0) {
                        await base44.entities.AppInfo.update(appsToEdit[0].id, requestData);
                    }
                    break;

                default:
                    throw new Error(`סוג בקשה לא נתמך: ${request.request_type}`);
            }

            // עדכון סטטוס הבקשה לאושר
            await base44.entities.PendingRequest.update(request.id, {
                status: 'approved',
                processed_date: new Date().toISOString(),
                processed_by_admin_name: 'מנהל מערכת',
                admin_notes: adminNotes[request.id] || ''
            });

            setMessage?.(`✅ הבקשה אושרה בהצלחה!`);
            await loadRequests();
        } catch (error) {
            console.error('Error approving request:', error);
            setErrorMessage?.(error.message || 'שגיאה באישור הבקשה');
        } finally {
            setProcessingId(null);
        }
    };

    const handleRejectRequest = async (request) => {
        try {
            setProcessingId(request.id);
            clearMessages?.();

            const notes = adminNotes[request.id];
            if (!notes || notes.trim() === '') {
                setErrorMessage?.('נא להזין סיבת דחייה');
                setProcessingId(null);
                return;
            }

            await base44.entities.PendingRequest.update(request.id, {
                status: 'rejected',
                processed_date: new Date().toISOString(),
                processed_by_admin_name: 'מנהל מערכת',
                admin_notes: notes
            });

            setMessage?.('❌ הבקשה נדחתה');
            await loadRequests();
        } catch (error) {
            console.error('Error rejecting request:', error);
            setErrorMessage?.('שגיאה בדחיית הבקשה');
        } finally {
            setProcessingId(null);
        }
    };

    const handleApproveAll = async () => {
        if (!window.confirm(`האם לאשר את כל ${requests.length} הבקשות?\n\nפעולה זו לא ניתנת לביטול.`)) {
            return;
        }

        try {
            setProcessingId('all');
            clearMessages?.();

            let successCount = 0;
            let errorCount = 0;

            for (const request of requests) {
                try {
                    let requestData;
                    try {
                        requestData = typeof request.request_data === 'string' 
                            ? JSON.parse(request.request_data) 
                            : request.request_data;
                    } catch (e) {
                        errorCount++;
                        continue;
                    }

                    switch (request.request_type) {
                        case 'create_client':
                            await base44.entities.Client.create(requestData);
                            break;

                        case 'edit_client':
                        case 'edit_client_full':
                            if (request.target_client_id) {
                                await base44.entities.Client.update(request.target_client_id, requestData);
                            }
                            break;

                        case 'add_apps_to_client':
                            if (request.target_client_id) {
                                const clientToAddApps = await base44.entities.Client.filter({ id: request.target_client_id });
                                if (clientToAddApps && clientToAddApps.length > 0) {
                                    const existingApps = clientToAddApps[0].allowed_apps || [];
                                    const newApps = requestData.apps_to_add || [];
                                    const updatedApps = [...new Set([...existingApps, ...newApps])];
                                    await base44.entities.Client.update(request.target_client_id, {
                                        allowed_apps: updatedApps
                                    });
                                }
                            }
                            break;

                        case 'remove_apps_from_client':
                            if (request.target_client_id) {
                                const clientToRemoveApps = await base44.entities.Client.filter({ id: request.target_client_id });
                                if (clientToRemoveApps && clientToRemoveApps.length > 0) {
                                    const existingApps = clientToRemoveApps[0].allowed_apps || [];
                                    const appsToRemove = requestData.apps_to_remove || [];
                                    const updatedApps = existingApps.filter(app => !appsToRemove.includes(app));
                                    await base44.entities.Client.update(request.target_client_id, {
                                        allowed_apps: updatedApps
                                    });
                                }
                            }
                            break;

                        case 'add_course_content':
                            await base44.entities.CourseContent.create(requestData);
                            break;

                        case 'edit_course_content':
                            if (requestData.content_id) {
                                await base44.entities.CourseContent.update(requestData.content_id, requestData);
                            }
                            break;

                        case 'delete_course_content':
                            if (requestData.content_id) {
                                await base44.entities.CourseContent.delete(requestData.content_id);
                            }
                            break;

                        case 'edit_app':
                            if (request.target_app_name) {
                                const appsToEdit = await base44.entities.AppInfo.filter({ name: request.target_app_name });
                                if (appsToEdit && appsToEdit.length > 0) {
                                    await base44.entities.AppInfo.update(appsToEdit[0].id, requestData);
                                }
                            }
                            break;

                        default:
                            errorCount++;
                            continue;
                    }

                    await base44.entities.PendingRequest.update(request.id, {
                        status: 'approved',
                        processed_date: new Date().toISOString(),
                        processed_by_admin_name: 'מנהל מערכת',
                        admin_notes: 'אושר אוטומטית עם אישור כללי'
                    });

                    successCount++;
                } catch (error) {
                    console.error('Error approving request:', request.id, error);
                    errorCount++;
                }
            }

            setMessage?.(`✅ אושרו ${successCount} בקשות בהצלחה${errorCount > 0 ? ` (${errorCount} נכשלו)` : ''}`);
            await loadRequests();
        } catch (error) {
            console.error('Error approving all requests:', error);
            setErrorMessage?.('שגיאה באישור כללי');
        } finally {
            setProcessingId(null);
        }
    };

    const getRequestTypeLabel = (type) => {
        const labels = {
            'create_client': 'יצירת לקוח חדש',
            'edit_client': 'עריכת לקוח',
            'edit_client_full': 'עריכת לקוח מלאה',
            'add_apps_to_client': 'הוספת אפליקציות ללקוח',
            'remove_apps_from_client': 'הסרת אפליקציות מלקוח',
            'add_course_content': 'הוספת תוכן קורס',
            'edit_course_content': 'עריכת תוכן קורס',
            'delete_course_content': 'מחיקת תוכן קורס',
            'edit_app': 'עריכת אפליקציה'
        };
        return labels[type] || type;
    };

    if (loading) {
        return (
            <Card>
                <CardContent className="p-8 text-center">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
                    <p className="text-gray-600">טוען בקשות...</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                        <FileText className="w-6 h-6 text-orange-600" />
                        בקשות עובדים ממתינות לאישור ({requests.length})
                    </CardTitle>
                    {requests.length > 0 && (
                        <Button
                            onClick={handleApproveAll}
                            disabled={processingId !== null}
                            className="bg-green-600 hover:bg-green-700"
                        >
                            {processingId === 'all' ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                    מאשר הכל...
                                </>
                            ) : (
                                <>
                                    <CheckCircle className="w-4 h-4 mr-2" />
                                    אשר הכל ({requests.length})
                                </>
                            )}
                        </Button>
                    )}
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                {requests.length === 0 ? (
                    <Alert>
                        <CheckCircle className="w-4 h-4" />
                        <AlertDescription>
                            אין בקשות ממתינות כרגע
                        </AlertDescription>
                    </Alert>
                ) : (
                    <div className="space-y-4">
                        {requests.map((request) => {
                            let parsedData;
                            try {
                                parsedData = typeof request.request_data === 'string' 
                                    ? JSON.parse(request.request_data) 
                                    : request.request_data;
                            } catch {
                                parsedData = { error: 'נתונים פגומים' };
                            }

                            return (
                                <div key={request.id} className="border rounded-lg p-4 bg-gray-50">
                                    <div className="flex items-start justify-between mb-3">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-2">
                                                <Badge variant="outline" className="bg-orange-100 text-orange-800">
                                                    {getRequestTypeLabel(request.request_type)}
                                                </Badge>
                                                <Badge variant="outline" className="bg-blue-100 text-blue-800">
                                                    <User className="w-3 h-3 mr-1" />
                                                    {request.employee_name}
                                                </Badge>
                                                <Badge variant="outline" className="bg-gray-100">
                                                    <Clock className="w-3 h-3 mr-1" />
                                                    {new Date(request.created_date).toLocaleString('he-IL')}
                                                </Badge>
                                            </div>
                                            <p className="text-sm text-gray-700 mb-2">{request.request_description}</p>
                                            {request.employee_notes && (
                                                <p className="text-xs text-gray-600 bg-blue-50 p-2 rounded">
                                                    📝 הערת עובד: {request.employee_notes}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="bg-white rounded p-3 mb-3">
                                        <p className="text-xs font-semibold text-gray-700 mb-2">פרטי הבקשה:</p>
                                        <div className="text-sm bg-gray-50 p-3 rounded space-y-2">
                                            {parsedData.full_name && (
                                                <div><strong>שם מלא:</strong> {parsedData.full_name}</div>
                                            )}
                                            {parsedData.username && (
                                                <div><strong>שם משתמש:</strong> {parsedData.username}</div>
                                            )}
                                            {parsedData.phone && (
                                                <div><strong>טלפון:</strong> {parsedData.phone}</div>
                                            )}
                                            {parsedData.email && (
                                                <div><strong>מייל:</strong> {parsedData.email}</div>
                                            )}
                                            {parsedData.company && (
                                                <div><strong>חברה:</strong> {parsedData.company}</div>
                                            )}
                                            {parsedData.status && (
                                                <div><strong>סטטוס:</strong> {parsedData.status}</div>
                                            )}
                                            {parsedData.subscription_type && (
                                                <div><strong>סוג מנוי:</strong> {parsedData.subscription_type}</div>
                                            )}
                                            {parsedData.subscription_start_date && (
                                                <div><strong>תחילת מנוי:</strong> {parsedData.subscription_start_date}</div>
                                            )}
                                            {parsedData.subscription_end_date && (
                                                <div><strong>סיום מנוי:</strong> {parsedData.subscription_end_date}</div>
                                            )}
                                            {parsedData.monthly_fee > 0 && (
                                                <div><strong>תשלום חודשי:</strong> ₪{parsedData.monthly_fee}</div>
                                            )}
                                            {parsedData.lifetime_courses && parsedData.lifetime_courses.length > 0 && (
                                                <div>
                                                    <strong>קורסים קבועים:</strong>
                                                    <div className="mr-4 mt-1">
                                                        {parsedData.lifetime_courses.map((course, i) => (
                                                            <Badge key={i} className="bg-green-100 text-green-800 mr-1 mb-1">{course}</Badge>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                            {parsedData.allowed_apps && parsedData.allowed_apps.length > 0 && (
                                                <div>
                                                    <strong>אפליקציות זמניות:</strong>
                                                    <div className="mr-4 mt-1">
                                                        {parsedData.allowed_apps.map((app, i) => (
                                                            <Badge key={i} className="bg-blue-100 text-blue-800 mr-1 mb-1">{app}</Badge>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                            {parsedData.admin_notes && (
                                                <div className="bg-yellow-50 p-2 rounded border border-yellow-200">
                                                    <strong>הערות:</strong> {parsedData.admin_notes}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <div>
                                            <Label>הערות מנהל (אופציונלי)</Label>
                                            <Textarea
                                                value={adminNotes[request.id] || ''}
                                                onChange={(e) => setAdminNotes({...adminNotes, [request.id]: e.target.value})}
                                                placeholder="הוסף הערות..."
                                                rows={2}
                                                disabled={processingId === request.id}
                                            />
                                        </div>

                                        <div className="flex gap-2">
                                            <Button
                                                onClick={() => handleApproveRequest(request)}
                                                disabled={processingId !== null}
                                                className="flex-1 bg-green-600 hover:bg-green-700"
                                            >
                                                {processingId === request.id ? (
                                                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                                ) : (
                                                    <CheckCircle className="w-4 h-4 mr-2" />
                                                )}
                                                אשר
                                            </Button>
                                            <Button
                                                onClick={() => handleRejectRequest(request)}
                                                disabled={processingId !== null}
                                                variant="destructive"
                                                className="flex-1"
                                            >
                                                {processingId === request.id ? (
                                                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                                ) : (
                                                    <XCircle className="w-4 h-4 mr-2" />
                                                )}
                                                דחה
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}