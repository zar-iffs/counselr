import React from 'react';import{createRoot}from'react-dom/client';import Home from '../app/page';import '../app/globals.css';
import PasswordRecovery from '../components/password-recovery';
createRoot(document.getElementById('root')!).render(<React.StrictMode><Home/><PasswordRecovery/></React.StrictMode>);
