// GET /api/agent/v1/design-types —— 6 形状 × 4 材质设计类型 + 渲染参数（免费，公共）
import { listDesignTypes } from "../../../../lib/agent/service";

export default async function handler(req, res) {
	if (req.method !== "GET") {
		res.setHeader("Allow", "GET");
		res.status(405).json({ error: { code: "method_not_allowed", message: "仅支持 GET" } });
		return;
	}
	res.setHeader("Cache-Control", "public, max-age=3600");
	res.status(200).json(listDesignTypes());
}
