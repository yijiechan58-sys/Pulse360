/**
 * Data structures and types for Pulse 360 Coach & Athlete Hub
 */

export type ProviderType = 'Garmin' | 'Oura' | 'Whoop' | 'Apple Health';

export type RecoveryStatus = 'ready' | 'monitor' | 'recover' | 'unavailable';

export type ConfidenceStatus = 'High' | 'Medium' | 'Low';

export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface DailyMetrics {
  day: string; // ISO date 'YYYY-MM-DD'
  resting_hr?: number | null; // bpm
  hrv?: number | null; // ms (rMSSD)
  sleep_minutes?: number | null; // minutes
  load_minutes?: number | null; // training strain / acute load minutes
  provider?: ProviderType | null;
  device_name?: string | null;
}

export interface ComponentBreakdown {
  name: 'hrv' | 'sleep' | 'resting_hr' | 'load';
  label: string;
  score: number; // 0-100
  detail: string;
  weight: number;
  todayValue?: number | null;
  baselineMean?: number | null;
  unit: string;
  isShared: boolean;
}

export interface RecoveryResult {
  index: number | null;
  status: RecoveryStatus;
  components: ComponentBreakdown[];
  explanation: string;
  rawSignalCount: number;
  weakestSignal?: ComponentBreakdown;
}

export interface ConfidenceCheck {
  name: string;
  status: CheckStatus;
  detail: string;
}

export interface ConfidenceResult {
  label: ConfidenceStatus;
  reason: string;
  checks: ConfidenceCheck[];
}

export interface AthleteConsent {
  share_resting_hr: boolean;
  share_hrv: boolean;
  share_sleep: boolean;
  share_load: boolean;
  share_checkin: boolean;
  share_raw_data: boolean;
  updated_at: string;
}

export type PainArea = 'Knee' | 'Hamstring' | 'Lower Back' | 'Shoulder' | 'Ankle' | 'Neck' | 'Quad' | 'Calf' | 'Groin' | 'None';

export interface DailyCheckin {
  id: string;
  athlete_id: string;
  date: string; // 'YYYY-MM-DD'
  soreness: number; // 1 (Fresh) to 5 (Extremely Sore)
  fatigue: number; // 1 (Energized) to 5 (Exhausted)
  sleep_quality: number; // 1 (Terrible) to 5 (Restorative)
  stress: number; // 1 (Calm) to 5 (High Stress)
  mood: number; // 1 (Low) to 5 (High)
  pain_areas: PainArea[];
  notes?: string;
  submitted_at: string;
}

export interface DeviceConnection {
  provider: ProviderType;
  model: string;
  battery: number;
  last_sync: string; // ISO timestamp
  is_connected: boolean;
  firmware?: string;
  bluetooth_paired: boolean;
}

export interface Athlete {
  id: string;
  name: string;
  email: string;
  avatar: string;
  squad_id: string;
  pilot_token: string;
  sport_role: string;
  device: DeviceConnection;
  consent: AthleteConsent;
  metrics_history: DailyMetrics[];
  checkins: DailyCheckin[];
  coach_notes?: string;
}

export interface Squad {
  id: string;
  name: string;
  sport: string;
  coach_id: string;
  coach_name: string;
  created_at: string;
  athlete_count: number;
}
