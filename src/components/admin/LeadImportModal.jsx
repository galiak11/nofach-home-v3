import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
    Upload, Image as ImageIcon, FileSpreadsheet, 
    X, Loader2, CheckCircle, AlertCircle, Users, Trash2, Plus
} from 'lucide-react';
import { motion } from 'framer-motion';

export default function LeadImportModal({ 
    employeeId, 
    employeeName, 
    onClose, 
    onSuccess,
    setMessage,
    setErrorMessage 
}) {
    const [importType, setImportType] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [imageFile, setImageFile] = useState(null);
    const [extractedData, setExtractedData] = useState([]);
    const [mapping, setMapping] = useState({
        full_name: 'full_name',
        phone: 'phone',
        email: 'email'
    });
    const [manualLead, setManualLead] = useState({
        full_name: '',
        phone: '',
        email: '',
        notes: ''
    });
    const [selectedRows, setSelectedRows] = useState(new Set());

    useEffect(() => {
        const handlePaste = (e) => {
            if (importType === 'image') {
                const items = e.clipboardData?.items;
                if (items) {
                    for (let item of items) {
                        if (item.type.indexOf('image') !== -1) {
                            const file = item.getAsFile();
                            setImageFile(file);
                            processImage(file);
                        }
                    }
                }
            }
        };

        document.addEventListener('paste', handlePaste);
        return () => document.removeEventListener('paste', handlePaste);
    }, [importType]);

    const cleanPhoneNumber = (phone) => {
        if (!phone) return '';
        let clean = phone.replace(/[\s\-\(\)]/g, '');
        if (clean.startsWith('972')) {
            clean = '0' + clean.substring(3);
        }
        return clean;
    };

    const cleanEmail = (email) => {
        if (!email) return '';
        return email.trim().replace(/[\s,]/g, '');
    };

    const processImage = async (file) => {
        setIsProcessing(true);
        try {
            const { file_url } = await base44.integrations.Core.UploadFile({ file });
            
            const result = await base44.integrations.Core.InvokeLLM({
                prompt: `
אתה מערכת OCR מתקדמת לזיהוי טבלאות.
התמונה מכילה טבלה או רשימה עם פרטי אנשי קשר (לידים).

עליך לזהות את **כל השורות** בטבלה וחלץ עבור כל שורה:
- שם מלא (full_name)
- מספר טלפון (phone) - נרמל לפורמט ישראלי 10 ספרות, הסר רווחים ומקפים
- כתובת מייל (email) - נקה רווחים וסימנים

חשוב מאוד:
1. זהה את **כל השורות** בטבלה, לא רק את הראשונה!
2. דלג על שורות כותרות (headers)
3. דלג על שורות ריקות שבהן גם שם וגם טלפון חסרים
4. אם טלפון מתחיל ב-972, המר ל-05XXXXXXXX
5. הסר רווחים, מקפים ופסיקים ממספרי טלפון ומיילים

החזר מערך JSON של כל הלידים שזוהו.
                `,
                file_urls: [file_url],
                response_json_schema: {
                    type: "object",
                    properties: {
                        leads: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    full_name: { type: "string" },
                                    phone: { type: "string" },
                                    email: { type: "string" }
                                }
                            }
                        }
                    }
                }
            });

            const cleanedLeads = (result.leads || [])
                .filter(lead => lead.full_name?.trim() && lead.phone?.trim())
                .map((lead) => ({
                    full_name: lead.full_name || '',
                    phone: cleanPhoneNumber(lead.phone),
                    email: cleanEmail(lead.email)
                }));

            setExtractedData(cleanedLeads);
            setSelectedRows(new Set(cleanedLeads.map((_, idx) => idx)));
            
            const skipped = (result.leads?.length || 0) - cleanedLeads.length;
            setMessage?.(`✅ זוהו ${cleanedLeads.length} לידים בתמונה${skipped > 0 ? ` (${skipped} שורות ריקות דולגו)` : ''}. אנא בדוק ותקן לפני ייבוא.`);
        } catch (error) {
            console.error('Error processing image:', error);
            setErrorMessage?.('שגיאה בעיבוד התמונה');
        } finally {
            setIsProcessing(false);
        }
    };

    const processExcelCSV = async (file) => {
        setIsProcessing(true);
        try {
            const text = await file.text();
            const lines = text.split('\n').filter(line => line.trim());
            const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
            
            const data = lines.slice(1)
                .map(line => {
                    const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
                    const row = {};
                    headers.forEach((header, index) => {
                        row[header] = values[index] || '';
                    });
                    return row;
                })
                .filter(row => Object.values(row).some(v => v.trim()));

            setExtractedData(data);
            setSelectedRows(new Set(data.map((_, idx) => idx)));
            setMessage?.(`✅ נטענו ${data.length} שורות מהקובץ`);
        } catch (error) {
            console.error('Error processing file:', error);
            setErrorMessage?.('שגיאה בקריאת הקובץ');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleImport = async () => {
        if (importType === 'manual') {
            if (!manualLead.full_name.trim() || !manualLead.phone.trim()) {
                setErrorMessage?.('שם וטלפון הם שדות חובה');
                return;
            }

            setIsProcessing(true);
            try {
                await base44.entities.NewLead.create({
                    ...manualLead,
                    phone: cleanPhoneNumber(manualLead.phone),
                    email: cleanEmail(manualLead.email),
                    handling_employee_id: employeeId,
                    handling_employee_name: employeeName,
                    status: 'in_progress'
                });
                
                setMessage?.(`✅ הליד נוצר בהצלחה`);
                onSuccess?.();
                onClose();
            } catch (error) {
                console.error('Error creating lead:', error);
                setErrorMessage?.('שגיאה ביצירת הליד');
            } finally {
                setIsProcessing(false);
            }
            return;
        }

        if (!mapping.full_name || !mapping.phone) {
            setErrorMessage?.('נדרש מיפוי של שם מלא וטלפון לפחות');
            return;
        }

        const selectedLeads = extractedData
            .filter((_, idx) => selectedRows.has(idx))
            .map(row => ({
                full_name: row[mapping.full_name] || '',
                phone: cleanPhoneNumber(row[mapping.phone] || ''),
                email: cleanEmail(row[mapping.email] || ''),
                handling_employee_id: employeeId,
                handling_employee_name: employeeName,
                status: 'in_progress'
            }))
            .filter(lead => lead.full_name.trim() && lead.phone.trim());

        if (selectedLeads.length === 0) {
            setErrorMessage?.('לא נבחרו לידים תקינים לייבוא');
            return;
        }

        setIsProcessing(true);
        try {
            await base44.entities.NewLead.bulkCreate(selectedLeads);
            
            setMessage?.(`✅ ${selectedLeads.length} לידים יובאו בהצלחה לעובד ${employeeName}`);
            onSuccess?.();
            onClose();
        } catch (error) {
            console.error('Error importing leads:', error);
            setErrorMessage?.('שגיאה בייבוא הלידים');
        } finally {
            setIsProcessing(false);
        }
    };

    const toggleRowSelection = (index) => {
        setSelectedRows(prev => {
            const newSet = new Set(prev);
            if (newSet.has(index)) {
                newSet.delete(index);
            } else {
                newSet.add(index);
            }
            return newSet;
        });
    };

    const toggleSelectAll = () => {
        if (selectedRows.size === extractedData.length) {
            setSelectedRows(new Set());
        } else {
            setSelectedRows(new Set(extractedData.map((_, idx) => idx)));
        }
    };

    const handleEditRow = (index, field, value) => {
        setExtractedData(prev => {
            const newData = [...prev];
            newData[index] = { ...newData[index], [field]: value };
            return newData;
        });
    };

    const handleDeleteRow = (index) => {
        setExtractedData(prev => prev.filter((_, idx) => idx !== index));
        setSelectedRows(prev => {
            const newSet = new Set([...prev].filter(idx => idx !== index).map(idx => idx > index ? idx - 1 : idx));
            return newSet;
        });
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-[110] flex items-center justify-center p-4" onClick={onClose}>
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="max-w-5xl w-full"
                onClick={(e) => e.stopPropagation()}
            >
                <Card className="max-h-[90vh] overflow-y-auto">
                    <CardHeader className="border-b sticky top-0 bg-white z-10">
                        <div className="flex items-center justify-between">
                            <CardTitle className="flex items-center gap-2">
                                <Users className="w-6 h-6 text-blue-600" />
                                ניהול לידים לעובד: {employeeName}
                            </CardTitle>
                            <Button onClick={onClose} variant="ghost" size="icon">
                                <X className="w-5 h-5" />
                            </Button>
                        </div>
                    </CardHeader>

                    <CardContent className="p-6 space-y-6">
                        {!importType && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <Card 
                                    className="cursor-pointer hover:shadow-lg transition-shadow border-2 hover:border-blue-500"
                                    onClick={() => setImportType('manual')}
                                >
                                    <CardContent className="p-6 text-center">
                                        <Users className="w-12 h-12 mx-auto mb-3 text-green-600" />
                                        <h3 className="font-bold mb-2">הזנה ידנית</h3>
                                        <p className="text-sm text-gray-600">הוסף ליד חדש באופן ידני</p>
                                    </CardContent>
                                </Card>

                                <Card 
                                    className="cursor-pointer hover:shadow-lg transition-shadow border-2 hover:border-blue-500"
                                    onClick={() => setImportType('image')}
                                >
                                    <CardContent className="p-6 text-center">
                                        <ImageIcon className="w-12 h-12 mx-auto mb-3 text-purple-600" />
                                        <h3 className="font-bold mb-2">קליטה מתמונה</h3>
                                        <p className="text-sm text-gray-600">Ctrl+V או העלה תמונת טבלה</p>
                                    </CardContent>
                                </Card>

                                <Card 
                                    className="cursor-pointer hover:shadow-lg transition-shadow border-2 hover:border-blue-500"
                                    onClick={() => setImportType('excel')}
                                >
                                    <CardContent className="p-6 text-center">
                                        <FileSpreadsheet className="w-12 h-12 mx-auto mb-3 text-orange-600" />
                                        <h3 className="font-bold mb-2">ייבוא מאקסל/CSV</h3>
                                        <p className="text-sm text-gray-600">העלה קובץ טבלה</p>
                                    </CardContent>
                                </Card>
                            </div>
                        )}

                        {importType === 'manual' && (
                            <div className="space-y-4">
                                <Button onClick={() => setImportType(null)} variant="outline" size="sm">
                                    ← חזרה
                                </Button>
                                
                                <Card className="bg-gray-50">
                                    <CardContent className="p-4 space-y-3">
                                        <div>
                                            <Label htmlFor="manual-name">שם מלא *</Label>
                                            <Input
                                                id="manual-name"
                                                value={manualLead.full_name}
                                                onChange={(e) => setManualLead({...manualLead, full_name: e.target.value})}
                                                placeholder="שם מלא"
                                            />
                                        </div>

                                        <div>
                                            <Label htmlFor="manual-phone">טלפון *</Label>
                                            <Input
                                                id="manual-phone"
                                                value={manualLead.phone}
                                                onChange={(e) => setManualLead({...manualLead, phone: e.target.value})}
                                                placeholder="050-1234567"
                                            />
                                        </div>

                                        <div>
                                            <Label htmlFor="manual-email">מייל (אופציונלי)</Label>
                                            <Input
                                                id="manual-email"
                                                type="email"
                                                value={manualLead.email}
                                                onChange={(e) => setManualLead({...manualLead, email: e.target.value})}
                                                placeholder="email@example.com"
                                            />
                                        </div>

                                        <div>
                                            <Label htmlFor="manual-notes">הערה / מקור ליד (אופציונלי)</Label>
                                            <Input
                                                id="manual-notes"
                                                value={manualLead.notes}
                                                onChange={(e) => setManualLead({...manualLead, notes: e.target.value})}
                                                placeholder="מקור או הערות..."
                                            />
                                        </div>

                                        <Button
                                            onClick={handleImport}
                                            disabled={isProcessing}
                                            className="w-full bg-green-600 hover:bg-green-700"
                                        >
                                            {isProcessing ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                    יוצר ליד...
                                                </>
                                            ) : (
                                                <>
                                                    <CheckCircle className="w-4 h-4 mr-2" />
                                                    צור ליד
                                                </>
                                            )}
                                        </Button>
                                    </CardContent>
                                </Card>
                            </div>
                        )}

                        {importType === 'image' && (
                            <div className="space-y-4">
                                <Button onClick={() => setImportType(null)} variant="outline" size="sm">
                                    ← חזרה
                                </Button>

                                <Alert className="bg-blue-50 border-blue-200">
                                    <ImageIcon className="w-4 h-4 text-blue-600" />
                                    <AlertDescription>
                                        <div className="font-bold mb-1">הדבק או העלה תמונה</div>
                                        <div className="text-sm">
                                            • לחץ Ctrl+V להדביק תמונה<br/>
                                            • או לחץ על הכפתור למטה להעלות קובץ
                                        </div>
                                    </AlertDescription>
                                </Alert>

                                <Input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                            setImageFile(file);
                                            processImage(file);
                                        }
                                    }}
                                />

                                {isProcessing && (
                                    <div className="text-center py-8">
                                        <Loader2 className="w-12 h-12 animate-spin mx-auto text-blue-600 mb-2" />
                                        <p>מעבד תמונה וזיהוי כל הלידים...</p>
                                    </div>
                                )}

                                {extractedData.length > 0 && !isProcessing && (
                                    <div className="space-y-4">
                                        <div className="bg-white rounded-lg border">
                                            <div className="flex items-center justify-between p-3 bg-gray-50 border-b">
                                                <div className="flex items-center gap-2">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedRows.size === extractedData.length && extractedData.length > 0}
                                                        onChange={toggleSelectAll}
                                                        className="w-4 h-4 rounded"
                                                    />
                                                    <span className="font-semibold">
                                                        נבחרו {selectedRows.size} מתוך {extractedData.length} לידים
                                                    </span>
                                                </div>
                                                <Button
                                                    onClick={() => {
                                                        const newRow = { full_name: '', phone: '', email: '' };
                                                        setExtractedData([...extractedData, newRow]);
                                                        setSelectedRows(prev => new Set([...prev, extractedData.length]));
                                                    }}
                                                    variant="outline"
                                                    size="sm"
                                                >
                                                    <Plus className="w-4 h-4 mr-2" />
                                                    הוסף שורה
                                                </Button>
                                            </div>

                                            <div className="overflow-x-auto max-h-96 overflow-y-auto">
                                                <table className="min-w-full divide-y divide-gray-200">
                                                    <thead className="bg-gray-50 sticky top-0">
                                                        <tr>
                                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">✓</th>
                                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">#</th>
                                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">שם מלא</th>
                                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">טלפון</th>
                                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">מייל</th>
                                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">פעולות</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="bg-white divide-y divide-gray-200">
                                                        {extractedData.map((row, idx) => (
                                                            <tr key={idx} className={selectedRows.has(idx) ? 'bg-blue-50' : ''}>
                                                                <td className="px-4 py-2">
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={selectedRows.has(idx)}
                                                                        onChange={() => toggleRowSelection(idx)}
                                                                        className="w-4 h-4 rounded"
                                                                    />
                                                                </td>
                                                                <td className="px-4 py-2 text-sm text-gray-500">{idx + 1}</td>
                                                                <td className="px-4 py-2">
                                                                    <Input
                                                                        value={row.full_name || ''}
                                                                        onChange={(e) => handleEditRow(idx, 'full_name', e.target.value)}
                                                                        className="text-sm"
                                                                    />
                                                                </td>
                                                                <td className="px-4 py-2">
                                                                    <Input
                                                                        value={row.phone || ''}
                                                                        onChange={(e) => handleEditRow(idx, 'phone', e.target.value)}
                                                                        className="text-sm"
                                                                    />
                                                                </td>
                                                                <td className="px-4 py-2">
                                                                    <Input
                                                                        value={row.email || ''}
                                                                        onChange={(e) => handleEditRow(idx, 'email', e.target.value)}
                                                                        className="text-sm"
                                                                    />
                                                                </td>
                                                                <td className="px-4 py-2">
                                                                    <Button
                                                                        onClick={() => handleDeleteRow(idx)}
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        className="text-red-600"
                                                                    >
                                                                        <Trash2 className="w-4 h-4" />
                                                                    </Button>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>

                                        <Button
                                            onClick={handleImport}
                                            disabled={isProcessing || selectedRows.size === 0}
                                            className="w-full bg-green-600 hover:bg-green-700"
                                        >
                                            {isProcessing ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                    מייבא...
                                                </>
                                            ) : (
                                                <>
                                                    <Upload className="w-4 h-4 mr-2" />
                                                    צור {selectedRows.size} לידים
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                )}
                            </div>
                        )}

                        {importType === 'excel' && (
                            <div className="space-y-4">
                                <Button onClick={() => setImportType(null)} variant="outline" size="sm">
                                    ← חזרה
                                </Button>

                                <Input
                                    type="file"
                                    accept=".csv,.xlsx,.xls"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) processExcelCSV(file);
                                    }}
                                />

                                {isProcessing && (
                                    <div className="text-center py-8">
                                        <Loader2 className="w-12 h-12 animate-spin mx-auto text-blue-600 mb-2" />
                                        <p>מעבד קובץ...</p>
                                    </div>
                                )}

                                {extractedData.length > 0 && !isProcessing && (
                                    <div className="space-y-4">
                                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                                            <h4 className="font-semibold mb-3">מיפוי שדות</h4>
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                                <div>
                                                    <Label>שדה "שם מלא" (חובה)</Label>
                                                    <select
                                                        value={mapping.full_name}
                                                        onChange={(e) => setMapping({...mapping, full_name: e.target.value})}
                                                        className="w-full border rounded px-3 py-2"
                                                    >
                                                        <option value="">בחר עמודה...</option>
                                                        {Object.keys(extractedData[0] || {}).map(col => (
                                                            <option key={col} value={col}>{col}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div>
                                                    <Label>שדה "טלפון" (חובה)</Label>
                                                    <select
                                                        value={mapping.phone}
                                                        onChange={(e) => setMapping({...mapping, phone: e.target.value})}
                                                        className="w-full border rounded px-3 py-2"
                                                    >
                                                        <option value="">בחר עמודה...</option>
                                                        {Object.keys(extractedData[0] || {}).map(col => (
                                                            <option key={col} value={col}>{col}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div>
                                                    <Label>שדה "מייל" (אופציונלי)</Label>
                                                    <select
                                                        value={mapping.email}
                                                        onChange={(e) => setMapping({...mapping, email: e.target.value})}
                                                        className="w-full border rounded px-3 py-2"
                                                    >
                                                        <option value="">בחר עמודה...</option>
                                                        {Object.keys(extractedData[0] || {}).map(col => (
                                                            <option key={col} value={col}>{col}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="bg-white rounded-lg border">
                                            <div className="flex items-center justify-between p-3 bg-gray-50 border-b">
                                                <div className="flex items-center gap-2">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedRows.size === extractedData.length && extractedData.length > 0}
                                                        onChange={toggleSelectAll}
                                                        className="w-4 h-4 rounded"
                                                    />
                                                    <span className="font-semibold">
                                                        נבחרו {selectedRows.size} מתוך {extractedData.length} שורות
                                                    </span>
                                                </div>
                                                <Button
                                                    onClick={() => {
                                                        const newRow = Object.keys(extractedData[0] || {}).reduce((acc, key) => ({ ...acc, [key]: '' }), {});
                                                        setExtractedData([...extractedData, newRow]);
                                                        setSelectedRows(prev => new Set([...prev, extractedData.length]));
                                                    }}
                                                    variant="outline"
                                                    size="sm"
                                                >
                                                    <Plus className="w-4 h-4 mr-2" />
                                                    הוסף שורה
                                                </Button>
                                            </div>

                                            <div className="overflow-x-auto max-h-96 overflow-y-auto">
                                                <table className="min-w-full divide-y divide-gray-200">
                                                    <thead className="bg-gray-50 sticky top-0">
                                                        <tr>
                                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">✓</th>
                                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">#</th>
                                                            {Object.keys(extractedData[0] || {}).map(header => (
                                                                <th key={header} className="px-4 py-3 text-right text-xs font-medium text-gray-500">
                                                                    {header}
                                                                </th>
                                                            ))}
                                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">פעולות</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="bg-white divide-y divide-gray-200">
                                                        {extractedData.map((row, idx) => (
                                                            <tr key={idx} className={selectedRows.has(idx) ? 'bg-blue-50' : ''}>
                                                                <td className="px-4 py-2">
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={selectedRows.has(idx)}
                                                                        onChange={() => toggleRowSelection(idx)}
                                                                        className="w-4 h-4 rounded"
                                                                    />
                                                                </td>
                                                                <td className="px-4 py-2 text-sm text-gray-500">{idx + 1}</td>
                                                                {Object.entries(row).map(([key, value], cellIdx) => (
                                                                    <td key={cellIdx} className="px-4 py-2">
                                                                        <Input
                                                                            value={value || ''}
                                                                            onChange={(e) => {
                                                                                setExtractedData(prev => {
                                                                                    const newData = [...prev];
                                                                                    newData[idx] = { ...newData[idx], [key]: e.target.value };
                                                                                    return newData;
                                                                                });
                                                                            }}
                                                                            className="text-sm"
                                                                        />
                                                                    </td>
                                                                ))}
                                                                <td className="px-4 py-2">
                                                                    <Button
                                                                        onClick={() => handleDeleteRow(idx)}
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        className="text-red-600"
                                                                    >
                                                                        <Trash2 className="w-4 h-4" />
                                                                    </Button>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>

                                        <Button
                                            onClick={handleImport}
                                            disabled={isProcessing || selectedRows.size === 0}
                                            className="w-full bg-green-600 hover:bg-green-700"
                                        >
                                            {isProcessing ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                    מייבא...
                                                </>
                                            ) : (
                                                <>
                                                    <Upload className="w-4 h-4 mr-2" />
                                                    צור {selectedRows.size} לידים
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                )}
                            </div>
                        )}

                        {importType === 'excel' && (
                            <div className="space-y-4">
                                <Button onClick={() => setImportType(null)} variant="outline" size="sm">
                                    ← חזרה
                                </Button>

                                <Input
                                    type="file"
                                    accept=".csv,.xlsx,.xls"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) processExcelCSV(file);
                                    }}
                                />

                                {isProcessing && (
                                    <div className="text-center py-8">
                                        <Loader2 className="w-12 h-12 animate-spin mx-auto text-blue-600 mb-2" />
                                        <p>מעבד קובץ...</p>
                                    </div>
                                )}

                                {extractedData.length > 0 && !isProcessing && (
                                    <div className="space-y-4">
                                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                                            <h4 className="font-semibold mb-3">מיפוי שדות</h4>
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                                <div>
                                                    <Label>שדה "שם מלא" (חובה)</Label>
                                                    <select
                                                        value={mapping.full_name}
                                                        onChange={(e) => setMapping({...mapping, full_name: e.target.value})}
                                                        className="w-full border rounded px-3 py-2"
                                                    >
                                                        <option value="">בחר עמודה...</option>
                                                        {Object.keys(extractedData[0] || {}).map(col => (
                                                            <option key={col} value={col}>{col}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div>
                                                    <Label>שדה "טלפון" (חובה)</Label>
                                                    <select
                                                        value={mapping.phone}
                                                        onChange={(e) => setMapping({...mapping, phone: e.target.value})}
                                                        className="w-full border rounded px-3 py-2"
                                                    >
                                                        <option value="">בחר עמודה...</option>
                                                        {Object.keys(extractedData[0] || {}).map(col => (
                                                            <option key={col} value={col}>{col}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div>
                                                    <Label>שדה "מייל" (אופציונלי)</Label>
                                                    <select
                                                        value={mapping.email}
                                                        onChange={(e) => setMapping({...mapping, email: e.target.value})}
                                                        className="w-full border rounded px-3 py-2"
                                                    >
                                                        <option value="">בחר עמודה...</option>
                                                        {Object.keys(extractedData[0] || {}).map(col => (
                                                            <option key={col} value={col}>{col}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="bg-white rounded-lg border">
                                            <div className="flex items-center justify-between p-3 bg-gray-50 border-b">
                                                <div className="flex items-center gap-2">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedRows.size === extractedData.length && extractedData.length > 0}
                                                        onChange={toggleSelectAll}
                                                        className="w-4 h-4 rounded"
                                                    />
                                                    <span className="font-semibold">
                                                        נבחרו {selectedRows.size} מתוך {extractedData.length} שורות
                                                    </span>
                                                </div>
                                                <Button
                                                    onClick={() => {
                                                        const newRow = Object.keys(extractedData[0] || {}).reduce((acc, key) => ({ ...acc, [key]: '' }), {});
                                                        setExtractedData([...extractedData, newRow]);
                                                        setSelectedRows(prev => new Set([...prev, extractedData.length]));
                                                    }}
                                                    variant="outline"
                                                    size="sm"
                                                >
                                                    <Plus className="w-4 h-4 mr-2" />
                                                    הוסף שורה
                                                </Button>
                                            </div>

                                            <div className="overflow-x-auto max-h-96 overflow-y-auto">
                                                <table className="min-w-full divide-y divide-gray-200">
                                                    <thead className="bg-gray-50 sticky top-0">
                                                        <tr>
                                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">✓</th>
                                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">#</th>
                                                            {Object.keys(extractedData[0] || {}).map(header => (
                                                                <th key={header} className="px-4 py-3 text-right text-xs font-medium text-gray-500">
                                                                    {header}
                                                                </th>
                                                            ))}
                                                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">פעולות</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="bg-white divide-y divide-gray-200">
                                                        {extractedData.map((row, idx) => (
                                                            <tr key={idx} className={selectedRows.has(idx) ? 'bg-blue-50' : ''}>
                                                                <td className="px-4 py-2">
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={selectedRows.has(idx)}
                                                                        onChange={() => toggleRowSelection(idx)}
                                                                        className="w-4 h-4 rounded"
                                                                    />
                                                                </td>
                                                                <td className="px-4 py-2 text-sm text-gray-500">{idx + 1}</td>
                                                                {Object.entries(row).map(([key, value], cellIdx) => (
                                                                    <td key={cellIdx} className="px-4 py-2">
                                                                        <Input
                                                                            value={value || ''}
                                                                            onChange={(e) => {
                                                                                setExtractedData(prev => {
                                                                                    const newData = [...prev];
                                                                                    newData[idx] = { ...newData[idx], [key]: e.target.value };
                                                                                    return newData;
                                                                                });
                                                                            }}
                                                                            className="text-sm"
                                                                        />
                                                                    </td>
                                                                ))}
                                                                <td className="px-4 py-2">
                                                                    <Button
                                                                        onClick={() => handleDeleteRow(idx)}
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        className="text-red-600"
                                                                    >
                                                                        <Trash2 className="w-4 h-4" />
                                                                    </Button>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>

                                        <Button
                                            onClick={handleImport}
                                            disabled={isProcessing || !mapping.full_name || !mapping.phone || selectedRows.size === 0}
                                            className="w-full bg-green-600 hover:bg-green-700"
                                        >
                                            {isProcessing ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                    מייבא...
                                                </>
                                            ) : (
                                                <>
                                                    <Upload className="w-4 h-4 mr-2" />
                                                    צור {selectedRows.size} לידים
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    );
}