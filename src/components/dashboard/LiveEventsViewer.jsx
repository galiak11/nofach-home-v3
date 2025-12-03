
import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Radio, Calendar, Clock, Users, ExternalLink, Bell, X } from 'lucide-react';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

export default function LiveEventsViewer({ currentUser }) {
    const [liveEvents, setLiveEvents] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadEvents();
        loadNotifications();
        
        // רענון כל 30 שניות
        const interval = setInterval(() => {
            loadEvents();
            loadNotifications();
        }, 30000);
        
        return () => clearInterval(interval);
    }, [currentUser]);

    const loadEvents = async () => {
        try {
            const now = new Date();
            const events = await base44.entities.LiveEvent.list('-scheduled_start');
            
            // סינון אירועים רלוונטיים
            const relevantEvents = events.filter(event => {
                const scheduledStart = new Date(event.scheduled_start);
                const scheduledEnd = event.scheduled_end ? new Date(event.scheduled_end) : null;
                
                // מציג אירועים שמתחילים עוד מעט או פעילים או בשבוע הקרוב
                const isUpcoming = scheduledStart > now && scheduledStart < new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
                const isLive = event.status === 'live';
                const isToday = scheduledStart.toDateString() === now.toDateString();
                
                return isLive || isToday || isUpcoming;
            });

            setLiveEvents(relevantEvents);
        } catch (error) {
            console.error('Error loading events:', error);
            setLiveEvents([]);
        } finally {
            setIsLoading(false);
        }
    };

    const loadNotifications = async () => {
        // אם אין משתמש מחובר - לא טוענים התראות
        if (!currentUser || !currentUser.id) {
            setNotifications([]);
            return;
        }
        
        try {
            const userNotifications = await base44.entities.LiveNotification.filter({
                user_id: currentUser.id,
                in_app_read: false
            });
            
            setNotifications(userNotifications || []);
        } catch (error) {
            console.error('Error loading notifications:', error);
            setNotifications([]);
        }
    };

    const markNotificationAsRead = async (notificationId) => {
        try {
            await base44.entities.LiveNotification.update(notificationId, {
                in_app_read: true
            });
            
            setNotifications(prev => prev.filter(n => n.id !== notificationId));
        } catch (error) {
            console.error('Error marking notification:', error);
        }
    };

    const getEventStatus = (event) => {
        if (event.status === 'live') {
            return { text: '🔴 חי עכשיו', color: 'bg-red-600 animate-pulse' };
        }
        
        const now = new Date();
        const start = new Date(event.scheduled_start);
        const diffMinutes = Math.floor((start - now) / (1000 * 60));
        
        if (diffMinutes <= 30 && diffMinutes > 0) {
            return { text: `מתחיל בעוד ${diffMinutes} דקות`, color: 'bg-orange-600 animate-pulse' };
        }
        
        return { text: 'מתוכנן', color: 'bg-blue-600' };
    };

    const hasUserPaid = (event) => {
        if (!event.is_paid) return true; // שידור חינמי
        if (!currentUser || !currentUser.id) return false;
        return event.paid_users && event.paid_users.includes(currentUser.id);
    };

    const handleJoinEvent = (event) => {
        // במקום לפתוח ישירות את הזום, מעבירים לדף רישום
        window.location.href = `/LiveStreamRegister?event=${event.id}`;
    };

    if (isLoading) return null;
    if (liveEvents.length === 0 && notifications.length === 0) return null;

    // Find the currently live event to display prominently
    // Removed the large live banner, now a live event is handled within the general events list.
    const currentlyLiveEvent = liveEvents.find(event => event.status === 'live');
    // Filter out the prominent live event from the general list
    // Since the prominent banner is removed, all live events can be displayed in the general list.
    // If a live event exists, it will still be marked as "live" and offer an immediate join button within its card.
    const otherEvents = liveEvents; // All relevant events, including currently live ones.

    return (
        <div className="mb-8 space-y-4">

            {/* התראות in-app */}
            <AnimatePresence>
                {notifications.map(notification => (
                    <motion.div
                        key={notification.id}
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl shadow-2xl p-4"
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-3 flex-1">
                                <Bell className="w-6 h-6 flex-shrink-0 mt-1 animate-bounce" />
                                <div className="flex-1">
                                    <h3 className="font-bold text-lg mb-1">
                                        {notification.notification_type === 'announcement' && '📢 שידור חדש הוכרז!'}
                                        {notification.notification_type === 'reminder' && '⏰ תזכורת לשידור'}
                                        {notification.notification_type === 'live_now' && '🔴 שידור חי עכשיו!'}
                                    </h3>
                                    <p className="text-white/90">
                                        שידור חדש מתוכנן - בדוק למטה לפרטים
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => markNotificationAsRead(notification.id)}
                                className="text-white/80 hover:text-white transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                    </motion.div>
                ))}
            </AnimatePresence>

            {/* אירועים */}
            <div className="space-y-4">
                {otherEvents.map(event => {
                    const status = getEventStatus(event);
                    const userPaid = hasUserPaid(event);
                    
                    return (
                        <motion.div
                            key={event.id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                        >
                            <Card className="overflow-hidden border-2 border-red-200 shadow-xl">
                                <CardContent className="p-0">
                                    <div className="bg-gradient-to-r from-red-600 to-pink-600 text-white p-4">
                                        <div className="flex items-center justify-between flex-wrap gap-3">
                                            <div className="flex items-center gap-3">
                                                <Radio className="w-6 h-6 animate-pulse" />
                                                <div>
                                                    <h3 className="text-xl font-bold">{event.title}</h3>
                                                    {event.instructor_name && (
                                                        <p className="text-white/90 text-sm">
                                                            👨‍🏫 {event.instructor_name}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex gap-2 flex-wrap">
                                                <Badge className={`${status.color} text-white text-sm px-3 py-1`}>
                                                    {status.text}
                                                </Badge>
                                                {event.is_paid && (
                                                    <Badge className="bg-yellow-500 text-white text-sm px-3 py-1">
                                                        💰 ₪{event.price}
                                                    </Badge>
                                                )}
                                                {event.is_paid && userPaid && (
                                                    <Badge className="bg-green-500 text-white text-sm px-3 py-1">
                                                        ✅ שולם
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-4 bg-white">
                                        {event.description && (
                                            <p className="text-gray-700 mb-4">{event.description}</p>
                                        )}

                                        {event.is_paid && event.payment_description && (
                                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                                                <p className="text-sm text-yellow-900">
                                                    <strong>💡 מה כולל:</strong> {event.payment_description}
                                                </p>
                                            </div>
                                        )}

                                        <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-4">
                                            <div className="flex items-center gap-2">
                                                <Calendar className="w-4 h-4" />
                                                {format(new Date(event.scheduled_start), 'EEEE, d בMMMM yyyy', { locale: he })}
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Clock className="w-4 h-4" />
                                                {format(new Date(event.scheduled_start), 'HH:mm')}
                                            </div>
                                        </div>

                                        {event.is_paid && !userPaid ? (
                                            <div className="space-y-2">
                                                <Button
                                                    onClick={() => handleJoinEvent(event)}
                                                    className="w-full bg-yellow-500 hover:bg-yellow-600 text-gray-900 font-bold text-lg h-12"
                                                >
                                                    💳 רכוש גישה - ₪{event.price}
                                                </Button>
                                                <p className="text-xs text-center text-gray-500">
                                                    לאחר התשלום תוכל לראות את קישור הזום
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="space-y-2">
                                                <Button
                                                    onClick={() => handleJoinEvent(event)}
                                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-lg h-12"
                                                >
                                                    <ExternalLink className="w-5 h-5 mr-2" />
                                                    {event.status === 'live' ? 'הצטרף לשידור עכשיו!' : 'קישור לשידור'}
                                                </Button>

                                                {event.zoom_meeting_id && (
                                                    <div className="bg-gray-50 rounded-lg p-3 text-sm">
                                                        <div className="flex justify-between items-center">
                                                            <span className="text-gray-600">מזהה פגישה:</span>
                                                            <span className="font-mono font-bold">{event.zoom_meeting_id}</span>
                                                        </div>
                                                        {event.zoom_password && (
                                                            <div className="flex justify-between items-center mt-1">
                                                                <span className="text-gray-600">סיסמה:</span>
                                                                <span className="font-mono font-bold">{event.zoom_password}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
}
