import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const SearchIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
    }
  };

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      scrolled ? 'bg-surface shadow-2xl' : 'bg-gradient-to-b from-black/80 to-transparent'
    }`}>
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 flex items-center h-16 gap-8">

        {/* Logo */}
        <Link to="/" className="flex-shrink-0">
          <span className="font-display text-2xl tracking-widest text-brand">STREAM<span className="text-white">VAULT</span></span>
        </Link>

        {/* Nav Links */}
        <div className="hidden md:flex items-center gap-6 text-sm font-medium">
          <Link to="/" className={`hover:text-white transition-colors ${location.pathname === '/' ? 'text-white' : 'text-gray-400'}`}>Home</Link>
          <Link to="/category/Movies" className="text-gray-400 hover:text-white transition-colors">Movies</Link>
          <Link to="/category/Series" className="text-gray-400 hover:text-white transition-colors">Series</Link>
          <Link to="/category/Documentaries" className="text-gray-400 hover:text-white transition-colors">Docs</Link>
          {isAdmin && (
            <Link to="/admin" className="text-brand hover:text-brand-light transition-colors">Admin</Link>
          )}
        </div>

        <div className="flex-1" />

        {/* Search */}
        <div className="flex items-center">
          {searchOpen ? (
            <form onSubmit={handleSearch} className="flex items-center animate-fade-in">
              <input
                autoFocus
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search titles..."
                className="bg-black/60 border border-white/20 text-white text-sm px-4 py-1.5 rounded-l outline-none w-48 focus:border-brand transition-colors"
                onBlur={() => { if (!searchQuery) setSearchOpen(false); }}
              />
              <button type="submit" className="bg-brand hover:bg-brand-dark px-3 py-1.5 rounded-r transition-colors">
                <SearchIcon />
              </button>
            </form>
          ) : (
            <button onClick={() => setSearchOpen(true)} className="p-2 text-gray-300 hover:text-white transition-colors">
              <SearchIcon />
            </button>
          )}
        </div>

        {/* Auth */}
        {user ? (
          <div className="flex items-center gap-3">
            <span className="hidden sm:block text-sm text-gray-400">
              {user.username}
            </span>
            <button
              onClick={logout}
              className="text-sm text-gray-400 hover:text-white border border-white/20 px-3 py-1 rounded transition-colors"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="bg-brand hover:bg-brand-dark text-white text-sm font-medium px-4 py-1.5 rounded transition-colors"
          >
            Sign In
          </Link>
        )}
      </div>
    </nav>
  );
}
