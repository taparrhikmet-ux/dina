import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { PrismaClient } from '@prisma/client';
import { ensureSeeded } from './prisma/seed';
import {
  calculateCartTotals,
  computeNewCump,
  DOCUMENT_PREFIXES,
} from './src/utils/fiscal';

const prisma = new PrismaClient();
const app = express();
app.use(express.json({ limit: '4mb' }));

function nextRef(prefix: string, count: number): string {
  const year = new Date().getFullYear();
  return `${prefix}${year}-${String(count + 1).padStart(4, '0')}`;
}

// Health & Bootstrap
app.get('/api/bootstrap', async (_req: Request, res: Response) => {
  try {
    const [settings, categories, units, registers, lowStockCount, pendingOrders] =
      await Promise.all([
        prisma.companySettings.findFirst(),
        prisma.category.findMany({ orderBy: { id: 'asc' } }),
        prisma.unit.findMany({ orderBy: { id: 'asc' } }),
        prisma.cashRegister.findMany({ orderBy: { id: 'asc' } }),
        prisma.article.count({ where: { stock: { lte: 15 } } }),
        prisma.productionOrder.count({ where: { status: 'En cours' } }),
      ]);

    const lowStockArticles = await prisma.article.findMany({
      where: { active: true },
      orderBy: { stock: 'asc' },
      take: 20,
    });
    const alerts = lowStockArticles
      .filter((a) => a.stock <= a.minStock)
      .map((a) => ({
        id: `low-${a.id}`,
        title: `Stock faible : ${a.designation}`,
        detail: `${a.stock} restant(s) (seuil min: ${a.minStock})`,
        type: a.stock === 0 ? 'error' : 'warning',
        route: '/stock',
      }));

    res.json({
      settings,
      categories,
      units,
      registers,
      lowStockCount,
      pendingOrders,
      alerts,
    });
  } catch (err) {
    console.error('Bootstrap error:', err);
    res.status(500).json({ error: 'Erreur lors du chargement initial' });
  }
});

