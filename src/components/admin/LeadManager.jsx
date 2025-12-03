import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
    Users, Plus, Edit2, Trash2, Save, X, Upload, Download,
    CheckCircle, AlertCircle, Loader2, Mail, Phone, Search,
    UserPlus, FileSpreadsheet
} from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function LeadManager({ setMessage, setErrorMessage, clearMessages }) {
    const [leads, setLeads] = useState([]);
    const [filteredLeads, setFilteredLeads] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingLead, setEditingLead] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [uploadingFile, setUploadingFile] = useState(false);

    const [formData, setFormData] = useState({
        full_name: '',
        phone: '',
        email: '',
        notes: '',
        source: '',
        status: 'active'
    });

    useEffect(() => {
        loadLeads();
    }, []);

    useEffect(() => {
        filterLeads();
    }, [leads, searchTerm]);

    const loadLeads = async () => {
        try {
            setIsLoading(true);
            const leadsList = await base44.entities.Lead.list('-created_date');
            setLeads(leadsList || []);
        } catch (error) {
            console.error('Error loading leads:', error);
            if (setErrorMessage) setErrorMessage('שגיאה בטעינת לידים');
        } finally {
            setIsLoading(false);
        }
    };

    const filterLeads = () => {
        if (!searchTerm) {
            setFilteredLeads(leads);
            return;
        }

        const search = searchTerm.toLowerCase();
        const filtered = leads.filter(lead =>
            lead.full_name?.toLowerCase().includes(search) ||
            lead.phone?.includes(search) ||
            lead.email?.toLowerCase().includes(search) ||
            lead.source?.toLowerCase().includes(search)
        );
        setFilteredLeads(filtered);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (clearMessages) clearMessages();
            setIsLoading(true);

            if (editingLead) {
                await base44.entities.Lead.update(editingLead.id, formData);
                if (setMessage) setMessage('✅ ליד עודכן בהצלחה');
            } else {
                await base44.entities.Lead.create(formData);
                if (setMessage) setMessage('✅ ליד נוצר בהצלחה');
            }

            resetForm();
            await loadLeads();
        } catch (error) {
            console.error('Error saving lead:', error);
            if (setErrorMessage) setErrorMessage('שגיאה בשמירת ליד');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (leadId) => {
        if (!confirm('האם אתה בטוח שברצונך למחוק ליד זה?')) return;

        try {
            if (clearMessages) clearMessages();
            setIsLoading(true);
            await base44.entities.Lead.delete(leadId);
            if (setMessage) setMessage('✅ ליד נמחק בהצלחה');
            await loadLeads();
        } catch (error) {
            console.error('Error deleting lead:', error);
            if (setErrorMessage) setErrorMessage('שגיאה במחיקת ליד');
        } finally {
            setIsLoading(false);
        }
    };

    const handleEdit = (lead) => {
        setEditingLead(lead);
        setFormData({
            full_name: lead.full_name || '',
            phone: lead.phone || '',
            email: lead.email || '',
            notes: lead.notes || '',
            source: lead.source || '',
            status: lead.status || 'active'
        });
        setShowForm(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const resetForm = () => {
        setFormData({
            full_name: '',
            phone: '',
            email: '',
            notes: '',
            source: '',
            status: 'active'
        });
        setEditingLead(null);
        setShowForm(false);
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            if (clearMessages) clearMessages();
            setUploadingFile(true);

            // העלאת הקובץ
            const { file_url } = await base44.integrations.Core.UploadFile({ file });

            // חילוץ נתונים מהקובץ
            const jsonSchema = {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        full_name: { type: "string" },
                        phone: { type: "string" },
                        email: { type: "string" },
                        notes: { type: "string" },
                        source: { type: "string" }
                    },
                    required: ["full_name", "phone", "email"]
                }
            };

            const extractResult = await base44.integrations.Core.ExtractDataFromUploadedFile({
                file_url,
                json_schema: jsonSchema
            });

            if (extractResult.status === 'success' && extractResult.output) {
                // יצירת לידים
                const leadsToCreate = extractResult.output.map(lead => ({
                    ...lead,
                    source: lead.source || 'Excel Import',
                    status: 'active',
                    imported_date: new Date().toISOString()
                }));

                await base44.entities.Lead.bulkCreate(leadsToCreate);
                
                if (setMessage) setMessage(`✅ ${leadsToCreate.length} לידים נוספו בהצלחה מהקובץ`);
                await loadLeads();
            } else {
                throw new Error(extractResult.details || 'שגיאה בחילוץ נתונים');
            }
        } catch (error) {
            console.error('Error uploading file:', error);
            if (setErrorMessage) setErrorMessage(`שגיאה בייבוא קובץ: ${error.message}`);
        } finally {
            setUploadingFile(false);
            e.target.value = '';
        }
    };

    const exportLeads = () => {
        const csvContent = [
            ['שם מלא', 'טלפון', 'מייל', 'הערות', 'מקור', 'סטטוס'].join(','),
            ...filteredLeads.map(lead => [
                lead.full_name,
                lead.phone,
                lead.email,
                lead.notes || '',
                lead.source || '',
                lead.status
            ].join(','))
        ].join('\n');

        const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `leads_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
    };

    if (isLoading && leads.length === 0) {
        return (
            <Card>
                <CardContent className="py-12">
                    <div className="flex flex-col items-center justify-center gap-4">
                        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                        <p className="text-gray-600">טוען לידים...</p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    const activeLeads = leads.filter(l => l.status === 'active');
    const convertedLeads = leads.filter(l => l.status === 'converted');
    const unsubscribedLeads = leads.filter(l => l.status === 'unsubscribed');

    return (
        <div className="space-y-6">
            {/* כרטיסי סטטיסטיקה */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600">סה"כ לידים</p>
                                <p className="text-2xl font-bold text-gray-900">{leads.length}</p>
                            </div>
                            <Users className="w-8 h-8 text-blue-600" />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600">פעילים</p>
                                <p className="text-2xl font-bold text-green-600">{activeLeads.length}</p>
                            </div>
                            <CheckCircle className="w-8 h-8 text-green-600" />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600">הומרו ללקוחות</p>
                                <p className="text-2xl font-bold text-indigo-600">{convertedLeads.length}</p>
                            </div>
                            <UserPlus className="w-8 h-8 text-indigo-600" />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-600">הוסרו מרשימה</p>
                                <p className="text-2xl font-bold text-red-600">{unsubscribedLeads.length}</p>
                            </div>
                            <X className="w-8 h-8 text-red-600" />
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between flex-wrap gap-3">
                        <CardTitle>ניהול לידים</CardTitle>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                onClick={exportLeads}
                                disabled={filteredLeads.length === 0}
                            >
                                <Download className="w-4 h-4 mr-2" />
                                ייצוא לאקסל
                            </Button>
                            <label>
                                <Button variant="outline" disabled={uploadingFile} asChild>
                                    <span>
                                        {uploadingFile ? (
                                            <>
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                מייבא...
                                            </>
                                        ) : (
                                            <>
                                                <Upload className="w-4 h-4 mr-2" />
                                                ייבוא מאקסל
                                            </>
                                        )}
                                    </span>
                                </Button>
                                <input
                                    type="file"
                                    accept=".csv,.xlsx,.xls"
                                    onChange={handleFileUpload}
                                    className="hidden"
                                    disabled={uploadingFile}
                                />
                            </label>
                            <Button
                                onClick={() => { resetForm(); setShowForm(true); }}
                                className="bg-green-600 hover:bg-green-700"
                            >
                                <Plus className="w-4 h-4 mr-2" />
                                הוסף ליד
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {showForm && (
                        <Card className="mb-6 border-2 border-blue-200">
                            <CardHeader className="bg-blue-50">
                                <CardTitle className="text-lg">
                                    {editingLead ? 'ערוך ליד' : 'צור ליד חדש'}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-6">
                                <form onSubmit={handleSubmit} className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <Label>שם מלא *</Label>
                                            <Input
                                                value={formData.full_name}
                                                onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <Label>טלפון *</Label>
                                            <Input
                                                value={formData.phone}
                                                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <Label>מייל *</Label>
                                            <Input
                                                type="email"
                                                value={formData.email}
                                                onChange={(e) => setFormData({...formData, email: e.target.value})}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <Label>מקור</Label>
                                            <Input
                                                value={formData.source}
                                                onChange={(e) => setFormData({...formData, source: e.target.value})}
                                                placeholder="פייסבוק, גוגל, המלצה..."
                                            />
                                        </div>
                                        <div>
                                            <Label>סטטוס</Label>
                                            <Select value={formData.status} onValueChange={(value) => setFormData({...formData, status: value})}>
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="active">פעיל</SelectItem>
                                                    <SelectItem value="converted">הומר ללקוח</SelectItem>
                                                    <SelectItem value="unsubscribed">הוסר מרשימה</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    <div>
                                        <Label>הערות</Label>
                                        <Textarea
                                            value={formData.notes}
                                            onChange={(e) => setFormData({...formData, notes: e.target.value})}
                                            rows={3}
                                        />
                                    </div>
                                    <div className="flex gap-3 justify-end">
                                        <Button type="button" variant="outline" onClick={resetForm}>
                                            <X className="w-4 h-4 mr-2" />
                                            ביטול
                                        </Button>
                                        <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                                            <Save className="w-4 h-4 mr-2" />
                                            {editingLead ? 'עדכן' : 'צור'} ליד
                                        </Button>
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    )}

                    {/* חיפוש */}
                    <div className="mb-4">
                        <Label>חיפוש ליד</Label>
                        <div className="relative">
                            <Search className="absolute right-3 top-3 w-4 h-4 text-gray-400" />
                            <Input
                                placeholder="חפש לפי שם, טלפון, מייל או מקור..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pr-10"
                            />
                        </div>
                    </div>

                    {/* רשימת לידים */}
                    {filteredLeads.length === 0 ? (
                        <Alert>
                            <AlertCircle className="w-4 h-4" />
                            <AlertDescription>לא נמצאו לידים</AlertDescription>
                        </Alert>
                    ) : (
                        <div className="space-y-3">
                            {filteredLeads.map((lead) => (
                                <Card key={lead.id} className="hover:shadow-lg transition-shadow">
                                    <CardContent className="p-4">
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-3 mb-2">
                                                    <h3 className="font-bold text-lg">{lead.full_name}</h3>
                                                    <Badge className={
                                                        lead.status === 'active' ? 'bg-green-500' :
                                                        lead.status === 'converted' ? 'bg-indigo-500' :
                                                        'bg-red-500'
                                                    }>
                                                        {lead.status === 'active' ? 'פעיל' :
                                                         lead.status === 'converted' ? 'הומר ללקוח' :
                                                         'הוסר'}
                                                    </Badge>
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-600">
                                                    <div className="flex items-center gap-2">
                                                        <Phone className="w-4 h-4" />
                                                        <span>{lead.phone}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Mail className="w-4 h-4" />
                                                        <span>{lead.email}</span>
                                                    </div>
                                                    {lead.source && (
                                                        <div className="flex items-center gap-2">
                                                            <FileSpreadsheet className="w-4 h-4" />
                                                            <span>מקור: {lead.source}</span>
                                                        </div>
                                                    )}
                                                </div>
                                                {lead.notes && (
                                                    <p className="text-sm text-gray-500 mt-2 p-2 bg-gray-50 rounded">
                                                        {lead.notes}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex gap-2">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleEdit(lead)}
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleDelete(lead.id)}
                                                    className="text-red-600"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}