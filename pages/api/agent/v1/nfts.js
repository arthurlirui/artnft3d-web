// GET /api/agent/v1/nfts —— 搜索 / 列表 3D NFT（1 积分）
import { withAgent } from "../../../../lib/agent/http";
import { CREDIT_COSTS } from "../../../../lib/agent/schema";
import { searchArtworks } from "../../../../lib/agent/service";

export default withAgent(
	{ scope: "catalog:read", cost: CREDIT_COSTS.search, endpoint: "search" },
	async (req, res) => {
		const { query } = req;
		return searchArtworks({
			q: query.q,
			shape: query.shape,
			material: query.material,
			labels: query.labels,
			collection: query.collection,
			minPrice: query.minPrice,
			maxPrice: query.maxPrice,
			sort: query.sort,
			page: query.page,
			pageSize: query.pageSize,
		});
	}
);
