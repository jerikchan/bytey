export const providers = ["github", "google"] as const;
export type Provider = (typeof providers)[number];
export type ProviderStatus = {
  enabled: Provider[];
  linked: Provider[];
  member: string | null;
};
export const names = { github: "GitHub", google: "Google" };
