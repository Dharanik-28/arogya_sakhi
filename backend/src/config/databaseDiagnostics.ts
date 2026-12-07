import { isIP } from 'node:net';

export interface SafeDatabaseErrorDetails {
  name: string;
  code: string;
  message: string;
}

export interface DatabaseErrorSanitizationOptions {
  connectionString?: string;
  connectionDetails?: readonly string[];
  sensitiveValues?: readonly string[];
}

function safeErrorName(error: unknown): string {
  const name = error instanceof Error ? error.name : 'NonErrorThrown';
  return /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(name) ? name : 'Error';
}

function safeErrorCode(error: unknown): string {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return 'not_available';
  }

  const code = error.code;
  return typeof code === 'string' && /^[A-Za-z0-9_.-]{1,64}$/.test(code)
    ? code
    : 'not_available';
}

function decodeUrlPart(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function getConnectionStringValues(connectionString: string | undefined): {
  connectionDetails: string[];
  sensitiveValues: string[];
} {
  if (!connectionString) return { connectionDetails: [], sensitiveValues: [] };

  try {
    const url = new URL(connectionString);
    return {
      connectionDetails: [
        url.host,
        url.hostname,
        url.port,
        decodeUrlPart(url.pathname.slice(1)),
      ],
      sensitiveValues: [
        connectionString,
        url.username,
        decodeUrlPart(url.username),
        url.password,
        decodeUrlPart(url.password),
      ],
    };
  } catch {
    return { connectionDetails: [], sensitiveValues: [connectionString] };
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function redactIpAddresses(message: string): string {
  return message.replace(/\[?[A-Fa-f0-9:.]+\]?/g, (candidate) => {
    const address = candidate.replace(/^\[|\]$/g, '');
    return isIP(address) ? '[redacted IP]' : candidate;
  });
}

function sanitizeMessage(
  message: string,
  options: DatabaseErrorSanitizationOptions
): string {
  const parsedConnectionString = getConnectionStringValues(options.connectionString);
  let sanitized = message;
  const sensitiveValues = [
    ...(options.sensitiveValues ?? []),
    ...parsedConnectionString.sensitiveValues,
  ];
  for (const value of sensitiveValues) {
    if (value) sanitized = sanitized.split(value).join('[redacted]');
  }

  const connectionDetails = [
    ...(options.connectionDetails ?? []),
    ...parsedConnectionString.connectionDetails,
  ].filter(Boolean);
  for (const value of connectionDetails) {
    sanitized = sanitized.replace(
      new RegExp(`(?<![A-Za-z0-9_.-])${escapeRegExp(value)}(?![A-Za-z0-9_.-])`, 'gi'),
      '[redacted connection detail]'
    );
  }

  sanitized = sanitized
    .replace(
      /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|rediss?|redis):\/\/[^\s"'<>]+/gi,
      '[redacted connection string]'
    )
    .replace(
      /\b(DATABASE_URL|PG(?:HOST|PORT|USER|PASSWORD|DATABASE)|[A-Z0-9_-]*(?:PASSWORD|PASSWD|PWD|TOKEN|SECRET|API[_-]?KEY|AUTHORIZATION)|(?:database_)?url)\s*[=:]\s*("[^"]*"|'[^']*'|[^\s,;]+)/gi,
      '$1=[redacted]'
    )
    .replace(
      /\b(host|hostname|user|username|database|dbname)\s+("[^"]*"|'[^']*')/gi,
      '$1 [redacted connection detail]'
    )
    .replace(/\bport\s+\d{1,5}\b/gi, 'port [redacted connection detail]')
    .replace(
      /\b(?:ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ETIMEDOUT|EHOSTUNREACH)\s+([^\s,;]+)/gi,
      '[redacted connection error] [redacted connection detail]'
    )
    .replace(/(?<=:)\d{1,5}\b/g, '[redacted port]');

  return redactIpAddresses(sanitized)
    .replace(/\$2[abxy]\$\d{2}\$[./A-Za-z0-9]{53}/gi, '[redacted password hash]')
    .replace(/\$argon2(?:id|i|d)\$[^\s,;]+/gi, '[redacted password hash]')
    .replace(/\bBearer\s+\S+/gi, 'Bearer [redacted token]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[redacted token]')
    .replace(/[\r\n\t]+/g, ' ')
    .slice(0, 500);
}

export function getSafeDatabaseErrorDetails(
  error: unknown,
  options: DatabaseErrorSanitizationOptions = {}
): SafeDatabaseErrorDetails {
  return {
    name: safeErrorName(error),
    code: safeErrorCode(error),
    message:
      error instanceof Error
        ? sanitizeMessage(error.message, options)
        : 'A non-Error value was thrown.',
  };
}
