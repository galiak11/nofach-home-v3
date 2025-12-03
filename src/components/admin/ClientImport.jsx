
import React, { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Upload, FileSpreadsheet, CheckCircle, AlertTriangle, Users, Download, RefreshCw, Pause, Play } from 'lucide-react';
import { Client } from '@/api/entities';
import { ExtractDataFromUploadedFile, UploadFile } from '@/api/integrations';

export default function ClientImport({ onImportComplete }) {
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [previewData, setPreviewData] = useState(null); // Now stores an object with counts and data
    const [importResults, setImportResults] = useState(null);
    const [processingStep, setProcessingStep] = useState('');
    const [progress, setProgress] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [currentBatch, setCurrentBatch] = useState(0);
    const [totalBatches, setTotalBatches] = useState(0);
    const abortController = useRef(null);

    const BATCH_SIZE = 50; // Process 50 clients at a time
    const DELAY_BETWEEN_BATCHES = 500; // 0.5 second delay between batches

    const clearMessages = () => {
        setMessage('');
        setError('');
        setProcessingStep('');
        setProgress(0);
    };

    // Helper functions - moved to proper location
    const normalizeStatus = (status) => {
        const statusMap = {
            'פעיל': 'active',
            'לא פעיל': 'inactive', 
            'ממתין': 'pending',
            'אורח': 'guest',
            'active': 'active',
            'inactive': 'inactive',
            'pending': 'pending',
            'guest': 'guest'
        };
        return statusMap[String(status).toLowerCase()] || 'pending';
    };

    const normalizeSubscriptionType = (type) => {
        const typeMap = {
            'מנוי': 'subscriber',
            'לכל החיים': 'lifetime',
            'קורסים': 'purchased_courses',
            'שנתי': 'annual_350',
            'subscriber': 'subscriber',
            'lifetime': 'lifetime',
            'purchased_courses': 'purchased_courses',
            'annual_350': 'annual_350'
        };
        return typeMap[String(type).toLowerCase()] || 'none';
    };

    const parseDate = (dateStr) => {
        if (!dateStr) return null;
        try {
            const date = new Date(dateStr);
            return isNaN(date.getTime()) ? null : date.toISOString().split('T')[0];
        } catch {
            return null;
        }
    };

    const parseArrayField = (arrayStr) => {
        if (!arrayStr) return [];
        try {
            if (typeof arrayStr === 'string') {
                if (arrayStr.startsWith('[') && arrayStr.endsWith(']')) {
                    try {
                        const parsed = JSON.parse(arrayStr);
                        return Array.isArray(parsed) ? parsed : [arrayStr]; // Return parsed array or original string as single item if not array
                    } catch (e) {
                        // Not valid JSON, treat as comma separated
                        return arrayStr.split(',').map(item => item.trim()).filter(item => item);
                    }
                } else {
                    return arrayStr.split(',').map(item => item.trim()).filter(item => item);
                }
            }
            return Array.isArray(arrayStr) ? arrayStr : [];
        } catch {
            return [];
        }
    };

    const handleFileSelect = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFile(selectedFile);
            setPreviewData(null);
            setImportResults(null);
            clearMessages();
            
            const maxSize = 50 * 1024 * 1024; // 50MB limit
            if (selectedFile.size > maxSize) {
                setError('⚠️ הקובץ גדול מדי. גודל מקסימלי: 50MB. נסה לחלק את הנתונים למספר קבצים קטנים יותר.');
                setFile(null);
                return;
            }
            
            const validTypes = [
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'application/vnd.ms-excel',
                'text/csv',
                'application/csv'
            ];
            
            if (!validTypes.includes(selectedFile.type) && !selectedFile.name.endsWith('.csv')) {
                setError('⚠️ אנא בחר קובץ Excel (.xlsx, .xls) או CSV בלבד');
                setFile(null);
                return;
            }
            
            setMessage(`✅ נבחר קובץ: ${selectedFile.name} (${(selectedFile.size / 1024 / 1024).toFixed(2)} MB)`);
        }
    };

    const analyzeFile = async () => {
        if (!file) {
            setError('אנא בחר קובץ תחילה');
            return;
        }

        try {
            setLoading(true);
            clearMessages();
            abortController.current = new AbortController();
            
            setProcessingStep('🔄 מעלה קובץ גדול - אנא המתן...');
            setProgress(10);
            
            // Extended timeout for large files - 5 minutes
            const uploadPromise = UploadFile({ file });
            const timeoutPromise = new Promise((_, reject) => 
                setTimeout(() => reject(new Error('פג זמן העלאה - הקובץ גדול מדי או חיבור איטי')), 300000)
            );
            
            const uploadResult = await Promise.race([uploadPromise, timeoutPromise]);
            console.log('📤 קובץ גדול הועלה:', uploadResult.file_url);
            
            setProgress(30);
            setProcessingStep('📊 מנתח קובץ גדול - עלול לקחת מספר דקות...');

            // Robust schema for large-scale import
            const comprehensiveSchema = {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        full_name: { type: "string" },
                        username: { type: "string" },
                        password: { type: "string" },
                        email: { type: "string" },
                        phone: { type: "string" },
                        company: { type: "string" },
                        status: { type: "string" },
                        subscription_type: { type: "string" },
                        subscription_start_date: { type: "string" },
                        subscription_end_date: { type: "string" },
                        allowed_apps: { type: "string" },
                        lifetime_courses: { type: "string" },
                        admin_notes: { type: "string" },
                        invoice_number: { type: "string" }
                    }
                }
            };

            setProgress(50);

            // Extended extraction timeout - 10 minutes for large files
            const extractPromise = ExtractDataFromUploadedFile({
                file_url: uploadResult.file_url,
                json_schema: comprehensiveSchema
            });
            
            const extractTimeoutPromise = new Promise((_, reject) => 
                setTimeout(() => reject(new Error('פג זמן הניתוח - הקובץ כנראה גדול מדי לעיבוד')), 600000)
            );

            const extractResult = await Promise.race([extractPromise, extractTimeoutPromise]);

            if (extractResult.status !== 'success') {
                throw new Error(extractResult.details || 'שגיאה בעיבוד הקובץ');
            }

            setProgress(60);
            setProcessingStep('⚙️ מעבד ומנקה נתונים...');

            let rawData = extractResult.output;
            console.log('📊 נתונים גולמיים מהקובץ:', rawData.length, 'שורות');

            // Enhanced data cleaning and validation
            const processedData = rawData
                .filter((row, index) => {
                    // Filter out completely empty or null rows
                    if (!row || typeof row !== 'object' || Object.values(row).every(val => val === null || val === '')) {
                        console.log(`🗑️ שורה ${index + 1}: נתונים לא תקינים או ריקים לחלוטין`);
                        return false;
                    }
                    
                    // Must have at least a name (full_name, name, fullname, or a Hebrew equivalent)
                    const hasName = (row.full_name && String(row.full_name).trim().length > 0) ||
                                    (row.name && String(row.name).trim().length > 0) ||
                                    (row.fullname && String(row.fullname).trim().length > 0) ||
                                    (row['שם מלא'] && String(row['שם מלא']).trim().length > 0) ||
                                    (row['Full Name'] && String(row['Full Name']).trim().length > 0);

                    if (!hasName) {
                        console.log(`🗑️ שורה ${index + 1}: אין שם מלא או שדה שם תקין.`);
                        return false;
                    }

                    // Check for test/placeholder names (case-insensitive and trimmed)
                    const nameCheck = String(row.full_name || row.name || row.fullname || row['שם מלא'] || row['Full Name']).trim().toLowerCase();
                    const invalidNames = ['test', 'טסט', 'בדיקה', 'דוגמה', 'example', '', 'null', 'undefined', 'guest'];
                    if (invalidNames.includes(nameCheck)) {
                        console.log(`🗑️ שורה ${index + 1}: שם לא תקין או שם בדיקה - "${nameCheck}"`);
                        return false;
                    }

                    return true;
                })
                .map((row, index) => {
                    try {
                        const globalIndex = index + 1; // Used for fallback generation

                        // Enhanced field mapping with fallbacks and cleaning
                        let full_name = String(row.full_name || row.name || row.fullname || row['שם מלא'] || row['Full Name'] || `לקוח ${globalIndex}`).trim();
                        let username = String(row.username || row.user || row.login || row['שם משתמש'] || '').trim();
                        let email = String(row.email || row.mail || row['אימייל'] || row['דואר אלקטרוני'] || '').trim().toLowerCase();
                        let phone = String(row.phone || row.mobile || row.tel || row['טלפון'] || row['נייד'] || '').replace(/\D/g, ''); // Keep only digits

                        // Generate unique username if missing or invalid
                        if (!username || username.length < 2) {
                            // Try to generate from full name
                            const nameParts = full_name.split(' ').filter(p => p.length > 0);
                            if (nameParts.length > 1) {
                                username = `${nameParts[0]}${nameParts[nameParts.length - 1]}`.toLowerCase().replace(/[^a-z0-9]/g, '');
                            } else if (nameParts.length === 1) {
                                username = nameParts[0].toLowerCase().replace(/[^a-z0-9]/g, '');
                            }
                            if (username.length < 2) { // Still too short or empty
                                username = `user${Date.now()}${Math.floor(Math.random() * 1000)}`; // Ensure uniqueness
                            }
                        }

                        // Ensure email format
                        if (!email || !email.includes('@') || !email.includes('.')) {
                            email = `${username.replace(/[^a-z0-9]/g, '')}@temp.example.com`; // Placeholder email
                        }

                        // Ensure phone format (at least 9 digits for Israel)
                        if (phone.length < 9) {
                            phone = `05${Math.floor(10000000 + Math.random() * 90000000)}`; // Placeholder Israeli number
                        }

                        return {
                            full_name: full_name,
                            username: username,
                            password: String(row.password || row.pass || row.pwd || row['סיסמה'] || 'temp123').trim(),
                            email: email,
                            phone: phone,
                            company: String(row.company || row.organization || row['חברה'] || '').trim(),
                            status: normalizeStatus(row.status || row.state || row['סטטוס'] || 'pending'),
                            subscription_type: normalizeSubscriptionType(row.subscription_type || row.subscription || row.plan || row['סוג מנוי'] || 'none'),
                            subscription_start_date: parseDate(row.subscription_start_date || row.start_date || row['תאריך התחלה']),
                            subscription_end_date: parseDate(row.subscription_end_date || row.end_date || row['תאריך סיום']),
                            allowed_apps: parseArrayField(row.allowed_apps || row.apps || row['אפליקציות']),
                            lifetime_courses: parseArrayField(row.lifetime_courses || row.courses || row['קורסים']),
                            registration_date: new Date().toISOString(),
                            admin_notes: String(row.admin_notes || row['הערות מנהל'] || `ייובא מקובץ ${file.name} בתאריך ${new Date().toLocaleDateString('he-IL')}`).trim(),
                            invoice_number: String(row.invoice_number || row.invoice || row['מספר חשבונית'] || '').trim(),
                            last_login: null // Assuming new import clients don't have last_login
                        };
                    } catch (error) {
                        console.error(`❌ שגיאה בעיבוד שורה (אינדקס מקורי) ${index + 1}:`, error);
                        return null;
                    }
                })
                .filter(row => row !== null); // Remove failed processing results

            console.log('🧹 אחרי ניקוי ועיבוד ראשוני:', processedData.length, 'רשומות תקינות');

            // Remove duplicates by username (case-insensitive)
            const uniqueData = [];
            const seenUsernames = new Set();
            const duplicatesFixed = [];

            processedData.forEach((row) => {
                const usernameLower = row.username.toLowerCase();
                if (seenUsernames.has(usernameLower)) {
                    console.log(`🔄 כפילות נמצאה: ${row.full_name} (${row.username})`);
                    duplicatesFixed.push(row);
                    
                    // Create truly unique username for duplicate entry
                    let newUsername = `${usernameLower}-${Date.now()}-${Math.floor(Math.random() * 9999)}`;
                    // Make sure the new username itself is also unique (though highly unlikely to clash with timestamp/random)
                    while(seenUsernames.has(newUsername.toLowerCase())) {
                        newUsername = `${usernameLower}-${Date.now()}-${Math.floor(Math.random() * 9999)}`;
                    }

                    row.username = newUsername; // Update the username for this specific row
                    seenUsernames.add(newUsername.toLowerCase());
                    uniqueData.push(row);
                } else {
                    seenUsernames.add(usernameLower);
                    uniqueData.push(row);
                }
            });

            setProgress(80);
            setProcessingStep('📋 מכין תצוגה מקדימה...');

            console.log('✅ נתונים סופיים:', uniqueData.length, 'לקוחות ייחודיים');
            console.log('🔄 כפילויות שתוקנו:', duplicatesFixed.length);

            // Set preview data with correct counts and samples
            setPreviewData({
                totalRows: rawData.length,
                validRows: processedData.length,
                uniqueRows: uniqueData.length,
                duplicatesFixed: duplicatesFixed.length,
                sampleData: uniqueData.slice(0, 5), // Show first 5 for preview
                allData: uniqueData // Store the full cleaned and unique data for import
            });

            setProgress(100);
            setMessage(`🎉 ניתוח הקובץ הושלם בהצלחה!
            
📊 סיכום:
• סה"כ שורות בקובץ: ${rawData.length}
• שורות תקינות (אחרי ניקוי): ${processedData.length} 
• לקוחות ייחודיים מוכנים לייבוא: ${uniqueData.length}
• כפילויות של שמות משתמש שתוקנו: ${duplicatesFixed.length}

🔍 תוכל לראות תצוגה מקדימה למטה ולאחר מכן להמשיך לייבוא.`);

        } catch (err) {
            console.error('❌ שגיאה בניתוח:', err);
            setProcessingStep('');
            setProgress(0);
            
            if (err.message.includes('פג זמן')) {
                setError(`❌ ${err.message}\n\n💡 פתרונות אפשריים:\n• חלק את הקובץ למספר קבצים קטנים יותר (נסה עד 10,000 שורות לקובץ)\n• שמור את הקובץ כ-CSV פשוט במקום Excel\n• ודא שיש לך חיבור אינטרנט יציב ומהיר`);
            } else if (err.message.includes('שגיאה בעיבוד הקובץ') || err.message.includes('JSON')) {
                setError(`❌ שגיאה: הקובץ לא בפורמט תקין או מכיל נתונים פגומים.\n\n💡 טיפים לפתרון:\n• ודא שהקובץ אינו פגום\n• נסה לשמור מחדש את הקובץ מ-Excel כקובץ XLSX או CSV חדש\n• הקובץ צריך להכיל עמודות בסיסיות כמו 'full_name' או 'שם מלא'`);
            } else {
                setError(`❌ שגיאה כללית בניתוח הקובץ: ${err.message}\n\n💡 בדוק:\n• שהקובץ לא פגום\n• שיש עמודות בסיסיות (שם מלא, שם משתמש, אימייל)\n• שהקובץ לא גדול מ-50MB`);
            }
        } finally {
            setLoading(false);
        }
    };

    const importData = async () => {
        if (!previewData || !previewData.allData || previewData.allData.length === 0) {
            setError('אין נתונים לייבוא. אנא נתח את הקובץ תחילה.');
            return;
        }

        try {
            setLoading(true);
            clearMessages();
            setImportResults(null); // Clear previous results
            abortController.current = new AbortController();
            
            const results = {
                success: 0,
                skipped: 0,
                errors: [],
                processed: 0
            };

            const clientsToImport = previewData.allData; // Use the cleaned, unique data
            const batches = Math.ceil(clientsToImport.length / BATCH_SIZE);
            setTotalBatches(batches);
            setCurrentBatch(0);

            setProcessingStep(`🚀 מתחיל ייבוא ${clientsToImport.length} לקוחות ב-${batches} מנות...`);

            for (let batchIndex = 0; batchIndex < batches; batchIndex++) {
                // Check if operation was paused or cancelled
                while (isPaused && !abortController.current.signal.aborted) {
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }

                if (abortController.current.signal.aborted) {
                    break;
                }

                setCurrentBatch(batchIndex + 1);
                const start = batchIndex * BATCH_SIZE;
                const end = Math.min(start + BATCH_SIZE, clientsToImport.length);
                const batch = clientsToImport.slice(start, end);

                setProcessingStep(`📝 מעבד מנה ${batchIndex + 1}/${batches} (לקוחות ${start + 1}-${end})...`);

                // Process batch
                for (let i = 0; i < batch.length; i++) {
                    if (abortController.current.signal.aborted) break;
                    
                    const clientData = batch[i];
                    
                    try {
                        // Check for existing client by username or email
                        // Since we already made usernames unique during analysis, we primarily check if a client with that username already exists in the DB.
                        // If it does, we skip to prevent overwriting or creating true duplicates.
                        const existingClients = await Client.filter({ username: clientData.username });
                        
                        if (existingClients.length > 0) {
                            // If a client with this (now unique) username already exists in the DB, skip.
                            // This handles cases where a user imports the same file twice, or if a generated username happens to clash with an existing one.
                            results.skipped++;
                            console.log(`⚠️ לקוח קיים (שם משתמש: ${clientData.username}) דולג.`);
                        } else {
                            await Client.create(clientData);
                            results.success++;
                        }
                        
                        results.processed++;
                        
                        // Update progress
                        const overallProgress = ((batchIndex * BATCH_SIZE + i + 1) / clientsToImport.length) * 100;
                        setProgress(overallProgress);
                        
                    } catch (clientError) {
                        console.error(`❌ שגיאה ביצירת לקוח ${clientData.full_name} (שם משתמש: ${clientData.username}):`, clientError);
                        results.errors.push({
                            client: clientData.full_name,
                            username: clientData.username,
                            error: clientError.message
                        });
                    }
                }

                // Short delay between batches to prevent overwhelming the system
                if (batchIndex < batches - 1 && !abortController.current.signal.aborted) {
                    await new Promise(resolve => setTimeout(resolve, DELAY_BETWEEN_BATCHES));
                }
            }

            setImportResults(results);
            setProcessingStep('');
            setProgress(100);
            
            let successMessage = `🎉 הייבוא הושלם בהצלחה!\n✅ ${results.success.toLocaleString('he-IL')} לקוחות חדשים נוספו\n⏭️ ${results.skipped.toLocaleString('he-IL')} לקוחות קיימים (דולגו)\n📊 ${results.processed.toLocaleString('he-IL')}/${clientsToImport.length.toLocaleString('he-IL')} רשומות עובדו`;

            if (results.errors.length > 0) {
                successMessage += `\n❌ ${results.errors.length.toLocaleString('he-IL')} שגיאות במהלך הייבוא (ראה פרטים מטה)`;
            }

            setMessage(successMessage);
            
            if (onImportComplete) {
                onImportComplete(); // Callback to parent component if needed
            }

        } catch (err) {
            console.error('❌ שגיאה כללית בייבוא:', err);
            setProcessingStep('');
            setError(`שגיאה בייבוא: ${err.message}\n\nנסה שוב או פנה לתמיכה.`);
        } finally {
            setLoading(false);
            setCurrentBatch(0);
            setTotalBatches(0);
        }
    };

    const pauseImport = () => {
        setIsPaused(!isPaused);
        setProcessingStep(isPaused ? 'ממשיך ייבוא...' : 'ייבוא מושהה - לחץ על ⏯️ להמשך');
    };

    const cancelOperation = () => {
        if (abortController.current) {
            abortController.current.abort();
        }
        setLoading(false);
        setIsPaused(false);
        setProcessingStep('');
        setProgress(0);
        setCurrentBatch(0);
        setTotalBatches(0);
        setMessage('פעולה בוטלה על ידי המשתמש');
        setError(''); // Clear any errors that might have been set
    };

    const downloadTemplate = () => {
        const csvContent = `full_name,username,password,email,phone,company,status,subscription_type,subscription_start_date,subscription_end_date,allowed_apps,lifetime_courses,admin_notes,invoice_number
יוסי כהן,yossi123,password123,yossi@example.com,0501234567,חברת דוגמה,active,subscriber,2024-01-01,2025-01-01,"[""אפליקציה 1"",""אפליקציה 2""]","[""קורס 1"",""קורס 2""]",הערה חשובה,INV12345
שרה לוי,sarah456,password456,sarah@example.com,0507654321,,pending,lifetime,,,"[]","[""קורס מתקדם""]",לקוח VIP,INV67890
משה ישראלי,moshe789,mypassword,moshe@example.com,0523456789,עסקי ייעוץ,active,annual_350,2023-11-15,2024-11-15,"[""CRM""]","[]",לקוח עסקי,`;

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', 'template_bulk_clients.csv');
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="space-y-6">
            <Card className="border-2 border-indigo-200">
                <CardHeader className="bg-gradient-to-r from-indigo-50 to-purple-50">
                    <CardTitle className="flex items-center gap-2">
                        <Upload className="w-5 h-5 text-indigo-600" />
                        ייבוא מסיבי - אלפי לקוחות
                    </CardTitle>
                    <p className="text-sm text-gray-600 mt-2">
                        🚀 מותאם לטיפול בקבצים גדולים ואלפי רשומות • עיבוד במנות של {BATCH_SIZE} • זמן מרבי: 10 דקות
                    </p>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* File Upload */}
                    <div className="space-y-2">
                        <Label htmlFor="file-upload" className="text-base font-semibold">בחר קובץ גדול (עד 50MB)</Label>
                        <div className="flex items-center gap-4">
                            <Input
                                id="file-upload"
                                type="file"
                                accept=".xlsx,.xls,.csv"
                                onChange={handleFileSelect}
                                className="flex-1"
                                disabled={loading}
                            />
                            <Button
                                onClick={downloadTemplate}
                                variant="outline"
                                size="sm"
                                disabled={loading}
                            >
                                <Download className="w-4 h-4 mr-2" />
                                תבנית מתקדמת
                            </Button>
                        </div>
                    </div>

                    {/* Progress Indicators */}
                    {(loading || progress > 0) && (
                        <div className="space-y-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    {loading && <RefreshCw className="w-5 h-5 text-blue-600 animate-spin" />}
                                    <span className="font-medium text-blue-800">
                                        {processingStep || `מתקדם... ${progress.toFixed(0)}%`}
                                    </span>
                                </div>
                                <div className="flex gap-2">
                                    {loading && previewData && (
                                        <Button
                                            onClick={pauseImport}
                                            variant="outline"
                                            size="sm"
                                            className="text-orange-600"
                                        >
                                            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                                            {isPaused ? 'המשך' : 'השהה'}
                                        </Button>
                                    )}
                                    <Button
                                        onClick={cancelOperation}
                                        variant="outline"
                                        size="sm"
                                        className="text-red-600"
                                    >
                                        בטל
                                    </Button>
                                </div>
                            </div>
                            
                            <Progress value={progress} className="h-2" />
                            
                            {totalBatches > 0 && (
                                <div className="text-sm text-blue-700">
                                    מנה {currentBatch} מתוך {totalBatches} • 
                                    {BATCH_SIZE} לקוחות למנה •
                                    {isPaused && ' 🔄 מושהה'}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                        <Button
                            onClick={analyzeFile}
                            disabled={!file || loading}
                            className="bg-blue-600 hover:bg-blue-700"
                            size="lg"
                        >
                            <FileSpreadsheet className="w-4 h-4 mr-2" />
                            {loading && !previewData ? 'מנתח קובץ גדול...' : 'נתח קובץ'}
                        </Button>

                        {previewData && previewData.allData && previewData.allData.length > 0 && (
                            <Button
                                onClick={importData}
                                disabled={loading}
                                className="bg-green-600 hover:bg-green-700"
                                size="lg"
                            >
                                <Users className="w-4 h-4 mr-2" />
                                {loading && previewData ? `מייבא... (${currentBatch}/${totalBatches})` : `ייבא ${previewData.uniqueRows.toLocaleString('he-IL')} לקוחות`}
                            </Button>
                        )}
                    </div>

                    {/* Messages */}
                    {message && (
                        <Alert className="bg-green-50 border-green-200">
                            <CheckCircle className="w-4 h-4 text-green-600" />
                            <AlertDescription className="text-green-800 whitespace-pre-line">
                                {message}
                            </AlertDescription>
                        </Alert>
                    )}

                    {error && (
                        <Alert variant="destructive">
                            <AlertTriangle className="w-4 h-4" />
                            <AlertDescription className="whitespace-pre-line">
                                {error}
                            </AlertDescription>
                        </Alert>
                    )}

                    {/* Enhanced Preview for Large Data */}
                    {previewData && previewData.allData && previewData.allData.length > 0 && (
                        <Card className="bg-gray-50">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center justify-between">
                                    <span>תצוגה מקדימה - {previewData.uniqueRows.toLocaleString('he-IL')} רשומות לייבוא</span>
                                    {previewData.totalRows > 1000 && (
                                        <span className="text-sm bg-orange-100 text-orange-800 px-2 py-1 rounded">
                                            קובץ גדול
                                        </span>
                                    )}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-blue-50 rounded-lg">
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-blue-600">{previewData.totalRows.toLocaleString('he-IL')}</div>
                                        <div className="text-sm text-gray-600">שורות בקובץ</div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-green-600">{previewData.validRows.toLocaleString('he-IL')}</div>
                                        <div className="text-sm text-gray-600">שורות תקינות</div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-purple-600">{previewData.uniqueRows.toLocaleString('he-IL')}</div>
                                        <div className="text-sm text-gray-600">לקוחות ייחודיים</div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-orange-600">{previewData.duplicatesFixed.toLocaleString('he-IL')}</div>
                                        <div className="text-sm text-gray-600">כפילויות תוקנו</div>
                                    </div>
                                </div>

                                <div className="mt-6">
                                    <h4 className="font-semibold mb-3">דוגמה של 5 רשומות ראשונות מוכנות לייבוא:</h4>
                                </div>

                                <div className="max-h-80 overflow-y-auto">
                                    <div className="space-y-2 text-sm">
                                        {/* Show sample records */}
                                        {previewData.sampleData.map((client, index) => (
                                            <div key={index} className="p-3 bg-white rounded border hover:bg-blue-50">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <div className="font-medium text-gray-900">{client.full_name}</div>
                                                        <div className="text-gray-600 text-xs mt-1">
                                                            👤 {client.username} | 📧 {client.email} | 📱 {client.phone}
                                                        </div>
                                                        <div className="flex gap-2 mt-1">
                                                            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                                                {client.subscription_type}
                                                            </span>
                                                            <span className="text-xs bg-gray-100 text-gray-800 px-2 py-1 rounded">
                                                                {client.status}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <span className="text-xs text-gray-500">#{index + 1}</span>
                                                </div>
                                            </div>
                                        ))}
                                        
                                        {previewData.uniqueRows > previewData.sampleData.length && (
                                            <div className="text-center p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded border-2 border-dashed border-blue-200">
                                                <div className="text-blue-800 font-medium">
                                                    ... ועוד {(previewData.uniqueRows - previewData.sampleData.length).toLocaleString('he-IL')} רשומות נוספות
                                                </div>
                                                <div className="text-sm text-blue-600 mt-1">
                                                    סך הכול: {previewData.uniqueRows.toLocaleString('he-IL')} לקוחות מוכנים לייבוא
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Enhanced Import Results */}
                    {importResults && (
                        <Card className="bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
                            <CardHeader>
                                <CardTitle className="text-lg text-green-800 flex items-center gap-2">
                                    <CheckCircle className="w-6 h-6" />
                                    תוצאות הייבוא המסיבי
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                                    <div className="bg-green-100 p-3 rounded">
                                        <div className="text-2xl font-bold text-green-800">{importResults.success.toLocaleString('he-IL')}</div>
                                        <div className="text-sm text-green-700">נוספו בהצלחה</div>
                                    </div>
                                    <div className="bg-yellow-100 p-3 rounded">
                                        <div className="text-2xl font-bold text-yellow-800">{importResults.skipped.toLocaleString('he-IL')}</div>
                                        <div className="text-sm text-yellow-700">לקוחות קיימים</div>
                                    </div>
                                    <div className="bg-blue-100 p-3 rounded">
                                        <div className="text-2xl font-bold text-blue-800">{importResults.processed.toLocaleString('he-IL')}</div>
                                        <div className="text-sm text-blue-700">סך הכל עובדו</div>
                                    </div>
                                    {importResults.errors.length > 0 && (
                                        <div className="bg-red-100 p-3 rounded">
                                            <div className="text-2xl font-bold text-red-800">{importResults.errors.length}</div>
                                            <div className="text-sm text-red-700">שגיאות</div>
                                        </div>
                                    )}
                                </div>
                                
                                {importResults.errors.length > 0 && (
                                    <div className="mt-4 p-3 bg-red-50 rounded border border-red-200">
                                        <h4 className="font-semibold text-red-800 mb-2">שגיאות בעיבוד:</h4>
                                        <div className="max-h-32 overflow-y-auto text-sm">
                                            {importResults.errors.slice(0, 10).map((error, index) => (
                                                <div key={index} className="text-red-700">
                                                    • {error.client} (משתמש: {error.username}): {error.error}
                                                </div>
                                            ))}
                                            {importResults.errors.length > 10 && (
                                                <div className="text-red-600 font-medium">
                                                    ... ועוד {importResults.errors.length - 10} שגיאות
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
