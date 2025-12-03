import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

export default function MainModal({ isOpen, onClose, section, title }) {
    const renderContent = () => {
        switch (section) {
            case 'about':
                return (
                    <div className="max-w-4xl mx-auto space-y-6 text-gray-700 leading-relaxed">
                        <div className="text-lg">
                            <p className="mb-4">
                                <strong>מרכז נופך</strong> הוא מרכז מתקדם ללימוד חכמת הקבלה העיונית והמעשית, שהוקם במטרה להנגיש לכלל הציבור את אוצרות הרוחניות היהודית במתכונת מודרנית וידידותית למשתמש.
                            </p>
                            
                            <p className="mb-4">
                                המרכז מתמחה בהוראת חכמת הקבלה לפי מסורת חכמי ישראל הקדושים, תוך שילוב של גישות פסיכולוגיות מודרניות ושיטות למידה חדשניות. אנו מאמינים כי חכמת הקבלה היא כלי חיוני לפיתוח אישי ורוחני של האדם המודרני.
                            </p>
                            
                            <h3 className="text-xl font-semibold mt-6 mb-3 text-blue-700">תחומי ההתמחות שלנו:</h3>
                            <ul className="list-disc list-inside space-y-2 mr-4">
                                <li><strong>חכמת הקבלה העיונית:</strong> לימוד עמוק של ספר הזוהר, כתבי האר"י הקדוש, רמח"ל ועוד</li>
                                <li><strong>קבלה מעשית:</strong> תרגולים רוחניים, מדיטציות וטכניקות להתעלות הנפש</li>
                                <li><strong>נומרולוגיה יהודית:</strong> פענוח משמעות המספרים בתורה ובחיים</li>
                                <li><strong>אסטרולוגיה קבלית:</strong> הבנת השפעת כוכבי הלכת לאור התורה והקבלה</li>
                                <li><strong>ריפוי רוחני:</strong> שיטות ריפוי מסורתיות המבוססות על חכמת הקבלה</li>
                                <li><strong>פיתוח אישיות:</strong> עבודה עצמית באמצעות כלים רוחניים</li>
                            </ul>
                            
                            <h3 className="text-xl font-semibold mt-6 mb-3 text-blue-700">הגישה שלנו:</h3>
                            <p className="mb-4">
                                במרכז נופך אנו מאמינים שחכמת הקבלה אינה רק לימוד תיאורטי, אלא דרך חיים מעשית. לכן, כל הלימודים שלנו משלבים בין הבנה עמוקה של הטקסטים הקלאסיים לבין יישום מעשי בחיי היום יום.
                            </p>
                            
                            <p className="mb-4">
                                הצוות שלנו מורכב מחוקרים ומורים מנוסים בתחום הקבלה והרוחניות היהודית, שעברו הכשרה מקיפה ובעלי ניסיון רב בהוראה והנחיה רוחנית.
                            </p>
                            
                            <h3 className="text-xl font-semibold mt-6 mb-3 text-blue-700">החזון שלנו:</h3>
                            <p className="mb-4">
                                אנו שואפים להיות הגורם המוביל בישראל בהנגשת חכמת הקבלה לציבור הרחב, תוך שמירה על קדושת התחום ואמינותו. חזוננו הוא לראות דור שלם של יהודים המחוברים לשורשיהם הרוחניים ופועלים מתוך תודעה קבלית עמוקה.
                            </p>
                            
                            <div className="bg-blue-50 p-6 rounded-lg mt-6">
                                <h3 className="text-xl font-semibold mb-3 text-blue-700">למה לבחור במרכז נופך?</h3>
                                <ul className="list-check space-y-2">
                                    <li>✓ הוראה איכותית ומקצועית על ידי מומחים בתחום</li>
                                    <li>✓ תוכן מעודכן ורלוונטי לחיים המודרניים</li>
                                    <li>✓ גישה אישית לכל תלמיד ולמיד</li>
                                    <li>✓ קהילה חמה ותומכת של לומדים</li>
                                    <li>✓ טכנולוגיה מתקדמת למימוש הפוטנציאל האישי</li>
                                    <li>✓ ליווי וייעוץ רוחני אישי</li>
                                </ul>
                            </div>
                            
                            <div className="text-center mt-8">
                                <p className="text-lg font-semibold text-blue-700 mb-4">
                                    "דרך ארץ קדמה לתורה" - בואו ללמוד איתנו את חכמת הקבלה ולהתחבר לאור האמת הפנימי
                                </p>
                                <div className="flex justify-center gap-4 flex-wrap">
                                    <a 
                                        href="tel:054-797-0461"
                                        className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
                                    >
                                        📞 צור קשר: 054-797-0461
                                    </a>
                                    <a 
                                        href="https://wa.me/972547970461"
                                        className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors"
                                        target="_blank" rel="noopener noreferrer"
                                    >
                                        💬 וואטסאפ
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                );

            case 'contact':
                return (
                    <div className="max-w-2xl mx-auto space-y-6">
                        <div className="text-center">
                            <h3 className="text-2xl font-semibold mb-6 text-blue-700">צור קשר עם מרכז נופך</h3>
                        </div>
                        
                        <div className="grid md:grid-cols-2 gap-6">
                            <div className="bg-blue-50 p-6 rounded-lg">
                                <h4 className="font-semibold mb-3 text-blue-700">פרטי התקשרות</h4>
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2">
                                        <span>📞</span>
                                        <a href="tel:054-797-0461" className="text-blue-600 hover:underline">054-797-0461</a>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span>💬</span>
                                        <a href="https://wa.me/972547970461" className="text-green-600 hover:underline" target="_blank" rel="noopener noreferrer">וואטסאפ</a>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span>✉️</span>
                                        <a href="mailto:merkaznofah@gmail.com" className="text-blue-600 hover:underline">merkaznofah@gmail.com</a>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="bg-green-50 p-6 rounded-lg">
                                <h4 className="font-semibold mb-3 text-green-700">שעות פעילות</h4>
                                <div className="space-y-2 text-sm">
                                    <div>ראשון - חמישי: 9:00 - 18:00</div>
                                    <div>שישי: 9:00 - 13:00</div>
                                    <div>שבת: סגור</div>
                                </div>
                            </div>
                        </div>
                        
                        <div className="text-center">
                            <p className="text-gray-600 mb-4">נשמח לענות על כל שאלה ולעזור לכם במסע הרוחני שלכם</p>
                            <a 
                                href="https://wa.me/972547970461?text=שלום%2C%20אני%20מעוניין%20לקבל%20מידע%20נוסף%20על%20מרכז%20נופך"
                                className="inline-block bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 transition-colors"
                                target="_blank" rel="noopener noreferrer"
                            >
                                💬 שלח הודעה בווטסאפ
                            </a>
                        </div>
                    </div>
                );

            case 'courses':
                return (
                    <div className="max-w-4xl mx-auto space-y-6">
                        <div className="text-center">
                            <h3 className="text-2xl font-semibold mb-6 text-blue-700">קורסים וסדנאות</h3>
                        </div>
                        
                        <div className="grid md:grid-cols-2 gap-6">
                            <div className="bg-blue-50 p-6 rounded-lg">
                                <h4 className="font-semibold mb-3 text-blue-700">📚 קורסי יסוד</h4>
                                <ul className="space-y-2">
                                    <li>• מבוא לחכמת הקבלה</li>
                                    <li>• לימוד ספר הזוהר</li>
                                    <li>• כתבי האר"י הקדוש</li>
                                    <li>• רמח"ל - דרך ה'</li>
                                </ul>
                            </div>
                            
                            <div className="bg-green-50 p-6 rounded-lg">
                                <h4 className="font-semibold mb-3 text-green-700">🔮 קורסים מתקדמים</h4>
                                <ul className="space-y-2">
                                    <li>• נומרולוגיה יהודית</li>
                                    <li>• אסטרולוגיה קבלית</li>
                                    <li>• ריפוי רוחני</li>
                                    <li>• מדיטציות קבליות</li>
                                </ul>
                            </div>
                            
                            <div className="bg-purple-50 p-6 rounded-lg">
                                <h4 className="font-semibold mb-3 text-purple-700">✨ סדנאות מיוחדות</h4>
                                <ul className="space-y-2">
                                    <li>• סדנת המרכבה</li>
                                    <li>• יג' מידות הרחמים</li>
                                    <li>• תיקון תהילים</li>
                                    <li>• קמיעות וסגולות</li>
                                </ul>
                            </div>
                            
                            <div className="bg-orange-50 p-6 rounded-lg">
                                <h4 className="font-semibold mb-3 text-orange-700">🎯 הכשרות מקצועיות</h4>
                                <ul className="space-y-2">
                                    <li>• מרפא רוחני מוסמך</li>
                                    <li>• יועץ נומרולוגי</li>
                                    <li>• מורה לקבלה</li>
                                    <li>• מדריך רוחני</li>
                                </ul>
                            </div>
                        </div>
                        
                        <div className="text-center bg-blue-600 text-white p-6 rounded-lg">
                            <p className="mb-4 text-lg">מעוניינים להצטרף לקורסים שלנו?</p>
                            <a 
                                href="https://wa.me/972547970461?text=שלום%2C%20אני%20מעוניין%20לקבל%20מידע%20על%20הקורסים"
                                className="inline-block bg-white text-blue-600 px-8 py-3 rounded-lg hover:bg-gray-100 transition-colors font-semibold"
                                target="_blank" rel="noopener noreferrer"
                            >
                                📞 פנה לקבלת פרטים נוספים
                            </a>
                        </div>
                    </div>
                );

            case 'volunteer':
                return (
                    <div className="max-w-3xl mx-auto space-y-6">
                        <div className="text-center">
                            <h3 className="text-2xl font-semibold mb-6 text-blue-700">פעילות וולונטרית</h3>
                            <p className="text-gray-600 mb-8">הצטרפו למשפחת המתנדבים שלנו וקחו חלק בהפצת האור</p>
                        </div>
                        
                        <div className="grid md:grid-cols-2 gap-6">
                            <div className="bg-blue-50 p-6 rounded-lg">
                                <h4 className="font-semibold mb-3 text-blue-700">🤝 תחומי התנדבות</h4>
                                <ul className="space-y-2">
                                    <li>• הוראה וליווי תלמידים</li>
                                    <li>• עזרה טכנית ומחשבים</li>
                                    <li>• תרגום וכתיבה</li>
                                    <li>• ארגון אירועים</li>
                                    <li>• תמיכה רגשית</li>
                                </ul>
                            </div>
                            
                            <div className="bg-green-50 p-6 rounded-lg">
                                <h4 className="font-semibold mb-3 text-green-700">💡 מה אתם מקבלים</h4>
                                <ul className="space-y-2">
                                    <li>• השתתפות בקורסים בחינם</li>
                                    <li>• ליווי אישי מקצועי</li>
                                    <li>• חברה למשפחת המרכז</li>
                                    <li>• פיתוח אישי ורוחני</li>
                                    <li>• זכות להפצת האור</li>
                                </ul>
                            </div>
                        </div>
                        
                        <div className="text-center bg-gradient-to-r from-blue-600 to-green-600 text-white p-6 rounded-lg">
                            <p className="mb-4 text-lg">"כל המלמד תורה לבן חבירו כאילו ילדו" - סנהדרין יט</p>
                            <a 
                                href="https://wa.me/972547970461?text=שלום%2C%20אני%20מעוניין%20להתנדב%20במרכז%20נופך"
                                className="inline-block bg-white text-blue-600 px-8 py-3 rounded-lg hover:bg-gray-100 transition-colors font-semibold"
                                target="_blank" rel="noopener noreferrer"
                            >
                                🙋‍♂️ אני רוצה להתנדב
                            </a>
                        </div>
                    </div>
                );

            case 'announcements':
                return (
                    <div className="max-w-4xl mx-auto space-y-6">
                        <div className="text-center">
                            <h3 className="text-2xl font-semibold mb-6 text-blue-700">הודעות ומבצעים</h3>
                        </div>
                        
                        <div className="space-y-6">
                            <div className="bg-red-50 border-r-4 border-red-500 p-6 rounded-lg">
                                <h4 className="font-semibold mb-2 text-red-700">🔥 מבצע מיוחד - מנוי שנתי!</h4>
                                <p className="text-gray-700 mb-3">גישה מלאה לכל האפליקציות והקורסים תמורת 350 ש״ח לחודש למשך שנה</p>
                                <a href="https://wa.me/972547970461?text=שלום%2C%20אני%20מעוניין%20במבצע%20המנוי%20השנתי" 
                                   target="_blank" rel="noopener noreferrer"
                                   className="inline-block bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition-colors">
                                    📞 הזמן עכשיו
                                </a>
                            </div>
                            
                            <div className="bg-blue-50 border-r-4 border-blue-500 p-6 rounded-lg">
                                <h4 className="font-semibold mb-2 text-blue-700">📱 אפליקציה חדשה: השלה</h4>
                                <p className="text-gray-700 mb-3">אפליקציה מיוחדת לריפוי ושלוה פנימית - זמינה עכשיו למנויים</p>
                            </div>
                            
                            <div className="bg-green-50 border-r-4 border-green-500 p-6 rounded-lg">
                                <h4 className="font-semibold mb-2 text-green-700">🎉 חדש: ספרייה דיגיטלית</h4>
                                <p className="text-gray-700 mb-3">מאות ספרי קודש זמינים כעת באפליקציית "ספרי קודש"</p>
                            </div>
                            
                            <div className="bg-purple-50 border-r-4 border-purple-500 p-6 rounded-lg">
                                <h4 className="font-semibold mb-2 text-purple-700">✨ סדנה קרובה: רזי המרכבה</h4>
                                <p className="text-gray-700 mb-3">סדנה מיוחדת ללימוד מעשה מרכבה - מקומות מוגבלים!</p>
                                <a href="https://wa.me/972547970461?text=שלום%2C%20אני%20מעוניין%20בסדנת%20רזי%20המרכבה" 
                                   target="_blank" rel="noopener noreferrer"
                                   className="inline-block bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700 transition-colors">
                                    📝 הרשמה לסדנה
                                </a>
                            </div>
                        </div>
                    </div>
                );

            case 'projects':
                return (
                    <div className="max-w-4xl mx-auto space-y-6">
                        <div className="text-center">
                            <h3 className="text-2xl font-semibold mb-6 text-blue-700">פרוייקטים ייחודיים</h3>
                        </div>
                        
                        <div className="grid md:grid-cols-2 gap-6">
                            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200">
                                <h4 className="font-semibold mb-3 text-blue-700">🌐 פלטפורמה דיגיטלית</h4>
                                <p className="text-gray-700 mb-4">פיתוח פלטפורמה טכנולוגית מתקדמת להנגשת חכמת הקבלה</p>
                                <div className="bg-blue-600 text-white px-3 py-1 rounded-full text-sm inline-block">פעיל</div>
                            </div>
                            
                            <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl border border-green-200">
                                <h4 className="font-semibold mb-3 text-green-700">📚 ספרייה וירטואלית</h4>
                                <p className="text-gray-700 mb-4">אוסף מקיף של ספרי קודש דיגיטליים עם תכונות חיפוש מתקדמות</p>
                                <div className="bg-green-600 text-white px-3 py-1 rounded-full text-sm inline-block">פעיל</div>
                            </div>
                            
                            <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl border border-purple-200">
                                <h4 className="font-semibold mb-3 text-purple-700">🎯 מרכז הכשרות</h4>
                                <p className="text-gray-700 mb-4">הכשרת מדריכים רוחניים ומורים לחכמת הקבלה</p>
                                <div className="bg-orange-600 text-white px-3 py-1 rounded-full text-sm inline-block">בפיתוח</div>
                            </div>
                            
                            <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-6 rounded-xl border border-orange-200">
                                <h4 className="font-semibold mb-3 text-orange-700">🌍 קהילה גלובלית</h4>
                                <p className="text-gray-700 mb-4">חיבור לומדי קבלה מרחבי העולם במרחב וירטואלי משותף</p>
                                <div className="bg-blue-600 text-white px-3 py-1 rounded-full text-sm inline-block">תכנון</div>
                            </div>
                        </div>
                        
                        <div className="text-center bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6 rounded-lg">
                            <p className="mb-4 text-lg">רוצים לקחת חלק בפרוייקטים שלנו?</p>
                            <a 
                                href="https://wa.me/972547970461?text=שלום%2C%20אני%20מעוניין%20לקחת%20חלק%20בפרוייקטים"
                                className="inline-block bg-white text-purple-600 px-8 py-3 rounded-lg hover:bg-gray-100 transition-colors font-semibold"
                                target="_blank" rel="noopener noreferrer"
                            >
                                🚀 הצטרף אלינו
                            </a>
                        </div>
                    </div>
                );

            case 'terms':
                return (
                    <div className="max-w-4xl mx-auto space-y-6 text-gray-700 text-sm leading-relaxed" style={{direction: 'rtl'}}>
                        <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
                            <h3 className="text-xl font-bold text-blue-900 mb-4">תקנון שימוש ומדיניות שירות – מרכז נופך</h3>
                        </div>

                        <div className="space-y-6">
                            <section>
                                <h4 className="text-lg font-bold text-gray-900 mb-2">1. מבוא</h4>
                                <p className="mb-2"><strong>1.1.</strong> תקנון זה (להלן: "התקנון") מסדיר את היחסים המשפטיים בין מרכז נופך (להלן: "החברה") לבין כל אדם או גוף העושה שימוש באתר האינטרנט של החברה, באפליקציות, בקורסים הדיגיטליים, בתכנים ובכלל השירותים המוצעים על ידה (להלן: "המשתמש" ו-"השירותים", בהתאמה).</p>
                                <p className="mb-2"><strong>1.2.</strong> השימוש בשירותים, לרבות גלישה באתר ו/או רכישת מנוי או קורס, מהווה הצהרה מצד המשתמש כי קרא, הבין והסכים לכל הוראות התקנון, וכי לא תהיה לו או למי מטעמו כל טענה ו/או דרישה ו/או תביעה כנגד החברה ו/או מי מטעמה, למעט טענות הקשורות בהפרת התחייבויות מפורשות של החברה על פי תקנון זה.</p>
                                <p><strong>1.3.</strong> החברה שומרת לעצמה את הזכות לעדכן או לשנות את התקנון, לפי שיקול דעתה הבלעדי, וללא צורך במסירת הודעה מוקדמת. הנוסח המחייב של התקנון הוא זה שיהיה מצוי באתר החברה במועד השימוש בשירותים.</p>
                            </section>

                            <section className="bg-gray-50 p-4 rounded-lg">
                                <h4 className="text-lg font-bold text-gray-900 mb-2">2. קניין רוחני</h4>
                                <p className="mb-2"><strong>2.1.</strong> כל זכויות הקניין הרוחני בשירותים, לרבות אך לא רק, התכנים, הטקסטים, הסרטונים, ההקלטות, העיצוב הגרפי, שיטות הלימוד, הקוד, וכל חומר אחר הכלול בהם (להלן: "התכנים"), הינם רכושה הבלעדי של החברה או של צדדים שלישיים שהעניקו לחברה רישיון שימוש בהם, והם מוגנים על פי דיני זכויות יוצרים בישראל ובאמנות בינלאומיות.</p>
                                <p><strong>2.2.</strong> עם רכישת שירות, מוענק למשתמש רישיון שימוש אישי, מוגבל, בלתי-עביר ובלתי-ניתן להמחאה, לצפייה ושימוש בתכנים למטרות לימוד אישיות בלבד. אין להעתיק, לשכפל, להפיץ, לשדר, להציג בפומבי, להקליט, לצלם, ליצור יצירות נגזרות, למכור, להשכיר או למסור לצד שלישי כל חלק מהתכנים ללא קבלת היתר מפורש ובכתב מאת החברה.</p>
                            </section>

                            <section>
                                <h4 className="text-lg font-bold text-gray-900 mb-2">3. שימוש בשירותים והתנהגות משתמשים</h4>
                                <p className="mb-2"><strong>3.1.</strong> המשתמש מתחייב למסור פרטים נכונים, מדויקים ומלאים בעת ההרשמה לשירותים. הגישה לשירותים הינה אישית ואינה ניתנת להעברה. חל איסור מוחלט על שיתוף פרטי הגישה (שם משתמש וסיסמה) עם כל אדם אחר.</p>
                                <p className="mb-2"><strong>3.2.</strong> המשתמש מתחייב להשתמש בשירותים בהתאם להוראות כל דין ובכפוף להוראות התקנון. המשתמש יימנע מכל פעולה שיש בה כדי להפריע לפעילותם התקינה של השירותים, לרבות שימוש באמצעים טכנולוגיים לעקיפת מנגנוני אבטחה או גישה לתכנים באופן בלתי מורשה.</p>
                                <p><strong>3.3.</strong> החברה שומרת לעצמה את הזכות, לפי שיקול דעתה הבלעדי, לחסום ו/או לבטל את גישתו של משתמש לשירותים, ללא החזר כספי וללא הודעה מוקדמת, בכל מקרה של התנהגות שאינה הולמת או המהווה הפרה של תנאי התקנון. התנהגות כאמור תכלול, בין היתר, שימוש בשפה פוגענית או מאיימת כלפי צוות החברה או משתמשים אחרים, פעילות בלתי חוקית, הטרדה, או כל הפרה של זכויות הקניין הרוחני של החברה. החלטת החברה בעניין זה תהא סופית ומחייבת.</p>
                            </section>

                            <section className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                                <h4 className="text-lg font-bold text-gray-900 mb-2">4. מדיניות רכישה וביטול עסקה</h4>
                                <p className="mb-2"><strong>4.1. הוראות כלליות:</strong> מדיניות ביטול העסקאות כפופה להוראות חוק הגנת הצרכן, התשמ"א-1981 (להלן: "החוק") ותקנות הגנת הצרכן (ביטול עסקה), התשע"א-2010 (להלן: "התקנות").</p>
                                
                                <p className="mb-2"><strong>4.2. ביטול עסקה לרכישת שירותי תוכן דיגיטלי:</strong></p>
                                <p className="mb-2 mr-4"><strong>4.2.1.</strong> על פי סעיף 6(א)(8) לתקנות, זכות הביטול הקבועה בחוק אינה חלה על "מידע כהגדרתו בחוק המחשבים, התשנ"ה-1995". תכנים דיגיטליים הניתנים לצפייה, הורדה או העתקה מידית, אינם ניתנים לביטול לאחר אספקתם.</p>
                                <p className="mb-2 mr-4"><strong>4.2.2.</strong> מרגע שהחברה העניקה למשתמש גישה לתכנים הדיגיטליים - יראו את השירות ככזה שסופק למשתמש.</p>
                                <p className="mb-2 mr-4"><strong>4.2.3.</strong> לאחר קבלת גישה בפועל לתכנים הדיגיטליים, העסקה אינה ניתנת לביטול ולא יבוצע החזר כספי, וזאת גם אם המשתמש בחר שלא לעשות שימוש בתכנים.</p>
                                <p className="mb-2 mr-4"><strong>4.2.4. מחווה שירותית:</strong> משתמש שרכש שירות תוכן דיגיטלי ומבקש לבטל, יוכל לקבל החזר כספי מלא אם: (א) בקשת הביטול נמסרה בתוך 48 שעות ממועד הרכישה; (ב) המשתמש לא התחבר למערכת ו/או לא צפה בכל תוכן; (ג) החברה אימתה כי לא נעשה כל שימוש בחשבון.</p>
                                
                                <p className="mt-4 mb-2"><strong>4.3. ביטול עסקה לרכישת קורס פיזי:</strong></p>
                                <p className="mb-2 mr-4"><strong>4.3.1.</strong> ניתן לבטל השתתפות בקורס פיזי עד 14 ימים קלנדריים לפני מועד פתיחת הקורס, בניכוי דמי רישום בסך 400 ש"ח או 5% משווי העסקה, הנמוך מביניהם.</p>
                                <p className="mb-2 mr-4"><strong>4.3.2.</strong> במקרה של ביטול בטווח של פחות מ-14 ימים קלנדריים לפני מועד פתיחת הקורס, יחויב המשתמש בדמי ביטול בשיעור יחסי שייקבע על ידי החברה.</p>
                                <p className="mr-4"><strong>4.3.3.</strong> לאחר מועד תחילת הקורס, לא ניתן לבטל את ההשתתפות ולא יינתן החזר כספי.</p>
                            </section>

                            <section>
                                <h4 className="text-lg font-bold text-gray-900 mb-2">5. הגבלת אחריות</h4>
                                <p className="mb-2"><strong>5.1.</strong> השירותים והתכנים מוצעים למשתמש "כפי שהם" (As Is) ו"ככל שיהיו זמינים" (As Available), ללא כל התחייבות או מצג מצד החברה להתאמתם למטרה ספציפית. לא תהיה למשתמש כל טענה, תביעה או דרישה כלפי החברה בגין תכונות השירות, יכולותיו, מגבלותיו או התאמתו לצרכיו.</p>
                                <p><strong>5.2.</strong> החברה אינה מתחייבת כי השירותים יינתנו כסדרם וללא הפרעות, או כי יהיו חסינים מפני גישה בלתי-מורשית, נזקים, קלקולים או תקלות, לרבות תקלות בחומרה, בתוכנה, בתשתיות אינטרנט או בקווי תקשורת.</p>
                            </section>

                            <section className="bg-red-50 p-4 rounded-lg border border-red-200">
                                <h4 className="text-lg font-bold text-gray-900 mb-2">6. סמכות שיפוט ודין חל</h4>
                                <p className="mb-2"><strong>6.1.</strong> על תקנון זה ועל כל הנובע ממנו או הכרוך בו יחולו אך ורק דיני מדינת ישראל.</p>
                                <p><strong>6.2.</strong> לבתי המשפט המוסמכים במחוז באר שבע תהא סמכות השיפוט הבלעדית והייחודית לדון בכל סכסוך או מחלוקת הנובעים מתקנון זה.</p>
                            </section>

                            <section>
                                <h4 className="text-lg font-bold text-gray-900 mb-2">7. יצירת קשר</h4>
                                <p>בכל שאלה או בקשה הנוגעת לשירותים או לתקנון זה, ניתן לפנות לשירות הלקוחות של החברה:</p>
                                <div className="mt-4 bg-blue-50 p-4 rounded-lg">
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2">
                                            <span>📞</span>
                                            <a href="tel:054-797-0461" className="text-blue-600 hover:underline font-semibold">054-797-0461</a>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span>✉️</span>
                                            <a href="mailto:merkaznofah@gmail.com" className="text-blue-600 hover:underline">merkaznofah@gmail.com</a>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            <section className="bg-gray-100 p-4 rounded-lg text-xs text-gray-600">
                                <h5 className="font-bold mb-2">מקורות:</h5>
                                <ul className="space-y-1 mr-4">
                                    <li>• Deutch, S. (2017). The Right of the Consumer to Withdraw from A Transaction: Empirical Analysis of the Effect of the Consumer Protection Regulations (Transaction Cancellation), 2010. SSRN.</li>
                                    <li>• רבי, י', ואח'. (2017). זכות הצרכן לביטול חד-צדדי של עסקה: בחינה אמפירית של השפעת תקנות הגנת הצרכן (ביטול עסקה), התשע"א-2010. משפטים, מז(2).</li>
                                </ul>
                            </section>
                        </div>
                    </div>
                );

            default:
                return <div>תוכן בבניה...</div>;
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-start justify-center p-4 overflow-y-auto"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            onClose();
                        }
                    }}
                >
                    <motion.div
                        initial={{ opacity: 0, y: -20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -20, scale: 0.95 }}
                        className="bg-white rounded-xl shadow-xl w-full max-w-6xl mt-4 mb-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex justify-between items-center p-6 border-b border-gray-200">
                            <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
                            <Button
                                onClick={onClose}
                                variant="ghost"
                                size="icon"
                                className="text-gray-400 hover:text-gray-600"
                            >
                                <X className="w-6 h-6" />
                            </Button>
                        </div>
                        
                        {/* Content */}
                        <div className="p-6 max-h-[70vh] overflow-y-auto">
                            {renderContent()}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}