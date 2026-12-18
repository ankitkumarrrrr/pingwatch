const dns = require('dns').promises;
const net = require('net');
const AppError = require('./AppError');

const isPrivateIPv4 = (ip) => {
  const [a, b] = ip.split('.').map(Number);
  return (
    a === 0 ||                          // "this" network
    a === 10 ||                         // private
    a === 127 ||                        // loopback
    (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
    (a === 169 && b === 254) ||         // link-local (cloud metadata lives here)
    (a === 172 && b >= 16 && b <= 31) || // private
    (a === 192 && b === 168) ||         // private
    a >= 224                            // multicast / reserved
  );
};

const isPrivateIPv6 = (ip) => {
  const v = ip.toLowerCase();
  if (v === '::1' || v === '::') return true;
  if (v.startsWith('::ffff:')) {        // IPv4 mapped into IPv6
    const mapped = v.slice(7);
    return net.isIPv4(mapped) ? isPrivateIPv4(mapped) : true;
  }
  return /^(fc|fd|fe[89ab])/.test(v);   // unique-local and link-local
};

const isPrivateIp = (ip) => {
  if (net.isIPv4(ip)) return isPrivateIPv4(ip);
  if (net.isIPv6(ip)) return isPrivateIPv6(ip);
  return true; // unknown format: block
};

// Returns the normalized URL, or throws AppError(400) if it is unsafe
const assertPublicUrl = async (rawUrl) => {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new AppError('Invalid URL', 400);
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new AppError('Only http and https URLs are allowed', 400);
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '');

  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new AppError('Private or internal addresses are not allowed', 400);
  }

  // Hostname is already an IP address
  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) {
      throw new AppError('Private or internal addresses are not allowed', 400);
    }
    return parsed.href;
  }

  // Hostname is a domain: resolve it and check every IP it points to
  let addresses;
  try {
    addresses = await dns.lookup(hostname, { all: true });
  } catch {
    throw new AppError('Could not resolve the hostname', 400);
  }
  if (addresses.some((a) => isPrivateIp(a.address))) {
    throw new AppError('URL points to a private or internal address', 400);
  }

  return parsed.href;
};

module.exports = { assertPublicUrl, isPrivateIp };