import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { CreatorProfile, CurrencyMode } from '../types/kredo';
import {
  formatPdfPrice,
  formatPrice,
  getPublicKitUrl,
  getStartingPackagePrice,
  getTopPlatformStat,
} from './kitExportLogic';

export { formatPrice, getPublicKitUrl, getStartingPackagePrice, getTopPlatformStat };

const CIPHER_OBSIDIAN_PATHS = [
  'M27 5 L8 24 L8 38 L35.4 65.4 L43.3 57.5 L19.2 33.4 L19.2 28.6 L27 20.8 Z',
  'M65 5 L92 5 L80.8 16.2 L69.6 16.2 L38.5 47.3 L30.6 39.4 Z',
  'M80.8 25.4 L80.8 41.2 L27 95 L8 76 L8 62 L17.2 52.8 L25.1 60.7 L19.2 66.6 L19.2 71.4 L27 79.2 Z',
  'M65 95 L48.7 78.7 L56.6 70.8 L69.6 83.8 L80.8 83.8 L92 95 Z',
];

const CIPHER_EMERALD_PATHS = [
  'M27 5 L43.3 21.3 L35.4 29.2 L27 20.8 Z',
  'M92 5 L92 30 L80.8 41.2 L80.8 16.2 Z',
  'M56.6 34.6 L61.4 39.4 L53.5 47.3 L48.7 42.5 Z',
  'M74.7 52.7 L92 70 L92 95 L80.8 83.8 L80.8 74.6 L66.8 60.6 Z',
];

function drawCipherMarkOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  primaryColor = '#111214',
  accentColor = '#0E6B4B'
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 100, size / 100);
  ctx.fillStyle = primaryColor;
  for (const d of CIPHER_OBSIDIAN_PATHS) {
    ctx.fill(new Path2D(d));
  }
  ctx.fillStyle = accentColor;
  for (const d of CIPHER_EMERALD_PATHS) {
    ctx.fill(new Path2D(d));
  }
  ctx.restore();
}

function renderCipherMarkDataUrl(size = 160): string | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  drawCipherMarkOnCanvas(ctx, 0, 0, size, '#111214', '#0E6B4B');
  return c.toDataURL('image/png');
}

export async function generateQrCodeDataUrl(url: string, size = 360): Promise<string> {
  return QRCode.toDataURL(url, {
    width: size,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#09090B',
      light: '#FFFFFF',
    },
  });
}