// Dashboard Analytics
app.get('/api/dashboard', async (_req: Request, res: Response) => {
  try {
    const [sales, purchases, registers, customers, articles, recentMovements, charges] =
      await Promise.all([
        prisma.sale.findMany({ include: { items: true }, orderBy: { createdAt: 'desc' } }),
        prisma.purchase.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.cashRegister.findMany(),
        prisma.customer.findMany(),
        prisma.article.findMany({ include: { category: true, unit: true } }),
        prisma.stockMovement.findMany({
          include: { article: true },
          orderBy: { createdAt: 'desc' },
          take: 8,
        }),
        prisma.charge.findMany(),
      ]);

    const totalSales = sales.reduce((acc, s) => acc + s.totalTTC, 0);
    const totalPurchases = purchases.reduce((acc, p) => acc + p.totalTTC, 0);
    const totalCash = registers.reduce((acc, r) => acc + r.balance, 0);
    const totalReceivables = customers.reduce((acc, c) => acc + c.currentDebt, 0);
    const totalCharges = charges.reduce((acc, c) => acc + c.amount, 0);

    // 7-day time series
    const chartData: { date: string; label: string; ventes: number; achats: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const isoDay = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' });
      const daySales = sales
        .filter((s) => s.createdAt.toISOString().slice(0, 10) === isoDay)
        .reduce((sum, s) => sum + s.totalTTC, 0);
      const dayPurchases = purchases
        .filter((p) => p.createdAt.toISOString().slice(0, 10) === isoDay)
        .reduce((sum, p) => sum + p.totalTTC, 0);
      chartData.push({
        date: isoDay,
        label,
        ventes: Math.round(daySales),
        achats: Math.round(dayPurchases),
      });
    }

    const lowStock = articles
      .filter((a) => a.stock <= a.minStock)
      .sort((a, b) => a.stock - b.stock)
      .slice(0, 6);

    // Top products by quantity sold
    const productStats = new Map<
      string,
      { reference: string; designation: string; qty: number; revenue: number }
    >();
    for (const s of sales) {
      for (const item of s.items) {
        const cur = productStats.get(item.reference) || {
          reference: item.reference,
          designation: item.designation,
          qty: 0,
          revenue: 0,
        };
        cur.qty += item.quantity;
        cur.revenue += item.totalTTC;
        productStats.set(item.reference, cur);
      }
    }
    const topProducts = Array.from(productStats.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    const recentActivity = [
      ...sales.slice(0, 4).map((s) => ({
        id: `sale-${s.id}`,
        reference: s.reference,
        title: `Vente ${s.reference}`,
        subtitle: `${s.customerName} · ${s.paymentMethod}`,
        amount: s.totalTTC,
        type: 'sale',
        createdAt: s.createdAt,
      })),
      ...purchases.slice(0, 3).map((p) => ({
        id: `pur-${p.id}`,
        reference: p.reference,
        title: `Achat ${p.reference}`,
        subtitle: `${p.supplierName} · ${p.paymentMethod}`,
        amount: p.totalTTC,
        type: 'purchase',
        createdAt: p.createdAt,
      })),
      ...recentMovements.slice(0, 3).map((m) => ({
        id: `mov-${m.id}`,
        reference: m.reference || `MVT-${m.id}`,
        title: `${m.type} stock · ${m.article.designation}`,
        subtitle: `${m.quantity} unités · ${m.reason}`,
        amount: m.quantity * m.unitCost,
        type: 'stock',
        createdAt: m.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 7);

    res.json({
      kpis: {
        totalSales,
        totalPurchases,
        totalCash,
        totalReceivables,
        totalCharges,
        salesCount: sales.length,
        articlesCount: articles.length,
        lowStockCount: lowStock.length,
      },
      chartData,
      lowStock,
      topProducts,
      recentActivity,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Erreur tableau de bord' });
  }
});

// Global Search (Cmd+K)
app.get('/api/search', async (req: Request, res: Response) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ articles: [], customers: [], suppliers: [], sales: [], documents: [] });
  try {
    const [articles, customers, suppliers, sales, documents] = await Promise.all([
      prisma.article.findMany({
        where: {
          OR: [
            { designation: { contains: q } },
            { reference: { contains: q } },
            { barcode: { contains: q } },
          ],
        },
        take: 6,
      }),
      prisma.customer.findMany({
        where: { OR: [{ name: { contains: q } }, { code: { contains: q } }] },
        take: 5,
      }),
      prisma.supplier.findMany({
        where: { OR: [{ name: { contains: q } }, { code: { contains: q } }] },
        take: 5,
      }),
      prisma.sale.findMany({
        where: { OR: [{ reference: { contains: q } }, { customerName: { contains: q } }] },
        take: 5,
      }),
      prisma.document.findMany({
        where: { OR: [{ reference: { contains: q } }, { customerName: { contains: q } }] },
        take: 5,
      }),
    ]);
    res.json({ articles, customers, suppliers, sales, documents });
  } catch {
    res.status(500).json({ error: 'Erreur de recherche' });
  }
});

// Company Settings
app.get('/api/settings', async (_req: Request, res: Response) => {
  const settings = await prisma.companySettings.findFirst();
  res.json(settings);
});

app.put('/api/settings', async (req: Request, res: Response) => {
  try {
    const data = req.body;
    const updated = await prisma.companySettings.update({
      where: { id: 1 },
      data: {
        name: data.name,
        tradeName: data.tradeName,
        legalForm: data.legalForm,
        activity: data.activity,
        address: data.address,
        wilaya: data.wilaya,
        phone: data.phone,
        email: data.email,
        website: data.website ?? '',
        nif: data.nif,
        nis: data.nis,
        rc: data.rc,
        ai: data.ai,
        rib: data.rib,
        tin: data.tin ?? '',
        capitalSocial: Number(data.capitalSocial ?? 0),
        defaultTvaRate: Number(data.defaultTvaRate ?? 19),
        timbreEnabled: Boolean(data.timbreEnabled),
        invoiceFooter: data.invoiceFooter ?? '',
        ticketFooter: data.ticketFooter ?? '',
      },
    });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: 'Impossible de mettre à jour les paramètres' });
  }
});

// Articles & Stock
app.get('/api/articles', async (_req: Request, res: Response) => {
  const articles = await prisma.article.findMany({
    include: { category: true, unit: true },
    orderBy: { id: 'desc' },
  });
  res.json(articles);
});

app.post('/api/articles', async (req: Request, res: Response) => {
  try {
    const b = req.body;
    if (!b.designation || !b.reference) {
      return res.status(400).json({ error: 'Désignation et référence requises' });
    }
    const created = await prisma.article.create({
      data: {
        designation: String(b.designation).trim(),
        designationAr: String(b.designationAr || '').trim(),
        reference: String(b.reference).trim(),
        barcode: String(b.barcode || ''),
        categoryId: b.categoryId ? Number(b.categoryId) : null,
        unitId: b.unitId ? Number(b.unitId) : null,
        unitsPerCarton: Number(b.unitsPerCarton || 1),
        cartonsPerPalette: Number(b.cartonsPerPalette || 1),
        purchasePrice: Number(b.purchasePrice || 0),
        cump: Number(b.cump ?? b.purchasePrice ?? 0),
        salePrice: Number(b.salePrice || 0),
        semiWholesalePrice: Number(b.semiWholesalePrice || b.salePrice || 0),
        wholesalePrice: Number(b.wholesalePrice || b.salePrice || 0),
        superWholesalePrice: Number(b.superWholesalePrice || b.salePrice || 0),
        tvaRate: Number(b.tvaRate ?? 19),
        stock: Number(b.stock || 0),
        minStock: Number(b.minStock || 5),
        lotNumber: String(b.lotNumber || ''),
        expiryDate: String(b.expiryDate || ''),
        isFavorite: Boolean(b.isFavorite),
      },
      include: { category: true, unit: true },
    });

    if (created.stock > 0) {
      await prisma.stockMovement.create({
        data: {
          articleId: created.id,
          type: 'Entrée',
          quantity: created.stock,
          previousStock: 0,
          newStock: created.stock,
          unitCost: created.purchasePrice,
          reference: `INIT-${created.reference}`,
          reason: 'Stock initial à la création',
        },
      });
    }

    res.status(201).json(created);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erreur création article';
    res.status(400).json({ error: message });
  }
});

app.put('/api/articles/:id', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const b = req.body;
    const updated = await prisma.article.update({
      where: { id },
      data: {
        designation: b.designation,
        designationAr: b.designationAr ?? '',
        reference: b.reference,
        barcode: b.barcode ?? '',
        categoryId: b.categoryId ? Number(b.categoryId) : null,
        unitId: b.unitId ? Number(b.unitId) : null,
        unitsPerCarton: Number(b.unitsPerCarton ?? 1),
        cartonsPerPalette: Number(b.cartonsPerPalette ?? 1),
        purchasePrice: Number(b.purchasePrice ?? 0),
        salePrice: Number(b.salePrice ?? 0),
        semiWholesalePrice: Number(b.semiWholesalePrice ?? 0),
        wholesalePrice: Number(b.wholesalePrice ?? 0),
        superWholesalePrice: Number(b.superWholesalePrice ?? 0),
        tvaRate: Number(b.tvaRate ?? 19),
        minStock: Number(b.minStock ?? 5),
        lotNumber: b.lotNumber ?? '',
        expiryDate: b.expiryDate ?? '',
        isFavorite: b.isFavorite !== undefined ? Boolean(b.isFavorite) : undefined,
      },
      include: { category: true, unit: true },
    });
    res.json(updated);
  } catch {
    res.status(400).json({ error: 'Erreur mise à jour article' });
  }
});

app.delete('/api/articles/:id', async (req: Request, res: Response) => {
  try {
    await prisma.article.delete({ where: { id: Number(req.params.id) } });
    res.json({ ok: true });
  } catch {
    res.status(400).json({ error: 'Impossible de supprimer cet article' });
  }
});

