import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate, useParams } from 'react-router-dom';

const Profile = () => {
  const { userId } = useParams(); 
  const navigate = useNavigate();
  
  const [status, setStatus] = useState("loading");
  const [profile, setProfile] = useState(null);
  const [myPosts, setMyPosts] = useState([]);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({ full_name: '', bio: '' });

  useEffect(() => {
    fetchProfileData();
  }, [userId]);

  const fetchProfileData = async () => {
    try {
      setStatus("loading");
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate('/login'); return; }

      const targetId = userId || user.id;
      const isMe = user.id === targetId;
      setIsOwnProfile(isMe);

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', targetId)
        .maybeSingle();

      if (error) {
        setStatus("error");
      } else if (!data) {
        setStatus("not_found");
      } else {
        setProfile(data);
        setFormData({ full_name: data.full_name || '', bio: data.bio || '' });
        
        const { data: posts } = await supabase
          .from('posts')
          .select('*')
          .eq('user_id', targetId)
          .order('created_at', { ascending: false });
        
        setMyPosts(posts || []);
        setStatus("success");
      }
    } catch (err) {
      console.error(err);
      setStatus("error");
    }
  };

  const handleAvatarUpload = async (event) => {
    try {
      setUploading(true);
      const file = event.target.files[0];
      if (!file) return;

      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${profile.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', profile.id);

      if (updateError) throw updateError;

      setProfile({ ...profile, avatar_url: publicUrl });
      alert("Avatar updated!");

    } catch (error) {
      alert("Error uploading avatar: " + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleUpdate = async () => {
    const { error } = await supabase
      .from('profiles')
      .update(formData)
      .eq('id', profile.id);
      
    if (!error) {
      setEditing(false);
      fetchProfileData();
    }
  };

  if (status === "loading") return (
    <div className="min-h-screen bg-[#05050a] flex items-center justify-center">
      <div className="w-10 h-10 border-2 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
    </div>
  );
  
  if (status === "error") return <div className="text-red-500 text-center mt-20 font-black uppercase tracking-widest">Error Loading Profile</div>;
  if (status === "not_found") return <div className="text-white text-center mt-20 font-black uppercase tracking-widest">User Not Found</div>;

  return (
    <div className="min-h-screen bg-[#05050a] text-white overflow-x-hidden selection:bg-purple-500/30">
      
      {/* THE "AURA" BACKGROUND */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] right-[-10%] w-[70%] h-[70%] bg-purple-600/10 blur-[120px] rounded-full animate-pulse transition-all duration-1000" />
        <div className="absolute bottom-[10%] left-[-10%] w-[60%] h-[60%] bg-blue-600/10 blur-[100px] rounded-full animate-bounce duration-[15s]" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto p-4 pb-24">
        
        {/* HEADER NAVIGATION */}
        <header className="flex items-center gap-4 mb-8 pt-6">
          <button 
            onClick={() => navigate('/')} 
            className="p-3 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 hover:border-purple-500/50 transition-all active:scale-90 shadow-xl"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 text-gray-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
          </button>
          <h1 className="text-xs font-black uppercase tracking-[0.3em] text-gray-500">User Profile</h1>
        </header>

        {/* PROFILE CARD */}
        <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/10 rounded-[3rem] p-8 mb-10 shadow-2xl relative overflow-hidden">
          <div className="flex flex-col items-center text-center">
            
            {/* AVATAR SECTION */}
            <div className="relative group mb-6">
              <div className="w-32 h-32 rounded-[2.5rem] bg-gradient-to-tr from-purple-500 via-pink-500 to-blue-500 p-1 shadow-[0_0_30px_rgba(168,85,247,0.2)]">
                <img 
                  src={profile?.avatar_url || "https://via.placeholder.com/150"} 
                  className="w-full h-full rounded-[2.2rem] object-cover bg-[#0a0a14]"
                  alt="Profile"
                />
              </div>
              
              {isOwnProfile && (
                <>
                  <label 
                    htmlFor="avatar-upload" 
                    className="absolute inset-1 flex flex-col items-center justify-center bg-black/60 rounded-[2.2rem] opacity-0 group-hover:opacity-100 cursor-pointer transition-all duration-300 backdrop-blur-sm"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 mb-1">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
                    </svg>
                    <span className="text-[10px] font-black uppercase tracking-tighter">{uploading ? 'Wait...' : 'Edit'}</span>
                  </label>
                  <input type="file" id="avatar-upload" accept="image/*" onChange={handleAvatarUpload} className="hidden" disabled={uploading} />
                </>
              )}
            </div>

            {editing ? (
              <div className="flex flex-col gap-4 w-full max-w-sm animate-in fade-in slide-in-from-top-4">
                <input 
                  value={formData.full_name} 
                  onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                  className="w-full px-5 py-3 rounded-2xl bg-white/5 border border-white/10 text-white focus:border-purple-500 outline-none transition-all font-bold" 
                  placeholder="Full Name"
                />
                <textarea 
                  value={formData.bio} 
                  onChange={(e) => setFormData({...formData, bio: e.target.value})}
                  className="w-full px-5 py-3 rounded-2xl bg-white/5 border border-white/10 text-white focus:border-purple-500 outline-none transition-all resize-none h-24" 
                  placeholder="Tell your story..."
                />
                <div className="flex gap-2">
                  <button onClick={handleUpdate} className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 py-3 rounded-2xl font-black uppercase text-xs tracking-widest shadow-lg shadow-purple-500/20 active:scale-95 transition-all">
                    Save Changes
                  </button>
                  <button onClick={() => setEditing(false)} className="px-6 bg-white/5 rounded-2xl font-bold text-xs uppercase text-gray-400 hover:text-white transition-all">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="animate-in fade-in zoom-in-95 duration-500">
                <h1 className="text-3xl font-black italic tracking-tighter text-white mb-1 uppercase">
                  {profile.full_name}
                </h1>
                <p className="text-sm font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent mb-4 tracking-tight uppercase">
                  @{profile.username}
                </p>
                <p className="text-gray-400 text-sm font-medium leading-relaxed max-w-md mx-auto mb-8">
                  {profile.bio || "This user prefers to keep their story a mystery."}
                </p>
                
                {isOwnProfile ? (
                  <button 
                    onClick={() => setEditing(true)} 
                    className="px-10 py-3 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 hover:border-purple-500/50 transition-all font-black text-[10px] uppercase tracking-[0.2em]"
                  >
                    Manage Profile
                  </button>
                ) : (
                  <button 
                    onClick={() => navigate(`/chat/${profile.id}`)}
                    className="px-12 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-blue-600 font-black text-[11px] uppercase tracking-[0.2em] shadow-xl shadow-purple-500/20 hover:scale-105 active:scale-95 transition-all"
                  >
                    Direct Message
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* POSTS GRID SECTION */}
        <div className="mb-6 flex items-center justify-between px-2">
          <h2 className="text-xs font-black uppercase tracking-[0.3em] text-gray-500">Gallery</h2>
          <div className="h-[1px] flex-1 bg-white/5 ml-4" />
        </div>

        <div className="grid grid-cols-3 gap-3">
          {myPosts.length === 0 ? (
            <div className="col-span-3 py-20 text-center bg-white/[0.02] rounded-[3rem] border border-dashed border-white/10">
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-600">No content available</p>
            </div>
          ) : (
            myPosts.map((post) => (
              <div 
                key={post.id} 
                className="group aspect-square bg-white/[0.03] rounded-[1.5rem] border border-white/5 overflow-hidden relative cursor-pointer active:scale-95 transition-all duration-300"
              >
                {post.image_url ? (
                   <img src={post.image_url} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt="" />
                ) : (
                   <div className="p-4 text-[10px] font-bold text-gray-500 flex items-center justify-center h-full text-center leading-tight uppercase tracking-tighter">
                     {post.content}
                   </div>
                )}
                <div className="absolute inset-0 bg-purple-600/20 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;