import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import Home from './pages/Home'

const Showroom = lazy(() => import('./pages/Showroom'))
const VehicleDetails = lazy(() => import('./pages/VehicleDetails'))
const Workshop = lazy(() => import('./pages/Workshop'))
const Services = lazy(() => import('./pages/Services'))
const About = lazy(() => import('./pages/About'))
const Contact = lazy(() => import('./pages/Contact'))
const Configurator = lazy(() => import('./pages/Configurator'))
const NotFound = lazy(() => import('./pages/NotFound'))

export default function App() {
  return (
    <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="showroom" element={<Showroom />} />
            <Route path="showroom/:id" element={<VehicleDetails />} />
            <Route path="configurator" element={<Configurator />} />
            <Route path="workshop" element={<Workshop />} />
            <Route path="services" element={<Services />} />
            <Route path="about" element={<About />} />
            <Route path="contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
    </BrowserRouter>
  )
}
