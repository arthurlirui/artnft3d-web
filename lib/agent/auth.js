// API Key 鉴权：解析 Bearer Key → 哈希比对 → scope 校验 → 令牌桶限流 → 原子扣积分
// Key 明文只在创建时返回一次，服务端只保存 SHA-256 哈希。

import crypto from "crypto";
import { RATE_LIMIT_PER_MINUTE } from "./schema";
import {
	unauthorized,
	forbidden,
	paymentRequired,
	tooManyRequests,
} from "./errors";
import { findKeyByHash, saveKey, addLedgerEntry } from "./store";

const KEY_PREFIX = "art3d_";

// ---------- Key 生成 ----------

export function generateApiKey() {
	const key = KEY_PREFIX + crypto.randomBytes(24).toString("base64url");
	return { key, keyHash: hashKey(key) };
}

export function hashKey(key) {
	return crypto.createHash("sha256").update(key).digest("hex");
}

// ---------- 请求解析 ----------

export function extractBearerToken(req) {
	const header = req.headers["authorization"] || "";
	const match = /^Bearer\s+(.+)$/i.exec(header.trim());
	return match ? match[1].trim() : null;
}

// 普通调用方鉴权：返回 key 记录
export function authenticate(req) {
	const token = extractBearerToken(req);
	if (!token) throw unauthorized();
	const record = findKeyByHash(hashKey(token));
	if (!record) throw unauthorized("API Key 无效或已被禁用");
	return record;
}

// 管理员鉴权：AGENT_ADMIN_API_KEY 环境变量
// 未设置该变量时，仅开发环境（NODE_ENV !== production）放行，便于本地调试
export function authenticateAdmin(req) {
	const token = extractBearerToken(req);
	const adminKey = process.env.AGENT_ADMIN_API_KEY;
	if (adminKey) {
		if (!token || !timingSafeEqual(token, adminKey)) {
			throw unauthorized("需要管理员密钥（Authorization: Bearer <AGENT_ADMIN_API_KEY>）");
		}
		return { admin: true, devFallback: false };
	}
	if (process.env.NODE_ENV === "production") {
		throw unauthorized("服务端未设置 AGENT_ADMIN_API_KEY，禁止创建 API Key");
	}
	return { admin: true, devFallback: true };
}

function timingSafeEqual(a, b) {
	const bufA = Buffer.from(String(a));
	const bufB = Buffer.from(String(b));
	if (bufA.length !== bufB.length) return false;
	return crypto.timingSafeEqual(bufA, bufB);
}

// ---------- 限流（内存令牌桶，每 Key 每分钟 RATE_LIMIT_PER_MINUTE 次）----------

const buckets = (globalThis.__agentApiRateBuckets ||= new Map());

export function checkRateLimit(keyRecord) {
	const now = Date.now();
	let bucket = buckets.get(keyRecord.id);
	if (!bucket) {
		bucket = { tokens: RATE_LIMIT_PER_MINUTE, lastRefill: now };
		buckets.set(keyRecord.id, bucket);
	}
	const elapsed = now - bucket.lastRefill;
	const refill = (elapsed / 60000) * RATE_LIMIT_PER_MINUTE;
	bucket.tokens = Math.min(RATE_LIMIT_PER_MINUTE, bucket.tokens + refill);
	bucket.lastRefill = now;
	if (bucket.tokens < 1) throw tooManyRequests();
	bucket.tokens -= 1;
}

// ---------- 积分 ----------

// 预检余额：不足抛 402，不扣款。用于执行前拦截，真正扣款在业务成功后进行
export function ensureCredits(keyRecord, cost) {
	if (cost > 0 && keyRecord.credits < cost) {
		throw paymentRequired(
			`本次调用需要 ${cost} 积分，当前余额 ${keyRecord.credits} 积分`
		);
	}
}

// 原子扣积分：业务成功后调用；余额不足抛 402；0 积分端点直接跳过
export function chargeCredits(keyRecord, cost, endpoint) {
	if (!cost || cost <= 0) return { creditsCharged: 0 };
	if (keyRecord.credits < cost) {
		throw paymentRequired(
			`本次调用需要 ${cost} 积分，当前余额 ${keyRecord.credits} 积分`
		);
	}
	keyRecord.credits -= cost;
	keyRecord.usage.totalCalls += 1;
	keyRecord.usage.creditsSpent += cost;
	keyRecord.usage.byEndpoint[endpoint] =
		(keyRecord.usage.byEndpoint[endpoint] || 0) + 1;
	saveKey(keyRecord);
	addLedgerEntry({
		keyId: keyRecord.id,
		keyName: keyRecord.name,
		endpoint,
		cost,
		balanceAfter: keyRecord.credits,
	});
	return { creditsCharged: cost };
}

// ---------- 统一入口 ----------
// scope: 所需权限范围；cost: 本次调用积分；endpoint: 计费/统计用的端点名
// 只做鉴权 / scope / 限流 / 余额预检，不扣款——扣款在业务成功后由 chargeCredits 执行，
// 保证参数错误等失败请求不扣积分
export function guardRequest(req, { scope, cost, endpoint }) {
	const keyRecord = authenticate(req);
	if (scope && !keyRecord.scopes.includes(scope)) {
		throw forbidden(`需要 scope: ${scope}，当前 Key 仅持有 [${keyRecord.scopes.join(", ")}]`);
	}
	checkRateLimit(keyRecord);
	ensureCredits(keyRecord, cost);
	return { keyRecord };
}
