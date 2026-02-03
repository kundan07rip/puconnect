import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';
import emailjs from '@emailjs/browser';

const Admin = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null); 

  useEffect(() => {
    checkAdminAccess();
  }, []);

  const checkAdminAccess = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { navigate('/login'); return; }

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .single();

    if (error || !profile?.is_admin) {
      alert("Access Denied: High-Level Clearance Required.");
      navigate('/'); 
      return;
    }
    fetchData();
  };

  const fetchData = async () => {
    setErrorMsg(null);
    const { data: usersData, error: userError } = await supabase.from('profiles').select('*');
    if (userError) setErrorMsg(`User Error: ${userError.message}`);
    else {
      const sortedUsers = usersData?.sort((a, b) => {
        if (a.is_banned === b.is_banned) return new Date(b.created_at) - new Date(a.created_at);
        return a.is_banned ? -1 : 1; 
      }) || [];
      setUsers(sortedUsers);
    }

    const { data: postsData } = await supabase
      .from('posts')
      .select('*, profiles(username)')
      .order('created_at', { ascending: false });
    setPosts(postsData || []);
    setLoading(false);
  };

  const handleBanUser = async (targetUser) => {
    if (!window.confirm(`Initiate Ban Sequence for ${targetUser.full_name}?`)) return;
    const { error } = await supabase.from('profiles').update({ is_banned: true }).eq('id', targetUser.id);
    if (!error) {
      sendBanEmail(targetUser);
      fetchData();
    }
  };

  const handleUnbanUser = async (targetUser) => {
    if (!window.confirm(`Restore access for ${targetUser.full_name}?`)) return;
    const { error } = await supabase.from('profiles').update({ is_banned: false }).eq('id', targetUser.id);
    if (!error) fetchData();
  };

  const sendBanEmail = (targetUser) => {
    const SERVICE_ID = "service_lcbulg9"; 
    const TEMPLATE_ID = "template_9yw2rmq"; 
    const PUBLIC_KEY = "lc404OASGsxnDrUxd"; 
    const templateParams = {
      to_name: targetUser.full_name,
      to_email: targetUser.username,
      reason: "Violation of Community Guidelines"
    };
    emailjs.send(SERVICE_ID, TEMPLATE_ID, templateParams, PUBLIC_KEY)
      .then(() => console.log('Log: Ban Email Sent'), (err) => console.log('Log: Email Error', err));
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm("Purge this content from servers?")) return;
    const { error } = await supabase.from('posts').delete().eq('id', postId);
    if (!error) fetchData();
  };

  if (loading) return (
    <div className="min-h-screen bg-[#05050a] flex flex-col items-center justify-center gap-4">
      <div className="w-12 h-12 border-4 border-red-500/10 border-t-red-500 rounded-full animate-spin" />
      <p className="text-[10px] font-black uppercase tracking-[0.5em] text-red-500 animate-pulse">Authenticating Admin</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#05050a] text-white selection:bg-red-500/30 overflow-x-hidden">
      
      {/* THE "AURA" BACKGROUND (CRIMSON ADMIN THEME) */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] right-[-10%] w-[70%] h-[70%] bg-red-600/10 blur-[120px] rounded-full animate-pulse transition-all duration-1000" />
        <div className="absolute bottom-[10%] left-[-10%] w-[60%] h-[60%] bg-purple-600/10 blur-[100px] rounded-full animate-bounce duration-[15s]" />
      </div>

      <div className="relative z-10 p-6 max-w-6xl mx-auto pb-24">
        
        {/* HEADER */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12 pt-6">
          <div>
            <h1 className="text-4xl font-black italic tracking-tighter uppercase leading-none bg-gradient-to-r from-red-500 via-white to-white bg-clip-text text-transparent">
              Command Center
            </h1>
            <p className="text-[10px] text-red-500 font-bold tracking-[0.4em] mt-2 uppercase opacity-80">System Oversight Mode</p>
          </div>
          <button 
            onClick={() => navigate('/')} 
            className="px-8 py-3 bg-white/5 border border-white/10 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-white/10 hover:border-white/20 transition-all active:scale-95"
          >
            Exit Terminal
          </button>
        </header>

        {/* METRICS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <StatCard label="Total Network" value={users.length} color="text-white" border="border-white/10" />
          <StatCard label="Quarantined" value={users.filter(u => u.is_banned).length} color="text-red-500" border="border-red-500/30" glow="shadow-[0_0_30px_rgba(239,68,68,0.1)]" />
          <StatCard label="Live Feed" value={posts.length} color="text-purple-400" border="border-purple-500/20" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          
          {/* USER MANAGEMENT SECTION */}
          <section>
            <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-500 mb-6 flex items-center gap-4">
              User Database <div className="h-[1px] flex-1 bg-white/5" />
            </h2>
            <div className="space-y-4">
              {users.map(u => (
                <div 
                  key={u.id} 
                  className={`group flex items-center justify-between p-5 rounded-[2rem] border transition-all duration-300 ${
                    u.is_banned ? 'bg-red-500/5 border-red-500/20' : 'bg-white/[0.03] border-white/5 hover:border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl p-0.5 bg-gradient-to-tr ${u.is_banned ? 'from-red-600 to-transparent' : 'from-white/10 to-transparent'}`}>
                      <img src={u.avatar_url || "https://via.placeholder.com/50"} className="w-full h-full object-cover rounded-[14px] bg-black" />
                    </div>
                    <div>
                      <h4 className={`font-black uppercase text-xs tracking-tight ${u.is_banned ? 'text-red-400' : 'text-white'}`}>{u.full_name || "Anonymous"}</h4>
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">@{u.username}</p>
                    </div>
                  </div>
                  
                  {!u.is_admin ? (
                    u.is_banned ? (
                      <button onClick={() => handleUnbanUser(u)} className="px-5 py-2 rounded-xl bg-green-500/10 text-green-500 text-[10px] font-black uppercase tracking-widest border border-green-500/20 hover:bg-green-500 hover:text-white transition-all">
                        Restore
                      </button>
                    ) : (
                      <button onClick={() => handleBanUser(u)} className="px-5 py-2 rounded-xl bg-white/5 text-red-500/50 text-[10px] font-black uppercase tracking-widest border border-white/5 hover:bg-red-600 hover:text-white hover:border-red-600 transition-all">
                        Ban
                      </button>
                    )
                  ) : (
                    <span className="text-[9px] font-black uppercase tracking-widest text-purple-500 pr-4">Admin Access</span>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* POST MANAGEMENT SECTION */}
          <section>
            <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-500 mb-6 flex items-center gap-4">
              Content Feed <div className="h-[1px] flex-1 bg-white/5" />
            </h2>
            <div className="space-y-4">
              {posts.map(post => (
                <div key={post.id} className="bg-white/[0.03] border border-white/5 p-5 rounded-[2rem] hover:bg-white/[0.05] transition-all group">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black text-purple-400 uppercase tracking-widest">@{post.profiles?.username || "unknown"}</span>
                      <span className="w-1 h-1 bg-gray-700 rounded-full" />
                      <span className="text-[9px] font-bold text-gray-600 uppercase">{new Date(post.created_at).toLocaleDateString()}</span>
                    </div>
                    <button 
                      onClick={() => handleDeletePost(post.id)}
                      className="text-[9px] font-black uppercase tracking-[0.2em] text-gray-600 hover:text-red-500 transition-colors"
                    >
                      Purge
                    </button>
                  </div>
                  <p className="text-sm text-gray-300 leading-relaxed truncate group-hover:text-white transition-colors">{post.content}</p>
                </div>
              ))}
            </div>
          </section>

        </div>
      </div>
    </div>
  );
};

// HELPER COMPONENTS
const StatCard = ({ label, value, color, border, glow }) => (
  <div className={`bg-white/[0.03] backdrop-blur-3xl border ${border} rounded-[2.5rem] p-8 text-center ${glow} transition-all`}>
    <h2 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.3em] mb-2">{label}</h2>
    <p className={`text-5xl font-black italic tracking-tighter ${color}`}>{value}</p>
  </div>
);

export default Admin;