
import React, { useState, useEffect } from 'react';
import { RegisteredUser } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PlusCircle, Search, Download } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import UserTable from '../components/users/UserTable';
import UserForm from '../components/users/UserForm';

export default function RegisteredUsersPage() {
    const [users, setUsers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isFormOpen, setIsFormOpen] = useState(false);

    const fetchUsers = async () => {
        const userList = await RegisteredUser.list('-created_date');
        setUsers(userList);
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const filteredUsers = users.filter(user =>
        (user.full_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (user.email?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (user.phone?.toLowerCase() || '').includes(searchTerm.toLowerCase())
    );

    const handleUserCreated = () => {
        fetchUsers();
        setIsFormOpen(false);
    };

    const handleExportCSV = () => {
        if (filteredUsers.length === 0) {
            alert("אין נתונים לייצוא.");
            return;
        }

        const headers = ["שם מלא", "תעודת זהות", "כתובת", "טלפון", "אימייל", "תאריך יצירה"];
        const csvRows = [headers.join(',')];

        filteredUsers.forEach(user => {
            const row = [
                `"${user.full_name || ''}"`,
                `"${user.id_number || ''}"`,
                `"${user.address || ''}"`,
                `"${user.phone || ''}"`,
                `"${user.email || ''}"`,
                `"${new Date(user.created_date).toLocaleString('he-IL')}"`
            ];
            csvRows.push(row.join(','));
        });

        const csvString = csvRows.join('\n');
        // Add BOM for Excel to recognize UTF-8
        const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", "registered_users.csv");
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };


    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" dir="rtl">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-gray-900">משתמשים רשומים</h1>
                <div className="flex gap-2">
                    <Button onClick={handleExportCSV} variant="outline" className="flex items-center gap-2">
                        <Download className="w-5 h-5" />
                        ייצא ל-Excel
                    </Button>
                    <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                        <DialogTrigger asChild>
                            <Button className="flex items-center gap-2">
                                <PlusCircle className="w-5 h-5" />
                                הוסף משתמש חדש
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>יצירת משתמש חדש</DialogTitle>
                            </DialogHeader>
                            <UserForm onSubmitSuccess={handleUserCreated} />
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            <div className="mb-6 relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                    placeholder="חפש לפי שם, מייל או טלפון..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pr-10 h-11"
                />
            </div>

            <UserTable users={filteredUsers} />
        </div>
    );
}
