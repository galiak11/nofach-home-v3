import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Clock, CheckCircle, XCircle, AlertTriangle, FileText, User } from 'lucide-react';

export default function EmployeePendingRequestsManager({ employee, pendingRequests, onRefresh, onMessage, onError }) {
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

    const getStatusBadge = (status) => {
        const statusConfig = {
            'pending': { color: 'bg-orange-100 text-orange-800', icon: Clock, text: 'ממתין לאישור' },
            'approved': { color: 'bg-green-100 text-green-800', icon: CheckCircle, text: 'אושר' },
            'rejected': { color: 'bg-red-100 text-red-800', icon: XCircle, text: 'נדחה' },
            'partial': { color: 'bg-yellow-100 text-yellow-800', icon: AlertTriangle, text: 'אושר חלקית' }
        };
        const config = statusConfig[status] || statusConfig['pending'];
        const Icon = config.icon;
        
        return (
            <Badge className={config.color}>
                <Icon className="w-3 h-3 mr-1" />
                {config.text}
            </Badge>
        );
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <FileText className="w-6 h-6 text-blue-600" />
                    הבקשות שלי ({pendingRequests.length})
                </CardTitle>
            </CardHeader>
            <CardContent>
                {pendingRequests.length === 0 ? (
                    <Alert>
                        <CheckCircle className="w-4 h-4" />
                        <AlertDescription>
                            אין לך בקשות ממתינות כרגע
                        </AlertDescription>
                    </Alert>
                ) : (
                    <div className="space-y-4">
                        {pendingRequests.map((request) => {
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
                                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                                                <Badge variant="outline" className="bg-blue-100 text-blue-800">
                                                    {getRequestTypeLabel(request.request_type)}
                                                </Badge>
                                                {getStatusBadge(request.status)}
                                                <Badge variant="outline" className="bg-gray-100">
                                                    <Clock className="w-3 h-3 mr-1" />
                                                    {new Date(request.created_date).toLocaleString('he-IL')}
                                                </Badge>
                                            </div>
                                            <p className="text-sm text-gray-700 mb-2">{request.request_description}</p>
                                            {request.employee_notes && (
                                                <p className="text-xs text-gray-600 bg-blue-50 p-2 rounded mb-2">
                                                    📝 ההערות שלי: {request.employee_notes}
                                                </p>
                                            )}
                                            {request.admin_notes && (
                                                <p className="text-xs text-gray-600 bg-yellow-50 p-2 rounded border border-yellow-200">
                                                    💬 תגובת מנהל: {request.admin_notes}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {request.status === 'pending' && (
                                        <Alert className="bg-blue-50 border-blue-200">
                                            <Clock className="w-4 h-4 text-blue-600" />
                                            <AlertDescription className="text-blue-800">
                                                הבקשה ממתינה לאישור מנהל המערכת
                                            </AlertDescription>
                                        </Alert>
                                    )}

                                    {request.status === 'approved' && (
                                        <Alert className="bg-green-50 border-green-200">
                                            <CheckCircle className="w-4 h-4 text-green-600" />
                                            <AlertDescription className="text-green-800">
                                                הבקשה אושרה והשינויים בוצעו במערכת
                                            </AlertDescription>
                                        </Alert>
                                    )}

                                    {request.status === 'rejected' && (
                                        <Alert className="bg-red-50 border-red-200">
                                            <XCircle className="w-4 h-4 text-red-600" />
                                            <AlertDescription className="text-red-800">
                                                הבקשה נדחתה על ידי מנהל המערכת
                                            </AlertDescription>
                                        </Alert>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}