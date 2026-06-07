export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";
export type CredentialType = "BEARER" | "BASIC" | "API_KEY" | "OAUTH2" | "CUSTOM";

export type ApiCredential = {
  id: string;
  name: string;
  type: CredentialType;
};

export type ApiHeader = {
  key: string;
  value: string;
};

export type ApiItem =
  | {
      content: string;
      folderId: string | null;
      id: string;
      name: string;
      type: "text";
    }
  | {
      authId: string;
      body: string;
      folderId: string | null;
      headers: ApiHeader[];
      id: string;
      method: HttpMethod;
      name: string;
      type: "request";
      url: string;
    };

export type ApiFolder = {
  id: string;
  items: ApiItem[];
  name: string;
};

export type ApiCollection = {
  description: string;
  folders: ApiFolder[];
  id: string;
  items: ApiItem[];
  name: string;
};

export type ApiWorkspace = {
  collections: ApiCollection[];
  credentials: ApiCredential[];
};

export type ApiWorkspaceAction =
  | { description: string; name: string; type: "createCollection" }
  | { collectionId: string; name: string; type: "createFolder" }
  | { name: string; secret: string; type: "createCredential"; credentialType: CredentialType }
  | { collectionId: string; content: string; folderId: string | null; name: string; type: "createText" }
  | {
      authId: string;
      body: string;
      collectionId: string;
      folderId: string | null;
      headers: ApiHeader[];
      method: HttpMethod;
      name: string;
      type: "createRequest";
      url: string;
    };
