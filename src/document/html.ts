import { splitMoney } from '@/lib/money';
import type { DocView } from './model';

/**
 * A4 HTML for expo-print, mirroring DocumentCard. Inter and the signature
 * face load from Google Fonts when online; offline the page falls back to the
 * system grotesque and a cursive face, with identical layout.
 */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function money(v: number, currency: string, sign = '') {
  const { main, minor } = splitMoney(v, currency);
  return `${esc(sign + main)}${minor ? `<span class="m">${esc(minor)}</span>` : ''}`;
}

function octagon(r: number, c = 24) {
  return Array.from({ length: 8 }, (_, i) => {
    const a = (Math.PI / 8) * (2 * i + 1);
    return `${(c + r * Math.cos(a)).toFixed(2)},${(c + r * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
}

export function documentHtml(d: DocView): string {
  const t = d.template;
  const statusColor = d.status.tone === 'paid' ? t.stampPaid : d.status.tone === 'overdue' ? '#C0362C' : t.stampUnpaid;
  const logo = d.merchant.logoDataUri
    ? `<img src="${d.merchant.logoDataUri}" alt="" />`
    : `<span class="mono" style="color:${t.accent}">${esc(d.merchant.initials)}</span>`;

  const seal = d.paid
    ? `<div class="seal"><svg width="48" height="48" viewBox="0 0 48 48"><polygon points="${octagon(23.5)}" fill="none" stroke="${t.stampPaid}" stroke-width="1.25"/><polygon points="${octagon(19)}" fill="none" stroke="${t.stampPaid}" stroke-width="0.75" opacity="0.6"/><path d="M17 24.5l4.5 4.5L31 19.5" fill="none" stroke="${t.stampPaid}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg><div class="micro" style="color:${t.stampPaid}">Paid</div></div>`
    : '';

  return `<!doctype html><html><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Mrs+Saint+Delafield&display=swap" rel="stylesheet" />
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Inter, -apple-system, 'Helvetica Neue', Arial, sans-serif; color: ${t.ink}; background: #fff; font-variant-numeric: tabular-nums; -webkit-print-color-adjust: exact; }
  .page { width: 595px; margin: 0 auto; padding: 40px 48px; }
  .card { border: 1px solid ${t.rule}; border-radius: 12px; overflow: hidden; }
  .accent { height: 3px; background: ${t.accent}; }
  .pad { padding: 0 32px; }
  .muted, .m { color: ${t.muted}; }
  .micro { font-size: 10px; line-height: 13px; font-weight: 600; letter-spacing: -.005em; color: ${t.muted}; }
  .small { font-size: 11px; line-height: 16px; color: ${t.muted}; }
  .head { padding: 26px 32px 20px; }
  .id-row { display: flex; align-items: center; gap: 14px; }
  .logo { width: 44px; height: 44px; border-radius: 50%; border: 1px solid ${t.rule}; display: flex; align-items: center; justify-content: center; overflow: hidden; flex: none; }
  .logo img { width: 44px; height: 44px; object-fit: cover; }
  .mono { font-weight: 600; font-size: 15px; }
  .biz { font-weight: 600; font-size: 15px; line-height: 20px; letter-spacing: -.01em; }
  .hr { height: 1px; background: ${t.rule}; margin: 16px 0; }
  .title-row { display: flex; align-items: baseline; justify-content: space-between; }
  .title { font-size: 24px; line-height: 30px; font-weight: 600; letter-spacing: -.02em; }
  .num { font-size: 12px; font-weight: 500; }
  .status { display: flex; align-items: center; gap: 6px; margin-bottom: 18px; }
  .dot { width: 6px; height: 6px; border-radius: 3px; background: ${statusColor}; }
  .meta { display: flex; justify-content: space-between; gap: 16px; margin-bottom: 20px; }
  .meta .v { font-size: 13px; font-weight: 500; line-height: 18px; color: ${t.ink}; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; padding-bottom: 8px; border-bottom: 1px solid ${t.rule}; }
  td { padding: 11px 0; vertical-align: top; font-size: 13px; font-weight: 500; }
  tr + tr td { border-top: 1px solid ${t.rule}; }
  .r { text-align: right; }
  .subs { border-top: 1px solid ${t.rule}; margin-top: 4px; padding: 12px 0 20px; }
  .subs div { display: flex; justify-content: space-between; font-size: 11px; line-height: 18px; color: ${t.muted}; }
  .subs div span:last-child { color: ${t.ink}; }
  .total { display: flex; align-items: center; justify-content: space-between; padding: 20px 32px; border-top: 1px solid ${t.rule}; border-bottom: 1px solid ${t.rule}; }
  .total .amt { font-size: 30px; line-height: 36px; font-weight: 600; letter-spacing: -.025em; }
  .pay { display: flex; justify-content: space-between; gap: 16px; padding: 18px 32px 20px; }
  .pay .row { display: flex; gap: 12px; font-size: 11px; line-height: 18px; }
  .pay .row .k { width: 90px; color: ${t.muted}; }
  .seal { text-align: center; }
  .sign { display: flex; justify-content: space-between; align-items: flex-end; padding: 6px 32px 16px; }
  .sig { font-family: 'Mrs Saint Delafield', 'Snell Roundhand', cursive; font-size: 30px; line-height: 34px; color: ${t.ink}; }
  .sig-line { width: 150px; height: 1px; background: ${t.rule}; margin: 6px 0; }
  .verify { display: flex; align-items: center; gap: 8px; text-align: right; }
  .ring { width: 30px; height: 30px; border-radius: 50%; border: 1px solid ${t.stampPaid}; display: flex; align-items: center; justify-content: center; }
  .foot { display: flex; justify-content: space-between; padding: 12px 32px 14px; border-top: 1px solid ${t.rule}; font-size: 11px; color: ${t.muted}; }
</style></head><body><div class="page"><div class="card">
<div class="accent"></div>
<div class="head">
  <div class="id-row"><div class="logo">${logo}</div><div>
    <div class="biz">${esc(d.merchant.name)}</div>
    ${d.merchant.contact ? `<div class="small">${esc(d.merchant.contact)}</div>` : ''}
    ${d.merchant.taxId ? `<div class="small">${esc(d.merchant.taxId)}</div>` : ''}
  </div></div>
  <div class="hr"></div>
  <div class="title-row"><div class="title">${d.title}</div><div class="num">${esc(d.number)}</div></div>
</div>
<div class="pad">
  <div class="status"><span class="dot"></span><span class="micro" style="color:${statusColor}">${esc(d.status.text)}</span></div>
  <div class="meta">
    <div><div class="micro">${d.client.label}</div><div class="v">${esc(d.client.name)}</div>${d.client.lines.map((l) => `<div class="small">${esc(l)}</div>`).join('')}</div>
    <div class="r"><div class="micro">${d.dates.label}</div><div class="v">${esc(d.dates.value)}</div>${d.dates.detail ? `<div class="small">${esc(d.dates.detail)}</div>` : ''}</div>
  </div>
  <table><thead><tr><th class="micro">Item</th><th class="micro r" style="width:44px">Qty</th><th class="micro r" style="width:120px">Amount</th></tr></thead><tbody>
  ${d.lines
    .map(
      (l) =>
        `<tr><td>${esc(l.description)}${l.note ? `<div class="small">${esc(l.note)}</div>` : ''}</td><td class="r">${esc(l.qty)}</td><td class="r">${money(l.amount, d.currency)}</td></tr>`,
    )
    .join('')}
  </tbody></table>
  <div class="subs">${d.subtotals.map((r) => `<div><span>${esc(r.label)}</span><span>${money(r.amount, d.currency, r.sign)}</span></div>`).join('')}</div>
</div>
<div class="total"><div><div style="font-weight:600;font-size:15px">${d.total.label}</div><div class="micro">${esc(d.currency)}</div></div><div class="amt">${money(d.total.amount, d.currency)}</div></div>
${
  d.payment.rows.length
    ? `<div class="pay"><div><div class="micro" style="margin-bottom:6px">${esc(d.payment.label)}</div>${d.payment.rows
        .map((r) => `<div class="row"><span class="k">${esc(r.key)}</span><span>${esc(r.value)}</span></div>`)
        .join('')}</div>${seal}</div>`
    : ''
}
${
  d.signature
    ? `<div class="sign"><div><div class="sig">${esc(d.signature)}</div><div class="sig-line"></div><div class="micro">Authorised signature</div></div>${
        d.verification
          ? `<div class="verify"><div><div class="micro" style="color:${t.stampPaid}">Verified</div><div class="micro">${esc(d.verification)}</div></div><div class="ring"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${t.stampPaid}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m9 12 2 2 4-4"/></svg></div></div>`
          : ''
      }</div>`
    : ''
}
<div class="foot"><span>Thank you for your business</span>${d.madeWith ? '<span>Made with Slipcard</span>' : ''}</div>
</div></div></body></html>`;
}
