// POST /api/agent/mcp —— MCP（Model Context Protocol）端点
// Streamable HTTP 传输（无状态 JSON-RPC 2.0），鉴权与 REST 一致：Authorization: Bearer <API Key>
import { authenticate, checkRateLimit } from "../../../lib/agent/auth";
import { sendErrorResponse } from "../../../lib/agent/errors";
import { handleMcpRequest, mcpParseErrorResponse } from "../../../lib/agent/mcp";

export default async function handler(req, res) {
	try {
		if (req.method !== "POST") {
			res.setHeader("Allow", "POST");
			res.status(405).json({
				error: { code: "method_not_allowed", message: "MCP 端点仅支持 POST（JSON-RPC 2.0）" },
			});
			return;
		}

		// 鉴权 + 限流（一次），失败直接走 HTTP 层错误码
		const keyRecord = authenticate(req);
		checkRateLimit(keyRecord);

		// Pages Router 已自动解析 JSON body；异常时手工兜底
		let body = req.body;
		if (typeof body === "string") {
			try {
				body = JSON.parse(body);
			} catch {
				res.status(200).json(mcpParseErrorResponse());
				return;
			}
		}

		const response = await handleMcpRequest({ keyRecord }, body);
		res.status(200).json(response);
	} catch (err) {
		sendErrorResponse(res, err);
	}
}
