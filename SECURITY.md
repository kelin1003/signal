# Security policy

## Report a vulnerability

Use [private vulnerability reporting](https://github.com/kelin1003/signal/security/advisories/new) on GitHub. Do not open a public issue or a pull request.

Give the package, the version, the browser and the smallest example that shows the problem. Use synthetic data only. Do not include credentials, customer data or names of internal systems.

The maintainer answers in the advisory. There is no guaranteed response time, because one person maintains this project.

## Supported versions

| Version | Security corrections |
| --- | --- |
| The latest minor release | Yes |
| Older releases | No. Update to the latest release. |

Signal has no published release at this time. Until the first release, the `main` branch gets the corrections.

## Scope

In scope:

- The packages `@signal/ui`, `@signal/react` and `@signal/tools`.
- The build, the workflows and the documentation site of this repository.

The libraries have no runtime dependency, send no data to a different host and store no data. They do not use `innerHTML`, inline scripts or `eval`. `@signal/ui` works in a page with a strict Content Security Policy and with Trusted Types.

Your product escapes the text that it puts into HTML markup. The catalogue markup is an example, not a sanitizer.
