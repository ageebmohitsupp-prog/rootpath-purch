<!-- Shared layout for long legal pages (privacy policy, terms): table of contents + numbered sections. -->
<script lang="ts">
	import type { LegalSection } from '#lib/content/companyPages.ts';
	import { formatArabicDate } from '#lib/shared/dates.ts';

	interface Props {
		title: string;
		summary: string;
		lastUpdated: string;
		sections: LegalSection[];
	}

	let { title, summary, lastUpdated, sections }: Props = $props();

	const sectionAnchor = (index: number) => `section-${index + 1}`;
</script>

<section class="legal-hero">
	<div class="container narrow">
		<span class="section-eyebrow">Rootpath</span>
		<h1>{title}</h1>
		<p class="legal-summary">{summary}</p>
		<p class="small updated">آخر تحديث: {formatArabicDate(lastUpdated)}</p>
	</div>
</section>

<div class="container narrow legal-layout">
	<nav class="legal-toc" aria-label="محتويات الصفحة">
		<strong>المحتويات</strong>
		<ol>
			{#each sections as section, index (section.heading)}
				<li><a href="#{sectionAnchor(index)}">{section.heading}</a></li>
			{/each}
		</ol>
	</nav>

	<article class="legal-body">
		{#each sections as section, index (section.heading)}
			<section id={sectionAnchor(index)}>
				<h2><span class="number">{index + 1}.</span> {section.heading}</h2>
				{#each section.paragraphs ?? [] as paragraph (paragraph)}
					<p>{paragraph}</p>
				{/each}
				{#if section.items}
					<ul>
						{#each section.items as item (item)}<li>{item}</li>{/each}
					</ul>
				{/if}
			</section>
		{/each}
	</article>
</div>

<style>
	.narrow {
		max-width: 1040px;
	}
	.legal-hero {
		background: var(--color-cream-50);
		border-bottom: 1px solid var(--color-cream-300);
		padding-block: 64px 40px;
	}
	h1 {
		font-size: clamp(30px, 4vw, 44px);
		font-weight: 800;
		margin: 10px 0 12px;
	}
	.legal-summary {
		font-size: 17px;
		color: var(--color-ink-soft);
		max-width: 68ch;
	}
	.updated {
		color: var(--color-muted);
		margin-top: 12px;
	}
	.legal-layout {
		display: grid;
		grid-template-columns: 240px minmax(0, 1fr);
		gap: 48px;
		padding-block: 48px 96px;
		align-items: start;
	}
	.legal-toc {
		position: sticky;
		top: 96px;
		font-size: 14px;
	}
	.legal-toc ol {
		margin: 12px 0 0;
		padding-inline-start: 20px;
		display: grid;
		gap: 8px;
	}
	.legal-toc a {
		color: var(--color-muted);
	}
	.legal-toc a:hover {
		color: var(--color-forest-800);
	}
	.legal-body section {
		scroll-margin-top: 96px;
		padding-bottom: 28px;
		margin-bottom: 28px;
		border-bottom: 1px solid var(--color-cream-200);
	}
	.legal-body h2 {
		font-size: 21px;
		font-weight: 800;
		margin: 0 0 12px;
	}
	.legal-body h2 .number {
		color: var(--color-leaf-500);
	}
	.legal-body p,
	.legal-body li {
		font-size: 16px;
		line-height: 1.9;
		color: var(--color-ink-soft);
		max-width: 72ch;
	}
	.legal-body ul {
		padding-inline-start: 22px;
		margin: 8px 0 0;
		display: grid;
		gap: 6px;
	}
	@media (max-width: 800px) {
		.legal-layout {
			grid-template-columns: minmax(0, 1fr);
			gap: 24px;
		}
		.legal-toc {
			position: static;
			background: var(--color-cream-50);
			border-radius: var(--radius-medium);
			padding: 16px 20px;
		}
	}
</style>
