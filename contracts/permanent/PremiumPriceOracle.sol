// SPDX-License-Identifier: MIT
pragma solidity ^0.8.4;

import "./IPriceOracle.sol";

/**
 * @title PremiumPriceOracle
 * @dev A price oracle that supports premium pricing for specific domains
 */
contract PremiumPriceOracle is IPriceOracle {
    uint256 public immutable basePrice;
    uint256 public immutable premiumPrice;
    
    // Mapping of domain name hash to premium status
    mapping(bytes32 => bool) public premiumDomains;
    
    // Mapping of domain length to price multiplier (basis points, 10000 = 1x)
    mapping(uint256 => uint256) public lengthPricing;
    
    address public owner;
    
    event PremiumDomainSet(string indexed name, bytes32 indexed nameHash, bool isPremium);
    event LengthPricingSet(uint256 indexed length, uint256 multiplier);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    
    modifier onlyOwner() {
        require(msg.sender == owner, "Not the owner");
        _;
    }
    
    constructor(uint256 _basePrice, uint256 _premiumPrice) {
        basePrice = _basePrice;
        premiumPrice = _premiumPrice;
        owner = msg.sender;
        
        // Set default length-based pricing
        // 1-2 chars: 10x premium
        lengthPricing[1] = 100000; // 10x
        lengthPricing[2] = 100000; // 10x
        
        // 3 chars: 5x premium  
        lengthPricing[3] = 50000;  // 5x
        
        // 4 chars: 2x premium
        lengthPricing[4] = 20000;  // 2x
        
        // 5+ chars: base price
        lengthPricing[5] = 10000;  // 1x (default)
    }
    
    /**
     * @dev Returns the price for a domain registration
     * @param name The domain name
     * @return price The Price struct with base and premium costs
     * @dev Duration is ignored for permanent domains - price is always for permanent ownership
     */
    function price(
        string calldata name,
        uint256 /* expires */,
        uint256 /* duration */
    ) external view override returns (Price memory) {
        bytes32 nameHash = keccak256(bytes(name));
        uint256 nameLength = bytes(name).length;
        
        // Check if it's a specifically marked premium domain
        if (premiumDomains[nameHash]) {
            return Price({
                base: premiumPrice, // Fixed price for permanent ownership
                premium: 0
            });
        }

        // Apply length-based pricing
        uint256 multiplier = lengthPricing[nameLength];
        if (multiplier == 0) {
            // Default to base price for lengths not specifically set
            multiplier = 10000; // 1x
        }

        uint256 finalPrice = (basePrice * multiplier) / 10000; // No duration for permanent domains
        return Price({
            base: finalPrice,
            premium: 0
        });
    }
    
    /**
     * @dev Set premium status for specific domains
     * @param names Array of domain names
     * @param isPremium Whether these domains should be premium
     */
    function setPremiumDomains(string[] calldata names, bool isPremium) external onlyOwner {
        for (uint256 i = 0; i < names.length; i++) {
            bytes32 nameHash = keccak256(bytes(names[i]));
            premiumDomains[nameHash] = isPremium;
            emit PremiumDomainSet(names[i], nameHash, isPremium);
        }
    }
    
    /**
     * @dev Set pricing multiplier for specific name lengths
     * @param length The character length
     * @param multiplier The price multiplier in basis points (10000 = 1x)
     */
    function setLengthPricing(uint256 length, uint256 multiplier) external onlyOwner {
        require(length > 0, "Length must be greater than 0");
        require(multiplier > 0, "Multiplier must be greater than 0");
        
        lengthPricing[length] = multiplier;
        emit LengthPricingSet(length, multiplier);
    }
    
    /**
     * @dev Batch set pricing for multiple lengths
     */
    function setLengthPricingBatch(
        uint256[] calldata lengths,
        uint256[] calldata multipliers
    ) external onlyOwner {
        require(lengths.length == multipliers.length, "Arrays length mismatch");
        
        for (uint256 i = 0; i < lengths.length; i++) {
            require(lengths[i] > 0, "Length must be greater than 0");
            require(multipliers[i] > 0, "Multiplier must be greater than 0");
            
            lengthPricing[lengths[i]] = multipliers[i];
            emit LengthPricingSet(lengths[i], multipliers[i]);
        }
    }
    
    /**
     * @dev Check if a domain is premium
     */
    function isPremiumDomain(string calldata name) external view returns (bool) {
        bytes32 nameHash = keccak256(bytes(name));
        return premiumDomains[nameHash];
    }
    
    /**
     * @dev Get the price multiplier for a specific length
     */
    function getLengthMultiplier(uint256 length) external view returns (uint256) {
        uint256 multiplier = lengthPricing[length];
        return multiplier == 0 ? 10000 : multiplier; // Default to 1x if not set
    }
    
    /**
     * @dev Get pricing breakdown for a domain
     */
    function getPricingInfo(string calldata name) external view returns (
        bool isSpecificPremium,
        uint256 nameLength,
        uint256 lengthMultiplier,
        uint256 basePrice_,
        uint256 premiumPrice_
    ) {
        bytes32 nameHash = keccak256(bytes(name));
        nameLength = bytes(name).length;
        isSpecificPremium = premiumDomains[nameHash];
        lengthMultiplier = lengthPricing[nameLength];
        if (lengthMultiplier == 0) lengthMultiplier = 10000;
        basePrice_ = basePrice;
        premiumPrice_ = premiumPrice;
    }
    
    /**
     * @dev Transfer ownership
     */
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "New owner cannot be zero address");
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }
}
