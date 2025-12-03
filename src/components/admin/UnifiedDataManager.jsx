
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import {
    Users, Database, Mail, Trash2, UserPlus, ArrowRight
} from 'lucide-react';

// Imports for shadcn/ui Tabs components
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

// Assuming these new manager components exist in the same directory or a sub-directory
import DuplicateCleaner from './DuplicateCleaner';
import LeadManager from './LeadManager';
import EmailCampaignManager from './EmailCampaignManager';
import DataRecovery from './DataRecovery';
import LeadToClientConverter from './LeadToClientConverter'; // New import

export default function UnifiedDataManager({ refreshAdminPanelData, setMessage, setErrorMessage }) {
    // Renamed activeView to activeTab for consistency with the Tabs component
    const [activeTab, setActiveTab] = useState('leads'); // Default to 'leads'

    return (
        <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-lg p-3">
                <h3 className="text-lg font-bold mb-2 text-gray-800">ניהול נתונים</h3>
                {/* Replaced the old button group navigation with the new Tabs component */}
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="grid grid-cols-3 gap-2 bg-gray-100 p-1 rounded-lg">
                        <TabsTrigger value="clients" className="flex items-center gap-2">
                            <Users className="w-4 h-4" />
                            לקוחות
                        </TabsTrigger>
                        <TabsTrigger value="leads" className="flex items-center gap-2">
                            <UserPlus className="w-4 h-4" />
                            לידים
                        </TabsTrigger>
                        <TabsTrigger value="converter" className="flex items-center gap-2">
                            <ArrowRight className="w-4 h-4" />
                            המרת לידים
                        </TabsTrigger>
                        {/* Existing managers integrated into the new Tabs structure */}
                        <TabsTrigger value="email_campaigns" className="flex items-center gap-2">
                            <Mail className="w-4 h-4" />
                            קמפיינים - שליחת מיילים
                        </TabsTrigger>
                        <TabsTrigger value="data_recovery" className="flex items-center gap-2">
                            <Database className="w-4 h-4" />
                            שחזור נתונים
                        </TabsTrigger>
                        <TabsTrigger value="duplicate_cleaner" className="flex items-center gap-2">
                            <Trash2 className="w-4 h-4" />
                            ניקוי כפילויות
                        </TabsTrigger>
                    </TabsList>

                    {/* Content for each tab, now directly as children of Tabs */}
                    <TabsContent value="clients" className="mt-4">
                        <div className="p-4 bg-white rounded-xl shadow-lg">
                            <p className="text-gray-600">ניהול לקוחות: פאנל זה יפותח בעתיד.</p>
                        </div>
                    </TabsContent>

                    <TabsContent value="leads" className="mt-4">
                        <LeadManager setMessage={setMessage} setErrorMessage={setErrorMessage} />
                    </TabsContent>

                    <TabsContent value="email_campaigns" className="mt-4">
                        <EmailCampaignManager setMessage={setMessage} setErrorMessage={setErrorMessage} clearMessages={() => {
                            setMessage('');
                            setErrorMessage('');
                        }} />
                    </TabsContent>

                    <TabsContent value="data_recovery" className="mt-4">
                        <DataRecovery setMessage={setMessage} setErrorMessage={setErrorMessage} />
                    </TabsContent>

                    <TabsContent value="duplicate_cleaner" className="mt-4">
                        <DuplicateCleaner setMessage={setMessage} setErrorMessage={setErrorMessage} />
                    </TabsContent>

                    <TabsContent value="converter" className="mt-4">
                        <LeadToClientConverter
                            setMessage={setMessage}
                            setErrorMessage={setErrorMessage}
                            clearMessages={() => {
                                setMessage('');
                                setErrorMessage('');
                            }}
                        />
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}
