
import React from 'react';

export default function Layout({ children, currentPageName }) {
    React.useEffect(() => {
        // 🔥🔥🔥 חסימה אגרסיבית מקסימלית של base44 auth
        const REMOVAL_INTERVAL = 5; // כל 5ms - אגרסיבי מאוד
        const REMOVAL_DURATION = 15000; // 15 שניות

        const nukeBase44Auth = () => {
            // 1. הסרת כל div מחוץ ל-root
            const allBodyChildren = document.body.querySelectorAll(':scope > *');
            allBodyChildren.forEach(el => {
                if (el.id !== 'root' && el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE') {
                    const text = (el.textContent || '').toLowerCase();
                    if (
                        text.includes('google') ||
                        text.includes('sign in') ||
                        text.includes('continue') ||
                        text.includes('welcome to appflow') ||
                        text.includes('authentication') ||
                        el.querySelector('button') ||
                        el.querySelector('iframe')
                    ) {
                        console.log('🔥🔥🔥 NUKING:', el);
                        el.remove();
                    }
                }
            });

            // 2. הסרת iframes
            document.querySelectorAll('iframe').forEach(frame => {
                if (!frame.closest('#root')) {
                    console.log('🔥 Removing iframe:', frame);
                    frame.remove();
                }
            });

            // 3. הסרת dialogs ו-modals
            document.querySelectorAll('[role="dialog"], [aria-modal="true"]').forEach(el => {
                if (!el.closest('#root')) {
                    console.log('🔥 Removing dialog:', el);
                    el.remove();
                }
            });

            // 4. הסרת כל דבר עם data-base44
            document.querySelectorAll('[data-base44], [class*="base44"], [id*="base44"]').forEach(el => {
                if (!el.closest('#root')) {
                    console.log('🔥 Removing base44 element:', el);
                    el.remove();
                }
            });

            // 5. הסרת overlays
            document.querySelectorAll('div[style*="position: fixed"], div[style*="position:fixed"]').forEach(el => {
                if (!el.closest('#root') && el.id !== 'root') {
                    const zIndex = window.getComputedStyle(el).zIndex;
                    if (zIndex && parseInt(zIndex) > 1000) {
                        console.log('🔥 Removing overlay:', el);
                        el.remove();
                    }
                }
            });
        };

        // הרצה מיידית
        nukeBase44Auth();
        
        // הרצה חוזרת אגרסיבית
        const interval = setInterval(nukeBase44Auth, REMOVAL_INTERVAL);
        
        // עצירה אחרי זמן
        const timeout = setTimeout(() => {
            clearInterval(interval);
            console.log('✅ Auth nuke completed');
        }, REMOVAL_DURATION);

        // CSS חזק מאוד
        const style = document.createElement('style');
        style.id = 'nuclear-auth-blocker';
        style.textContent = `
            /* 🚫🚫🚫 חסימה גרעינית של כל מסכי התחברות */
            body > *:not(#root) {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                pointer-events: none !important;
                position: absolute !important;
                top: -99999px !important;
                left: -99999px !important;
                width: 0 !important;
                height: 0 !important;
                z-index: -99999 !important;
            }

            body > #root {
                display: block !important;
                visibility: visible !important;
                opacity: 1 !important;
                position: relative !important;
                z-index: 1 !important;
            }

            /* חסימת iframes */
            iframe:not(#root iframe) {
                display: none !important;
            }

            /* חסימת dialogs */
            [role="dialog"]:not(#root [role="dialog"]),
            [aria-modal="true"]:not(#root [aria-modal="true"]) {
                display: none !important;
            }

            /* חסימת overlays גבוהים */
            div[style*="z-index"]:not(#root *) {
                display: none !important;
            }

            /* תאימות מובייל */
            body {
                margin: 0 !important;
                padding: 0 !important;
                overflow-x: hidden !important;
            }

            * {
                box-sizing: border-box;
            }

            /* iOS */
            @supports (-webkit-touch-callout: none) {
                body {
                    min-height: -webkit-fill-available;
                }
                
                input[type="text"],
                input[type="email"],
                input[type="tel"],
                input[type="password"],
                textarea {
                    font-size: 16px !important;
                }
            }
        `;
        
        const oldStyle = document.getElementById('nuclear-auth-blocker');
        if (oldStyle) oldStyle.remove();
        document.head.appendChild(style);

        // Manifest
        const manifest = {
            name: "מרכז נופך - פלטפורמת רוחניות",
            short_name: "מרכז נופך",
            description: "פלטפורמת רוחניות מתקדמת",
            start_url: "/",
            display: "standalone",
            background_color: "#8B5CF6",
            theme_color: "#7C3AED",
            orientation: "portrait-primary",
            icons: [{
                src: "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/5d146edec_image.png",
                sizes: "192x192",
                type: "image/png"
            }]
        };

        const manifestBlob = new Blob([JSON.stringify(manifest)], { type: 'application/json' });
        const manifestURL = URL.createObjectURL(manifestBlob);
        
        let manifestLink = document.querySelector('link[rel="manifest"]');
        if (!manifestLink) {
            manifestLink = document.createElement('link');
            manifestLink.rel = 'manifest';
            document.head.appendChild(manifestLink);
        }
        manifestLink.href = manifestURL;

        return () => {
            clearInterval(interval);
            clearTimeout(timeout);
            const styleEl = document.getElementById('nuclear-auth-blocker');
            if (styleEl) styleEl.remove();
        };
    }, []);

    // MutationObserver אגרסיבי
    React.useEffect(() => {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === 1 && !node.closest('#root') && node.id !== 'root') {
                        const text = (node.textContent || '').toLowerCase();
                        if (
                            text.includes('google') ||
                            text.includes('welcome to appflow') ||
                            text.includes('sign in') ||
                            text.includes('continue with') ||
                            text.includes('authentication') ||
                            node.querySelector('button') ||
                            node.querySelector('iframe')
                        ) {
                            console.log('🔥 MutationObserver NUKE:', node);
                            setTimeout(() => node.remove(), 0);
                        }
                    }
                });
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: false // רק ילדים ישירים של body
        });

        return () => observer.disconnect();
    }, []);

    return <div className="app-layout page-container">{children}</div>;
}
