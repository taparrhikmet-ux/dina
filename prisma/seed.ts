import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function ensureSeeded() {
  const existingCompany = await prisma.companySettings.findFirst();
  if (existingCompany) {
    return;
  }

  await prisma.companySettings.create({
    data: {
      id: 1,
      name: 'SARL El-Bahdja Distribution',
      tradeName: 'El-Bahdja Pro',
      legalForm: 'SARL',
      activity: 'Distribution & Commerce de Gros / Produits Industriels et Alimentaires',
      address: 'Zone Industrielle Oued Smar, Lot N° 42, El Harrach',
      wilaya: '16 - Alger',
      phone: '+213 23 85 42 10',
      email: 'contact@elbahdja-dist.dz',
      website: 'https://elbahdja-dist.dz',
      nif: '001616098745123',
      nis: '001616090045812',
      rc: '16/00-1234567B19',
      ai: '16240985412',
      rib: '00500160000012457891',
      tin: 'DZ-16-0987451',
      capitalSocial: 15000000,
      defaultTvaRate: 19,
      timbreEnabled: true,
      currency: 'DA',
      plan: 'FULL',
      trialDaysLeft: 14,
      invoiceFooter: 'Arrêté la présente facture à la somme de :',
      ticketFooter: 'Merci de votre confiance — SARL El-Bahdja Distribution',
    },
  });

  const categories = await Promise.all([
    prisma.category.create({ data: { name: 'Agroalimentaire', nameAr: 'المواد الغذائية', color: '#16a34a' } }),
    prisma.category.create({ data: { name: 'Boissons & Eaux', nameAr: 'المشروبات والمياه', color: '#0ea5e9' } }),
    prisma.category.create({ data: { name: 'Hygiène & Entretien', nameAr: 'النظافة والصيانة', color: '#6d28d9' } }),
    prisma.category.create({ data: { name: 'Électronique & POS', nameAr: 'الإلكترونيات', color: '#3b82f6' } }),
    prisma.category.create({ data: { name: 'Matériaux & Emballage', nameAr: 'التغليف والمواد', color: '#f97316' } }),
  ]);

  const units = await Promise.all([
    prisma.unit.create({ data: { name: 'Pièce', symbol: 'U' } }),
    prisma.unit.create({ data: { name: 'Carton', symbol: 'CTN' } }),
    prisma.unit.create({ data: { name: 'Kilogramme', symbol: 'KG' } }),
    prisma.unit.create({ data: { name: 'Litre', symbol: 'L' } }),
    prisma.unit.create({ data: { name: 'Palette', symbol: 'PAL' } }),
  ]);

  const articlesData = [
    {
      designation: 'Huile Végétale Elio 5L',
      designationAr: 'زيت نباتي إليو 5 لتر',
      reference: 'ART-0001',
      barcode: '6130001000012',
      categoryId: categories[0].id,
      unitId: units[0].id,
      unitsPerCarton: 4,
      cartonsPerPalette: 40,
      purchasePrice: 540,
      cump: 545,
      salePrice: 650,
      semiWholesalePrice: 620,
      wholesalePrice: 590,
      superWholesalePrice: 575,
      tvaRate: 9,
      stock: 185,
      minStock: 30,
      lotNumber: 'LOT-2026-A1',
      expiryDate: '2027-08-15',
      isFavorite: true,
    },
    {
      designation: 'Sucre Cristallisé Cevital 1Kg',
      designationAr: 'سكر مبلور سيفيتال 1 كغ',
      reference: 'ART-0002',
      barcode: '6130001000029',
      categoryId: categories[0].id,
      unitId: units[2].id,
      unitsPerCarton: 20,
      cartonsPerPalette: 50,
      purchasePrice: 82,
      cump: 83,
      salePrice: 105,
      semiWholesalePrice: 98,
      wholesalePrice: 92,
      superWholesalePrice: 88,
      tvaRate: 9,
      stock: 420,
      minStock: 80,
      lotNumber: 'LOT-2026-B4',
      expiryDate: '2028-01-20',
      isFavorite: true,
    },
    {
      designation: 'Eau Minérale Ifri 1.5L (Pack x6)',
      designationAr: 'مياه معدنية إفري 1.5 لتر (حزمة 6)',
      reference: 'ART-0003',
      barcode: '6130002000033',
      categoryId: categories[1].id,
      unitId: units[1].id,
      unitsPerCarton: 6,
      cartonsPerPalette: 84,
      purchasePrice: 155,
      cump: 158,
      salePrice: 210,
      semiWholesalePrice: 195,
      wholesalePrice: 180,
      superWholesalePrice: 170,
      tvaRate: 19,
      stock: 310,
      minStock: 60,
      lotNumber: 'LOT-IF-882',
      expiryDate: '2027-06-30',
      isFavorite: true,
    },
    {
      designation: 'Café Moulu Facto 250g',
      designationAr: 'قهوة مطحونة فاكتو 250 غ',
      reference: 'ART-0004',
      barcode: '6130001000043',
      categoryId: categories[0].id,
      unitId: units[0].id,
      unitsPerCarton: 24,
      cartonsPerPalette: 45,
      purchasePrice: 280,
      cump: 285,
      salePrice: 360,
      semiWholesalePrice: 340,
      wholesalePrice: 320,
      superWholesalePrice: 305,
      tvaRate: 19,
      stock: 14,
      minStock: 25,
      lotNumber: 'LOT-CF-119',
      expiryDate: '2027-03-10',
      isFavorite: true,
    },
    {
      designation: 'Semoule Extra Sim 10Kg',
      designationAr: 'سميد ممتاز سيم 10 كغ',
      reference: 'ART-0005',
      barcode: '6130001000050',
      categoryId: categories[0].id,
      unitId: units[2].id,
      unitsPerCarton: 1,
      cartonsPerPalette: 60,
      purchasePrice: 410,
      cump: 415,
      salePrice: 500,
      semiWholesalePrice: 480,
      wholesalePrice: 460,
      superWholesalePrice: 445,
      tvaRate: 0,
      stock: 96,
      minStock: 20,
      lotNumber: 'LOT-SM-09',
      expiryDate: '2027-04-01',
      isFavorite: false,
    },
    {
      designation: 'Jus Rouiba Orange 1L',
      designationAr: 'عصير رويبة برتقال 1 لتر',
      reference: 'ART-0006',
      barcode: '6130002000064',
      categoryId: categories[1].id,
      unitId: units[3].id,
      unitsPerCarton: 12,
      cartonsPerPalette: 55,
      purchasePrice: 125,
      cump: 128,
      salePrice: 170,
      semiWholesalePrice: 160,
      wholesalePrice: 150,
      superWholesalePrice: 142,
      tvaRate: 19,
      stock: 18,
      minStock: 24,
      lotNumber: 'LOT-RB-402',
      expiryDate: '2027-02-18',
      isFavorite: true,
    },
    {
      designation: 'Détergent Isis Poudre 2.5Kg',
      designationAr: 'مسحوق غسيل إيزيس 2.5 كغ',
      reference: 'ART-0007',
      barcode: '6130003000078',
      categoryId: categories[2].id,
      unitId: units[0].id,
      unitsPerCarton: 6,
      cartonsPerPalette: 36,
      purchasePrice: 520,
      cump: 525,
      salePrice: 680,
      semiWholesalePrice: 640,
      wholesalePrice: 610,
      superWholesalePrice: 580,
      tvaRate: 19,
      stock: 74,
      minStock: 15,
      lotNumber: 'LOT-IS-771',
      expiryDate: '2028-11-01',
      isFavorite: false,
    },
    {
      designation: 'Eau de Javel Bref 2L',
      designationAr: 'ماء جافيل بريف 2 لتر',
      reference: 'ART-0008',
      barcode: '6130003000085',
      categoryId: categories[2].id,
      unitId: units[3].id,
      unitsPerCarton: 12,
      cartonsPerPalette: 40,
      purchasePrice: 95,
      cump: 95,
      salePrice: 135,
      semiWholesalePrice: 125,
      wholesalePrice: 118,
      superWholesalePrice: 110,
      tvaRate: 19,
      stock: 142,
      minStock: 30,
      lotNumber: 'LOT-JV-302',
      expiryDate: '2027-12-30',
      isFavorite: false,
    },
    {
      designation: 'Imprimante Thermique 80mm USB/LAN',
      designationAr: 'طابعة حرارية 80 مم',
      reference: 'ART-0009',
      barcode: '6130004000099',
      categoryId: categories[3].id,
      unitId: units[0].id,
      unitsPerCarton: 1,
      cartonsPerPalette: 20,
      purchasePrice: 13500,
      cump: 13500,
      salePrice: 18500,
      semiWholesalePrice: 17500,
      wholesalePrice: 16500,
      superWholesalePrice: 15800,
      tvaRate: 19,
      stock: 9,
      minStock: 5,
      lotNumber: 'LOT-PR-2026',
      expiryDate: '',
      isFavorite: true,
    },
    {
      designation: 'Douchette Code-Barres 2D Sans Fil',
      designationAr: 'قارئ باركود لاسلكي ثنائي الأبعاد',
      reference: 'ART-0010',
      barcode: '6130004000105',
      categoryId: categories[3].id,
      unitId: units[0].id,
      unitsPerCarton: 1,
      cartonsPerPalette: 30,
      purchasePrice: 6800,
      cump: 6800,
      salePrice: 9800,
      semiWholesalePrice: 9200,
      wholesalePrice: 8600,
      superWholesalePrice: 8200,
      tvaRate: 19,
      stock: 4,
      minStock: 6,
      lotNumber: 'LOT-SC-2026',
      expiryDate: '',
      isFavorite: false,
    },
    {
      designation: 'Rouleau Papier Thermique 80x80mm (Boîte x50)',
      designationAr: 'لفافة ورق حراري 80x80 مم (علبة 50)',
      reference: 'ART-0011',
      barcode: '6130005000119',
      categoryId: categories[4].id,
      unitId: units[1].id,
      unitsPerCarton: 50,
      cartonsPerPalette: 40,
      purchasePrice: 4900,
      cump: 4950,
      salePrice: 6400,
      semiWholesalePrice: 6100,
      wholesalePrice: 5800,
      superWholesalePrice: 5500,
      tvaRate: 19,
      stock: 48,
      minStock: 10,
      lotNumber: 'LOT-TH-511',
      expiryDate: '',
      isFavorite: false,
    },
    {
      designation: 'Film Étirable Palette 50cm (Lot x6)',
      designationAr: 'فيلم تغليف منصات 50 سم',
      reference: 'ART-0012',
      barcode: '6130005000126',
      categoryId: categories[4].id,
      unitId: units[1].id,
      unitsPerCarton: 6,
      cartonsPerPalette: 25,
      purchasePrice: 5400,
      cump: 5400,
      salePrice: 7200,
      semiWholesalePrice: 6900,
      wholesalePrice: 6500,
      superWholesalePrice: 6200,
      tvaRate: 19,
      stock: 22,
      minStock: 8,
      lotNumber: 'LOT-FL-801',
      expiryDate: '',
      isFavorite: false,
    },
    {
      designation: 'Tomate Concentrée Amor Benamor 800g',
      designationAr: 'طماطم مصبرة عمر بن عمر 800 غ',
      reference: 'ART-0013',
      barcode: '6130001000135',
      categoryId: categories[0].id,
      unitId: units[0].id,
      unitsPerCarton: 12,
      cartonsPerPalette: 48,
      purchasePrice: 230,
      cump: 235,
      salePrice: 295,
      semiWholesalePrice: 280,
      wholesalePrice: 265,
      superWholesalePrice: 255,
      tvaRate: 9,
      stock: 210,
      minStock: 36,
      lotNumber: 'LOT-TM-602',
      expiryDate: '2027-10-15',
      isFavorite: true,
    },
    {
      designation: 'Lait UHT Candia Demi-Écrémé 1L',
      designationAr: 'حليب كانديا نصف دسم 1 لتر',
      reference: 'ART-0014',
      barcode: '6130001000142',
      categoryId: categories[0].id,
      unitId: units[3].id,
      unitsPerCarton: 12,
      cartonsPerPalette: 60,
      purchasePrice: 118,
      cump: 120,
      salePrice: 150,
      semiWholesalePrice: 142,
      wholesalePrice: 135,
      superWholesalePrice: 130,
      tvaRate: 0,
      stock: 0,
      minStock: 24,
      lotNumber: 'LOT-CN-012',
      expiryDate: '2027-01-25',
      isFavorite: false,
    },
  ];

  const articles: Awaited<ReturnType<typeof prisma.article.create>>[] = [];
  for (const a of articlesData) {
    articles.push(await prisma.article.create({ data: a }));
  }

  const customers = await Promise.all([
    prisma.customer.create({
      data: {
        code: 'CLI-0001',
        name: 'Client Comptoir',
        phone: '',
        address: 'Vente directe magasin',
        wilaya: '16 - Alger',
        priceTier: 'Détail',
        isDefault: true,
      },
    }),
    prisma.customer.create({
      data: {
        code: 'CLI-0002',
        name: 'SARL Superette El-Amel',
        phone: '0550 42 18 90',
        email: 'achats@elamel-market.dz',
        address: 'Rue Didouche Mourad N° 18, Alger Centre',
        wilaya: '16 - Alger',
        nif: '001916045218963',
        nis: '001916040021456',
        rc: '16/00-9876543B21',
        ai: '16110452189',
        rib: '00400120000456123987',
        priceTier: 'Semi-Gros',
        initialDebt: 45000,
        currentDebt: 68500,
        advanceBalance: 10000,
      },
    }),
    prisma.customer.create({
      data: {
        code: 'CLI-0003',
        name: 'EURL Kouba Hyper Distribution',
        phone: '0661 88 23 11',
        email: 'direction@koubahyper.dz',
        address: 'Cité Jolie Vue, Kouba',
        wilaya: '16 - Alger',
        nif: '002016078541236',
        nis: '002016070012548',
        rc: '16/00-5544332A20',
        ai: '16210785412',
        rib: '00500160000789456123',
        priceTier: 'Gros',
        initialDebt: 120000,
        currentDebt: 142800,
        advanceBalance: 0,
      },
    }),
    prisma.customer.create({
      data: {
        code: 'CLI-0004',
        name: 'SNC Blida Négoce Alimentaire',
        phone: '0770 15 64 32',
        email: 'commandes@blidanegoce.dz',
        address: 'Boulevard Larbi Tebessi, Blida',
        wilaya: '09 - Blida',
        nif: '001809032145698',
        nis: '001809030041258',
        rc: '09/00-3322114B18',
        ai: '09100321456',
        rib: '00200090000123789456',
        priceTier: 'Super Gros',
        initialDebt: 0,
        currentDebt: 24500,
        advanceBalance: 25000,
      },
    }),
    prisma.customer.create({
      data: {
        code: 'CLI-0005',
        name: 'Établissement Tipaza Commerce',
        phone: '0552 91 04 77',
        email: 'tipaza.commerce@gmail.com',
        address: 'Route Nationale N°11, Tipaza',
        wilaya: '42 - Tipaza',
        nif: '002142014785236',
        nis: '002142010036985',
        rc: '42/00-1122998A21',
        ai: '42100147852',
        priceTier: 'Semi-Gros',
        initialDebt: 0,
        currentDebt: 0,
        advanceBalance: 5000,
      },
    }),
  ]);

  const suppliers = await Promise.all([
    prisma.supplier.create({
      data: {
        code: 'FRN-0001',
        name: 'SPA Cevital Agro-Industrie',
        phone: '034 21 56 80',
        email: 'ventes@cevital.com',
        address: 'Nouveau Quai Port de Béjaïa',
        wilaya: '06 - Béjaïa',
        nif: '000006000123456',
        nis: '000006000987654',
        rc: '06/00-0011223B00',
        ai: '06010001234',
        rib: '00100060000999888777',
        initialDebt: 250000,
        currentDebt: 320000,
      },
    }),
    prisma.supplier.create({
      data: {
        code: 'FRN-0002',
        name: 'SARL Ifri Boissons',
        phone: '034 35 12 40',
        email: 'distribution@ifri-dz.com',
        address: 'Zone Industrielle Ighzer Amokrane, Akbou',
        wilaya: '06 - Béjaïa',
        nif: '000406012345678',
        nis: '000406010045678',
        rc: '06/00-4455667B04',
        ai: '06220123456',
        rib: '00300060000444555666',
        initialDebt: 0,
        currentDebt: 85000,
      },
    }),
    prisma.supplier.create({
      data: {
        code: 'FRN-0003',
        name: 'EURL Maghreb Tech & POS',
        phone: '023 70 44 19',
        email: 'b2b@maghrebpos.dz',
        address: 'Zone d’Activité Dar El Beïda',
        wilaya: '16 - Alger',
        nif: '001716065432198',
        nis: '001716060065432',
        rc: '16/00-7788990A17',
        ai: '16240654321',
        rib: '00500160000321654987',
        initialDebt: 0,
        currentDebt: 0,
      },
    }),
  ]);

  const regCash = await prisma.cashRegister.create({
    data: { name: 'Caisse Espèces Principale', method: 'Espèces', balance: 485250, isDefault: true },
  });
  const regCard = await prisma.cashRegister.create({
    data: { name: 'TPE / Carte Bancaire CIB-Edahabia', method: 'Carte bancaire', balance: 214600 },
  });
  const regMobile = await prisma.cashRegister.create({
    data: { name: 'Paiement Mobile (BaridiMob)', method: 'Paiement mobile', balance: 96400 },
  });
  const regCheque = await prisma.cashRegister.create({
    data: { name: 'Portefeuille Chèques', method: 'Chèque', balance: 342000 },
  });
  const regTransfer = await prisma.cashRegister.create({
    data: { name: 'Compte Bancaire BDL (Virements)', method: 'Virement', balance: 1280500 },
  });

  // Create sales across last 7 days for rich AreaChart
  const now = new Date();
  const daysAgo = (d: number) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() - d);
    return dt;
  };

  type SeedArt = typeof articles[number];
  const sampleSales: {
    ref: string;
    days: number;
    cust: typeof customers[number];
    method: string;
    items: [SeedArt, number][];
  }[] = [
    { ref: 'VTE-2026-0001', days: 6, cust: customers[1], method: 'Espèces', items: [[articles[0], 20], [articles[1], 50]] },
    { ref: 'VTE-2026-0002', days: 5, cust: customers[2], method: 'Virement', items: [[articles[2], 60], [articles[6], 25]] },
    { ref: 'VTE-2026-0003', days: 4, cust: customers[0], method: 'Carte bancaire', items: [[articles[8], 2], [articles[10], 3]] },
    { ref: 'VTE-2026-0004', days: 3, cust: customers[3], method: 'Chèque', items: [[articles[0], 45], [articles[12], 80]] },
    { ref: 'VTE-2026-0005', days: 2, cust: customers[1], method: 'Espèces', items: [[articles[3], 30], [articles[5], 40]] },
    { ref: 'VTE-2026-0006', days: 1, cust: customers[4], method: 'Paiement mobile', items: [[articles[7], 35], [articles[11], 5]] },
    { ref: 'VTE-2026-0007', days: 0, cust: customers[2], method: 'Espèces', items: [[articles[0], 30], [articles[2], 40], [articles[9], 2]] },
  ];

  for (const s of sampleSales) {
    let sub = 0;
    let tva = 0;
    const itemRows = s.items.map(([art, qty]) => {
      const ht = art.salePrice * qty;
      const itemTva = (ht * art.tvaRate) / 100;
      sub += ht;
      tva += itemTva;
      return {
        articleId: art.id,
        designation: art.designation,
        reference: art.reference,
        quantity: qty,
        unitPrice: art.salePrice,
        discount: 0,
        tvaRate: art.tvaRate,
        isGift: false,
        totalHT: ht,
        totalTTC: ht + itemTva,
      };
    });
    const beforeTimbre = sub + tva;
    const timbre =
      s.method === 'Espèces'
        ? beforeTimbre <= 30000
          ? Math.ceil(beforeTimbre / 100) * 1
          : beforeTimbre <= 100000
          ? Math.ceil(beforeTimbre / 100) * 1.5
          : Math.ceil(beforeTimbre / 100) * 2
        : 0;
    const totalTTC = beforeTimbre + timbre;

    await prisma.sale.create({
      data: {
        reference: s.ref,
        customerId: s.cust.id,
        customerName: s.cust.name,
        subtotalHT: sub,
        discountTotal: 0,
        tvaTotal: tva,
        timbreFiscal: timbre,
        totalTTC,
        paidAmount: totalTTC,
        changeAmount: 0,
        paymentMethod: s.method,
        status: 'Payée',
        cashier: 'Karim Benali',
        createdAt: daysAgo(s.days),
        items: { create: itemRows },
      },
    });
  }

  // Create purchases across last 7 days
  const samplePurchases: {
    ref: string;
    days: number;
    sup: typeof suppliers[number];
    method: string;
    items: [SeedArt, number][];
  }[] = [
    { ref: 'ACH-2026-0001', days: 6, sup: suppliers[0], method: 'Virement', items: [[articles[0], 100], [articles[1], 200]] },
    { ref: 'ACH-2026-0002', days: 4, sup: suppliers[1], method: 'Chèque', items: [[articles[2], 180], [articles[5], 80]] },
    { ref: 'ACH-2026-0003', days: 2, sup: suppliers[2], method: 'Virement', items: [[articles[8], 5], [articles[9], 4]] },
    { ref: 'ACH-2026-0004', days: 0, sup: suppliers[0], method: 'Espèces', items: [[articles[12], 100]] },
  ];

  for (const p of samplePurchases) {
    let sub = 0;
    let tva = 0;
    const itemRows = p.items.map(([art, qty]) => {
      const ht = art.purchasePrice * qty;
      const itemTva = (ht * art.tvaRate) / 100;
      sub += ht;
      tva += itemTva;
      return {
        articleId: art.id,
        designation: art.designation,
        reference: art.reference,
        quantity: qty,
        unitCost: art.purchasePrice,
        tvaRate: art.tvaRate,
        totalHT: ht,
        totalTTC: ht + itemTva,
      };
    });
    const totalTTC = sub + tva;
    await prisma.purchase.create({
      data: {
        reference: p.ref,
        supplierId: p.sup.id,
        supplierName: p.sup.name,
        subtotalHT: sub,
        tvaTotal: tva,
        timbreFiscal: 0,
        totalTTC,
        paidAmount: totalTTC,
        paymentMethod: p.method,
        status: 'Reçue',
        createdAt: daysAgo(p.days),
        items: { create: itemRows },
      },
    });
  }

  // Commercial Documents
  await prisma.document.create({
    data: {
      reference: 'DEV-2026-0001',
      type: 'Devis',
      customerId: customers[2].id,
      customerName: customers[2].name,
      subtotalHT: 82500,
      discountTotal: 0,
      tvaTotal: 15675,
      timbreFiscal: 0,
      totalTTC: 98175,
      paymentMethod: 'Virement',
      status: 'Envoyé',
      dueDate: '2026-12-30',
      items: {
        create: [
          {
            articleId: articles[8].id,
            designation: articles[8].designation,
            reference: articles[8].reference,
            quantity: 3,
            unitPrice: 18500,
            discount: 0,
            tvaRate: 19,
            totalHT: 55500,
            totalTTC: 66045,
          },
          {
            articleId: articles[9].id,
            designation: articles[9].designation,
            reference: articles[9].reference,
            quantity: 2,
            unitPrice: 9800,
            discount: 0,
            tvaRate: 19,
            totalHT: 19600,
            totalTTC: 23324,
          },
          {
            articleId: articles[10].id,
            designation: articles[10].designation,
            reference: articles[10].reference,
            quantity: 1,
            unitPrice: 6400,
            discount: 0,
            tvaRate: 19,
            totalHT: 6400,
            totalTTC: 7616,
          },
        ],
      },
    },
  });

  await prisma.document.create({
    data: {
      reference: 'FAC-2026-0001',
      type: 'Facture',
      customerId: customers[1].id,
      customerName: customers[1].name,
      subtotalHT: 39250,
      discountTotal: 0,
      tvaTotal: 4725,
      timbreFiscal: 660,
      totalTTC: 44635,
      paymentMethod: 'Espèces',
      status: 'Validée',
      dueDate: '2026-12-20',
      items: {
        create: [
          {
            articleId: articles[0].id,
            designation: articles[0].designation,
            reference: articles[0].reference,
            quantity: 40,
            unitPrice: 650,
            discount: 0,
            tvaRate: 9,
            totalHT: 26000,
            totalTTC: 28340,
          },
          {
            articleId: articles[12].id,
            designation: articles[12].designation,
            reference: articles[12].reference,
            quantity: 45,
            unitPrice: 295,
            discount: 0,
            tvaRate: 9,
            totalHT: 13275,
            totalTTC: 14469.75,
          },
        ],
      },
    },
  });

  await prisma.document.create({
    data: {
      reference: 'BL-2026-0001',
      type: 'BL',
      customerId: customers[3].id,
      customerName: customers[3].name,
      subtotalHT: 31500,
      discountTotal: 0,
      tvaTotal: 5985,
      timbreFiscal: 0,
      totalTTC: 37485,
      paymentMethod: 'Chèque',
      status: 'Livré',
      items: {
        create: [
          {
            articleId: articles[2].id,
            designation: articles[2].designation,
            reference: articles[2].reference,
            quantity: 150,
            unitPrice: 210,
            discount: 0,
            tvaRate: 19,
            totalHT: 31500,
            totalTTC: 37485,
          },
        ],
      },
    },
  });

  // Stock Movements
  await prisma.stockMovement.createMany({
    data: [
      {
        articleId: articles[0].id,
        type: 'Entrée',
        quantity: 100,
        previousStock: 85,
        newStock: 185,
        unitCost: 540,
        reference: 'ACH-2026-0001',
        reason: 'Réapprovisionnement Cevital',
      },
      {
        articleId: articles[3].id,
        type: 'Sortie',
        quantity: 30,
        previousStock: 44,
        newStock: 14,
        unitCost: 285,
        reference: 'VTE-2026-0005',
        reason: 'Vente comptoir / Superette El-Amel',
      },
      {
        articleId: articles[8].id,
        type: 'Entrée',
        quantity: 5,
        previousStock: 4,
        newStock: 9,
        unitCost: 13500,
        reference: 'ACH-2026-0003',
        reason: 'Arrivage matériel POS',
      },
    ],
  });

  // Cash Transactions
  await prisma.cashTransaction.createMany({
    data: [
      {
        registerId: regCash.id,
        reference: 'CSH-2026-0001',
        type: 'Entrée',
        category: 'Vente POS',
        amount: 66910,
        balanceAfter: 485250,
        paymentMethod: 'Espèces',
        party: 'EURL Kouba Hyper Distribution',
        description: 'Encaissement vente VTE-2026-0007 (Timbre inclus)',
        user: 'Karim Benali',
        createdAt: daysAgo(0),
      },
      {
        registerId: regTransfer.id,
        reference: 'CSH-2026-0002',
        type: 'Entrée',
        category: 'Règlement Facture',
        amount: 35224,
        balanceAfter: 1280500,
        paymentMethod: 'Virement',
        party: 'EURL Kouba Hyper Distribution',
        description: 'Virement BDL reçu VTE-2026-0002',
        user: 'Admin',
        createdAt: daysAgo(1),
      },
      {
        registerId: regCash.id,
        reference: 'CSH-2026-0003',
        type: 'Sortie',
        category: 'Charge',
        amount: 18500,
        balanceAfter: 418340,
        paymentMethod: 'Espèces',
        party: 'Station Naftal Oued Smar',
        description: 'Carburant flotte camions livraison',
        user: 'Karim Benali',
        createdAt: daysAgo(2),
      },
      {
        registerId: regCard.id,
        reference: 'CSH-2026-0004',
        type: 'Entrée',
        category: 'TPE CIB',
        amount: 66878,
        balanceAfter: 214600,
        paymentMethod: 'Carte bancaire',
        party: 'Client Comptoir',
        description: 'Paiement TPE matériel POS',
        user: 'Karim Benali',
        createdAt: daysAgo(4),
      },
      {
        registerId: regMobile.id,
        reference: 'CSH-2026-0005',
        type: 'Entrée',
        category: 'BaridiMob',
        amount: 48462.75,
        balanceAfter: 96400,
        paymentMethod: 'Paiement mobile',
        party: 'Établissement Tipaza Commerce',
        description: 'Règlement BaridiMob VTE-2026-0006',
        user: 'Admin',
        createdAt: daysAgo(2),
      },
      {
        registerId: regCheque.id,
        reference: 'CSH-2026-0006',
        type: 'Entrée',
        category: 'Chèque',
        amount: 61909.65,
        balanceAfter: 342000,
        paymentMethod: 'Chèque',
        party: 'SNC Blida Négoce Alimentaire',
        description: 'Chèque CPA N° 4412890',
        user: 'Admin',
        createdAt: daysAgo(3),
      },
    ],
  });

  // Charges
  await prisma.charge.createMany({
    data: [
      {
        reference: 'CHG-2026-0001',
        category: 'Loyer & Locaux',
        label: 'Loyer Dépôt Oued Smar — Décembre',
        amount: 140000,
        paymentMethod: 'Virement',
        date: '2026-12-01',
        notes: 'Bail commercial annuel',
      },
      {
        reference: 'CHG-2026-0002',
        category: 'Salaires & CNAS',
        label: 'Paie Équipe Commerciale & Magasin',
        amount: 385000,
        paymentMethod: 'Virement',
        date: '2026-12-05',
        notes: '6 employés déclarés CNAS',
      },
      {
        reference: 'CHG-2026-0003',
        category: 'Carburant & Transport',
        label: 'Carburant & Péage Camions Distribution',
        amount: 18500,
        paymentMethod: 'Espèces',
        date: '2026-12-06',
        notes: 'Bons Naftal',
      },
      {
        reference: 'CHG-2026-0004',
        category: 'Électricité & Télécom',
        label: 'Facture Sonelgaz & Algérie Télécom Fibre',
        amount: 24300,
        paymentMethod: 'Paiement mobile',
        date: '2026-12-07',
      },
    ],
  });

  // Distribution: Drivers, Warehouses, Transfers, Routes
  await prisma.driver.createMany({
    data: [
      {
        code: 'LIV-001',
        name: 'Yacine Mansouri',
        phone: '0551 34 89 12',
        vehicle: 'Isuzu NPR 3.5T',
        plateNumber: '04521-124-16',
        zone: 'Alger Est (Bab Ezzouar / Rouiba)',
        status: 'En tournée',
        deliveries: 142,
        totalLoaded: 485000,
        lat: 36.7186,
        lng: 3.1842,
      },
      {
        code: 'LIV-002',
        name: 'Sofiane Boudiaf',
        phone: '0662 77 19 45',
        vehicle: 'Hyundai HD65',
        plateNumber: '08912-123-16',
        zone: 'Alger Centre & Kouba',
        status: 'Disponible',
        deliveries: 98,
        totalLoaded: 210000,
        lat: 36.7318,
        lng: 3.0865,
      },
      {
        code: 'LIV-003',
        name: 'Amine Khelifi',
        phone: '0771 90 55 21',
        vehicle: 'Renault Master Fourgon',
        plateNumber: '02344-125-09',
        zone: 'Blida & Tipaza',
        status: 'En tournée',
        deliveries: 116,
        totalLoaded: 362000,
        lat: 36.4702,
        lng: 2.8277,
      },
    ],
  });

  await prisma.warehouse.createMany({
    data: [
      {
        code: 'ENT-01',
        name: 'Entrepôt Principal Oued Smar',
        address: 'ZI Oued Smar Lot 42',
        wilaya: '16 - Alger',
        manager: 'Reda Toumi',
        capacity: 5000,
        isPrimary: true,
      },
      {
        code: 'ENT-02',
        name: 'Dépôt Relais Blida',
        address: 'Zone Industrielle Ben Boulaïd',
        wilaya: '09 - Blida',
        manager: 'Nabil Hamdi',
        capacity: 2200,
        isPrimary: false,
      },
      {
        code: 'ENT-03',
        name: 'Showroom Alger Centre',
        address: 'Rue Hassiba Ben Bouali',
        wilaya: '16 - Alger',
        manager: 'Karim Benali',
        capacity: 600,
        isPrimary: false,
      },
    ],
  });

  await prisma.warehouseTransfer.createMany({
    data: [
      {
        reference: 'TRF-2026-0001',
        fromWarehouse: 'Entrepôt Principal Oued Smar',
        toWarehouse: 'Dépôt Relais Blida',
        articleName: 'Huile Végétale Elio 5L',
        quantity: 60,
        status: 'Complété',
      },
      {
        reference: 'TRF-2026-0002',
        fromWarehouse: 'Entrepôt Principal Oued Smar',
        toWarehouse: 'Showroom Alger Centre',
        articleName: 'Imprimante Thermique 80mm USB/LAN',
        quantity: 4,
        status: 'En transit',
      },
    ],
  });

  await prisma.deliveryRoute.createMany({
    data: [
      {
        reference: 'TRN-2026-0001',
        driverName: 'Yacine Mansouri',
        zone: 'Alger Est — Rouiba / Dar El Beïda',
        stopsCount: 8,
        completed: 5,
        totalAmount: 485000,
        status: 'En cours',
        date: '2026-12-08',
      },
      {
        reference: 'TRN-2026-0002',
        driverName: 'Amine Khelifi',
        zone: 'Blida — Boufarik / Tipaza',
        stopsCount: 6,
        completed: 6,
        totalAmount: 362000,
        status: 'Terminée',
        date: '2026-12-08',
      },
    ],
  });

  // Services
  await prisma.serviceItem.createMany({
    data: [
      {
        code: 'SRV-001',
        name: 'Installation & Paramétrage Caisse POS',
        category: 'Intégration IT',
        price: 12000,
        durationMin: 120,
        tvaRate: 19,
      },
      {
        code: 'SRV-002',
        name: 'Maintenance Matériel & Imprimante Thermique',
        category: 'Maintenance',
        price: 4500,
        durationMin: 60,
        tvaRate: 19,
      },
      {
        code: 'SRV-003',
        name: 'Formation Équipe Gestion Commerciale',
        category: 'Formation',
        price: 25000,
        durationMin: 240,
        tvaRate: 19,
      },
      {
        code: 'SRV-004',
        name: 'Livraison Express Grand Alger',
        category: 'Logistique',
        price: 3500,
        durationMin: 90,
        tvaRate: 19,
      },
    ],
  });

  await prisma.serviceSchedule.createMany({
    data: [
      {
        reference: 'PLN-2026-0001',
        serviceName: 'Installation & Paramétrage Caisse POS',
        customerName: 'SARL Superette El-Amel',
        technician: 'Walid Ferhat',
        date: '2026-12-09',
        time: '10:00',
        status: 'Planifié',
        amount: 14280,
      },
      {
        reference: 'PLN-2026-0002',
        serviceName: 'Formation Équipe Gestion Commerciale',
        customerName: 'EURL Kouba Hyper Distribution',
        technician: 'Samira Meziane',
        date: '2026-12-10',
        time: '14:00',
        status: 'Confirmé',
        amount: 29750,
      },
    ],
  });

  // Production
  const recipe1 = await prisma.productionRecipe.create({
    data: {
      code: 'REC-0001',
      name: 'Pack Petit-Déjeuner Familial',
      outputProduct: 'Coffret Petit-Déjeuner El-Bahdja (Lot x10)',
      outputQuantity: 10,
      rawMaterialsJson: JSON.stringify([
        { name: 'Café Moulu Facto 250g', qty: 10, unit: 'U', cost: 285 },
        { name: 'Sucre Cristallisé Cevital 1Kg', qty: 10, unit: 'KG', cost: 83 },
        { name: 'Lait UHT Candia Demi-Écrémé 1L', qty: 20, unit: 'L', cost: 120 },
      ]),
      laborCost: 1500,
      estimatedCost: 7580,
    },
  });

  const recipe2 = await prisma.productionRecipe.create({
    data: {
      code: 'REC-0002',
      name: 'Kit Hygiène Collectivité',
      outputProduct: 'Kit Nettoyage Pro (Carton)',
      outputQuantity: 5,
      rawMaterialsJson: JSON.stringify([
        { name: 'Détergent Isis Poudre 2.5Kg', qty: 5, unit: 'U', cost: 525 },
        { name: 'Eau de Javel Bref 2L', qty: 10, unit: 'L', cost: 95 },
      ]),
      laborCost: 800,
      estimatedCost: 4375,
    },
  });

  await prisma.productionOrder.createMany({
    data: [
      {
        reference: 'OP-2026-0001',
        recipeId: recipe1.id,
        productName: recipe1.outputProduct,
        quantity: 25,
        totalCost: 18950,
        status: 'Terminé',
        operator: 'Atelier Conditionnement A',
        completedAt: daysAgo(1),
      },
      {
        reference: 'OP-2026-0002',
        recipeId: recipe2.id,
        productName: recipe2.outputProduct,
        quantity: 12,
        totalCost: 10500,
        status: 'En cours',
        operator: 'Atelier Conditionnement B',
      },
    ],
  });

  await prisma.productionLoss.createMany({
    data: [
      {
        reference: 'PRT-2026-0001',
        orderRef: 'OP-2026-0001',
        material: 'Café Moulu Facto 250g',
        quantity: 2,
        unitCost: 285,
        totalLoss: 570,
        reason: 'Emballage déchiré lors du scellage',
      },
    ],
  });

  // Returns
  await prisma.productReturn.createMany({
    data: [
      {
        reference: 'RET-2026-0001',
        partyType: 'Client',
        partyName: 'SARL Superette El-Amel',
        articleName: 'Jus Rouiba Orange 1L',
        quantity: 6,
        amount: 1020,
        reason: 'Carton endommagé pendant le transport',
        status: 'Validé',
      },
    ],
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  ensureSeeded()
    .then(() => {
      console.log('Seed completed successfully');
    })
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
