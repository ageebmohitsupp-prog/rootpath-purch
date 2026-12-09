/** Arabic labels and badge tones for every status shown in the UI. */

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'brand' | 'neutral';

interface StatusPresentation {
	labelAr: string;
	tone: BadgeTone;
}

export const ORDER_STATUS_PRESENTATION: Record<string, StatusPresentation> = {
	pending_approval: { labelAr: 'بانتظار الموافقة', tone: 'warning' },
	awaiting_payment: { labelAr: 'بانتظار الدفع', tone: 'warning' },
	confirmed: { labelAr: 'مؤكد', tone: 'brand' },
	out_for_delivery: { labelAr: 'قيد التوصيل', tone: 'info' },
	delivered: { labelAr: 'تم التسليم', tone: 'success' },
	rejected: { labelAr: 'مرفوض', tone: 'danger' },
	cancelled: { labelAr: 'ملغي', tone: 'neutral' }
};

export const INVOICE_STATUS_PRESENTATION: Record<string, StatusPresentation> = {
	unpaid: { labelAr: 'مستحقة', tone: 'warning' },
	partially_paid: { labelAr: 'مدفوعة جزئياً', tone: 'info' },
	paid: { labelAr: 'مدفوعة', tone: 'success' },
	void: { labelAr: 'ملغاة', tone: 'neutral' },
	overdue: { labelAr: 'متأخرة', tone: 'danger' }
};

export const PAYMENT_STATUS_PRESENTATION: Record<string, StatusPresentation> = {
	initiated: { labelAr: 'بدأت', tone: 'neutral' },
	pending_review: { labelAr: 'قيد الاعتماد', tone: 'warning' },
	completed: { labelAr: 'مكتملة', tone: 'success' },
	failed: { labelAr: 'فشلت', tone: 'danger' },
	rejected: { labelAr: 'مرفوضة', tone: 'danger' }
};

export const PAYMENT_METHOD_LABELS_AR: Record<string, string> = {
	card_online: 'دفع إلكتروني',
	bank_transfer: 'تحويل بنكي',
	on_account: 'على الحساب (آجل)',
	pay_now: 'دفع فوري'
};

export const ORDER_PROGRESS_STEPS = [
	{ status: 'confirmed', labelAr: 'تم التأكيد' },
	{ status: 'out_for_delivery', labelAr: 'قيد التوصيل' },
	{ status: 'delivered', labelAr: 'تم التسليم' }
] as const;
