import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';
import LikesModal from './LikesModal';
import CommentSection from './CommentSection';

const PostItem = ({ post, onDelete, isAdmin }) => {
  const navigate = useNavigate();
  
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [commentCount, setCommentCount] = useState(0);
  const [showLikers, setShowLikers] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showMenu, setShowMenu] = useState(false); 
  const [myId, setMyId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initializePost = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) setMyId(user.id);

        const [likeStatus, likesData, commentsData] = await Promise.all([
          user ? supabase.from('likes').select('id').eq('post_id', post.id).eq('user_id', user.id).single() : null,
          supabase.from('likes').select('*', { count: 'exact', head: true }).eq('post_id', post.id),
          supabase.from('comments').select('*', { count: 'exact', head: true }).eq('post_id', post.id)
        ]);

        setIsLiked(!!likeStatus?.data);
        setLikeCount(likesData.count || 0);
        setCommentCount(commentsData.count || 0);
      } catch (error) {
        console.error("Error initializing post:", error);
      } finally {
        setLoading(false);
      }
    };

    initializePost();
  }, [post.id]);

  const handleLike = async (e) => {
    e.stopPropagation();
    if (!myId) return;

    const previousIsLiked = isLiked;
    const previousCount = likeCount;

    setIsLiked(!previousIsLiked);
    setLikeCount(prev => previousIsLiked ? prev - 1 : prev + 1);

    if (previousIsLiked) {
      const { error } = await supabase.from('likes').delete().eq('post_id', post.id).eq('user_id', myId);
      if (error) { setIsLiked(previousIsLiked); setLikeCount(previousCount); }
    } else {
      const { error } = await supabase.from('likes').insert([{ post_id: post.id, user_id: myId }]);
      if (error) { 
        setIsLiked(previousIsLiked); setLikeCount(previousCount); 
      } else if (post.user_id !== myId) {
        await supabase.from('notifications').insert([{
          type: 'like',
          actor_id: myId,
          notifier_id: post.user_id,
          post_id: post.id
        }]);
      }
    }
  };

  const handleBanUser = async () => {
    if (!window.confirm(`Are you sure you want to ban ${post.profiles?.username}?`)) return;
    
    const { error } = await supabase
      .from('profiles')
      .update({ is_banned: true })
      .eq('id', post.user_id);

    if (!error) {
      alert("User has been banned.");
      onDelete(post.id); 
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  return (
    <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-[2.5rem] p-7 mb-8 shadow-2xl relative transition-all hover:border-white/20">
      
      {/* HEADER SECTION */}
      <div className="flex justify-between items-center mb-6">
        <div 
          className="flex items-center gap-4 cursor-pointer group"
          onClick={() => navigate(`/profile/${post.profiles?.id}`)}
        >
          <div className="relative p-0.5 rounded-2xl bg-gradient-to-tr from-purple-500 to-pink-500 transition-transform group-hover:scale-105">
            <img 
              src={post.profiles?.avatar_url || "https://via.placeholder.com/100"} 
              className="w-12 h-12 rounded-2xl object-cover bg-black"
              alt="User"
            />
          </div>
          <div>
            <h4 className="font-black text-white text-base leading-tight tracking-tight group-hover:text-purple-400 transition-colors">
              {post.profiles?.full_name || "Community Member"}
            </h4>
            <div className="flex items-center gap-2 text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-1">
              <span>@{post.profiles?.username}</span>
              <span className="w-1 h-1 bg-gray-700 rounded-full"></span>
              <span>{formatTime(post.created_at)}</span>
            </div>
          </div>
        </div>

        {/* THREE DOTS MENU */}
        {(myId === post.user_id || isAdmin) && (
          <div className="relative">
            <button 
              onClick={() => setShowMenu(!showMenu)}
              className="p-2.5 text-gray-500 hover:text-white hover:bg-white/5 rounded-2xl transition-all"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.75a.75.75 0 110-1.5.75.75 0 010 1.5zM12 12.75a.75.75 0 110-1.5.75.75 0 010 1.5zM12 18.75a.75.75 0 110-1.5.75.75 0 010 1.5z" />
              </svg>
            </button>

            {showMenu && (
              <div className="absolute right-0 mt-3 w-52 bg-[#0a0a14] border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden backdrop-blur-3xl animate-in fade-in zoom-in duration-200">
                <button 
                  onClick={() => { onDelete(post.id); setShowMenu(false); }}
                  className="w-full text-left px-5 py-4 text-xs font-bold uppercase tracking-widest text-red-400 hover:bg-red-400/10 transition-colors"
                >
                  Delete Post
                </button>
                {isAdmin && myId !== post.user_id && (
                  <button 
                    onClick={handleBanUser}
                    className="w-full text-left px-5 py-4 text-xs font-black uppercase tracking-widest text-red-600 hover:bg-red-600/10 border-t border-white/5 transition-colors"
                  >
                    Ban User
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* CONTENT SECTION */}
      <div className="text-gray-200 text-lg leading-relaxed px-1 mb-6 font-medium tracking-tight">
        {post.content}
      </div>

      {/* PHOTO SECTION */}
      {post.image_url && (
        <div className="relative w-full rounded-3xl overflow-hidden border border-white/10 mb-8 bg-black/40 shadow-2xl">
          <img 
            src={post.image_url} 
            alt="Posted visual" 
            className="w-full h-auto max-h-[600px] object-cover transition-transform duration-700 hover:scale-[1.02]"
          />
        </div>
      )}

      {/* FOOTER ACTIONS */}
      <div className="flex items-center gap-8 pt-6 border-t border-white/5">
        
        {/* LIKE INTERACTION */}
        <div className="flex items-center gap-3">
          <button 
            onClick={handleLike}
            className={`p-3 rounded-2xl transition-all transform active:scale-150 border border-transparent ${
              isLiked 
                ? 'text-pink-500 bg-pink-500/10 border-pink-500/20 shadow-[0_0_15px_rgba(236,72,153,0.1)]' 
                : 'text-gray-500 hover:text-white hover:bg-white/5 hover:border-white/5'
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill={isLiked ? "currentColor" : "none"} viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
            </svg>
          </button>
          <span 
            onClick={(e) => { e.stopPropagation(); setShowLikers(true); }}
            className="text-xs font-black text-gray-500 hover:text-white cursor-pointer tracking-widest transition-colors"
          >
            {likeCount}
          </span>
        </div>

        {/* REPLY INTERACTION */}
        <div 
          onClick={() => setShowComments(true)}
          className="flex items-center gap-3 text-gray-500 hover:text-purple-400 cursor-pointer transition-all group"
        >
          <div className="p-3 bg-white/0 group-hover:bg-purple-500/10 border border-transparent group-hover:border-purple-500/20 rounded-2xl transition-all">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 01-.923 1.785 0.542 0.542 0 00.126.8c.23.172.563.115.723-.13a11.69 11.69 0 001.521-3.131c.12-.394.516-.62.915-.62h.279z" />
            </svg>
          </div>
          <span className="text-xs font-black tracking-widest">{commentCount}</span>
        </div>
      </div>

      {/* --- MODALS --- */}
      {showLikers && <LikesModal postId={post.id} onClose={() => setShowLikers(false)} />}
      {showComments && <CommentSection postId={post.id} onClose={() => setShowComments(false)} />}
    </div>
  );
};

export default PostItem;