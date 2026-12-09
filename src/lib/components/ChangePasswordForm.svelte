<script lang="ts">
	import { enhance } from '$app/forms';

	interface Props {
		fieldErrors: Record<string, string>;
		action?: string;
	}

	let { fieldErrors, action = '?/changePassword' }: Props = $props();

	const passwordFields = [
		{ name: 'currentPassword', label: 'كلمة المرور الحالية', autocomplete: 'current-password' },
		{ name: 'newPassword', label: 'كلمة المرور الجديدة', autocomplete: 'new-password' },
		{ name: 'confirmPassword', label: 'تأكيد كلمة المرور الجديدة', autocomplete: 'new-password' }
	] as const;
</script>

<form method="POST" {action} class="card stack password-form" use:enhance>
	<h2 class="card-title">تغيير كلمة المرور</h2>
	<p class="muted small">10 أحرف على الأقل، تتضمن حرفاً إنجليزياً ورقماً. سيتم تسجيل خروجكم من كل الأجهزة بعد التغيير.</p>
	{#each passwordFields as passwordField (passwordField.name)}
		<label class="field">
			<span class="field-label">{passwordField.label}</span>
			<input class="input input-ltr" type="password" name={passwordField.name} autocomplete={passwordField.autocomplete} required aria-invalid={fieldErrors[passwordField.name] ? 'true' : undefined} />
			{#if fieldErrors[passwordField.name]}<span class="field-error">{fieldErrors[passwordField.name]}</span>{/if}
		</label>
	{/each}
	<button class="button button-primary">حفظ كلمة المرور</button>
</form>

<style>
	.password-form {
		max-width: 480px;
	}
</style>
