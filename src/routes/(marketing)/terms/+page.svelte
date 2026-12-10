<script lang="ts">
	import LegalDocument from '#lib/components/LegalDocument.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';
	import { LEGAL_LAST_UPDATED, TERMS_OF_USE } from '#lib/content/companyPages.ts';
</script>

<SeoHead title="الشروط والأحكام — Rootpath" description="شروط استخدام منصة Rootpath لمشتريات الشركات: الحسابات، والأسعار، والحد الائتماني، والسداد، والتوصيل." />

<LegalDocument title={TERMS_OF_USE.title} summary={TERMS_OF_USE.summary} lastUpdated={LEGAL_LAST_UPDATED} sections={TERMS_OF_USE.sections} />
