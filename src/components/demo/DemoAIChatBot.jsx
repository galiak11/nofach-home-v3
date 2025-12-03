import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, MessageCircle, Minimize2 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function DemoAIChatBot({ apps, onAppLaunch }) {
    const [isMinimized, setIsMinimized] = React.useState(false);
    
    if (isMinimized) {
        return (
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="fixed bottom-4 right-4 z-50"
            >
                <Button
                    onClick={() => setIsMinimized(false)}
                    className="bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-gray-900 rounded-full p-3 shadow-2xl"
                >
                    <MessageCircle className="w-5 h-5" />
                </Button>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="fixed bottom-4 right-4 z-50 w-80"
        >
             <Card className="bg-gradient-to-br from-slate-800 to-slate-900 text-white shadow-2xl border-0">
                <CardHeader className="pb-2">
                     <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2 text-lg">
                            <Sparkles className="w-5 h-5 text-yellow-300" />
                            יועץ רוחני AI
                        </CardTitle>
                        <Button
                            onClick={() => setIsMinimized(true)}
                            variant="ghost"
                            size="sm"
                            className="text-white hover:bg-white/10 p-1 h-auto"
                        >
                            <Minimize2 className="w-4 h-4" />
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-slate-300 mb-4">
                        בגרסת הדגמה, היועץ יכול לעזור לך לפתוח את האפליקציות הזמינות.
                    </p>
                    <div className="space-y-2">
                    {apps.map(app => (
                        <Button key={app.id} variant="outline" className="w-full justify-start bg-white/10 border-white/20 hover:bg-white/20 text-white" onClick={() => onAppLaunch(app)}>
                            פתח את "{app.name}"
                        </Button>
                    ))}
                    </div>
                     <p className="text-xs text-slate-400 mt-3 text-center">לשיחה מלאה, יש לרכוש מנוי.</p>
                </CardContent>
             </Card>
        </motion.div>
    );
}