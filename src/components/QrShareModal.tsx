import React, { useEffect, useState } from 'react';
import { Copy, Download, QrCode, X } from 'lucide-react';
import { useUi } from '../context/UiContext';
import {
  downloadQrCodePng,
  generateQrCodeDataUrl,
  getPublicKitUrl,
} from '../utils/exportHelpers';
import { KredoHallmark } from './KredoLogo';

export function QrShareModal() {
  const { qrCreator, closeQrModal, pushToast } = useUi();
  const [qrUrl, setQrUrl] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!qrCreator) {
      setQrUrl('');
      return;
    }
    const targetUrl = getPublicKitUrl(qrCreator.slug);
    let active = true;
    generateQrCodeDataUrl(targetUrl, 360)
      .then((dataUrl) => {
        if (active) setQrUrl(dataUrl);
      })
      .catch(() => {
        if (active) setQrUrl('');
      });
    return () => {
      active = false;
    };
  }, [qrCreator]);

  if (!qrCreator) return null;

  const targetUrl = getPublicKitUrl(qrCreator.slug);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      pushToast('Public kit link copied.');
    } catch {
      pushToast(targetUrl, 'info');
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadQrCodePng(qrCreator);
      pushToast('QR card PNG downloaded.');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to generate QR PNG.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#111214]/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <div className="w-full max-w-md assay-card p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <KredoHallmark size={44} verified={qrCreator.channels.some((c) => c.verified)} />
            <div>
              <h2 id="qr-modal-title" className="font-serif text-[26px] leading-none text-[#111214]">
                Scannable Kit QR
              </h2>
              <p className="font-mono text-[11px] text-[#686A70] mt-1">
                {qrCreator.handle} · {qrCreator.bioCode}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeQrModal}
            aria-label="Close QR modal"
            className="min-w-[40px] min-h-[40px] rounded-[10px] border border-[#E6E2D8] flex items-center justify-center text-[#5C5E63] hover:text-[#111214] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="assay-inset p-5 flex flex-col items-center justify-center gap-3">
          {qrUrl ? (
            <div className="p-3 rounded-[12px] bg-[#FFFFFF] border border-[#E6E2D8]">
              <img
                src={qrUrl}
                alt={`QR code for ${qrCreator.name}`}
                className="w-52 h-52 block"
              />
            </div>
          ) : (
            <div className="w-52 h-52 rounded-[12px] bg-[#FFFFFF] border border-[#E6E2D8] flex items-center justify-center">
              <QrCode className="w-10 h-10 text-[#686A70]" />
            </div>
          )}
          <p className="font-mono text-[11px] text-[#5C5E63] break-all text-center">{targetUrl}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] px-4 rounded-[10px] bg-[#FFFFFF] border border-[#D4CEC2] hover:bg-[#F3EFEA] text-[#111214] font-body text-[13px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-4 h-4" />
            Copy URL
          </button>
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownload}
            className="min-h-[44px] px-4 rounded-[10px] bg-[#111214] hover:bg-[#232529] text-[#FAF8F5] font-body text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            {downloading ? 'Saving...' : 'Download PNG'}
          </button>
        </div>
      </div>
    </div>
  );
}