export async function downloadQrCodePng(creator: CreatorProfile): Promise<void> {
  const targetUrl = getPublicKitUrl(creator.slug);
  const qrDataUrl = await generateQrCodeDataUrl(targetUrl, 640);

  const canvas = document.createElement('canvas');
  canvas.width = 760;
  canvas.height = 920;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    const fallbackLink = document.createElement('a');
    fallbackLink.href = qrDataUrl;
    fallbackLink.download = `kredo-qr-${creator.slug}.png`;
    document.body.appendChild(fallbackLink);
    fallbackLink.click();
    document.body.removeChild(fallbackLink);
    return;
  }

  // Dark Carbon Bento card framing a crisp white scannable QR code
  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.beginPath();
  ctx.roundRect(36, 36, 688, 848, 32);
  ctx.fillStyle = '#131316';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawCipherMarkOnCanvas(ctx, 76, 76, 40, '#FAFAFA', '#00E599');
  ctx.fillStyle = '#FAFAFA';
  ctx.font = '700 32px "Space Grotesk", sans-serif';
  ctx.fillText('Kredo', 130, 108);

  ctx.fillStyle = '#00E599';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('VERIFIED LIVE KIT', 485, 106);

  // Scannable QR white container
  ctx.beginPath();
  ctx.roundRect(110, 150, 540, 540, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to render QR code image'));
    img.src = qrDataUrl;
  });
  ctx.drawImage(qrImg, 140, 180, 480, 480);

  ctx.fillStyle = '#FAFAFA';
  ctx.font = '700 30px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(creator.name.slice(0, 28), 380, 756);

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText(`${creator.handle}  ·  ${creator.bioCode}`, 380, 798);

  ctx.fillStyle = '#00E599';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(`kredo.so/p/${creator.slug}`.slice(0, 46), 380, 842);

  const link = document.createElement('a');
  link.download = `kredo-qr-${creator.slug}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function downloadCreatorKitPdf(
  creator: CreatorProfile,
  currency: CurrencyMode
): Promise<void> {
  const publicUrl = getPublicKitUrl(creator.slug);
  const qrDataUrl = await generateQrCodeDataUrl(publicUrl, 280);
  const starting = getStartingPackagePrice(creator);
  const verifiedCount = creator.channels.filter((c) => c.verified).length;

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = 210;
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  // Crisp ink-friendly white paper surface
  pdf.setFillColor(255, 255, 255);
  pdf.rect(0, 0, 210, 297, 'F');

  // Top dark carbon accent rule
  pdf.setFillColor(9, 9, 11);
  pdf.rect(margin, 12, contentWidth, 1.2, 'F');

  // Editorial masthead with Kredo Cipher Mark
  const cipherPng = renderCipherMarkDataUrl(160);
  if (cipherPng) {
    pdf.addImage(cipherPng, 'PNG', margin, 17.5, 9, 9);
  }

  pdf.setTextColor(17, 18, 20);
  pdf.setFont('times', 'normal');
  pdf.setFontSize(15);
  pdf.text('Kredo', margin + 11.5, 23.8);

  pdf.setTextColor(113, 113, 122);
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(8);
  pdf.text(`EDITORIAL MEDIA KIT  |  BIO-CODE ${creator.bioCode}`, margin + 32, 23.5);

  // Emerald VERIFIED stamp
  const stampX = 132;
  const stampY = 17.5;
  pdf.setFillColor(236, 253, 245);
  pdf.setDrawColor(5, 150, 105);
  pdf.setLineWidth(0.5);
  pdf.roundedRect(stampX, stampY, 32, 8.5, 2, 2, 'FD');
  pdf.setTextColor(5, 150, 105);
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(8.5);
  pdf.text(verifiedCount > 0 ? 'VERIFIED' : 'KREDO KIT', stampX + 16, stampY + 5.6, {
    align: 'center',
  });

  // Scannable QR code in top-right header
  const qrSize = 26;
  const qrX = pageWidth - margin - qrSize;
  const qrY = 17;
  pdf.setDrawColor(228, 228, 231);
  pdf.setLineWidth(0.35);
  pdf.roundedRect(qrX - 1.5, qrY - 1.5, qrSize + 3, qrSize + 8, 2, 2, 'S');
  pdf.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
  pdf.setTextColor(82, 82, 91);
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(6.5);
  pdf.text('SCAN LIVE KIT', qrX + qrSize / 2, qrY + qrSize + 4.2, { align: 'center' });

  // Creator Identity Header (left of QR)
  const identityWidth = contentWidth - qrSize - 10;
  let y = 34;
  pdf.setTextColor(9, 9, 11);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(22);
  pdf.text(creator.name.slice(0, 34), margin, y);

  y += 6.5;
  pdf.setTextColor(63, 63, 70);
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(10);
  const locPart = creator.location ? `  |  ${creator.location}` : '';
  pdf.text(`${creator.handle}${locPart}`.slice(0, 56), margin, y);

  if (creator.niches.length > 0) {
    y += 5;
    pdf.setTextColor(113, 113, 122);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    pdf.text(creator.niches.join('  ·  ').toUpperCase().slice(0, 70), margin, y);
  }

  y += 6.5;
  pdf.setTextColor(39, 39, 42);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  const bioLines = pdf.splitTextToSize(
    creator.bio || 'Verified creator media kit powered by Kredo.',
    identityWidth
  ) as string[];
  pdf.text(bioLines.slice(0, 3), margin, y);
  y += Math.max(2, Math.min(3, bioLines.length)) * 4.5 + 5;

  // 4-Column Summary KPI Strip
  const kpiGap = 3.5;
  const kpiW = (contentWidth - kpiGap * 3) / 4;
  const kpis = [
    { label: 'TOTAL VERIFIED REACH', value: creator.totalReach || '0' },
    { label: 'AVG ENGAGEMENT', value: creator.avgEngagement || '0.0%' },
    { label: 'VERIFIED CHANNELS', value: `${verifiedCount} / ${creator.channels.length}` },
    {
      label: `STARTING RATE (${currency})`,
      value: formatPdfPrice(starting.inr, starting.usd, currency),
    },
  ];

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (kpiW + kpiGap);
    pdf.setFillColor(244, 244, 245);
    pdf.setDrawColor(212, 212, 216);
    pdf.setLineWidth(0.3);
    pdf.roundedRect(x, y, kpiW, 18, 2, 2, 'FD');

    pdf.setTextColor(113, 113, 122);
    pdf.setFont('courier', 'bold');
    pdf.setFontSize(7);
    pdf.text(kpi.label, x + 3, y + 5.5);

    pdf.setTextColor(9, 9, 11);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(13);
    pdf.text(String(kpi.value).slice(0, 14), x + 3, y + 13.5);
  });

  y += 26;

  // Section 1: Verified Platform Metrics
  pdf.setTextColor(9, 9, 11);
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(9);
  pdf.text('VERIFIED PLATFORM METRICS', margin, y);
  y += 3.5;

  const chGap = 4;
  const chCount = Math.max(1, Math.min(3, creator.channels.length));
  const chW = (contentWidth - chGap * (chCount - 1)) / chCount;
  creator.channels.slice(0, 3).forEach((ch, idx) => {
    const x = margin + idx * (chW + chGap);
    pdf.setFillColor(255, 255, 255);
    pdf.setDrawColor(212, 212, 216);
    pdf.setLineWidth(0.35);
    pdf.roundedRect(x, y, chW, 30, 2, 2, 'FD');

    pdf.setTextColor(9, 9, 11);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10.5);
    pdf.text(ch.name, x + 3.5, y + 6.5);

    if (ch.verified) {
      pdf.setTextColor(5, 150, 105);
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(7.5);
      pdf.text('VERIFIED', x + chW - 3.5, y + 6.5, { align: 'right' });
    } else {
      pdf.setTextColor(113, 113, 122);
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(7.5);
      pdf.text('PENDING', x + chW - 3.5, y + 6.5, { align: 'right' });
    }

    pdf.setTextColor(82, 82, 91);
    pdf.setFont('courier', 'normal');
    pdf.setFontSize(8);
    pdf.text((ch.handle || 'Not linked').slice(0, 22), x + 3.5, y + 11.5);

    pdf.setDrawColor(228, 228, 231);
    pdf.line(x + 3.5, y + 14.5, x + chW - 3.5, y + 14.5);

    pdf.setTextColor(113, 113, 122);
    pdf.setFont('courier', 'bold');
    pdf.setFontSize(6.5);
    pdf.text(ch.metric1Label, x + 3.5, y + 19.5);
    pdf.text(ch.metric2Label, x + chW / 2 + 1, y + 19.5);

    pdf.setTextColor(9, 9, 11);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.text(String(ch.metric1Value || '0').slice(0, 10), x + 3.5, y + 25.5);
    pdf.text(String(ch.metric2Value || '0').slice(0, 10), x + chW / 2 + 1, y + 25.5);
  });

  y += 38;

  // Section 2: Collaboration Rate Card
  pdf.setTextColor(9, 9, 11);
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(9);
  pdf.text(`COLLABORATION RATE CARD (${currency})`, margin, y);
  y += 3.5;

  const ratePackages = creator.packages.slice(0, 4);
  if (ratePackages.length === 0) {
    pdf.setFillColor(250, 250, 250);
    pdf.setDrawColor(228, 228, 231);
    pdf.roundedRect(margin, y, contentWidth, 14, 2, 2, 'FD');
    pdf.setTextColor(113, 113, 122);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text('Custom sponsorship rates available on inquiry.', margin + 4, y + 8.5);
    y += 18;
  } else {
    ratePackages.forEach((pkg) => {
      pdf.setFillColor(250, 250, 250);
      pdf.setDrawColor(212, 212, 216);
      pdf.setLineWidth(0.3);
      pdf.roundedRect(margin, y, contentWidth, 14.5, 1.8, 1.8, 'FD');

      pdf.setTextColor(9, 9, 11);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10);
      pdf.text(pkg.title.slice(0, 48), margin + 4, y + 5.8);

      pdf.setTextColor(82, 82, 91);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8.2);
      pdf.text((pkg.description || 'Brand sponsorship deliverable').slice(0, 82), margin + 4, y + 11.2);

      pdf.setTextColor(9, 9, 11);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);
      pdf.text(
        formatPdfPrice(pkg.priceInr, pkg.priceUsd, currency),
        pageWidth - margin - 4,
        y + 8.8,
        { align: 'right' }
      );
      y += 16.5;
    });
  }

  y += 5;

  // Section 3: Audience Snapshot (left) & Featured Case Studies (right)
  const colW = (contentWidth - 6) / 2;
  const rightX = margin + colW + 6;
  const sectionBottomY = y;

  pdf.setTextColor(9, 9, 11);
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(9);
  pdf.text('AUDIENCE SNAPSHOT', margin, sectionBottomY);
  pdf.text(
    creator.caseStudies.length > 0 ? 'FEATURED CASE STUDIES' : 'PARTNERSHIP SUMMARY',
    rightX,
    sectionBottomY
  );

  let leftY = sectionBottomY + 4;
  pdf.setFillColor(255, 255, 255);
  pdf.setDrawColor(212, 212, 216);
  pdf.roundedRect(margin, leftY, colW, 48, 2, 2, 'FD');

  let audY = leftY + 6;
  const locs = creator.audienceLocations.slice(0, 3);
  if (locs.length === 0) {
    pdf.setTextColor(113, 113, 122);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    pdf.text('Audience geography synced via live channels.', margin + 4, audY + 2);
  } else {
    locs.forEach((loc) => {
      pdf.setTextColor(39, 39, 42);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8.5);
      pdf.text(loc.country.slice(0, 20), margin + 4, audY);
      pdf.setFont('courier', 'bold');
      pdf.text(`${loc.percentage}%`, margin + colW - 4, audY, { align: 'right' });

      pdf.setFillColor(228, 228, 231);
      pdf.roundedRect(margin + 4, audY + 1.8, colW - 8, 2.2, 1, 1, 'F');
      pdf.setFillColor(idxColor(loc.highlight));
      const barW = Math.max(2, ((colW - 8) * Math.min(100, Math.max(0, loc.percentage))) / 100);
      pdf.roundedRect(margin + 4, audY + 1.8, barW, 2.2, 1, 1, 'F');
      audY += 9.5;
    });
  }

  if (creator.audienceAges.length > 0) {
    const ageSummary = creator.audienceAges
      .slice(0, 3)
      .map((a) => `${a.range} yrs: ${a.percentage}%`)
      .join('  |  ');
    pdf.setTextColor(82, 82, 91);
    pdf.setFont('courier', 'bold');
    pdf.setFontSize(7.5);
    pdf.text(`AGE SPLIT: ${ageSummary}`.slice(0, 48), margin + 4, leftY + 42.5);
  }

  // Right column: Case Studies or Partnership Readiness
  const rightBoxY = sectionBottomY + 4;
  pdf.setFillColor(255, 255, 255);
  pdf.setDrawColor(212, 212, 216);
  pdf.roundedRect(rightX, rightBoxY, colW, 48, 2, 2, 'FD');

  if (creator.caseStudies.length > 0) {
    let csY = rightBoxY + 6.5;
    creator.caseStudies.slice(0, 2).forEach((cs) => {
      pdf.setTextColor(5, 150, 105);
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(7.5);
      pdf.text(`${cs.brand} (${cs.campaignDate})`.toUpperCase().slice(0, 34), rightX + 4, csY);

      pdf.setTextColor(9, 9, 11);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9.5);
      pdf.text(cs.title.slice(0, 36), rightX + 4, csY + 4.8);

      pdf.setTextColor(63, 63, 70);
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(8);
      pdf.text(`${cs.views}  |  ${cs.ctr}`.slice(0, 38), rightX + 4, csY + 9.5);

      csY += 20;
    });
  } else {
    pdf.setTextColor(9, 9, 11);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.5);
    pdf.text('Direct Brand Briefs Ready', rightX + 4, rightBoxY + 8);
    pdf.setTextColor(82, 82, 91);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    pdf.text(`Typical response: ${creator.responseTime || '< 4 hrs'}`, rightX + 4, rightBoxY + 15);
    pdf.text(`Last synced: ${creator.syncedAgo || 'LIVE'}`, rightX + 4, rightBoxY + 21);
    pdf.text(`Bio-Code token: ${creator.bioCode}`, rightX + 4, rightBoxY + 27);
  }

  // Footer
  pdf.setDrawColor(228, 228, 231);
  pdf.line(margin, 280, pageWidth - margin, 280);
  pdf.setTextColor(82, 82, 91);
  pdf.setFont('courier', 'normal');
  pdf.setFontSize(8);
  pdf.text(`Live Verified Kit: ${publicUrl}`.slice(0, 70), margin, 286);
  pdf.text(`Generated via Kredo`, pageWidth - margin, 286, { align: 'right' });

  pdf.save(`kredo-media-kit-${creator.slug}.pdf`);
}

function idxColor(highlight?: boolean): string {
  return highlight ? '#059669' : '#18181B';
}

export function exportCreatorsCsv(creators: CreatorProfile[], currency: CurrencyMode): void {
  const header = [
    'Name',
    'Handle',
    'Location',
    'Niches',
    'Total Reach',
    'Avg Engagement',
    `Starting Rate (${currency})`,
    'Verified Channels',
    'Kit URL',
  ];
  const rows = creators.map((c) => {
    const start = getStartingPackagePrice(c);
    const verifiedCount = c.channels.filter((ch) => ch.verified).length;
    return [
      c.name,
      c.handle,
      c.location,
      c.niches.join(' | '),
      c.totalReach,
      c.avgEngagement,
      formatPrice(start.inr, start.usd, currency),
      `${verifiedCount}/${c.channels.length}`,
      getPublicKitUrl(c.slug),
    ]
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(',');
  });

  const csv = [header.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'kredo-verified-talent.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Keep alias if anything references older helper name
export const downloadCreatorKitHtmlSummary = downloadCreatorKitPdf;
