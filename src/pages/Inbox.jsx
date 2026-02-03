import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';

const Inbox = () => {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInbox();
  }, []);

  const fetchInbox = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate('/login'); return; }

      const { data: msgs, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:sender_id(id, username, full_name, avatar_url),
          receiver:receiver_id(id, username, full_name, avatar_url)
        `)
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const uniqueConversations = new Map();

      msgs.forEach(msg => {
        if (!msg.sender || !msg.receiver) return;

        const isMeSender = msg.sender_id === user.id;
        const partner = isMeSender ? msg.receiver : msg.sender;

        if (!uniqueConversations.has(partner.id)) {
          uniqueConversations.set(partner.id, {
            partnerId: partner.id,
            partnerName: partner.full_name || partner.username || "Unknown",
            partnerAvatar: partner.partnerAvatar || partner.avatar_url,
            lastMessage: msg.content,
            time: formatChatTime(msg.created_at),
            isUnread: msg.receiver_id === user.id && !msg.is_read
          });
        }
      });

      setConversations(Array.from(uniqueConversations.values()));

    } catch (error) {
      console.error("Inbox Error:", error);
    } finally {
      setLoading(false);
    }
  };

  // Sexy Time Formatter
  const formatChatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="min-h-screen bg-[#05050a] text-white overflow-x-hidden">
      
      {/* THE "AURA" BACKGROUND */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[70%] h-[70%] bg-purple-600/10 blur-[120px] rounded-full animate-pulse transition-all duration-1000" />
        <div className="absolute bottom-[10%] right-[-5%] w-[60%] h-[60%] bg-blue-600/10 blur-[100px] rounded-full animate-bounce duration-[15s]" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto p-4 pb-24">
        
        {/* HEADER SECTION */}
        <header className="flex items-center justify-between mb-10 pt-6">
          <div className="flex items-center gap-5">
            <button 
              onClick={() => navigate('/')} 
              className="p-3 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 hover:border-purple-500/50 transition-all active:scale-90"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 text-gray-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
            </button>
            <div>
              <h1 className="text-3xl font-black italic tracking-tighter uppercase leading-none bg-gradient-to-r from-white via-white to-purple-400 bg-clip-text text-transparent">
                Inbox
              </h1>
              <p className="text-[10px] text-gray-500 font-bold tracking-[0.2em] mt-1">DIRECT MESSAGES</p>
            </div>
          </div>
        </header>

        {/* CONVERSATION LIST */}
        <div className="bg-white/[0.03] backdrop-blur-3xl border border-white/5 rounded-[2.5rem] p-3 shadow-2xl min-h-[60vh]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-40 gap-4 opacity-50">
              <div className="w-10 h-10 border-2 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Syncing Chats</p>
            </div>
          ) : conversations.length === 0 ? (
            <div className="text-center py-40 bg-white/[0.02] m-3 rounded-[2rem] border border-dashed border-white/10">
              <p className="text-gray-500 font-bold text-sm tracking-wide uppercase">Your inbox is empty</p>
              <p className="text-[10px] text-gray-600 mt-2">Start a conversation from a profile!</p>
            </div>
          ) : (
            <div className="space-y-1">
              {conversations.map(chat => (
                <div 
                  key={chat.partnerId} 
                  onClick={() => navigate(`/chat/${chat.partnerId}`)}
                  className={`group relative flex items-center gap-4 p-5 rounded-[2rem] cursor-pointer transition-all duration-300 transform active:scale-[0.98] ${
                    chat.isUnread 
                      ? 'bg-purple-600/10 border border-purple-500/30 shadow-[0_10px_30px_rgba(168,85,247,0.1)]' 
                      : 'hover:bg-white/[0.06] border border-transparent hover:border-white/5'
                  }`}
                >
                  {/* Partner Avatar with Squircle Mask */}
                  <div className="relative flex-shrink-0">
                    <div className={`p-0.5 rounded-2xl bg-gradient-to-tr ${chat.isUnread ? 'from-purple-500 to-pink-500' : 'from-white/10 to-transparent'} transition-all`}>
                      <img 
                        src={chat.partnerAvatar || "https://via.placeholder.com/100"} 
                        className="w-14 h-14 rounded-[14px] object-cover bg-black"
                        alt="Avatar"
                      />
                    </div>
                    {chat.isUnread && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 bg-purple-500 rounded-full border-4 border-[#0a0a14] animate-pulse shadow-lg" />
                    )}
                  </div>
                  
                  {/* Chat Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-1.5">
                      <h3 className={`font-black uppercase tracking-tight text-sm truncate transition-colors ${chat.isUnread ? 'text-white' : 'text-gray-400 group-hover:text-white'}`}>
                        {chat.partnerName}
                      </h3>
                      <span className="text-[9px] font-black text-gray-600 uppercase tracking-tighter">{chat.time}</span>
                    </div>
                    <p className={`text-xs truncate transition-all ${chat.isUnread ? 'text-purple-200 font-bold italic' : 'text-gray-600 font-medium'}`}>
                      {chat.isUnread ? 'NEW MESSAGE: ' : ''}{chat.lastMessage}
                    </p>
                  </div>

                  {/* Right Arrow Hover Effect */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity pr-2">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-4 h-4 text-purple-500">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                    </svg>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Inbox;