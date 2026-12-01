import React from 'react';
import { Activity, Shield, Users, Server, Cpu, RefreshCw } from 'lucide-react';

export type ActiveTab = 'squad-dashboard' | 'athlete-portal' | 'backend-status' | 'algorithm-spec';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  selectedAthleteName?: string;
  onResetData: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  selectedAthleteName,
  onResetData,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 lg:px-8 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-8">
        
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-white flex items-center gap-2">
              <span>Pulse 360</span>
              <span className="text-[11px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                Pilot v1.2
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Multi-Device Athlete Recovery & Coach Hub
            </p>
          </div>
        </div>

        {/* Zone 2: Navigation Links (Single line, 4 items) */}
        <nav className="hidden md:flex items-center gap-1 p-1 bg-slate-800/80 rounded-xl border border-slate-700/60">
          <button
            onClick={() => setActiveTab('squad-dashboard')}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'squad-dashboard'
                ? 'bg-emerald-500 text-slate-950 font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Squad Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab('athlete-portal')}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'athlete-portal'
                ? 'bg-emerald-500 text-slate-950 font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Athlete Portal {selectedAthleteName ? `(${selectedAthleteName.split(' ')[0]})` : ''}</span>
          </button>

          <button
            onClick={() => setActiveTab('backend-status')}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'backend-status'
                ? 'bg-emerald-500 text-slate-950 font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>Backend & Missing Items</span>
          </button>

          <button
            onClick={() => setActiveTab('algorithm-spec')}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'algorithm-spec'
                ? 'bg-emerald-500 text-slate-950 font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Algorithm Math</span>
          </button>
        </nav>

        {/* Zone 3: Quick Action & Mode Switcher */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onResetData}
            title="Reset to default mock data"
            className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg border border-slate-700/50 transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Reset Demo</span>
          </button>

          <div className="flex items-center gap-1.5 bg-slate-800/90 border border-slate-700 px-2.5 py-1 rounded-lg text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-slate-300 font-mono text-[11px]">Sync Engine Active</span>
          </div>
        </div>

      </div>

      {/* Mobile navigation bar */}
      <div className="flex md:hidden items-center justify-around gap-1 pt-2 mt-2 border-t border-slate-800">
        <button
          onClick={() => setActiveTab('squad-dashboard')}
          className={`flex items-center gap-1 px-2.5 py-1 text-xs rounded-md ${
            activeTab === 'squad-dashboard' ? 'bg-emerald-500 text-slate-950 font-medium' : 'text-slate-400'
          }`}
        >
          <Users className="w-3 h-3" />
          <span>Squad</span>
        </button>
        <button
          onClick={() => setActiveTab('athlete-portal')}
          className={`flex items-center gap-1 px-2.5 py-1 text-xs rounded-md ${
            activeTab === 'athlete-portal' ? 'bg-emerald-500 text-slate-950 font-medium' : 'text-slate-400'
          }`}
        >
          <Shield className="w-3 h-3" />
          <span>Athlete</span>
        </button>
        <button
          onClick={() => setActiveTab('backend-status')}
          className={`flex items-center gap-1 px-2.5 py-1 text-xs rounded-md ${
            activeTab === 'backend-status' ? 'bg-emerald-500 text-slate-950 font-medium' : 'text-slate-400'
          }`}
        >
          <Server className="w-3 h-3" />
          <span>Backend</span>
        </button>
        <button
          onClick={() => setActiveTab('algorithm-spec')}
          className={`flex items-center gap-1 px-2.5 py-1 text-xs rounded-md ${
            activeTab === 'algorithm-spec' ? 'bg-emerald-500 text-slate-950 font-medium' : 'text-slate-400'
          }`}
        >
          <Cpu className="w-3 h-3" />
          <span>Math</span>
        </button>
      </div>
    </header>
  );
};
