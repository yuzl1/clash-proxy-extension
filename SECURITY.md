# Security Policy

## Supported versions

Security fixes are provided for the latest 1.x release.

## Reporting a vulnerability

Please do not open a public issue for a security vulnerability. Use GitHub's
private vulnerability reporting:

https://github.com/yuzl1/clash-proxy-extension/security/advisories/new

Include the affected version, reproduction steps, and impact. Do not include
real credentials, proxy passwords, or other secrets in the report.

## Scope

This extension only writes browser proxy settings and stores configuration in
`chrome.storage.local`. It does not read page content, inject scripts, or
transmit telemetry. Reports about the local Clash client or third-party proxy
software should be sent to the maintainers of those projects.
