
import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function UserTable({ users, onUpdate, onEdit, onDelete }) {
    if (!users || users.length === 0) {
        return <div className="text-center py-10 text-gray-500">לא נמצאו משתמשים.</div>;
    }

    return (
        <Card>
            <CardContent className="p-0">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[50px] px-6 py-3">#</TableHead>
                            <TableHead className="px-6 py-3">שם מלא / אימייל</TableHead>
                            <TableHead className="px-6 py-3">שם משתמש</TableHead>
                            <TableHead className="px-6 py-3">סטטוס</TableHead>
                            <TableHead className="px-6 py-3">מנוי / גישה</TableHead>
                            <TableHead className="px-6 py-3 text-left">פעולות</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {users.map((user, index) => (
                            <TableRow 
                                key={user.id} 
                                className={`hover:bg-gray-50 ${user.status === 'pending' ? 'bg-yellow-50' : user.status === 'inactive' ? 'bg-red-50' : ''}`}
                            >
                                <TableCell className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                    {index + 1}
                                </TableCell>
                                <TableCell className="px-6 py-4 whitespace-nowrap">
                                    <div>
                                        <div className="text-sm font-medium text-gray-900">{user.full_name}</div>
                                        <div className="text-sm text-gray-500">{user.email}</div>
                                    </div>
                                </TableCell>
                                <TableCell className="px-6 py-4 whitespace-nowrap">
                                    <div>
                                        <div className="text-sm font-medium text-gray-900">{user.username}</div>
                                        <div className="text-sm text-gray-500 font-mono">••••••••</div>
                                    </div>
                                </TableCell>
                                <TableCell className="px-6 py-4 whitespace-nowrap">
                                    <Badge className={
                                        user.status === 'active' ? 'bg-green-100 text-green-800' :
                                        user.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                        'bg-red-100 text-red-800'
                                    }>
                                        {user.status === 'active' ? 'פעיל' : 
                                         user.status === 'pending' ? 'ממתין לאישור' : 'לא פעיל'}
                                    </Badge>
                                </TableCell>
                                <TableCell className="px-6 py-4 whitespace-nowrap">
                                    <div className="text-sm text-gray-900">
                                        {user.subscription_type === 'lifetime' && (
                                            <Badge className="bg-purple-100 text-purple-800">לכל החיים</Badge>
                                        )}
                                        {user.subscription_type === 'subscriber' && (
                                            <Badge className="bg-blue-100 text-blue-800">
                                                מנוי עד {user.subscription_end_date ? 
                                                    new Date(user.subscription_end_date).toLocaleDateString('he-IL') : 
                                                    'לא מוגדר'}
                                            </Badge>
                                        )}
                                        {user.subscription_type === 'purchased_courses' && (
                                            <Badge className="bg-green-100 text-green-800">
                                                {user.allowed_apps?.length || 0} אפליקציות
                                            </Badge>
                                        )}
                                        {user.subscription_type === 'none' && (
                                            <Badge className="bg-gray-100 text-gray-800">
                                                {user.status === 'pending' ? 'ממתין לאישור' : 'ללא מנוי'}
                                            </Badge>
                                        )}
                                    </div>
                                </TableCell>
                                <TableCell className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    <div className="flex items-center gap-2">
                                        {user.status === 'pending' ? (
                                            <Button
                                                onClick={() => onUpdate(user.id, { status: 'active' })}
                                                className="bg-green-600 hover:bg-green-700 text-white text-xs px-3 py-1"
                                                size="sm"
                                            >
                                                ✓ אשר ללא גישה
                                            </Button>
                                        ) : user.status === 'active' ? (
                                            <Button
                                                onClick={() => onUpdate(user.id, { status: 'inactive' })}
                                                className="bg-red-600 hover:bg-red-700 text-white text-xs px-3 py-1"
                                                size="sm"
                                            >
                                                🔒 השבת
                                            </Button>
                                        ) : (
                                            <Button
                                                onClick={() => onUpdate(user.id, { status: 'active' })}
                                                className="bg-green-600 hover:bg-green-700 text-white text-xs px-3 py-1"
                                                size="sm"
                                            >
                                                ▶ הפעל
                                            </Button>
                                        )}
                                        
                                        <Button
                                            onClick={() => onEdit(user)}
                                            variant="outline"
                                            size="sm"
                                            className="text-xs px-2 py-1"
                                        >
                                            ✏️
                                        </Button>
                                        
                                        <Button
                                            onClick={() => onDelete(user.id)}
                                            variant="outline"
                                            size="sm"
                                            className="text-red-600 hover:text-red-700 hover:bg-red-50 text-xs px-2 py-1"
                                        >
                                            🗑️
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}
