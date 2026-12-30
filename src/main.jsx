import './hideDeliverableChecklist.js';
import './reportGridLayout.js';
import './authTabSlide.js';
import './spaceAuthTabs.js';
import './centerWelcomeBack.js';
import './signInFieldsFix.js';
import './tagAuthLayout.js';
import './positionSignInSubmit.js';
import './leftTaglineBox.js';
import './analysesScrollBox.js';
import './briefTickDelay.js';
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