app.get('/api/stock/movements', async (_req: Request, res: Response) => {
  const movements = await prisma.stockMovement.findMany({
    include: { article: true },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  res.json(movements);
});

app.post('/api/stock/movement', async (req: Request, res: Response) => {
  try {
    const { articleId, type, quantity, unitCost, reason, warehouseName } = req.body;
    const qty = Number(quantity);
    if (!articleId || !Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ error: 'Article et quantité valide requis' });
    }
    const result = await prisma.$transaction(async (tx) => {
      const article = await tx.article.findUnique({ where: { id: Number(articleId) } });
      if (!article) throw new Error('Article introuvable');
      const prev = article.stock;
      const delta = type === 'Sortie' ? -qty : qty;
      const next = Math.max(0, prev + delta);
      const cost = Number(unitCost ?? article.purchasePrice);
      const newCump =
        type === 'Entrée' ? computeNewCump(prev, article.cump, qty, cost) : article.cump;

      const updatedArticle = await tx.article.update({
        where: { id: article.id },
        data: { stock: next, cump: newCump },
        include: { category: true, unit: true },
      });

      const movement = await tx.stockMovement.create({
        data: {
          articleId: article.id,
          type: type === 'Sortie' ? 'Sortie' : 'Entrée',
          quantity: qty,
          previousStock: prev,
          newStock: next,
          unitCost: cost,
          reference: `MVT-${Date.now().toString().slice(-6)}`,
          reason: reason || (type === 'Sortie' ? 'Sortie manuelle' : 'Entrée manuelle'),
          warehouseName: warehouseName || 'Entrepôt Principal Oued Smar',
        },
        include: { article: true },
      });

      return { article: updatedArticle, movement };
    });

    res.status(201).json(result);
  } catch (err: unknown) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Erreur mouvement stock' });
  }
});

// Customers
app.get('/api/customers', async (_req: Request, res: Response) => {
  const customers = await prisma.customer.findMany({ orderBy: { id: 'asc' } });
  res.json(customers);
});

app.post('/api/customers', async (req: Request, res: Response) => {
  try {
    const b = req.body;
    if (!b.name) return res.status(400).json({ error: 'Nom client requis' });
    const count = await prisma.customer.count();
    const created = await prisma.customer.create({
      data: {
        code: b.code || `CLI-${String(count + 1).padStart(4, '0')}`,
        name: String(b.name).trim(),
        phone: b.phone || '',
        email: b.email || '',
        address: b.address || '',
        wilaya: b.wilaya || '16 - Alger',
        nif: b.nif || '',
        nis: b.nis || '',
        rc: b.rc || '',
        ai: b.ai || '',
        rib: b.rib || '',
        tin: b.tin || '',
        priceTier: b.priceTier || 'Détail',
        initialDebt: Number(b.initialDebt || 0),
        currentDebt: Number(b.initialDebt || 0),
        advanceBalance: Number(b.advanceBalance || 0),
      },
    });
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: 'Erreur création client' });
  }
});

app.put('/api/customers/:id', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const b = req.body;
    const updated = await prisma.customer.update({
      where: { id },
      data: {
        name: b.name,
        phone: b.phone ?? '',
        email: b.email ?? '',
        address: b.address ?? '',
        wilaya: b.wilaya ?? '16 - Alger',
        nif: b.nif ?? '',
        nis: b.nis ?? '',
        rc: b.rc ?? '',
        ai: b.ai ?? '',
        rib: b.rib ?? '',
        tin: b.tin ?? '',
        priceTier: b.priceTier ?? 'Détail',
        advanceBalance: Number(b.advanceBalance ?? 0),
      },
    });
    res.json(updated);
  } catch {
    res.status(400).json({ error: 'Erreur mise à jour client' });
  }
});

app.delete('/api/customers/:id', async (req: Request, res: Response) => {
  try {
    await prisma.customer.delete({ where: { id: Number(req.params.id) } });
    res.json({ ok: true });
  } catch {
    res.status(400).json({ error: 'Impossible de supprimer ce client' });
  }
});

app.post('/api/customers/:id/pay-debt', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const amount = Number(req.body.amount || 0);
    const paymentMethod = req.body.paymentMethod || 'Espèces';
    if (amount <= 0) return res.status(400).json({ error: 'Montant invalide' });

    const updated = await prisma.$transaction(async (tx) => {
      const cust = await tx.customer.findUnique({ where: { id } });
      if (!cust) throw new Error('Client introuvable');
      const nextDebt = Math.max(0, cust.currentDebt - amount);
      const updatedCust = await tx.customer.update({
        where: { id },
        data: { currentDebt: nextDebt },
      });

      const register = await tx.cashRegister.findFirst({ where: { method: paymentMethod } });
      if (register) {
        const nextBal = register.balance + amount;
        await tx.cashRegister.update({
          where: { id: register.id },
          data: { balance: nextBal },
        });
        const count = await tx.cashTransaction.count();
        await tx.cashTransaction.create({
          data: {
            registerId: register.id,
            reference: nextRef('CSH-', count),
            type: 'Entrée',
            category: 'Recouvrement Dette',
            amount,
            balanceAfter: nextBal,
            paymentMethod,
            party: cust.name,
            description: `Règlement dette client ${cust.name}`,
          },
        });
      }
      return updatedCust;
    });
    res.json(updated);
  } catch (err: unknown) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Erreur recouvrement' });
  }
});

// Suppliers
app.get('/api/suppliers', async (_req: Request, res: Response) => {
  const suppliers = await prisma.supplier.findMany({ orderBy: { id: 'asc' } });
  res.json(suppliers);
});

app.post('/api/suppliers', async (req: Request, res: Response) => {
  try {
    const b = req.body;
    if (!b.name) return res.status(400).json({ error: 'Nom fournisseur requis' });
    const count = await prisma.supplier.count();
    const created = await prisma.supplier.create({
      data: {
        code: b.code || `FRN-${String(count + 1).padStart(4, '0')}`,
        name: String(b.name).trim(),
        phone: b.phone || '',
        email: b.email || '',
        address: b.address || '',
        wilaya: b.wilaya || '16 - Alger',
        nif: b.nif || '',
        nis: b.nis || '',
        rc: b.rc || '',
        ai: b.ai || '',
        rib: b.rib || '',
        tin: b.tin || '',
        initialDebt: Number(b.initialDebt || 0),
        currentDebt: Number(b.initialDebt || 0),
        advanceBalance: Number(b.advanceBalance || 0),
      },
    });
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: 'Erreur création fournisseur' });
  }
});

