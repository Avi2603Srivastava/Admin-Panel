'use client';

import { FiAlertCircle, FiRefreshCw } from 'react-icons/fi';

export default function ErrorState({
  title = 'Unable to load CMS content',
  message,
  onRetry,
}) {
  return (
    <div
      role="alert"
      className="rounded-sm border border-[#D8B4A0] bg-[#FDF8F5] px-6 py-8 text-center max-w-xl mx-auto"
    >
      <FiAlertCircle className="w-6 h-6 text-[#9E4A3B] mx-auto mb-3" />
      <h3 className="font-luxury-serif text-xl font-semibold text-[#252525] mb-1">
        {title}
      </h3>
      {message && (
        <p className="text-xs sm:text-sm text-[#6E5C54] mb-4">{message}</p>
      )}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-5 py-2 border border-[#252525] text-[#252525] hover:bg-[#252525] hover:text-white text-xs uppercase tracking-[0.18em] font-semibold transition-colors cursor-pointer"
        >
          <FiRefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}
