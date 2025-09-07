// SPDX-License-Identifier: MIT
pragma solidity ^0.8.4;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title EpixProfileManager
 * @dev Manages profile data for .epix domains using direct storage
 */
contract EpixProfileManager is Ownable {

    // The permanent registrar contract
    address public immutable permanentRegistrar;

    // Profile data storage: domain => field => value
    mapping(string => mapping(string => string)) public profiles;

    // xID authentication addresses: domain => authentication address
    mapping(string => address) public xIDs;

    // Standard profile fields - only safe, non-impersonatable fields
    string[] public standardFields = [
        "name",           // Display name
        "description",    // Bio/description
        "avatar",         // Avatar image URL/IPFS hash
        "url",            // Website URL
        "email",          // Email address
        "timezone"        // Timezone (stored as integer ID)
    ];

    // Timezone mapping: ID => IANA timezone string
    mapping(uint8 => string) public timezones;
    uint8 public timezoneCount;
    
    event ProfileUpdated(string indexed domain, string indexed field, string value);
    event ProfileCleared(string indexed domain);
    event XIDUpdated(string indexed domain, address indexed oldXID, address indexed newXID);
    
    constructor(address _permanentRegistrar) {
        permanentRegistrar = _permanentRegistrar;
        _initializeTimezones();
    }

    /**
     * @dev Initialize timezone mappings
     */
    function _initializeTimezones() private {
        // Initialize timezone mappings with IANA standard timezones
        timezones[0] = ""; // Empty/not set
        timezones[1] = "UTC";
        timezones[2] = "America/New_York";
        timezones[3] = "America/Chicago";
        timezones[4] = "America/Denver";
        timezones[5] = "America/Los_Angeles";
        timezones[6] = "America/Anchorage";
        timezones[7] = "Pacific/Honolulu";
        timezones[8] = "America/Toronto";
        timezones[9] = "America/Vancouver";
        timezones[10] = "America/Mexico_City";
        timezones[11] = "America/Sao_Paulo";
        timezones[12] = "America/Argentina/Buenos_Aires";
        timezones[13] = "Europe/London";
        timezones[14] = "Europe/Paris";
        timezones[15] = "Europe/Berlin";
        timezones[16] = "Europe/Rome";
        timezones[17] = "Europe/Madrid";
        timezones[18] = "Europe/Amsterdam";
        timezones[19] = "Europe/Stockholm";
        timezones[20] = "Europe/Moscow";
        timezones[21] = "Europe/Istanbul";
        timezones[22] = "Asia/Tokyo";
        timezones[23] = "Asia/Shanghai";
        timezones[24] = "Asia/Hong_Kong";
        timezones[25] = "Asia/Singapore";
        timezones[26] = "Asia/Seoul";
        timezones[27] = "Asia/Kolkata";
        timezones[28] = "Asia/Dubai";
        timezones[29] = "Asia/Bangkok";
        timezones[30] = "Asia/Manila";
        timezones[31] = "Australia/Sydney";
        timezones[32] = "Australia/Melbourne";
        timezones[33] = "Australia/Perth";
        timezones[34] = "Pacific/Auckland";
        timezones[35] = "Africa/Cairo";
        timezones[36] = "Africa/Johannesburg";
        timezones[37] = "Africa/Lagos";
        timezones[38] = "Africa/Nairobi";

        timezoneCount = 38;
    }
    
    /**
     * @dev Set a profile field for a domain
     * @param domain The domain name (without .epix)
     * @param field The field name
     * @param value The field value
     */
    function setProfileField(string calldata domain, string calldata field, string calldata value) external {
        require(isDomainOwner(msg.sender, domain), "Not domain owner");

        profiles[domain][field] = value;

        emit ProfileUpdated(domain, field, value);
    }
    
    /**
     * @dev Set multiple profile fields at once
     * @param domain The domain name (without .epix)
     * @param fields Array of field names
     * @param values Array of field values
     */
    function setProfileFields(
        string calldata domain,
        string[] calldata fields,
        string[] calldata values
    ) external {
        require(fields.length == values.length, "Arrays length mismatch");
        require(isDomainOwner(msg.sender, domain), "Not domain owner");

        for (uint i = 0; i < fields.length; i++) {
            profiles[domain][fields[i]] = values[i];
            emit ProfileUpdated(domain, fields[i], values[i]);
        }
    }
    
    /**
     * @dev Get a profile field for a domain
     * @param domain The domain name (without .epix)
     * @param field The field name
     * @return The field value
     */
    function getProfileField(string calldata domain, string calldata field) external view returns (string memory) {
        return profiles[domain][field];
    }
    
    /**
     * @dev Get multiple profile fields for a domain
     * @param domain The domain name (without .epix)
     * @param fields Array of field names to retrieve
     * @return values Array of field values
     */
    function getProfileFields(
        string calldata domain,
        string[] calldata fields
    ) external view returns (string[] memory values) {
        values = new string[](fields.length);

        for (uint i = 0; i < fields.length; i++) {
            values[i] = profiles[domain][fields[i]];
        }
    }
    
    /**
     * @dev Get all standard profile fields for a domain
     * @param domain The domain name (without .epix)
     * @return fields Array of field names
     * @return values Array of field values
     */
    function getFullProfile(string calldata domain) external view returns (
        string[] memory fields,
        string[] memory values
    ) {
        fields = standardFields;
        values = new string[](standardFields.length);

        for (uint i = 0; i < standardFields.length; i++) {
            values[i] = profiles[domain][standardFields[i]];
        }
    }
    
    /**
     * @dev Clear all profile data for a domain
     * @param domain The domain name (without .epix)
     */
    function clearProfile(string calldata domain) external {
        require(isDomainOwner(msg.sender, domain), "Not domain owner");

        // Clear all standard fields
        for (uint i = 0; i < standardFields.length; i++) {
            profiles[domain][standardFields[i]] = "";
        }

        emit ProfileCleared(domain);
    }

    /**
     * @dev Set the xID authentication address for a domain
     * @param domain The domain name (without .epix)
     * @param xidAddress The address to use for authentication (0x0 to reset to owner)
     */
    function setXID(string calldata domain, address xidAddress) external {
        require(isDomainOwner(msg.sender, domain), "Not domain owner");

        address oldXID = xIDs[domain];

        // If xidAddress is 0x0, reset to domain owner
        if (xidAddress == address(0)) {
            xidAddress = IPermanentRegistrar(permanentRegistrar).ownerOf(domain);
        }

        xIDs[domain] = xidAddress;

        emit XIDUpdated(domain, oldXID, xidAddress);
    }

    /**
     * @dev Get the xID authentication address for a domain
     * @param domain The domain name (without .epix)
     * @return The authentication address (defaults to domain owner if not set)
     */
    function getXID(string calldata domain) external view returns (address) {
        address xid = xIDs[domain];

        // If no xID is set, default to domain owner
        if (xid == address(0)) {
            try IPermanentRegistrar(permanentRegistrar).ownerOf(domain) returns (address owner) {
                return owner;
            } catch {
                return address(0);
            }
        }

        return xid;
    }

    /**
     * @dev Check if an address is the xID for a domain
     * @param addr The address to check
     * @param domain The domain name to check
     * @return True if the address is the xID for the domain
     */
    function isXID(address addr, string calldata domain) external view returns (bool) {
        address xid = xIDs[domain];

        // If no xID is set, check if addr is the domain owner
        if (xid == address(0)) {
            return isDomainOwner(addr, domain);
        }

        return xid == addr;
    }
    
    /**
     * @dev Check if an address owns a specific domain
     * @param addr The address to check
     * @param domain The domain name to check
     * @return True if the address owns the domain
     */
    function isDomainOwner(address addr, string memory domain) public view returns (bool) {
        try IPermanentRegistrar(permanentRegistrar).ownerOf(domain) returns (address owner) {
            return owner == addr;
        } catch {
            return false;
        }
    }
    

    
    /**
     * @dev Add a new standard field (admin only)
     * @param field The field name to add
     */
    function addStandardField(string calldata field) external onlyOwner {
        standardFields.push(field);
    }
    
    /**
     * @dev Get all standard field names
     * @return Array of standard field names
     */
    function getStandardFields() external view returns (string[] memory) {
        return standardFields;
    }

    /**
     * @dev Get timezone string by ID
     * @param timezoneId The timezone ID
     * @return The IANA timezone string
     */
    function getTimezone(uint8 timezoneId) external view returns (string memory) {
        return timezones[timezoneId];
    }

    /**
     * @dev Get all timezone mappings
     * @return ids Array of timezone IDs
     * @return names Array of timezone IANA strings
     */
    function getAllTimezones() external view returns (uint8[] memory ids, string[] memory names) {
        ids = new uint8[](timezoneCount + 1);
        names = new string[](timezoneCount + 1);

        for (uint8 i = 0; i <= timezoneCount; i++) {
            ids[i] = i;
            names[i] = timezones[i];
        }
    }
}

// Interface for the permanent registrar
interface IPermanentRegistrar {
    function ownerOf(string calldata label) external view returns (address);
}


