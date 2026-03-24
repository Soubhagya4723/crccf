import { useEffect, useMemo, useState } from "react";

const TIMER_STORAGE_KEY = "resumeBuilderDeploymentTimestamp";

function getOrCreateDeploymentTimestamp() {
  const existing = Number(localStorage.getItem(TIMER_STORAGE_KEY));
  if (Number.isFinite(existing) && existing > 0) {
    return existing;
  }

  const now = Date.now();
  localStorage.setItem(TIMER_STORAGE_KEY, String(now));
  return now;
}

function formatCountdown(ms) {
  const clamped = Math.max(ms, 0);
  const totalSeconds = Math.floor(clamped / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export default function useTimer(durationMinutes = 20) {
  const [deploymentTimestamp] = useState(getOrCreateDeploymentTimestamp);
  const [timeLeftMs, setTimeLeftMs] = useState(() => {
    const expiry = deploymentTimestamp + durationMinutes * 60_000;
    return Math.max(expiry - Date.now(), 0);
  });

  useEffect(() => {
    const interval = setInterval(() => {
      const expiry = deploymentTimestamp + durationMinutes * 60_000;
      setTimeLeftMs(Math.max(expiry - Date.now(), 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [deploymentTimestamp, durationMinutes]);

  const hasExpired = timeLeftMs <= 0;

  return useMemo(
    () => ({
      deploymentTimestamp,
      expiryTimestamp: deploymentTimestamp + durationMinutes * 60_000,
      timeLeftMs,
      hasExpired,
      formattedTimeLeft: formatCountdown(timeLeftMs),
    }),
    [deploymentTimestamp, durationMinutes, hasExpired, timeLeftMs],
  );
}
