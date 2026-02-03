import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';

const LikesModal = ({ postId, onClose }) => {
  const [likers, setLikers] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchLikers();
  }, [postId]);

  const fetchLikers = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('likes')
      .select(`
        user:user_id (id, username, full_name, avatar_url)
      `)
      .eq('post_id', postId);

    if (!error) setLikers(data.map(item => item.user));
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm">
      {/* Background click to close */}
      <div className="absolute inset-0" onClick={onClose}></div>

      <div className="relative w-full max-w-sm bg-[#1a1a2e] border border-white/10 rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl animate-in slide-in-from-bottom duration-300">
        <div className="p-4 border-b border-white/5 flex justify-between items-center">
          <h3 className="text-lg font-bold text-white">Liked by</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-1">✕</button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 custom-scrollbar">
          {loading ? (
            <div className="p-10 text-center text-gray-500">Loading...</div>
          ) : likers.length === 0 ? (
            <div className="p-10 text-center text-gray-500">No likes yet.</div>
          ) : (
            likers.map(user => (
              <div 
                key={user.id}
                onClick={() => {
                  navigate(`/profile/${user.id}`);
                  onClose();
                }}
                className="flex items-center gap-3 p-3 hover:bg-white/5 rounded-2xl cursor-pointer transition"
              >
                <div className="w-10 h-10 rounded-full overflow-hidden border border-white/10">
                  <img src={user.avatar_url || "https://via.placeholder.com/50"} className="w-full h-full object-cover" alt="" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white leading-tight">{user.full_name}</p>
                  <p className="text-xs text-gray-500">@{user.username}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default LikesModal;