app.put('/api/suppliers/:id', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const b = req.body;
    const updated = await prisma.supplier.update({
      where: { id },
      data: {
        name: b.name,
        phone: b.phone ?? '',
        email: b.email ?? '',
        address: b.address ?? '',
        wilaya: b.wilaya ?? '16 - Alger',
        nif: b.nif ?? '',
        nis: b.nis ?? '',
        rc: b.rc ?? '',
        ai: b.ai ?? '',
        rib: b.rib ?? '',
        tin: b.tin ?? '',
        advanceBalance: Number(b.advanceBalance ?? 0),
      },
    });
    res.json(updated);
  } catch {
    res.status(400).json({ error: 'Erreur mise à jour fournisseur' });
  }
});

app.delete('/api/suppliers/:id', async (req: Request, res: Response) => {
  try {
    await prisma.supplier.delete({ where: { id: Number(req.params.id) } });
    res.json({ ok: true });
  } catch {
    res.status(400).json({ error: 'Impossible de supprimer ce fournisseur' });
  }
});

app.post('/api/suppliers/:id/pay-debt', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const amount = Number(req.body.amount || 0);
    const paymentMethod = req.body.paymentMethod || 'Virement';
    if (amount <= 0) return res.status(400).json({ error: 'Montant invalide' });

    const updated = await prisma.$transaction(async (tx) => {
      const sup = await tx.supplier.findUnique({ where: { id } });
      if (!sup) throw new Error('Fournisseur introuvable');
      const nextDebt = Math.max(0, sup.currentDebt - amount);
      const updatedSup = await tx.supplier.update({
        where: { id },
        data: { currentDebt: nextDebt },
      });

      const register = await tx.cashRegister.findFirst({ where: { method: paymentMethod } });
      if (register) {
        const nextBal = register.balance - amount;
        await tx.cashRegister.update({
          where: { id: register.id },
          data: { balance: nextBal },
        });
        const count = await tx.cashTransaction.count();
        await tx.cashTransaction.create({
          data: {
            registerId: register.id,
            reference: nextRef('CSH-', count),
            type: 'Sortie',
            category: 'Règlement Fournisseur',
            amount,
            balanceAfter: nextBal,
            paymentMethod,
            party: sup.name,
            description: `Paiement dette fournisseur ${sup.name}`,
          },
        });
      }
      return updatedSup;
    });
    res.json(updated);
  } catch (err: unknown) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Erreur paiement' });
  }
});

