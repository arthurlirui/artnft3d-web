// 共享业务层：REST 路由与 MCP 工具调用同一组函数，逻辑不重复

import crypto from "crypto";
import {
	SHAPES,
	MATERIALS,
	SHAPE_KEYS,
	MATERIAL_KEYS,
	LABEL_TAXONOMY,
	SORT_KEYS,
	DEFAULT_PAGE_SIZE,
	MAX_PAGE_SIZE,
	DESIGN_TYPE_COUNT,
	API_SCOPES,
	validateStyle,
} from "./schema";
import { ARTWORKS, COLLECTIONS, findArtwork, findCollection } from "./catalog";
import { badRequest, notFound } from "./errors";
import { generateApiKey, hashKey } from "./auth";
import { saveKey, findKeyById } from "./store";
import { issueLicense as issueLicenseCore, validateLicense } from "./license";

// ---------- 作品列表项（搜索结果用紧凑摘要）----------

function toSummary(artwork) {
	return {
		id: artwork.id,
		tokenId: artwork.tokenId,
		name: artwork.name,
		nameEn: artwork.nameEn,
		description: artwork.description,
		collectionId: artwork.collectionId,
		designType: { shape: artwork.style.shape, material: artwork.style.material },
		labels: artwork.labels,
		priceEth: artwork.priceEth,
		creator: artwork.creator,
		stats: artwork.stats,
		poster: `/api/agent/v1/nfts/${artwork.id}/poster`,
	};
}

// ---------- 作品详情（完整生成配方 + 渲染参数 + 授权条款）----------

function toDetail(artwork) {
	const collection = findCollection(artwork.collectionId);
	return {
		id: artwork.id,
		tokenId: artwork.tokenId,
		name: artwork.name,
		nameEn: artwork.nameEn,
		description: artwork.description,
		collection: {
			id: collection.id,
			name: collection.name,
			nameEn: collection.nameEn,
			contractAddress: collection.contractAddress,
		},
		// ArtworkStyle 生成配方：智能体据此可在 three.js/WebGL 中重建同一件 3D 作品
		style: artwork.style,
		styleValid: validateStyle(artwork.style).ok,
		// 渲染参数展开：与 artnft3d 的 artwork-scene.tsx 一致
		render: {
			shape: SHAPES[artwork.style.shape],
			material: MATERIALS[artwork.style.material],
		},
		labels: artwork.labels,
		attributes: artwork.attributes,
		creator: artwork.creator,
		owner: artwork.owner,
		priceEth: artwork.priceEth,
		stats: artwork.stats,
		license: {
			allowedScopes: artwork.license.allowedScopes,
			royaltyBps: artwork.license.royaltyBps,
			notice: "商用/二创需先通过 /license/issue 获取签名授权书",
		},
		createdAt: artwork.createdAt,
		poster: `/api/agent/v1/nfts/${artwork.id}/poster`,
	};
}

// ---------- 搜索 / 列表 ----------

export function searchArtworks(params = {}) {
	const {
		q,
		shape,
		material,
		labels,
		collection,
		minPrice,
		maxPrice,
		sort = "newest",
		page = 1,
		pageSize = DEFAULT_PAGE_SIZE,
	} = params;

	if (shape && !SHAPE_KEYS.includes(shape)) {
		throw badRequest(`shape 必须是 ${SHAPE_KEYS.join(" / ")} 之一，收到: ${shape}`);
	}
	if (material && !MATERIAL_KEYS.includes(material)) {
		throw badRequest(`material 必须是 ${MATERIAL_KEYS.join(" / ")} 之一，收到: ${material}`);
	}
	if (!SORT_KEYS.includes(sort)) {
		throw badRequest(`sort 必须是 ${SORT_KEYS.join(" / ")} 之一，收到: ${sort}`);
	}
	if (collection && !findCollection(collection)) {
		throw badRequest(`collection 不存在: ${collection}，可用值见 /api/agent/v1/collections`);
	}
	const pageNum = Number(page);
	const sizeNum = Number(pageSize);
	if (!Number.isInteger(pageNum) || pageNum < 1) throw badRequest("page 必须是 >= 1 的整数");
	if (!Number.isInteger(sizeNum) || sizeNum < 1 || sizeNum > MAX_PAGE_SIZE) {
		throw badRequest(`pageSize 必须是 1–${MAX_PAGE_SIZE} 的整数`);
	}
	const min = minPrice === undefined || minPrice === null || minPrice === "" ? null : Number(minPrice);
	const max = maxPrice === undefined || maxPrice === null || maxPrice === "" ? null : Number(maxPrice);
	if (min !== null && (Number.isNaN(min) || min < 0)) throw badRequest("minPrice 必须是非负数字");
	if (max !== null && (Number.isNaN(max) || max < 0)) throw badRequest("maxPrice 必须是非负数字");
	if (min !== null && max !== null && min > max) throw badRequest("minPrice 不能大于 maxPrice");

	let list = ARTWORKS.slice();

	if (q) {
		const needle = String(q).toLowerCase();
		list = list.filter((a) =>
			[a.name, a.nameEn, a.description, a.creator.name, ...a.labels]
				.join("\n")
				.toLowerCase()
				.includes(needle)
		);
	}
	if (shape) list = list.filter((a) => a.style.shape === shape);
	if (material) list = list.filter((a) => a.style.material === material);
	if (collection) list = list.filter((a) => a.collectionId === collection);
	if (labels) {
		// 传入的每个标签都必须命中（AND 语义，便于智能体精确过滤）；空值忽略
		const wanted = (Array.isArray(labels) ? labels : String(labels).split(","))
			.map((l) => l.trim())
			.filter(Boolean);
		if (wanted.length) {
			list = list.filter((a) => wanted.every((l) => a.labels.includes(l)));
		}
	}
	if (min !== null) list = list.filter((a) => a.priceEth !== null && a.priceEth >= min);
	if (max !== null) list = list.filter((a) => a.priceEth !== null && a.priceEth <= max);

	switch (sort) {
		case "price-asc":
			list.sort((a, b) => (a.priceEth ?? Infinity) - (b.priceEth ?? Infinity));
			break;
		case "price-desc":
			list.sort((a, b) => (b.priceEth ?? -1) - (a.priceEth ?? -1));
			break;
		case "popular":
			list.sort((a, b) => b.stats.likes - a.stats.likes);
			break;
		default: // newest
			list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
	}

	const total = list.length;
	const totalPages = Math.max(1, Math.ceil(total / sizeNum));
	const start = (pageNum - 1) * sizeNum;
	const items = list.slice(start, start + sizeNum);

	return {
		artworks: items.map(toSummary),
		pagination: { page: pageNum, pageSize: sizeNum, total, totalPages },
		filtersEcho: { q, shape, material, labels, collection, minPrice: min, maxPrice: max, sort },
	};
}

