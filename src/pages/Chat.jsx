import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { useParams, useNavigate } from 'react-router-dom';

const Chat = () => {
  const { partnerId } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [partner, setPartner] = useState(null);
  const [myId, setMyId] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchPartnerAndMessages();

    const channel = supabase
      .channel(`chat:${partnerId}`)
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'messages',
        filter: `sender_id=eq.${partnerId}` 
      }, (payload) => {
        setMessages(prev => [...prev, payload.new]);
        scrollToBottom();
        markAsRead(payload.new.id);
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [partnerId]);

  const fetchPartnerAndMessages = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { navigate('/login'); return; }
    setMyId(user.id);

    const { data: partnerData } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', partnerId)
      .single();
    setPartner(partnerData);

    const { data: msgs, error } = await supabase
      .from('messages')
      .select('*')
      .or(`and(sender_id.eq.${user.id},receiver_id.eq.${partnerId}),and(sender_id.eq.${partnerId},receiver_id.eq.${user.id})`)
      .order('created_at', { ascending: true });

    if (!error) {
      setMessages(msgs);
      scrollToBottom();
      
      const unreadIds = msgs
        .filter(m => m.receiver_id === user.id && !m.is_read)
        .map(m => m.id);
      
      if (unreadIds.length > 0) {
        await supabase.from('messages').update({ is_read: true }).in('id', unreadIds);
      }
    }
  };

  const markAsRead = async (msgId) => {
    await supabase.from('messages').update({ is_read: true }).eq('id', msgId);
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const { error } = await supabase.from('messages').insert([{
      content: newMessage,
      sender_id: myId,
      receiver_id: partnerId
    }]);

    if (!error) {
      await supabase.from('notifications').insert([{
        type: 'message',
        actor_id: myId,
        notifier_id: partnerId,
        is_read: false
      }]);

      setMessages(prev => [...prev, { content: newMessage, sender_id: myId, receiver_id: partnerId }]);
      setNewMessage('');
      scrollToBottom();
    }
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  return (
    <div className="min-h-screen bg-[#05050a] text-white flex flex-col overflow-hidden">
      
      {/* THE "AURA" BACKGROUND */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-5%] right-[-5%] w-[60%] h-[60%] bg-purple-600/10 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-5%] left-[-5%] w-[60%] h-[60%] bg-blue-600/10 blur-[120px] rounded-full" />
      </div>

      {/* FLOATING ISLAND HEADER */}
      <header className="fixed top-4 left-1/2 -translate-x-1/2 w-[95%] max-w-2xl z-50">
        <div className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-[2rem] p-3 flex justify-between items-center shadow-2xl">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate('/messages')} 
              className="p-2.5 bg-white/5 rounded-2xl hover:bg-white/10 transition-all active:scale-90"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 text-gray-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
            </button>
            {partner && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-500 to-pink-500 p-0.5 shadow-lg">
                   <img src={partner.avatar_url || "https://via.placeholder.com/50"} className="w-full h-full object-cover rounded-[14px] bg-black"/>
                </div>
                <div>
                  <h2 className="font-black uppercase tracking-tight text-sm text-white">{partner.full_name}</h2>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Active Now</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* CHAT LOG AREA - FIXED CENTER ALIGNMENT */}
      <div className="flex-1 overflow-y-auto pt-28 pb-32 relative z-10 custom-scrollbar">
        {/* This inner container forces the messages into the same width as your header/input */}
        <div className="max-w-2xl mx-auto px-4 space-y-6">
          {messages.map((msg, index) => {
            const isMe = msg.sender_id === myId;
            return (
              <div key={index} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-300`}>
                <div className={`relative max-w-[80%] px-5 py-3 rounded-3xl text-[15px] leading-relaxed shadow-xl ${
                  isMe 
                    ? 'bg-gradient-to-br from-purple-600 via-purple-500 to-pink-600 text-white rounded-tr-none border border-white/10' 
                    : 'bg-white/[0.05] backdrop-blur-xl text-gray-200 rounded-tl-none border border-white/5'
                }`}>
                  {msg.content}
                  <p className={`text-[9px] font-black uppercase tracking-widest mt-1 opacity-50 ${isMe ? 'text-right' : 'text-left'}`}>
                    {new Date(msg.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* FLOATING INPUT FIELD */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[95%] max-w-2xl z-50 px-2">
        <form onSubmit={sendMessage} className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-pink-600 rounded-[2.5rem] blur opacity-20 group-focus-within:opacity-40 transition duration-500" />
          <div className="relative flex items-center bg-[#0a0a14]/80 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] p-2 pr-3">
            <input
              type="text"
              placeholder="Message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              className="flex-1 bg-transparent text-white py-3 px-5 focus:outline-none placeholder-gray-600 font-medium"
            />
            <button 
              type="submit" 
              disabled={!newMessage.trim()}
              className="bg-gradient-to-r from-purple-500 to-pink-500 p-3 rounded-2xl hover:scale-105 active:scale-90 transition-all disabled:opacity-30 shadow-lg shadow-purple-500/20"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 text-white">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
              </svg>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Chat;