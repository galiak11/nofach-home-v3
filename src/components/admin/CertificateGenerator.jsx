import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FileText, Download, Loader2, CheckCircle, AlertCircle, Calendar, User, Award } from 'lucide-react';

export default function CertificateGenerator({ setMessage, setErrorMessage, clearMessages }) {
    const [isLoading, setIsLoading] = useState(false);
    const [certificates, setCertificates] = useState([]);
    const [showForm, setShowForm] = useState(false);
    
    const [formData, setFormData] = useState({
        student_full_name: '',
        national_id: '',
        course_name: '',
        course_period_date: '',
        course_period_year: new Date().getFullYear().toString(),
        issue_date: new Date().toISOString().split('T')[0],
        notes: ''
    });

    useEffect(() => {
        loadCertificates();
    }, []);

    const loadCertificates = async () => {
        try {
            setIsLoading(true);
            const certs = await base44.entities.Certificate.list('-created_date');
            setCertificates(certs || []);
        } catch (error) {
            console.error('Error loading certificates:', error);
            setErrorMessage('שגיאה בטעינת תעודות');
        } finally {
            setIsLoading(false);
        }
    };

    const validateForm = () => {
        if (!formData.student_full_name.trim()) {
            setErrorMessage('שם מלא הוא שדה חובה');
            return false;
        }
        if (!formData.national_id.trim() || formData.national_id.length !== 9) {
            setErrorMessage('מספר תעודת זהות חייב להיות 9 ספרות');
            return false;
        }
        if (!formData.course_name.trim()) {
            setErrorMessage('שם הקורס הוא שדה חובה');
            return false;
        }
        return true;
    };

    const generateCertificateId = () => {
        const year = formData.course_period_year;
        const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
        return `CERT-${year}-${random}`;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        clearMessages();

        if (!validateForm()) return;

        try {
            setIsLoading(true);

            const certificateId = generateCertificateId();
            const verificationHash = btoa(`${certificateId}-${formData.national_id}-${Date.now()}`);

            const certificateData = {
                certificate_id: certificateId,
                student_full_name: formData.student_full_name,
                national_id: formData.national_id,
                course_name: formData.course_name,
                course_period_date: formData.course_period_date || null,
                course_period_year: formData.course_period_year,
                issue_date: formData.issue_date,
                verification_hash: verificationHash,
                status: 'approved',
                created_by: 'מנהל מערכת',
                approved_by: 'מנהל מערכת',
                approved_at: new Date().toISOString(),
                notes: formData.notes,
                manager_signature_asset: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/ba20973d0_.png',
                logo_asset: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/ba20973d0_.png'
            };

            await base44.entities.Certificate.create(certificateData);

            setMessage(`✅ תעודה מספר ${certificateId} הופקה בהצלחה!`);
            setShowForm(false);
            setFormData({
                student_full_name: '',
                national_id: '',
                course_name: '',
                course_period_date: '',
                course_period_year: new Date().getFullYear().toString(),
                issue_date: new Date().toISOString().split('T')[0],
                notes: ''
            });
            
            await loadCertificates();
        } catch (error) {
            console.error('Error creating certificate:', error);
            setErrorMessage('שגיאה ביצירת תעודה');
        } finally {
            setIsLoading(false);
        }
    };

    const downloadCertificate = (cert) => {
        // יצירת HTML לתעודה
        const certificateHTML = `
<!DOCTYPE html>
<html dir="rtl" lang="he">
<head>
    <meta charset="UTF-8">
    <title>תעודת סיום קורס - ${cert.student_full_name}</title>
    <style>
        @page { size: A4 landscape; margin: 0; }
        body {
            font-family: 'Arial', sans-serif;
            margin: 0;
            padding: 40px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .certificate {
            background: white;
            width: 800px;
            padding: 60px;
            border: 15px solid #d4af37;
            border-radius: 10px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            position: relative;
        }
        .header {
            text-align: center;
            margin-bottom: 40px;
            border-bottom: 3px solid #d4af37;
            padding-bottom: 20px;
        }
        .logo {
            width: 100px;
            height: 100px;
            margin: 0 auto 20px;
        }
        h1 {
            color: #2c3e50;
            font-size: 48px;
            margin: 10px 0;
            font-weight: bold;
        }
        .subtitle {
            color: #7f8c8d;
            font-size: 18px;
            margin: 10px 0;
        }
        .content {
            text-align: center;
            margin: 40px 0;
            line-height: 2.5;
        }
        .student-name {
            font-size: 36px;
            color: #2c3e50;
            font-weight: bold;
            border-bottom: 2px solid #d4af37;
            display: inline-block;
            padding: 0 20px 10px;
            margin: 20px 0;
        }
        .course-name {
            font-size: 28px;
            color: #667eea;
            font-weight: bold;
            margin: 20px 0;
        }
        .details {
            font-size: 18px;
            color: #555;
            margin: 15px 0;
        }
        .footer {
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            margin-top: 60px;
            padding-top: 30px;
            border-top: 2px solid #d4af37;
        }
        .signature {
            text-align: center;
            width: 200px;
        }
        .signature-line {
            border-top: 2px solid #2c3e50;
            margin: 10px 0 5px;
            padding-top: 5px;
        }
        .cert-number {
            position: absolute;
            top: 20px;
            left: 20px;
            font-size: 12px;
            color: #7f8c8d;
            background: #f8f9fa;
            padding: 5px 10px;
            border-radius: 5px;
        }
        .qr-code {
            position: absolute;
            bottom: 20px;
            left: 20px;
            font-size: 10px;
            color: #7f8c8d;
        }
        .decoration {
            position: absolute;
            width: 100px;
            height: 100px;
            opacity: 0.1;
        }
        .decoration-tl { top: 20px; right: 20px; }
        .decoration-br { bottom: 20px; left: 20px; }
    </style>
</head>
<body>
    <div class="certificate">
        <div class="cert-number">מס' תעודה: ${cert.certificate_id}</div>
        
        <div class="decoration decoration-tl">🏆</div>
        <div class="decoration decoration-br">✨</div>

        <div class="header">
            <div class="logo">
                <img src="${cert.logo_asset}" alt="לוגו מרכז נופך" style="width: 100%; height: 100%; object-fit: contain;">
            </div>
            <h1>תעודת סיום קורס</h1>
            <div class="subtitle">מרכז נופך - להדרכה, ליווי וצמיחה רוחנית</div>
        </div>

        <div class="content">
            <p class="details">בזאת מאשר/ת כי</p>
            <div class="student-name">${cert.student_full_name}</div>
            <p class="details">ת.ז: ${cert.national_id}</p>
            
            <p class="details">השתתף/ה והשלים/ה בהצלחה את הקורס</p>
            <div class="course-name">${cert.course_name}</div>
            
            ${cert.course_period_date ? `
                <p class="details">תאריך הקורס: ${new Date(cert.course_period_date).toLocaleDateString('he-IL')}</p>
            ` : `
                <p class="details">שנת פעילות: ${cert.course_period_year}</p>
            `}
        </div>

        <div class="footer">
            <div class="signature">
                <div class="signature-line">חותמת המרכז</div>
            </div>
            
            <div style="text-align: center;">
                <p class="details">תאריך הנפקה: ${new Date(cert.issue_date).toLocaleDateString('he-IL')}</p>
            </div>

            <div class="signature">
                <img src="${cert.manager_signature_asset}" style="width: 80px; height: 40px; object-fit: contain; margin-bottom: 5px;">
                <div class="signature-line">חתימת המנהל</div>
            </div>
        </div>

        <div class="qr-code">
            קוד אימות: ${cert.verification_hash.substring(0, 16)}...
        </div>
    </div>
</body>
</html>`;

        // יצירת Blob והורדה
        const blob = new Blob([certificateHTML], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `תעודה_${cert.student_full_name}_${cert.certificate_id}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        setMessage('✅ קובץ התעודה הורד בהצלחה! פתח בדפדפן והדפס ל-PDF');
    };

    const getStatusBadge = (status) => {
        const badges = {
            draft: { text: 'טיוטה', color: 'bg-gray-500' },
            pending_review: { text: 'ממתין לבדיקה', color: 'bg-yellow-500' },
            approved: { text: 'אושר', color: 'bg-green-500' },
            rejected: { text: 'נדחה', color: 'bg-red-500' }
        };
        const badge = badges[status] || badges.draft;
        return <span className={`${badge.color} text-white px-2 py-1 rounded text-xs font-bold`}>{badge.text}</span>;
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <Award className="w-6 h-6 text-purple-600" />
                            מערכת הפקת תעודות
                        </CardTitle>
                        <Button
                            onClick={() => setShowForm(!showForm)}
                            className="bg-purple-600 hover:bg-purple-700"
                        >
                            <FileText className="w-4 h-4 mr-2" />
                            הפק תעודה חדשה
                        </Button>
                    </div>
                </CardHeader>

                <CardContent>
                    {showForm && (
                        <form onSubmit={handleSubmit} className="space-y-4 mb-6 p-6 bg-purple-50 rounded-lg border-2 border-purple-200">
                            <Alert className="bg-blue-50 border-blue-200">
                                <AlertDescription className="text-blue-900">
                                    💡 <strong>שימו לב:</strong> מלאו את כל השדות בקפידה. התעודה תופק עם מספר ייחודי וקוד אימות.
                                </AlertDescription>
                            </Alert>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="student_full_name">שם מלא של התלמיד/ה *</Label>
                                    <Input
                                        id="student_full_name"
                                        value={formData.student_full_name}
                                        onChange={(e) => setFormData({...formData, student_full_name: e.target.value})}
                                        placeholder="לדוגמה: שרה כהן"
                                        required
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="national_id">מספר תעודת זהות (9 ספרות) *</Label>
                                    <Input
                                        id="national_id"
                                        value={formData.national_id}
                                        onChange={(e) => setFormData({...formData, national_id: e.target.value.replace(/\D/g, '').slice(0, 9)})}
                                        placeholder="123456789"
                                        maxLength={9}
                                        required
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <Label htmlFor="course_name">שם הקורס *</Label>
                                    <Input
                                        id="course_name"
                                        value={formData.course_name}
                                        onChange={(e) => setFormData({...formData, course_name: e.target.value})}
                                        placeholder="לדוגמה: קורס להנחיית קבוצות טיפוליות"
                                        required
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="course_period_date">תאריך הקורס (אופציונלי)</Label>
                                    <Input
                                        id="course_period_date"
                                        type="date"
                                        value={formData.course_period_date}
                                        onChange={(e) => setFormData({...formData, course_period_date: e.target.value})}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="course_period_year">שנת פעילות</Label>
                                    <Input
                                        id="course_period_year"
                                        value={formData.course_period_year}
                                        onChange={(e) => setFormData({...formData, course_period_year: e.target.value})}
                                        placeholder="2025"
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="issue_date">תאריך הנפקת התעודה</Label>
                                    <Input
                                        id="issue_date"
                                        type="date"
                                        value={formData.issue_date}
                                        onChange={(e) => setFormData({...formData, issue_date: e.target.value})}
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <Label htmlFor="notes">הערות נוספות (אופציונלי)</Label>
                                    <Textarea
                                        id="notes"
                                        value={formData.notes}
                                        onChange={(e) => setFormData({...formData, notes: e.target.value})}
                                        placeholder="הערות פנימיות..."
                                        rows={3}
                                    />
                                </div>
                            </div>

                            <div className="flex gap-3 justify-end pt-4">
                                <Button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    variant="outline"
                                    disabled={isLoading}
                                >
                                    ביטול
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={isLoading}
                                    className="bg-purple-600 hover:bg-purple-700"
                                >
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            מפיק...
                                        </>
                                    ) : (
                                        <>
                                            <Award className="w-4 h-4 mr-2" />
                                            הפק תעודה
                                        </>
                                    )}
                                </Button>
                            </div>
                        </form>
                    )}

                    {/* רשימת תעודות */}
                    <div className="space-y-4">
                        <h3 className="font-bold text-lg">תעודות שהופקו ({certificates.length})</h3>
                        
                        {isLoading && !showForm ? (
                            <div className="flex justify-center items-center py-12">
                                <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
                            </div>
                        ) : certificates.length === 0 ? (
                            <div className="text-center py-12 text-gray-500">
                                <Award className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                                <p>אין תעודות שהופקו</p>
                                <p className="text-sm">לחץ על "הפק תעודה חדשה" כדי להתחיל</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {certificates.map((cert) => (
                                    <Card key={cert.id} className="hover:shadow-lg transition-shadow">
                                        <CardContent className="p-4">
                                            <div className="flex items-start justify-between gap-4">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-3 mb-2">
                                                        <FileText className="w-5 h-5 text-purple-600" />
                                                        <h4 className="font-bold text-lg">{cert.student_full_name}</h4>
                                                        {getStatusBadge(cert.status)}
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-2 text-sm text-gray-600">
                                                        <div className="flex items-center gap-2">
                                                            <User className="w-4 h-4" />
                                                            ת.ז: {cert.national_id}
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <FileText className="w-4 h-4" />
                                                            מס': {cert.certificate_id}
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <Award className="w-4 h-4" />
                                                            {cert.course_name}
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <Calendar className="w-4 h-4" />
                                                            {new Date(cert.issue_date).toLocaleDateString('he-IL')}
                                                        </div>
                                                    </div>

                                                    {cert.notes && (
                                                        <p className="text-xs text-gray-500 mt-2 italic">
                                                            {cert.notes}
                                                        </p>
                                                    )}
                                                </div>

                                                <Button
                                                    onClick={() => downloadCertificate(cert)}
                                                    size="sm"
                                                    className="bg-green-600 hover:bg-green-700"
                                                >
                                                    <Download className="w-4 h-4 mr-2" />
                                                    הורד
                                                </Button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}