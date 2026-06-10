import { create } from "ipfs-http-client";

/**
 * Connect to local IPFS node (IPFS Desktop)
 * API runs at http://127.0.0.1:5001
 */
const client = create({
  host: "127.0.0.1",
  port: 5001,
  protocol: "http"
});

/**
 * Uploads a File object to IPFS using the local node.
 * @param {File} file - File selected by the user
 * @returns {Promise<string>} IPFS CID
 */
export async function uploadToIPFS(file) {
  try {

    const arrayBuffer = await file.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);

    const result = await client.add(buffer, {
      progress: (prog) => console.log(`Uploading: ${prog}`)
    });

    return result.path; // CID (ex: Qm....)

  } catch (error) {
    console.error("IPFS upload failed:", error);
    throw new Error("IPFS upload failed");
  }
}