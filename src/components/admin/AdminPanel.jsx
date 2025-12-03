import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
    Settings, Users, Image, BarChart, Package, FileText,
    CheckCircle, AlertCircle, X, Mail, UserPlus, TrendingUp,
    ShoppingCart, Radio, Database, DollarSign, Clock, Upload, MapPin
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

import AppManager from './AppManager';
import ClientManager from './ClientManager';
import ImageUpload from './ImageUpload';
import DailyReport from './DailyReport';
import BackupManager from './BackupManager';
import BannerManager from './BannerManager';
import RiddleManager from './RiddleManager';
import ContactRequestsManager from './ContactRequestsManager';
import DonationRequestsManager from './DonationRequestsManager';
import EmployeeManager from './EmployeeManager';
import EmployeePersonalFile from './EmployeePersonalFile';
import ClientStatusViewer from './ClientStatusViewer';
import VisitsHistoryViewer from './VisitsHistoryViewer';
import EmailCampaignManager from './EmailCampaignManager';
import LeadManager from './LeadManager';
import LiveStreamManager from './LiveStreamManager';
import AdminCodeManager from './AdminCodeManager';
import AutoBackupSystem from './AutoBackupSystem';
import CompleteSystemExport from './CompleteSystemExport';
import SalesApprovalManager from './SalesApprovalManager';
import NewLeadManager from './NewLeadManager';
import PendingRequestsManager from './PendingRequestsManager';
import TrialRequestsManager from './TrialRequestsManager';
import GenerateTrialLinkButton from './GenerateTrialLinkButton';
import TrialLinkApprovalManager from './TrialLinkApprovalManager';
import CertificateGenerator from './CertificateGenerator';
import StatusBackupManager from './StatusBackupManager';
import BulkLeadsFromPDF from './BulkLeadsFromPDF';
import BranchManager from './BranchManager';
import TempFullAccessGrant from './TempFullAccessGrant';
import BookManager from './BookManager';

