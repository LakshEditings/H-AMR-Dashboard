// HMI separate entry point — renders HmiScreen on port 5001
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import HmiScreen from './pages/HmiScreen';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HmiScreen />
  </StrictMode>
);
