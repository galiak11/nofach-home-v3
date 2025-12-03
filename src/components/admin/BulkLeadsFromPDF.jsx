import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
    Upload, FileText, Loader2, CheckCircle, AlertTriangle,
    Download, Users, Phone, Mail, Plus, X, Trash2, History, FolderPlus
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function BulkLeadsFromPDF({ setMessage, setErrorMessage, clearMessages }) {
    const [isProcessing, setIsProcessing] = useState(false);
    const [uploadedFiles, setUploadedFiles] = useState([]);
    const [extractedLeads, setExtractedLeads] = useState([]);
    const [processingProgress, setProcessingProgress] = useState('');
    const [isImporting, setIsImporting] = useState(false);
    const [selectedLeads, setSelectedLeads] = useState([]);
    const [importNotes, setImportNotes] = useState('');
    const [processingStartTime, setProcessingStartTime] = useState(null);

    const handleFileUpload = async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        const pdfFiles = files.filter(f => f.type === 'application/pdf');
        if (pdfFiles.length === 0) {
            setErrorMessage('❌ יש להעלות קבצי PDF בלבד');
            return;
        }

        const oversizedFiles = pdfFiles.filter(f => f.size > 50 * 1024 * 1024);
        if (oversizedFiles.length > 0) {
            setErrorMessage(`❌ הקבצים הבאים גדולים מ-50MB: ${oversizedFiles.map(f => f.name).join(', ')}`);
            return;
        }

        setUploadedFiles(pdfFiles);
        await processMultiplePDFs(pdfFiles);
    };

    const processMultiplePDFs = async (files) => {
        try {
            setIsProcessing(true);
            clearMessages();
            setExtractedLeads([]);
            setProcessingStartTime(Date.now());

            let allLeads = [];
            let totalPages = 0;

            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                setProcessingProgress(`מעבד קובץ ${i + 1}/${files.length}: ${file.name}...`);

                const fileResponse = await base44.integrations.Core.UploadFile({ file });
                const file_url = fileResponse.file_url;

                const prompt = `
אתה מערכת OCR מתקדמת. קיבלת קובץ PDF עם תמונות WhatsApp של לידים.
כל דף מכיל תמונת מסך של הודעה עם פרטי ליד (שם מלא, טלפון, אימייל).

עליך לעבור על **כל הדפים** ולחלץ מכל דף את פרטי הליד.

החזר JSON עם מערך של כל הלידים:

{
  "leads": [
    {
      "full_name": "שם מלא",
      "phone": "מספר טלפון ישראלי (10 ספרות, פורמט: 052XXXXXXX)",
      "email": "כתובת אימייל תקינה",
      "page_number": מספר הדף,
      "confidence": 0.0-1.0
    }
  ],
  "total_leads": מספר כולל של לידים שנמצאו,
  "pages_processed": מספר דפים שעובדו
}

חשוב:
- עבור על **כל הדפים** בקובץ
- טלפון: נרמל ל-10 ספרות (052XXXXXXX), הסר רווחים/מקפים
- אימייל: ודא שזו כתובת תקינה
- דלג על דפים ריקים או לא רלוונטיים
- confidence: דרגת ביטחון בזיהוי (0-1)

החזר רק JSON תקני, ללא טקסט נוסף.
`;

                const ocrResponse = await base44.integrations.Core.InvokeLLM({
                    prompt,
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
                                        email: { type: "string" },
                                        page_number: { type: "number" },
                                        confidence: { type: "number" }
                                    }
                                }
                            },
                            total_leads: { type: "number" },
                            pages_processed: { type: "number" }
                        }
                    }
                });

                if (ocrResponse.leads && ocrResponse.leads.length > 0) {
                    const leadsWithSource = ocrResponse.leads.map(lead => ({
                        ...lead,
                        source_file: file.name
                    }));
                    allLeads.push(...leadsWithSource);
                    totalPages += ocrResponse.pages_processed || 0;
                }
            }

            if (allLeads.length === 0) {
                setErrorMessage('❌ לא נמצאו לידים בקבצים. ייתכן שהקבצים לא מכילים תמונות ברורות של פרטי לקוחות.');
                return;
            }

            const uniqueLeads = [];
            const seenPhones = new Set();
            
            for (const lead of allLeads) {
                const normalizedPhone = lead.phone?.replace(/[\s\-\(\)]/g, '');
                if (!seenPhones.has(normalizedPhone)) {
                    seenPhones.add(normalizedPhone);
                    uniqueLeads.push(lead);
                }
            }

            const duplicatesRemoved = allLeads.length - uniqueLeads.length;

            setExtractedLeads(uniqueLeads);
            setSelectedLeads(uniqueLeads.map((_, idx) => idx));
            
            let successMsg = `✅ כל הקבצים פוענחו בהצלחה!\n\n`;
            successMsg += `📁 ${files.length} קבצים עובדו\n`;
            successMsg += `📊 נמצאו ${allLeads.length} לידים\n`;
            successMsg += `📄 עובדו ${totalPages} דפים\n`;
            
            if (duplicatesRemoved > 0) {
                successMsg += `🗑️ הוסרו ${duplicatesRemoved} כפילויות (לפי טלפון)\n`;
            }
            
            successMsg += `✅ ${uniqueLeads.length} לידים ייחודיים זמינים\n\n💡 אנא בדוק את הנתונים ותקן במידת הצורך לפני ייבוא למערכת.`;
            
            setMessage(successMsg);

        } catch (error) {
            console.error('OCR Error:', error);
            setErrorMessage(`❌ שגיאה בפענוח הקבצים: ${error.message || 'נסה שוב'}`);
        } finally {
            setIsProcessing(false);
            setProcessingProgress('');
        }
    };

    const handleImportToLeads = async () => {
        if (selectedLeads.length === 0) {
            setErrorMessage('⚠️ יש לבחור לפחות ליד אחד לייבוא');
            return;
        }

        try {
            setIsImporting(true);
            clearMessages();

            const existingLeads = await base44.entities.NewLead.list();
            const existingPhones = new Set(existingLeads.map(l => l.phone?.replace(/[\s\-\(\)]/g, '')));

            const leadsToImport = selectedLeads.map(idx => extractedLeads[idx]);
            const newLeads = [];
            const duplicatesInSystem = [];

            for (const lead of leadsToImport) {
                if (!lead.full_name || !lead.phone) continue;

                const normalizedPhone = lead.phone.replace(/[\s\-\(\)]/g, '');
                
                if (existingPhones.has(normalizedPhone)) {
                    duplicatesInSystem.push(lead);
                    continue;
                }

                const leadData = {
                    full_name: lead.full_name,
                    phone: lead.phone,
                    email: lead.email || '',
                    interested_in: 'קורס חינם',
                    conversation_summary: `ליד שנקלט אוטומטית מקובץ PDF - ${lead.source_file}, דף ${lead.page_number}`,
                    status: 'in_progress',
                    notes: `📄 נקלט מקובץ: ${lead.source_file}\n📊 ביטחון זיהוי: ${Math.round(lead.confidence * 100)}%\n📑 מקור: דף ${lead.page_number}`,
                    handling_employee_id: 'admin_system',
                    handling_employee_name: 'מנהל מערכת',
                    callback_ack: true
                };

                newLeads.push(leadData);
            }

            if (newLeads.length > 0) {
                await base44.entities.NewLead.bulkCreate(newLeads);
            }

            const processingTime = processingStartTime 
                ? Math.round((Date.now() - processingStartTime) / 1000) 
                : 0;

            const fileNames = uploadedFiles.map(f => f.name).join(', ');

            await base44.entities.BulkLeadImport.create({
                file_name: `מאוחד: ${fileNames}`,
                file_size_mb: parseFloat((uploadedFiles.reduce((acc, f) => acc + f.size, 0) / 1024 / 1024).toFixed(2)),
                total_pages: Math.max(...extractedLeads.map(l => l.page_number || 0)),
                total_leads_found: extractedLeads.length,
                leads_imported: newLeads.length,
                leads_data: JSON.stringify(extractedLeads),
                import_status: 'completed',
                processing_time_seconds: processingTime,
                notes: importNotes || `ייבוא מרוכז מ-${uploadedFiles.length} קבצים - ${newLeads.length} לידים יובאו למערכת`,
                imported_by: 'מנהל מערכת'
            });

            let resultMsg = `✅ תהליך הייבוא הושלם!\n\n`;
            resultMsg += `📁 ${uploadedFiles.length} קבצים עובדו\n`;
            
            if (newLeads.length > 0) {
                resultMsg += `📥 ${newLeads.length} לידים חדשים יובאו למערכת\n`;
            }
            
            if (duplicatesInSystem.length > 0) {
                resultMsg += `⚠️ ${duplicatesInSystem.length} לידים לא יובאו - כבר קיימים במערכת (לפי טלפון)\n`;
            }
            
            resultMsg += `\n💾 הנתונים נשמרו במערכת הפנימית (גיבוי סטטוסים)\n📋 הלידים זמינים תחת "לידים חדשים"`;
            
            setMessage(resultMsg);
            
            setUploadedFiles([]);
            setExtractedLeads([]);
            setSelectedLeads([]);
            setImportNotes('');

        } catch (error) {
            console.error('Import Error:', error);
            setErrorMessage(`❌ שגיאה בייבוא הלידים: ${error.message || 'נסה שוב'}`);
        } finally {
            setIsImporting(false);
        }
    };

    const toggleLeadSelection = (index) => {
        setSelectedLeads(prev =>
            prev.includes(index)
                ? prev.filter(i => i !== index)
                : [...prev, index]
        );
    };

    const selectAll = () => {
        setSelectedLeads(extractedLeads.map((_, idx) => idx));
    };

    const deselectAll = () => {
        setSelectedLeads([]);
    };

    const deleteLead = (index) => {
        if (!window.confirm('❌ האם אתה בטוח שברצונך למחוק ליד זה מהרשימה?')) {
            return;
        }

        setExtractedLeads(prev => prev.filter((_, i) => i !== index));
        setSelectedLeads(prev => {
            const newSelected = prev.filter(i => i !== index).map(i => i > index ? i - 1 : i);
            return newSelected;
        });
        
        setMessage('✅ הליד נמחק מהרשימה');
    };

    const exportToCSV = () => {
        const csvHeader = 'שם מלא,טלפון,מייל,דף,ביטחון,קובץ מקור\n';
        const csvRows = extractedLeads.map(lead =>
            `"${lead.full_name}","${lead.phone}","${lead.email || ''}",${lead.page_number},${Math.round(lead.confidence * 100)}%,"${lead.source_file || ''}"`
        ).join('\n');
        
        const csv = csvHeader + csvRows;
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `leads_merged_${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        
        setMessage('✅ הקובץ המאוחד יוצא בהצלחה!');
    };

    const handleClearFiles = () => {
        setUploadedFiles([]);
        setExtractedLeads([]);
        setSelectedLeads([]);
        setImportNotes('');
        clearMessages();
    };

    const removeFile = (index) => {
        setUploadedFiles(prev => prev.filter((_, i) => i !== index));
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="flex items-center gap-2">
                                <FolderPlus className="w-6 h-6 text-purple-600" />
                                קליטת לידים מרוכזת מ-PDF (מספר קבצים)
                            </CardTitle>
                            <p className="text-sm text-gray-600 mt-2">
                                <strong className="text-purple-700">⚡ ניתן לבחור מספר קבצים בבת אחת!</strong> המערכת תרכז אותם לקובץ אחד
                            </p>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {uploadedFiles.length === 0 ? (
                        <label className="flex flex-col items-center justify-center p-8 border-2 border-purple-300 border-dashed rounded-lg cursor-pointer hover:bg-purple-50 transition-colors bg-gradient-to-br from-purple-50 to-blue-50">
                            <FolderPlus className="w-16 h-16 text-purple-600 mb-4 animate-bounce" />
                            <span className="text-xl text-purple-900 font-bold mb-2">
                                📁 לחץ לבחירת מספר קבצי PDF
                            </span>
                            <div className="bg-white rounded-lg p-4 border-2 border-purple-200 mb-3">
                                <p className="text-lg text-purple-700 font-semibold text-center mb-1">
                                    ✨ בחירה מרובה זמינה!
                                </p>
                                <p className="text-sm text-purple-600 text-center">
                                    בחר מספר קבצים בבת אחת והמערכת תרכז הכל
                                </p>
                            </div>
                            <span className="text-sm text-gray-600">
                                תומך במספר קבצי PDF (עד 50MB לקובץ)
                            </span>
                            <input
                                type="file"
                                accept="application/pdf"
                                onChange={handleFileUpload}
                                className="hidden"
                                multiple
                            />
                        </label>
                    ) : (
                        <div className="space-y-4">
                            <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                                <div className="flex items-center justify-between mb-3">
                                    <h4 className="font-semibold text-purple-900 flex items-center gap-2">
                                        <FileText className="w-5 h-5" />
                                        קבצים שהועלו ({uploadedFiles.length})
                                    </h4>
                                    {!isProcessing && (
                                        <Button
                                            onClick={handleClearFiles}
                                            variant="ghost"
                                            size="sm"
                                            className="text-red-600 hover:text-red-700"
                                        >
                                            <X className="w-5 h-5 ml-1" />
                                            נקה הכל
                                        </Button>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    {uploadedFiles.map((file, index) => (
                                        <div
                                            key={index}
                                            className="flex items-center justify-between p-3 bg-white rounded border border-purple-200"
                                        >
                                            <div className="flex items-center gap-2">
                                                <FileText className="w-5 h-5 text-purple-600" />
                                                <div>
                                                    <p className="font-medium text-gray-900">{file.name}</p>
                                                    <p className="text-xs text-gray-600">
                                                        {(file.size / 1024 / 1024).toFixed(2)} MB
                                                    </p>
                                                </div>
                                            </div>
                                            {!isProcessing && (
                                                <Button
                                                    onClick={() => removeFile(index)}
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-red-600"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {isProcessing && (
                                <div className="flex flex-col items-center gap-3 p-6 bg-blue-50 rounded-lg">
                                    <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
                                    <p className="text-blue-700 font-medium text-center">
                                        {processingProgress}
                                    </p>
                                    <p className="text-sm text-blue-600">
                                        ⏰ זה עשוי לקחת מספר דקות...
                                    </p>
                                </div>
                            )}

                            {extractedLeads.length > 0 && !isProcessing && (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200">
                                        <div className="flex items-center gap-2">
                                            <CheckCircle className="w-6 h-6 text-green-600" />
                                            <div>
                                                <p className="font-semibold text-green-900">
                                                    פענוח הושלם בהצלחה!
                                                </p>
                                                <p className="text-sm text-green-700">
                                                    {extractedLeads.length} לידים ייחודיים מ-{uploadedFiles.length} קבצים
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <Label htmlFor="import-notes">
                                            📝 הערות על הייבוא (אופציונלי)
                                        </Label>
                                        <Textarea
                                            id="import-notes"
                                            value={importNotes}
                                            onChange={(e) => setImportNotes(e.target.value)}
                                            placeholder="הערות למעקב..."
                                            rows={2}
                                            className="mt-2"
                                        />
                                    </div>

                                    <div className="flex flex-wrap gap-3">
                                        <Button
                                            onClick={exportToCSV}
                                            variant="outline"
                                            className="text-blue-600 border-blue-300 hover:bg-blue-50"
                                        >
                                            <Download className="w-4 h-4 ml-2" />
                                            ייצוא מאוחד ל-CSV
                                        </Button>
                                        <Button
                                            onClick={handleImportToLeads}
                                            disabled={selectedLeads.length === 0 || isImporting}
                                            className="bg-green-600 hover:bg-green-700"
                                        >
                                            {isImporting ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                                                    מייבא...
                                                </>
                                            ) : (
                                                <>
                                                    <Plus className="w-4 h-4 ml-2" />
                                                    ייבא {selectedLeads.length} לידים + שמור
                                                </>
                                            )}
                                        </Button>
                                    </div>

                                    <div className="flex gap-2">
                                        <Button onClick={selectAll} variant="outline" size="sm">
                                            <CheckCircle className="w-4 h-4 ml-2" />
                                            בחר הכל
                                        </Button>
                                        <Button onClick={deselectAll} variant="outline" size="sm">
                                            <X className="w-4 h-4 ml-2" />
                                            בטל בחירה
                                        </Button>
                                        <Badge variant="secondary" className="flex items-center gap-2">
                                            <Users className="w-4 h-4" />
                                            נבחרו: {selectedLeads.length} / {extractedLeads.length}
                                        </Badge>
                                    </div>

                                    <div className="bg-white rounded-lg shadow overflow-hidden">
                                        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
                                            <table className="min-w-full divide-y divide-gray-200">
                                                <thead className="bg-gray-50 sticky top-0 z-10">
                                                    <tr>
                                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                                                            <input
                                                                type="checkbox"
                                                                checked={selectedLeads.length === extractedLeads.length && extractedLeads.length > 0}
                                                                onChange={(e) => e.target.checked ? selectAll() : deselectAll()}
                                                                className="rounded"
                                                            />
                                                        </th>
                                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">#</th>
                                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">שם מלא</th>
                                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">טלפון</th>
                                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">מייל</th>
                                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">קובץ מקור</th>
                                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">דף</th>
                                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">ביטחון</th>
                                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">פעולות</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="bg-white divide-y divide-gray-200">
                                                    {extractedLeads.map((lead, index) => (
                                                        <motion.tr
                                                            key={index}
                                                            initial={{ opacity: 0 }}
                                                            animate={{ opacity: 1 }}
                                                            exit={{ opacity: 0 }}
                                                            className={`hover:bg-gray-50 ${selectedLeads.includes(index) ? 'bg-blue-50' : ''}`}
                                                        >
                                                            <td className="px-4 py-3">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={selectedLeads.includes(index)}
                                                                    onChange={() => toggleLeadSelection(index)}
                                                                    className="rounded text-blue-600"
                                                                />
                                                            </td>
                                                            <td className="px-4 py-3 text-sm text-gray-900 font-medium">
                                                                {index + 1}
                                                            </td>
                                                            <td className="px-4 py-3 text-sm text-gray-900">
                                                                {lead.full_name}
                                                            </td>
                                                            <td className="px-4 py-3 text-sm text-gray-700">
                                                                <div className="flex items-center gap-2">
                                                                    <Phone className="w-3 h-3 text-gray-500" />
                                                                    {lead.phone}
                                                                </div>
                                                            </td>
                                                            <td className="px-4 py-3 text-sm text-gray-700">
                                                                {lead.email ? (
                                                                    <div className="flex items-center gap-2">
                                                                        <Mail className="w-3 h-3 text-gray-500" />
                                                                        {lead.email}
                                                                    </div>
                                                                ) : (
                                                                    <span className="text-gray-400">לא זוהה</span>
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3 text-xs text-gray-600 max-w-[150px] truncate" title={lead.source_file}>
                                                                {lead.source_file || '-'}
                                                            </td>
                                                            <td className="px-4 py-3 text-sm text-gray-600">
                                                                {lead.page_number}
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <Badge
                                                                    className={`
                                                                        ${lead.confidence > 0.8 ? 'bg-green-100 text-green-800' :
                                                                        lead.confidence > 0.6 ? 'bg-yellow-100 text-yellow-800' :
                                                                        'bg-red-100 text-red-800'}
                                                                    `}
                                                                >
                                                                    {Math.round(lead.confidence * 100)}%
                                                                </Badge>
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <Button
                                                                    onClick={() => deleteLead(index)}
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    className="text-red-600 hover:text-red-800 hover:bg-red-50"
                                                                >
                                                                    <Trash2 className="w-4 h-4" />
                                                                </Button>
                                                            </td>
                                                        </motion.tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                                            <p className="text-sm text-purple-700 mb-1">קבצים</p>
                                            <p className="text-2xl font-bold text-purple-900">{uploadedFiles.length}</p>
                                        </div>
                                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                                            <p className="text-sm text-blue-700 mb-1">סה"כ לידים</p>
                                            <p className="text-2xl font-bold text-blue-900">{extractedLeads.length}</p>
                                        </div>
                                        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                                            <p className="text-sm text-green-700 mb-1">לידים נבחרים</p>
                                            <p className="text-2xl font-bold text-green-900">{selectedLeads.length}</p>
                                        </div>
                                        <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-200">
                                            <p className="text-sm text-indigo-700 mb-1">עם מייל</p>
                                            <p className="text-2xl font-bold text-indigo-900">
                                                {extractedLeads.filter(l => l.email).length}
                                            </p>
                                        </div>
                                        <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                                            <p className="text-sm text-orange-700 mb-1">ביטחון גבוה</p>
                                            <p className="text-2xl font-bold text-orange-900">
                                                {extractedLeads.filter(l => l.confidence > 0.8).length}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>

            {uploadedFiles.length === 0 && (
                <Alert className="bg-blue-50 border-blue-200">
                    <AlertTriangle className="w-4 h-4 text-blue-600" />
                    <AlertDescription className="text-blue-800">
                        <strong>💡 הוראות שימוש:</strong>
                        <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
                            <li><strong className="text-purple-700">📁 בחירה מרובה:</strong> בחר מספר קבצי PDF בבת אחת (Ctrl+Click או Shift+Click)</li>
                            <li>המערכת תעבור על כל הקבצים ותחלץ אוטומטית את כל הלידים</li>
                            <li><strong>🔄 ריכוז אוטומטי:</strong> כל הלידים מכל הקבצים יתאחדו לטבלה אחת</li>
                            <li><strong>✅ הסרת כפילויות אוטומטית</strong> - לפי מספר טלפון (גם בתוך הקבצים וגם מול המערכת)</li>
                            <li>בדוק את הנתונים שזוהו ותקן/מחק במידת הצורך</li>
                            <li>בחר אילו לידים לייבא למערכת</li>
                            <li><strong>ייצא מאוחד ל-CSV</strong> - שמירה חיצונית במחשב (כל הקבצים ביחד)</li>
                            <li><strong>ייבא לידים</strong> - הוספה אוטומטית + שמירה במערכת הפנימית</li>
                        </ul>
                    </AlertDescription>
                </Alert>
            )}
        </div>
    );
}