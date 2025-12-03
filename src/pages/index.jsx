import Layout from "./Layout.jsx";

import AppPlatform from "./AppPlatform";

import Welcome from "./Welcome";

import Demo from "./Demo";

import Home from "./Home";

import FullPackage from "./FullPackage";

import RegisteredUsers from "./RegisteredUsers";

import UserDetails from "./UserDetails";

import ResetPassword from "./ResetPassword";

import PaymentSuccess from "./PaymentSuccess";

import PaymentCancel from "./PaymentCancel";

import TestPayment from "./TestPayment";

import ActivateTrial from "./ActivateTrial";

import LiveStreamRegister from "./LiveStreamRegister";

import MagicLogin from "./MagicLogin";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    AppPlatform: AppPlatform,
    
    Welcome: Welcome,
    
    Demo: Demo,
    
    Home: Home,
    
    FullPackage: FullPackage,
    
    RegisteredUsers: RegisteredUsers,
    
    UserDetails: UserDetails,
    
    ResetPassword: ResetPassword,
    
    PaymentSuccess: PaymentSuccess,
    
    PaymentCancel: PaymentCancel,
    
    TestPayment: TestPayment,
    
    ActivateTrial: ActivateTrial,
    
    LiveStreamRegister: LiveStreamRegister,
    
    MagicLogin: MagicLogin,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<AppPlatform />} />
                
                
                <Route path="/AppPlatform" element={<AppPlatform />} />
                
                <Route path="/Welcome" element={<Welcome />} />
                
                <Route path="/Demo" element={<Demo />} />
                
                <Route path="/Home" element={<Home />} />
                
                <Route path="/FullPackage" element={<FullPackage />} />
                
                <Route path="/RegisteredUsers" element={<RegisteredUsers />} />
                
                <Route path="/UserDetails" element={<UserDetails />} />
                
                <Route path="/ResetPassword" element={<ResetPassword />} />
                
                <Route path="/PaymentSuccess" element={<PaymentSuccess />} />
                
                <Route path="/PaymentCancel" element={<PaymentCancel />} />
                
                <Route path="/TestPayment" element={<TestPayment />} />
                
                <Route path="/ActivateTrial" element={<ActivateTrial />} />
                
                <Route path="/LiveStreamRegister" element={<LiveStreamRegister />} />
                
                <Route path="/MagicLogin" element={<MagicLogin />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}