import React from 'react';

export const StatusBadge = ({ status }) => {
  const norm = (status || '').toUpperCase();
  
  let styles = 'bg-gray-100 text-gray-800 border-gray-300';
  let dotColor = 'bg-gray-500';

  if (norm === 'OPEN') {
    // Subtle red/crimson
    styles = 'bg-[#7D1C24]/10 text-[#7D1C24] border-[#7D1C24]/30';
    dotColor = 'bg-[#7D1C24]';
  } else if (norm === 'IN PROGRESS') {
    // Subtle amber/antique bronze
    styles = 'bg-[#8F6612]/10 text-[#8F6612] border-[#8F6612]/30';
    dotColor = 'bg-[#8F6612]';
  } else if (norm === 'RESOLVED') {
    // Subtle deep emerald green
    styles = 'bg-[#2A5A3B]/10 text-[#2A5A3B] border-[#2A5A3B]/30';
    dotColor = 'bg-[#2A5A3B]';
  } else if (norm === 'CLOSED') {
    // Elegant slate grey / muted charcoal
    styles = 'bg-charcoal/10 text-charcoal border-charcoal/30';
    dotColor = 'bg-charcoal';
  }

  return (
    <span className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-sm text-xs font-semibold uppercase tracking-wider border ${styles}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`}></span>
      <span>{norm}</span>
    </span>
  );
};

export const SeverityBadge = ({ severity }) => {
  const s = severity || 'Medium';

  let color = 'bg-cream text-charcoal border-gold/40';
  if (s === 'Critical') {
    color = 'bg-burgundy text-cream border-gold/60';
  } else if (s === 'High') {
    color = 'bg-burgundy/15 text-burgundy border-burgundy/40';
  } else if (s === 'Medium') {
    color = 'bg-gold/20 text-[#685327] border-gold/50';
  } else if (s === 'Low') {
    color = 'bg-ivory text-espresso/80 border-gold/30';
  }

  return (
    <span className={`inline-block px-2 py-0.5 rounded-sm text-[11px] font-medium border ${color}`}>
      {s}
    </span>
  );
};
