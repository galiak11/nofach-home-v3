
import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { CourseContent } from '@/api/entities';
import { AppInfo } from '@/api/entities';
import { PendingRequest } from '@/api/entities';
import { UploadFile } from '@/api/integrations';
import { Play, Upload, Edit, Trash2, Plus, FileText, Image, Music, Video, AlertTriangle, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';

export default function CourseContentManager({ employee, onMessage, onError }) {
    const [courses, setCourses] = useState([]);
    const [apps, setApps] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [editingCourse, setEditingCourse] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        app_name: '',
        content_type: 'video',
        file_url: '',
        duration_minutes: '',
        order_index: 0,
        tags: [],
        thumbnail_url: '',
        instructor_name: ''
    });

    const loadData = useCallback(async () => {
        try {
            const [coursesData, appsData] = await Promise.all([
                CourseContent.list(),
                AppInfo.list()
            ]);
            setCourses(coursesData.sort((a, b) => new Date(b.created_date) - new Date(a.created_date)));
            setApps(appsData.filter(app => app.is_active));
        } catch (error) {
            console.error('Error loading data:', error);
            onError('שגיאה בטעינת נתונים');
        }
    }, [onError]); // Added onError to dependencies

    useEffect(() => {
        loadData();
    }, [loadData]); // Added loadData to dependencies

    const resetForm = () => {
        setFormData({
            title: '',
            description: '',
            app_name: '',
            content_type: 'video',
            file_url: '',
            duration_minutes: '',
            order_index: 0,
            tags: [],
            thumbnail_url: '',
            instructor_name: ''
        });
        setEditingCourse(null);
        setShowForm(false);
    };

    const handleFileUpload = async (e, fileType = 'content') => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            setIsLoading(true);
            setUploadProgress(0);

            // Simulate progress for user experience
            const progressInterval = setInterval(() => {
                setUploadProgress(prev => Math.min(prev + 10, 90));
            }, 200);

            const { file_url } = await UploadFile({ file });
            
            clearInterval(progressInterval);
            setUploadProgress(100);

            if (fileType === 'content') {
                setFormData({ ...formData, file_url });
            } else if (fileType === 'thumbnail') {
                setFormData({ ...formData, thumbnail_url: file_url });
            }

            setTimeout(() => setUploadProgress(0), 1000);
        } catch (error) {
            console.error('Upload error:', error);
            onError('שגיאה בהעלאת קובץ');
        } finally {
            setIsLoading(false);
        }
    };

    const handleTagsChange = (tagString) => {
        const tags = tagString.split(',').map(tag => tag.trim()).filter(tag => tag);
        setFormData({ ...formData, tags });
    };

    const submitContentRequest = async () => {
        if (!formData.title || !formData.app_name || !formData.content_type) {
            onError('שדות חובה חסרים');
            return;
        }

        try {
            setIsLoading(true);

            const requestType = editingCourse ? 'edit_course_content' : 'add_course_content';
            const requestData = {
                ...formData,
                employee_id: employee.id,
                upload_date: new Date().toISOString()
            };

            const pendingRequest = {
                request_type: requestType,
                employee_id: employee.id,
                employee_name: employee.full_name,
                target_app_name: formData.app_name,
                request_data: JSON.stringify(requestData),
                request_description: editingCourse ? 
                    `עריכת שיעור: ${formData.title} באפליקציה ${formData.app_name}` :
                    `הוספת שיעור חדש: ${formData.title} באפליקציה ${formData.app_name}`,
                employee_notes: `בקשת ${editingCourse ? 'עריכת' : 'הוספת'} תוכן נוצרה על ידי ${employee.full_name} בתאריך ${new Date().toLocaleDateString('he-IL')}`
            };

            await PendingRequest.create(pendingRequest);
            
            onMessage(`בקשת ${editingCourse ? 'עריכת' : 'הוספת'} שיעור נשלחה לאישור המנהל`);
            resetForm();
            await loadData();

        } catch (error) {
            console.error('Error submitting request:', error);
            onError('שגיאה ביצירת הבקשה');
        } finally {
            setIsLoading(false);
        }
    };

    const requestDeleteContent = async (course) => {
        if (!confirm(`האם אתה בטוח שברצונך לבקש מחיקת השיעור "${course.title}"?`)) {
            return;
        }

        try {
            setIsLoading(true);

            const pendingRequest = {
                request_type: 'delete_course_content',
                employee_id: employee.id,
                employee_name: employee.full_name,
                target_app_name: course.app_name,
                request_data: JSON.stringify({ course_id: course.id, course_title: course.title }),
                request_description: `בקשת מחיקת שיעור: ${course.title} מאפליקציה ${course.app_name}`,
                employee_notes: `בקשת מחיקה נוצרה על ידי ${employee.full_name} בתאריך ${new Date().toLocaleDateString('he-IL')}`
            };

            await PendingRequest.create(pendingRequest);
            onMessage(`בקשת מחיקת שיעור "${course.title}" נשלחה לאישור המנהל`);
            await loadData();

        } catch (error) {
            console.error('Error requesting delete:', error);
            onError('שגיאה ביצירת בקשת המחיקה');
        } finally {
            setIsLoading(false);
        }
    };

    const getContentIcon = (contentType) => {
        switch (contentType) {
            case 'video': return <Video className="w-4 h-4" />;
            case 'audio': return <Music className="w-4 h-4" />;
            case 'document': return <FileText className="w-4 h-4" />;
            case 'image': return <Image className="w-4 h-4" />;
            default: return <FileText className="w-4 h-4" />;
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">ניהול תוכן שיעורים</h3>
                <Button onClick={() => setShowForm(true)} className="flex items-center gap-2">
                    <Plus className="w-4 h-4" />
                    הוסף שיעור חדש
                </Button>
            </div>

            {/* Upload Progress */}
            {uploadProgress > 0 && (
                <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                        style={{ width: `${uploadProgress}%` }}
                    ></div>
                </div>
            )}

            {/* Form Modal */}
            {showForm && (
                <Card className="border-2 border-blue-200">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            {editingCourse ? <Edit className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                            {editingCourse ? 'עריכת שיעור' : 'הוספת שיעור חדש'}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="title">כותרת השיעור *</Label>
                                <Input
                                    id="title"
                                    value={formData.title}
                                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                                    placeholder="הזן כותרת השיעור"
                                />
                            </div>
                            
                            <div>
                                <Label htmlFor="app_name">אפליקציה *</Label>
                                <Select value={formData.app_name} onValueChange={(value) => setFormData({...formData, app_name: value})}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="בחר אפליקציה" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {apps.map((app) => (
                                            <SelectItem key={app.id} value={app.name}>
                                                {app.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <Label htmlFor="content_type">סוג תוכן *</Label>
                                <Select value={formData.content_type} onValueChange={(value) => setFormData({...formData, content_type: value})}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="video">וידאו</SelectItem>
                                        <SelectItem value="audio">אודיו</SelectItem>
                                        <SelectItem value="document">מסמך</SelectItem>
                                        <SelectItem value="image">תמונה</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <Label htmlFor="instructor_name">שם המרצה</Label>
                                <Input
                                    id="instructor_name"
                                    value={formData.instructor_name}
                                    onChange={(e) => setFormData({...formData, instructor_name: e.target.value})}
                                    placeholder="שם המרצה"
                                />
                            </div>

                            <div>
                                <Label htmlFor="duration">משך בדקות</Label>
                                <Input
                                    id="duration"
                                    type="number"
                                    value={formData.duration_minutes}
                                    onChange={(e) => setFormData({...formData, duration_minutes: parseInt(e.target.value) || 0})}
                                    placeholder="0"
                                />
                            </div>

                            <div>
                                <Label htmlFor="order_index">סדר הצגה</Label>
                                <Input
                                    id="order_index"
                                    type="number"
                                    value={formData.order_index}
                                    onChange={(e) => setFormData({...formData, order_index: parseInt(e.target.value) || 0})}
                                    placeholder="0"
                                />
                            </div>
                        </div>

                        <div>
                            <Label htmlFor="description">תיאור השיעור</Label>
                            <Textarea
                                id="description"
                                value={formData.description}
                                onChange={(e) => setFormData({...formData, description: e.target.value})}
                                placeholder="תיאור מפורט של השיעור..."
                                className="h-20"
                            />
                        </div>

                        <div>
                            <Label htmlFor="tags">תגיות (מופרדות בפסיק)</Label>
                            <Input
                                id="tags"
                                value={formData.tags.join(', ')}
                                onChange={(e) => handleTagsChange(e.target.value)}
                                placeholder="קבלה, רוחניות, מתקדמים"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="content_file">קובץ התוכן</Label>
                                <Input
                                    id="content_file"
                                    type="file"
                                    onChange={(e) => handleFileUpload(e, 'content')}
                                    accept={formData.content_type === 'video' ? 'video/*' : 
                                           formData.content_type === 'audio' ? 'audio/*' :
                                           formData.content_type === 'image' ? 'image/*' : '*'}
                                    disabled={isLoading}
                                />
                                {formData.file_url && (
                                    <div className="mt-1 text-sm text-green-600">✓ קובץ הועלה בהצלחה</div>
                                )}
                            </div>

                            <div>
                                <Label htmlFor="thumbnail_file">תמונה ממוזערת</Label>
                                <Input
                                    id="thumbnail_file"
                                    type="file"
                                    onChange={(e) => handleFileUpload(e, 'thumbnail')}
                                    accept="image/*"
                                    disabled={isLoading}
                                />
                                {formData.thumbnail_url && (
                                    <div className="mt-1 text-sm text-green-600">✓ תמונה ממוזערת הועלתה</div>
                                )}
                            </div>
                        </div>

                        <Alert className="bg-yellow-50 border-yellow-200">
                            <AlertTriangle className="w-4 h-4 text-yellow-600" />
                            <AlertDescription className="text-yellow-800">
                                שימו לב: השיעור יתווסף למערכת רק לאחר אישור מנהל המערכת
                            </AlertDescription>
                        </Alert>

                        <div className="flex gap-3 pt-4">
                            <Button 
                                onClick={submitContentRequest} 
                                disabled={isLoading || !formData.title || !formData.app_name}
                                className="flex-1"
                            >
                                {isLoading ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin ml-2" />
                                        מעלה...
                                    </>
                                ) : (
                                    <>
                                        <Upload className="w-4 h-4 ml-2" />
                                        שלח לאישור
                                    </>
                                )}
                            </Button>
                            <Button variant="outline" onClick={resetForm}>
                                ביטול
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Content List */}
            <div className="grid grid-cols-1 gap-4">
                {courses.length === 0 ? (
                    <Card>
                        <CardContent className="p-8 text-center text-gray-500">
                            <Video className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                            <p>עדיין לא הועלו שיעורים</p>
                            <p className="text-sm">לחץ על "הוסף שיעור חדש" כדי להתחיל</p>
                        </CardContent>
                    </Card>
                ) : (
                    courses.map((course) => (
                        <Card key={course.id} className="hover:shadow-md transition-shadow">
                            <CardContent className="p-4">
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            {getContentIcon(course.content_type)}
                                            <h4 className="font-semibold">{course.title}</h4>
                                            <Badge variant="outline">{course.app_name}</Badge>
                                            {course.duration_minutes > 0 && (
                                                <Badge variant="secondary">{course.duration_minutes} דק'</Badge>
                                            )}
                                        </div>
                                        
                                        {course.description && (
                                            <p className="text-gray-600 text-sm mb-2">{course.description}</p>
                                        )}
                                        
                                        {course.instructor_name && (
                                            <p className="text-sm text-gray-500 mb-2">מרצה: {course.instructor_name}</p>
                                        )}
                                        
                                        {course.tags && course.tags.length > 0 && (
                                            <div className="flex gap-1 mb-2">
                                                {course.tags.map((tag, idx) => (
                                                    <Badge key={idx} variant="outline" className="text-xs">
                                                        {tag}
                                                    </Badge>
                                                ))}
                                            </div>
                                        )}
                                        
                                        <div className="text-xs text-gray-400">
                                            נוצר: {format(new Date(course.created_date), 'dd/MM/yyyy HH:mm')}
                                        </div>
                                    </div>
                                    
                                    <div className="flex gap-2 mr-4">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => {
                                                setEditingCourse(course);
                                                setFormData({
                                                    title: course.title,
                                                    description: course.description || '',
                                                    app_name: course.app_name,
                                                    content_type: course.content_type,
                                                    file_url: course.file_url || '',
                                                    duration_minutes: course.duration_minutes || '',
                                                    order_index: course.order_index || 0,
                                                    tags: course.tags || [],
                                                    thumbnail_url: course.thumbnail_url || '',
                                                    instructor_name: course.instructor_name || ''
                                                });
                                                setShowForm(true);
                                            }}
                                        >
                                            <Edit className="w-4 h-4" />
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => requestDeleteContent(course)}
                                            className="text-red-600 hover:text-red-700"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
}
