import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AtelierProvider } from './context/AtelierContext.jsx'
import { DataCacheProvider } from './context/DataCacheContext.jsx'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <DataCacheProvider>
        <AtelierProvider>
          <App />
        </AtelierProvider>
      </DataCacheProvider>
    </BrowserRouter>
  </StrictMode>,
)
