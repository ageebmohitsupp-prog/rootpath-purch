<script lang="ts">
	import ChangePasswordForm from '#lib/components/ChangePasswordForm.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head><title>كلمة المرور — إدارة Rootpath</title></svelte:head>

<div class="page-header"><h1 class="page-title">كلمة المرور</h1></div>
<ChangePasswordForm fieldErrors={form?.fieldErrors ?? {}} />