// Sales & POS Checkout
app.get('/api/sales', async (_req: Request, res: Response) => {
  const sales = await prisma.sale.findMany({
    include: { items: true, customer: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(sales);
});

app.post('/api/sales', async (req: Request, res: Response) => {
  try {
    const {
      customerId,
      customerName,
      items,
      globalDiscountPercent = 0,
      paymentMethod = 'Espèces',
      paidAmount,
      notes = '',
      cashier = 'Administrateur',
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Le panier est vide' });
    }

    const settings = await prisma.companySettings.findFirst();
    const timbreEnabled = settings?.timbreEnabled ?? true;

    const totals = calculateCartTotals(
      items.map((it: { quantity: number; unitPrice: number; discount?: number; tvaRate: number; isGift?: boolean }) => ({
        quantity: Number(it.quantity),
        unitPrice: Number(it.unitPrice),
        discountPercent: Number(it.discount || 0),
        tvaRate: Number(it.tvaRate ?? 19),
        isGift: Boolean(it.isGift),
      })),
      Number(globalDiscountPercent),
      paymentMethod,
      timbreEnabled
    );

    const paid = paidAmount !== undefined ? Number(paidAmount) : totals.totalTTC;
    const change = Math.max(0, Number((paid - totals.totalTTC).toFixed(2)));
    const debtAdded = Math.max(0, Number((totals.totalTTC - paid).toFixed(2)));
    const status = debtAdded > 0.01 ? (paid > 0 ? 'Partielle' : 'Crédit') : 'Payée';

    const createdSale = await prisma.$transaction(async (tx) => {
      const saleCount = await tx.sale.count();
      const reference = nextRef(DOCUMENT_PREFIXES.Sale, saleCount);

      const sale = await tx.sale.create({
        data: {
          reference,
          customerId: customerId ? Number(customerId) : null,
          customerName: customerName || 'Client Comptoir',
          subtotalHT: totals.subtotalHT,
          discountTotal: Number((totals.lineDiscountTotal + totals.globalDiscountAmount).toFixed(2)),
          tvaTotal: totals.tvaTotal,
          timbreFiscal: totals.timbreFiscal,
          totalTTC: totals.totalTTC,
          paidAmount: paid,
          changeAmount: change,
          paymentMethod,
          status,
          notes,
          cashier,
          items: {
            create: items.map((it: {
              articleId?: number;
              designation: string;
              reference: string;
              quantity: number;
              unitPrice: number;
              discount?: number;
              tvaRate: number;
              isGift?: boolean;
            }) => {
              const qty = Number(it.quantity);
              const price = it.isGift ? 0 : Number(it.unitPrice);
              const disc = Number(it.discount || 0);
              const ht = qty * price * (1 - disc / 100);
              const ttc = ht * (1 + Number(it.tvaRate ?? 19) / 100);
              return {
                articleId: it.articleId ? Number(it.articleId) : null,
                designation: it.designation,
                reference: it.reference,
                quantity: qty,
                unitPrice: Number(it.unitPrice),
                discount: disc,
                tvaRate: Number(it.tvaRate ?? 19),
                isGift: Boolean(it.isGift),
                totalHT: Number(ht.toFixed(2)),
                totalTTC: Number(ttc.toFixed(2)),
              };
            }),
          },
        },
        include: { items: true, customer: true },
      });

      // Deduct stock and log StockMovement
      for (const it of items) {
        if (!it.articleId) continue;
        const art = await tx.article.findUnique({ where: { id: Number(it.articleId) } });
        if (!art) continue;
        const prevStock = art.stock;
        const newStock = Math.max(0, prevStock - Number(it.quantity));
        await tx.article.update({
          where: { id: art.id },
          data: { stock: newStock },
        });
        await tx.stockMovement.create({
          data: {
            articleId: art.id,
            type: 'Sortie',
            quantity: Number(it.quantity),
            previousStock: prevStock,
            newStock,
            unitCost: art.cump || art.purchasePrice,
            reference,
            reason: `Vente POS (${customerName || 'Client Comptoir'})`,
          },
        });
      }

      // Credit CashRegister for paid portion
      const cashReceived = Math.min(paid, totals.totalTTC);
      if (cashReceived > 0) {
        const reg = await tx.cashRegister.findFirst({ where: { method: paymentMethod } });
        if (reg) {
          const nextBal = Number((reg.balance + cashReceived).toFixed(2));
          await tx.cashRegister.update({
            where: { id: reg.id },
            data: { balance: nextBal },
          });
          const txCount = await tx.cashTransaction.count();
          await tx.cashTransaction.create({
            data: {
              registerId: reg.id,
              reference: nextRef('CSH-', txCount),
              type: 'Entrée',
              category: 'Vente POS',
              amount: cashReceived,
              balanceAfter: nextBal,
              paymentMethod,
              party: customerName || 'Client Comptoir',
              description: `Encaissement ${reference}`,
              user: cashier,
            },
          });
        }
      }

      // Add debt to customer if unpaid balance exists
      if (debtAdded > 0.01 && customerId) {
        await tx.customer.update({
          where: { id: Number(customerId) },
          data: { currentDebt: { increment: debtAdded } },
        });
      }

      return sale;
    });

    res.status(201).json(createdSale);
  } catch (err) {
    console.error('Sale error:', err);
    res.status(400).json({ error: 'Erreur lors de la validation de la vente' });
  }
});

// Purchases
app.get('/api/purchases', async (_req: Request, res: Response) => {
  const purchases = await prisma.purchase.findMany({
    include: { items: true, supplier: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(purchases);
});

app.post('/api/purchases', async (req: Request, res: Response) => {
  try {
    const { supplierId, supplierName, items, paymentMethod = 'Virement', paidAmount, notes = '' } =
      req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Ajoutez au moins un article' });
    }

    let sub = 0;
    let tva = 0;
    const itemRows = items.map((it: {
      articleId?: number;
      designation: string;
      reference: string;
      quantity: number;
      unitCost: number;
      tvaRate: number;
    }) => {
      const qty = Number(it.quantity);
      const cost = Number(it.unitCost);
      const rate = Number(it.tvaRate ?? 19);
      const ht = qty * cost;
      const itemTva = (ht * rate) / 100;
      sub += ht;
      tva += itemTva;
      return {
        articleId: it.articleId ? Number(it.articleId) : null,
        designation: it.designation,
        reference: it.reference,
        quantity: qty,
        unitCost: cost,
        tvaRate: rate,
        totalHT: Number(ht.toFixed(2)),
        totalTTC: Number((ht + itemTva).toFixed(2)),
      };
    });
    const totalTTC = Number((sub + tva).toFixed(2));
    const paid = paidAmount !== undefined ? Number(paidAmount) : totalTTC;
    const debtAdded = Math.max(0, Number((totalTTC - paid).toFixed(2)));

    const created = await prisma.$transaction(async (tx) => {
      const count = await tx.purchase.count();
      const reference = nextRef(DOCUMENT_PREFIXES.Purchase, count);

      const purchase = await tx.purchase.create({
        data: {
          reference,
          supplierId: supplierId ? Number(supplierId) : null,
          supplierName: supplierName || 'Fournisseur Divers',
          subtotalHT: Number(sub.toFixed(2)),
          tvaTotal: Number(tva.toFixed(2)),
          timbreFiscal: 0,
          totalTTC,
          paidAmount: paid,
          paymentMethod,
          status: debtAdded > 0.01 ? 'Partielle' : 'Reçue',
          notes,
          items: { create: itemRows },
        },
        include: { items: true, supplier: true },
      });

      for (const it of itemRows) {
        if (!it.articleId) continue;
        const art = await tx.article.findUnique({ where: { id: it.articleId } });
        if (!art) continue;
        const prev = art.stock;
        const next = prev + it.quantity;
        const newCump = computeNewCump(prev, art.cump, it.quantity, it.unitCost);
        await tx.article.update({
          where: { id: art.id },
          data: { stock: next, purchasePrice: it.unitCost, cump: newCump },
        });
        await tx.stockMovement.create({
          data: {
            articleId: art.id,
            type: 'Entrée',
            quantity: it.quantity,
            previousStock: prev,
            newStock: next,
            unitCost: it.unitCost,
            reference,
            reason: `Achat ${supplierName}`,
          },
        });
      }

      if (paid > 0) {
        const reg = await tx.cashRegister.findFirst({ where: { method: paymentMethod } });
        if (reg) {
          const nextBal = Number((reg.balance - paid).toFixed(2));
          await tx.cashRegister.update({
            where: { id: reg.id },
            data: { balance: nextBal },
          });
          const txCount = await tx.cashTransaction.count();
          await tx.cashTransaction.create({
            data: {
              registerId: reg.id,
              reference: nextRef('CSH-', txCount),
              type: 'Sortie',
              category: 'Achat Stock',
              amount: paid,
              balanceAfter: nextBal,
              paymentMethod,
              party: supplierName || 'Fournisseur',
              description: `Règlement achat ${reference}`,
            },
          });
        }
      }

      if (debtAdded > 0.01 && supplierId) {
        await tx.supplier.update({
          where: { id: Number(supplierId) },
          data: { currentDebt: { increment: debtAdded } },
        });
      }

      return purchase;
    });

    res.status(201).json(created);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: 'Erreur lors de l’enregistrement de l’achat' });
  }
});

// Commercial Documents (Devis, BC, BL, Facture, Facture de Route, Avoir)
app.get('/api/documents', async (_req: Request, res: Response) => {
  const docs = await prisma.document.findMany({
    include: { items: true, customer: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(docs);
});

app.post('/api/documents', async (req: Request, res: Response) => {
  try {
    const {
      type = 'Facture',
      customerId,
      customerName,
      items,
      paymentMethod = 'Virement',
      dueDate = '',
      notes = '',
      status = 'Validée',
    } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Ajoutez au moins une ligne au document' });
    }

    const settings = await prisma.companySettings.findFirst();
    const totals = calculateCartTotals(
      items.map((it: { quantity: number; unitPrice: number; discount?: number; tvaRate: number }) => ({
        quantity: Number(it.quantity),
        unitPrice: Number(it.unitPrice),
        discountPercent: Number(it.discount || 0),
        tvaRate: Number(it.tvaRate ?? 19),
      })),
      0,
      paymentMethod,
      settings?.timbreEnabled ?? true
    );

    const prefix = DOCUMENT_PREFIXES[type] || 'DOC-';
    const count = await prisma.document.count({ where: { type } });
    const reference = nextRef(prefix, count);

    const doc = await prisma.document.create({
      data: {
        reference,
        type,
        customerId: customerId ? Number(customerId) : null,
        customerName: customerName || 'Client Comptoir',
        subtotalHT: totals.subtotalHT,
        discountTotal: totals.lineDiscountTotal,
        tvaTotal: totals.tvaTotal,
        timbreFiscal: totals.timbreFiscal,
        totalTTC: totals.totalTTC,
        paymentMethod,
        status,
        dueDate,
        notes,
        items: {
          create: items.map((it: {
            articleId?: number;
            designation: string;
            reference: string;
            quantity: number;
            unitPrice: number;
            discount?: number;
            tvaRate: number;
          }) => {
            const qty = Number(it.quantity);
            const price = Number(it.unitPrice);
            const disc = Number(it.discount || 0);
            const ht = qty * price * (1 - disc / 100);
            const ttc = ht * (1 + Number(it.tvaRate ?? 19) / 100);
            return {
              articleId: it.articleId ? Number(it.articleId) : null,
              designation: it.designation,
              reference: it.reference,
              quantity: qty,
              unitPrice: price,
              discount: disc,
              tvaRate: Number(it.tvaRate ?? 19),
              totalHT: Number(ht.toFixed(2)),
              totalTTC: Number(ttc.toFixed(2)),
            };
          }),
        },
      },
      include: { items: true, customer: true },
    });

    res.status(201).json(doc);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: 'Erreur création document' });
  }
});

app.post('/api/documents/:id/convert', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const targetType = String(req.body.targetType || 'Facture');
    const source = await prisma.document.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!source) return res.status(404).json({ error: 'Document introuvable' });

    const prefix = DOCUMENT_PREFIXES[targetType] || 'DOC-';
    const count = await prisma.document.count({ where: { type: targetType } });
    const reference = nextRef(prefix, count);

    const created = await prisma.document.create({
      data: {
        reference,
        type: targetType,
        customerId: source.customerId,
        customerName: source.customerName,
        subtotalHT: source.subtotalHT,
        discountTotal: source.discountTotal,
        tvaTotal: source.tvaTotal,
        timbreFiscal: source.timbreFiscal,
        totalTTC: source.totalTTC,
        paymentMethod: source.paymentMethod,
        status: targetType === 'BL' ? 'Livré' : 'Validée',
        dueDate: source.dueDate,
        notes: source.notes,
        convertedFrom: source.reference,
        items: {
          create: source.items.map((it) => ({
            articleId: it.articleId,
            designation: it.designation,
            reference: it.reference,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            discount: it.discount,
            tvaRate: it.tvaRate,
            totalHT: it.totalHT,
            totalTTC: it.totalTTC,
          })),
        },
      },
      include: { items: true, customer: true },
    });

    await prisma.document.update({
      where: { id: source.id },
      data: { status: 'Converti' },
    });

    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: 'Erreur conversion document' });
  }
});

