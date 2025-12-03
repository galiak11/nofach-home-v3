
import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { RiddleContent } from '@/api/entities';
import { RiddleAnswer } from '@/api/entities';
import { Puzzle, Plus, Eye, Trash2, Edit, Save, X } from 'lucide-react';

export default function RiddleManager({ setMessage, setErrorMessage, clearMessages }) {
    const [riddles, setRiddles] = useState([]);
    const [answers, setAnswers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [editingRiddle, setEditingRiddle] = useState(null);
    const [showAnswers, setShowAnswers] = useState(false);
    const [newRiddle, setNewRiddle] = useState({
        riddle_title: '',
        riddle_text: '',
        question_1: '',
        question_2: '',
        question_3: ''
    });

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const [riddlesData, answersData] = await Promise.all([
                RiddleContent.list(),
                RiddleAnswer.list()
            ]);
            setRiddles(riddlesData);
            setAnswers(answersData);
        } catch (error) {
            console.error('שגיאה בטעינת נתונים:', error);
            setErrorMessage('שגיאה בטעינת נתוני החידות');
        } finally {
            setLoading(false);
        }
    }, [setErrorMessage]); // setErrorMessage is a prop, should be in dependency array

    useEffect(() => {
        loadData();
    }, [loadData]); // loadData is now memoized by useCallback, so it's safe to include

    const handleSaveRiddle = async () => {
        try {
            if (!newRiddle.riddle_title || !newRiddle.riddle_text || !newRiddle.question_1) {
                setErrorMessage('יש למלא לפחות כותרת, תוכן ושאלה ראשונה');
                return;
            }

            clearMessages();
            setLoading(true);

            // Deactivate all existing riddles first
            for (const riddle of riddles) {
                if (riddle.is_active) {
                    await RiddleContent.update(riddle.id, { ...riddle, is_active: false });
                }
            }

            // Create new active riddle
            await RiddleContent.create({
                ...newRiddle,
                is_active: true
            });

            setMessage('חידה חדשה נוצרה בהצלחה והופעלה');
            setNewRiddle({
                riddle_title: '',
                riddle_text: '',
                question_1: '',
                question_2: '',
                question_3: ''
            });
            
            loadData();

        } catch (error) {
            console.error('שגיאה בשמירת החידה:', error);
            setErrorMessage('שגיאה בשמירת החידה');
        } finally {
            setLoading(false);
        }
    };

    const handleEditRiddle = async (riddleId, updatedData) => {
        try {
            clearMessages();
            setLoading(true);

            await RiddleContent.update(riddleId, updatedData);
            setMessage('החידה עודכנה בהצלחה');
            setEditingRiddle(null);
            loadData();

        } catch (error) {
            console.error('שגיאה בעדכון החידה:', error);
            setErrorMessage('שגיאה בעדכון החידה');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteRiddle = async (riddleId) => {
        if (!confirm('האם אתה בטוח שברצונך למחוק את החידה?')) return;

        try {
            clearMessages();
            setLoading(true);

            await RiddleContent.delete(riddleId);
            setMessage('החידה נמחקה בהצלחה');
            loadData();

        } catch (error) {
            console.error('שגיאה במחיקת החידה:', error);
            setErrorMessage('שגיאה במחיקת החידה');
        } finally {
            setLoading(false);
        }
    };

    const toggleRiddleActive = async (riddle) => {
        try {
            clearMessages();
            setLoading(true);

            if (!riddle.is_active) {
                // Deactivate all other riddles first
                for (const r of riddles) {
                    if (r.id !== riddle.id && r.is_active) {
                        await RiddleContent.update(r.id, { ...r, is_active: false });
                    }
                }
            }

            await RiddleContent.update(riddle.id, {
                ...riddle,
                is_active: !riddle.is_active
            });

            setMessage(`החידה ${riddle.is_active ? 'הושבתה' : 'הופעלה'} בהצלחה`);
            loadData();

        } catch (error) {
            console.error('שגיאה בשינוי סטטוס החידה:', error);
            setErrorMessage('שגיאה בשינוי סטטוס החידה');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Create New Riddle */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Plus className="w-5 h-5" />
                        יצירת חידה חדשה
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div>
                        <Label>כותרת החידה *</Label>
                        <Input
                            value={newRiddle.riddle_title}
                            onChange={(e) => setNewRiddle({...newRiddle, riddle_title: e.target.value})}
                            placeholder="הכנס כותרת לחידה"
                        />
                    </div>
                    
                    <div>
                        <Label>תוכן החידה *</Label>
                        <Textarea
                            value={newRiddle.riddle_text}
                            onChange={(e) => setNewRiddle({...newRiddle, riddle_text: e.target.value})}
                            placeholder="הכנס את תוכן החידה..."
                            rows={4}
                        />
                    </div>

                    <div>
                        <Label>שאלה ראשונה *</Label>
                        <Input
                            value={newRiddle.question_1}
                            onChange={(e) => setNewRiddle({...newRiddle, question_1: e.target.value})}
                            placeholder="הכנס שאלה ראשונה"
                        />
                    </div>

                    <div>
                        <Label>שאלה שנייה (אופציונלי)</Label>
                        <Input
                            value={newRiddle.question_2}
                            onChange={(e) => setNewRiddle({...newRiddle, question_2: e.target.value})}
                            placeholder="הכנס שאלה שנייה"
                        />
                    </div>

                    <div>
                        <Label>שאלה שלישית (אופציונלי)</Label>
                        <Input
                            value={newRiddle.question_3}
                            onChange={(e) => setNewRiddle({...newRiddle, question_3: e.target.value})}
                            placeholder="הכנס שאלה שלישית"
                        />
                    </div>

                    <Button 
                        onClick={handleSaveRiddle}
                        disabled={loading}
                        className="w-full"
                    >
                        <Save className="w-4 h-4 mr-2" />
                        {loading ? 'שומר...' : 'שמור והפעל חידה'}
                    </Button>
                </CardContent>
            </Card>

            {/* Existing Riddles */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Puzzle className="w-5 h-5" />
                        החידות הקיימות ({riddles.length})
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {riddles.length === 0 ? (
                        <p className="text-gray-500 text-center py-4">אין חידות במערכת</p>
                    ) : (
                        <div className="space-y-4">
                            {riddles.map((riddle) => (
                                <div key={riddle.id} className="border rounded-lg p-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <h3 className="font-semibold">{riddle.riddle_title}</h3>
                                        <div className="flex items-center gap-2">
                                            <Badge variant={riddle.is_active ? "default" : "secondary"}>
                                                {riddle.is_active ? 'פעיל' : 'לא פעיל'}
                                            </Badge>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => toggleRiddleActive(riddle)}
                                            >
                                                {riddle.is_active ? 'השבת' : 'הפעל'}
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => setEditingRiddle(riddle)}
                                            >
                                                <Edit className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="destructive"
                                                onClick={() => handleDeleteRiddle(riddle.id)}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                    <p className="text-gray-600 text-sm whitespace-pre-wrap">
                                        {riddle.riddle_text}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* View Answers */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Eye className="w-5 h-5" />
                        תשובות שהתקבלו ({answers.length})
                        <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => setShowAnswers(!showAnswers)}
                        >
                            {showAnswers ? 'הסתר' : 'הצג'} תשובות
                        </Button>
                    </CardTitle>
                </CardHeader>
                {showAnswers && (
                    <CardContent>
                        <div className="space-y-4">
                            <h3 className="text-lg font-semibold flex items-center gap-2">
                                <Eye className="w-5 h-5" />
                                תשובות שהתקבלו ({answers.length})
                            </h3>
                            
                            {answers.length === 0 ? (
                                <div className="text-center py-8 text-gray-500">
                                    עדיין לא התקבלו תשובות
                                </div>
                            ) : (
                                <div className="space-y-4 max-h-96 overflow-y-auto">
                                    {answers.map((answer, index) => (
                                        <Card key={answer.id} className="bg-gray-50">
                                            <CardContent className="p-4">
                                                <div className="flex justify-between items-start mb-3">
                                                    <h4 className="font-semibold text-blue-600">
                                                        תשובה #{index + 1}
                                                    </h4>
                                                    <Badge variant="outline">
                                                        {new Date(answer.submission_date).toLocaleDateString('he-IL')}
                                                    </Badge>
                                                </div>
                                                
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4 bg-blue-50 p-3 rounded-lg">
                                                    <div>
                                                        <span className="text-sm font-medium text-gray-600">שם מלא:</span>
                                                        <p className="font-semibold">{answer.user_full_name}</p>
                                                    </div>
                                                    <div>
                                                        <span className="text-sm font-medium text-gray-600">טלפון:</span>
                                                        <p className="font-semibold">
                                                            <a href={`tel:${answer.user_phone}`} className="text-blue-600 hover:underline">
                                                                {answer.user_phone}
                                                            </a>
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <span className="text-sm font-medium text-gray-600">מייל:</span>
                                                        <p className="font-semibold">
                                                            {answer.user_email ? (
                                                                <a href={`mailto:${answer.user_email}`} className="text-blue-600 hover:underline">
                                                                    {answer.user_email}
                                                                </a>
                                                            ) : (
                                                                <span className="text-gray-400">לא סופק</span>
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                
                                                <div className="space-y-3">
                                                    <div>
                                                        <span className="text-sm font-medium text-gray-600">תשובה 1:</span>
                                                        <p className="mt-1 p-2 bg-white rounded border text-right">{answer.answer_1}</p>
                                                    </div>
                                                    
                                                    {answer.answer_2 && (
                                                        <div>
                                                            <span className="text-sm font-medium text-gray-600">תשובה 2:</span>
                                                            <p className="mt-1 p-2 bg-white rounded border text-right">{answer.answer_2}</p>
                                                        </div>
                                                    )}
                                                    
                                                    {answer.answer_3 && (
                                                        <div>
                                                            <span className="text-sm font-medium text-gray-600">תשובה 3:</span>
                                                            <p className="mt-1 p-2 bg-white rounded border text-right">{answer.answer_3}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            )}
                        </div>
                    </CardContent>
                )}
            </Card>

            {/* Edit Riddle Modal */}
            {editingRiddle && (
                <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="p-6 space-y-4">
                            <div className="flex justify-between items-center">
                                <h3 className="text-lg font-semibold">עריכת חידה</h3>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setEditingRiddle(null)}
                                >
                                    <X className="w-4 h-4" />
                                </Button>
                            </div>
                            
                            <div>
                                <Label>כותרת החידה</Label>
                                <Input
                                    value={editingRiddle.riddle_title}
                                    onChange={(e) => setEditingRiddle({...editingRiddle, riddle_title: e.target.value})}
                                />
                            </div>
                            
                            <div>
                                <Label>תוכן החידה</Label>
                                <Textarea
                                    value={editingRiddle.riddle_text}
                                    onChange={(e) => setEditingRiddle({...editingRiddle, riddle_text: e.target.value})}
                                    rows={4}
                                />
                            </div>

                            <div>
                                <Label>שאלה ראשונה</Label>
                                <Input
                                    value={editingRiddle.question_1}
                                    onChange={(e) => setEditingRiddle({...editingRiddle, question_1: e.target.value})}
                                />
                            </div>

                            <div>
                                <Label>שאלה שנייה</Label>
                                <Input
                                    value={editingRiddle.question_2 || ''}
                                    onChange={(e) => setEditingRiddle({...editingRiddle, question_2: e.target.value})}
                                />
                            </div>

                            <div>
                                <Label>שאלה שלישית</Label>
                                <Input
                                    value={editingRiddle.question_3 || ''}
                                    onChange={(e) => setEditingRiddle({...editingRiddle, question_3: e.target.value})}
                                />
                            </div>

                            <Button 
                                onClick={() => handleEditRiddle(editingRiddle.id, editingRiddle)}
                                disabled={loading}
                                className="w-full"
                            >
                                <Save className="w-4 h-4 mr-2" />
                                שמור שינויים
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
