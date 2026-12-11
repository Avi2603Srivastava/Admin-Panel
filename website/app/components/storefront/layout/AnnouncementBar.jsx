'use client';

export default function AnnouncementBar({ settings }) {
  if (!settings) return null;

  const isMaintenance = Boolean(settings.maintenanceMode);
  const text = isMaintenance
    ? settings.maintenanceMessage
    : settings.tagline;

  if (!text) return null;

  return (
    <div
      className={`w-full px-4 py-2 text-center text-[11px] sm:text-xs tracking-[0.2em] uppercase font-medium ${
        isMaintenance
          ? 'bg-[#7A2E2E] text-white'
          : 'bg-[#252525] text-[#FAF7F0] border-b border-[#C6A15B]/30'
      }`}
    >
      <span>{text}</span>
    </div>
  );
}
