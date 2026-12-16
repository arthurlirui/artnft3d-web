// POST /api/agent/v1/license/validate —— 验证授权书签名与有效期（免费，公共端点）
// 请求体：{ license: "<JWT>" }；应用侧也可用 AGENT_LICENSE_SECRET 自行离线验签
import { sendErrorResponse, badRequest } from "../../../../../lib/agent/errors";
import { validateLicenseService } from "../../../../../lib/agent/service";

export default async function handler(req, res) {
	try {
		if (req.method !== "POST") {
			res.setHeader("Allow", "POST");
			res.status(405).json({ error: { code: "method_not_allowed", message: "仅支持 POST" } });
			return;
		}
		const body = req.body && typeof req.body === "object" ? req.body : {};
		if (!body.license || typeof body.license !== "string") {
			throw badRequest("请求体必须包含 license 字段（授权书 JWT 字符串）");
		}
		const result = validateLicenseService(body.license);
		if (result.valid) {
			res.status(200).json({
				valid: true,
				licensePayload: result.licensePayload,
				expiresAt: new Date(result.licensePayload.exp * 1000).toISOString(),
			});
		} else {
			res.status(200).json({ valid: false, reason: result.reason });
		}
	} catch (err) {
		sendErrorResponse(res, err);
	}
}
