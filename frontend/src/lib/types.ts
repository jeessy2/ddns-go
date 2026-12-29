export interface NetInterface {
  Name: string;
  Address?: string[] | null;
}

export interface DnsConfItem {
  OrigIndex?: number | null;
  Name: string;
  DnsName: string;
  DnsID: string;
  DnsSecret: string;
  DnsExtParam: string;
  TTL: string;
  Ipv4Enable: boolean;
  Ipv4GetType: string;
  Ipv4Url: string;
  Ipv4NetInterface: string;
  Ipv4Cmd: string;
  Ipv4Domains: string;
  Ipv6Enable: boolean;
  Ipv6GetType: string;
  Ipv6Url: string;
  Ipv6NetInterface: string;
  Ipv6Cmd: string;
  Ipv6Reg: string;
  Ipv6Domains: string;
  HttpInterface: string;
}

export interface GlobalConf {
  NotAllowWanAccess: boolean;
  Username: string;
  Password: string;
  Lang: string;
  WebhookURL: string;
  WebhookRequestBody: string;
  WebhookHeaders: string;
}

export interface LoginBootData {
  page: "login";
  emptyUser: boolean;
  lang: string;
  version: string;
}

export interface WritingBootData {
  page: "writing";
  version: string;
  lang: string;
  notAllowWanAccess: boolean;
  username: string;
  webhookURL: string;
  webhookRequestBody: string;
  webhookHeaders: string;
  dnsConf: DnsConfItem[];
  ipv4: NetInterface[];
  ipv6: NetInterface[];
  allInterfaces: NetInterface[];
}

export interface UpdateCheckInfo {
  currentVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  canUpdate: boolean;
  inDocker: boolean;
  isDevVersion: boolean;
  assetName?: string;
  releaseURL?: string;
  releaseNotes?: string;
}

export type BootData = LoginBootData | WritingBootData;

declare global {
  interface Window {
    __DDNS_GO_BOOT__?: BootData;
  }
}
