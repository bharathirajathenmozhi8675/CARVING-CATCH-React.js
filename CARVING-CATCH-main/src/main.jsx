import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { OrderProvider } from './OrderContext.jsx'
import { FoodProvider } from './FoodContext.jsx'
import { ComplaintProvider } from './ComplaintContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <OrderProvider>
      <FoodProvider>
        <ComplaintProvider>
        <App />
        </ComplaintProvider>
      </FoodProvider>
    </OrderProvider>
  </StrictMode>,
)