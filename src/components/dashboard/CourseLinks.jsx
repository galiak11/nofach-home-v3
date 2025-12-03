
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BookMarked } from 'lucide-react';
import CourseLinkCard from './CourseLinkCard';

export default function CourseLinks({ onCourseClick }) {
    const courses = [
        {
            name: "מסרים מן השמים",
            url: "https://app---e7cc4704.base44.app",
            description: "קבלת הודעות רוחניות וחיבור לממדים עליונים",
            backgroundImage: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=300&fit=crop",
            buttonText: "קבל הודעה",
            buttonColor: "bg-sky-500"
        },
        {
            name: "מרצים מלמדים",
            url: "https://app---5c37608e.base44.app",
            description: "שיעורים והרצאות מגדולי הדור בחכמת הקבלה",
            backgroundImage: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=300&fit=crop",
            buttonText: "צפה בשיעור",
            buttonColor: "bg-purple-500"
        },
        {
            name: "גמר תיקון",
            url: "https://app---fe3f04a1.base44.app",
            description: "השלמת תהליכי תיקון והעלאת הנשמה",
            backgroundImage: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=400&h=300&fit=crop",
            buttonText: "התחל תיקון",
            buttonColor: "bg-green-500"
        },
        {
            name: "רזי המרכבה",
            url: "https://app---ed915412.base44.app",
            description: "עליית הנשמה ברוחניות הקדושה והמרכבה",
            backgroundImage: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=300&fit=crop",
            buttonText: "עלה ברוח",
            buttonColor: "bg-rose-500"
        },
        {
            name: "בקשות",
            url: "https://app--baqashot-b5c358a2.base44.app",
            description: "הגשת בקשות אישיות וקבלת ברכות מיוחדות",
            backgroundImage: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=300&fit=crop",
            buttonText: "הגש בקשה",
            buttonColor: "bg-red-500"
        },
        {
            name: "להיות מקובל",
            url: "#",
            description: "דרך המקובלים האמיתיים וחיי הקדושה",
            backgroundImage: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=300&fit=crop",
            buttonText: "הצטרף",
            buttonColor: "bg-cyan-500"
        },
        {
            name: "קבלה יישומית",
            url: "https://app---7a0e7099.base44.app",
            description: "יישום מעשי של חכמת הקבלה בחיי היומיום",
            backgroundImage: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=400&h=300&fit=crop",
            buttonText: "יישם עכשיו",
            buttonColor: "bg-gray-600"
        },
        {
            name: "סודות המלאכים",
            url: "#",
            description: "חיבור למלאכים וקבלת הכוונה רוחנית עליונה",
            backgroundImage: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=300&fit=crop",
            buttonText: "התחבר",
            buttonColor: "bg-fuchsia-500"
        }
    ];

    return (
        <Card className="bg-white/80 backdrop-blur-sm border-gray-200 shadow-lg">
            <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-base font-semibold text-gray-800">
                    <BookMarked className="w-5 h-5 text-purple-600" />
                    קישורים מהירים לקורסים
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {courses.map((course, index) => (
                        <CourseLinkCard
                            key={index}
                            name={course.name}
                            url={course.url}
                            backgroundImage={course.backgroundImage}
                            description={course.description}
                            buttonText={course.buttonText}
                            buttonColor={course.buttonColor}
                            index={index}
                            onClick={onCourseClick}
                        />
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

