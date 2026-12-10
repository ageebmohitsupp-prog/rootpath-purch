<script lang="ts">
	import LegalDocument from '#lib/components/LegalDocument.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';
	import { LEGAL_LAST_UPDATED, PRIVACY_POLICY } from '#lib/content/companyPages.ts';
</script>

<SeoHead title="سياسة الخصوصية — Rootpath" description="كيف تجمع Rootpath البيانات الشخصية وتستخدمها وتحميها وفق نظام حماية البيانات الشخصية في المملكة." />

<LegalDocument title={PRIVACY_POLICY.title} summary={PRIVACY_POLICY.summary} lastUpdated={LEGAL_LAST_UPDATED} sections={PRIVACY_POLICY.sections} />
