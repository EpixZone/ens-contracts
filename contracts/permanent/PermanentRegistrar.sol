// SPDX-License-Identifier: MIT
pragma solidity ^0.8.4;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/introspection/IERC165.sol";
import "../registry/ENS.sol";

// Price oracle interface
interface IPriceOracle {
    struct Price { uint256 base; uint256 premium; }
    function price(string calldata name, uint256 expires, uint256 duration)
        external view returns (Price memory);
}

/**
 * @title PermanentRegistrar
 * @dev A registrar for permanent domain ownership - no renewals needed
 * Once you buy a domain, you own it forever (until you transfer it)
 */
contract PermanentRegistrar is Ownable, ReentrancyGuard {

    ENS public immutable ens;
    bytes32 public immutable baseNode; // namehash of the TLD (e.g., 'epix')
    
    IPriceOracle public priceOracle;
    
    // Mapping of label hash to owner
    mapping(bytes32 => address) public owners;
    
    // Mapping of label hash to registration timestamp
    mapping(bytes32 => uint256) public registrationTime;
    
    // Events
    event NameRegistered(
        string indexed label,
        bytes32 indexed labelHash,
        address indexed owner,
        uint256 cost
    );
    
    event NameTransferred(
        bytes32 indexed labelHash,
        address indexed previousOwner,
        address indexed newOwner
    );
    
    event PriceOracleChanged(address indexed previousOracle, address indexed newOracle);
    
    constructor(ENS _ens, bytes32 _baseNode, IPriceOracle _priceOracle) {
        ens = _ens;
        baseNode = _baseNode;
        priceOracle = _priceOracle;
    }
    
    /**
     * @dev Register a permanent domain
     * @param label The label to register (e.g., 'myname' for 'myname.epix')
     * @param owner The address that will own the domain
     */
    function register(
        string calldata label,
        address owner
    ) external payable nonReentrant {
        require(bytes(label).length >= 1, "Label cannot be empty");
        require(owner != address(0), "Invalid owner");
        
        bytes32 labelHash = keccak256(bytes(label));
        require(owners[labelHash] == address(0), "Name already registered");
        
        // Calculate price (duration doesn't matter for permanent registration)
        IPriceOracle.Price memory priceData = priceOracle.price(label, 0, 365 days);
        uint256 totalPrice = priceData.base + priceData.premium;
        
        require(msg.value >= totalPrice, "Insufficient payment");
        
        // Register the domain permanently
        owners[labelHash] = owner;
        registrationTime[labelHash] = block.timestamp;
        
        // Set the subdomain in ENS
        ens.setSubnodeOwner(baseNode, labelHash, owner);
        
        emit NameRegistered(label, labelHash, owner, totalPrice);
        
        // Refund excess payment
        if (msg.value > totalPrice) {
            payable(msg.sender).transfer(msg.value - totalPrice);
        }
    }
    
    /**
     * @dev Transfer ownership of a permanent domain
     * @param labelHash The hash of the label to transfer
     * @param newOwner The new owner address
     */
    function transfer(bytes32 labelHash, address newOwner) external {
        require(owners[labelHash] == msg.sender, "Not the owner");
        require(newOwner != address(0), "Invalid new owner");
        
        address previousOwner = owners[labelHash];
        owners[labelHash] = newOwner;
        
        // Update ENS registry
        ens.setSubnodeOwner(baseNode, labelHash, newOwner);
        
        emit NameTransferred(labelHash, previousOwner, newOwner);
    }
    
    /**
     * @dev Check if a domain is available for registration
     * @param label The label to check
     * @return available True if the domain is available
     */
    function available(string calldata label) external view returns (bool) {
        bytes32 labelHash = keccak256(bytes(label));
        return owners[labelHash] == address(0);
    }
    
    /**
     * @dev Get the owner of a domain
     * @param label The label to check
     * @return owner The owner address (zero address if not registered)
     */
    function ownerOf(string calldata label) external view returns (address) {
        bytes32 labelHash = keccak256(bytes(label));
        return owners[labelHash];
    }
    
    /**
     * @dev Get registration info for a domain
     * @param label The label to check
     * @return owner The owner address
     * @return registeredAt When the domain was registered
     */
    function getRegistrationInfo(string calldata label) 
        external view returns (address owner, uint256 registeredAt) {
        bytes32 labelHash = keccak256(bytes(label));
        return (owners[labelHash], registrationTime[labelHash]);
    }
    
    /**
     * @dev Calculate the price for registering a domain
     * @param label The label to price
     * @return price The total price in wei
     */
    function getPrice(string calldata label) external view returns (uint256) {
        IPriceOracle.Price memory priceData = priceOracle.price(label, 0, 365 days);
        return priceData.base + priceData.premium;
    }
    
    /**
     * @dev Update the price oracle (only owner)
     * @param _priceOracle The new price oracle address
     */
    function setPriceOracle(IPriceOracle _priceOracle) external onlyOwner {
        address previousOracle = address(priceOracle);
        priceOracle = _priceOracle;
        emit PriceOracleChanged(previousOracle, address(_priceOracle));
    }
    
    /**
     * @dev Withdraw contract balance (only owner)
     */
    function withdraw() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No funds to withdraw");
        payable(owner()).transfer(balance);
    }
    
    /**
     * @dev Emergency function to recover a domain (only owner)
     * This should only be used in extreme cases (e.g., legal requirements)
     */
    function emergencyReclaim(bytes32 labelHash, address newOwner) external onlyOwner {
        require(owners[labelHash] != address(0), "Domain not registered");
        
        address previousOwner = owners[labelHash];
        owners[labelHash] = newOwner;
        
        // Update ENS registry
        ens.setSubnodeOwner(baseNode, labelHash, newOwner);
        
        emit NameTransferred(labelHash, previousOwner, newOwner);
    }
}
