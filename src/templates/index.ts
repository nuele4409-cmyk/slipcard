import { FREE_TIER } from '@/config';

/**
 * Document themes. One definition drives both renderers: the React Native
 * card (PNG export) and the HTML document (PDF export).
 *
 * v2: the paper is always white. A theme only tints the 3px accent bar along
 * the top edge, the merchant emblem / monogram and the selected swatch.
 * Values mirror the Figma "Receipt Template" variable modes.
 */
export type ReceiptTemplate = {
  id: TemplateId;
  name: string;
  /** Brand accent: top bar, emblem, monogram. */
  accent: string;
  /** Picker swatch. */
  swatch: string;
  ink: string;
  muted: string;
  rule: string;
  stampPaid: string;
  stampUnpaid: string;
};

export type TemplateId = 'default' | 'forest' | 'charcoal' | 'terracotta' | 'monochrome';

const base = { ink: '#181715', muted: '#77736B', rule: '#E6E4DD', stampPaid: '#0F7B53', stampUnpaid: '#B26A00' };

export const TEMPLATES: ReceiptTemplate[] = [
  { id: 'default', name: 'Default Light', accent: '#34426A', swatch: '#1F2B4D', ...base },
  { id: 'forest', name: 'Forest Green', accent: '#1E6A55', swatch: '#124E3E', ...base },
  { id: 'charcoal', name: 'Charcoal', accent: '#45423D', swatch: '#2B2A27', ...base },
  { id: 'terracotta', name: 'Terracotta', accent: '#BA5B3D', swatch: '#A3462A', ...base },
  {
    id: 'monochrome',
    name: 'Monochrome',
    accent: '#2B2B2B',
    swatch: '#0A0A0A',
    ink: '#0A0A0A',
    muted: '#6B6B6B',
    rule: '#DCDCDC',
    stampPaid: '#0A0A0A',
    stampUnpaid: '#6B6B6B',
  },
];

export function getTemplate(id: string): ReceiptTemplate {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[1];
}

export function isTemplateFree(id: string) {
  return FREE_TIER.freeTemplateIds.includes(id);
}
