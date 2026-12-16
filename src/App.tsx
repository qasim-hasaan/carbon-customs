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
const Book = lazy(() => import('./pages/Book'))
const CustomBuild = lazy(() => import('./pages/CustomBuild'))
const Configurator = lazy(() => import('./pages/Configurator'))
const Team = lazy(() => import('./pages/Team'))
const Faq = lazy(() => import('./pages/Faq'))
const Credits = lazy(() => import('./pages/Credits'))
const Policies = lazy(() => import('./pages/Policies'))
const Privacy = lazy(() => import('./pages/Privacy'))
const Terms = lazy(() => import('./pages/Terms'))
const NotFound = lazy(() => import('./pages/NotFound'))
// The staff area is its own chunk with its own layout; visitors never download it.
const Admin = lazy(() => import('./admin/AdminApp'))

export default function App() {
  return (
    <BrowserRouter>
        <Routes>
          <Route path="admin/*" element={<Admin />} />
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="showroom" element={<Showroom />} />
            <Route path="showroom/:id" element={<VehicleDetails />} />
            <Route path="configurator" element={<Configurator />} />
            <Route path="workshop" element={<Workshop />} />
            <Route path="services" element={<Services />} />
            <Route path="about" element={<About />} />
            <Route path="team" element={<Team />} />
            <Route path="contact" element={<Contact />} />
            <Route path="book" element={<Book />} />
            <Route path="custom-build" element={<CustomBuild />} />
            <Route path="faq" element={<Faq />} />
            <Route path="credits" element={<Credits />} />
            <Route path="policies" element={<Policies />} />
            <Route path="privacy" element={<Privacy />} />
            <Route path="terms" element={<Terms />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
    </BrowserRouter>
  )
}
