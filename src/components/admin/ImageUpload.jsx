import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Upload, FileImage, X, CheckCircle } from 'lucide-react';
import { UploadFile } from '@/api/integrations';

export default function ImageUpload({ value, onChange, label }) {
    const [isUploading, setIsUploading] = useState(false);
    const [uploadError, setUploadError] = useState('');

    const handleFileUpload = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            setUploadError('אנא בחר קובץ תמונה בלבד');
            return;
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            setUploadError('גודל הקובץ חייב להיות קטן מ-5MB');
            return;
        }

        setIsUploading(true);
        setUploadError('');

        try {
            // Convert file to base64 for upload
            const reader = new FileReader();
            reader.onload = async (e) => {
                try {
                    const base64 = e.target.result.split(',')[1]; // Remove data:image/...;base64, prefix
                    
                    const result = await UploadFile({
                        file: base64
                    });

                    if (result && result.file_url) {
                        onChange(result.file_url);
                        setUploadError('');
                    } else {
                        setUploadError('העלאה נכשלה - לא התקבל URL');
                    }
                } catch (error) {
                    console.error('Upload error:', error);
                    setUploadError('שגיאה בהעלאת הקובץ: ' + (error.message || 'שגיאה לא ידועה'));
                } finally {
                    setIsUploading(false);
                }
            };

            reader.onerror = () => {
                setUploadError('שגיאה בקריאת הקובץ');
                setIsUploading(false);
            };

            reader.readAsDataURL(file);
        } catch (error) {
            console.error('File reading error:', error);
            setUploadError('שגיאה בעיבוד הקובץ');
            setIsUploading(false);
        }
    };

    const handleRemove = () => {
        onChange('');
        setUploadError('');
    };

    return (
        <div className="space-y-2">
            <Label>{label}</Label>
            
            {uploadError && (
                <Alert variant="destructive">
                    <AlertDescription>{uploadError}</AlertDescription>
                </Alert>
            )}

            {value ? (
                <div className="space-y-2">
                    <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded">
                        <CheckCircle className="w-4 h-4 text-green-600" />
                        <span className="text-sm text-green-700">קובץ הועלה בהצלחה</span>
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleRemove}
                            className="mr-auto text-red-600 hover:text-red-700"
                        >
                            <X className="w-4 h-4" />
                        </Button>
                    </div>
                    <div className="mt-2">
                        <img 
                            src={value} 
                            alt="תצוגה מקדימה" 
                            className="max-w-32 max-h-32 object-cover border rounded"
                            onError={() => setUploadError('שגיאה בטעינת התמונה')}
                        />
                    </div>
                </div>
            ) : (
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                    <div className="text-center">
                        <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                        <div className="flex text-sm text-gray-600">
                            <label
                                htmlFor="file-upload"
                                className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500"
                            >
                                <span>העלה קובץ</span>
                                <input
                                    id="file-upload"
                                    name="file-upload"
                                    type="file"
                                    className="sr-only"
                                    accept="image/*"
                                    onChange={handleFileUpload}
                                    disabled={isUploading}
                                />
                            </label>
                            <p className="pr-1">או גרור ושחרר</p>
                        </div>
                        <p className="text-xs text-gray-500">PNG, JPG, GIF עד 5MB</p>
                    </div>
                    {isUploading && (
                        <div className="mt-2 text-center">
                            <div className="inline-flex items-center">
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                                <span className="mr-2 text-sm text-gray-600">מעלה...</span>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}