// ---------- 单作品详情 ----------

export function getArtwork(idOrTokenId) {
	const artwork = findArtwork(idOrTokenId);
	if (!artwork) {
		throw notFound(`未找到作品: ${idOrTokenId}（可用作品见 /api/agent/v1/nfts）`);
	}
	return { artwork: toDetail(artwork) };
}

// ---------- 体系数据（免费）----------

export function listDesignTypes() {
	return {
		shapes: SHAPE_KEYS.map((k) => SHAPES[k]),
		materials: MATERIAL_KEYS.map((k) => MATERIALS[k]),
		designTypeCount: DESIGN_TYPE_COUNT,
		note: "设计类型 = 形状 × 材质。renderParams 与 artnft3d 渲染器一致，可用于程序化重建 3D 几何体。",
	};
}

export function listLabels() {
	return {
		taxonomy: LABEL_TAXONOMY,
		usage: "搜索时通过 labels 参数过滤，多个标签为 AND 关系，如 ?labels=赛博朋克,稀有",
	};
}

export function listCollections() {
	return {
		collections: COLLECTIONS.map((c) => ({
			...c,
			itemCount: ARTWORKS.filter((a) => a.collectionId === c.id).length,
		})),
	};
}

// ---------- 授权 ----------

export async function issueLicense(params) {
	const artwork = findArtwork(params.tokenId) || findArtwork(params.artworkId) || null;
	const result = await issueLicenseCore({ ...params, artwork });
	return {
		license: result.license,
		expiresAt: result.expiresAt,
		verification: result.verification,
		licensePayload: result.payload,
		notice: "请妥善保存授权书；可用 POST /api/agent/v1/license/validate 或本地 HS256 验签校验",
	};
}

export function validateLicenseService(token) {
	return validateLicense(token);
}

// ---------- API Key 管理 ----------

export function createKey({ name, credits, scopes }) {
	if (!name || typeof name !== "string" || name.length > 100) {
		throw badRequest("name 必填（100 字符以内），用于标识 Key 用途");
	}
	const initialCredits = Number(credits);
	if (!Number.isInteger(initialCredits) || initialCredits < 0 || initialCredits > 1_000_000) {
		throw badRequest("credits 必须是 0–1000000 的整数");
	}
	const scopeList = scopes === undefined || scopes === null
		? Object.keys(API_SCOPES) // 默认授予全部 scope
		: Array.isArray(scopes) ? scopes : String(scopes).split(",").map((s) => s.trim());
	const invalid = scopeList.filter((s) => !Object.keys(API_SCOPES).includes(s));
	if (invalid.length) {
		throw badRequest(`无效 scope: ${invalid.join(", ")}，可用值: ${Object.keys(API_SCOPES).join(", ")}`);
	}

	const { key, keyHash } = generateApiKey();
	const record = {
		id: `key_${crypto.randomUUID()}`,
		name,
		keyHash,
		prefix: key.slice(0, 12),
		credits: initialCredits,
		scopes: scopeList,
		usage: { totalCalls: 0, creditsSpent: 0, byEndpoint: {} },
		disabled: false,
		createdAt: new Date().toISOString(),
	};
	saveKey(record);
	// 明文 Key 仅此一次返回
	return { key, keyRecord: publicKeyRecord(record) };
}

export function publicKeyRecord(record) {
	return {
		id: record.id,
		name: record.name,
		prefix: record.prefix,
		credits: record.credits,
		scopes: record.scopes,
		usage: record.usage,
		createdAt: record.createdAt,
	};
}

export function getKeyInfo(keyRecord) {
	return { key: publicKeyRecord(keyRecord) };
}
