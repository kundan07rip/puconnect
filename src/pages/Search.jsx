import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';

const Search = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (query.length > 1) {
      const delayDebounceFn = setTimeout(() => {
        handleSearch();
      }, 300); 
      return () => clearTimeout(delayDebounceFn);
    } else {
      setResults([]);
    }
  }, [query]);

  const handleSearch = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, full_name, avatar_url')
      .or(`username.ilike.%${query}%,full_name.ilike.%${query}%`)
      .limit(10);

    if (!error) setResults(data);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#05050a] text-white overflow-x-hidden">
      
      {/* THE "AURA" BACKGROUND */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-5%] left-[-5%] w-[60%] h-[60%] bg-purple-600/10 blur-[120px] rounded-full animate-pulse transition-all duration-1000" />
        <div className="absolute bottom-[-5%] right-[-5%] w-[60%] h-[60%] bg-blue-600/10 blur-[120px] rounded-full" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto p-4 pb-24">
        
        {/* FLOATING SEARCH HEADER */}
        <header className="flex items-center gap-4 mb-10 pt-6">
          <button 
            onClick={() => navigate(-1)} 
            className="p-3 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 transition-all active:scale-90 shadow-xl"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 text-gray-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
          </button>
          
          <div className="relative flex-1 group">
            <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-blue-600 rounded-[2rem] blur opacity-20 group-focus-within:opacity-40 transition duration-500" />
            <div className="relative flex items-center bg-[#0a0a14]/80 backdrop-blur-3xl border border-white/10 rounded-[2rem] px-5 py-1">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 text-gray-500 mr-3">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input 
                type="text"
                placeholder="Find someone..."
                className="w-full bg-transparent py-3 text-white focus:outline-none placeholder-gray-600 font-medium"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
        </header>

        {/* SEARCH RESULTS */}
        <div className="space-y-3">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="w-10 h-10 border-2 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Searching Network</p>
            </div>
          ) : results.length === 0 ? (
            query.length > 1 ? (
              <div className="text-center py-20 bg-white/[0.02] rounded-[2.5rem] border border-dashed border-white/10">
                <p className="text-gray-500 font-bold text-sm tracking-wide uppercase">No results for "{query}"</p>
              </div>
            ) : (
              <div className="text-center py-20 opacity-30">
                <p className="text-[10px] font-black uppercase tracking-[0.3em]">Start typing to explore</p>
              </div>
            )
          ) : (
            results.map(user => (
              <div 
                key={user.id}
                onClick={() => navigate(`/profile/${user.id}`)}
                className="group flex items-center gap-4 p-4 bg-white/[0.03] backdrop-blur-3xl border border-white/5 rounded-[2rem] cursor-pointer transition-all duration-300 transform active:scale-[0.98] hover:bg-white/[0.08] hover:border-purple-500/30 shadow-xl"
              >
                {/* User Squircle Avatar */}
                <div className="relative p-0.5 rounded-2xl bg-gradient-to-tr from-white/10 to-transparent group-hover:from-purple-500 group-hover:to-blue-500 transition-all duration-500">
                  <img 
                    src={user.avatar_url || "https://via.placeholder.com/100"} 
                    className="w-14 h-14 rounded-[14px] object-cover bg-black" 
                    alt="User"
                  />
                </div>

                <div className="flex-1">
                  <p className="font-black text-white uppercase tracking-tight text-sm">
                    {user.full_name || "New Member"}
                  </p>
                  <p className="text-[10px] font-bold text-gray-500 tracking-widest uppercase mt-0.5">
                    @{user.username}
                  </p>
                </div>

                <div className="opacity-0 group-hover:opacity-100 transition-opacity pr-2">
                  <div className="w-8 h-8 rounded-full bg-purple-500/10 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-4 h-4 text-purple-500">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                    </svg>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Search;