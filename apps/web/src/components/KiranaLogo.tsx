import React from 'react';

export function KiranaLogo({ size = 36 }: { size?: number }) {
  return (
    <img
      src="/images/kirana-app-icon.png"
      alt="Kirana logo"
      width={size}
      height={size}
      className="rounded-md object-cover shrink-0 shadow-sm"
      style={{ width: size, height: size }}
    />
  );
}
