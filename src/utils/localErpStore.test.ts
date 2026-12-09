import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LocalErpStore,
  StorageAdapter,
  erpFetch,
  installBrowserCacheFetch,
} from './localErpStore';

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test('new user starts completely blank with Trans Stats defaults and 0 balances', () => {
  const store = new LocalErpStore(createMemoryStorage());
  const boot = store.handleRequest('GET', '/api/bootstrap');
  assert.equal(boot.status, 200);
  const bootData = boot.data as {
    settings: { tradeName: string; name: string };
    registers: { balance: number }[];
    alerts: unknown[];
  };
  assert.equal(bootData.settings.tradeName, 'Trans Stats');
  assert.equal(bootData.settings.name, 'Mon entreprise');
  assert.equal(bootData.registers.length, 5);
  assert.ok(bootData.registers.every((r) => r.balance === 0));
  assert.equal(bootData.alerts.length, 0);

  const dash = store.handleRequest('GET', '/api/dashboard').data as {
    kpis: { totalSales: number; totalPurchases: number; totalCash: number; articlesCount: number };
  };
  assert.equal(dash.kpis.totalSales, 0);
  assert.equal(dash.kpis.totalPurchases, 0);
  assert.equal(dash.kpis.totalCash, 0);
  assert.equal(dash.kpis.articlesCount, 0);
});

test('browser store persists articles, stock movements, POS sales, cash and customer debt', () => {
  const storage = createMemoryStorage();
  const store1 = new LocalErpStore(storage);

  // Create article
  const artRes = store1.handleRequest('POST', '/api/articles', {
    designation: 'Huile Moteur 5W40',
    reference: 'ART-0001',
    purchasePrice: 1000,
    salePrice: 1500,
    tvaRate: 19,
    stock: 10,
  });
  assert.equal(artRes.status, 201);
  const art = artRes.data as { id: number; stock: number; cump: number };
  assert.equal(art.stock, 10);
  assert.equal(art.cump, 1000);

  // Stock entry updates CUMP
  const moveRes = store1.handleRequest('POST', '/api/stock/movement', {
    articleId: art.id,
    type: 'Entrée',
    quantity: 10,
    unitCost: 1200,
    reason: 'Réception test',
  });
  assert.equal(moveRes.status, 201);
  const movedArt = (moveRes.data as { article: { stock: number; cump: number } }).article;
  assert.equal(movedArt.stock, 20);
  assert.equal(movedArt.cump, 1100);

  // Create customer
  const custRes = store1.handleRequest('POST', '/api/customers', {
    name: 'Client Test Alger',
    priceTier: 'Détail',
  });
  assert.equal(custRes.status, 201);
  const cust = custRes.data as { id: number; name: string };

  // Complete partial cash sale (total: 2 * 1500 = 3000 HT + 570 TVA = 3570 + 36 timbre = 3606 TTC)
  const saleRes = store1.handleRequest('POST', '/api/sales', {
    customerId: cust.id,
    customerName: cust.name,
    paymentMethod: 'Espèces',
    paidAmount: 3000,
    items: [
      {
        articleId: art.id,
        designation: 'Huile Moteur 5W40',
        reference: 'ART-0001',
        quantity: 2,
        unitPrice: 1500,
        tvaRate: 19,
      },
    ],
  });
  assert.equal(saleRes.status, 201);
  const sale = saleRes.data as { totalTTC: number; timbreFiscal: number; status: string };
  assert.equal(sale.timbreFiscal, 36);
  assert.equal(sale.totalTTC, 3606);
  assert.equal(sale.status, 'Partielle');

  // Re-instantiate store from same browser storage to verify persistence across reloads
  const store2 = new LocalErpStore(storage);
  const articles = store2.handleRequest('GET', '/api/articles').data as { stock: number }[];
  assert.equal(articles[0].stock, 18);

  const customers = store2.handleRequest('GET', '/api/customers').data as { currentDebt: number }[];
  assert.equal(customers[0].currentDebt, 606);

  const cash = store2.handleRequest('GET', '/api/cash').data as {
    registers: { method: string; balance: number }[];
  };
  const cashReg = cash.registers.find((r) => r.method === 'Espèces');
  assert.equal(cashReg?.balance, 3000);
});

test('document conversion and resetToBlank work cleanly', () => {
  const storage = createMemoryStorage();
  const store = new LocalErpStore(storage);

  const devRes = store.handleRequest('POST', '/api/documents', {
    type: 'Devis',
    customerName: 'Client Alpha',
    paymentMethod: 'Virement',
    items: [{ designation: 'Service Test', reference: 'SRV-01', quantity: 1, unitPrice: 10000, tvaRate: 19 }],
  });
  assert.equal(devRes.status, 201);
  const devis = devRes.data as { id: number; reference: string };
  assert.ok(devis.reference.startsWith('DEV-'));

  const convRes = store.handleRequest('POST', `/api/documents/${devis.id}/convert`, {
    targetType: 'Facture',
  });
  assert.equal(convRes.status, 201);
  const fac = convRes.data as { reference: string; convertedFrom: string };
  assert.ok(fac.reference.startsWith('FAC-'));
  assert.equal(fac.convertedFrom, devis.reference);

  // Reset back to blank
  store.handleRequest('POST', '/api/cache/reset');
  const docs = store.handleRequest('GET', '/api/documents').data as unknown[];
  assert.equal(docs.length, 0);
});

test('installBrowserCacheFetch never throws on getter-only or non-configurable window.fetch and erpFetch works directly', async () => {
  const getterOnlyConfigurable: Record<string, unknown> = {};
  Object.defineProperty(getterOnlyConfigurable, 'fetch', {
    get: () => () => {
      throw new Error('should be shadowed');
    },
    configurable: true,
  });
  assert.doesNotThrow(() => installBrowserCacheFetch(getterOnlyConfigurable));
  assert.equal(typeof getterOnlyConfigurable.fetch, 'function');

  const nonConfigurableGetter: Record<string, unknown> = {};
  Object.defineProperty(nonConfigurableGetter, 'fetch', {
    get: () => () => Promise.resolve(new Response('{}')),
    configurable: false,
  });
  assert.doesNotThrow(() => installBrowserCacheFetch(nonConfigurableGetter));

  const res = await erpFetch('/api/bootstrap');
  assert.equal(res.status, 200);
  const body = (await res.json()) as { settings: { tradeName: string } };
  assert.equal(body.settings.tradeName, 'Trans Stats');
});
