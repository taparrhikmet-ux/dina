export type PaymentMethod =
  | 'Espèces'
  | 'Carte bancaire'
  | 'Paiement mobile'
  | 'Chèque'
  | 'Virement';

export type PriceTier = 'Détail' | 'Semi-Gros' | 'Gros' | 'Super Gros';

export type DocumentType =
  | 'Devis'
  | 'BC'
  | 'BL'
  | 'Facture'
  | 'Facture de Route'
  | 'Avoir';

export const DOCUMENT_PREFIXES: Record<string, string> = {
  Sale: 'VTE-',
  Purchase: 'ACH-',
  Devis: 'DEV-',
  BC: 'BC-',
  BL: 'BL-',
  Facture: 'FAC-',
  'Facture de Route': 'FR-',
  Avoir: 'AV-',
  Recipe: 'REC-',
  ProductionOrder: 'OP-',
};

/**
 * Format numeric amount as Algerian Dinar: e.g. "1 250,00 DA"
 */
export function formatDA(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const fixed = Math.abs(safe).toFixed(2);
  const [intPart, decPart] = fixed.split('.');
  const spaced = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const sign = safe < 0 ? '-' : '';
  return `${sign}${spaced},${decPart} DA`;
}

/**
 * 2025 Algerian Timbre Fiscal Scale (applied only on Espèces cash payments when enabled):
 * - 0 – 30 000 DA: 1 DA per 100 DA
 * - 30 001 – 100 000 DA: 1.5 DA per 100 DA
 * - > 100 000 DA: 2 DA per 100 DA
 * - Exempt (0 DA) for Carte bancaire, Paiement mobile, Chèque, Virement
 */
export function calculateTimbreFiscal(
  amountBeforeTimbre: number,
  paymentMethod: PaymentMethod | string,
  timbreEnabled = true
): number {
  if (!timbreEnabled) return 0;
  if (paymentMethod !== 'Espèces') return 0;
  if (!Number.isFinite(amountBeforeTimbre) || amountBeforeTimbre <= 0) return 0;

  const tranches = Math.ceil(amountBeforeTimbre / 100);
  if (amountBeforeTimbre <= 30000) {
    return Number((tranches * 1).toFixed(2));
  }
  if (amountBeforeTimbre <= 100000) {
    return Number((tranches * 1.5).toFixed(2));
  }
  return Number((tranches * 2).toFixed(2));
}

export interface CartLineInput {
  quantity: number;
  unitPrice: number;
  discountPercent?: number;
  tvaRate: number;
  isGift?: boolean;
}

export interface CartTotals {
  subtotalHT: number;
  lineDiscountTotal: number;
  globalDiscountAmount: number;
  netHT: number;
  tvaTotal: number;
  timbreFiscal: number;
  totalTTC: number;
}

export function calculateCartTotals(
  items: CartLineInput[],
  globalDiscountPercent = 0,
  paymentMethod: PaymentMethod | string = 'Espèces',
  timbreEnabled = true
): CartTotals {
  let grossHT = 0;
  let lineDiscountTotal = 0;
  let netBeforeGlobalHT = 0;
  const lineBases: { netHT: number; tvaRate: number }[] = [];

  for (const item of items) {
    const qty = Math.max(0, item.quantity);
    if (item.isGift || qty === 0) continue;
    const lineGross = qty * Math.max(0, item.unitPrice);
    const discPct = Math.min(100, Math.max(0, item.discountPercent ?? 0));
    const lineDisc = (lineGross * discPct) / 100;
    const lineNet = lineGross - lineDisc;
    grossHT += lineGross;
    lineDiscountTotal += lineDisc;
    netBeforeGlobalHT += lineNet;
    lineBases.push({ netHT: lineNet, tvaRate: item.tvaRate });
  }

  const clampedGlobalPct = Math.min(100, Math.max(0, globalDiscountPercent));
  const globalDiscountAmount = (netBeforeGlobalHT * clampedGlobalPct) / 100;
  const discountFactor = 1 - clampedGlobalPct / 100;
  const netHT = netBeforeGlobalHT - globalDiscountAmount;

  let tvaTotal = 0;
  for (const lb of lineBases) {
    tvaTotal += (lb.netHT * discountFactor * lb.tvaRate) / 100;
  }

  const beforeTimbre = netHT + tvaTotal;
  const timbreFiscal = calculateTimbreFiscal(beforeTimbre, paymentMethod, timbreEnabled);
  const totalTTC = beforeTimbre + timbreFiscal;

  return {
    subtotalHT: Number(grossHT.toFixed(2)),
    lineDiscountTotal: Number(lineDiscountTotal.toFixed(2)),
    globalDiscountAmount: Number(globalDiscountAmount.toFixed(2)),
    netHT: Number(netHT.toFixed(2)),
    tvaTotal: Number(tvaTotal.toFixed(2)),
    timbreFiscal: Number(timbreFiscal.toFixed(2)),
    totalTTC: Number(totalTTC.toFixed(2)),
  };
}

