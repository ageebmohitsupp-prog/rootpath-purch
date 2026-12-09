/** Visual theme per product category (from the approved design). */
export interface CategoryTheme {
	background: string;
	ink: string;
	dot: string;
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
	office: { background: 'linear-gradient(140deg, #FBF6EE 0%, #EFE3CF 100%)', ink: '#7A5A2E', dot: '#C9A878' },
	cleaning: { background: 'linear-gradient(140deg, #EFFCF6 0%, #D0F2E3 100%)', ink: '#0F7A55', dot: '#10B981' },
	hospitality: { background: 'linear-gradient(140deg, #FFF5EC 0%, #FBDCC2 100%)', ink: '#9A4A17', dot: '#E8894A' },
	technology: { background: 'linear-gradient(140deg, #F3EEE6 0%, #E3DBCD 100%)', ink: '#1F2E28', dot: '#0E3D33' },
	packaging: { background: 'linear-gradient(140deg, #F6F3FF 0%, #E2D9FF 100%)', ink: '#5B3FD0', dot: '#8B6CF6' }
};

const DEFAULT_THEME: CategoryTheme = CATEGORY_THEMES.technology;

export function getCategoryTheme(categorySlug: string): CategoryTheme {
	return CATEGORY_THEMES[categorySlug] ?? DEFAULT_THEME;
}
