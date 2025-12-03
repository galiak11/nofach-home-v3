import React, { useState, useEffect } from 'react';

export default function DigitalClock() {
    const [time, setTime] = useState(new Date());
    const [hebrewDate, setHebrewDate] = useState('');
    const [hebrewMonth, setHebrewMonth] = useState('');
    const [hebrewDay, setHebrewDay] = useState('');
    const [currentEvents, setCurrentEvents] = useState([]);
    const [parsha, setParsha] = useState('');

    // מילון חגים ומועדים לפי חודש עברי (תשפ"ו)
    const hebrewEvents = {
        'תשרי': [
            { date: 1, name: 'ראש השנה א׳' },
            { date: 2, name: 'ראש השנה ב׳' },
            { date: 3, name: 'צום גדליה' },
            { date: 10, name: 'יום כיפור' },
            { date: 15, name: 'סוכות' },
            { date: 21, name: 'הושענא רבה' },
            { date: 22, name: 'שמחת תורה' }
        ],
        'חשוון': [
            { date: 7, name: 'ראש חודש חשוון' }
        ],
        'כסלו': [
            { date: 25, name: 'חנוכה' }
        ],
        'טבת': [
            { date: 1, name: 'חנוכה' },
            { date: 2, name: 'חנוכה' },
            { date: 10, name: 'צום עשרה בטבת' }
        ],
        'שבט': [
            { date: 15, name: 'ט״ו בשבט' }
        ],
        'אדר': [
            { date: 13, name: 'תענית אסתר' },
            { date: 14, name: 'פורים' },
            { date: 15, name: 'שושן פורים' }
        ],
        'ניסן': [
            { date: 15, name: 'פסח' },
            { date: 21, name: 'שביעי של פסח' },
            { date: 27, name: 'יום השואה' }
        ],
        'אייר': [
            { date: 4, name: 'יום הזיכרון' },
            { date: 5, name: 'יום העצמאות' },
            { date: 14, name: 'פסח שני' },
            { date: 18, name: 'ל״ג בעומר' },
            { date: 28, name: 'יום ירושלים' }
        ],
        'סיון': [
            { date: 6, name: 'שבועות' }
        ],
        'תמוז': [
            { date: 17, name: 'צום י״ז בתמוז' }
        ],
        'אב': [
            { date: 9, name: 'תשעה באב' },
            { date: 15, name: 'ט״ו באב' }
        ],
        'אלול': [
            { date: 1, name: 'ראש חודש אלול' }
        ]
    };

    // מילון פרשות השבוע לפי תאריכים (תשפ"ו)
    const getParsha = () => {
        const now = new Date();
        const month = now.getMonth() + 1; // 1-12
        const day = now.getDate();
        
        // פרשיות תשפ"ו (2025-2026) - דוגמאות
        // חשוון
        if (month === 11 && day >= 8 && day <= 14) return 'וירא';
        if (month === 11 && day >= 15 && day <= 21) return 'חיי שרה';
        if (month === 11 && day >= 22 && day <= 28) return 'תולדות';
        if (month === 11 && day >= 29) return 'ויצא';
        
        // כסלו
        if (month === 12 && day >= 1 && day <= 5) return 'ויצא';
        if (month === 12 && day >= 6 && day <= 12) return 'וישלח';
        if (month === 12 && day >= 13 && day <= 19) return 'וישב';
        if (month === 12 && day >= 20 && day <= 26) return 'מקץ';
        if (month === 12 && day >= 27) return 'ויגש';
        
        // ינואר
        if (month === 1 && day >= 1 && day <= 2) return 'ויגש';
        if (month === 1 && day >= 3 && day <= 9) return 'ויחי';
        if (month === 1 && day >= 10 && day <= 16) return 'שמות';
        if (month === 1 && day >= 17 && day <= 23) return 'וארא';
        if (month === 1 && day >= 24 && day <= 30) return 'בא';
        
        return 'שבת'; // ברירת מחדל
    };

    // פונקציה לקבלת חודש עברי מתאריך
    const getHebrewMonthName = (hebrewDateString) => {
        const months = ['תשרי', 'חשוון', 'כסלו', 'טבת', 'שבט', 'אדר', 'ניסן', 'אייר', 'סיון', 'תמוז', 'אב', 'אלול'];
        
        for (const month of months) {
            if (hebrewDateString.includes(month)) {
                return month;
            }
        }
        return '';
    };

    // פונקציה לחילוץ יום מהתאריך העברי
    const getHebrewDay = (hebrewDateString) => {
        const match = hebrewDateString.match(/(\d+)/);
        return match ? parseInt(match[1]) : 0;
    };

    // פונקציה לקבלת אירועים נוכחיים ועתידיים
    const getUpcomingEvents = (month, day) => {
        const monthEvents = hebrewEvents[month] || [];
        
        const upcoming = monthEvents.filter(event => {
            const daysDiff = event.date - day;
            return daysDiff >= 0 && daysDiff <= 7;
        });

        return upcoming.slice(0, 2);
    };

    useEffect(() => {
        const timer = setInterval(() => {
            setTime(new Date());
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        try {
            const hebDate = new Intl.DateTimeFormat('he-IL-u-ca-hebrew', { 
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            }).format(new Date());
            
            setHebrewDate(hebDate);
            
            const month = getHebrewMonthName(hebDate);
            const day = getHebrewDay(hebDate);
            
            setHebrewMonth(month);
            setHebrewDay(day);
            
            // קבלת פרשת השבוע
            const currentParsha = getParsha();
            setParsha(currentParsha);
            
            if (month) {
                const events = getUpcomingEvents(month, day);
                setCurrentEvents(events);
            }
        } catch {
            setHebrewDate('תאריך עברי');
        }
    }, [time]);

    const hours = String(time.getHours()).padStart(2, '0');
    const minutes = String(time.getMinutes()).padStart(2, '0');
    const seconds = String(time.getSeconds()).padStart(2, '0');
    const weekdays = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
    const weekday = weekdays[time.getDay()];
    const gregorianDay = time.getDate();
    const gregorianMonth = String(time.getMonth() + 1).padStart(2, '0');
    const gregorianYear = time.getFullYear();

    return (
        <div className="relative rounded-xl overflow-hidden shadow-2xl border-4 border-gray-700" 
             style={{
                 background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
                 minWidth: '280px',
                 maxWidth: '340px',
                 width: '100%'
             }}>
            {/* כותרת עליונה */}
            <div className="bg-red-600 text-white px-3 py-1.5 text-center">
                <div className="flex items-center justify-between text-xs">
                    <div className="flex-1 text-right">{gregorianDay}/{gregorianMonth}/{gregorianYear}</div>
                    <div className="flex-1 text-center font-bold">לוח שנה עברי</div>
                    <div className="flex-1 text-left text-red-200">פרשת {parsha}</div>
                </div>
            </div>

            {/* אזור השעה המרכזי - פריסה רוחבית */}
            <div className="py-3 px-2">
                {/* שורה עליונה - יום + תאריך עברי */}
                <div className="flex items-center justify-between mb-2 gap-2">
                    <div className="text-red-500 text-lg font-bold tracking-wider">
                        {weekday}
                    </div>
                    <div className="text-yellow-400 text-sm font-bold" dir="rtl">
                        {hebrewDate}
                    </div>
                </div>

                {/* שעה ענקית בסגנון LED - ממורכזת */}
                <div className="flex items-center justify-center gap-1.5 mb-3" dir="ltr">
                    <div className="bg-black/50 rounded-md px-2 py-1.5 border border-cyan-500/30">
                        <span className="text-3xl font-bold text-cyan-400 font-mono tracking-wider"
                              style={{ 
                                  textShadow: '0 0 15px rgba(34, 211, 238, 0.8), 0 0 30px rgba(34, 211, 238, 0.4)',
                                  fontFamily: 'monospace'
                              }}>
                            {hours}
                        </span>
                    </div>
                    <div className="text-3xl text-cyan-400 animate-pulse">:</div>
                    <div className="bg-black/50 rounded-md px-2 py-1.5 border border-cyan-500/30">
                        <span className="text-3xl font-bold text-cyan-400 font-mono tracking-wider"
                              style={{ 
                                  textShadow: '0 0 15px rgba(34, 211, 238, 0.8), 0 0 30px rgba(34, 211, 238, 0.4)',
                                  fontFamily: 'monospace'
                              }}>
                            {minutes}
                        </span>
                    </div>
                    <div className="text-3xl text-cyan-400 animate-pulse">:</div>
                    <div className="bg-black/50 rounded-md px-2 py-1.5 border border-cyan-500/30">
                        <span className="text-3xl font-bold text-cyan-400 font-mono tracking-wider"
                              style={{ 
                                  textShadow: '0 0 15px rgba(34, 211, 238, 0.8), 0 0 30px rgba(34, 211, 238, 0.4)',
                                  fontFamily: 'monospace'
                              }}>
                            {seconds}
                        </span>
                    </div>
                </div>

                {/* חגים ומועדים */}
                <div className="px-2 pb-2">
                    {currentEvents.length > 0 ? (
                        <div className="bg-gradient-to-r from-purple-900/40 to-pink-900/40 border border-purple-500/30 rounded-lg p-2">
                            <div className="text-xs text-purple-300 text-center mb-1 font-bold">
                                🎉 אירועים קרובים
                            </div>
                            {currentEvents.map((event, index) => (
                                <div key={index} className="flex items-center justify-between text-xs mb-1 last:mb-0">
                                    <span className="text-yellow-400 font-bold">{event.name}</span>
                                    <span className="text-cyan-400">
                                        {event.date === hebrewDay ? 'היום!' : `בעוד ${event.date - hebrewDay} ימים`}
                                    </span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="bg-black/30 border border-gray-600/30 rounded-lg p-2 text-center">
                            <div className="text-xs text-gray-400">
                                אין אירועים קרובים
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* פס תחתון */}
            <div className="bg-gradient-to-r from-gray-800 via-gray-700 to-gray-800 px-2 py-1 text-center border-t border-cyan-500/20">
                <div className="text-cyan-400 text-xs tracking-wider" style={{
                    textShadow: '0 0 8px rgba(34, 211, 238, 0.6)'
                }}>
                    לוח עברי שנת תשפ״ו
                </div>
            </div>
        </div>
    );
}