/**
 * Weighted Average Unit Cost (CUMP - Coût Unitaire Moyen Pondéré)
 */
export function computeNewCump(
  currentStock: number,
  currentCump: number,
  incomingQty: number,
  incomingUnitCost: number
): number {
  const safeOldStock = Math.max(0, currentStock);
  const safeInQty = Math.max(0, incomingQty);
  const totalQty = safeOldStock + safeInQty;
  if (totalQty <= 0) return Number(incomingUnitCost.toFixed(2));
  const val = (safeOldStock * currentCump + safeInQty * incomingUnitCost) / totalQty;
  return Number(val.toFixed(2));
}

const UNITS_FR = [
  '',
  'un',
  'deux',
  'trois',
  'quatre',
  'cinq',
  'six',
  'sept',
  'huit',
  'neuf',
  'dix',
  'onze',
  'douze',
  'treize',
  'quatorze',
  'quinze',
  'seize',
  'dix-sept',
  'dix-huit',
  'dix-neuf',
];

const TENS_FR = [
  '',
  'dix',
  'vingt',
  'trente',
  'quarante',
  'cinquante',
  'soixante',
  'soixante',
  'quatre-vingt',
  'quatre-vingt',
];

function convertBelowThousand(n: number): string {
  if (n === 0) return '';
  const hundreds = Math.floor(n / 100);
  const rem = n % 100;
  let result = '';

  if (hundreds === 1) {
    result = 'cent';
  } else if (hundreds > 1) {
    result = `${UNITS_FR[hundreds]} cent${rem === 0 ? 's' : ''}`;
  }

  if (rem > 0) {
    if (result) result += ' ';
    if (rem < 20) {
      result += UNITS_FR[rem];
    } else {
      const ten = Math.floor(rem / 10);
      const unit = rem % 10;
      if (ten === 7 || ten === 9) {
        const sub = 10 + unit;
        const joiner = unit === 1 && ten === 7 ? ' et ' : '-';
        result += `${TENS_FR[ten]}${joiner}${UNITS_FR[sub]}`;
      } else if (ten === 8) {
        result += unit === 0 ? 'quatre-vingts' : `quatre-vingt-${UNITS_FR[unit]}`;
      } else {
        if (unit === 0) result += TENS_FR[ten];
        else if (unit === 1) result += `${TENS_FR[ten]} et un`;
        else result += `${TENS_FR[ten]}-${UNITS_FR[unit]}`;
      }
    }
  }
  return result.trim();
}

function intToFrenchWords(n: number): string {
  if (n === 0) return 'zéro';
  const parts: string[] = [];
  const millions = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1_000);
  const rest = n % 1_000;

  if (millions > 0) {
    parts.push(
      millions === 1
        ? 'un million'
        : `${convertBelowThousand(millions)} millions`
    );
  }
  if (thousands > 0) {
    parts.push(
      thousands === 1 ? 'mille' : `${convertBelowThousand(thousands)} mille`
    );
  }
  if (rest > 0) {
    parts.push(convertBelowThousand(rest));
  }
  return parts.join(' ').trim();
}

export function amountToFrenchWords(amount: number): string {
  const safe = Math.max(0, Number.isFinite(amount) ? amount : 0);
  const dinars = Math.floor(safe);
  const centimes = Math.round((safe - dinars) * 100);
  const dWords = intToFrenchWords(dinars);
  const capitalized = dWords.charAt(0).toUpperCase() + dWords.slice(1);
  if (centimes > 0) {
    return `${capitalized} Dinars Algériens et ${intToFrenchWords(centimes)} Centimes`;
  }
  return `${capitalized} Dinars Algériens`;
}
