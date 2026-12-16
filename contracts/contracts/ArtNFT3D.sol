// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import {ERC2981} from "@openzeppelin/contracts/token/common/ERC2981.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title ArtNFT3D
 * @notice ERC-721 for 1/1 real-time 3D artworks with a built-in fixed-price
 *         marketplace. Token URIs point to IPFS (or on-chain data:) metadata
 *         that contains the procedural "style recipe" (form, material,
 *         palette, seed) so any renderer can reproduce the piece forever.
 *         Enforces ERC-2981 creator royalties on marketplace sales.
 */
contract ArtNFT3D is ERC721, ERC721URIStorage, ERC2981, Ownable {
    uint256 public nextTokenId;
    uint256 public mintPrice;
    string public contractURI_;

    /// @notice Fixed sale price in wei; 0 = not listed.
    mapping(uint256 => uint256) public priceOf;

    event Minted(address indexed to, uint256 indexed tokenId, string tokenURI);
    event MintPriceUpdated(uint256 oldPrice, uint256 newPrice);
    event Listed(uint256 indexed tokenId, address indexed seller, uint256 price);
    event Unlisted(uint256 indexed tokenId);
    event Sold(
        uint256 indexed tokenId,
        address indexed seller,
        address indexed buyer,
        uint256 price
    );

    error InsufficientValue(uint256 sent, uint256 required);
    error NotListed(uint256 tokenId);
    error NotOwnerOrApproved(uint256 tokenId, address caller);
    error TransferFailed();

    /**
     * @param _mintPrice        cost to mint one piece, in wei (e.g. 0.01 ether)
     * @param _royaltyNumerator royalty fraction per ERC-2981 (500 / 10000 = 5%)
     * @param _contractURI      IPFS URI for collection-level metadata
     */
    constructor(
        uint256 _mintPrice,
        uint96 _royaltyNumerator,
        string memory _contractURI
    ) ERC721("ArtNFT3D", "AN3D") Ownable(msg.sender) {
        mintPrice = _mintPrice;
        contractURI_ = _contractURI;
        _setDefaultRoyalty(msg.sender, _royaltyNumerator);
    }

    /**
     * @notice Mint a new 1/1 piece. Excess payment is refunded.
     * @param _tokenURI IPFS (or data:) URI of the token metadata JSON.
     * @return tokenId The id assigned to the new piece.
     */
    function mint(string memory _tokenURI) external payable returns (uint256 tokenId) {
        if (msg.value < mintPrice) {
            revert InsufficientValue(msg.value, mintPrice);
        }

        tokenId = nextTokenId++;
        _safeMint(msg.sender, tokenId);
        _setTokenURI(tokenId, _tokenURI);
        emit Minted(msg.sender, tokenId, _tokenURI);

        uint256 refund = msg.value - mintPrice;
        if (refund > 0) {
            (bool ok, ) = payable(msg.sender).call{value: refund}("");
            if (!ok) revert TransferFailed();
        }
    }

    /**
     * @notice List a piece you own (or are approved for) at a fixed price.
     *         Because this contract is also the marketplace, no separate
     *         approval is needed for `buy` — the sale settles in-contract.
     */
    function list(uint256 tokenId, uint256 price) external {
        address tokenOwner = ownerOf(tokenId);
        if (msg.sender != tokenOwner && getApproved(tokenId) != msg.sender) {
            revert NotOwnerOrApproved(tokenId, msg.sender);
        }
        priceOf[tokenId] = price;
        emit Listed(tokenId, tokenOwner, price);
    }

    function unlist(uint256 tokenId) external {
        if (msg.sender != ownerOf(tokenId)) {
            revert NotOwnerOrApproved(tokenId, msg.sender);
        }
        priceOf[tokenId] = 0;
        emit Unlisted(tokenId);
    }

    /**
     * @notice Buy a listed piece at its fixed price. Pays the seller minus
     *         the ERC-2981 royalty, pays the royalty receiver, refunds any
     *         overpayment, and transfers the token to the buyer.
     */
    function buy(uint256 tokenId) external payable {
        uint256 price = priceOf[tokenId];
        if (price == 0) revert NotListed(tokenId);
        if (msg.value < price) revert InsufficientValue(msg.value, price);

        address seller = ownerOf(tokenId);
        (address royaltyReceiver, uint256 royaltyAmount) = royaltyInfo(tokenId, price);
        uint256 sellerAmount = price - royaltyAmount;

        priceOf[tokenId] = 0;
        _transfer(seller, msg.sender, tokenId);
        emit Sold(tokenId, seller, msg.sender, price);

        if (sellerAmount > 0) {
            (bool okSeller, ) = payable(seller).call{value: sellerAmount}("");
            if (!okSeller) revert TransferFailed();
        }
        if (royaltyAmount > 0 && royaltyReceiver != address(0)) {
            (bool okRoyalty, ) = payable(royaltyReceiver).call{value: royaltyAmount}("");
            if (!okRoyalty) revert TransferFailed();
        }

        uint256 refund = msg.value - price;
        if (refund > 0) {
            (bool okRefund, ) = payable(msg.sender).call{value: refund}("");
            if (!okRefund) revert TransferFailed();
        }
    }

    function setMintPrice(uint256 _mintPrice) external onlyOwner {
        emit MintPriceUpdated(mintPrice, _mintPrice);
        mintPrice = _mintPrice;
    }

    function setDefaultRoyalty(address receiver, uint96 numerator) external onlyOwner {
        _setDefaultRoyalty(receiver, numerator);
    }

    function withdraw() external onlyOwner {
        (bool ok, ) = payable(owner()).call{value: address(this).balance}("");
        if (!ok) revert TransferFailed();
    }

    function contractURI() external view returns (string memory) {
        return contractURI_;
    }

    // ----- overrides -----

    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721URIStorage, ERC2981)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
