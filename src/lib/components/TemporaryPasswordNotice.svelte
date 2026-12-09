<script lang="ts">
	interface Props {
		email: string;
		temporaryPassword: string;
	}

	let { email, temporaryPassword }: Props = $props();
</script>

<div class="alert alert-success credentials" role="status">
	<div class="stack">
		<strong>تم إنشاء الدخول. انسخوا كلمة المرور المؤقتة الآن: لن تظهر مرة أخرى.</strong>
		<span>البريد: <span class="number">{email}</span></span>
		<span>كلمة المرور المؤقتة: <code class="number">{temporaryPassword}</code></span>
		<span class="small">أرسلوها للعميل عبر قناة آمنة، واطلبوا منه تغييرها من صفحة «الحساب» بعد أول دخول.</span>
	</div>
</div>

<style>
	.credentials {
		margin-bottom: 16px;
	}
	.credentials .stack {
		--stack-gap: 4px;
	}
	code {
		padding: 2px 8px;
		border-radius: 6px;
		background: var(--color-white);
		font-size: 15px;
		user-select: all;
	}
</style>
