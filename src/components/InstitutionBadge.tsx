/**
 * @file InstitutionBadge.tsx
 * @brief Standard Official PENS & MSECT Institution Badge Component
 */

import React from 'react';

const InstitutionBadge: React.FC = () => {
  return (
    <div className="flex items-center justify-center bg-slate-800/70 rounded-xl py-2.5 px-3 gap-4 border border-emerald-800/30 backdrop-blur-sm shadow-inner">
      <img 
        src="/logo-pens.png" 
        alt="PENS Logo" 
        className="h-6 w-auto object-contain block"
        style={{ minWidth: '30px' }}
      />
      <div className="h-4 w-[1px] bg-emerald-800/60" />
      <img 
        src="/logo-msect.png" 
        alt="MSECT Logo" 
        className="h-5 w-auto object-contain block"
        style={{ minWidth: '30px' }}
      />
    </div>
  );
};

export default InstitutionBadge;