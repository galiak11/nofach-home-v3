import React, { useState, useEffect, useCallback } from 'react';
import { 
    Settings, Play, Volume2, Bell, Gift, Calendar, 
    MessageSquare, BookOpen, ChevronRight, ChevronLeft,
    Edit, Plus, Trash2, Save, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { SystemSettings } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

const iconsMap = {
    Settings, Play, Volume2, Bell, Gift, Calendar, 
    MessageSquare, BookOpen
};

const defaultMenuItems = [
    {
        id: 'about',
        title: 'אודות מרכז נופך',
        icon: 'BookOpen',
        description: 'היסטוריה וערכים',
        action_type: 'modal',
        action_data: 'about'
    },
    {
        id: 'contact',
        title: 'צור קשר',
        icon: 'MessageSquare',
        description: 'פרטי התקשרות',
        action_type: 'modal',
        action_data: 'contact'
    },
    {
        id: 'schedule',
        title: 'לוח פעילויות המרכז',
        icon: 'Calendar',
        description: 'שיעורים וקורסים',
        action_type: 'modal',
        action_data: 'courses'
    },
    {
        id: 'deals',
        title: 'מבצעי החודש',
        icon: 'Gift',
        description: 'הנחות ומבצעים',
        action_type: 'modal',
        action_data: 'announcements'
    },
    {
        id: 'notifications',
        title: 'הודעות חשובות',
        icon: 'Bell',
        description: 'עדכונים והודעות',
        action_type: 'modal',
        action_data: 'announcements'
    }
];

export default function EditableCubeSidebar({ 
    currentUser, 
    isAdmin, 
    onLogout, 
    onOpenModal,
    onShowAdminPanel,
    onShowContactModal,
    onShowLanguageModal,
    generateGuestLink
}) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [menuItems, setMenuItems] = useState(defaultMenuItems);
    const [isEditing, setIsEditing] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [showEditDialog, setShowEditDialog] = useState(false);

    const handleMenuItemClick = (item) => {
        if (item.action_type === 'modal' && item.action_data) {
            onOpenModal(item.action_data);
        } else if (item.action_type === 'open_url' && item.action_data) {
            window.open(item.action_data, '_blank');
        } else if (item.action_type === 'show_message' && item.action_data) {
            alert(item.action_data);
        }
    };

    const CubeMenuItem = ({ item, index }) => {
        const IconComponent = iconsMap[item.icon] || Settings;
        
        return (
            <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="relative group"
            >
                <button
                    onClick={() => handleMenuItemClick(item)}
                    className="w-full bg-gradient-to-br from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 text-white rounded-2xl p-4 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                >
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="flex-shrink-0 w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                                <IconComponent className="w-5 h-5" />
                            </div>
                            <div className="text-right flex-1 min-w-0">
                                <div className="font-bold text-sm leading-tight">
                                    {item.title}
                                </div>
                                <div className="text-xs text-teal-100 mt-0.5 truncate">
                                    {item.description}
                                </div>
                            </div>
                        </div>
                        <ChevronLeft className="w-4 h-4 flex-shrink-0 opacity-60" />
                    </div>
                </button>
            </motion.div>
        );
    };

    return (
        <div className="fixed right-0 top-0 h-full z-50 flex">
            <div className="bg-gradient-to-b from-teal-50 to-teal-100/50 backdrop-blur-sm w-20 border-l border-teal-200 flex flex-col items-center py-6 gap-4 shadow-lg">
                <button
                    onClick={onShowLanguageModal}
                    className="w-12 h-12 rounded-xl bg-teal-600 hover:bg-teal-700 text-white flex items-center justify-center shadow-md hover:shadow-lg transition-all"
                    title="שנה שפה"
                >
                    🌐
                </button>

                {isAdmin && (
                    <button
                        onClick={onShowAdminPanel}
                        className="w-12 h-12 rounded-xl bg-gray-600 hover:bg-gray-700 text-white flex items-center justify-center shadow-md hover:shadow-lg transition-all"
                        title="פאנל מנהל"
                    >
                        <Settings className="w-5 h-5" />
                    </button>
                )}

                <div className="flex-grow" />

                <button
                    onClick={onShowContactModal}
                    className="w-12 h-12 rounded-xl bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center shadow-md hover:shadow-lg transition-all"
                    title="צור קשר"
                >
                    <MessageSquare className="w-5 h-5" />
                </button>

                <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="w-12 h-12 rounded-xl bg-teal-600 hover:bg-teal-700 text-white flex items-center justify-center shadow-md hover:shadow-lg transition-all"
                    title="תפריט מורחב"
                >
                    {isExpanded ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
                </button>
            </div>

            <AnimatePresence>
                {isExpanded && (
                    <motion.div
                        initial={{ x: -320, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: -320, opacity: 0 }}
                        transition={{ type: 'spring', damping: 25 }}
                        className="w-80 bg-white/95 backdrop-blur-md border-l border-teal-200 shadow-2xl overflow-y-auto"
                    >
                        <div className="p-6">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-xl font-bold text-gray-900">תפריט מיוחד</h2>
                                <button
                                    onClick={() => setIsExpanded(false)}
                                    className="text-gray-400 hover:text-gray-600"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="space-y-3">
                                {menuItems.map((item, index) => (
                                    <CubeMenuItem key={item.id} item={item} index={index} />
                                ))}
                            </div>

                            {isAdmin && (
                                <div className="mt-6 pt-6 border-t border-gray-200">
                                    <button
                                        onClick={() => {
                                            setEditingItem(null);
                                            setShowEditDialog(true);
                                        }}
                                        className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-3 px-4 flex items-center justify-center gap-2 font-medium shadow-md"
                                    >
                                        <Plus className="w-4 h-4" />
                                        הוסף פריט תפריט
                                    </button>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}