// Cash Registers & Journal & Charges
app.get('/api/cash', async (_req: Request, res: Response) => {
  const [registers, transactions, sales, charges] = await Promise.all([
    prisma.cashRegister.findMany({ orderBy: { id: 'asc' } }),
    prisma.cashTransaction.findMany({
      include: { register: true },
      orderBy: { createdAt: 'desc' },
      take: 150,
    }),
    prisma.sale.findMany({ include: { items: true } }),
    prisma.charge.findMany({ orderBy: { createdAt: 'desc' } }),
  ]);

  const caHT = sales.reduce((sum, s) => sum + s.subtotalHT, 0);
  // Estimate COGS (CUMP)
  const articles = await prisma.article.findMany();
  const cumpByRef = new Map(articles.map((a) => [a.reference, a.cump || a.purchasePrice]));
  let totalCump = 0;
  for (const s of sales) {
    for (const item of s.items) {
      totalCump += item.quantity * (cumpByRef.get(item.reference) || item.unitPrice * 0.75);
    }
  }
  const grossMargin = caHT - totalCump;
  const totalCharges = charges.reduce((sum, c) => sum + c.amount, 0);
  const netProfit = grossMargin - totalCharges;

  res.json({
    registers,
    transactions,
    charges,
    summary: {
      caHT: Number(caHT.toFixed(2)),
      totalCump: Number(totalCump.toFixed(2)),
      grossMargin: Number(grossMargin.toFixed(2)),
      totalCharges: Number(totalCharges.toFixed(2)),
      netProfit: Number(netProfit.toFixed(2)),
    },
  });
});

