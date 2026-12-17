export type ListName = 'whitelist' | 'blacklist';
export interface IpListRequest { list: ListName; ips: string[]; remark?: string }
export interface IpRemarkRequest { list: ListName; ip: string; remark: string }
export interface DomainRequest { domain: string; remark?: string }
export interface DomainRemarkRequest { domain: string; remark: string }
export interface IpLists { whitelist: string[]; blacklist: string[]; currentIp: string; remarks: Record<ListName, Record<string, string>> }
export interface IpListResult { succeeded: string[]; failed: string[] }
export interface DomainList { items: { domain: string; remark: string }[] }
export interface DomainResult { domain: string; operation: 'blocked' | 'removed' }
export interface IpRemarkResult { ip: string; remark: string }
export interface DomainRemarkResult { domain: string; remark: string }
export interface ClientOptions { baseUrl?: string; timeout?: number; fetchImpl?: typeof fetch }

export class Z2ipError extends Error {
  constructor(public readonly status: number, public readonly body: string) {
    super(`Z2IP API returned HTTP ${status}`);
  }
}

export class Z2ipClient {
  private readonly baseUrl: string;
  private readonly timeout: number;
  private readonly fetchImpl: typeof fetch;
  constructor(private readonly apiKey: string, options: ClientOptions = {}) {
    this.baseUrl = (options.baseUrl ?? 'https://z2ip.com/api/v1').replace(/\/$/, '');
    this.timeout = options.timeout ?? 60000;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const response = await this.fetchImpl(this.baseUrl + path, {
      method, headers: { 'X-API-Key': this.apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(this.timeout),
    });
    const text = await response.text();
    if (!response.ok) throw new Z2ipError(response.status, text);
    return JSON.parse(text) as T;
  }

  listIpRules(): Promise<IpLists> { return this.request<IpLists>('GET', '/resources/dynamic/ip-lists'); }

  addIpRules(body: IpListRequest): Promise<IpListResult> { return this.request<IpListResult>('POST', '/resources/dynamic/ip-lists/add', body); }

  deleteIpRules(body: IpListRequest): Promise<IpListResult> { return this.request<IpListResult>('POST', '/resources/dynamic/ip-lists/delete', body); }

  listBlockedDomains(): Promise<DomainList> { return this.request<DomainList>('GET', '/resources/dynamic/blocked-domains'); }

  addBlockedDomain(body: DomainRequest): Promise<DomainResult> { return this.request<DomainResult>('POST', '/resources/dynamic/blocked-domains/add', body); }

  deleteBlockedDomain(body: DomainRequest): Promise<DomainResult> { return this.request<DomainResult>('POST', '/resources/dynamic/blocked-domains/delete', body); }

  updateIpRemark(body: IpRemarkRequest): Promise<IpRemarkResult> { return this.request<IpRemarkResult>('PATCH', '/resources/dynamic/ip-lists/remark', body); }

  updateDomainRemark(body: DomainRemarkRequest): Promise<DomainRemarkResult> { return this.request<DomainRemarkResult>('PATCH', '/resources/dynamic/blocked-domains/remark', body); }
}
