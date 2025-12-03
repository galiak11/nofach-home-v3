import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Home() {
    const navigate = useNavigate();
    
    useEffect(() => {
        // Force immediate redirect - no waiting
        navigate('/AppPlatform', { replace: true });
    }, [navigate]);
    
    // Don't show anything while redirecting
    return null;
}