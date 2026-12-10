/**
 * Seeds reference data (categories, starter products) and the first platform admin.
 *
 *   npm run db:seed            → categories, products, admin (from SEED_ADMIN_* env vars)
 *   npm run db:seed -- --demo  → also a demo company with users, orders, invoices and payments
 *
 * Safe to run more than once: existing rows are left untouched.
 */
import { eq } from 'drizzle-orm';
import { database, databaseConnection } from '../src/lib/server/db/client';
import { companies, productCategories, products, users } from '../src/lib/server/db/schema';
import { hashPassword, MINIMUM_PASSWORD_LENGTH } from '../src/lib/server/auth/password';
import { riyalsToHalalas } from '../src/lib/shared/money';

const CATEGORIES = [
	{ slug: 'office', nameAr: 'المستلزمات المكتبية', descriptionAr: 'ورق، أحبار، ملفات وأدوات مكتبية', sortOrder: 1 },
	{ slug: 'cleaning', nameAr: 'مواد النظافة', descriptionAr: 'منظفات ومناديل ومستلزمات العناية', sortOrder: 2 },
	{ slug: 'hospitality', nameAr: 'الضيافة', descriptionAr: 'قهوة ومياه وأكواب ومستلزمات الضيافة', sortOrder: 3 },
	{ slug: 'technology', nameAr: 'الأجهزة والتقنية', descriptionAr: 'شاشات وملحقات وأجهزة مكتبية', sortOrder: 4 },
	{ slug: 'packaging', nameAr: 'التغليف والشحن', descriptionAr: 'كراتين وأشرطة ومواد تغليف', sortOrder: 5 }
] as const;

type CategorySlug = (typeof CATEGORIES)[number]['slug'];

const STARTER_PRODUCTS: { sku: string; nameAr: string; category: CategorySlug; unitLabelAr: string; priceSar: number; listPriceSar: number; isFeatured: boolean }[] = [
	{ sku: 'OF-1001', nameAr: 'ورق تصوير A4 وزن 80 جم', category: 'office', unitLabelAr: 'كرتونة 5 رزم', priceSar: 95, listPriceSar: 112, isFeatured: true },
	{ sku: 'OF-1024', nameAr: 'حبر طابعة ليزر أسود', category: 'office', unitLabelAr: 'قطعة', priceSar: 285, listPriceSar: 329, isFeatured: true },
	{ sku: 'OF-1050', nameAr: 'ملفات أرشيف بلاستيكية', category: 'office', unitLabelAr: 'علبة 10 ملفات', priceSar: 62, listPriceSar: 70, isFeatured: false },
	{ sku: 'CL-2003', nameAr: 'منظف أرضيات مركز 4 لتر', category: 'cleaning', unitLabelAr: 'جالون', priceSar: 38, listPriceSar: 45, isFeatured: true },
	{ sku: 'CL-2011', nameAr: 'مناديل ورقية 200 منديل', category: 'cleaning', unitLabelAr: 'كرتونة 30 علبة', priceSar: 84, listPriceSar: 99, isFeatured: true },
	{ sku: 'CL-2040', nameAr: 'أكياس نفايات صناعية', category: 'cleaning', unitLabelAr: 'رول 50 كيس', priceSar: 46, listPriceSar: 52, isFeatured: false },
	{ sku: 'HS-3002', nameAr: 'قهوة عربية محمصة 1 كجم', category: 'hospitality', unitLabelAr: 'كيس', priceSar: 120, listPriceSar: 140, isFeatured: true },
	{ sku: 'HS-3010', nameAr: 'مياه شرب 330 مل', category: 'hospitality', unitLabelAr: 'كرتونة 40 عبوة', priceSar: 28, listPriceSar: 32, isFeatured: true },
	{ sku: 'HS-3031', nameAr: 'أكواب ورقية 8 أونص', category: 'hospitality', unitLabelAr: 'كرتونة 1000 كوب', priceSar: 155, listPriceSar: 175, isFeatured: false },
	{ sku: 'TC-4007', nameAr: 'شاشة 24 بوصة FHD', category: 'technology', unitLabelAr: 'قطعة', priceSar: 649, listPriceSar: 749, isFeatured: true },
	{ sku: 'TC-4019', nameAr: 'طقم لوحة مفاتيح وفأرة لاسلكي', category: 'technology', unitLabelAr: 'طقم', priceSar: 139, listPriceSar: 165, isFeatured: false },
	{ sku: 'PK-5005', nameAr: 'كرتون شحن مقوى 60×40', category: 'packaging', unitLabelAr: 'حزمة 25 كرتون', priceSar: 110, listPriceSar: 125, isFeatured: true },
	{ sku: 'PK-5012', nameAr: 'شريط لاصق شفاف 48 مم', category: 'packaging', unitLabelAr: 'كرتونة 36 رول', priceSar: 72, listPriceSar: 84, isFeatured: false }
];

