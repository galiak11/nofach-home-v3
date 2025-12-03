import React from 'react';
import { format } from 'date-fns';
import { FileText, DollarSign } from 'lucide-react';

export default function PaymentsList({ payments }) {
    if (!payments || payments.length === 0) {
        return (
            <div className="text-center py-10 text-gray-500 bg-gray-50 rounded-lg">
                לא תועדו תשלומים עבור משתמש זה.
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {payments.map(payment => (
                <div key={payment.id} className="p-4 border rounded-lg flex justify-between items-start bg-white hover:bg-gray-50 transition-colors">
                    <div>
                        <div className="flex items-center gap-2">
                            <DollarSign className="w-5 h-5 text-green-500" />
                            <p className="font-bold text-lg">{new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS' }).format(payment.amount)}</p>
                        </div>
                        <p className="text-sm text-gray-500">
                            {format(new Date(payment.payment_date), 'dd/MM/yyyy')}
                        </p>
                        {payment.notes && <p className="text-sm text-gray-600 mt-2">{payment.notes}</p>}
                    </div>
                    {payment.reference_url && (
                        <a
                            href={payment.reference_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
                        >
                            <FileText className="w-4 h-4" />
                            צפה באסמכתא
                        </a>
                    )}
                </div>
            ))}
        </div>
    );
}