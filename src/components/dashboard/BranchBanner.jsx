import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    MapPin, Phone, Mail, Clock, User, X, ChevronLeft, ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function BranchBanner() {
    const [branches, setBranches] = useState([]);
    const [selectedBranch, setSelectedBranch] = useState(null);
    const [scrollPosition, setScrollPosition] = useState(0);

    useEffect(() => {
        loadBranches();
    }, []);

    const loadBranches = async () => {
        try {
            const branchesList = await base44.entities.Branch.filter({ status: 'active' }, 'order_index');
            setBranches(branchesList);
        } catch (error) {
            console.error('Error loading branches:', error);
        }
    };

    const scrollTabs = (direction) => {
        const container = document.getElementById('branch-tabs-container');
        if (!container) return;
        
        const scrollAmount = 200;
        const newPosition = direction === 'left' 
            ? scrollPosition - scrollAmount 
            : scrollPosition + scrollAmount;
        
        container.scrollTo({ left: newPosition, behavior: 'smooth' });
        setScrollPosition(newPosition);
    };

    if (branches.length === 0) return null;

    return (
        <div className="w-full bg-gradient-to-r from-purple-50 to-blue-50 py-4 px-4 border-b-2 border-purple-200">
            <div className="max-w-7xl mx-auto">
                <div className="flex items-center gap-3 mb-3">
                    <MapPin className="w-6 h-6 text-purple-600" />
                    <h3 className="text-xl font-bold text-purple-900">הסניפים שלנו</h3>
                    <Badge className="bg-purple-600 text-white">{branches.length} סניפים</Badge>
                </div>

                <div className="relative">
                    {branches.length > 5 && (
                        <>
                            <button
                                onClick={() => scrollTabs('left')}
                                className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/90 hover:bg-white shadow-lg rounded-full p-2"
                            >
                                <ChevronRight className="w-5 h-5 text-purple-600" />
                            </button>
                            <button
                                onClick={() => scrollTabs('right')}
                                className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/90 hover:bg-white shadow-lg rounded-full p-2"
                            >
                                <ChevronLeft className="w-5 h-5 text-purple-600" />
                            </button>
                        </>
                    )}

                    <div
                        id="branch-tabs-container"
                        className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide"
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                        {branches.map((branch) => (
                            <button
                                key={branch.id}
                                onClick={() => setSelectedBranch(branch)}
                                className={`
                                    shrink-0 px-6 py-3 rounded-lg font-medium transition-all
                                    ${selectedBranch?.id === branch.id
                                        ? 'bg-purple-600 text-white shadow-lg scale-105'
                                        : 'bg-white text-purple-700 hover:bg-purple-100 border-2 border-purple-200'
                                    }
                                `}
                            >
                                <div className="flex items-center gap-2">
                                    <MapPin className="w-4 h-4" />
                                    <span>{branch.city}</span>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                <AnimatePresence>
                    {selectedBranch && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-4"
                        >
                            <Card className="bg-white/90 backdrop-blur-sm border-2 border-purple-300">
                                <CardContent className="p-6">
                                    <div className="flex items-start justify-between mb-4">
                                        <div>
                                            <h4 className="text-2xl font-bold text-purple-900 mb-1">
                                                {selectedBranch.branch_name}
                                            </h4>
                                            <p className="text-purple-700">{selectedBranch.city}</p>
                                        </div>
                                        <Button
                                            onClick={() => setSelectedBranch(null)}
                                            variant="ghost"
                                            size="icon"
                                        >
                                            <X className="w-5 h-5" />
                                        </Button>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {selectedBranch.address && (
                                            <div className="flex items-start gap-2">
                                                <MapPin className="w-5 h-5 text-purple-600 mt-0.5" />
                                                <div>
                                                    <p className="text-sm text-gray-600">כתובת</p>
                                                    <p className="font-medium text-gray-900">{selectedBranch.address}</p>
                                                </div>
                                            </div>
                                        )}
                                        {selectedBranch.phone && (
                                            <div className="flex items-start gap-2">
                                                <Phone className="w-5 h-5 text-purple-600 mt-0.5" />
                                                <div>
                                                    <p className="text-sm text-gray-600">טלפון</p>
                                                    <a href={`tel:${selectedBranch.phone}`} className="font-medium text-purple-700 hover:underline">
                                                        {selectedBranch.phone}
                                                    </a>
                                                </div>
                                            </div>
                                        )}
                                        {selectedBranch.email && (
                                            <div className="flex items-start gap-2">
                                                <Mail className="w-5 h-5 text-purple-600 mt-0.5" />
                                                <div>
                                                    <p className="text-sm text-gray-600">מייל</p>
                                                    <a href={`mailto:${selectedBranch.email}`} className="font-medium text-purple-700 hover:underline">
                                                        {selectedBranch.email}
                                                    </a>
                                                </div>
                                            </div>
                                        )}
                                        {selectedBranch.manager_name && (
                                            <div className="flex items-start gap-2">
                                                <User className="w-5 h-5 text-purple-600 mt-0.5" />
                                                <div>
                                                    <p className="text-sm text-gray-600">מנהל הסניף</p>
                                                    <p className="font-medium text-gray-900">{selectedBranch.manager_name}</p>
                                                    {selectedBranch.manager_phone && (
                                                        <a href={`tel:${selectedBranch.manager_phone}`} className="text-sm text-purple-700 hover:underline">
                                                            {selectedBranch.manager_phone}
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                        {selectedBranch.opening_hours && (
                                            <div className="flex items-start gap-2 md:col-span-2">
                                                <Clock className="w-5 h-5 text-purple-600 mt-0.5" />
                                                <div>
                                                    <p className="text-sm text-gray-600">שעות פעילות</p>
                                                    <p className="font-medium text-gray-900">{selectedBranch.opening_hours}</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {selectedBranch.description && (
                                        <div className="mt-4 pt-4 border-t border-purple-200">
                                            <p className="text-gray-700">{selectedBranch.description}</p>
                                        </div>
                                    )}

                                    {selectedBranch.active_courses && selectedBranch.active_courses.length > 0 && (
                                        <div className="mt-4 pt-4 border-t border-purple-200">
                                            <p className="text-sm text-gray-600 mb-2">קורסים פעילים בסניף:</p>
                                            <div className="flex flex-wrap gap-2">
                                                {selectedBranch.active_courses.map((course, idx) => (
                                                    <Badge key={idx} className="bg-purple-100 text-purple-800">
                                                        {course}
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}