app.post('/api/cash/transaction', async (req: Request, res: Response) => {
  try {
    const { type, registerId, targetRegisterId, amount, category, party, description } = req.body;
    const amt = Number(amount);
    if (!registerId || !Number.isFinite(amt) || amt <= 0) {
      return res.status(400).json({ error: 'Caisse et montant valide requis' });
    }

    const result = await prisma.$transaction(async (tx) => {
      const reg = await tx.cashRegister.findUnique({ where: { id: Number(registerId) } });
      if (!reg) throw new Error('Caisse introuvable');
      const count = await tx.cashTransaction.count();

      if (type === 'Transfert') {
        const target = await tx.cashRegister.findUnique({ where: { id: Number(targetRegisterId) } });
        if (!target || target.id === reg.id) throw new Error('Caisse destinataire invalide');

        const nextSrc = Number((reg.balance - amt).toFixed(2));
        const nextDst = Number((target.balance + amt).toFixed(2));
        await tx.cashRegister.update({ where: { id: reg.id }, data: { balance: nextSrc } });
        await tx.cashRegister.update({ where: { id: target.id }, data: { balance: nextDst } });

        const outTx = await tx.cashTransaction.create({
          data: {
            registerId: reg.id,
            reference: nextRef('CSH-', count),
            type: 'Sortie',
            category: 'Transfert Interne',
            amount: amt,
            balanceAfter: nextSrc,
            paymentMethod: reg.method,
            party: target.name,
            description: description || `Transfert vers ${target.name}`,
          },
        });
        await tx.cashTransaction.create({
          data: {
            registerId: target.id,
            reference: nextRef('CSH-', count + 1),
            type: 'Entrée',
            category: 'Transfert Interne',
            amount: amt,
            balanceAfter: nextDst,
            paymentMethod: target.method,
            party: reg.name,
            description: description || `Transfert reçu de ${reg.name}`,
          },
        });
        return outTx;
      }

      const isOut = type === 'Sortie';
      const nextBal = Number((isOut ? reg.balance - amt : reg.balance + amt).toFixed(2));
      await tx.cashRegister.update({ where: { id: reg.id }, data: { balance: nextBal } });
      return tx.cashTransaction.create({
        data: {
          registerId: reg.id,
          reference: nextRef('CSH-', count),
          type: isOut ? 'Sortie' : 'Entrée',
          category: category || (isOut ? 'Dépense' : 'Apport'),
          amount: amt,
          balanceAfter: nextBal,
          paymentMethod: reg.method,
          party: party || '',
          description: description || (isOut ? 'Sortie de caisse' : 'Entrée de caisse'),
        },
      });
    });

    res.status(201).json(result);
  } catch (err: unknown) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Erreur opération caisse' });
  }
});

app.get('/api/charges', async (_req: Request, res: Response) => {
  const charges = await prisma.charge.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(charges);
});

app.post('/api/charges', async (req: Request, res: Response) => {
  try {
    const { category, label, amount, paymentMethod = 'Espèces', date, notes = '' } = req.body;
    const amt = Number(amount);
    if (!label || !Number.isFinite(amt) || amt <= 0) {
      return res.status(400).json({ error: 'Libellé et montant valide requis' });
    }
    const created = await prisma.$transaction(async (tx) => {
      const count = await tx.charge.count();
      const reference = nextRef('CHG-', count);
      const charge = await tx.charge.create({
        data: {
          reference,
          category: category || 'Frais Généraux',
          label,
          amount: amt,
          paymentMethod,
          date: date || new Date().toISOString().slice(0, 10),
          notes,
        },
      });

      const reg = await tx.cashRegister.findFirst({ where: { method: paymentMethod } });
      if (reg) {
        const nextBal = Number((reg.balance - amt).toFixed(2));
        await tx.cashRegister.update({ where: { id: reg.id }, data: { balance: nextBal } });
        const txCount = await tx.cashTransaction.count();
        await tx.cashTransaction.create({
          data: {
            registerId: reg.id,
            reference: nextRef('CSH-', txCount),
            type: 'Sortie',
            category: 'Charge',
            amount: amt,
            balanceAfter: nextBal,
            paymentMethod,
            party: category || 'Charges',
            description: `${label} (${reference})`,
          },
        });
      }
      return charge;
    });
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: 'Erreur création charge' });
  }
});

// Distribution
app.get('/api/distribution', async (_req: Request, res: Response) => {
  const [drivers, warehouses, transfers, routes] = await Promise.all([
    prisma.driver.findMany({ orderBy: { id: 'asc' } }),
    prisma.warehouse.findMany({ orderBy: { id: 'asc' } }),
    prisma.warehouseTransfer.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.deliveryRoute.findMany({ orderBy: { id: 'desc' } }),
  ]);
  res.json({ drivers, warehouses, transfers, routes });
});

app.post('/api/distribution/drivers', async (req: Request, res: Response) => {
  try {
    const b = req.body;
    const count = await prisma.driver.count();
    const created = await prisma.driver.create({
      data: {
        code: `LIV-${String(count + 1).padStart(3, '0')}`,
        name: b.name,
        phone: b.phone || '',
        vehicle: b.vehicle || 'Utilitaire',
        plateNumber: b.plateNumber || '00000-124-16',
        zone: b.zone || 'Alger',
        status: b.status || 'Disponible',
      },
    });
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: 'Erreur ajout livreur' });
  }
});

app.post('/api/distribution/warehouses', async (req: Request, res: Response) => {
  try {
    const b = req.body;
    const count = await prisma.warehouse.count();
    const created = await prisma.warehouse.create({
      data: {
        code: `ENT-${String(count + 1).padStart(2, '0')}`,
        name: b.name,
        address: b.address || '',
        wilaya: b.wilaya || '16 - Alger',
        manager: b.manager || 'Responsable',
        capacity: Number(b.capacity || 1000),
      },
    });
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: 'Erreur ajout entrepôt' });
  }
});

app.post('/api/distribution/transfers', async (req: Request, res: Response) => {
  try {
    const b = req.body;
    const count = await prisma.warehouseTransfer.count();
    const created = await prisma.warehouseTransfer.create({
      data: {
        reference: nextRef('TRF-', count),
        fromWarehouse: b.fromWarehouse,
        toWarehouse: b.toWarehouse,
        articleName: b.articleName,
        quantity: Number(b.quantity || 1),
        status: b.status || 'Complété',
      },
    });
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: 'Erreur transfert' });
  }
});

