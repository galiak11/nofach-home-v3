import React, { useState, useRef, useEffect } from 'react';
import { InvokeLLM } from "@/api/integrations";
import { Sparkles, Send, Mic, MicOff, Volume2, MessageCircle, Minimize2, X } from 'lucide-react';

// ====== קוד בוט להטמעה באפליקציות ======
// העתק את הקוד הזה ושלב אותו בכל אפליקציה בנפרד
export default function AppBot({ appName, appDescription, appGuidance }) {
    const [messages, setMessages] = useState([
        {
            type: 'ai',
            content: `שלום! אני היועץ הרוחני של "${appName}". במה אוכל לעזור לך באפליקציה הזו?`,
            timestamp: new Date()
        }
    ]);
    const [inputMessage, setInputMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [isVisible, setIsVisible] = useState(true);
    const [recognition, setRecognition] = useState(null);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSendMessage = async (messageContent) => {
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
            const prompt = `
            אתה היועץ הרוחני של מרכז נופך עבור אפליקציית "${appName}".
            
            פרטי האפליקציה:
            - שם: ${appName}
            - תיאור: ${appDescription || 'לא סופק תיאור'}
            - הכוונה רוחנית: ${appGuidance || 'לא סופקה הכוונה'}
            
            תפקידך:
            1. לענות על שאלות הקשורות לאפליקציה הזו
            2. לתת הכוונה רוחנית ספציפית
            3. להסביר איך להשתמש באפליקציה
            4. לתמוך ולעודד את המשתמש
            
            השאלה: "${messageContent}"
            
            הנחיות:
            - השב תמיד בעברית
            - היה חם, אישי ומקצועי
            - התמקד באפליקציה הנוכחית
            - תן הכוונה מעשית וברורה
            `;

            const aiResponse = await InvokeLLM({ prompt });
            
            const aiMessage = {
                type: 'ai',
                content: aiResponse,
                timestamp: new Date()
            };
            setMessages(prev => [...prev, aiMessage]);

        } catch (error) {
            const errorMessage = {
                type: 'ai',
                content: 'מצטער, אירעה שגיאה. אנא נסה שוב.',
                timestamp: new Date()
            };
            setMessages(prev => [...prev, errorMessage]);
        }

        setIsLoading(false);
    };

    // Initialize speech recognition
    useEffect(() => {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            const recognitionInstance = new SpeechRecognition();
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
                    // שליחה אוטומטית בסיום ההקלטה
                    handleSendMessage(finalTranscript);
                }
            };

            recognitionInstance.onerror = () => {
                setIsListening(false);
            };

            recognitionInstance.onend = () => {
                setIsListening(false);
            };

            setRecognition(recognitionInstance);
        }
    }, []);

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
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'he-IL';
            speechSynthesis.speak(utterance);
        }
    };

    if (!isVisible) return null;

    if (isMinimized) {
        return (
            <div className="fixed bottom-4 right-4 z-50">
                <button
                    onClick={() => setIsMinimized(false)}
                    className="bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-gray-900 rounded-full p-4 shadow-2xl"
                    style={{ direction: 'rtl' }}
                >
                    <MessageCircle className="w-6 h-6" />
                </button>
            </div>
        );
    }

    return (
        <div className="fixed bottom-4 right-4 z-50 w-80 max-w-[90vw]" style={{ direction: 'rtl' }}>
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 text-white shadow-2xl border-0 rounded-lg">
                <div className="p-4 pb-3 border-b border-white/10">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Sparkles className="w-5 h-5 text-yellow-300" />
                            <h3 className="text-lg font-semibold">יועץ רוחני AI</h3>
                        </div>
                        <div className="flex gap-1">
                            <button
                                onClick={() => setIsMinimized(true)}
                                className="text-white hover:bg-white/10 p-1 rounded"
                            >
                                <Minimize2 className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setIsVisible(false)}
                                className="text-white hover:bg-white/10 p-1 rounded"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                    <p className="text-slate-300 text-sm mt-1">
                        מדריך עבור: {appName}
                    </p>
                </div>

                <div className="p-4">
                    <div className="h-56 overflow-y-auto mb-4 space-y-3">
                        {messages.map((message, index) => (
                            <div
                                key={index}
                                className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div
                                    className={`max-w-[80%] p-3 rounded-lg text-sm ${
                                        message.type === 'user'
                                            ? 'bg-yellow-500 text-gray-900'
                                            : 'bg-white/10 text-white'
                                    }`}
                                >
                                    <p className="whitespace-pre-wrap">{message.content}</p>
                                    {message.type === 'ai' && (
                                        <button
                                            onClick={() => speakMessage(message.content)}
                                            className="mt-2 p-1 text-white hover:bg-white/10 rounded"
                                        >
                                            <Volume2 className="w-3 h-3" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="bg-white/10 p-3 rounded-lg">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 bg-white rounded-full animate-bounce"></div>
                                        <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                                        <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={inputMessage}
                            onChange={(e) => setInputMessage(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage(inputMessage)}
                            placeholder="שאל אותי כל שאלה..."
                            className="flex-1 bg-white/20 border border-white/30 text-white placeholder:text-slate-400 rounded-md px-3 py-2 text-sm"
                            disabled={isLoading}
                        />
                        <button
                            onClick={isListening ? stopListening : startListening}
                            className={`border border-white/30 p-2 rounded-md ${
                                isListening 
                                    ? 'bg-red-500 text-white hover:bg-red-600' 
                                    : 'bg-white/20 text-white hover:bg-white/30'
                            }`}
                            disabled={!recognition}
                        >
                            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                        </button>
                        <button
                            onClick={() => handleSendMessage(inputMessage)}
                            disabled={!inputMessage.trim() || isLoading}
                            className="bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-gray-900 p-2 rounded-md disabled:opacity-50"
                        >
                            <Send className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="flex justify-center items-center gap-4 mt-3 text-xs text-slate-400">
                        <div className="flex items-center gap-1">
                            <Sparkles className="w-3 h-3" />
                            <span>יועץ מקצועי</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <Mic className="w-3 h-3" />
                            <span>קלט קולי</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <Volume2 className="w-3 h-3" />
                            <span>השמעה</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* 
=======================================
קוד להטמעה באפליקציות קיימות
=======================================

כדי להטמיע את הבוט באפליקציה קיימת, העתק את הקוד הבא:

1. הוסף את הקוד הזה לקובץ ה-HTML של האפליקציה (לפני סגירת תגית </body>):

<div id="app-bot-container"></div>
<script src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
<script src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
<script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>

<script type="text/babel">
const { useState, useRef, useEffect } = React;

function AppBot({ appName, appDescription, appGuidance }) {
    // [כאן יבוא כל הקוד של הקומפוננטה AppBot מלמעלה]
    // העתק את כל התוכן של הפונקציה AppBot
}

// הטמע את הבוט
const container = document.getElementById('app-bot-container');
const root = ReactDOM.createRoot(container);
root.render(
    <AppBot 
        appName="שם האפליקציה שלך כאן"
        appDescription="תיאור האפליקציה שלך כאן"
        appGuidance="ההכוונה הרוחנית שלך כאן"
    />
);
</script>

2. החלף את הפרמטרים בהתאם לאפליקציה שלך:
   - appName: שם האפליקציה
   - appDescription: תיאור מה האפליקציה עושה
   - appGuidance: הכוונה רוחנית ייחודית לאפליקציה

לדוגמה עבור ספר תהילים:
<AppBot 
    appName="ספר תהילים"
    appDescription="אפליקציה לקריאת תהילים עם הכוונות רוחניות"
    appGuidance="תהילים הם תפילות חזקות למגוון מטרות. כל פרק יכול לעזור במצב אחר בחיים"
/>

*/