'use strict';

const HOST_OPTIONS = 'desktop|cli|legacy-work';
const ADAPTER_IDS = new Map([
  ['desktop', 'ide'], ['ide', 'ide'],
  ['cli', 'cli'],
  ['legacy-work', 'work'], ['work', 'work'],
]);
const HOST_LABELS = new Map([
  ['ide', 'TRAE Desktop'], ['cli', 'TRAE CLI'], ['work', 'Legacy TraeWork'],
]);

function normalizeHost(host) {
  return ADAPTER_IDS.get(host);
}

function hostLabel(adapter) {
  return HOST_LABELS.get(adapter);
}

function readHost(args) {
  const hostIndex = args.indexOf('--host');
  if (hostIndex === -1) return 'ide';
  const host = normalizeHost(args[hostIndex + 1]);
  if (!host) throw new Error('--host must be desktop, cli, or legacy-work (aliases: ide, work).');
  return host;
}

module.exports = { HOST_OPTIONS, hostLabel, normalizeHost, readHost };
