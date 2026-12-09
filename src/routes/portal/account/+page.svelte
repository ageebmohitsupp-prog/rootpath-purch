<script lang="ts">
	import ChangePasswordForm from '#lib/components/ChangePasswordForm.svelte';
	import { ROLE_LABELS_AR } from '#lib/shared/roles.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>الحساب — Rootpath</title></svelte:head>

<div class="page-header">
	<div>
		<h1 class="page-title">الحساب</h1>
		<p class="page-description">{data.currentUser.fullName} · {ROLE_LABELS_AR[data.currentUser.role]} · {data.currentUser.companyName}</p>
	</div>
</div>

<ChangePasswordForm fieldErrors={form?.fieldErrors ?? {}} />
