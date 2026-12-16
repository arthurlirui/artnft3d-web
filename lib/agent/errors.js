// 统一错误封装：所有 REST / MCP 错误走同一结构 { error: { code, message, creditsCharged } }

export class ApiError extends Error {
	constructor(status, code, message) {
		super(message);
		this.status = status;
		this.code = code;
	}
}

export function badRequest(message) {
	return new ApiError(400, "invalid_params", message);
}

export function notFound(message) {
	return new ApiError(404, "not_found", message);
}

export function unauthorized(message = "缺少或无效的 API Key，请在 Authorization 头携带 Bearer <key>") {
	return new ApiError(401, "unauthorized", message);
}

export function forbidden(message = "该 API Key 没有所需的权限范围（scope）") {
	return new ApiError(403, "forbidden", message);
}

export function paymentRequired(message = "积分余额不足，请充值后重试") {
	return new ApiError(402, "insufficient_credits", message);
}

export function tooManyRequests(message = "请求过于频繁，已触发限流（每分钟 60 次）") {
	return new ApiError(429, "rate_limited", message);
}

export function serviceUnavailable(message) {
	return new ApiError(503, "service_unavailable", message);
}

export function sendErrorResponse(res, err) {
	const status = err instanceof ApiError ? err.status : 500;
	const body = {
		error: {
			code: err instanceof ApiError ? err.code : "internal_error",
			message:
				err instanceof ApiError ? err.message : "服务内部错误，请稍后重试",
		},
	};
	if (!(err instanceof ApiError)) {
		console.error("[agent-api] unhandled error:", err);
	}
	res.status(status).json(body);
}
