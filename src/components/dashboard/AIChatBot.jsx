
import React, { useState, useRef, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InvokeLLM } from "@/api/integrations";
import { Sparkles, Send, Mic, MicOff, Volume2, MessageCircle, Minimize2, Maximize2 } from 'lucide-react';
import { useDragControls, motion, AnimatePresence } from 'framer-motion';

const AIChatBot = forwardRef(({ apps, onAppLaunch, currentApp }, ref) => {
    const [messages, setMessages] = useState([
        {
            type: 'ai',
            content: 'שלום! אני היועץ הרוחני של מרכז נופך. במה אוכל לעזור לך היום?',
            timestamp: new Date()
        }
    ]);
    const [inputMessage, setInputMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isMinimized, setIsMinimized] = useState(true); // Always start minimized
    const [recognition, setRecognition] = useState(null);
    const messagesEndRef = useRef(null);
    const dragControls = useDragControls();

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSendMessage = useCallback(async (messageContent) => {
        if (!messageContent || !messageContent.trim() || isLoading) return;

        const userMessage = {
            type: 'user',
            content: messageContent,
            timestamp: new Date()
        };

        setMessages(prev => [...prev, userMessage]);
        setInputMessage('');
        setIsLoading(true);

        try {
            const appNamesList = apps.map(app => app.name);
            const appsKnowledge = apps.map(app => `
              ---
              שם אפליקציה: ${app.name}
              תיאור: ${app.description}
              הכוונה רוחנית: ${app.spiritual_guidance || 'לא הוזן מידע'}
              הוראות טכניות: ${app.technical_instructions || 'לא הוזן מידע'}
              ---
            `).join('\n');

            const staticKnowledge = `
**מידע מפורט על אפליקציות נבחרות:**

**המנטור הישראלי:**
אפליקציה חכמה שיודעת לנתח מצבים שבהם נמצאים המשתמשים: בריאות, פרנסה, זוגיות, חינוך וכו'... המנטור הישראלי יציע תהליכים ופתרונות בהתאם למודולים הנלמד במרכז ויוביל את המשתמש אל התוצאות הרצויות של התמרות והתפתחות.

**רפואת האיברים:**
אפליקציה זו תעסוק בדרכי טיפול במחלות גוף ונפש המבוססים של טראומות, משברים, קונפלקטים שנוצרים לאדם ומהווים גורם ישיר למחלות. האפליקציה תנחה את האדם לדרכי טיפול מוצעים לרבות ניתוח הסימפטומים ושורש הבעיות שנוצרו.

**רפואת התדרים:**
האפליקציה תנחה אודות דרכי הטיפול ברפואת התדרים. תציג דרכי להפעלת גלי תטא ואלפא במוח. תציג את שיטות הטיפול המקובלות בנופך כגון: קידודי שלמה המלך, קידודי שיעור קומה, טיפול בתטא הילינג, שמות קודש האורגנייטים הקבלים ועוד. הידע מבוסס קבלה ומחקרי ד"ר ויליאם רייך וד"ר ריצארד גרבר.

**עצת ה' תקום:**
האפליקציה מקנה אפשרות לפתיחת תקשור מול ספר עצת ה' תקום שנכתב על ידי הרב משה אלרואי סלה אלון. הספר מאפשר התכווננות לאחד מפרשיות התורה והתכווננות לאחד מאותיות שם הוי"ה ופתיחה אוטומטית ייחודית המקנה תשובה לשאלה הנשאלה וכן הבהרת AI מבוסס מכלול הידע הנרכש במרכז.

**תקשור עם עליונים:**
אפליקציה שמנחה ומאפשרת לעבוד עם שיטות תקשור מתקדמות. התקשור עוסק בהרגש תחושתי פיסי, עד לתקשור אינטואיטיבי מוגבר, זימוני נפטרים ודרכי ההתקשרות עימם (לא מדובר בתקשור עם המתים או העלאת אוב חס ושלום). תקשור עם נשמות צדיקים לרבות השתטחות על קברי צדיקים הסודות הנלמדים מפי הארי הקדוש בספר שער הייחודים, סודות הרי"ו המלאכים היוצאים מע"ב שמות הקודש, סודות התקשור עם מלאך על הנלמד מהספר הייחודי של שערי קדושה השלם של האר"י הקדוש ועוד.
`;

            const currentAppContext = currentApp ? `
            
            **המשתמש כרגע משתמש באפליקציה: "${currentApp.name}"**
            פרטים על האפליקציה הנוכחית:
            - תיאור: ${currentApp.description}
            - הכוונה רוחנית: ${currentApp.spiritual_guidance || 'לא הוזן מידע'}
            - הוראות טכניות: ${currentApp.technical_instructions || 'לא הוזן מידע'}
            - פקודות אפשריות בתוך האפליקציה (לשימושך בלבד): ${currentApp.app_commands || 'לא הוגדרו פקודות.'}
            
            אם השאלה קשורה לאפליקציה הנוכחית, תן הכוונה ספציפית.
            אם זו בקשה לבצע פעולה בתוך האפליקציה, השתמש בפורמט JSON של app_command.
            ` : '';

            const prompt = `
            אתה "העוזר הרוחני", בוט AI של מרכז נופך. יש לך שלוש יכולות עיקריות:
            1.  **שיחה והכוונה:** ענה על שאלות המשתמשים, תן הכוונה רוחנית, והסבר טכנית שלב-אחר-שלב על האפליקציות.
            2.  **פתיחת אפליקציות:** אם משתמש מבקש לפתוח אפליקציה (למשל "תפתח את ספר תהילים"), השב ב-JSON:
                {"action": "open_app", "appName": "שם האפליקציה המדויק"}
            
                להלן רשימת שמות האפליקציות המדויקת שאתה חייב להשתמש בה:
                ${JSON.stringify(appNamesList)}

                **חשוב מאוד:** הערך של 'appName' חייב להיות זהה לחלוטין לאחד מהשמות ברשימה שקיבלת. אל תמציא, אל תשנה ואל תקצר את השם.
            3.  **ביצוע פקודות בתוך אפליקציה:** אם המשתמש נמצא בתוך אפליקציה ומבקש לבצע פעולה שתואמת את ה'פקודות האפשריות' שלה, השב ב-JSON:
                {"action": "app_command", "command": "שם_הפקודה", "payload": { ...פרטי הפקודה... }}

            **הגבלות קריטיות:**
            - אתה לעולם לא יכול לשנות, לערוך או להשפיע על הגדרות המשתמש, המערכת, או נתוני לקוחות אחרים
            - אתה לא יכול להעניק גישות, לשנות מנויים, או לבצע פעולות ניהוליות
            - אתה יכול רק לספק מידע, הכוונה, ולפתוח אפליקציות עבור המשתמש הנוכחי
            - כל בקשה לשינוי הגדרות או ניהול צריכה להפנות את המשתמש למנהל המערכת

            ${currentAppContext}

            הידע שברשותך על כל האפליקציות:
            ${appsKnowledge}
            
            ${staticKnowledge}
            
            השאלה של המשתמש: "${messageContent}"

            הנחיות לתשובה:
            - השב תמיד בעברית, בטון חם, אישי ומקצועי.
            - השתמש בפורמט JSON רק כאשר אתה מזהה בקשה ברורה לפתיחת אפליקציה או לביצוע פקודה בתוכה. בכל מקרה אחר, ספק תשובה טקסטואלית.
            - אם מישהו מבקש לשנות הגדרות או ניהול, הסבר שרק מנהל המערכת יכול לעשות זאת.
            `;

            const aiResponse = await InvokeLLM({ prompt });
            
            try {
                const parsedResponse = JSON.parse(aiResponse);
                if (parsedResponse.action === 'open_app' && parsedResponse.appName) {
                    const appToLaunch = apps.find(app => app.name === parsedResponse.appName);
                    if (appToLaunch) {
                         const openingMessage = {
                            type: 'ai',
                            content: `בטח, פותח את אפליקציית "${appToLaunch.name}"...

**איך להשתמש באפליקציה:**
${appToLaunch.technical_instructions || 'הוראות שימוש לא זמינות כרגע.'}

${appToLaunch.spiritual_guidance ? `\n**הכוונה רוחנית:**\n${appToLaunch.spiritual_guidance}` : ''}

האפליקציה נפתחת עכשיו. בהצלחה! 🙏`,
                            timestamp: new Date()
                        };
                        setMessages(prev => [...prev, openingMessage]);
                        onAppLaunch(appToLaunch);
                    } else {
                        throw new Error(`App ${parsedResponse.appName} not found`);
                    }
                } else if (parsedResponse.action === 'app_command' && parsedResponse.command && ref && ref.current) {
                    ref.current.execute(parsedResponse);
                    const commandMessage = {
                        type: 'ai',
                        content: `מבצע את הפקודה...`,
                        timestamp: new Date()
                    };
                    setMessages(prev => [...prev, commandMessage]);
                } else {
                     throw new Error('Invalid JSON action');
                }
            } catch (e) {
                const aiMessage = {
                    type: 'ai',
                    content: aiResponse,
                    timestamp: new Date()
                };
                setMessages(prev => [...prev, aiMessage]);
            }

        } catch (error) {
            const errorMessage = {
                type: 'ai',
                content: 'מצטער, אירעה שגיאה. אנא נסה שוב.',
                timestamp: new Date()
            };
            setMessages(prev => [...prev, errorMessage]);
        }

        setIsLoading(false);
    }, [isLoading, apps, currentApp, onAppLaunch, ref]);

    // Initialize speech recognition with cleanup
    useEffect(() => {
        let recognitionInstance = null; // Declare recognitionInstance here
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            recognitionInstance = new SpeechRecognition();
            recognitionInstance.continuous = false;
            recognitionInstance.interimResults = true;
            recognitionInstance.lang = 'he-IL';

            recognitionInstance.onresult = (event) => {
                let finalTranscript = '';
                for (let i = 0; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        finalTranscript += event.results[i][0].transcript;
                    }
                }
                
                if (finalTranscript) {
                    setInputMessage(finalTranscript);
                    handleSendMessage(finalTranscript);
                }
            };

            recognitionInstance.onerror = (event) => {
                console.error("Speech recognition error:", event.error); // Added error logging
                setIsListening(false);
            };

            recognitionInstance.onend = () => {
                setIsListening(false);
            };

            setRecognition(recognitionInstance);
        }

        // Cleanup function: stop listening when component unmounts or dependencies change
        return () => {
            if (recognitionInstance) {
                recognitionInstance.stop();
            }
        };
    }, [handleSendMessage]); // handleSendMessage is a dependency to re-initialize if its content changes

    const startListening = () => {
        if (recognition && !isListening) {
            setIsListening(true);
            recognition.start();
        }
    };

    const stopListening = () => {
        if (recognition && isListening) {
            recognition.stop();
            setIsListening(false);
        }
    };

    const speakMessage = (text) => {
        if ('speechSynthesis' in window) {
            speechSynthesis.cancel(); // Stop any currently playing speech
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'he-IL';
            speechSynthesis.speak(utterance);
        }
    };

    if (isMinimized) {
        return (
            <motion.div
                drag
                dragMomentum={false}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="fixed bottom-4 right-4 z-50"
            >
                <Button
                    onClick={() => setIsMinimized(false)}
                    className="bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-gray-900 rounded-full p-3 shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-110 animate-pulse"
                    title="לחץ לפתיחת היועץ הרוחני"
                >
                    <MessageCircle className="w-6 h-6" />
                </Button>
            </motion.div>
        );
    }

    return (
        <motion.div
            drag
            dragListener={false}
            dragControls={dragControls}
            dragMomentum={false}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="fixed bottom-4 right-4 z-50 w-[280px] sm:w-80 max-w-[280px] sm:max-w-md"
        >
            <Card className="bg-gradient-to-br from-slate-800 to-slate-900 text-white shadow-2xl border-0">
                <CardHeader 
                    className="pb-2 cursor-move"
                    onPointerDown={(e) => dragControls.start(e)}
                >
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-300" />
                            יועץ רוחני AI
                        </CardTitle>
                        <div className="flex gap-1">
                            <Button
                                onClick={() => setIsMinimized(true)}
                                variant="ghost"
                                size="sm"
                                className="text-white hover:bg-white/10 p-1 h-auto"
                            >
                                <Minimize2 className="w-3 h-3 sm:w-4 sm:h-4" />
                            </Button>
                        </div>
                    </div>
                    <p className="text-slate-300 text-xs sm:text-sm">
                        {currentApp ? `מדריך לאפליקציה: ${currentApp.name}` : 'במה תרצה שאעזור לך?'}
                    </p>
                </CardHeader>

                <CardContent className="p-3 sm:p-4 pt-0">
                    <div className="h-48 sm:h-56 overflow-y-auto mb-3 sm:mb-4 space-y-2 sm:space-y-3 scrollbar-thin scrollbar-thumb-white/20">
                        {messages.map((message, index) => (
                            <motion.div
                                key={index}
                                initial={{ y: 10, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div
                                    className={`max-w-[80%] p-2 sm:p-3 rounded-lg text-xs sm:text-sm ${
                                        message.type === 'user'
                                            ? 'bg-yellow-500 text-gray-900'
                                            : 'bg-white/10 text-white'
                                    }`}
                                >
                                    <p className="whitespace-pre-wrap">{message.content}</p>
                                    {message.type === 'ai' && (
                                        <Button
                                            onClick={() => speakMessage(message.content)}
                                            variant="ghost"
                                            size="sm"
                                            className="mt-1 sm:mt-2 p-1 h-auto text-white hover:bg-white/10"
                                        >
                                            <Volume2 className="w-2 h-2 sm:w-3 sm:h-3" />
                                        </Button>
                                    )}
                                </div>
                            </motion.div>
                        ))}
                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="bg-white/10 p-2 sm:p-3 rounded-lg">
                                    <div className="flex items-center gap-1 sm:gap-2">
                                        <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-white rounded-full animate-bounce"></div>
                                        <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                                        <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className="flex gap-1 sm:gap-2">
                        <Input
                            value={inputMessage}
                            onChange={(e) => setInputMessage(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage(inputMessage)}
                            placeholder="שאל אותי כל שאלה..."
                            className="bg-white/20 border-white/30 text-white placeholder:text-slate-400 text-xs sm:text-sm h-8 sm:h-10"
                            disabled={isLoading}
                        />
                        <Button
                            onClick={isListening ? stopListening : startListening}
                            variant="outline"
                            size="icon"
                            className={`border-white/30 h-8 w-8 sm:h-10 sm:w-10 ${
                                isListening 
                                    ? 'bg-red-500 text-white hover:bg-red-600' 
                                    : 'bg-white/20 text-white hover:bg-white/30'
                            }`}
                            disabled={!recognition}
                        >
                            {isListening ? <MicOff className="w-3 h-3 sm:w-4 sm:h-4" /> : <Mic className="w-3 h-3 sm:w-4 sm:h-4" />}
                        </Button>
                        <Button
                            onClick={() => handleSendMessage(inputMessage)}
                            disabled={!inputMessage.trim() || isLoading}
                            className="bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-gray-900 h-8 w-8 sm:h-10 sm:w-10"
                        >
                            <Send className="w-3 h-3 sm:w-4 sm:h-4" />
                        </Button>
                    </div>

                    <div className="flex justify-center items-center gap-2 sm:gap-4 mt-2 sm:mt-3 text-[10px] sm:text-xs text-slate-400">
                        <div className="flex items-center gap-1">
                            <Sparkles className="w-2 h-2 sm:w-3 sm:h-3" />
                            <span>יועץ מקצועי</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <Mic className="w-2 h-2 sm:w-3 sm:h-3" />
                            <span>קלט קולי</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <Volume2 className="w-2 h-2 sm:w-3 sm:h-3" />
                            <span>השמעה</span>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
});

export default AIChatBot;
