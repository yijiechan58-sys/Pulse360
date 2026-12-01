import React, { useState } from 'react';
import { 
  Users, Search, Filter, Plus, Download, AlertTriangle, Shield, 
  Battery, Activity, RefreshCw, Eye, ArrowUpDown, ChevronRight, Zap, CheckCircle2
} from 'lucide-react';
import { Athlete, RecoveryStatus, Squad } from '../types';
import { computeRecovery } from '../algorithms/recoveryIndex';
import { assessConfidence } from '../algorithms/dataConfidence';
import { TODAY } from '../data/mockDatabase';

interface SquadDashboardProps {
  squads: Squad[];
  athletes: Athlete[];
  selectedSquadId: string;
  onSelectSquadId: (id: string) => void;
  onSelectAthlete: (athlete: Athlete) => void;
  onSimulateSync: (athleteId: string) => void;
  onAddAthlete: (athleteData: Partial<Athlete>) => void;
  onCreateSquad: (squadName: string, sport: string) => void;
}

export const SquadDashboard: React.FC<SquadDashboardProps> = ({
  squads,
  athletes,
  selectedSquadId,
  onSelectSquadId,
  onSelectAthlete,
  onSimulateSync,
  onAddAthlete,
  onCreateSquad,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'ready' | 'monitor' | 'recover' | 'flagged'>('all');
  const [deviceFilter, setDeviceFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'score' | 'name' | 'sync' | 'confidence'>('score');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  // Modals
  const [showAddAthleteModal, setShowAddAthleteModal] = useState(false);
  const [showCreateSquadModal, setShowCreateSquadModal] = useState(false);
  const [newAthleteName, setNewAthleteName] = useState('');
  const [newAthleteRole, setNewAthleteRole] = useState('');
  const [newAthleteProvider, setNewAthleteProvider] = useState<'Garmin' | 'Oura' | 'Whoop' | 'Apple Health'>('Garmin');
  const [newSquadName, setNewSquadName] = useState('');
  const [newSquadSport, setNewSquadSport] = useState('');

  const currentSquad = squads.find((s) => s.id === selectedSquadId) || squads[0];

  // Filter athletes in this squad
  const squadAthletes = athletes.filter((a) => a.squad_id === currentSquad.id);

  // Compute stats for all athletes in the squad
  const athleteStats = squadAthletes.map((a) => {
    const recovery = computeRecovery(a.metrics_history, TODAY, a.consent);
    const confidence = assessConfidence(
      a.metrics_history,
      TODAY,
      a.device.last_sync,
      new Date().toISOString(),
      undefined,
      a.consent
    );
    const checkin = a.checkins.find((c) => c.date === TODAY);

    const isFlagged =
      recovery.status === 'recover' ||
      confidence.label === 'Low' ||
      (checkin && (checkin.soreness >= 4 || checkin.fatigue >= 4 || (checkin.pain_areas && checkin.pain_areas.length > 0 && checkin.pain_areas[0] !== 'None')));

    return {
      athlete: a,
      recovery,
      confidence,
      checkin,
      isFlagged,
    };
  });

  // KPI Calculations
  const validScores = athleteStats.filter((s) => s.recovery.index !== null).map((s) => s.recovery.index!);
  const avgRecovery = validScores.length > 0 ? Math.round(validScores.reduce((a, b) => a + b, 0) / validScores.length) : 0;
  
  const readyCount = athleteStats.filter((s) => s.recovery.status === 'ready').length;
  const monitorCount = athleteStats.filter((s) => s.recovery.status === 'monitor').length;
  const recoverCount = athleteStats.filter((s) => s.recovery.status === 'recover').length;
  const flaggedCount = athleteStats.filter((s) => s.isFlagged).length;

  // Filter & Search
  const filteredAthletes = athleteStats.filter(({ athlete, recovery, confidence, isFlagged }) => {
    // Search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = athlete.name.toLowerCase().includes(q);
      const matchRole = athlete.sport_role.toLowerCase().includes(q);
      const matchToken = athlete.pilot_token.toLowerCase().includes(q);
      if (!matchName && !matchRole && !matchToken) return false;
    }

    // Status Filter
    if (statusFilter === 'ready' && recovery.status !== 'ready') return false;
    if (statusFilter === 'monitor' && recovery.status !== 'monitor') return false;
    if (statusFilter === 'recover' && recovery.status !== 'recover') return false;
    if (statusFilter === 'flagged' && !isFlagged) return false;

    // Device Filter
    if (deviceFilter !== 'all' && athlete.device.provider !== deviceFilter) return false;

    return true;
  });

  // Sorting
  filteredAthletes.sort((a, b) => {
    let result = 0;
    if (sortBy === 'score') {
      const scoreA = a.recovery.index ?? -1;
      const scoreB = b.recovery.index ?? -1;
      result = scoreA - scoreB;
    } else if (sortBy === 'name') {
      result = a.athlete.name.localeCompare(b.athlete.name);
    } else if (sortBy === 'sync') {
      result = a.athlete.device.last_sync.localeCompare(b.athlete.device.last_sync);
    } else if (sortBy === 'confidence') {
      const rank = { High: 3, Medium: 2, Low: 1 };
      result = rank[a.confidence.label] - rank[b.confidence.label];
    }
    return sortOrder === 'desc' ? -result : result;
  });

  const handleExportCSV = () => {
    const headers = ['Athlete Name', 'Squad', 'Recovery Index', 'Status', 'Data Confidence', 'Device', 'Battery', 'Last Sync', 'Checkin Soreness', 'Checkin Fatigue'];
    const rows = filteredAthletes.map(({ athlete, recovery, confidence, checkin }) => [
      `"${athlete.name}"`,
      `"${currentSquad.name}"`,
      recovery.index ?? 'N/A',
      recovery.status,
      confidence.label,
      `"${athlete.device.provider} ${athlete.device.model}"`,
      `${athlete.device.battery}%`,
      athlete.device.last_sync,
      checkin ? checkin.soreness : 'None',
      checkin ? checkin.fatigue : 'None',
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${currentSquad.name.replace(/\s+/g, '_')}_recovery_report_${TODAY}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCreateAthleteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAthleteName.trim()) return;

    onAddAthlete({
      name: newAthleteName.trim(),
      sport_role: newAthleteRole.trim() || 'Athlete',
      squad_id: currentSquad.id,
      device: {
        provider: newAthleteProvider,
        model: `${newAthleteProvider} Standard Edition`,
        battery: 95,
        last_sync: new Date().toISOString(),
        is_connected: true,
        bluetooth_paired: true,
      },
    });

    setNewAthleteName('');
    setNewAthleteRole('');
    setShowAddAthleteModal(false);
  };

  const handleCreateSquadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSquadName.trim()) return;

    onCreateSquad(newSquadName.trim(), newSquadSport.trim() || 'General Athletics');
    setNewSquadName('');
    setNewSquadSport('');
    setShowCreateSquadModal(false);
  };

  return (
    <div className="space-y-6">
      
      {/* Squad Header & Squad Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900 border border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Coaching Division</span>
            <span>/</span>
            <span className="text-slate-200">{currentSquad.coach_name}</span>
          </div>
          <div className="flex items-center gap-3 mt-1">
            <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              {currentSquad.name}
            </h1>
            <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
              {currentSquad.sport}
            </span>
          </div>
        </div>

        {/* Squad Switcher & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedSquadId}
            onChange={(e) => onSelectSquadId(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-xl px-3 py-2 font-medium focus:outline-none focus:border-emerald-500"
          >
            {squads.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({athletes.filter((a) => a.squad_id === s.id).length} athletes)
              </option>
            ))}
          </select>

          <button
            onClick={() => setShowCreateSquadModal(true)}
            className="px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-700 transition-colors"
          >
            + New Squad
          </button>

          <button
            onClick={() => setShowAddAthleteModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-950 bg-emerald-500 hover:bg-emerald-400 rounded-xl shadow-sm transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Athlete</span>
          </button>

          <button
            onClick={handleExportCSV}
            title="Download CSV report"
            className="p-2 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-700 transition-colors"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {/* Squad Average */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between">
          <span className="text-xs text-slate-400 font-medium">Squad Average Recovery</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-extrabold text-white tabular-nums">{avgRecovery}</span>
            <span className="text-xs font-mono text-slate-400">/ 100</span>
          </div>
          <span className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
            <Activity className="w-3 h-3" />
            Active Baseline Calibration
          </span>
        </div>

        {/* Ready Roster */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between">
          <span className="text-xs text-slate-400 font-medium">Full Load (Ready)</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-extrabold text-emerald-400 tabular-nums">{readyCount}</span>
            <span className="text-xs font-mono text-slate-400">athletes</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1">Score &ge; 67 on raw signals</span>
        </div>

        {/* Monitor Caution */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between">
          <span className="text-xs text-slate-400 font-medium">Caution (Monitor)</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-extrabold text-amber-400 tabular-nums">{monitorCount}</span>
            <span className="text-xs font-mono text-slate-400">athletes</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1">40–66 or low sleep guardrail</span>
        </div>

        {/* Rest / Recover */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between">
          <span className="text-xs text-slate-400 font-medium">Protocol Active (Recover)</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-extrabold text-rose-400 tabular-nums">{recoverCount}</span>
            <span className="text-xs font-mono text-slate-400">athletes</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1">Score &lt; 40 / acute fatigue</span>
        </div>

        {/* High Priority Flags */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between col-span-2 lg:col-span-1">
          <span className="text-xs text-slate-400 font-medium">Attention Required</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-extrabold text-amber-400 tabular-nums">{flaggedCount}</span>
            <span className="text-xs font-mono text-slate-400">flagged</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1">Soreness, device or sleep flag</span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-3 bg-slate-900 rounded-xl border border-slate-800">
        
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search athlete by name, token or role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Status Filters */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              statusFilter === 'all' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All ({squadAthletes.length})
          </button>
          <button
            onClick={() => setStatusFilter('ready')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              statusFilter === 'ready' ? 'bg-emerald-500/20 text-emerald-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Ready ({readyCount})
          </button>
          <button
            onClick={() => setStatusFilter('monitor')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              statusFilter === 'monitor' ? 'bg-amber-500/20 text-amber-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Monitor ({monitorCount})
          </button>
          <button
            onClick={() => setStatusFilter('recover')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              statusFilter === 'recover' ? 'bg-rose-500/20 text-rose-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Recover ({recoverCount})
          </button>
          <button
            onClick={() => setStatusFilter('flagged')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              statusFilter === 'flagged' ? 'bg-amber-500/20 text-amber-300 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Flagged ({flaggedCount})
          </button>
        </div>

        {/* Device Filter */}
        <select
          value={deviceFilter}
          onChange={(e) => setDeviceFilter(e.target.value)}
          className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg px-2.5 py-2 font-medium focus:outline-none focus:border-emerald-500"
        >
          <option value="all">All Devices</option>
          <option value="Garmin">Garmin Connect</option>
          <option value="Oura">Oura Ring</option>
          <option value="Whoop">Whoop 4.0</option>
          <option value="Apple Health">Apple Health</option>
        </select>

        {/* Sort Controls */}
        <div className="flex items-center gap-1.5 text-xs text-slate-400 shrink-0">
          <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg px-2 py-2 font-medium focus:outline-none focus:border-emerald-500"
          >
            <option value="score">Sort: Recovery Score</option>
            <option value="name">Sort: Athlete Name</option>
            <option value="sync">Sort: Last Sync</option>
            <option value="confidence">Sort: Confidence</option>
          </select>
          <button
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            className="p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-300 hover:text-white"
            title="Toggle sort direction"
          >
            {sortOrder === 'desc' ? '↓' : '↑'}
          </button>
        </div>

      </div>

      {/* Athletes Roster Table */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-semibold">
                <th className="py-3 px-4">Athlete & Role</th>
                <th className="py-3 px-4">Wearable Device</th>
                <th className="py-3 px-4">Recovery Index</th>
                <th className="py-3 px-4">Training Status</th>
                <th className="py-3 px-4">Data Confidence</th>
                <th className="py-3 px-4">Consent Sharing</th>
                <th className="py-3 px-4">Morning Check-in</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredAthletes.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No athletes found matching the current filters.
                  </td>
                </tr>
              ) : (
                filteredAthletes.map(({ athlete, recovery, confidence, checkin, isFlagged }) => {
                  const hasMaskedConsent = !athlete.consent.share_hrv || !athlete.consent.share_resting_hr || !athlete.consent.share_sleep || !athlete.consent.share_load;
                  
                  return (
                    <tr
                      key={athlete.id}
                      onClick={() => onSelectAthlete(athlete)}
                      className={`hover:bg-slate-800/50 transition-colors cursor-pointer ${
                        isFlagged ? 'bg-amber-500/[0.02]' : ''
                      }`}
                    >
                      {/* Athlete & Role */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={athlete.avatar}
                            alt={athlete.name}
                            className="w-9 h-9 rounded-full object-cover border border-slate-700 shrink-0"
                          />
                          <div>
                            <div className="font-semibold text-white flex items-center gap-1.5">
                              <span>{athlete.name}</span>
                              {isFlagged && (
                                <span title="Flagged for attention">
                                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400 block">{athlete.sport_role}</span>
                          </div>
                        </div>
                      </td>

                      {/* Wearable Device */}
                      <td className="py-3 px-4">
                        <div className="space-y-0.5">
                          <div className="font-medium text-slate-200 flex items-center gap-1.5">
                            <span>{athlete.device.provider}</span>
                            <span className="text-[10px] text-slate-400 font-mono flex items-center gap-0.5">
                              <Battery className="w-3 h-3 text-slate-400" />
                              {athlete.device.battery}%
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 block truncate max-w-[130px]">
                            {athlete.device.model}
                          </span>
                        </div>
                      </td>

                      {/* Recovery Index */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold tabular-nums text-sm ${
                            recovery.index !== null
                              ? recovery.index >= 67
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                                : recovery.index >= 40
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                              : 'bg-slate-800 text-slate-500'
                          }`}>
                            {recovery.index ?? '--'}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {recovery.rawSignalCount} signals
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        {recovery.status === 'ready' && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            Ready
                          </span>
                        )}
                        {recovery.status === 'monitor' && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                            Monitor
                          </span>
                        )}
                        {recovery.status === 'recover' && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                            Recover
                          </span>
                        )}
                        {recovery.status === 'unavailable' && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                            Unavailable
                          </span>
                        )}
                      </td>

                      {/* Data Confidence */}
                      <td className="py-3 px-4">
                        <div className="space-y-0.5">
                          <div className={`font-semibold text-xs ${
                            confidence.label === 'High' ? 'text-emerald-400' :
                            confidence.label === 'Medium' ? 'text-amber-400' : 'text-rose-400'
                          }`}>
                            {confidence.label} Confidence
                          </div>
                          <span className="text-[11px] text-slate-400 block truncate max-w-[150px]" title={confidence.reason}>
                            {confidence.reason}
                          </span>
                        </div>
                      </td>

                      {/* Consent Sharing */}
                      <td className="py-3 px-4">
                        {hasMaskedConsent ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-amber-500/10 text-amber-300 border border-amber-500/20">
                            <Shield className="w-3 h-3 text-amber-400" />
                            Masked ({[
                              !athlete.consent.share_hrv,
                              !athlete.consent.share_resting_hr,
                              !athlete.consent.share_sleep,
                              !athlete.consent.share_load
                            ].filter(Boolean).length} withheld)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            Full Sharing
                          </span>
                        )}
                      </td>

                      {/* Morning Check-in */}
                      <td className="py-3 px-4">
                        {checkin ? (
                          <div className="text-[11px] text-slate-300">
                            <div className="flex items-center gap-1">
                              <span>Soreness: <strong className={checkin.soreness >= 4 ? 'text-rose-400' : 'text-white'}>{checkin.soreness}/5</strong></span>
                              <span>·</span>
                              <span>Fatigue: <strong className={checkin.fatigue >= 4 ? 'text-rose-400' : 'text-white'}>{checkin.fatigue}/5</strong></span>
                            </div>
                            {checkin.pain_areas && checkin.pain_areas.length > 0 && checkin.pain_areas[0] !== 'None' && (
                              <span className="text-[10px] text-rose-400 truncate block max-w-[140px]">
                                Pain: {checkin.pain_areas.join(', ')}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-500">Pending</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onSimulateSync(athlete.id)}
                            title="Simulate immediate device sync"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onSelectAthlete(athlete)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 transition-colors"
                          >
                            <span>Inspect</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: ADD ATHLETE */}
      {showAddAthleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white">Add Athlete to {currentSquad.name}</h3>
            <p className="text-xs text-slate-400">
              Generates a pilot token for the athlete to access their self-service portal, manage consent, and submit check-ins.
            </p>

            <form onSubmit={handleCreateAthleteSubmit} className="space-y-4 pt-2">
              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Samantha Miller"
                  value={newAthleteName}
                  onChange={(e) => setNewAthleteName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">Sport Role / Discipline</label>
                <input
                  type="text"
                  placeholder="e.g., 800m Runner, Middle Blocker, Flyweight"
                  value={newAthleteRole}
                  onChange={(e) => setNewAthleteRole(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">Assigned Wearable Sensor</label>
                <select
                  value={newAthleteProvider}
                  onChange={(e) => setNewAthleteProvider(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="Garmin">Garmin (Forerunner / Fenix)</option>
                  <option value="Oura">Oura Ring (Gen 3)</option>
                  <option value="Whoop">Whoop 4.0</option>
                  <option value="Apple Health">Apple Health / Watch Ultra</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddAthleteModal(false)}
                  className="px-3 py-2 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-500 text-slate-950 font-semibold text-xs rounded-lg hover:bg-emerald-400"
                >
                  Generate Token & Enrol
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE SQUAD */}
      {showCreateSquadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white">Create New Training Squad</h3>
            <p className="text-xs text-slate-400">
              Squads isolate coaching access. Athletes explicitly grant consent on a per-squad basis.
            </p>

            <form onSubmit={handleCreateSquadSubmit} className="space-y-4 pt-2">
              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">Squad Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Marathon Squad A"
                  value={newSquadName}
                  onChange={(e) => setNewSquadName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">Sport / Program Category</label>
                <input
                  type="text"
                  placeholder="e.g., Distance Running, Rowing, Cycling"
                  value={newSquadSport}
                  onChange={(e) => setNewSquadSport(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateSquadModal(false)}
                  className="px-3 py-2 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-500 text-slate-950 font-semibold text-xs rounded-lg hover:bg-emerald-400"
                >
                  Create Squad
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
