import React, { useEffect, useState, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [myId, setMyId] = useState(null);
  const navigate = useNavigate();

  // --- FORCE UPDATE LOGIC ---
  // This is the core function that clears the badge on the Home Screen
  const markNotificationsAsRead = useCallback(async (userId) => {
    if (!userId) return;
    
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('notifier_id', userId)
        .eq('is_read', false);

      if (error) throw error;
      console.log("Badge cleared: All notifications marked as read.");
    } catch (err) {
      console.error("Force Update Error:", err.message);
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setMyId(user.id);

      // Fetch with full relational joins
      const { data, error } = await supabase
        .from('notifications')
        .select(`
          id,
          type,
          created_at,
          is_read,
          actor_id,
          post_id,
          actor:actor_id (
            id, 
            username, 
            full_name, 
            avatar_url
          ),
          post:post_id (
            id, 
            content, 
            image_url
          )
        `)
        .eq('notifier_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Filter out 'ghost' notifications where actor profile might be missing
      const validData = (data || []).filter(n => n.actor !== null);
      setNotifications(validData);

      // Trigger the Force Update if unread items exist
      if (validData.some(n => !n.is_read)) {
        await markNotificationsAsRead(user.id);
      }
    } catch (err) {
      console.error("Fetch Error:", err.message);
    } finally {
      setLoading(false);
    }
  }, [markNotificationsAsRead]);

  useEffect(() => {
    fetchNotifications();

    // REAL-TIME: Robust Channel Management
    const channel = supabase
      .channel(`user_notifs_${Math.random()}`) // Unique channel ID
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'notifications' 
      }, (payload) => {
        // When a new notification arrives, refresh the list
        fetchNotifications();
      })
      .subscribe();

    return () => {
      // Proper Cleanup to prevent memory leaks
      supabase.removeChannel(channel);
    };
  }, [fetchNotifications]);

  const clearAll = async () => {
    if (!window.confirm("Permanently delete all activity history?")) return;
    setLoading(true);
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('notifier_id', myId);
    
    if (!error) setNotifications([]);
    setLoading(false);
  };

  // Helper for better time display
  const getTimeAgo = (dateString) => {
    const now = new Date();
    const then = new Date(dateString);
    const diff = Math.floor((now - then) / 1000); // seconds

    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return then.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="min-h-screen bg-[#0f0f1a] text-white p-4 max-w-2xl mx-auto pb-24">
      {/* HEADER SECTION */}
      <div className="flex items-center justify-between mb-8 pt-4">
        <div className="flex items-center gap-5">
          <button 
            onClick={() => navigate(-1)} 
            className="p-2.5 bg-white/5 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-all shadow-lg"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
          </button>
          <div>
            <h1 className="text-2xl font-black italic tracking-tighter uppercase leading-none">Activity</h1>
            <p className="text-[10px] text-gray-500 font-bold tracking-widest mt-1">PU CONNECT UPDATES</p>
          </div>
        </div>
        
        {notifications.length > 0 && (
          <button 
            onClick={clearAll}
            className="text-[10px] font-bold text-gray-500 hover:text-red-400 tracking-widest uppercase transition-colors p-2"
          >
            Clear All
          </button>
        )}
      </div>

      {/* NOTIFICATION LIST */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-purple-500 border-r-2 border-purple-500/30"></div>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Syncing...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-24 bg-white/[0.02] rounded-[3rem] border border-dashed border-white/10">
            <div className="bg-white/5 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-gray-600">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
              </svg>
            </div>
            <p className="text-gray-500 font-bold text-sm tracking-wide uppercase">No New Activity</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div 
              key={n.id}
              onClick={() => navigate('/')}
              className={`flex items-center gap-4 p-5 rounded-[2rem] border transition-all duration-300 transform active:scale-[0.98] cursor-pointer ${
                !n.is_read 
                  ? 'bg-purple-600/10 border-purple-500/30 shadow-[0_0_20px_rgba(168,85,247,0.05)]' 
                  : 'bg-white/[0.03] border-white/5 hover:bg-white/[0.06]'
              }`}
            >
              {/* Avatar & Dynamic Icon */}
              <div className="relative flex-shrink-0">
                <img 
                  src={n.actor?.avatar_url || "https://via.placeholder.com/60"} 
                  className="w-14 h-14 rounded-full object-cover border-2 border-white/10 shadow-inner" 
                  alt="Actor" 
                />
                <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center text-xs shadow-xl ring-2 ring-[#0f0f1a] ${
                  n.type === 'like' ? 'bg-pink-600' : 'bg-blue-600'
                }`}>
                  {n.type === 'like' ? '❤️' : '💬'}
                </div>
              </div>

              {/* Information Text */}
              <div className="flex-1 min-w-0">
                <p className="text-[15px] leading-tight text-gray-200">
                  <span className="font-black text-white uppercase text-xs tracking-wide mr-1.5 underline decoration-purple-500/50 decoration-2 underline-offset-4">
                    {n.actor?.full_name || n.actor?.username}
                  </span>
                  {n.type === 'like' ? 'liked your recent post.' : 'replied to your thread.'}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-[10px] font-black text-purple-400 uppercase tracking-tighter">
                    {getTimeAgo(n.created_at)}
                  </span>
                  {!n.is_read && <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-pulse" />}
                </div>
              </div>

              {/* Post Thumbnail (If available) */}
              {n.post?.image_url && (
                <div className="w-12 h-12 rounded-2xl overflow-hidden border border-white/10 flex-shrink-0 bg-black/40">
                   <img src={n.post.image_url} className="w-full h-full object-cover opacity-60 grayscale-[40%]" alt="post preview" />
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Notifications;