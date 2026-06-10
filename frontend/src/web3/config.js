export const NETWORK = {
  name: 'Sepolia',
  chainId: 11155111,
  rpcUrl: 'https://rpc.sepolia.org',
};

export const CONTRACT_ADDRESS = '0x447af12AfdC412C14B038B71fcBF7bfd70c2d722';

// TODO: Replace with the full ABI exported from your Hardhat/Foundry build.
// Minimum required functions are included below based on the reference implementation.
export const CONTRACT_ABI = [
	{
		"inputs": [
			{
				"internalType": "string",
				"name": "_userName",
				"type": "string"
			},
			{
				"internalType": "string",
				"name": "_aadhaarNumber",
				"type": "string"
			},
			{
				"internalType": "string",
				"name": "_creationName",
				"type": "string"
			},
			{
				"internalType": "string",
				"name": "_creationDetails",
				"type": "string"
			},
			{
				"internalType": "string",
				"name": "_ipfsHash",
				"type": "string"
			}
		],
		"name": "addCreation",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"anonymous": false,
		"inputs": [
			{
				"indexed": true,
				"internalType": "uint256",
				"name": "creationId",
				"type": "uint256"
			},
			{
				"indexed": false,
				"internalType": "string",
				"name": "userName",
				"type": "string"
			},
			{
				"indexed": false,
				"internalType": "string",
				"name": "aadhaarNumber",
				"type": "string"
			},
			{
				"indexed": false,
				"internalType": "string",
				"name": "creationName",
				"type": "string"
			},
			{
				"indexed": false,
				"internalType": "string",
				"name": "creationDetails",
				"type": "string"
			},
			{
				"indexed": false,
				"internalType": "string",
				"name": "ipfsHash",
				"type": "string"
			},
			{
				"indexed": false,
				"internalType": "uint256",
				"name": "timestamp",
				"type": "uint256"
			}
		],
		"name": "CreationAdded",
		"type": "event"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"name": "creations",
		"outputs": [
			{
				"internalType": "string",
				"name": "userName",
				"type": "string"
			},
			{
				"internalType": "string",
				"name": "aadhaarNumber",
				"type": "string"
			},
			{
				"internalType": "string",
				"name": "creationName",
				"type": "string"
			},
			{
				"internalType": "string",
				"name": "creationDetails",
				"type": "string"
			},
			{
				"internalType": "string",
				"name": "ipfsHash",
				"type": "string"
			},
			{
				"internalType": "uint256",
				"name": "timestamp",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "_creationId",
				"type": "uint256"
			}
		],
		"name": "getCreation",
		"outputs": [
			{
				"internalType": "string",
				"name": "userName",
				"type": "string"
			},
			{
				"internalType": "string",
				"name": "aadhaarNumber",
				"type": "string"
			},
			{
				"internalType": "string",
				"name": "creationName",
				"type": "string"
			},
			{
				"internalType": "string",
				"name": "creationDetails",
				"type": "string"
			},
			{
				"internalType": "string",
				"name": "ipfsHash",
				"type": "string"
			},
			{
				"internalType": "uint256",
				"name": "timestamp",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "getCreationsCount",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	}
];


