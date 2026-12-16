// ArtNFT3D 智能体 API —— 数据契约与枚举定义
// 形状/材质枚举与兄弟项目 artnft3d (src/lib/types.ts) 的 ArtworkStyle 严格对齐，
// 智能体拿到 style 配方后可在任意 three.js/WebGL 环境中程序化重建同一件 3D 作品。

export const SHAPES = {
	torusKnot: {
		key: "torusKnot",
		label: "环面纽结",
		labelEn: "Torus Knot",
		description: "高细分环面纽结，金属质感下呈现复杂的连续曲面反光。",
		// 渲染参数：与 artnft3d 的 artwork-scene.tsx 保持一致，供智能体重建几何体
		renderParams: {
			geometry: "TorusKnotGeometry",
			args: [1.05, 0.32, 220, 36],
		},
	},
	crystal: {
		key: "crystal",
		label: "晶体",
		labelEn: "Crystal",
		description: "八面体拉伸为晶体形态，平直着色呈现锐利的切面反光。",
		renderParams: {
			geometry: "OctahedronGeometry",
			args: [1, 0],
			scale: [1, 1.5, 1],
			flatShading: true,
		},
	},
	monolith: {
		key: "monolith",
		label: "巨石碑",
		labelEn: "Monolith",
		description: "圆角长方体直立形态，庄重极简，适合强调材质本身。",
		renderParams: {
			geometry: "RoundedBoxGeometry",
			args: [0.78, 2.35, 0.78, 4, 0.12],
		},
	},
	helix: {
		key: "helix",
		label: "螺旋",
		labelEn: "Helix",
		description: "沿 3 圈螺旋曲线生成的管状几何体，流动感强。",
		renderParams: {
			geometry: "TubeGeometry",
			curve: {
				type: "CatmullRomCurve3",
				turns: 3,
				radius: 0.72,
				height: 3.2,
				points: 160,
			},
		},
	},
	orb: {
		key: "orb",
		label: "变形球",
		labelEn: "Orb",
		description: "球体叠加顶点扰动材质，呼吸般的有机形变。",
		renderParams: {
			geometry: "SphereGeometry",
			args: [1, 64, 64],
			distort: 0.38,
		},
	},
	shard: {
		key: "shard",
		label: "碎晶",
		labelEn: "Shard",
		description: "四棱锥形态的碎片晶体，锋利而富有张力。",
		renderParams: {
			geometry: "ConeGeometry",
			args: [0.95, 2.7, 4],
		},
	},
};

export const MATERIALS = {
	metal: {
		key: "metal",
		label: "金属",
		labelEn: "Metal",
		description: "全金属反射，低粗糙度，镜面高光锐利。",
		renderParams: { metalness: 1, roughness: 0.18 },
	},
	glass: {
		key: "glass",
		label: "玻璃",
		labelEn: "Glass",
		description: "高透射玻璃材质，折射率 1.45，带清漆层。",
		renderParams: { transmission: 0.92, ior: 1.45, clearcoat: 1 },
	},
	holographic: {
		key: "holographic",
		label: "全息",
		labelEn: "Holographic",
		description: "全息彩虹镀膜，随视角产生薄膜干涉色。",
		renderParams: { iridescence: 1, iridescenceIOR: 1.6 },
	},
	matte: {
		key: "matte",
		label: "哑光",
		labelEn: "Matte",
		description: "高粗糙度哑光表面，柔和漫反射。",
		renderParams: { roughness: 0.85 },
	},
};

export const SHAPE_KEYS = Object.keys(SHAPES);
export const MATERIAL_KEYS = Object.keys(MATERIALS);

// 设计类型 = 形状 × 材质 的组合空间（6 × 4 = 24 种）
export const DESIGN_TYPE_COUNT = SHAPE_KEYS.length * MATERIAL_KEYS.length;

// 标签体系：两层结构（类别 → 标签），独立于 shape/material，供语义搜索
export const LABEL_TAXONOMY = [
	{
		category: "主题",
		categoryEn: "Theme",
		description: "作品表达的核心意象",
		labels: ["抽象", "宇宙", "晶体", "生命", "建筑", "能量"],
	},
	{
		category: "材质感",
		categoryEn: "Texture",
		description: "视觉上的材质氛围",
		labels: ["金属", "通透", "全息", "哑光"],
	},
	{
		category: "风格",
		categoryEn: "Style",
		description: "艺术风格倾向",
		labels: ["赛博朋克", "极简", "未来主义", "有机"],
	},
	{
		category: "稀有度",
		categoryEn: "Rarity",
		description: "发行稀有度分级",
		labels: ["普通", "稀有", "史诗", "传奇"],
	},
];

export const ALL_LABELS = LABEL_TAXONOMY.flatMap((c) => c.labels);

// NFT 使用授权范围（授权书中的 scope 字段）
export const LICENSE_SCOPES = ["display", "render", "commercial", "derivative"];
export const LICENSE_SCOPE_DESCRIPTIONS = {
	display: "在应用/网页中公开展示该 3D 作品",
	render: "调用参数进行实时渲染或离线出图",
	commercial: "用于商业场景（广告、产品、变现内容）",
	derivative: "基于该作品参数进行二次创作",
};

// API Key 的权限范围
export const API_SCOPES = {
	"catalog:read": "查询 3D NFT 目录、搜索、标签、设计类型、合集",
	"license:issue": "为持有者签发 NFT 使用授权书",
};

// 积分价目表：每次调用的计费标准
export const CREDIT_COSTS = {
	search: 1, // 搜索 / 列表
	detail: 2, // 单作品完整参数（含渲染配方）
	collections: 1, // 合集列表
	license: 10, // 持有验证 + 签发授权书
	taxonomy: 0, // 标签 / 设计类型（免费）
	validate: 0, // 授权书验证（免费，公共端点）
	balance: 0, // 查询余额（免费）
	poster: 0, // 海报预览图（免费，公共端点）
};

export const SORT_KEYS = ["newest", "price-asc", "price-desc", "popular"];

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
export const RATE_LIMIT_PER_MINUTE = 60;

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const EVM_ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;

export function isHexColor(value) {
	return typeof value === "string" && HEX_COLOR_RE.test(value);
}

export function isEvmAddress(value) {
	return typeof value === "string" && EVM_ADDRESS_RE.test(value);
}

// 校验 ArtworkStyle 配方（与链上 token metadata 的 style 字段同构）
export function validateStyle(style) {
	const errors = [];
	if (!style || typeof style !== "object") {
		return { ok: false, errors: ["style 必须是对象"] };
	}
	if (!SHAPE_KEYS.includes(style.shape)) {
		errors.push(`shape 必须是 ${SHAPE_KEYS.join(" / ")} 之一`);
	}
	if (!MATERIAL_KEYS.includes(style.material)) {
		errors.push(`material 必须是 ${MATERIAL_KEYS.join(" / ")} 之一`);
	}
	if (
		!Array.isArray(style.palette) ||
		style.palette.length !== 3 ||
		!style.palette.every(isHexColor)
	) {
		errors.push("palette 必须是 3 个 hex 色值数组，如 [\"#ff0055\", \"#00d4ff\", \"#7b2fff\"]");
	}
	if (typeof style.speed !== "number" || style.speed < 0 || style.speed > 5) {
		errors.push("speed 必须是 0–5 之间的数字（转速倍率）");
	}
	if (!Number.isInteger(style.seed) || style.seed < 0 || style.seed > 2147483647) {
		errors.push("seed 必须是 0–2147483647 的整数（确定性生成种子）");
	}
	return { ok: errors.length === 0, errors };
}
