import React, { useState, useEffect } from 'react';

export default function PrayerTimesBoard() {
    const [time, setTime] = useState(new Date());
    const [hebrewDate, setHebrewDate] = useState('—');
    const [gregDate, setGregDate] = useState('—');
    const [parashaName, setParashaName] = useState('—');
    const [zmanim, setZmanim] = useState({
        netz: '—',
        shkia: '—',
        tzet: '—',
        shacharit: '—',
        mincha: '—',
        maariv: '—'
    });
    const [coords, setCoords] = useState({ lat: 31.80, lon: 34.65 });

    // עדכון שעון כל שנייה
    useEffect(() => {
        const timer = setInterval(() => {
            setTime(new Date());
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    // עדכון תאריך עברי
    useEffect(() => {
        try {
            const heb = new Intl.DateTimeFormat('he-IL-u-ca-hebrew', { dateStyle: 'full' }).format(new Date());
            setHebrewDate(heb);
        } catch {
            setHebrewDate('תאריך עברי');
        }

        setGregDate(new Date().toLocaleDateString('he-IL'));
    }, []);

    // טעינת זמנים ופרשה
    useEffect(() => {
        const loadCalendar = async () => {
            const d = new Date();
            const ymd = d.toISOString().slice(0, 10);
            const { lat, lon } = coords;

            const zUrl = `https://www.hebcal.com/zmanim?cfg=json&latitude=${lat}&longitude=${lon}&date=${ymd}&tzid=Asia/Jerusalem`;
            const sUrl = `https://www.hebcal.com/shabbat?cfg=json&latitude=${lat}&longitude=${lon}&m=50&b=18&leyning=1`;

            try {
                const [zRes, sRes] = await Promise.all([fetch(zUrl), fetch(sUrl)]);
                const z = await zRes.json();
                const s = await sRes.json();

                const formatTime = (iso) => new Date(iso).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
                const addMin = (iso, m) => new Date(new Date(iso).getTime() + m * 60000);

                const tzet = z.times.tzeit85 || z.times.tzeit || z.times.nightfall;
                const shacharit = z.times.sunrise ? addMin(z.times.sunrise, 45) : null;
                const mincha = z.times.sunset ? addMin(z.times.sunset, -180) : null;
                const maariv = tzet ? addMin(tzet, 15) : null;

                setZmanim({
                    netz: z.times.sunrise ? formatTime(z.times.sunrise) : '—',
                    shkia: z.times.sunset ? formatTime(z.times.sunset) : '—',
                    tzet: tzet ? formatTime(tzet) : '—',
                    shacharit: shacharit ? formatTime(shacharit) : '—',
                    mincha: mincha ? formatTime(mincha) : '—',
                    maariv: maariv ? formatTime(maariv) : '—'
                });

                const parashaItem = (s.items || []).find(it => /Parashat/i.test(it.title) || /פרשת/.test(it.hebrew || ''));
                setParashaName(parashaItem ? (parashaItem.hebrew || parashaItem.title.replace('Parashat ', 'פרשת ')) : '—');
            } catch (err) {
                console.error('Error loading calendar:', err);
            }
        };

        loadCalendar();
    }, [coords]);

    const handleCityChange = (e) => {
        const [lat, lon] = e.target.value.split(',').map(Number);
        setCoords({ lat, lon });
    };

    const handleUseLocation = () => {
        if (!navigator.geolocation) {
            alert('הדפדפן לא תומך במיקום');
            return;
        }

        navigator.geolocation.getCurrentPosition(
            ({ coords: p }) => {
                setCoords({ lat: +p.latitude.toFixed(4), lon: +p.longitude.toFixed(4) });
            },
            () => alert('לא ניתן לאתר מיקום')
        );
    };

    const hours = String(time.getHours()).padStart(2, '0');
    const minutes = String(time.getMinutes()).padStart(2, '0');
    const seconds = String(time.getSeconds()).padStart(2, '0');
    const weekdays = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
    const weekday = weekdays[time.getDay()];

    return (
        <div className="w-full max-w-4xl mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 md:py-8 prayer-board" dir="rtl">
            <div className="rounded-xl sm:rounded-2xl overflow-hidden shadow-2xl border border-white/10"
                 style={{
                     background: 'linear-gradient(180deg, #0f1a2b 0%, #0c1525 100%)',
                 }}>
                {/* כותרת עליונה */}
                <div className="flex flex-col sm:flex-row justify-between gap-2 sm:gap-4 items-start sm:items-center px-3 sm:px-4 md:px-6 py-2 sm:py-3 border-b border-white/10">
                    <div className="text-sm sm:text-base">
                        <span className="text-gray-400">פרשת השבוע:</span>
                        <strong className="text-yellow-400 mr-2">{parashaName}</strong>
                    </div>
                    <div className="text-xs sm:text-sm text-gray-300 flex gap-2">
                        <span>{hebrewDate}</span>
                        <span className="hidden sm:inline">|</span>
                        <span className="hidden sm:inline">{gregDate}</span>
                    </div>
                </div>

                {/* שעון מרכזי */}
                <div className="py-4 sm:py-6 md:py-8">
                    <div className="flex items-center justify-center gap-1 sm:gap-2 md:gap-3 mb-2 sm:mb-3" dir="ltr">
                        <span className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-bold text-cyan-400 font-mono bg-gray-900/50 rounded-lg px-2 sm:px-3 md:px-4 py-1 sm:py-2"
                              style={{
                                  textShadow: '0 0 20px rgba(34, 211, 238, 0.8)',
                              }}>
                            {hours}
                        </span>
                        <span className="text-3xl sm:text-5xl md:text-6xl text-cyan-400 animate-pulse">:</span>
                        <span className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-bold text-cyan-400 font-mono bg-gray-900/50 rounded-lg px-2 sm:px-3 md:px-4 py-1 sm:py-2"
                              style={{
                                  textShadow: '0 0 20px rgba(34, 211, 238, 0.8)',
                              }}>
                            {minutes}
                        </span>
                        <span className="text-3xl sm:text-5xl md:text-6xl text-cyan-400 animate-pulse">:</span>
                        <span className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-bold text-cyan-400 font-mono bg-gray-900/50 rounded-lg px-2 sm:px-3 md:px-4 py-1 sm:py-2"
                              style={{
                                  textShadow: '0 0 20px rgba(34, 211, 238, 0.8)',
                              }}>
                            {seconds}
                        </span>
                    </div>
                    <div className="text-center text-yellow-400 text-base sm:text-lg md:text-xl font-bold" dir="rtl">{weekday}</div>
                </div>

                {/* זמני תפילות */}
                <div className="px-3 sm:px-4 md:px-6 pb-4 sm:pb-6 space-y-3 sm:space-y-4">
                    {/* זמנים עיקריים */}
                    <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center bg-black/30 rounded-lg p-2 sm:p-3 border border-cyan-500/20">
                        <div>
                            <div className="text-orange-400 text-xs sm:text-sm mb-1">נץ</div>
                            <div className="text-white font-bold text-sm sm:text-base md:text-lg font-mono"
                                 dir="ltr">
                                {zmanim.netz}
                            </div>
                        </div>
                        <div>
                            <div className="text-orange-400 text-xs sm:text-sm mb-1">שקיעה</div>
                            <div className="text-white font-bold text-sm sm:text-base md:text-lg font-mono"
                                 dir="ltr">
                                {zmanim.shkia}
                            </div>
                        </div>
                        <div>
                            <div className="text-orange-400 text-xs sm:text-sm mb-1">צאת</div>
                            <div className="text-white font-bold text-sm sm:text-base md:text-lg font-mono"
                                 dir="ltr">
                                {zmanim.tzet}
                            </div>
                        </div>
                    </div>

                    {/* תפילות */}
                    <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center bg-black/30 rounded-lg p-2 sm:p-3 border border-green-500/20">
                        <div>
                            <div className="text-green-400 text-xs sm:text-sm mb-1">שחרית</div>
                            <div className="text-white font-bold text-sm sm:text-base md:text-lg font-mono"
                                 dir="ltr">
                                {zmanim.shacharit}
                            </div>
                        </div>
                        <div>
                            <div className="text-green-400 text-xs sm:text-sm mb-1">מנחה</div>
                            <div className="text-white font-bold text-sm sm:text-base md:text-lg font-mono"
                                 dir="ltr">
                                {zmanim.mincha}
                            </div>
                        </div>
                        <div>
                            <div className="text-green-400 text-xs sm:text-sm mb-1">ערבית</div>
                            <div className="text-white font-bold text-sm sm:text-base md:text-lg font-mono"
                                 dir="ltr">
                                {zmanim.maariv}
                            </div>
                        </div>
                    </div>

                    {/* בחירת עיר */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 text-gray-300 text-sm">
                        <span className="shrink-0">עיר:</span>
                        <select
                            onChange={handleCityChange}
                            className="flex-1 bg-gray-900 text-white border border-white/20 rounded-lg px-3 py-2 text-sm"
                            defaultValue="31.80,34.65"
                        >
                            <option value="31.80,34.65">אשדוד (ברירת מחדל)</option>
                            <option value="31.78,35.22">ירושלים</option>
                            <option value="32.08,34.78">תל אביב</option>
                            <option value="32.82,34.99">חיפה</option>
                            <option value="31.25,34.79">באר שבע</option>
                        </select>
                        <button
                            onClick={handleUseLocation}
                            className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors"
                            title="זיהוי מיקום אוטומטי"
                        >
                            🧭 מיקום אוטומטי
                        </button>
                    </div>

                    {/* הודעה */}
                    <div className="text-center text-gray-400 text-xs sm:text-sm mt-2 sm:mt-3">
                        לחץ/י על כפתור ההתחברות למעלה כדי להיכנס למערכת
                    </div>
                </div>
            </div>
        </div>
    );
}