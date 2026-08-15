import React from 'react';
import { UserButton, useUser } from '@clerk/react';

const Sidebar = ({ currentView, setView, userPlan }) => {
  const { user } = useUser();
  const navItems = [
    { id: 'home', label: 'Home', icon: <><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></> },
    { id: 'resume', label: 'Resume', icon: <><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" /><polyline points="14 2 14 8 20 8" /></> },
    { id: 'dashboard', label: 'Dashboard', icon: <><rect width="7" height="9" x="3" y="3" rx="1" /><rect width="7" height="5" x="14" y="3" rx="1" /><rect width="7" height="9" x="14" y="12" rx="1" /><rect width="7" height="5" x="3" y="16" rx="1" /></> },
    { id: 'analysis', label: 'Analysis', icon: <><path d="M21.21 15.89A10 10 0 1 1 8 2.83" /><path d="M22 12A10 10 0 0 0 12 2v10z" /></> },
    { id: 'interview', label: 'Mock Interview', icon: <><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" x2="12" y1="19" y2="22" /></> },
    { id: 'performance', label: 'Performance', icon: <><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></> }
  ];

  return (
    <aside id="sidebar" className="w-[260px] bg-black/40 backdrop-blur-2xl border-r border-white/10 flex flex-col hidden md:flex z-50 transition-all duration-300 relative h-full shrink-0 shadow-[10px_0_30px_rgba(0,0,0,0.5)]">
      <div className="p-6">
        <div 
          onClick={() => setView('home')}
          className="flex items-center gap-3 mb-10 text-white cursor-pointer interactive relative group"
        >
          <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/20 p-1.5 flex items-center justify-center relative group-hover:border-primary/60 transition-all overflow-hidden shadow-[0_0_15px_rgba(255,255,255,0.1)]">
            <img src="/logo.png" alt="RAATI Logo" className="w-full h-full object-contain" />
          </div>
          <span className="font-brand font-bold text-xl text-white tracking-tight">RAATI</span>
        </div>

        <div className="mb-8">
          <button
            onClick={() => setView('resume')}
            className="interactive w-full bg-white/10 backdrop-blur-md border border-white/20 text-white font-semibold rounded-full py-2.5 px-4 flex items-center justify-center gap-2 hover:bg-white/20 hover:border-white/40 transition-all text-sm shadow-[0_4px_20px_rgba(0,0,0,0.3)] cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="M12 5v14" /></svg>
            New Session
          </button>
        </div>

        <div className="text-[10px] font-semibold text-zinc-500 tracking-[0.08em] uppercase mb-4 px-3">Workspace</div>

        <nav className="flex flex-col gap-1.5" id="sidebar-nav">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className={`interactive nav-link w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-[13px] font-semibold transition-all border ${currentView === item.id ? 'active bg-white/15 backdrop-blur-md border-white/25 text-white shadow-[0_0_15px_rgba(255,255,255,0.08)]' : 'border-transparent text-zinc-400 hover:text-white hover:bg-white/5 hover:border-white/10'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={currentView === item.id ? 'text-primary' : 'text-zinc-400'}>
                {item.icon}
              </svg>
              {item.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="mt-auto p-6">
        <div className="flex items-center gap-3 interactive p-3 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 hover:border-white/20 transition-all">
          <UserButton appearance={{ elements: { userButtonAvatarBox: "w-8 h-8" } }} />
          <div className="text-left flex-1 min-w-0">
            <div className="text-xs font-bold text-white truncate">{user?.fullName || "User"}</div>
            <div className="text-[10px] font-medium text-zinc-400 truncate">Career Workspace</div>
            {userPlan && (
              <div 
                onClick={() => setView('pricing')}
                className="inline-block mt-1.5 bg-primary/20 hover:bg-primary/30 px-2 py-0.5 rounded text-[9px] font-bold text-primary uppercase cursor-pointer transition-colors border border-primary/30"
                title="Click to upgrade"
              >
                Plan: {userPlan.planDetails?.name || 'FREE'}
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
