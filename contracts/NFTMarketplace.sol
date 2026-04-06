// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract NFTMarketplace is ERC721URIStorage, Ownable {
    uint256 private _nextTokenId;

    struct Listing {
        uint256 price;
        address seller;
        bool listed;
    }

    mapping(uint256 => Listing) public listings;
    mapping(uint256 => bytes32) public tokenFileHash;
    mapping(uint256 => bool) public tokenSoulbound;
    mapping(uint256 => address[]) public ownershipHistory;

    event NFTMinted(
        uint256 indexed tokenId,
        address indexed creator,
        string tokenURI,
        bytes32 fileHash,
        bool isSoulbound
    );
    event NFTListed(uint256 indexed tokenId, uint256 price, address indexed seller);
    event NFTSold(uint256 indexed tokenId, uint256 price, address indexed buyer, address seller);

    constructor() ERC721("TrustNFT", "TNFT") Ownable() {}

    function mintNFT(string memory tokenURI, bytes32 fileHash, bool isSoulbound) external returns (uint256) {
        uint256 tokenId = _nextTokenId;
        _nextTokenId += 1;

        _safeMint(msg.sender, tokenId);
        _setTokenURI(tokenId, tokenURI);

        tokenFileHash[tokenId] = fileHash;
        tokenSoulbound[tokenId] = isSoulbound;
        ownershipHistory[tokenId].push(msg.sender);

        emit NFTMinted(tokenId, msg.sender, tokenURI, fileHash, isSoulbound);
        return tokenId;
    }

    function nextTokenId() external view returns (uint256) {
        return _nextTokenId;
    }

    function listNFT(uint256 tokenId, uint256 price) external {
        require(ownerOf(tokenId) == msg.sender, "Not token owner");
        require(!tokenSoulbound[tokenId], "Soulbound token cannot be listed");
        require(price > 0, "Price must be > 0");

        listings[tokenId] = Listing({
            price: price,
            seller: msg.sender,
            listed: true
        });

        emit NFTListed(tokenId, price, msg.sender);
    }

    function buyNFT(uint256 tokenId) external payable {
        Listing memory listing = listings[tokenId];
        require(listing.listed, "Token not listed");
        require(msg.value == listing.price, "Incorrect payment");
        require(ownerOf(tokenId) == listing.seller, "Seller no longer owner");
        require(!tokenSoulbound[tokenId], "Soulbound token cannot be sold");

        delete listings[tokenId];

        _transfer(listing.seller, msg.sender, tokenId);
        ownershipHistory[tokenId].push(msg.sender);

        payable(listing.seller).transfer(msg.value);

        emit NFTSold(tokenId, msg.value, msg.sender, listing.seller);
    }

    function transferNFT(uint256 tokenId, address to) external {
        require(ownerOf(tokenId) == msg.sender, "Not token owner");
        require(!tokenSoulbound[tokenId], "Soulbound token cannot be transferred");
        _transfer(msg.sender, to, tokenId);
        ownershipHistory[tokenId].push(to);
    }

    function transferFrom(address from, address to, uint256 tokenId) public override(ERC721, IERC721) {
        require(!tokenSoulbound[tokenId], "Soulbound token cannot be transferred");
        super.transferFrom(from, to, tokenId);
        ownershipHistory[tokenId].push(to);
    }

    function safeTransferFrom(address from, address to, uint256 tokenId) public override(ERC721, IERC721) {
        require(!tokenSoulbound[tokenId], "Soulbound token cannot be transferred");
        super.safeTransferFrom(from, to, tokenId);
        ownershipHistory[tokenId].push(to);
    }

    function safeTransferFrom(address from, address to, uint256 tokenId, bytes memory data) public override(ERC721, IERC721) {
        require(!tokenSoulbound[tokenId], "Soulbound token cannot be transferred");
        super.safeTransferFrom(from, to, tokenId, data);
        ownershipHistory[tokenId].push(to);
    }

    function getOwnershipHistory(uint256 tokenId) external view returns (address[] memory) {
        return ownershipHistory[tokenId];
    }

    function getListing(uint256 tokenId) external view returns (Listing memory) {
        return listings[tokenId];
    }

    function burnNFT(uint256 tokenId) external {
        require(ownerOf(tokenId) == msg.sender || msg.sender == owner(), "Not the owner or contract owner");
        _burn(tokenId);
        delete listings[tokenId];
        delete tokenFileHash[tokenId];
        delete tokenSoulbound[tokenId];
        delete ownershipHistory[tokenId];
    }
}
