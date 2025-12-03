
import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X, Save, Search, CheckSquare, Square, Calendar, Loader2 } from 'lucide-react'; // Added Loader2
import { base44 } from '@/api/base44Client';

export default function CoursePermissionsManager({ client, onSave, onClose }) {
    const [apps, setApps] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    // permissions now holds a map of appName to its permission details
    const [permissions, setPermissions] = useState({}); // { appName: { access_type: 'none' | 'temp' | 'lifetime', ...temp_details } }
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadApps();
    }, []);

    useEffect(() => {
        if (client) {
            const initialPermissions = {};
            // Process lifetime_courses first
            (client.lifetime_courses || []).forEach(appName => {
                initialPermissions[appName] = { access_type: 'lifetime' };
            });

            // Process course_permissions (temp access)
            (client.course_permissions || []).forEach(perm => {
                // Only override if not already lifetime or if it's different access type
                if (!initialPermissions[perm.course_name] || initialPermissions[perm.course_name].access_type !== 'lifetime') {
                    initialPermissions[perm.course_name] = {
                        access_type: perm.access_type || 'temp',
                        start_date: perm.start_date,
                        granted_by: perm.granted_by,
                        granted_at: perm.granted_at
                    };
                }
            });

            // Process allowed_apps as temporary if not already explicitly defined
            (client.allowed_apps || []).forEach(appName => {
                if (!initialPermissions[appName]) {
                    initialPermissions[appName] = {
                        access_type: 'temp',
                        start_date: new Date().toISOString().split('T')[0], // Default if not found in course_permissions
                        granted_by: 'admin',
                        granted_at: new Date().toISOString()
                    };
                }
            });

            setPermissions(initialPermissions);
        }
    }, [client]);

    const loadApps = async () => {
        try {
            setIsLoading(true);
            const appsList = await base44.entities.AppInfo.list();
            setApps(appsList || []);
        } catch (error) {
            console.error('Error loading apps:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const getAppPermission = (appName) => {
        const perm = permissions[appName];
        if (!perm) return 'none';
        return perm.access_type;
    };

    const setAppPermission = (appName, accessType) => {
        setPermissions(prev => {
            const newPermissions = { ...prev };
            if (accessType === 'none') {
                delete newPermissions[appName];
            } else if (accessType === 'lifetime') {
                newPermissions[appName] = { access_type: 'lifetime' };
            } else if (accessType === 'temp') {
                newPermissions[appName] = {
                    ...newPermissions[appName], // Keep existing temp details if any
                    access_type: 'temp',
                    start_date: newPermissions[appName]?.start_date || new Date().toISOString().split('T')[0],
                    granted_by: newPermissions[appName]?.granted_by || 'admin',
                    granted_at: newPermissions[appName]?.granted_at || new Date().toISOString()
                };
            }
            return newPermissions;
        });
    };

    const toggleAllApps = (accessType) => {
        setPermissions(prev => {
            const newPermissions = {};
            if (accessType !== 'none') {
                apps.forEach(app => {
                    if (accessType === 'lifetime') {
                        newPermissions[app.name] = { access_type: 'lifetime' };
                    } else if (accessType === 'temp') {
                        newPermissions[app.name] = {
                            access_type: 'temp',
                            start_date: new Date().toISOString().split('T')[0],
                            granted_by: 'admin',
                            granted_at: new Date().toISOString()
                        };
                    }
                });
            }
            return newPermissions;
        });
    };

    const handleSave = async () => {
        const allowed_apps = [];
        const lifetime_courses = [];
        const course_permissions = [];

        Object.entries(permissions).forEach(([appName, perm]) => {
            if (perm.access_type === 'lifetime') {
                lifetime_courses.push(appName);
                allowed_apps.push(appName); // Lifetime implies allowed
            } else if (perm.access_type === 'temp') {
                course_permissions.push({
                    course_name: appName,
                    access_type: 'temp',
                    start_date: perm.start_date,
                    granted_by: perm.granted_by,
                    granted_at: perm.granted_at
                });
                allowed_apps.push(appName); // Temp implies allowed
            }
        });

        try {
            await onSave({
                allowed_apps: allowed_apps,
                lifetime_courses: lifetime_courses,
                course_permissions: course_permissions,
                global_course_access: client.global_course_access // Preserve global_course_access if it's not managed here
            });
        } catch (error) {
            console.error('Error saving permissions:', error);
            alert('❌ שגיאה בשמירת הרשאות');
        }
    };

    const filteredApps = apps.filter(app =>
        app.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const lifetimeCount = useMemo(() => Object.values(permissions).filter(p => p.access_type === 'lifetime').length, [permissions]);
    const tempCount = useMemo(() => Object.values(permissions).filter(p => p.access_type === 'temp').length, [permissions]);
    const noneCount = useMemo(() => apps.length - (lifetimeCount + tempCount), [apps.length, lifetimeCount, tempCount]);


    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between z-10">
                    <h2 className="text-2xl font-bold">הרשאות אפליקציות: {client.full_name}</h2>
                    <Button onClick={onClose} variant="ghost" size="icon">
                        <X className="w-5 h-5" />
                    </Button>
                </div>

                <div className="p-6 space-y-6">
                    {/* סיכום */}
                    <div className="grid grid-cols-3 gap-4">
                        <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4 text-center">
                            <div className="text-3xl font-bold text-yellow-700">{lifetimeCount}</div>
                            <div className="text-yellow-600 font-medium mt-1">🌟 קורסים קבועים</div>
                        </div>
                        <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4 text-center">
                            <div className="text-3xl font-bold text-blue-700">{tempCount}</div>
                            <div className="text-blue-600 font-medium mt-1">⏰ גישה זמנית</div>
                        </div>
                        <div className="bg-gray-50 border-2 border-gray-200 rounded-xl p-4 text-center">
                            <div className="text-3xl font-bold text-gray-700">{noneCount}</div>
                            <div className="text-gray-600 font-medium mt-1">❌ ללא גישה</div>
                        </div>
                    </div>

                    {/* חיפוש */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <Label htmlFor="app-search" className="text-sm font-bold text-blue-900 mb-2 block">
                            🔍 חיפוש אפליקציה
                        </Label>
                        <Input
                            id="app-search"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="הקלד שם אפליקציה לחיפוש..."
                            className="text-base"
                        />
                        {searchTerm && (
                            <p className="text-xs text-blue-700 mt-2">
                                נמצאו {filteredApps.length} אפליקציות מתוך {apps.length}
                            </p>
                        )}
                    </div>

                    {/* פעולות המוניות */}
                    <div className="flex gap-2 flex-wrap">
                        <Button
                            type="button"
                            onClick={() => toggleAllApps('lifetime')}
                            variant="outline"
                            size="sm"
                            className="bg-yellow-50 hover:bg-yellow-100 border-yellow-300"
                        >
                            🌟 סמן הכל כקבוע
                        </Button>
                        <Button
                            type="button"
                            onClick={() => toggleAllApps('temp')}
                            variant="outline"
                            size="sm"
                            className="bg-blue-50 hover:bg-blue-100 border-blue-300"
                        >
                            ⏰ סמן הכל כזמני
                        </Button>
                        <Button
                            type="button"
                            onClick={() => toggleAllApps('none')}
                            variant="outline"
                            size="sm"
                            className="bg-red-50 hover:bg-red-100 border-red-300"
                        >
                            ❌ הסר הכל
                        </Button>
                    </div>

                    {/* רשימת אפליקציות */}
                    {isLoading ? (
                        <div className="flex justify-center py-12">
                            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {filteredApps.map(app => {
                                const permAccessType = getAppPermission(app.name);

                                return (
                                    <div
                                        key={app.id}
                                        className={`flex items-center justify-between p-4 bg-white rounded-lg border-2 transition-all ${
                                            permAccessType === 'lifetime' ? 'border-yellow-300 bg-yellow-50' :
                                            permAccessType === 'temp' ? 'border-blue-300 bg-blue-50' :
                                            'border-gray-200 hover:border-gray-300'
                                        }`}
                                    >
                                        <div className="flex-1">
                                            <div className="font-semibold text-gray-900">{app.name}</div>
                                            {app.description && (
                                                <div className="text-sm text-gray-500 mt-1">{app.description}</div>
                                            )}
                                            {permAccessType !== 'none' && (
                                                <div className="mt-2">
                                                    <Badge className={
                                                        permAccessType === 'lifetime' ? 'bg-yellow-500 hover:bg-yellow-500' :
                                                        permAccessType === 'temp' ? 'bg-blue-500 hover:bg-blue-500' : ''
                                                    }>
                                                        {permAccessType === 'lifetime' ? '🌟 גישה קבועה' : '⏰ גישה זמנית'}
                                                    </Badge>
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex gap-2 items-center">
                                            <Button
                                                type="button"
                                                onClick={() => setAppPermission(app.name, permAccessType === 'none' ? 'temp' : 'none')}
                                                variant="ghost"
                                                size="sm"
                                                className={permAccessType !== 'none' ? 'text-blue-600' : 'text-gray-400'}
                                            >
                                                {permAccessType !== 'none' ?
                                                    <CheckSquare className="w-6 h-6" /> :
                                                    <Square className="w-6 h-6" />
                                                }
                                            </Button>
                                            <Select
                                                value={permAccessType}
                                                onValueChange={(value) => setAppPermission(app.name, value)}
                                            >
                                                <SelectTrigger className="w-40">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="none">❌ ללא גישה</SelectItem>
                                                    <SelectItem value="temp">⏰ זמני</SelectItem>
                                                    <SelectItem value="lifetime">🌟 קבוע</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {filteredApps.length === 0 && !isLoading && (
                        <div className="text-center py-12 text-gray-500">
                            <div className="text-5xl mb-4">🔍</div>
                            <div className="text-lg font-medium">{searchTerm ? 'לא נמצאו אפליקציות התואמות את החיפוש' : 'אין אפליקציות במערכת'}</div>
                            {searchTerm && <div className="text-sm mt-2">נסה לשנות את מילת החיפוש</div>}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="sticky bottom-0 border-t bg-gray-50 px-6 py-4 flex items-center justify-between z-10">
                    <div className="text-sm text-gray-600">
                        סה"כ {apps.length} אפליקציות | {lifetimeCount} קבועות | {tempCount} זמניות
                    </div>
                    <div className="flex items-center gap-3">
                        <Button
                            type="button"
                            onClick={onClose}
                            variant="outline"
                        >
                            ביטול
                        </Button>
                        <Button
                            onClick={handleSave}
                            className="bg-blue-600 hover:bg-blue-700"
                        >
                            <Save className="w-4 h-4 mr-2" />
                            שמור שינויים
                        </Button>
                    </div>
                </div>
            </motion.div>
        </motion.div>
    );
}
