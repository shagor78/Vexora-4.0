import { SourceValidator as BaseUniversalValidator, SourceValidationError } from '../universalHls/SourceValidator.ts';

const SENSITIVE_PORTS = new Set([
  22, 23, 25, 53, 110, 111, 135, 139, 143, 445, 465, 587, 993, 995, 1433, 1521, 3306, 3389,
  5432, 5900, 6379, 9200, 9300, 11211, 27017,
]);

const STANDARD_IPTV_PORTS = new Set([
  80, 443, 1935, 2082, 2083, 2086, 2087, 2095, 2096, 8000, 8080, 8081, 8088, 8443, 8880, 8888,
  25461,
]);

export { SourceValidationError };

export class LiveSourceValidator {
  private baseValidator = new BaseUniversalValidator();

  allowLoopbackForTests(): boolean {
    return Boolean(process.env.VITEST || process.env.HLS_ALLOW_TEST_LOOPBACK === 'true');
  }

  async validateStreamUrl(
    rawUrl: string,
    options?: { allowLoopbackForTests?: boolean }
  ): Promise<{ parsedUrl: URL; resolvedIps: string[]; isInternalNetwork: boolean }> {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) {
      throw new SourceValidationError('Stream URL is empty.', 400);
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(trimmed);
    } catch {
      throw new SourceValidationError('Invalid stream URL format.', 400);
    }

    const proto = parsedUrl.protocol.replace(/:$/, '').toLowerCase();
    if (proto !== 'http' && proto !== 'https') {
      throw new SourceValidationError(`Unsupported Live TV protocol "${proto}".`, 400);
    }

    const port = parsedUrl.port ? Number(parsedUrl.port) : proto === 'https' ? 443 : 80;
    if (!Number.isInteger(port) || port < 1 || port > 65535 || SENSITIVE_PORTS.has(port)) {
      throw new SourceValidationError(`Port ${port} is blocked by streaming policy.`, 403);
    }

    const allowLoopback = options?.allowLoopbackForTests ?? this.allowLoopbackForTests();
    const isStandardPort = STANDARD_IPTV_PORTS.has(port);

    // For non-standard unprivileged IPTV ports >= 1024 on external/test hosts, pass port 80/443 to
    // the base network policy check after ensuring the port itself is unprivileged and not sensitive.
    const policyPort = isStandardPort || port >= 1024 ? (proto === 'https' ? 443 : 80) : port;
    const netResult = await this.baseValidator.validateNetworkPolicy(parsedUrl.hostname, policyPort, {
      allowLoopbackForTests: allowLoopback,
    });

    return {
      parsedUrl,
      resolvedIps: netResult.resolvedIps,
      isInternalNetwork: netResult.isInternalNetwork,
    };
  }
}

export const liveSourceValidator = new LiveSourceValidator();
