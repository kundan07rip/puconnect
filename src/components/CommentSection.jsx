import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';

const CommentSection = ({ postId, onClose }) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [myId, setMyId] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const scrollRef = useRef(null);

  useEffect(() => {
    fetchInitialData();

    // REAL-TIME: Listen for new or deleted comments
    const channel = supabase
      .channel(`comments_realtime:${postId}`)
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'comments',
        filter: `post_id=eq.${postId}`
      }, () => {
        fetchComments(); // Refresh list on any change
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [postId]);

  const fetchInitialData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) setMyId(user.id);
    fetchComments();
  };

  const fetchComments = async () => {
    const { data, error } = await supabase
      .from('comments')
      .select(`
        id,
        content,
        created_at,
        user_id,
        profiles!user_id (
          id,
          username,
          full_name,
          avatar_url
        )
      `)
      .eq('post_id', postId)
      .order('created_at', { ascending: true });

    if (!error) {
      setComments(data || []);
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } else {
      console.error("Fetch error:", error.message);
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !myId) return;

    const textToSend = newComment;
    setNewComment('');

    const { error } = await supabase
      .from('comments')
      .insert([{ post_id: postId, user_id: myId, content: textToSend }]);

    if (!error) {
      // Notification Logic
      const { data: postData } = await supabase
        .from('posts')
        .select('user_id')
        .eq('id', postId)
        .single();

      if (postData && postData.user_id !== myId) {
        await supabase.from('notifications').insert([{
          type: 'comment',
          actor_id: myId,
          notifier_id: postData.user_id,
          post_id: postId
        }]);
      }
      fetchComments();
    }
  };

  const handleDeleteComment = async (commentId) => {
    const { error } = await supabase
      .from('comments')
      .delete()
      .eq('id', commentId)
      .eq('user_id', myId); // Safety check

    if (!error) {
      setComments(prev => prev.filter(c => c.id !== commentId));
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/80 backdrop-blur-md p-0 sm:p-4">
      <div className="absolute inset-0" onClick={onClose}></div>
      
      <div className="relative w-full max-w-lg bg-[#0f0f1a] rounded-t-[2.5rem] sm:rounded-[2.5rem] h-[85vh] flex flex-col shadow-2xl border-t border-white/10 overflow-hidden animate-in slide-in-from-bottom duration-300">
        
        {/* Header */}
        <div className="p-6 border-b border-white/5 flex justify-between items-center">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            Replies <span className="text-sm text-purple-400 font-medium">({comments.length})</span>
          </h3>
          <button onClick={onClose} className="hover:bg-white/10 p-2 rounded-full transition-colors text-gray-400 hover:text-white">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-purple-500"></div></div>
          ) : comments.length === 0 ? (
            <p className="text-center text-gray-500 py-20 italic">No replies yet...</p>
          ) : (
            comments.map((c) => (
              <div key={c.id} className="flex gap-4 group">
                <img 
                  onClick={() => navigate(`/profile/${c.profiles?.id}`)}
                  src={c.profiles?.avatar_url || "https://via.placeholder.com/40"} 
                  className="w-10 h-10 rounded-full object-cover border border-white/10 cursor-pointer" 
                />
                <div className="flex-1">
                  <div className="bg-white/5 rounded-2xl p-4 relative group">
                    <div className="flex justify-between items-center mb-1">
                      <p className="text-sm font-bold text-purple-400">@{c.profiles?.username}</p>
                      
                      {myId === c.user_id && (
                        <button 
                          onClick={() => handleDeleteComment(c.id)}
                          className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-red-400 transition-all"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-gray-200 leading-relaxed">{c.content}</p>
                  </div>
                </div>
              </div>
            ))
          )}
          <div ref={scrollRef} />
        </div>

        {/* Input */}
        <form onSubmit={handlePostComment} className="p-6 bg-[#0a0a14] border-t border-white/10">
          <div className="flex items-center gap-3">
            <input 
              type="text" 
              placeholder="Write a reply..."
              className="flex-1 bg-white/5 border border-white/10 rounded-2xl py-3 px-5 text-white outline-none focus:border-purple-500 transition-all"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
            />
            <button 
              type="submit" 
              className="bg-purple-600 hover:bg-purple-500 p-3 rounded-xl transition-all shadow-lg shadow-purple-500/20"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-white">
                <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
              </svg>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CommentSection;