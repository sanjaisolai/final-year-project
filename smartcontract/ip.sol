// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract CreationRegistry {
    struct Creation {
        string userName;
        string aadhaarNumber;
        string creationName;
        string creationDetails;
        string ipfsHash; // IPFS hash of the file
        uint256 timestamp;
    }

    Creation[] public creations;

    event CreationAdded(
        uint256 indexed creationId,
        string userName,
        string aadhaarNumber,
        string creationName,
        string creationDetails,
        string ipfsHash,
        uint256 timestamp
    );

    function addCreation(
        string memory _userName,
        string memory _aadhaarNumber,
        string memory _creationName,
        string memory _creationDetails,
        string memory _ipfsHash // IPFS hash of the file
    ) external {
        uint256 timestamp = block.timestamp;
        creations.push(Creation(_userName, _aadhaarNumber, _creationName, _creationDetails, _ipfsHash, timestamp));

        emit CreationAdded(creations.length - 1, _userName, _aadhaarNumber, _creationName, _creationDetails, _ipfsHash, timestamp);
    }

    function getCreation(uint256 _creationId) external view returns (
        string memory userName,
        string memory aadhaarNumber,
        string memory creationName,
        string memory creationDetails,
        string memory ipfsHash,
        uint256 timestamp
    ) {
        require(_creationId < creations.length, "Creation ID does not exist");

        Creation memory creation = creations[_creationId];
        return (creation.userName, creation.aadhaarNumber, creation.creationName, creation.creationDetails, creation.ipfsHash, creation.timestamp);
    }

    function getCreationsCount() external view returns (uint256) {
        return creations.length;
    }
}
