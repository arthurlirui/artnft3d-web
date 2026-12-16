// NFT 使用授权书（License）
// 流程：链上持有验证（或演示模式）→ 签发 HMAC-SHA256 签名的 JWT 授权书 → 应用方可离线验签
// JWT 不引入依赖，用 node:crypto 手工实现（HS256）。

import crypto from "crypto";
import { Network, Alchemy } from "alchemy-sdk";
import { LICENSE_SCOPES, isEvmAddress } from "./schema";
import { badRequest, serviceUnavailable, ApiError } from "./errors";

const MAX_LICENSE_DAYS = 365;
const DEFAULT_LICENSE_DAYS = 90;

// ---------- JWT (HS256) ----------

function b64url(input) {
	return Buffer.from(input).toString("base64url");
}

function signJwt(payload) {
	const secret = getLicenseSecret();
	const header = { alg: "HS256", typ: "JWT" };
	const segments = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
	const signature = crypto
		.createHmac("sha256", secret)
		.update(segments)
		.digest("base64url");
	return `${segments}.${signature}`;
}

function verifyJwt(token) {
	if (typeof token !== "string") return { valid: false, reason: "授权书格式无效" };
	const parts = token.split(".");
	if (parts.length !== 3) return { valid: false, reason: "授权书格式无效（应为三段式 JWT）" };
	const expected = crypto
		.createHmac("sha256", getLicenseSecret())
		.update(`${parts[0]}.${parts[1]}`)
		.digest("base64url");
	const given = Buffer.from(parts[2]);
	const want = Buffer.from(expected);
	if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) {
		return { valid: false, reason: "授权书签名验证失败" };
	}
	let payload;
	try {
		payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
	} catch {
		return { valid: false, reason: "授权书载荷解析失败" };
	}
	if (payload.exp && payload.exp * 1000 < Date.now()) {
		return { valid: false, reason: `授权书已过期（${new Date(payload.exp * 1000).toISOString()}）`, payload };
	}
	return { valid: true, payload };
}

function getLicenseSecret() {
	const secret = process.env.AGENT_LICENSE_SECRET;
	if (!secret && process.env.NODE_ENV === "production") {
		throw serviceUnavailable(
			"生产环境必须设置 AGENT_LICENSE_SECRET（授权书签名密钥），例如：openssl rand -base64 32"
		);
	}
	// 未配置时的降级密钥：仅开发环境可用
	return secret || "artnft3d-dev-license-secret";
}

// ---------- 持有验证 ----------

export function isDemoMode() {
	// 仅由 AGENT_DEMO_MODE 控制：设为 "false" 关闭（链上验证需要 ALCHEMY_API_KEY，缺失时返回 503）
	return process.env.AGENT_DEMO_MODE !== "false";
}

// 返回 { owned, mode: "demo" | "chain", detail }
export async function verifyOwnership({
	walletAddress,
	contractAddress,
	tokenId,
	chain,
}) {
	if (isDemoMode()) {
		// 演示模式：地址格式合法即视为持有，返回体中明确标注 mode=demo
		return {
			owned: true,
			mode: "demo",
			detail: "演示模式：未进行真实链上验证（设置 AGENT_DEMO_MODE=false 开启）",
		};
	}
	if (!process.env.ALCHEMY_API_KEY) {
		throw serviceUnavailable("链上验证需要 ALCHEMY_API_KEY，当前未配置");
	}
	const networkKey = chain || process.env.AGENT_CHAIN || "ETH_MAINNET";
	const network = Network[networkKey];
	if (!network) {
		throw badRequest(`不支持的链: ${networkKey}，请传入 alchemy-sdk 的 Network 枚举名`);
	}
	const alchemy = new Alchemy({ apiKey: process.env.ALCHEMY_API_KEY, network });
	// 翻页扫描该钱包在指定合约下的持有记录，最多 5 页
	let pageKey = null;
	for (let i = 0; i < 5; i++) {
		const result = await alchemy.nft.getNftsForOwner(walletAddress, {
			contractAddresses: [contractAddress],
			pageSize: 100,
			pageKey,
		});
		const hit = result.ownedNfts.find(
			(n) => String(n.tokenId) === String(tokenId)
		);
		if (hit) {
			return { owned: true, mode: "chain", detail: `已在 ${networkKey} 上确认持有` };
		}
		pageKey = result.pageKey;
		if (!pageKey) break;
	}
	return { owned: false, mode: "chain", detail: `钱包 ${walletAddress} 在 ${networkKey} 上不持有该 NFT` };
}

// ---------- 签发 / 验证 ----------

export async function issueLicense({
	artwork,
	walletAddress,
	contractAddress,
	tokenId,
	scope,
	useCase,
	durationDays,
	chain,
}) {
	// 参数校验
	if (!isEvmAddress(walletAddress)) throw badRequest("walletAddress 必须是合法的 EVM 地址（0x 开头 40 位十六进制）");
	if (!isEvmAddress(contractAddress)) throw badRequest("contractAddress 必须是合法的 EVM 地址");
	if (tokenId === undefined || tokenId === null || String(tokenId).trim() === "") {
		throw badRequest("tokenId 必填");
	}
	if (!LICENSE_SCOPES.includes(scope)) {
		throw badRequest(`scope 必须是 ${LICENSE_SCOPES.join(" / ")} 之一`);
	}
	if (useCase && typeof useCase !== "string") throw badRequest("useCase 必须是字符串");
	if (useCase && useCase.length > 500) throw badRequest("useCase 长度不能超过 500 字符");

	let days = durationDays === undefined || durationDays === null
		? DEFAULT_LICENSE_DAYS
		: Number(durationDays);
	if (!Number.isInteger(days) || days < 1 || days > MAX_LICENSE_DAYS) {
		throw badRequest(`durationDays 必须是 1–${MAX_LICENSE_DAYS} 的整数`);
	}

	// 若作品在目录中，检查该作品允许的授权范围
	if (artwork && !artwork.license.allowedScopes.includes(scope)) {
		throw badRequest(
			`作品 ${artwork.name} 不允许 ${scope} 授权，允许范围: [${artwork.license.allowedScopes.join(", ")}]`
		);
	}

	// 持有验证
	const verification = await verifyOwnership({
		walletAddress,
		contractAddress,
		tokenId,
		chain,
	});
	if (!verification.owned) {
		throw new ApiError(403, "ownership_verification_failed", verification.detail);
	}

	const nowSec = Math.floor(Date.now() / 1000);
	const payload = {
		iss: "artnft3d-agent-api",
		typ: "nft-license",
		sub: walletAddress.toLowerCase(),
		contractAddress: contractAddress.toLowerCase(),
		tokenId: String(tokenId),
		scope,
		useCase: useCase || "",
		chain: chain || process.env.AGENT_CHAIN || "ETH_MAINNET",
		verificationMode: verification.mode,
		...(artwork
			? {
					artworkId: artwork.id,
					artworkName: artwork.name,
					style: artwork.style,
					royaltyBps: artwork.license.royaltyBps,
			  }
			: {}),
		iat: nowSec,
		exp: nowSec + days * 86400,
	};

	const license = signJwt(payload);
	return {
		license,
		payload,
		verification,
		expiresAt: new Date(payload.exp * 1000).toISOString(),
	};
}

export function validateLicense(token) {
	const result = verifyJwt(token);
	if (!result.valid) {
		return { valid: false, reason: result.reason };
	}
	return { valid: true, licensePayload: result.payload };
}
