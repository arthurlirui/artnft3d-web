// /api/agent/v1/keys —— API Key 管理
// POST：管理员创建 Key（Authorization: Bearer <AGENT_ADMIN_API_KEY>），明文 Key 仅返回一次
// GET ：Key 持有者查询自身余额与用量（免费）
import { authenticate, authenticateAdmin } from "../../../../lib/agent/auth";
import { sendErrorResponse } from "../../../../lib/agent/errors";
import { createKey, getKeyInfo } from "../../../../lib/agent/service";

export default async function handler(req, res) {
	try {
		if (req.method === "POST") {
			const admin = authenticateAdmin(req);
			const body = req.body && typeof req.body === "object" ? req.body : {};
			const result = createKey({
				name: body.name,
				credits: body.credits,
				scopes: body.scopes,
			});
			res.status(201).json({
				key: result.key,
				keyRecord: result.keyRecord,
				warning: "请立即保存明文 Key，服务端只保存哈希，之后无法再次查看",
				adminMode: admin.devFallback
					? "dev-fallback（未设置 AGENT_ADMIN_API_KEY，仅开发环境放行）"
					: "env",
			});
			return;
		}

		if (req.method === "GET") {
			const keyRecord = authenticate(req);
			res.status(200).json(getKeyInfo(keyRecord));
			return;
		}

		res.setHeader("Allow", "GET, POST");
		res.status(405).json({
			error: { code: "method_not_allowed", message: "仅支持 GET / POST" },
		});
	} catch (err) {
		sendErrorResponse(res, err);
	}
}