async function seedCategoriesAndProducts(): Promise<void> {
	await database.insert(productCategories).values([...CATEGORIES]).onConflictDoNothing();
	const categoryRows = await database.select().from(productCategories);
	const categoryIdBySlug = new Map(categoryRows.map((category) => [category.slug, category.id]));

	await database
		.insert(products)
		.values(
			STARTER_PRODUCTS.map((product) => ({
				sku: product.sku,
				nameAr: product.nameAr,
				categoryId: categoryIdBySlug.get(product.category)!,
				unitLabelAr: product.unitLabelAr,
				unitPriceHalalas: riyalsToHalalas(product.priceSar),
				listPriceHalalas: riyalsToHalalas(product.listPriceSar),
				isFeatured: product.isFeatured
			}))
		)
		.onConflictDoNothing();
	console.log(`✓ ${CATEGORIES.length} categories, ${STARTER_PRODUCTS.length} products`);
}

async function seedPlatformAdmin(): Promise<void> {
	const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
	const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? '';
	if (!adminEmail) {
		console.log('• SEED_ADMIN_EMAIL not set — skipping platform admin');
		return;
	}
	if (adminPassword.length < MINIMUM_PASSWORD_LENGTH) {
		throw new Error(`SEED_ADMIN_PASSWORD must be at least ${MINIMUM_PASSWORD_LENGTH} characters`);
	}
	const [existingAdmin] = await database.select({ id: users.id }).from(users).where(eq(users.email, adminEmail));
	if (existingAdmin) {
		console.log(`• Admin ${adminEmail} already exists`);
		return;
	}
	await database.insert(users).values({
		fullName: 'مدير المنصة',
		email: adminEmail,
		passwordHash: await hashPassword(adminPassword),
		role: 'platform_admin'
	});
	console.log(`✓ Platform admin ${adminEmail}`);
}

async function seedDemoCompany(): Promise<void> {
	const { placeOrderFromCart } = await import('../src/lib/server/services/orderService');
	const { changeCartItemQuantity } = await import('../src/lib/server/services/cartService');

	const demoCommercialRegistration = '1010123456';
	const [existingCompany] = await database
		.select({ id: companies.id })
		.from(companies)
		.where(eq(companies.commercialRegistrationNumber, demoCommercialRegistration));
	if (existingCompany) {
		console.log('• Demo company already exists');
		return;
	}

	const [demoCompany] = await database
		.insert(companies)
		.values({
			legalName: 'شركة النخبة للمقاولات',
			commercialRegistrationNumber: demoCommercialRegistration,
			vatNumber: '310123456700003',
			city: 'الرياض',
			addressLine: 'طريق الملك فهد، حي العليا',
			creditLimitHalalas: riyalsToHalalas(150_000),
			paymentTermDays: 30,
			approvalThresholdHalalas: riyalsToHalalas(20_000)
		})
		.returning();

	const demoPassword = 'Rootpath-Demo-2026';
	const demoPasswordHash = await hashPassword(demoPassword);
	const [buyer] = await database
		.insert(users)
		.values([
			{ companyId: demoCompany.id, fullName: 'أحمد العتيبي', email: 'buyer@demo.rootpath.sa', phone: '+966500000001', passwordHash: demoPasswordHash, role: 'company_buyer' },
			{ companyId: demoCompany.id, fullName: 'سارة القحطاني', email: 'finance@demo.rootpath.sa', phone: '+966500000002', passwordHash: demoPasswordHash, role: 'company_finance' }
		])
		.returning();

	const buyerSession = { ...buyer, companyId: demoCompany.id, companyName: demoCompany.legalName };
	const auditContext = { actor: { id: buyer.id, role: buyer.role }, ipAddress: '127.0.0.1', userAgent: 'seed-script' };
	const productRows = await database.select().from(products);
	const productIdBySku = new Map(productRows.map((product) => [product.sku, product.id]));

	const demoBaskets: [string, number][][] = [
		[['OF-1001', 40], ['HS-3002', 12], ['CL-2011', 10]],
		[['TC-4007', 6], ['TC-4019', 6]],
		[['HS-3010', 60], ['CL-2003', 24], ['PK-5005', 8]]
	];
	for (const basket of demoBaskets) {
		for (const [sku, quantity] of basket) await changeCartItemQuantity(buyer.id, productIdBySku.get(sku)!, quantity, 'set');
		await placeOrderFromCart(buyerSession, { paymentMethod: 'on_account', deliveryAddress: demoCompany.addressLine, purchaseOrderReference: null, notes: null }, auditContext);
	}
	console.log(`✓ Demo company with 3 orders — sign in as buyer@demo.rootpath.sa or finance@demo.rootpath.sa / ${demoPassword}`);
}

await seedCategoriesAndProducts();
await seedPlatformAdmin();
if (process.argv.includes('--demo')) await seedDemoCompany();
await databaseConnection.end();
