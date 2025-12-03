import React, { useState } from 'react';
import { Payment } from '@/api/entities';
import { UploadFile } from '@/api/integrations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export default function PaymentForm({ userId, onSubmitSuccess }) {
    const [amount, setAmount] = useState('');
    const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
    const [file, setFile] = useState(null);
    const [notes, setNotes] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!amount || !paymentDate) {
            setError('אנא מלא את כל שדות החובה.');
            return;
        }
        setIsLoading(true);
        setError('');

        try {
            let reference_url = '';
            if (file) {
                const uploadResult = await UploadFile({ file });
                if (uploadResult && uploadResult.file_url) {
                    reference_url = uploadResult.file_url;
                } else {
                    throw new Error('העלאת הקובץ נכשלה');
                }
            }

            await Payment.create({
                user_id: userId,
                amount: parseFloat(amount),
                payment_date: paymentDate,
                reference_url,
                notes
            });
            onSubmitSuccess();
        } catch (err) {
            setError(err.message || 'אירעה שגיאה');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="amount">סכום</Label>
                    <Input id="amount" type="number" value={amount} onChange={e => setAmount(e.target.value)} required />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="paymentDate">תאריך תשלום</Label>
                    <Input id="paymentDate" type="date" value={paymentDate} onChange={e => setPaymentDate(e.target.value)} required />
                </div>
            </div>
            <div className="space-y-2">
                <Label htmlFor="file">אסמכתא (חשבונית, קבלה)</Label>
                <Input id="file" type="file" onChange={e => setFile(e.target.files[0])} />
            </div>
             <div className="space-y-2">
                <Label htmlFor="notes">הערות</Label>
                <Textarea id="notes" value={notes} onChange={e => setNotes(e.target.value)} placeholder="הערות לגבי התשלום..."/>
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? 'מוסיף תשלום...' : 'הוסף תשלום'}
            </Button>
        </form>
    );
}