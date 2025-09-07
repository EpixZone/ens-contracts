// SPDX-License-Identifier: MIT
pragma solidity ^0.8.4;

/**
 * @title IPriceOracle
 * @dev Interface for price oracles used by the permanent registrar
 */
interface IPriceOracle {
    struct Price {
        uint256 base;
        uint256 premium;
    }
    
    /**
     * @dev Returns the price for a domain registration
     * @param name The domain name
     * @param expires When the name expires
     * @param duration How long the name is being registered for
     * @return price The Price struct with base and premium costs
     */
    function price(
        string calldata name,
        uint256 expires,
        uint256 duration
    ) external view returns (Price memory);
}
