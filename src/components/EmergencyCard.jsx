import { formatDistanceToNow } from 'date-fns';
import { MapPin, Phone, Clock, Ambulance, ChevronRight, Zap } from 'lucide-react';

const PRIORITY_CONFIG = {
  critical: { label: 'Critical', color: 'text-emergency-400', bg: 'bg-emergency-600/20 border-emergency-500/40', dot: 'bg-emergency-500' },
  high: { label: 'High', color: 'text-warning-400', bg: 'bg-warning-500/20 border-warning-500/30', dot: 'bg-warning-400' },
  medium: { label: 'Medium', color: 'text-medical-400', bg: 'bg-medical-600/20 border-medical-500/30', dot: 'bg-medical-400' },
  low: { label: 'Low', color: 'text-white/50', bg: 'bg-white/5 border-white/10', dot: 'bg-white/30' },
};

const EMERGENCY_TYPES = {
  cardiac: '❤️‍🔥 Cardiac',
  trauma: '🩹 Trauma',
  stroke: '🧠 Stroke',
  accident: '🚗 Accident',
  fire: '🔥 Fire',
  general: '🏥 General',
  respiratory: '🫁 Respiratory',
  maternity: '👶 Maternity',
};

export default function EmergencyCard({ emergency, onDispatch, onView, compact = false }) {
  const priority = emergency.priority || 'medium';
  const cfg = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.medium;

  const timeAgo = emergency.createdAt?.toDate
    ? formatDistanceToNow(emergency.createdAt.toDate(), { addSuffix: true })
    : 'just now';

  return (
    <div className={`glass-card border ${cfg.bg} p-4 animate-slide-up hover:border-opacity-60 transition-all duration-200`}>
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className={`w-2 h-2 rounded-full ${cfg.dot} ${priority === 'critical' ? 'animate-pulse' : ''}`} />
          <span className={`text-xs font-bold ${cfg.color} uppercase tracking-wide`}>
            {cfg.label}
          </span>
          <span className="text-white/30 text-xs">•</span>
          <span className="text-white/40 text-xs">{timeAgo}</span>
        </div>
        <div className="flex items-center gap-1 text-white/40 text-xs flex-shrink-0">
          <Clock className="w-3 h-3" />
          <span>{timeAgo}</span>
        </div>
      </div>

      {/* Patient & Emergency Info */}
      <div className="mb-3">
        <h3 className="text-white font-semibold text-sm truncate">
          {emergency.patientName || 'Unknown Patient'}
        </h3>
        <div className="flex items-center gap-1 mt-0.5">
          <span className="text-sm">
            {EMERGENCY_TYPES[emergency.emergencyType] || '🏥 Emergency'}
          </span>
        </div>
      </div>

      {!compact && (
        <>
          {/* Location */}
          <div className="flex items-start gap-2 mb-2">
            <MapPin className="w-3.5 h-3.5 text-emergency-400 flex-shrink-0 mt-0.5" />
            <span className="text-white/50 text-xs line-clamp-2">
              {emergency.address || `${emergency.lat?.toFixed(4)}, ${emergency.lng?.toFixed(4)}`}
            </span>
          </div>

          {/* Phone */}
          {emergency.phone && (
            <div className="flex items-center gap-2 mb-3">
              <Phone className="w-3.5 h-3.5 text-medical-400 flex-shrink-0" />
              <span className="text-white/50 text-xs">{emergency.phone}</span>
            </div>
          )}
        </>
      )}

      {/* Status */}
      <div className="flex items-center gap-2 mb-3">
        <span
          className={`text-xs px-2 py-0.5 rounded-full font-medium border ${
            emergency.status === 'pending'
              ? 'bg-emergency-600/20 text-emergency-400 border-emergency-500/30'
              : emergency.status === 'dispatched'
              ? 'bg-warning-500/20 text-warning-400 border-warning-500/30'
              : emergency.status === 'enroute'
              ? 'bg-medical-600/20 text-medical-400 border-medical-500/30'
              : 'bg-success-500/20 text-success-400 border-success-500/30'
          }`}
        >
          {emergency.status?.toUpperCase() || 'PENDING'}
        </span>
        {emergency.ambulanceId && (
          <span className="text-white/30 text-xs flex items-center gap-1">
            <Ambulance className="w-3 h-3" />
            {emergency.ambulanceId}
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        {emergency.status === 'pending' && onDispatch && (
          <button
            onClick={() => onDispatch(emergency)}
            className="flex-1 btn-emergency py-2 text-xs justify-center"
          >
            <Zap className="w-3.5 h-3.5" />
            Dispatch Now
          </button>
        )}
        {onView && (
          <button
            onClick={() => onView(emergency)}
            className="btn-ghost py-2 text-xs flex items-center gap-1"
          >
            <ChevronRight className="w-4 h-4" />
            {!onDispatch && 'View'}
          </button>
        )}
      </div>
    </div>
  );
}
