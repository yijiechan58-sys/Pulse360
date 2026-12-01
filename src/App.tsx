/**
 * Pulse 360 - Centralized Multi-Wearable Recovery & Coach Hub
 * Integrates Garmin, Oura, Whoop, and Apple Health into a unified athletic dashboard.
 */

import React, { useState, useEffect } from 'react';
import { Header, ActiveTab } from './components/Header';
import { SquadDashboard } from './components/SquadDashboard';
import { AthletePortal } from './components/AthletePortal';
import { BackendArchitectureModal } from './components/BackendArchitectureModal';
import { AlgorithmsSpecModal } from './components/AlgorithmsSpecModal';
import { AthleteDetailModal } from './components/AthleteDetailModal';
import { 
  Athlete, AthleteConsent, DailyCheckin, Squad 
} from './types';
import { 
  loadSquads, saveSquads, loadAthletes, saveAthletes, resetDatabaseToDefault 
} from './data/mockDatabase';
import { CheckCircle2, RefreshCw } from 'lucide-react';

export default function App() {
  const [squads, setSquads] = useState<Squad[]>(() => loadSquads());
  const [athletes, setAthletes] = useState<Athlete[]>(() => loadAthletes());
  const [selectedSquadId, setSelectedSquadId] = useState<string>(() => squads[0]?.id || 'squad-endurance');
  const [activeTab, setActiveTab] = useState<ActiveTab>('squad-dashboard');
  
  // Athlete selected for detail inspection modal
  const [inspectingAthlete, setInspectingAthlete] = useState<Athlete | null>(null);

  // Active athlete in Athlete Portal
  const [portalAthleteId, setPortalAthleteId] = useState<string>(() => athletes[0]?.id || 'ath-1');

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Keep state synced with localStorage
  useEffect(() => {
    saveSquads(squads);
  }, [squads]);

  useEffect(() => {
    saveAthletes(athletes);
  }, [athletes]);

  // Keep inspectingAthlete updated if athletes list changes
  useEffect(() => {
    if (inspectingAthlete) {
      const refreshed = athletes.find((a) => a.id === inspectingAthlete.id);
      if (refreshed) setInspectingAthlete(refreshed);
    }
  }, [athletes]);

  // Handlers
  const handleUpdateCoachNotes = (athleteId: string, notes: string) => {
    setAthletes((prev) =>
      prev.map((a) => (a.id === athleteId ? { ...a, coach_notes: notes } : a))
    );
    showToast('Coach training directives updated');
  };

  const handleUpdateConsent = (athleteId: string, newConsent: AthleteConsent) => {
    setAthletes((prev) =>
      prev.map((a) => (a.id === athleteId ? { ...a, consent: newConsent } : a))
    );
    showToast('Biometric consent preferences saved');
  };

  const handleSubmitCheckin = (
    athleteId: string,
    checkinData: Omit<DailyCheckin, 'id' | 'athlete_id' | 'submitted_at'>
  ) => {
    const newCheckin: DailyCheckin = {
      id: `chk-${Date.now()}`,
      athlete_id: athleteId,
      submitted_at: new Date().toISOString(),
      ...checkinData,
    };

    setAthletes((prev) =>
      prev.map((a) => {
        if (a.id !== athleteId) return a;
        // Replace existing checkin for today if present
        const filtered = a.checkins.filter((c) => c.date !== checkinData.date);
        return {
          ...a,
          checkins: [newCheckin, ...filtered],
        };
      })
    );
    showToast('Morning readiness check-in recorded');
  };

  const handleSimulateSync = (athleteId: string) => {
    const nowIso = new Date().toISOString();
    setAthletes((prev) =>
      prev.map((a) => {
        if (a.id !== athleteId) return a;
        return {
          ...a,
          device: {
            ...a.device,
            last_sync: nowIso,
            is_connected: true,
            battery: Math.min(100, Math.max(30, a.device.battery + (Math.random() > 0.5 ? 5 : -2))),
          },
        };
      })
    );
    const athlete = athletes.find((a) => a.id === athleteId);
    showToast(`Synced ${athlete?.device.provider || 'Wearable'} telemetry for ${athlete?.name}`);
  };

  const handleAddAthlete = (newAthletePartial: Partial<Athlete>) => {
    const id = `ath-${Date.now()}`;
    const token = `ATH-${newAthletePartial.name?.split(' ')[0].toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const avatarList = [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    ];

    // Seed 28 days of standard metrics
    const history = [];
    for (let i = 28; i >= 0; i--) {
      const d = new Date('2026-11-10T00:00:00Z');
      d.setUTCDate(d.getUTCDate() - i);
      history.push({
        day: d.toISOString().split('T')[0],
        resting_hr: Math.round(48 + Math.random() * 4 - 2),
        hrv: Math.round(70 + Math.random() * 8 - 4),
        sleep_minutes: Math.round(480 + Math.random() * 40 - 20),
        load_minutes: Math.round(60 + Math.random() * 30 - 15),
        provider: newAthletePartial.device?.provider || 'Garmin',
        device_name: newAthletePartial.device?.model || 'Wearable Sensor',
      });
    }

    const created: Athlete = {
      id,
      name: newAthletePartial.name || 'New Athlete',
      email: `${newAthletePartial.name?.toLowerCase().replace(/\s+/g, '.')}@athletics.org`,
      avatar: avatarList[Math.floor(Math.random() * avatarList.length)],
      squad_id: newAthletePartial.squad_id || selectedSquadId,
      pilot_token: token,
      sport_role: newAthletePartial.sport_role || 'Athlete',
      device: newAthletePartial.device || {
        provider: 'Garmin',
        model: 'Garmin Forerunner 965',
        battery: 90,
        last_sync: new Date().toISOString(),
        is_connected: true,
        bluetooth_paired: true,
      },
      consent: {
        share_resting_hr: true,
        share_hrv: true,
        share_sleep: true,
        share_load: true,
        share_checkin: true,
        share_raw_data: true,
        updated_at: new Date().toISOString(),
      },
      metrics_history: history,
      checkins: [],
    };

    setAthletes((prev) => [created, ...prev]);
    showToast(`Enrolled ${created.name} (Pilot Token: ${token})`);
  };

  const handleCreateSquad = (squadName: string, sport: string) => {
    const id = `squad-${Date.now()}`;
    const newSquad: Squad = {
      id,
      name: squadName,
      sport,
      coach_id: 'coach-1',
      coach_name: 'Coach Sarah Vance',
      created_at: new Date().toISOString(),
      athlete_count: 0,
    };

    setSquads((prev) => [...prev, newSquad]);
    setSelectedSquadId(id);
    showToast(`Created squad "${squadName}"`);
  };

  const handleResetData = () => {
    const { squads: defaultSquads, athletes: defaultAthletes } = resetDatabaseToDefault();
    setSquads(defaultSquads);
    setAthletes(defaultAthletes);
    setSelectedSquadId(defaultSquads[0].id);
    setPortalAthleteId(defaultAthletes[0].id);
    setInspectingAthlete(null);
    showToast('Reset all data to default pilot state');
  };

  const currentPortalAthlete = athletes.find((a) => a.id === portalAthleteId);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      
      {/* Top Navigation Bar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        selectedAthleteName={currentPortalAthlete?.name}
        onResetData={handleResetData}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        
        {activeTab === 'squad-dashboard' && (
          <SquadDashboard
            squads={squads}
            athletes={athletes}
            selectedSquadId={selectedSquadId}
            onSelectSquadId={setSelectedSquadId}
            onSelectAthlete={setInspectingAthlete}
            onSimulateSync={handleSimulateSync}
            onAddAthlete={handleAddAthlete}
            onCreateSquad={handleCreateSquad}
          />
        )}

        {activeTab === 'athlete-portal' && (
          <AthletePortal
            athletes={athletes}
            currentAthleteId={portalAthleteId}
            onSelectAthleteId={setPortalAthleteId}
            onUpdateConsent={handleUpdateConsent}
            onSubmitCheckin={handleSubmitCheckin}
            onSimulateSync={handleSimulateSync}
          />
        )}

        {activeTab === 'backend-status' && (
          <BackendArchitectureModal />
        )}

        {activeTab === 'algorithm-spec' && (
          <AlgorithmsSpecModal />
        )}

      </main>

      {/* Athlete Detail Inspection Modal */}
      {inspectingAthlete && (
        <AthleteDetailModal
          athlete={inspectingAthlete}
          onClose={() => setInspectingAthlete(null)}
          onUpdateCoachNotes={handleUpdateCoachNotes}
        />
      )}

      {/* Toast Feedback Banner */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-slate-900 border border-emerald-500/40 text-xs text-white shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-slate-900 py-6 px-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>Pulse 360 · Open Wearables Coach & Athlete Hub · Pilot Environment</span>
          <div className="flex items-center gap-4 text-slate-400">
            <span>Garmin Connect</span>
            <span>·</span>
            <span>Oura Cloud</span>
            <span>·</span>
            <span>Whoop 4.0</span>
            <span>·</span>
            <span>Apple Health</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
