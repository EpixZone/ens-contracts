// SPDX-License-Identifier: MIT
pragma solidity ^0.8.4;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title SimpleFixedPriceOracle
 * @dev A simple price oracle that charges a fixed price for all domains
 * Can be easily replaced with a more sophisticated oracle later
 */
contract SimpleFixedPriceOracle is Ownable {
    
    struct Price {
        uint256 base;
        uint256 premium;
    }
    
    // Fixed price for all domains (in wei)
    uint256 public basePrice;
    
    // Premium price (set to 0 for no premium)
    uint256 public premiumPrice;
    
    event PriceChanged(uint256 newBasePrice, uint256 newPremiumPrice);
    
    constructor(uint256 _basePrice) {
        basePrice = _basePrice;
        premiumPrice = 0; // No premium initially
    }
    
    /**
     * @dev Returns the price for registering a name
     * @param name The name being registered (unused in fixed pricing)
     * @param expires When the name expires (unused in fixed pricing)  
     * @param duration How long the name is being registered for (unused for permanent)
     * @return price The Price struct with base and premium costs
     */
    function price(
        string calldata name,
        uint256 expires, 
        uint256 duration
    ) external view returns (Price memory) {
        // For permanent domains, duration doesn't matter
        // Always return the fixed base price
        return Price({
            base: basePrice,
            premium: premiumPrice
        });
    }
    
    /**
     * @dev Update the base price (only owner)
     * @param _newBasePrice New base price in wei
     */
    function setBasePrice(uint256 _newBasePrice) external onlyOwner {
        basePrice = _newBasePrice;
        emit PriceChanged(_newBasePrice, premiumPrice);
    }
    
    /**
     * @dev Update the premium price (only owner)
     * @param _newPremiumPrice New premium price in wei
     */
    function setPremiumPrice(uint256 _newPremiumPrice) external onlyOwner {
        premiumPrice = _newPremiumPrice;
        emit PriceChanged(basePrice, _newPremiumPrice);
    }
    
    /**
     * @dev Update both prices at once (only owner)
     * @param _newBasePrice New base price in wei
     * @param _newPremiumPrice New premium price in wei
     */
    function setPrices(uint256 _newBasePrice, uint256 _newPremiumPrice) external onlyOwner {
        basePrice = _newBasePrice;
        premiumPrice = _newPremiumPrice;
        emit PriceChanged(_newBasePrice, _newPremiumPrice);
    }
}
