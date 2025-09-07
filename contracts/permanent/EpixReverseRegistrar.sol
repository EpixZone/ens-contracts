// SPDX-License-Identifier: MIT
pragma solidity ^0.8.4;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title EpixReverseRegistrar
 * @dev Simple reverse registrar for .epix domains
 * Maps addresses to their registered .epix domain names
 */
contract EpixReverseRegistrar is Ownable {
    
    // Mapping from address to domain name (without .epix suffix)
    mapping(address => string) public addressToName;
    
    // Mapping from domain name to address (for verification)
    mapping(string => address) public nameToAddress;
    
    // The permanent registrar contract
    address public immutable permanentRegistrar;
    
    event NameSet(address indexed addr, string name);
    event NameCleared(address indexed addr, string name);
    
    constructor(address _permanentRegistrar) {
        permanentRegistrar = _permanentRegistrar;
    }
    
    /**
     * @dev Set reverse DNS for an address (only domain owner can call)
     * @param name The domain name (without .epix suffix)
     */
    function setName(string calldata name) external {
        require(bytes(name).length > 0, "Name cannot be empty");
        
        // Verify the caller owns this domain
        require(isDomainOwner(msg.sender, name), "Not domain owner");
        
        // Clear previous mapping if exists
        string memory oldName = addressToName[msg.sender];
        if (bytes(oldName).length > 0) {
            delete nameToAddress[oldName];
            emit NameCleared(msg.sender, oldName);
        }
        
        // Set new mapping
        addressToName[msg.sender] = name;
        nameToAddress[name] = msg.sender;
        
        emit NameSet(msg.sender, name);
    }
    
    /**
     * @dev Clear reverse DNS for caller's address
     */
    function clearName() external {
        string memory name = addressToName[msg.sender];
        require(bytes(name).length > 0, "No name set");
        
        delete addressToName[msg.sender];
        delete nameToAddress[name];
        
        emit NameCleared(msg.sender, name);
    }
    
    /**
     * @dev Get the domain name for an address
     * @param addr The address to lookup
     * @return The domain name (without .epix suffix), empty if not set
     */
    function nameForAddr(address addr) external view returns (string memory) {
        return addressToName[addr];
    }
    
    /**
     * @dev Get the full domain name for an address (with .epix suffix)
     * @param addr The address to lookup
     * @return The full domain name with .epix suffix
     */
    function fullNameForAddr(address addr) external view returns (string memory) {
        string memory name = addressToName[addr];
        if (bytes(name).length == 0) {
            return "";
        }
        return string(abi.encodePacked(name, ".epix"));
    }
    
    /**
     * @dev Check if an address owns a specific domain
     * @param addr The address to check
     * @param name The domain name to check
     * @return True if the address owns the domain
     */
    function isDomainOwner(address addr, string memory name) public view returns (bool) {
        // Call the permanent registrar to check ownership
        try IPermanentRegistrar(permanentRegistrar).ownerOf(name) returns (address owner) {
            return owner == addr;
        } catch {
            return false;
        }
    }
    
    /**
     * @dev Admin function to set name for any address (emergency use)
     * @param addr The address to set name for
     * @param name The domain name
     */
    function setNameForAddr(address addr, string calldata name) external onlyOwner {
        require(bytes(name).length > 0, "Name cannot be empty");
        
        // Clear previous mappings
        string memory oldName = addressToName[addr];
        if (bytes(oldName).length > 0) {
            delete nameToAddress[oldName];
        }
        
        address oldAddr = nameToAddress[name];
        if (oldAddr != address(0)) {
            delete addressToName[oldAddr];
        }
        
        // Set new mapping
        addressToName[addr] = name;
        nameToAddress[name] = addr;
        
        emit NameSet(addr, name);
    }
}

// Interface for the permanent registrar
interface IPermanentRegistrar {
    function ownerOf(string calldata label) external view returns (address);
}
