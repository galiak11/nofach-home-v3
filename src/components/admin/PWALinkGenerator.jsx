import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { QrCode, Copy, Share, Download, Smartphone } from 'lucide-react';

export default function PWALinkGenerator() {
    const [copied, setCopied] = useState(false);
    const [qrGenerated, setQrGenerated] = useState(false);

    // יצירת קישור מיוחד להתקנת האפליקציה
    const installLink = `${window.location.origin}?install=true`;
    const whatsappLink = `https://wa.me/?text=${encodeURIComponent(`📱 התקן את אפליקציית מרכז נופך בטלפון שלך!\n\n${installLink}\n\n✅ גישה מהירה לכל התכנים\n✅ עובד גם בלי אינטרנט\n✅ הודעות push\n✅ חוויית אפליקציה מלאה`)}`;

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    const generateQRCode = () => {
        // יצירת QR code באמצעות שירות חיצוני
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(installLink)}`;
        window.open(qrUrl, '_blank');
        setQrGenerated(true);
    };

    return (
        <Card className="w-full max-w-2xl mx-auto">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Smartphone className="w-6 h-6 text-blue-600" />
                    מחולל קישורי התקנת אפליקציה
                </CardTitle>
                <p className="text-gray-600">
                    צור קישורים לחלוקה ללקוחות להתקנת האפליקציה בטלפון
                </p>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* הוראות התקנה */}
                <Alert>
                    <Download className="w-4 h-4" />
                    <AlertDescription>
                        <div className="space-y-2">
                            <p className="font-semibold">איך זה עובד:</p>
                            <ul className="list-disc list-inside text-sm space-y-1">
                                <li>הלקוח לוחץ על הקישור</li>
                                <li>האתר נפתח עם הנחיות התקנה</li>
                                <li>לחיצה על "הוסף למסך הבית"</li>
                                <li>האפליקציה מותקנת כמו אפליקציה רגילה</li>
                            </ul>
                        </div>
                    </AlertDescription>
                </Alert>

                {/* קישור התקנה ישיר */}
                <div className="space-y-2">
                    <label className="text-sm font-medium">קישור התקנה ישיר:</label>
                    <div className="flex gap-2">
                        <Input 
                            value={installLink} 
                            readOnly 
                            className="font-mono text-sm" 
                        />
                        <Button
                            onClick={() => copyToClipboard(installLink)}
                            variant="outline"
                            className="flex-shrink-0"
                        >
                            {copied ? '✓ הועתק' : <Copy className="w-4 h-4" />}
                        </Button>
                    </div>
                </div>

                {/* כפתורי פעולה */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Button
                        onClick={() => copyToClipboard(installLink)}
                        className="bg-blue-600 hover:bg-blue-700"
                    >
                        <Copy className="w-4 h-4 mr-2" />
                        העתק קישור
                    </Button>

                    <Button
                        onClick={() => window.open(whatsappLink, '_blank')}
                        className="bg-green-600 hover:bg-green-700"
                    >
                        <Share className="w-4 h-4 mr-2" />
                        שלח בווטסאפ
                    </Button>

                    <Button
                        onClick={generateQRCode}
                        variant="outline"
                        className="col-span-full"
                    >
                        <QrCode className="w-4 h-4 mr-2" />
                        צור QR Code להתקנה
                    </Button>
                </div>

                {/* הודעה מוכנה לווטסאפ */}
                <div className="space-y-2">
                    <label className="text-sm font-medium">הודעה מוכנה לווטסאפ:</label>
                    <div className="bg-gray-50 p-3 rounded-lg text-sm border">
                        <div className="whitespace-pre-wrap">
                            {`📱 התקן את אפליקציית מרכז נופך בטלפון שלך!

${installLink}

✅ גישה מהירה לכל התכנים
✅ עובד גם בלי אינטרנט  
✅ הודעות push
✅ חוויית אפליקציה מלאה`}
                        </div>
                    </div>
                    <Button
                        onClick={() => copyToClipboard(`📱 התקן את אפליקציית מרכז נופך בטלפון שלך!\n\n${installLink}\n\n✅ גישה מהירה לכל התכנים\n✅ עובד גם בלי אינטרנט\n✅ הודעות push\n✅ חוויית אפליקציה מלאה`)}
                        variant="outline"
                        size="sm"
                    >
                        העתק הודעה
                    </Button>
                </div>

                {/* הוראות לאיפון */}
                <Alert>
                    <Smartphone className="w-4 h-4" />
                    <AlertDescription>
                        <div className="space-y-2">
                            <p className="font-semibold">הוראות התקנה לאייפון:</p>
                            <ol className="list-decimal list-inside text-sm space-y-1">
                                <li>פתח את הקישור בספארי (לא בכרום!)</li>
                                <li>לחץ על כפתור "שתף" למטה</li>
                                <li>בחר "הוסף למסך הבית"</li>
                                <li>לחץ "הוסף" - והאפליקציה מותקנת!</li>
                            </ol>
                        </div>
                    </AlertDescription>
                </Alert>

                {/* הוראות לאנדרואיד */}
                <Alert>
                    <Smartphone className="w-4 h-4" />
                    <AlertDescription>
                        <div className="space-y-2">
                            <p className="font-semibold">הוראות התקנה לאנדרואיד:</p>
                            <ol className="list-decimal list-inside text-sm space-y-1">
                                <li>פתח את הקישור בכרום</li>
                                <li>יופיע בועה "הוסף למסך הבית"</li>
                                <li>לחץ "הוסף" או "התקן"</li>
                                <li>האפליקציה תיווסף למסך הבית</li>
                            </ol>
                        </div>
                    </AlertDescription>
                </Alert>
            </CardContent>
        </Card>
    );
}