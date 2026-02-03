import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';
import Card from '../components/Card';
import PostItem from '../components/PostItem';

const Home = () => {
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [newPost, setNewPost] = useState('');
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifCount, setNotifCount] = useState(0); 
  
  const [isAdmin, setIsAdmin] = useState(false);
  const [myProfile, setMyProfile] = useState(null);
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    checkUserStatus();
    fetchPosts();
    fetchUnreadCounts();

    window.addEventListener('focus', fetchUnreadCounts);

    const channel = supabase
      .channel('home-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => fetchUnreadCounts())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, () => fetchUnreadCounts())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener('focus', fetchUnreadCounts);
    };
  }, []);

  const checkUserStatus = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      setMyProfile(data);
      setIsAdmin(data?.is_admin || false);
    }
  };

  const fetchUnreadCounts = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { count: msgCount } = await supabase.from('messages').select('*', { count: 'exact', head: true }).eq('receiver_id', user.id).eq('is_read', false);
    const { count: nCount } = await supabase.from('notifications').select('*', { count: 'exact', head: true }).eq('notifier_id', user.id).eq('is_read', false);
    
    setUnreadCount(msgCount || 0);
    setNotifCount(nCount || 0);
  };

  const fetchPosts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('posts')
      .select('*, profiles(username, full_name, avatar_url, id)')
      .order('created_at', { ascending: false });
    if (!error) setPosts(data.filter(p => p.profiles !== null));
    setLoading(false);
  };

  const createPost = async () => {
    if (!newPost.trim() && !mediaFile) return;
    setUploading(true);
    const { data: { user } } = await supabase.auth.getUser();
    let imageUrl = null;
    if (mediaFile) {
      const fileName = `${Date.now()}_${mediaFile.name}`;
      const { error: uploadError } = await supabase.storage.from('media').upload(fileName, mediaFile);
      if (!uploadError) {
        const { data } = supabase.storage.from('media').getPublicUrl(fileName);
        imageUrl = data.publicUrl;
      }
    }
    const { error } = await supabase.from('posts').insert([{ content: newPost, user_id: user.id, image_url: imageUrl }]);
    if (!error) { setNewPost(''); setMediaFile(null); setMediaPreview(null); fetchPosts(); }
    setUploading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#05050a] text-white selection:bg-purple-500/30">
      
      {/* THE "AURA" BACKGROUND */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[70%] h-[70%] bg-purple-600/10 blur-[120px] rounded-full animate-pulse transition-all duration-1000" />
        <div className="absolute bottom-[10%] right-[-5%] w-[60%] h-[60%] bg-pink-600/10 blur-[100px] rounded-full animate-bounce duration-[15s]" />
      </div>

      <header className="sticky top-0 z-50 bg-[#05050a]/60 backdrop-blur-xl border-b border-white/5 p-4">
        <div className="max-w-2xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black bg-gradient-to-r from-purple-400 via-pink-500 to-red-400 bg-clip-text text-transparent italic tracking-tighter cursor-pointer" onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}>
              PuConnect
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {/* ADMIN BUTTON - Only visible to Admins */}
            {isAdmin && (
              <button 
                onClick={() => navigate('/admin')}
                className="p-2.5 bg-red-500/10 rounded-2xl border border-red-500/20 hover:bg-red-500/20 transition-all active:scale-90 group"
                title="Admin Dashboard"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 text-red-500">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.744c0 3.89 2.355 7.35 5.88 8.858.216.092.438.175.66.248a11.95 11.95 0 005.454 0 11.958 11.958 0 00.662-.248c3.525-1.509 5.88-4.97 5.88-8.858 0-1.329-.216-2.609-.615-3.804A11.95 11.95 0 0112 2.714z" />
                </svg>
              </button>
            )}

            <NavIcon icon="search" onClick={() => navigate('/search')} />
            <NavIcon icon="bell" count={notifCount} onClick={() => navigate('/notifications')} color="bg-purple-500" />
            <NavIcon icon="mail" count={unreadCount} onClick={() => navigate('/messages')} color="bg-red-500" />
            
            <button 
              onClick={handleLogout}
              className="p-2.5 bg-white/5 rounded-2xl hover:bg-red-500/10 transition-all border border-white/5 group"
              title="Logout"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-gray-500 group-hover:text-red-500 transition-colors">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
              </svg>
            </button>

            <div 
              onClick={() => navigate('/profile')} 
              className="ml-1 w-10 h-10 rounded-2xl border border-white/20 overflow-hidden cursor-pointer hover:border-purple-500 transition-all p-0.5 bg-white/5 group"
            >
              <img src={myProfile?.avatar_url || "https://via.placeholder.com/40"} className="w-full h-full rounded-xl object-cover grayscale group-hover:grayscale-0 transition-all" />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto p-4 pt-8 relative z-10">
        {/* Create Post Card */}
        <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-[2.5rem] p-6 mb-10 shadow-2xl">
          <textarea 
            placeholder="What's on your mind?" 
            value={newPost} 
            onChange={(e)=>setNewPost(e.target.value)} 
            className="w-full bg-transparent text-lg text-white placeholder-gray-600 outline-none resize-none font-medium"
            rows="3"
          />
          {mediaPreview && (
            <div className="relative mt-4 group">
              <img src={mediaPreview} className="max-h-80 w-full object-cover rounded-3xl border border-white/10 shadow-2xl" />
              <button onClick={() => { setMediaFile(null); setMediaPreview(null); }} className="absolute top-3 right-3 bg-black/80 backdrop-blur-md p-2 rounded-full hover:bg-red-500 transition-all text-white">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
          )}
          <div className="flex justify-between items-center mt-6 pt-5 border-t border-white/5">
            <label className="cursor-pointer p-3 hover:bg-white/5 rounded-2xl transition-all group border border-transparent hover:border-white/5">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-purple-400 group-hover:scale-110 transition-transform"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375 0 11-.75 0 .375.375 0 01.75 0z" /></svg>
              <input type="file" accept="image/*" onChange={(e) => {
                const file = e.target.files[0];
                if(file) { setMediaFile(file); setMediaPreview(URL.createObjectURL(file)); }
              }} className="hidden" />
            </label>
            <button 
              onClick={createPost} 
              disabled={uploading || (!newPost && !mediaFile)} 
              className="bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 px-10 py-3 rounded-2xl font-black text-[11px] uppercase tracking-[0.2em] shadow-[0_10px_20px_rgba(168,85,247,0.2)] active:scale-95 transition-all disabled:opacity-20"
            >
              {uploading ? 'Uploading...' : 'Publish'}
            </button>
          </div>
        </div>

        <div className="space-y-10 pb-20">
          {loading ? (
             <div className="flex flex-col items-center py-20 gap-4">
               <div className="w-12 h-12 border-4 border-purple-500/10 border-t-purple-500 rounded-full animate-spin" />
             </div>
          ) : posts.map((post) => (
            <PostItem key={post.id} post={post} isAdmin={isAdmin} onDelete={(id) => setPosts(prev => prev.filter(p => p.id !== id))} />
          ))}
        </div>
      </main>
    </div>
  );
};

const NavIcon = ({ icon, count, onClick, color }) => {
  const icons = {
    search: <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />,
    bell: <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />,
    mail: <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
  };

  return (
    <button onClick={onClick} className="relative p-2.5 bg-white/5 rounded-2xl hover:bg-white/10 transition-all active:scale-90 border border-white/5">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-gray-400">
        {icons[icon]}
      </svg>
      {count > 0 && (
        <span className={`absolute -top-1 -right-1 ${color} text-white text-[9px] font-black w-4 h-4 flex items-center justify-center rounded-lg ring-2 ring-[#05050a] animate-pulse`}>
          {count > 9 ? '9+' : count}
        </span>
      )}
    </button>
  );
};

export default Home;