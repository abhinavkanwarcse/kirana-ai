'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { QrCode } from 'lucide-react';
import { buildUpiPaymentUri, formatINR } from '@kirana/shared';

interface UpiQrCodeProps {
  upiId: string;
  shopName: string;
  amount: number;
  note?: string;
  size?: number;
}

export function UpiQrCode({
  upiId,
  shopName,
  amount,
  note,
  size = 152,
}: UpiQrCodeProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  const upiUri = buildUpiPaymentUri({ upiId, shopName, amount, note });

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: size * 2,
      margin: 1,
      color: {
        dark: '#053B27',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [upiUri, size]);

  if (!dataUrl || amount <= 0) return null;

  return (
    <div className="rounded-lg border border-outline-variant bg-surface-container-low p-md flex flex-col items-center gap-xs text-center">
      <div className="flex items-center gap-xs text-royal-blue font-label text-label-sm">
        <QrCode className="w-4 h-4" />
        <span>Scan &amp; Pay via any UPI App</span>
      </div>
      <div className="bg-white p-sm rounded-md border border-outline-variant shadow-sm">
        <img
          src={dataUrl}
          alt={`UPI QR Code for ${formatINR(amount)}`}
          width={size}
          height={size}
          style={{ width: size, height: size }}
        />
      </div>
      <p className="font-headline text-title-md text-on-surface tabular-nums">
        {formatINR(amount)}
      </p>
      <p className="font-mono text-mono-sm text-on-surface-variant break-all">
        {upiId}
      </p>
    </div>
  );
}
