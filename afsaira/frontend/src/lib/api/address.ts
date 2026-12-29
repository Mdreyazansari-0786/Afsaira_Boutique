/** Where the AFSAIRA server (afsaira/backend) answers. Set NEXT_PUBLIC_API_URL in .env.local; nothing else in the website names an address. */
export const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(/\/+$/, "");
/** For links, pictures and downloads that come straight from the server. */
export const apiUrl = (path: string) => `${API}${path}`;
