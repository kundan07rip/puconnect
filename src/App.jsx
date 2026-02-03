import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import Profile from './pages/Profile';
import Chat from './pages/Chat';
import Inbox from './pages/Inbox';
import Terms from './pages/Terms';
import Admin from './pages/Admin';
import Search from './pages/Search';
import Notifications from './pages/Notifications';


function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/search" element={<Search />} />
        <Route path="/profile/:userId" element={<Profile />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/messages" element={<Inbox />} />
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        {/* Route for YOUR profile */}
        <Route path="/profile" element={<Profile />} />
        
        {/* Route for OTHERS' profiles (This is the one you might be missing!) */}
        <Route path="/profile/:userId" element={<Profile />} />
        
        <Route path="/chat/:partnerId" element={<Chat />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;