/**
 * Mock Database & Realistic Athlete Biometric History
 * Seeds 28-30 days of multi-device wearable telemetry, consent preferences,
 * squads, and subjective check-ins.
 */

import { Athlete, DailyCheckin, DailyMetrics, Squad } from '../types';

export const TODAY = '2026-11-10';

function generateDayString(daysAgo: number): string {
  const date = new Date(`${TODAY}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - daysAgo);
  return date.toISOString().split('T')[0];
}

// Helper to generate 28 days of metrics
function generateMetricsHistory(config: {
  provider: 'Garmin' | 'Oura' | 'Whoop' | 'Apple Health';
  deviceName: string;
  baseRhr: number;
  baseHrv: number;
  baseSleepMin: number;
  baseLoadMin: number;
  todayRhr?: number;
  todayHrv?: number;
  todaySleepMin?: number;
  todayLoadMin?: number;
  switchDeviceInWeek?: boolean;
  missingTodaySleep?: boolean;
}): DailyMetrics[] {
  const history: DailyMetrics[] = [];

  for (let i = 28; i >= 0; i--) {
    const day = generateDayString(i);
    const isToday = i === 0;

    let provider = config.provider;
    let deviceName = config.deviceName;

    if (config.switchDeviceInWeek && i <= 3) {
      provider = config.provider === 'Garmin' ? 'Oura' : 'Garmin';
      deviceName = provider === 'Garmin' ? 'Garmin Forerunner 965' : 'Oura Ring Gen 3';
    }

    if (isToday) {
      history.push({
        day,
        resting_hr: config.todayRhr ?? config.baseRhr,
        hrv: config.todayHrv ?? config.baseHrv,
        sleep_minutes: config.missingTodaySleep ? null : (config.todaySleepMin ?? config.baseSleepMin),
        load_minutes: config.todayLoadMin ?? config.baseLoadMin,
        provider,
        device_name: deviceName,
      });
    } else {
      // Natural variation
      const rhrNoise = (Math.sin(i * 1.5) * 2.5) + (Math.random() * 2 - 1);
      const hrvNoise = (Math.cos(i * 1.2) * 5) + (Math.random() * 4 - 2);
      const sleepNoise = (Math.sin(i * 0.8) * 45) + (Math.random() * 30 - 15);
      const loadNoise = (Math.cos(i * 0.9) * 25) + (Math.random() * 20 - 10);

      history.push({
        day,
        resting_hr: Math.round(config.baseRhr + rhrNoise),
        hrv: Math.round(Math.max(25, config.baseHrv + hrvNoise)),
        sleep_minutes: Math.round(Math.max(280, config.baseSleepMin + sleepNoise)),
        load_minutes: Math.round(Math.max(15, config.baseLoadMin + loadNoise)),
        provider,
        device_name: deviceName,
      });
    }
  }

  return history;
}

export const INITIAL_SQUADS: Squad[] = [
  {
    id: 'squad-endurance',
    name: 'Endurance & Triathlon Elite',
    sport: 'Triathlon / Distance Running',
    coach_id: 'coach-1',
    coach_name: 'Coach Sarah Vance',
    created_at: '2026-09-01T08:00:00Z',
    athlete_count: 4,
  },
  {
    id: 'squad-track',
    name: 'Varsity Track & Sprints',
    sport: 'Track & Field (Sprints/Hurdles)',
    coach_id: 'coach-1',
    coach_name: 'Coach Sarah Vance',
    created_at: '2026-09-15T10:00:00Z',
    athlete_count: 3,
  },
  {
    id: 'squad-rowing',
    name: 'High-Performance Rowing Crew',
    sport: 'Rowing (Heavyweight 8+)',
    coach_id: 'coach-1',
    coach_name: 'Coach Sarah Vance',
    created_at: '2026-10-01T09:00:00Z',
    athlete_count: 3,
  },
];

export const INITIAL_ATHLETES: Athlete[] = [
  // 1. Elena Rostova - Prime Ready, Garmin, high consistency
  {
    id: 'ath-1',
    name: 'Elena Rostova',
    email: 'elena.rostova@athletics.org',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    squad_id: 'squad-endurance',
    pilot_token: 'ATH-ELENA-9921',
    sport_role: 'Olympic Distance Specialist',
    device: {
      provider: 'Garmin',
      model: 'Garmin Forerunner 965',
      battery: 88,
      last_sync: '2026-11-10T17:42:00Z', // 30m ago
      is_connected: true,
      firmware: 'v18.23',
      bluetooth_paired: true,
    },
    consent: {
      share_resting_hr: true,
      share_hrv: true,
      share_sleep: true,
      share_load: true,
      share_checkin: true,
      share_raw_data: true,
      updated_at: '2026-11-01T12:00:00Z',
    },
    metrics_history: generateMetricsHistory({
      provider: 'Garmin',
      deviceName: 'Garmin Forerunner 965',
      baseRhr: 44,
      baseHrv: 74,
      baseSleepMin: 495, // 8.25h
      baseLoadMin: 75,
      todayRhr: 43,
      todayHrv: 78,
      todaySleepMin: 510,
      todayLoadMin: 70,
    }),
    checkins: [
      {
        id: 'chk-1',
        athlete_id: 'ath-1',
        date: TODAY,
        soreness: 2,
        fatigue: 2,
        sleep_quality: 5,
        stress: 1,
        mood: 5,
        pain_areas: ['None'],
        notes: 'Felt great on the morning swim set. Heart rate recovery between intervals was rapid.',
        submitted_at: '2026-11-10T07:15:00Z',
      },
    ],
    coach_notes: 'Approved for full tempo effort on the bike session today.',
  },

  // 2. Marcus Chen - Sleep Deficit (4.2h) -> Guardrail triggers 'Monitor'
  {
    id: 'ath-2',
    name: 'Marcus Chen',
    email: 'marcus.chen@athletics.org',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    squad_id: 'squad-endurance',
    pilot_token: 'ATH-MARCUS-4810',
    sport_role: 'Long-Course Triathlete',
    device: {
      provider: 'Oura',
      model: 'Oura Ring Gen 3 Horizon',
      battery: 64,
      last_sync: '2026-11-10T16:15:00Z', // 2h ago
      is_connected: true,
      firmware: '3.9.4',
      bluetooth_paired: true,
    },
    consent: {
      share_resting_hr: true,
      share_hrv: true,
      share_sleep: true,
      share_load: true,
      share_checkin: true,
      share_raw_data: true,
      updated_at: '2026-11-02T10:00:00Z',
    },
    metrics_history: generateMetricsHistory({
      provider: 'Oura',
      deviceName: 'Oura Ring Gen 3 Horizon',
      baseRhr: 48,
      baseHrv: 62,
      baseSleepMin: 460,
      baseLoadMin: 90,
      todayRhr: 51,
      todayHrv: 55,
      todaySleepMin: 255, // 4.25h -> Triggers algorithm guardrail!
      todayLoadMin: 80,
    }),
    checkins: [
      {
        id: 'chk-2',
        athlete_id: 'ath-2',
        date: TODAY,
        soreness: 4,
        fatigue: 4,
        sleep_quality: 2,
        stress: 4,
        mood: 2,
        pain_areas: ['Hamstring', 'Lower Back'],
        notes: 'Flight delay got me home after 2am. Hamstrings tight from travel and poor bed.',
        submitted_at: '2026-11-10T08:30:00Z',
      },
    ],
    coach_notes: 'Under 5h sleep. Cap intensity today; replace threshold run with 45m mobility & recovery spin.',
  },

  // 3. Maya Lin - Heavy Training Strain (Acute Load Ratio 1.6x) -> 'Recover'
  {
    id: 'ath-3',
    name: 'Maya Lin',
    email: 'maya.lin@athletics.org',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    squad_id: 'squad-endurance',
    pilot_token: 'ATH-MAYA-3392',
    sport_role: 'Marathon / Ultra Runner',
    device: {
      provider: 'Whoop',
      model: 'Whoop 4.0 Bicep Strap',
      battery: 45,
      last_sync: '2026-11-10T15:20:00Z',
      is_connected: true,
      firmware: '41.12.1',
      bluetooth_paired: true,
    },
    consent: {
      share_resting_hr: true,
      share_hrv: true,
      share_sleep: true,
      share_load: true,
      share_checkin: true,
      share_raw_data: true,
      updated_at: '2026-10-25T14:00:00Z',
    },
    metrics_history: generateMetricsHistory({
      provider: 'Whoop',
      deviceName: 'Whoop 4.0 Bicep Strap',
      baseRhr: 42,
      baseHrv: 82,
      baseSleepMin: 480,
      baseLoadMin: 65,
      todayRhr: 50, // +8 bpm above baseline
      todayHrv: 52, // depressed HRV (-30ms)
      todaySleepMin: 390, // 6.5h
      todayLoadMin: 140, // consecutive huge volume days
    }),
    checkins: [
      {
        id: 'chk-3',
        athlete_id: 'ath-3',
        date: TODAY,
        soreness: 5,
        fatigue: 5,
        sleep_quality: 3,
        stress: 3,
        mood: 3,
        pain_areas: ['Calf', 'Quad'],
        notes: 'Calves are burning after back-to-back mountain repeats.',
        submitted_at: '2026-11-10T09:10:00Z',
      },
    ],
    coach_notes: 'Acute:Chronic workload ratio at 1.6x. Mandatory active recovery or total rest day.',
  },

  // 4. Jordan Brooks - Selective Privacy Consent (Opted out of HRV & Load sharing!)
  {
    id: 'ath-4',
    name: 'Jordan Brooks',
    email: 'jordan.brooks@athletics.org',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    squad_id: 'squad-endurance',
    pilot_token: 'ATH-JORDAN-7714',
    sport_role: 'Triathlete (Age-Group Champion)',
    device: {
      provider: 'Garmin',
      model: 'Garmin Enduro 2',
      battery: 92,
      last_sync: '2026-11-10T17:00:00Z',
      is_connected: true,
      firmware: '20.15',
      bluetooth_paired: true,
    },
    // Athlete explicitly unchecked HRV & Training Load sharing!
    consent: {
      share_resting_hr: true,
      share_hrv: false, // NOT SHARED
      share_sleep: true,
      share_load: false, // NOT SHARED
      share_checkin: true,
      share_raw_data: false,
      updated_at: '2026-11-08T18:00:00Z',
    },
    metrics_history: generateMetricsHistory({
      provider: 'Garmin',
      deviceName: 'Garmin Enduro 2',
      baseRhr: 46,
      baseHrv: 68,
      baseSleepMin: 470,
      baseLoadMin: 70,
      todayRhr: 45,
      todayHrv: 72,
      todaySleepMin: 485,
      todayLoadMin: 65,
    }),
    checkins: [
      {
        id: 'chk-4',
        athlete_id: 'ath-4',
        date: TODAY,
        soreness: 2,
        fatigue: 2,
        sleep_quality: 4,
        stress: 2,
        mood: 4,
        pain_areas: ['None'],
        notes: 'Good rest overnight. Ready for tomorrow.',
        submitted_at: '2026-11-10T08:00:00Z',
      },
    ],
    coach_notes: 'Athlete exercises privacy rights on raw HRV. Recovery calculated on shared Resting HR and Sleep.',
  },

  // 5. Liam O'Connor - Switched device (Garmin to Oura) 3 days ago -> Triggers Source Consistency Warning
  {
    id: 'ath-5',
    name: 'Liam O’Connor',
    email: 'liam.oconnor@athletics.org',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
    squad_id: 'squad-track',
    pilot_token: 'ATH-LIAM-2093',
    sport_role: '400m / 400m Hurdles',
    device: {
      provider: 'Oura',
      model: 'Oura Ring Gen 3',
      battery: 58,
      last_sync: '2026-11-10T16:50:00Z',
      is_connected: true,
      firmware: '3.8.1',
      bluetooth_paired: true,
    },
    consent: {
      share_resting_hr: true,
      share_hrv: true,
      share_sleep: true,
      share_load: true,
      share_checkin: true,
      share_raw_data: true,
      updated_at: '2026-11-05T09:00:00Z',
    },
    metrics_history: generateMetricsHistory({
      provider: 'Garmin',
      deviceName: 'Garmin Forerunner 265',
      baseRhr: 52,
      baseHrv: 65,
      baseSleepMin: 450,
      baseLoadMin: 50,
      todayRhr: 53,
      todayHrv: 60,
      todaySleepMin: 460,
      todayLoadMin: 45,
      switchDeviceInWeek: true, // Triggers source consistency check!
    }),
    checkins: [
      {
        id: 'chk-5',
        athlete_id: 'ath-5',
        date: TODAY,
        soreness: 3,
        fatigue: 3,
        sleep_quality: 4,
        stress: 2,
        mood: 4,
        pain_areas: ['Ankle'],
        notes: 'Mild ankle stiffness during plyometrics yesterday. Ice bath helped.',
        submitted_at: '2026-11-10T08:45:00Z',
      },
    ],
    coach_notes: 'Switched from Garmin to Oura ring 3 days ago. Note potential optical HRV baseline delta.',
  },

  // 6. Nia Williams - Stale Sync (Last sync 34 hours ago) -> Triggers Sync Recency Warning
  {
    id: 'ath-6',
    name: 'Nia Williams',
    email: 'nia.williams@athletics.org',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    squad_id: 'squad-track',
    pilot_token: 'ATH-NIA-8831',
    sport_role: '100m / 200m Sprinter',
    device: {
      provider: 'Apple Health',
      model: 'Apple Watch Ultra 2',
      battery: 18, // low battery
      last_sync: '2026-11-09T08:00:00Z', // 34h ago!
      is_connected: false,
      firmware: 'watchOS 11.1',
      bluetooth_paired: true,
    },
    consent: {
      share_resting_hr: true,
      share_hrv: true,
      share_sleep: true,
      share_load: true,
      share_checkin: true,
      share_raw_data: true,
      updated_at: '2026-10-18T10:00:00Z',
    },
    metrics_history: generateMetricsHistory({
      provider: 'Apple Health',
      deviceName: 'Apple Watch Ultra 2',
      baseRhr: 54,
      baseHrv: 58,
      baseSleepMin: 460,
      baseLoadMin: 45,
      todayRhr: 55,
      todayHrv: 56,
      todaySleepMin: 440,
      todayLoadMin: 40,
    }),
    checkins: [],
    coach_notes: 'Reminder sent to charge Apple Watch and open Bluetooth bridge app.',
  },

  // 7. Tariq Al-Mansoor - High Performer, Ready 88
  {
    id: 'ath-7',
    name: 'Tariq Al-Mansoor',
    email: 'tariq.mansoor@athletics.org',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
    squad_id: 'squad-track',
    pilot_token: 'ATH-TARIQ-5519',
    sport_role: '110m Hurdles Specialist',
    device: {
      provider: 'Garmin',
      model: 'Garmin Epix Pro',
      battery: 79,
      last_sync: '2026-11-10T17:10:00Z',
      is_connected: true,
      firmware: '15.77',
      bluetooth_paired: true,
    },
    consent: {
      share_resting_hr: true,
      share_hrv: true,
      share_sleep: true,
      share_load: true,
      share_checkin: true,
      share_raw_data: true,
      updated_at: '2026-10-30T11:00:00Z',
    },
    metrics_history: generateMetricsHistory({
      provider: 'Garmin',
      deviceName: 'Garmin Epix Pro',
      baseRhr: 47,
      baseHrv: 72,
      baseSleepMin: 480,
      baseLoadMin: 55,
      todayRhr: 45,
      todayHrv: 76,
      todaySleepMin: 515,
      todayLoadMin: 50,
    }),
    checkins: [
      {
        id: 'chk-7',
        athlete_id: 'ath-7',
        date: TODAY,
        soreness: 1,
        fatigue: 1,
        sleep_quality: 5,
        stress: 1,
        mood: 5,
        pain_areas: ['None'],
        notes: 'Explosive and loose in warmups. Ready for time trials.',
        submitted_at: '2026-11-10T07:45:00Z',
      },
    ],
    coach_notes: 'Cleared for peak hurdle speed reps.',
  },

  // 8. Sophia Rossi - Rowing Stroke Seat, Ready 79
  {
    id: 'ath-8',
    name: 'Sophia Rossi',
    email: 'sophia.rossi@athletics.org',
    avatar: 'https://images.unsplash.com/photo-1548142813-c348350df52b?w=150&auto=format&fit=crop&q=80',
    squad_id: 'squad-rowing',
    pilot_token: 'ATH-SOPHIA-4402',
    sport_role: 'Stroke Seat (Rhythm Setter)',
    device: {
      provider: 'Garmin',
      model: 'Garmin Forerunner 955',
      battery: 68,
      last_sync: '2026-11-10T17:30:00Z',
      is_connected: true,
      firmware: '19.18',
      bluetooth_paired: true,
    },
    consent: {
      share_resting_hr: true,
      share_hrv: true,
      share_sleep: true,
      share_load: true,
      share_checkin: true,
      share_raw_data: true,
      updated_at: '2026-10-15T08:00:00Z',
    },
    metrics_history: generateMetricsHistory({
      provider: 'Garmin',
      deviceName: 'Garmin Forerunner 955',
      baseRhr: 45,
      baseHrv: 70,
      baseSleepMin: 490,
      baseLoadMin: 85,
      todayRhr: 44,
      todayHrv: 73,
      todaySleepMin: 500,
      todayLoadMin: 80,
    }),
    checkins: [
      {
        id: 'chk-8',
        athlete_id: 'ath-8',
        date: TODAY,
        soreness: 2,
        fatigue: 2,
        sleep_quality: 4,
        stress: 2,
        mood: 4,
        pain_areas: ['None'],
        notes: 'Solid morning 16k steady-state on the ergometer.',
        submitted_at: '2026-11-10T08:15:00Z',
      },
    ],
    coach_notes: 'Leading high cadence pacing drills today.',
  },

  // 9. Kai Tanaka - Rowing Bow Pair, Monitor 52 (Elevated RHR + acute check-in fatigue)
  {
    id: 'ath-9',
    name: 'Kai Tanaka',
    email: 'kai.tanaka@athletics.org',
    avatar: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=150&auto=format&fit=crop&q=80',
    squad_id: 'squad-rowing',
    pilot_token: 'ATH-KAI-6612',
    sport_role: 'Bow Pair (Balance & Set)',
    device: {
      provider: 'Oura',
      model: 'Oura Ring Gen 3',
      battery: 73,
      last_sync: '2026-11-10T16:40:00Z',
      is_connected: true,
      firmware: '3.9.0',
      bluetooth_paired: true,
    },
    consent: {
      share_resting_hr: true,
      share_hrv: true,
      share_sleep: true,
      share_load: true,
      share_checkin: true,
      share_raw_data: true,
      updated_at: '2026-11-01T14:00:00Z',
    },
    metrics_history: generateMetricsHistory({
      provider: 'Oura',
      deviceName: 'Oura Ring Gen 3',
      baseRhr: 46,
      baseHrv: 66,
      baseSleepMin: 470,
      baseLoadMin: 80,
      todayRhr: 52, // +6 bpm
      todayHrv: 55, // -11 ms
      todaySleepMin: 420, // 7.0h
      todayLoadMin: 95,
    }),
    checkins: [
      {
        id: 'chk-9',
        athlete_id: 'ath-9',
        date: TODAY,
        soreness: 4,
        fatigue: 4,
        sleep_quality: 3,
        stress: 3,
        mood: 3,
        pain_areas: ['Lower Back', 'Shoulder'],
        notes: 'Lower back tight after yesterday squat testing.',
        submitted_at: '2026-11-10T08:20:00Z',
      },
    ],
    coach_notes: 'Monitor lower back during catch phase. Sub technical erg work if discomfort persists.',
  },

  // 10. Noah Miller - Rowing Power Seat, Recover 39 (Severe overreaching strain)
  {
    id: 'ath-10',
    name: 'Noah Miller',
    email: 'noah.miller@athletics.org',
    avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80',
    squad_id: 'squad-rowing',
    pilot_token: 'ATH-NOAH-1194',
    sport_role: '5-Seat (Engine Room)',
    device: {
      provider: 'Whoop',
      model: 'Whoop 4.0',
      battery: 51,
      last_sync: '2026-11-10T17:15:00Z',
      is_connected: true,
      firmware: '41.10.2',
      bluetooth_paired: true,
    },
    consent: {
      share_resting_hr: true,
      share_hrv: true,
      share_sleep: true,
      share_load: true,
      share_checkin: true,
      share_raw_data: true,
      updated_at: '2026-10-20T12:00:00Z',
    },
    metrics_history: generateMetricsHistory({
      provider: 'Whoop',
      deviceName: 'Whoop 4.0',
      baseRhr: 43,
      baseHrv: 78,
      baseSleepMin: 490,
      baseLoadMin: 88,
      todayRhr: 53, // +10 bpm
      todayHrv: 44, // -34 ms (severely depressed)
      todaySleepMin: 340, // 5.6h
      todayLoadMin: 135,
    }),
    checkins: [
      {
        id: 'chk-10',
        athlete_id: 'ath-10',
        date: TODAY,
        soreness: 5,
        fatigue: 5,
        sleep_quality: 2,
        stress: 4,
        mood: 2,
        pain_areas: ['Lower Back', 'Knee'],
        notes: 'Woke up shivering, feeling drained. Need a reset day.',
        submitted_at: '2026-11-10T07:10:00Z',
      },
    ],
    coach_notes: 'Immediate recovery protocol. Withdrawn from boat lineup for today.',
  },
];

const STORAGE_KEY_ATHLETES = 'aegis_wearables_athletes_v1';
const STORAGE_KEY_SQUADS = 'aegis_wearables_squads_v1';

export function loadSquads(): Squad[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SQUADS);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load squads from localStorage', e);
  }
  return INITIAL_SQUADS;
}

export function saveSquads(squads: Squad[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_SQUADS, JSON.stringify(squads));
  } catch (e) {
    console.error('Failed to save squads', e);
  }
}

export function loadAthletes(): Athlete[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ATHLETES);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load athletes from localStorage', e);
  }
  return INITIAL_ATHLETES;
}

export function saveAthletes(athletes: Athlete[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_ATHLETES, JSON.stringify(athletes));
  } catch (e) {
    console.error('Failed to save athletes', e);
  }
}

export function resetDatabaseToDefault(): { squads: Squad[]; athletes: Athlete[] } {
  localStorage.removeItem(STORAGE_KEY_SQUADS);
  localStorage.removeItem(STORAGE_KEY_ATHLETES);
  return { squads: INITIAL_SQUADS, athletes: INITIAL_ATHLETES };
}
