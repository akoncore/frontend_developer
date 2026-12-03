import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout, { Protected } from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import About from './pages/About.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Offline from './pages/Offline.jsx';
import NotFound from './pages/NotFound.jsx';

const Restaurants = lazy(() => import('./pages/Restaurants.jsx'));
const RestaurantDetails = lazy(() => import('./pages/RestaurantDetails.jsx'));
const Compare = lazy(() => import('./pages/Compare.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const Project = lazy(() => import('./pages/project/ProjectLayout.jsx'));
const Overview = lazy(() => import('./pages/project/Overview.jsx'));
const Guests = lazy(() => import('./pages/project/Guests.jsx'));
const Budget = lazy(() => import('./pages/project/Budget.jsx'));
const Tasks = lazy(() => import('./pages/project/Tasks.jsx'));
const Family = lazy(() => import('./pages/project/Family.jsx'));
const Booking = lazy(() => import('./pages/Booking.jsx'));
const Staff = lazy(() => import('./pages/Staff.jsx'));
const Invite = lazy(() => import('./pages/Invite.jsx'));

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="login" element={<Login />} />
        <Route path="signup" element={<Signup />} />
        <Route path="offline" element={<Offline />} />
        <Route path="restaurants" element={<Restaurants />} />
        <Route path="restaurants/:id" element={<RestaurantDetails />} />
        <Route path="compare" element={<Compare />} />
        <Route element={<Protected />}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="profile" element={<Profile />} />
          <Route path="projects/:pid" element={<Project />}>
            <Route index element={<Overview />} />
            <Route path="guests" element={<Guests />} />
            <Route path="budget" element={<Budget />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="family" element={<Family />} />
          </Route>
          <Route path="bookings/:bid" element={<Booking />} />
          <Route path="staff" element={<Staff />} />
          <Route path="invite/:token" element={<Invite />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
