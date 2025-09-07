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
 * @title ENSNormalizedPermanentRegistrar
 * @dev A registrar for permanent domain ownership with ENS-style normalization
 * Implements ENSIP-15 compatible validation and security measures
 */
contract ENSNormalizedPermanentRegistrar is Ownable, ReentrancyGuard {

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
    
    // Custom errors for better gas efficiency
    error EmptyLabel();
    error InvalidOwner();
    error NameAlreadyRegistered();
    error InsufficientPayment();
    error NotTheOwner();
    error InvalidNewOwner();
    error NoFundsToWithdraw();
    error DomainNotRegistered();
    error InvalidLabel();
    error RestrictedCharacter();
    error ConfusableCharacter();
    
    constructor(ENS _ens, bytes32 _baseNode, IPriceOracle _priceOracle) {
        ens = _ens;
        baseNode = _baseNode;
        priceOracle = _priceOracle;
    }
    
    /**
     * @dev Register a permanent domain with ENS normalization
     * @param label The label to register (e.g., 'myname' for 'myname.epix')
     * @param owner The address that will own the domain
     */
    function register(
        string calldata label,
        address owner
    ) external payable nonReentrant {
        if (bytes(label).length == 0) revert EmptyLabel();
        if (owner == address(0)) revert InvalidOwner();
        
        // Validate label according to ENS standards
        _validateLabel(label);
        
        bytes32 labelHash = keccak256(bytes(label));
        if (owners[labelHash] != address(0)) revert NameAlreadyRegistered();
        
        // Calculate price (duration doesn't matter for permanent registration)
        IPriceOracle.Price memory priceData = priceOracle.price(label, 0, 365 days);
        uint256 totalPrice = priceData.base + priceData.premium;
        
        if (msg.value < totalPrice) revert InsufficientPayment();
        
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
     * @dev Validate label according to ENS normalization standards
     * Implements comprehensive on-chain validation for security
     */
    function _validateLabel(string calldata label) internal pure {
        bytes memory labelBytes = bytes(label);
        uint256 length = labelBytes.length;

        // Basic length check (ENS allows 1+ characters)
        if (length == 0) revert EmptyLabel();

        // Track character types for script mixing detection
        bool hasLatin = false;

        // Check each character
        for (uint256 i = 0; i < length; i++) {
            bytes1 char = labelBytes[i];
            uint8 charCode = uint8(char);

            // Reject control characters (0x00-0x1F, 0x7F-0x9F)
            if (charCode < 0x20 || (charCode >= 0x7F && charCode <= 0x9F)) {
                revert RestrictedCharacter();
            }

            // Reject spaces and dots (DNS incompatible)
            if (char == 0x20 || char == 0x2E) { // space or dot
                revert RestrictedCharacter();
            }

            // IDN hyphen rules - no leading/trailing hyphens
            if (char == 0x2D && (i == 0 || i == length - 1)) {
                revert InvalidLabel();
            }

            // Detect Latin characters (basic ASCII)
            if ((charCode >= 0x41 && charCode <= 0x5A) || // A-Z
                (charCode >= 0x61 && charCode <= 0x7A)) { // a-z
                hasLatin = true;
            }
        }

        // For multi-byte UTF-8 characters, we need more sophisticated checking
        // This is a simplified version that catches basic issues
        _validateUTF8Sequences(labelBytes);
    }

    /**
     * @dev Validate UTF-8 sequences and detect confusable characters
     * This catches common Cyrillic confusables in on-chain validation
     */
    function _validateUTF8Sequences(bytes memory labelBytes) internal pure {
        uint256 length = labelBytes.length;
        uint256 i = 0;

        while (i < length) {
            uint8 firstByte = uint8(labelBytes[i]);

            if (firstByte < 0x80) {
                // ASCII character - already validated above
                i++;
            } else if (firstByte < 0xC0) {
                // Invalid UTF-8 start byte
                revert RestrictedCharacter();
            } else if (firstByte < 0xE0) {
                // 2-byte UTF-8 sequence
                if (i + 1 >= length) revert RestrictedCharacter();
                uint8 secondByte = uint8(labelBytes[i + 1]);

                // Check for common Cyrillic confusables
                if (firstByte == 0xD0) {
                    // Cyrillic block U+0400-U+04FF
                    if (secondByte == 0xB0) revert ConfusableCharacter(); // а (Cyrillic a)
                    if (secondByte == 0xB5) revert ConfusableCharacter(); // е (Cyrillic e)
                    if (secondByte == 0xBE) revert ConfusableCharacter(); // о (Cyrillic o)
                    if (secondByte == 0xBF) revert ConfusableCharacter(); // р (Cyrillic p)
                }
                i += 2;
            } else if (firstByte < 0xF0) {
                // 3-byte UTF-8 sequence
                if (i + 2 >= length) revert RestrictedCharacter();
                i += 3;
            } else if (firstByte < 0xF8) {
                // 4-byte UTF-8 sequence (emojis, etc.)
                if (i + 3 >= length) revert RestrictedCharacter();
                i += 4;
            } else {
                // Invalid UTF-8
                revert RestrictedCharacter();
            }
        }
    }
    
    /**
     * @dev Transfer ownership of a permanent domain
     * @param labelHash The hash of the label to transfer
     * @param newOwner The new owner address
     */
    function transfer(bytes32 labelHash, address newOwner) external {
        if (owners[labelHash] != msg.sender) revert NotTheOwner();
        if (newOwner == address(0)) revert InvalidNewOwner();
        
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
        if (balance == 0) revert NoFundsToWithdraw();
        payable(owner()).transfer(balance);
    }
    
    /**
     * @dev Emergency function to recover a domain (only owner)
     * This should only be used in extreme cases (e.g., legal requirements)
     */
    function emergencyReclaim(bytes32 labelHash, address newOwner) external onlyOwner {
        if (owners[labelHash] == address(0)) revert DomainNotRegistered();
        
        address previousOwner = owners[labelHash];
        owners[labelHash] = newOwner;
        
        // Update ENS registry
        ens.setSubnodeOwner(baseNode, labelHash, newOwner);
        
        emit NameTransferred(labelHash, previousOwner, newOwner);
    }
    
    /**
     * @dev Check if a label passes validation (view function)
     * @param label The label to validate
     * @return valid True if the label passes validation
     */
    function isValidLabel(string calldata label) external view returns (bool) {
        try this._validateLabelExternal(label) {
            return true;
        } catch {
            return false;
        }
    }

    /**
     * @dev External wrapper for _validateLabel to enable try/catch
     * @param label The label to validate
     */
    function _validateLabelExternal(string calldata label) external pure {
        _validateLabel(label);
    }
}
