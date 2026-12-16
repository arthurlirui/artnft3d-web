// REST 路由包装器：统一鉴权 → 计费 → 执行 → 错误封装
// 用法：
//   export default withAgent({ scope: "catalog:read", cost: CREDIT_COSTS.search, endpoint: "search" },
//     async (req, res, ctx) => { res.status(200).json(await searchArtworks(parse(req.query))) })

import { guardRequest, authenticate, chargeCredits } from "./auth";
import { sendErrorResponse, badRequest } from "./errors";

export function withAgent(options, handler) {
	const {
		scope = null,
		cost = 0,
		endpoint = "unknown",
		auth = true,
		method = "GET",
	} = options;
	return async (req, res) => {
		try {
			// 强制 HTTP 方法，避免 POST 等误用请求命中 GET 端点并被计费
			if (req.method !== method) {
				res.setHeader("Allow", method);
				res.status(405).json({
					error: { code: "method_not_allowed", message: `该端点仅支持 ${method}` },
				});
				return;
			}
			let ctx = { keyRecord: null, creditsCharged: 0 };
			if (auth) {
				if (cost > 0 || scope) {
					// 鉴权 + scope + 限流 + 余额预检（不扣款）
					ctx = guardRequest(req, { scope, cost, endpoint });
				} else {
					// 0 积分但需要 Key 的端点：仅验身份与限流
					ctx.keyRecord = authenticate(req);
				}
			}
			const data = await handler(req, res, ctx);
			// 业务成功后才真正扣积分（参数错误等失败请求不扣费）
			if (cost > 0 && ctx.keyRecord) {
				ctx.creditsCharged = chargeCredits(ctx.keyRecord, cost, endpoint).creditsCharged;
			}
			// handler 未自行 res.json 时统一输出（成功响应附上本次扣费）
			if (data !== undefined && !res.writableEnded) {
				res.status(200).json({
					...data,
					creditsCharged: ctx.creditsCharged,
					creditsRemaining: ctx.keyRecord ? ctx.keyRecord.credits : undefined,
				});
			}
		} catch (err) {
			sendErrorResponse(res, err);
		}
	};
}

// POST body 解析（Pages Router 已自动解析 JSON body，这里做存在性校验）
export function requireJsonBody(req) {
	if (!req.body || typeof req.body !== "object") {
		throw badRequest("请求体必须是 JSON 对象");
	}
	return req.body;
}
