// GET /api/agent/v1/nfts/:id/poster —— 由 style 配方程序化生成的 SVG 海报（免费，公共）
// 智能体可用它作为 3D 作品的 2D 预览图
import { findArtwork } from "../../../../../../lib/agent/catalog";
import { SHAPES } from "../../../../../../lib/agent/schema";
import { sendErrorResponse, notFound } from "../../../../../../lib/agent/errors";

function shapeMotif(shape, primary) {
	switch (shape) {
		case "torusKnot":
			return `<circle cx="300" cy="300" r="150" fill="none" stroke="${primary}" stroke-width="42" />
				<circle cx="300" cy="300" r="150" fill="none" stroke="url(#g)" stroke-width="42" stroke-dasharray="470 470" stroke-dashoffset="120" />`;
		case "crystal":
			return `<polygon points="300,120 420,300 300,480 180,300" fill="url(#g)" stroke="${primary}" stroke-width="6" />`;
		case "monolith":
			return `<rect x="240" y="110" width="120" height="380" rx="18" fill="url(#g)" stroke="${primary}" stroke-width="5" />`;
		case "helix":
			return `<path d="M 180 480 C 240 420, 360 380, 320 300 C 280 220, 220 220, 260 150 C 290 100, 340 110, 380 130" fill="none" stroke="url(#g)" stroke-width="46" stroke-linecap="round" />`;
		case "orb":
			return `<circle cx="300" cy="300" r="165" fill="url(#g)" />
				<ellipse cx="250" cy="240" rx="55" ry="34" fill="rgba(255,255,255,0.35)" />`;
		case "shard":
			return `<polygon points="300,90 400,480 300,420 200,480" fill="url(#g)" stroke="${primary}" stroke-width="5" />`;
		default:
			return `<circle cx="300" cy="300" r="150" fill="url(#g)" />`;
	}
}

export default async function handler(req, res) {
	try {
		if (req.method !== "GET") {
			res.setHeader("Allow", "GET");
			res.status(405).json({ error: { code: "method_not_allowed", message: "仅支持 GET" } });
			return;
		}
		const artwork = findArtwork(req.query.id);
		if (!artwork) throw notFound(`未找到作品: ${req.query.id}`);
		const [primary, secondary, accent] = artwork.style.palette;
		const shapeLabel = SHAPES[artwork.style.shape]?.labelEn || artwork.style.shape;
		const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
	<defs>
		<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0" stop-color="${accent}" />
			<stop offset="1" stop-color="${secondary}" stop-opacity="0.6" />
		</linearGradient>
		<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0" stop-color="${primary}" />
			<stop offset="1" stop-color="${secondary}" />
		</linearGradient>
	</defs>
	<rect width="600" height="600" fill="url(#bg)" />
	${shapeMotif(artwork.style.shape, primary)}
	<text x="30" y="560" font-family="monospace" font-size="26" fill="#ffffff" opacity="0.92">${escapeXml(artwork.name)} · #${artwork.tokenId}</text>
	<text x="30" y="585" font-family="monospace" font-size="15" fill="#ffffff" opacity="0.6">${shapeLabel} / ${artwork.style.material} · seed ${artwork.style.seed}</text>
</svg>`;
		res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
		res.setHeader("Cache-Control", "public, max-age=86400");
		res.status(200).send(svg);
	} catch (err) {
		sendErrorResponse(res, err);
	}
}

function escapeXml(s) {
	return String(s).replace(/[<>&"']/g, (c) =>
		({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" }[c])
	);
}
