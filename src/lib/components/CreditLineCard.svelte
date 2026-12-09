<script lang="ts">
	import type { CreditSummary } from '#lib/server/services/creditService.ts';
	import { formatArabicDate } from '#lib/shared/dates.ts';
	import Money from './Money.svelte';

	interface Props {
		credit: CreditSummary;
		companyName: string;
		nextDueDate: string | null;
	}

	let { credit, companyName, nextDueDate }: Props = $props();

	const ringCircumference = 2 * Math.PI * 52;
	const ringOffset = $derived(ringCircumference * (1 - credit.usedPercent / 100));
</script>

<section class="card card-dark credit-card" aria-label="خط الائتمان">
	<img src="/brand/rootpath-mark.webp" alt="" class="credit-watermark" width="200" height="195" />
	<div class="credit-main">
		<div class="stack credit-text">
			<div>
				<span class="credit-caption">خط الائتمان التجاري</span>
				<strong class="credit-company">{companyName}</strong>
			</div>
			<div>
				<span class="credit-caption">المتاح للطلب الآن</span>
				<div class="credit-available"><Money halalas={credit.availableHalalas} /></div>
				<span class="credit-caption">من حد ائتماني <Money halalas={credit.creditLimitHalalas} rounded /> · آجل {credit.paymentTermDays} يوماً</span>
			</div>
		</div>
		<svg class="credit-ring" width="132" height="132" viewBox="0 0 132 132" aria-hidden="true">
			<circle cx="66" cy="66" r="52" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="12" />
			<circle
				cx="66"
				cy="66"
				r="52"
				fill="none"
				stroke="url(#credit-ring-gradient)"
				stroke-width="12"
				stroke-linecap="round"
				stroke-dasharray={ringCircumference}
				stroke-dashoffset={ringOffset}
				transform="rotate(-90 66 66)"
			/>
			<defs>
				<linearGradient id="credit-ring-gradient" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0%" stop-color="#F2A66E" />
					<stop offset="100%" stop-color="#E8894A" />
				</linearGradient>
			</defs>
			<text x="66" y="64" text-anchor="middle" fill="#fff" font-size="24" font-weight="700" font-family="Inter Variable, sans-serif">{credit.usedPercent}%</text>
			<text x="66" y="84" text-anchor="middle" fill="#B9CBC2" font-size="12">مستخدم</text>
		</svg>
	</div>
	<dl class="credit-stats">
		<div><dt>المستحق</dt><dd><Money halalas={credit.outstandingInvoicesHalalas} rounded /></dd></div>
		<div><dt>محجوز للموافقة</dt><dd><Money halalas={credit.reservedForPendingOrdersHalalas} rounded /></dd></div>
		<div><dt>الاستحقاق القادم</dt><dd>{nextDueDate ? formatArabicDate(nextDueDate) : '—'}</dd></div>
	</dl>
</section>

<style>
	.credit-card {
		display: flex;
		flex-direction: column;
		gap: 22px;
		padding: 26px;
	}
	.credit-watermark {
		position: absolute;
		inset-inline-start: -30px;
		bottom: -40px;
		width: 200px;
		height: auto;
		opacity: 0.06;
		filter: brightness(10);
		pointer-events: none;
	}
	.credit-main {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 20px;
		flex-wrap: wrap;
	}
	.credit-text {
		--stack-gap: 18px;
	}
	.credit-caption {
		display: block;
		font-size: 12.5px;
		color: #b9cbc2;
	}
	.credit-company {
		font-size: 15px;
	}
	.credit-available {
		font-size: clamp(30px, 3.6vw, 40px);
		font-weight: 800;
		line-height: 1.2;
	}
	.credit-stats {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 12px;
		margin: 0;
		padding-top: 18px;
		border-top: 1px solid rgba(255, 255, 255, 0.1);
	}
	.credit-stats dt {
		font-size: 12px;
		color: #b9cbc2;
	}
	.credit-stats dd {
		margin: 2px 0 0;
		font-weight: 700;
		font-size: 15px;
	}
</style>