export default function AdminPanel({ onClose }) {
    const [activeTab, setActiveTab] = useState('clients');
    const [message, setMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');

    const clearMessages = () => {
        setMessage('');
        setErrorMessage('');
    };

    const showMessage = (msg) => {
        clearMessages();
        setMessage(msg);
        setTimeout(() => setMessage(''), 5000);
    };

    const showError = (msg) => {
        clearMessages();
        setErrorMessage(msg);
        setTimeout(() => setErrorMessage(''), 5000);
    };

    return (
        <div 
            className="fixed inset-0 bg-black/50 z-[90] overflow-y-auto" 
            style={{ top: '64px' }}
            onClick={onClose}
        >
            <div className="min-h-screen p-4" onClick={(e) => e.stopPropagation()}>
                <Card className="max-w-7xl mx-auto my-8 bg-white">
                    <CardHeader className="border-b">
                        <div className="flex items-center justify-between">
                            <CardTitle className="flex items-center gap-2">
                                <Settings className="w-6 h-6" />
                                פאנל ניהול מנהל
                            </CardTitle>
                            <Button onClick={onClose} variant="ghost" size="icon">
                                <X className="w-5 h-5" />
                            </Button>
                        </div>
                    </CardHeader>

                    <CardContent className="p-6">
                        <AnimatePresence>
                            {message && (
                                <motion.div
                                    initial={{ opacity: 0, y: -20, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -20, scale: 0.95 }}
                                    transition={{ duration: 0.3 }}
                                    className="mb-6"
                                >
                                    <Alert className="bg-green-50 border-green-200 relative">
                                        <CheckCircle className="w-5 h-5 text-green-600" />
                                        <AlertDescription className="text-green-800 font-medium whitespace-pre-wrap">
                                            {message}
                                        </AlertDescription>
                                        <button
                                            onClick={clearMessages}
                                            className="absolute top-2 left-2 text-green-600 hover:text-green-800 transition-colors"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </Alert>
                                </motion.div>
                            )}

                            {errorMessage && (
                                <motion.div
                                    initial={{ opacity: 0, y: -20, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -20, scale: 0.95 }}
                                    transition={{ duration: 0.3 }}
                                    className="mb-6"
                                >
                                    <Alert variant="destructive" className="bg-red-50 border-red-200 relative">
                                        <AlertCircle className="w-5 h-5 text-red-600" />
                                        <AlertDescription className="text-red-800 font-medium whitespace-pre-wrap">
                                            {errorMessage}
                                        </AlertDescription>
                                        <button
                                            onClick={clearMessages}
                                            className="absolute top-2 left-2 text-red-600 hover:text-red-800 transition-colors"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </Alert>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <Tabs value={activeTab} onValueChange={(value) => { setActiveTab(value); clearMessages(); }}>
                            <TabsList className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-12 gap-2 h-auto p-2"> 
                                <TabsTrigger value="clients" className="flex items-center gap-2">
                                    <Users className="w-4 h-4" />
                                    <span className="hidden sm:inline">לקוחות</span>
                                </TabsTrigger>
                                <TabsTrigger value="apps" className="flex items-center gap-2">
                                    <Package className="w-4 h-4" />
                                    <span className="hidden sm:inline">אפליקציות</span>
                                </TabsTrigger>
                                <TabsTrigger value="employees" className="flex items-center gap-2">
                                    <UserPlus className="w-4 h-4" />
                                    <span className="hidden sm:inline">עובדים</span>
                                </TabsTrigger>
                                <TabsTrigger value="sales-approval" className="flex items-center gap-2">
                                    <DollarSign className="w-4 h-4 text-green-600" />
                                    <span className="hidden sm:inline">אישור מכירות</span>
                                </TabsTrigger>
                                <TabsTrigger value="branches" className="flex items-center gap-2">
                                    <MapPin className="w-4 h-4 text-purple-600" />
                                    <span className="hidden sm:inline">סניפים</span>
                                </TabsTrigger>
                                <TabsTrigger value="books" className="flex items-center gap-2">
                                    <FileText className="w-4 h-4 text-indigo-600" />
                                    <span className="hidden sm:inline">ספרים</span>
                                </TabsTrigger>
                                <TabsTrigger value="requests" className="flex items-center gap-2">
                                    <FileText className="w-4 h-4 text-orange-600" />
                                    <span className="hidden sm:inline">בקשות עובדים</span>
                                </TabsTrigger>
                                <TabsTrigger value="new-leads" className="flex items-center gap-2">
                                    <UserPlus className="w-4 h-4 text-green-600" />
                                    <span className="hidden sm:inline">לידים חדשים</span>
                                </TabsTrigger>
                                <TabsTrigger value="bulk-leads-pdf" className="flex items-center gap-2">
                                    <Upload className="w-4 h-4 text-purple-600" />
                                    <span className="hidden sm:inline">קליטת PDF</span>
                                </TabsTrigger>
                                <TabsTrigger value="leads" className="flex items-center gap-2">
                                    <TrendingUp className="w-4 h-4" />
                                    <span className="hidden sm:inline">לידים מהעבר</span>
                                </TabsTrigger>
                                <TabsTrigger value="email" className="flex items-center gap-2">
                                    <Mail className="w-4 h-4" />
                                    <span className="hidden sm:inline">מיילים</span>
                                </TabsTrigger>
                                <TabsTrigger value="live" className="flex items-center gap-2">
                                    <Radio className="w-4 h-4" />
                                    <span className="hidden sm:inline">שידורים</span>
                                </TabsTrigger>
                                <TabsTrigger value="announcements" className="flex items-center gap-2">
                                    <FileText className="w-4 h-4" />
                                    <span className="hidden sm:inline">הודעות</span>
                                </TabsTrigger>
                                <TabsTrigger value="certificates" className="flex items-center gap-2">
                                    <FileText className="w-4 h-4 text-purple-600" />
                                    <span className="hidden sm:inline">הפקת תעודות</span>
                                </TabsTrigger>
                                <TabsTrigger value="images" className="flex items-center gap-2">
                                    <Image className="w-4 h-4" />
                                    <span className="hidden sm:inline">תמונות</span>
                                </TabsTrigger>
                                <TabsTrigger value="reports" className="flex items-center gap-2">
                                    <BarChart className="w-4 h-4" />
                                    <span className="hidden sm:inline">דוחות</span>
                                </TabsTrigger>
                                <TabsTrigger value="backup" className="flex items-center gap-2">
                                    <Database className="w-4 h-4" />
                                    <span className="hidden sm:inline">גיבוי</span>
                                </TabsTrigger>
                                <TabsTrigger value="status-backup" className="flex items-center gap-2">
                                    <Database className="w-4 h-4 text-green-600" />
                                    <span className="hidden sm:inline">גיבוי סטטוסים</span>
                                </TabsTrigger>
                                <TabsTrigger value="trial-requests" className="flex items-center gap-2"> 
                                    <Clock className="w-4 h-4 text-orange-600" />
                                    <span className="hidden sm:inline">בקשות ניסיון</span>
                                </TabsTrigger>
                            </TabsList>

                            <div className="mt-6">
                                <TabsContent value="clients">
                                    <div className="space-y-6">
                                        <TempFullAccessGrant 
                                            setMessage={showMessage}
                                            setErrorMessage={showError}
                                        />
                                        <ClientManager 
                                            setMessage={showMessage}
                                            setErrorMessage={showError}
                                            clearMessages={clearMessages}
                                        />
                                    </div>
                                </TabsContent>

                                <TabsContent value="apps">
                                    <AppManager 
                                        setMessage={showMessage}
                                        setErrorMessage={showError}
                                        clearMessages={clearMessages}
                                    />
                                </TabsContent>

                                <TabsContent value="employees">
                                    <EmployeeManager 
                                        setMessage={showMessage}
                                        setErrorMessage={showError}
                                        clearMessages={clearMessages}
                                    />
                                </TabsContent>

                                <TabsContent value="sales-approval">
                                    <SalesApprovalManager 
                                        setMessage={showMessage}
                                        setErrorMessage={showError}
                                    />
                                </TabsContent>

                                <TabsContent value="branches">
                                    <BranchManager 
                                        setMessage={showMessage}
                                        setErrorMessage={showError}
                                        clearMessages={clearMessages}
                                    />
                                </TabsContent>

                                <TabsContent value="books">
                                    <BookManager 
                                        setMessage={showMessage}
                                        setErrorMessage={showError}
                                    />
                                </TabsContent>

                                <TabsContent value="requests">
                                    <PendingRequestsManager 
                                        setMessage={showMessage}
                                        setErrorMessage={showError}
                                        clearMessages={clearMessages}
                                    />
                                </TabsContent>

                                <TabsContent value="new-leads">
                                    <NewLeadManager 
                                        setMessage={showMessage}
                                        setErrorMessage={showError}
                                        clearMessages={clearMessages}
                                    />
                                </TabsContent>

                                <TabsContent value="bulk-leads-pdf">
                                    <BulkLeadsFromPDF 
                                        setMessage={showMessage}
                                        setErrorMessage={showError}
                                        clearMessages={clearMessages}
                                    />
                                </TabsContent>

                                <TabsContent value="leads">
                                    <LeadManager 
                                        setMessage={showMessage}
                                        setErrorMessage={showError}
                                        clearMessages={clearMessages}
                                    />
                                </TabsContent>

                                <TabsContent value="email">
                                    <EmailCampaignManager 
                                        setMessage={showMessage}
                                        setErrorMessage={showError}
                                        clearMessages={clearMessages}
                                    />
                                </TabsContent>

                                <TabsContent value="live">
                                    <LiveStreamManager 
                                        onClose={() => setActiveTab('clients')}
                                    />
                                </TabsContent>

                                <TabsContent value="announcements">
                                    <div className="space-y-6">
                                        <Card>
                                            <CardHeader>
                                                <CardTitle className="flex items-center gap-2">
                                                    <FileText className="w-6 h-6 text-purple-600" />
                                                    ניהול הודעות והכרזות
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent>
                                                <p className="text-gray-600 mb-4">
                                                    צור והצג הודעות והכרזות למשתמשי האתר. ההודעות יוצגו בבאנר בדף הראשי.
                                                </p>
                                            </CardContent>
                                        </Card>
                                        <BannerManager 
                                            setMessage={showMessage}
                                            setErrorMessage={showError}
                                            clearMessages={clearMessages}
                                        />
                                        <RiddleManager 
                                            setMessage={showMessage}
                                            setErrorMessage={showError}
                                            clearMessages={clearMessages}
                                        />
                                    </div>
                                </TabsContent>

                                <TabsContent value="certificates">
                                    <CertificateGenerator 
                                        setMessage={showMessage}
                                        setErrorMessage={showError}
                                        clearMessages={clearMessages}
                                    />
                                </TabsContent>

                                <TabsContent value="images">
                                    <ImageUpload 
                                        setMessage={showMessage}
                                        setErrorMessage={showError}
                                    />
                                </TabsContent>

                                <TabsContent value="reports">
                                    <div className="space-y-6">
                                        <DailyReport />
                                        <ClientStatusViewer />
                                        <VisitsHistoryViewer />
                                        <ContactRequestsManager 
                                            setMessage={showMessage}
                                            setErrorMessage={showError}
                                            clearMessages={clearMessages}
                                        />
                                        <DonationRequestsManager 
                                            setMessage={showMessage}
                                            setErrorMessage={showError}
                                            clearMessages={clearMessages}
                                        />
                                        <BackupManager 
                                            setMessage={showMessage}
                                            setErrorMessage={showError}
                                        />
                                        <AdminCodeManager 
                                            setMessage={showMessage}
                                            setErrorMessage={showError}
                                        />
                                    </div>
                                </TabsContent>

                                <TabsContent value="backup">
                                    <div className="space-y-6">
                                        <AutoBackupSystem 
                                            setMessage={showMessage}
                                            setErrorMessage={showError}
                                        />
                                        <CompleteSystemExport 
                                            setMessage={showMessage}
                                            setErrorMessage={showError}
                                        />
                                    </div>
                                </TabsContent>

                                <TabsContent value="status-backup">
                                    <StatusBackupManager 
                                        setMessage={showMessage}
                                        setErrorMessage={showError}
                                    />
                                </TabsContent>

                                <TabsContent value="trial-requests">
                                    <div className="space-y-6">
                                        <GenerateTrialLinkButton 
                                            setMessage={showMessage}
                                            setErrorMessage={showError}
                                        />
                                        <TrialLinkApprovalManager 
                                            setMessage={showMessage}
                                            setErrorMessage={showError}
                                        />
                                    </div>
                                </TabsContent>
                            </div>
                        </Tabs>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}