app.post('/api/distribution/routes', async (req: Request, res: Response) => {
  try {
    const b = req.body;
    const count = await prisma.deliveryRoute.count();
    const created = await prisma.deliveryRoute.create({
      data: {
        reference: nextRef('TRN-', count),
        driverName: b.driverName,
        zone: b.zone,
        stopsCount: Number(b.stopsCount || 5),
        completed: Number(b.completed || 0),
        totalAmount: Number(b.totalAmount || 0),
        status: b.status || 'En cours',
        date: b.date || new Date().toISOString().slice(0, 10),
      },
    });
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: 'Erreur tournée' });
  }
});

// Services
app.get('/api/services', async (_req: Request, res: Response) => {
  const [catalog, schedules] = await Promise.all([
    prisma.serviceItem.findMany({ orderBy: { id: 'asc' } }),
    prisma.serviceSchedule.findMany({ orderBy: { id: 'desc' } }),
  ]);
  res.json({ catalog, schedules });
});

app.post('/api/services/catalog', async (req: Request, res: Response) => {
  try {
    const b = req.body;
    const count = await prisma.serviceItem.count();
    const created = await prisma.serviceItem.create({
      data: {
        code: `SRV-${String(count + 1).padStart(3, '0')}`,
        name: b.name,
        category: b.category || 'Prestation',
        price: Number(b.price || 0),
        durationMin: Number(b.durationMin || 60),
        tvaRate: Number(b.tvaRate ?? 19),
      },
    });
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: 'Erreur création service' });
  }
});

app.post('/api/services/schedules', async (req: Request, res: Response) => {
  try {
    const b = req.body;
    const count = await prisma.serviceSchedule.count();
    const created = await prisma.serviceSchedule.create({
      data: {
        reference: nextRef('PLN-', count),
        serviceName: b.serviceName,
        customerName: b.customerName,
        technician: b.technician || 'Walid Ferhat',
        date: b.date || new Date().toISOString().slice(0, 10),
        time: b.time || '10:00',
        status: b.status || 'Planifié',
        amount: Number(b.amount || 0),
      },
    });
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: 'Erreur planification' });
  }
});

// Production
app.get('/api/production', async (_req: Request, res: Response) => {
  const [recipes, orders, losses] = await Promise.all([
    prisma.productionRecipe.findMany({ orderBy: { id: 'asc' } }),
    prisma.productionOrder.findMany({ include: { recipe: true }, orderBy: { startedAt: 'desc' } }),
    prisma.productionLoss.findMany({ orderBy: { createdAt: 'desc' } }),
  ]);
  res.json({ recipes, orders, losses });
});

app.post('/api/production/recipes', async (req: Request, res: Response) => {
  try {
    const b = req.body;
    const count = await prisma.productionRecipe.count();
    const created = await prisma.productionRecipe.create({
      data: {
        code: `REC-${String(count + 1).padStart(4, '0')}`,
        name: b.name,
        outputProduct: b.outputProduct,
        outputQuantity: Number(b.outputQuantity || 1),
        rawMaterialsJson: JSON.stringify(b.rawMaterials || []),
        laborCost: Number(b.laborCost || 0),
        estimatedCost: Number(b.estimatedCost || 0),
      },
    });
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: 'Erreur création recette' });
  }
});

app.post('/api/production/orders', async (req: Request, res: Response) => {
  try {
    const b = req.body;
    const recipe = await prisma.productionRecipe.findUnique({ where: { id: Number(b.recipeId) } });
    if (!recipe) return res.status(400).json({ error: 'Recette introuvable' });
    const count = await prisma.productionOrder.count();
    const qty = Number(b.quantity || 1);
    const created = await prisma.productionOrder.create({
      data: {
        reference: nextRef('OP-', count),
        recipeId: recipe.id,
        productName: recipe.outputProduct,
        quantity: qty,
        totalCost: Number((recipe.estimatedCost * (qty / Math.max(1, recipe.outputQuantity))).toFixed(2)),
        status: 'En cours',
        operator: b.operator || 'Atelier Conditionnement A',
      },
      include: { recipe: true },
    });
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: 'Erreur lancement ordre de production' });
  }
});

app.put('/api/production/orders/:id/complete', async (req: Request, res: Response) => {
  try {
    const updated = await prisma.productionOrder.update({
      where: { id: Number(req.params.id) },
      data: { status: 'Terminé', completedAt: new Date() },
      include: { recipe: true },
    });
    res.json(updated);
  } catch {
    res.status(400).json({ error: 'Erreur clôture ordre' });
  }
});

app.post('/api/production/losses', async (req: Request, res: Response) => {
  try {
    const b = req.body;
    const count = await prisma.productionLoss.count();
    const qty = Number(b.quantity || 1);
    const unitCost = Number(b.unitCost || 0);
    const created = await prisma.productionLoss.create({
      data: {
        reference: nextRef('PRT-', count),
        orderRef: b.orderRef || 'OP-2026-0001',
        material: b.material,
        quantity: qty,
        unitCost,
        totalLoss: Number((qty * unitCost).toFixed(2)),
        reason: b.reason || 'Rebut fabrication',
      },
    });
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: 'Erreur déclaration perte' });
  }
});

// Returns
app.get('/api/returns', async (_req: Request, res: Response) => {
  const returns = await prisma.productReturn.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(returns);
});

app.post('/api/returns', async (req: Request, res: Response) => {
  try {
    const b = req.body;
    const count = await prisma.productReturn.count();
    const created = await prisma.productReturn.create({
      data: {
        reference: nextRef('RET-', count),
        partyType: b.partyType || 'Client',
        partyName: b.partyName,
        articleName: b.articleName,
        quantity: Number(b.quantity || 1),
        amount: Number(b.amount || 0),
        reason: b.reason || 'Retour marchandise',
        status: 'Validé',
      },
    });
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: 'Erreur création retour' });
  }
});

async function startServer() {
  if (process.env.SEED_DEMO === 'true') {
    await ensureSeeded();
  }

  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output missing');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Trans Stats server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
