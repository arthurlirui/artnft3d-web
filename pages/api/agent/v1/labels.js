// GET /api/agent/v1/labels —— 标签体系（免费，公共，供智能体构建搜索查询）
import { listLabels } from "../../../../lib/agent/service";

export default async function handler(req, res) {
	if (req.method !== "GET") {
		res.setHeader("Allow", "GET");
		res.status(405).json({ error: { code: "method_not_allowed", message: "仅支持 GET" } });
		return;
	}
	res.setHeader("Cache-Control", "public, max-age=3600");
	res.status(200).json(listLabels());
}
