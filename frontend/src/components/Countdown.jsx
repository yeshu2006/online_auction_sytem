import { useEffect, useState } from 'react';

function getRemaining(endTime) {
  const diff = new Date(endTime).getTime() - Date.now();
  if (diff <= 0) {
    return { ended: true, endingSoon: false, critical: false, label: 'Ended' };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  let label = '';
  if (days > 0) {
    label = `${days}d ${hours}h left`;
  } else if (hours > 0) {
    label = `${hours}h ${minutes}m left`;
  } else {
    label = `${minutes}m ${seconds}s left`;
  }

  return {
    ended: false,
    endingSoon: diff <= 60 * 60 * 1000,
    critical: diff <= 2 * 60 * 1000,
    label,
  };
}

export default function Countdown({ endTime, showBadge = false }) {
  const [timeState, setTimeState] = useState(() => getRemaining(endTime));

  useEffect(() => {
    setTimeState(getRemaining(endTime));
    const timer = setInterval(() => {
      setTimeState(getRemaining(endTime));
    }, 1000);

    return () => clearInterval(timer);
  }, [endTime]);

  if (showBadge && timeState.endingSoon) {
    return <span className="status-badge status-soon">Ending soon</span>;
  }

  const className = timeState.critical
    ? 'countdown-critical'
    : timeState.endingSoon
    ? 'countdown-soon'
    : 'countdown-text';

  return <span className={className}>{timeState.label}</span>;
}
