<script lang="ts">
	import Book from '@lucide/svelte/icons/book-open';
	import Chevron from '@lucide/svelte/icons/chevron-down';
	import X from '@lucide/svelte/icons/x';
	import { translations } from '$lib/i18n';
	import { pathData } from '../../ellipse';

	let { power, choose }: { power: number; choose: (power: number) => void } = $props();
	const t = $derived(translations());
	const ru = $derived(t.lang === 'ru');
	const examples = [0.5, 1, 2, 4, 8].map((n) => ({ n, path: pathData(48, 48, n, 2) }));
	let dialog: HTMLDialogElement;
</script>

<button
	class="guide"
	aria-label={t.guide}
	title={t.guide}
	aria-haspopup="dialog"
	commandfor="guide"
	command="show-modal"
	onclick={(event) => {
		// Also support browsers without declarative dialog commands.
		event.preventDefault();
		dialog.showModal();
	}}><Book /><span>{t.guide}</span></button
>
<dialog bind:this={dialog} id="guide" aria-labelledby="guide-title">
	<div class="row bar">
		<Book size={20} />
		<h2 id="guide-title">{ru ? 'Как устроен суперэллипс' : 'A guide to superellipses'}</h2>
		<form method="dialog"><button aria-label={t.close}><X /></button></form>
	</div>
	<div class="body">
		{#if ru}
			<p>
				Суперэллипс — кривая, форму которой задаёт показатель степени <b>N</b>. Ширина и высота
				определяют размер фигуры. Если их не менять, с ростом N контур приближается к углам
				прямоугольника.
			</p>
		{:else}
			<p>
				A superellipse is a curve whose shape depends on an exponent, <b>N</b>. Width and height set
				the outer bounds. Keep them fixed and raise N to push the curve closer to the corners.
			</p>
		{/if}
		<h3 id="try-power">{ru ? 'Выберите N для своей фигуры' : 'Try an exponent on your shape'}</h3>
		<div class="examples" role="group" aria-labelledby="try-power">
			{#each examples as example (example.n)}
				<button
					aria-pressed={power === example.n}
					onclick={() => {
						choose(example.n);
						dialog.close();
					}}
				>
					<svg width="36" height="36" viewBox="0 0 48 48" aria-hidden="true">
						<path fill="currentColor" d={example.path} />
					</svg>
					{example.n.toLocaleString(t.lang)}
				</button>
			{/each}
		</div>
		{#if ru}
			<p>
				При N меньше 1 стороны вогнуты. При N = 1 получается ромб, а при N = 2 — эллипс или круг,
				если ширина и высота равны. Включите «Контуры для сравнения» на холсте, чтобы увидеть, как
				меняется зазор между фигурой и эллипсом.
			</p>
		{:else}
			<p>
				Below 1 the sides bow inward. At 1 you get a diamond. At 2 you get an ellipse, or a circle
				if the dimensions match. Turn on Reference outlines in the preview to see how far the curve
				moves from the ellipse.
			</p>
		{/if}
		<details>
			<summary
				>{ru ? 'Сквиркл или скруглённый квадрат?' : 'Squircle or rounded rectangle?'}<Chevron
				/></summary
			>
			<figure>
				<svg
					width="176"
					height="72"
					viewBox="0 0 176 72"
					aria-hidden="true"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
				>
					<path transform="translate(2 2)" d={pathData(68, 68, 4, 2)} />
					<rect x="106" y="2" width="68" height="68" rx="16" />
				</svg>
				<figcaption>N = 4 <span>r = 16 px</span></figcaption>
			</figure>
			{#if ru}
				<p>
					Слева сквиркл — суперэллипс с одинаковой шириной и высотой при N = 4. Кривизна плавно
					меняется вдоль всего контура. При N = 5, как в пресете «Иконка», углы чуть острее. Справа
					у квадрата прямые стороны переходят в дуги окружности. Если в макете указан радиус в
					пикселях, используйте обычный <code>border-radius</code>.
				</p>
			{:else}
				<p>
					On the left is a squircle, a superellipse with equal width and height and N = 4. Its
					curvature changes gradually around the whole outline. The default N = 5 brings the corners
					a little closer to a square. The rounded square on the right joins straight edges to
					circular arcs. If your design specifies a corner radius in pixels, use a regular <code
						>border-radius</code
					>.
				</p>
			{/if}
		</details>
		<details>
			<summary>{ru ? 'Как обрезать фото по контуру?' : 'How do I mask a photo?'}<Chevron /></summary
			>
			{#if ru}
				<p>
					Для аватара задайте ширину и высоту 256 px, выберите «Сквиркл» и нажмите «Загрузить
					изображение». Редактор разместит фото по центру и обрежет края по контуру. Если важная
					деталь оказалась за краем, заранее обрежьте снимок или измените пропорции фигуры.
				</p>
				<p>
					Скачайте PNG в масштабе 2× для аватара 512 × 512 px с прозрачными углами. Фото
					обрабатывается на устройстве. Ссылки и пресеты сохраняют только настройки.
				</p>
			{:else}
				<p>
					For an avatar, set both dimensions to 256 px, select Squircle and choose Upload image. The
					photo fills the shape from the center. If the crop cuts off your subject, crop the photo
					first or change the shape’s proportions.
				</p>
				<p>
					Download a 2× PNG for a 512 × 512 px avatar with transparent corners. Photos are processed
					on your device. Links and presets only store settings.
				</p>
			{/if}
		</details>
		<details>
			<summary>{ru ? 'Какой формат выбрать?' : 'Which format should I export?'}<Chevron /></summary>
			{#if ru}
				<p>
					<b>SVG</b> сохраняет контур и обводку в векторном виде. Фото остаётся растровым и
					встраивается в файл. Компоненты <b>React</b> и <b>Svelte</b> тоже включают фото.
				</p>
				<p>
					<b>CSS</b> подойдёт для блока с заливкой без обводки и фото. В свойстве
					<code>corner-shape</code>
					используется log₂(N), поэтому при N = 4 вы увидите <code>superellipse(2)</code>. Если
					браузер не поддерживает это свойство, сработает <code>polygon()</code>.
				</p>
				<p>
					Выберите <b>Контур SVG</b>, если нужно только значение <code>d</code> для тега
					<code>path</code>. Чтобы обрезать элемент на странице, выберите <b>Отсечение</b>, вставьте
					код SVG в HTML и примените к элементу правило <code>clip-path</code> из панели экспорта.
				</p>
			{:else}
				<p>
					<b>SVG</b> keeps the outline and stroke as vectors. A masked photo stays a bitmap embedded
					in the file. The <b>React</b> and <b>Svelte</b> components include the photo too.
				</p>
				<p>
					Choose <b>CSS</b> for a filled element without a stroke or photo. The
					<code>corner-shape</code>
					value uses log₂(N), so N = 4 becomes <code>superellipse(2)</code>. Browsers without that
					property use the included <code>polygon()</code> fallback.
				</p>
				<p>
					Choose <b>SVG path</b> for just the <code>d</code> attribute of a path. To clip an
					existing element, choose <b>Clip path</b>, paste the SVG into your HTML and apply the
					<code>clip-path</code> rule shown in the export panel to the element.
				</p>
			{/if}
		</details>
		<details>
			<summary
				>{ru
					? 'Как записать уравнение суперэллипса?'
					: 'What is the superellipse equation?'}<Chevron /></summary
			>
			<p class="formula">|x/a|<sup>N</sup> + |y/b|<sup>N</sup> = 1</p>
			{#if ru}
				<p>
					Начало координат находится в центре. Без обводки <b>a</b> равно половине ширины, а
					<b>b</b> — половине высоты. Например, у фигуры 640 × 360 px полуоси равны 320 и 180 px. При
					добавлении обводки редактор сдвигает контур внутрь на половину её толщины.
				</p>
			{:else}
				<p>
					Measure x and y from the center. With no stroke, <b>a</b> is half the width and <b>b</b> is
					half the height. A 640 × 360 px shape has a = 320 and b = 180. Adding a stroke moves the path
					inward by half the stroke width along each axis.
				</p>
			{/if}
		</details>
	</div>
</dialog>

<style>
	.guide {
		min-width: 100px;
		justify-content: flex-start;
		padding: 0 10px;
	}
	dialog {
		padding: 0;
		width: min(540px, 94vw);
		max-height: 90dvh;
		overscroll-behavior: contain;
		scroll-padding-top: 76px;
	}
	.bar {
		color: var(--ink);
		background: var(--paper);
		padding: 16px 20px 16px 26px;
		border-bottom: 1px solid var(--border);
		position: sticky;
		top: 0;
	}
	.bar :global(.lucide-book-open) {
		color: var(--accent);
	}
	.body {
		padding: 0 26px 16px;
	}
	p {
		font-size: 14px;
		line-height: 1.6;
		color: var(--icon);
		margin: 16px 0;
	}
	h3 {
		font-size: 14px;
		margin: 20px 0 10px;
	}
	.examples {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 8px;
	}
	.examples button {
		height: auto;
		flex-direction: column;
		border: 1px solid var(--border);
		padding: 12px 0 8px;
		border-radius: 12px;
		font-variant-numeric: tabular-nums;
	}
	.examples button[aria-pressed='true'] {
		border-color: var(--accent);
	}
	details {
		border-top: 1px solid var(--border);
	}
	summary {
		cursor: pointer;
		list-style: none;
		display: flex;
		align-items: center;
		gap: 10px;
		justify-content: space-between;
		padding: 16px 0;
		font-weight: 610;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary :global(svg) {
		width: 17px;
		height: 17px;
		flex-shrink: 0;
		color: var(--muted);
	}
	details[open] summary :global(svg) {
		transform: rotate(180deg);
	}
	details p:first-of-type {
		margin-top: 0;
	}
	figure {
		width: 176px;
		margin: 2px auto 14px;
		color: var(--accent);
	}
	figcaption {
		display: flex;
		justify-content: space-between;
		padding: 0 8px 0 18px;
		font-size: 12px;
		color: var(--muted);
	}
	.formula {
		font-size: 18px;
		text-align: center;
	}
	b {
		font-weight: 620;
		color: var(--ink);
	}
	code {
		font-size: 0.95em;
		overflow-wrap: anywhere;
	}
	@media (max-width: 740px) {
		.guide {
			min-width: 36px;
			justify-content: center;
			height: 36px;
			padding: 0;
		}
		.guide span {
			display: none;
		}
		.bar {
			padding: 12px 14px 12px 18px;
		}
		.body {
			padding: 0 18px 8px;
		}
		.examples {
			gap: 5px;
		}
	}
</style>
