import React, { useState, useEffect } from 'react';

export default function AnalogClock({ size = 180 }) {
    const [time, setTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => {
            setTime(new Date());
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    const secondAngle = (time.getSeconds() * 6) - 90;
    const minuteAngle = (time.getMinutes() * 6) - 90;
    const hourAngle = ((time.getHours() % 12) * 30) + (time.getMinutes() * 0.5) - 90;

    return (
        <div 
            className="relative rounded-full shadow-2xl"
            style={{ 
                width: `${size}px`, 
                height: `${size}px`,
                background: 'linear-gradient(135deg, #ffffff 0%, #f0f0f0 100%)',
                border: '8px solid #3b3561'
            }}
        >
            <svg className="w-full h-full" viewBox="0 0 200 200">
                {/* מעגל חיצוני */}
                <circle cx="100" cy="100" r="95" fill="none" stroke="#3b3561" strokeWidth="2" />
                <circle cx="100" cy="100" r="88" fill="none" stroke="#3b3561" strokeWidth="1" />

                {/* סימוני שעות */}
                {[...Array(12)].map((_, i) => {
                    const angle = (i * 30) - 90;
                    const outerRadius = 75;
                    const innerRadius = 68;
                    const x1 = 100 + outerRadius * Math.cos(angle * Math.PI / 180);
                    const y1 = 100 + outerRadius * Math.sin(angle * Math.PI / 180);
                    const x2 = 100 + innerRadius * Math.cos(angle * Math.PI / 180);
                    const y2 = 100 + innerRadius * Math.sin(angle * Math.PI / 180);
                    
                    return (
                        <line
                            key={i}
                            x1={x1}
                            y1={y1}
                            x2={x2}
                            y2={y2}
                            stroke="#3b3561"
                            strokeWidth="3"
                            strokeLinecap="round"
                        />
                    );
                })}

                {/* מגן דוד במרכז */}
                <defs>
                    <linearGradient id="purpleGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#9b87d5" />
                        <stop offset="100%" stopColor="#7b68b8" />
                    </linearGradient>
                    <linearGradient id="purpleGradient2" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#7b68b8" />
                        <stop offset="100%" stopColor="#6b5aa8" />
                    </linearGradient>
                </defs>

                <g transform="translate(100, 100)">
                    {/* משולש עליון */}
                    <path
                        d="M 0,-25 L 21.65,12.5 L -21.65,12.5 Z"
                        fill="url(#purpleGradient)"
                        stroke="#5b4b8a"
                        strokeWidth="2"
                    />
                    {/* משולש תחתון */}
                    <path
                        d="M 0,25 L 21.65,-12.5 L -21.65,-12.5 Z"
                        fill="url(#purpleGradient2)"
                        stroke="#5b4b8a"
                        strokeWidth="2"
                    />
                </g>

                {/* טקסט מעגלי עליון */}
                <path
                    id="topCurve"
                    d="M 40,40 A 60,60 0 0,1 160,40"
                    fill="none"
                />
                <text>
                    <textPath href="#topCurve" startOffset="50%" textAnchor="middle">
                        <tspan 
                            fill="#7b68b8" 
                            fontSize="14" 
                            fontWeight="bold"
                            fontFamily="Arial, sans-serif"
                        >
                            מרכז ולימוד חכמת
                        </tspan>
                    </textPath>
                </text>

                {/* טקסט מעגלי תחתון */}
                <path
                    id="bottomCurve"
                    d="M 40,160 A 60,60 0 0,0 160,160"
                    fill="none"
                />
                <text>
                    <textPath href="#bottomCurve" startOffset="50%" textAnchor="middle">
                        <tspan 
                            fill="#7b68b8" 
                            fontSize="16" 
                            fontWeight="bold"
                            fontFamily="Arial, sans-serif"
                        >
                            מרכז נופך
                        </tspan>
                    </textPath>
                </text>

                {/* טקסט תחתית */}
                <text x="100" y="180" textAnchor="middle" fill="#7b68b8" fontSize="12" fontWeight="bold" fontFamily="Arial, sans-serif">
                    קבלה, בנופך אחר
                </text>
                
                {/* מחוג שעות */}
                <line
                    x1="100"
                    y1="100"
                    x2={100 + 35 * Math.cos(hourAngle * Math.PI / 180)}
                    y2={100 + 35 * Math.sin(hourAngle * Math.PI / 180)}
                    stroke="#1f2937"
                    strokeWidth="5"
                    strokeLinecap="round"
                />
                
                {/* מחוג דקות */}
                <line
                    x1="100"
                    y1="100"
                    x2={100 + 50 * Math.cos(minuteAngle * Math.PI / 180)}
                    y2={100 + 50 * Math.sin(minuteAngle * Math.PI / 180)}
                    stroke="#374151"
                    strokeWidth="4"
                    strokeLinecap="round"
                />
                
                {/* מחוג שניות */}
                <line
                    x1="100"
                    y1="100"
                    x2={100 + 60 * Math.cos(secondAngle * Math.PI / 180)}
                    y2={100 + 60 * Math.sin(secondAngle * Math.PI / 180)}
                    stroke="#ef4444"
                    strokeWidth="2"
                    strokeLinecap="round"
                />
                
                {/* נקודה מרכזית */}
                <circle cx="100" cy="100" r="5" fill="#1f2937" />
                <circle cx="100" cy="100" r="3" fill="#ef4444" />
            </svg>
        </div>
    );
}