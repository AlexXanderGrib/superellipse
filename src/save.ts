import type { Shape } from './routes/schema';
import { draw } from './svg';

export function download(blob: Blob, filename: string) {
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = filename;
	document.body.append(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function decode(blob: Blob) {
	const image = new Image();
	image.src = URL.createObjectURL(blob);
	try {
		await image.decode();
		return image;
	} finally {
		URL.revokeObjectURL(image.src);
	}
}

// Re-encode local files so every embedded image is self-contained.
export async function upload(file: File) {
	if (!['image/png', 'image/jpeg', 'image/webp', 'image/avif'].includes(file.type))
		throw new Error('Unsupported image');
	const image = await decode(file);
	const scale = Math.min(1, 4096 / Math.max(image.naturalWidth, image.naturalHeight));
	const canvas = document.createElement('canvas');
	canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
	canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
	const blob = await encode(canvas, image);
	return new Promise<string>((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(reader.result as string);
		reader.onerror = () => reject(reader.error);
		reader.readAsDataURL(blob);
	});
}

export async function png(s: Shape, scale: number) {
	const image = await decode(new Blob([draw(s)], { type: 'image/svg+xml' }));
	const canvas = document.createElement('canvas');
	canvas.width = s.width * scale;
	canvas.height = s.height * scale;
	return encode(canvas, image);
}

function encode(canvas: HTMLCanvasElement, image: HTMLImageElement) {
	const context = canvas.getContext('2d');
	if (!context) throw new Error('Cannot allocate canvas');
	context.drawImage(image, 0, 0, canvas.width, canvas.height);
	return new Promise<Blob>((resolve, reject) =>
		canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG encoding failed'))))
	);
}
