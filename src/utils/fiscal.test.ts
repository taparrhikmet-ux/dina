import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDA,
  calculateTimbreFiscal,
  calculateCartTotals,
  computeNewCump,
  amountToFrenchWords,
} from './fiscal';

test('formatDA formats Algerian Dinar with space thousands and comma decimals', () => {
  assert.equal(formatDA(1250), '1 250,00 DA');
  assert.equal(formatDA(0), '0,00 DA');
  assert.equal(formatDA(1250450.5), '1 250 450,50 DA');
});

test('calculateTimbreFiscal applies 2025 Algerian scale only to Espèces', () => {
  // 0 - 30 000 DA: 1 DA per 100 DA
  assert.equal(calculateTimbreFiscal(1000, 'Espèces', true), 10);
  assert.equal(calculateTimbreFiscal(1050, 'Espèces', true), 11);
  assert.equal(calculateTimbreFiscal(30000, 'Espèces', true), 300);

  // 30 001 - 100 000 DA: 1.5 DA per 100 DA
  assert.equal(calculateTimbreFiscal(40000, 'Espèces', true), 600);
  assert.equal(calculateTimbreFiscal(100000, 'Espèces', true), 1500);

  // > 100 000 DA: 2 DA per 100 DA
  assert.equal(calculateTimbreFiscal(120000, 'Espèces', true), 2400);

  // Exempt payment methods
  assert.equal(calculateTimbreFiscal(50000, 'Carte bancaire', true), 0);
  assert.equal(calculateTimbreFiscal(50000, 'Paiement mobile', true), 0);
  assert.equal(calculateTimbreFiscal(50000, 'Chèque', true), 0);
  assert.equal(calculateTimbreFiscal(50000, 'Virement', true), 0);

  // Disabled in settings
  assert.equal(calculateTimbreFiscal(50000, 'Espèces', false), 0);
});

test('calculateCartTotals computes HT, discount, TVA, Timbre and TTC accurately', () => {
  const totals = calculateCartTotals(
    [
      { quantity: 2, unitPrice: 1000, tvaRate: 19 },
      { quantity: 1, unitPrice: 500, tvaRate: 9 },
      { quantity: 1, unitPrice: 300, tvaRate: 19, isGift: true },
    ],
    0,
    'Espèces',
    true
  );

  assert.equal(totals.subtotalHT, 2500);
  assert.equal(totals.netHT, 2500);
  // TVA: 2000 * 19% (380) + 500 * 9% (45) = 425
  assert.equal(totals.tvaTotal, 425);
  // Before timbre: 2925 -> ceil(2925/100)*1 = 30
  assert.equal(totals.timbreFiscal, 30);
  assert.equal(totals.totalTTC, 2955);
});

test('computeNewCump computes weighted average cost accurately', () => {
  assert.equal(computeNewCump(100, 500, 100, 600), 550);
  assert.equal(computeNewCump(0, 0, 50, 420), 420);
});

test('amountToFrenchWords converts numbers to Algerian Dinar legal phrasing', () => {
  assert.equal(
    amountToFrenchWords(1250),
    'Mille deux cent cinquante Dinars Algériens'
  );
  assert.equal(
    amountToFrenchWords(44635.5),
    'Quarante-quatre mille six cent trente-cinq Dinars Algériens et cinquante Centimes'
  );
});
