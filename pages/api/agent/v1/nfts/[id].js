// GET /api/agent/v1/nfts/:id —— 单作品完整参数与渲染配方（2 积分）
// :id 接受作品 slug（如 plasma-knot）或 tokenId（如 3）
import { withAgent } from "../../../../../lib/agent/http";
import { CREDIT_COSTS } from "../../../../../lib/agent/schema";
import { getArtwork } from "../../../../../lib/agent/service";

export default withAgent(
	{ scope: "catalog:read", cost: CREDIT_COSTS.detail, endpoint: "detail" },
	async (req, res) => {
		const { id } = req.query;
		return getArtwork(id);
	}
);
